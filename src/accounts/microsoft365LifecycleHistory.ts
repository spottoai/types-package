import { count, guid, keys, list, month, row, timestamp, token, unique, type Row } from './microsoft365OptimizationValidationShared';

/**
 * One scan's complete Microsoft Graph subscription observation for a month, kept apart from assignment-quantity history so
 * either can be preserved without the other. Lifecycle dates are observations, never commercial terms or commitment ends.
 */
export interface Microsoft365LifecycleHistorySubscription {
  subscriptionId: string;
  skuId: string;
  status: string | null;
  isTrial: boolean | null;
  quantity: number | null;
  nextLifecycleAt: string | null;
}

export interface Microsoft365LifecycleHistorySnapshot {
  schema: 'microsoft-365-lifecycle-history';
  tenantId: string;
  generatedAt: string;
  tenantSyncRunId: string;
  /** The generatedAt month (YYYY-MM). */
  month: string;
  /** Lifecycle rules must match before observations are joined. Independent of the assignment-qualification rule version. */
  ruleVersion: string;
  /** Subscription source observation time: same month as generatedAt and not after it. */
  observedAt: string;
  /** Written only from complete paging. Conflicting identities are omitted, never resolved. */
  subscriptions: Microsoft365LifecycleHistorySubscription[];
  omittedSubscriptionCount: number;
}

export const MICROSOFT365_LIFECYCLE_HISTORY_LIMITS = {
  subscriptions: 2000,
  bytes: 2 * 1024 * 1024,
} as const;

const subscription = (value: unknown): value is Row =>
  row(value) &&
  keys(value, ['subscriptionId', 'skuId', 'status', 'isTrial', 'quantity', 'nextLifecycleAt']) &&
  Object.keys(value).length === 6 &&
  token(value.subscriptionId) &&
  guid(value.skuId) &&
  (value.status === null || token(value.status)) &&
  (value.isTrial === null || typeof value.isTrial === 'boolean') &&
  (value.quantity === null || count(value.quantity)) &&
  (value.nextLifecycleAt === null || timestamp(value.nextLifecycleAt));

/** Shape, stamp and identity guard. Applications enforce MICROSOFT365_LIFECYCLE_HISTORY_LIMITS.bytes before parsing. */
export function isMicrosoft365LifecycleHistorySnapshot(value: unknown): value is Microsoft365LifecycleHistorySnapshot {
  if (
    !row(value) ||
    !keys(value, [
      'schema',
      'tenantId',
      'generatedAt',
      'tenantSyncRunId',
      'month',
      'ruleVersion',
      'observedAt',
      'subscriptions',
      'omittedSubscriptionCount',
    ]) ||
    value.schema !== 'microsoft-365-lifecycle-history' ||
    !guid(value.tenantId) ||
    !timestamp(value.generatedAt) ||
    !token(value.tenantSyncRunId) ||
    !month(value.month) ||
    value.month !== value.generatedAt.slice(0, 7) ||
    !token(value.ruleVersion) ||
    !timestamp(value.observedAt) ||
    value.observedAt.slice(0, 7) !== value.month ||
    Date.parse(value.observedAt) > Date.parse(value.generatedAt) ||
    !count(value.omittedSubscriptionCount)
  )
    return false;
  return (
    list(value.subscriptions, MICROSOFT365_LIFECYCLE_HISTORY_LIMITS.subscriptions, subscription) &&
    unique(value.subscriptions, item => String((item as Row).subscriptionId).toLowerCase())
  );
}
