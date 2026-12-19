import { hasExactlyKeys, isBoundedPlainText, isIsoUtcTimestamp, isPlainRecord, isReportEntityId, isReportGuid } from '../shared/reportingIds';
import {
  isMonitoringApprovedWindow,
  isMonitoringApprovedWindowInput,
  MONITORING_APPROVED_WINDOW_LIMIT,
  type MonitoringApprovedWindow,
  type MonitoringApprovedWindowInput,
} from './approvedWindows';
import { MONITORING_REPORT_EXTERNAL_SERVICES, type MonitoringReportExternalService } from './contracts';
import type { MonitoringLoggingDesignPolicy } from './loggingDesign';
import { isMonitoringLoggingDesignPolicy, isMonitoringLoggingDesignRevision } from './loggingDesignValidation';

export interface MonitoringPolicyTag {
  source: 'azure' | 'spotto';
  key: string;
}

export type MonitoringPolicyTier = '24x7' | '8x5' | 'non-monitored';
type MonitoringPolicyClassifiedTag<Classification extends string> = MonitoringPolicyTag & {
  values: Readonly<Record<string, Classification>>;
  /** Use the same tag on the resource group when the resource has no value for the key. */
  inheritResourceGroup?: true;
};
export type MonitoringPolicyTierTag = MonitoringPolicyClassifiedTag<MonitoringPolicyTier>;
export type MonitoringPolicyCriticalityTag = MonitoringPolicyClassifiedTag<'critical' | 'non-critical'>;

export interface MonitoringEnvironmentWeights {
  production: number;
  nonProduction: number;
  mixed?: number;
  unknown?: number;
}

/** The answer to: does this service alert your team on these resources? */
export const MONITORING_EXTERNAL_ALERTING_ANSWERS = ['pages-on-call', 'notifies', 'telemetry-only', 'not-sure'] as const;
export type MonitoringExternalAlertingAnswer = (typeof MONITORING_EXTERNAL_ALERTING_ANSWERS)[number];

export const MONITORING_EXTERNAL_POLICY_LIMITS = { confirmations: 200, tagMappings: 20, tagMappingValues: 20, text: 256 } as const;

/** Values are stored normalised: lowercase subscription GUIDs and resource types, trimmed lowercase tag values. */
export type MonitoringExternalConfirmationScope =
  | { kind: 'company' }
  | { kind: 'subscription'; subscriptionId: string }
  | { kind: 'resource-type'; resourceType: string }
  | (MonitoringPolicyTag & { kind: 'tag'; value: string });

export interface MonitoringExternalConfirmationInput {
  service: MonitoringReportExternalService;
  scope: MonitoringExternalConfirmationScope;
  answer: MonitoringExternalAlertingAnswer;
  /** After this instant the answer no longer applies, and any broader answer takes effect. */
  reviewByUtc?: string;
}

/** Stored answer. The API sets who answered and when, and keeps them while the answer is unchanged. */
export interface MonitoringExternalConfirmation extends MonitoringExternalConfirmationInput {
  confirmedByUserId: string;
  confirmedAtUtc: string;
}

/** Replaces the built-in monitoring-tag vocabulary for this key. Value keys are trimmed and lowercase. */
export type MonitoringExternalTagMapping = MonitoringPolicyTag & {
  service: MonitoringReportExternalService;
  values: Readonly<Record<string, 'monitored' | 'not-monitored'>>;
  inheritResourceGroup?: true;
};

export interface MonitoringExternalMonitoringPolicy<Confirmation = MonitoringExternalConfirmation> {
  confirmations?: Confirmation[];
  tagMappings?: MonitoringExternalTagMapping[];
}

export interface MonitoringPolicyConfiguration {
  environmentWeights?: MonitoringEnvironmentWeights;
  monitoringTierTag?: MonitoringPolicyTierTag;
  resourceCriticalityTag?: MonitoringPolicyCriticalityTag;
  customAlertTag?: MonitoringPolicyTag & { value: string };
  approvedWindows?: MonitoringApprovedWindow[];
  loggingDesign?: MonitoringLoggingDesignPolicy;
  /** Read-time answers and tag mappings. They do not change the scan-applied revision. */
  externalMonitoring?: MonitoringExternalMonitoringPolicy;
}

/** Write shape. The approval and confirmation audit fields are present only in the stored and returned configuration. */
export type MonitoringPolicyConfigurationInput = Omit<MonitoringPolicyConfiguration, 'approvedWindows' | 'externalMonitoring'> & {
  approvedWindows?: MonitoringApprovedWindowInput[];
  externalMonitoring?: MonitoringExternalMonitoringPolicy<MonitoringExternalConfirmationInput>;
};

export interface MonitoringPolicyResponse {
  companyId: string;
  /** Storage revision for conditional updates. */
  revision: string;
  /** Revision of the scan-applied tag rules, independent of display weights. */
  scanPolicyRevision?: string;
  /** Revision of `configuration.loggingDesign`. It changes only when the logging design answers change. */
  loggingDesignRevision?: string;
  configuration: MonitoringPolicyConfiguration;
}

const isWeight = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
export const isMonitoringImportance = (value: unknown): value is number => isWeight(value) && value > 0;
export const isMonitoringScanPolicyRevision = (value: unknown): value is string => isBoundedPlainText(value, 160);
const isTag = (value: Record<string, unknown>) => (value.source === 'azure' || value.source === 'spotto') && isBoundedPlainText(value.key, 256);

function isTagMapping(value: unknown, allowed: readonly string[]): boolean {
  if (
    !isPlainRecord(value) ||
    !hasExactlyKeys(value, ['source', 'key', 'values'], ['inheritResourceGroup']) ||
    !isTag(value) ||
    !isPlainRecord(value.values) ||
    (value.inheritResourceGroup !== undefined && value.inheritResourceGroup !== true)
  )
    return false;
  const mappings = Object.entries(value.values);
  return (
    mappings.length > 0 &&
    mappings.length <= 30 &&
    new Set(mappings.map(([tag]) => tag.trim())).size === mappings.length &&
    mappings.every(([tag, classification]) => isBoundedPlainText(tag, 256) && typeof classification === 'string' && allowed.includes(classification))
  );
}

const RESOURCE_TYPE = /^[a-z0-9][a-z0-9.-]*(?:\/[a-z0-9][a-z0-9.-]*)+$/;
const isText = (value: unknown): value is string => isBoundedPlainText(value, MONITORING_EXTERNAL_POLICY_LIMITS.text);
const isNormalisedValue = (value: unknown): value is string => isText(value) && value === value.trim().toLowerCase();
const isService = (value: unknown): value is MonitoringReportExternalService =>
  (MONITORING_REPORT_EXTERNAL_SERVICES as readonly unknown[]).includes(value);

function confirmationScopeKey(scope: Record<string, unknown>): string | undefined {
  switch (scope.kind) {
    case 'company':
      return hasExactlyKeys(scope, ['kind']) ? 'company' : undefined;
    case 'subscription':
      return hasExactlyKeys(scope, ['kind', 'subscriptionId']) &&
        isReportGuid(scope.subscriptionId) &&
        scope.subscriptionId === scope.subscriptionId.toLowerCase()
        ? `subscription:${scope.subscriptionId}`
        : undefined;
    case 'resource-type':
      return hasExactlyKeys(scope, ['kind', 'resourceType']) &&
        typeof scope.resourceType === 'string' &&
        scope.resourceType.length <= 160 &&
        RESOURCE_TYPE.test(scope.resourceType)
        ? `resource-type:${scope.resourceType}`
        : undefined;
    case 'tag':
      return hasExactlyKeys(scope, ['kind', 'source', 'key', 'value']) && isTag(scope) && isNormalisedValue(scope.value)
        ? JSON.stringify(['tag', scope.source, String(scope.key).toLowerCase(), scope.value])
        : undefined;
    default:
      return undefined;
  }
}

function isExternalMonitoringPolicy(value: unknown, stored: boolean): boolean {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, [], ['confirmations', 'tagMappings'])) return false;
  const { confirmations, tagMappings } = value;
  if (confirmations !== undefined) {
    if (!Array.isArray(confirmations) || confirmations.length > MONITORING_EXTERNAL_POLICY_LIMITS.confirmations) return false;
    const keys = new Set<string>();
    for (const entry of confirmations) {
      const audit = stored ? ['confirmedByUserId', 'confirmedAtUtc'] : [];
      if (
        !isPlainRecord(entry) ||
        !hasExactlyKeys(entry, ['service', 'scope', 'answer', ...audit], ['reviewByUtc']) ||
        !isService(entry.service) ||
        !(MONITORING_EXTERNAL_ALERTING_ANSWERS as readonly unknown[]).includes(entry.answer) ||
        (entry.reviewByUtc !== undefined && !isIsoUtcTimestamp(entry.reviewByUtc)) ||
        (stored && (!isBoundedPlainText(entry.confirmedByUserId, 128) || !isIsoUtcTimestamp(entry.confirmedAtUtc))) ||
        !isPlainRecord(entry.scope)
      )
        return false;
      const scopeKey = confirmationScopeKey(entry.scope);
      if (scopeKey === undefined) return false;
      const key = JSON.stringify([entry.service, scopeKey]);
      if (keys.has(key)) return false;
      keys.add(key);
    }
  }
  if (tagMappings !== undefined) {
    if (!Array.isArray(tagMappings) || tagMappings.length > MONITORING_EXTERNAL_POLICY_LIMITS.tagMappings) return false;
    const keys = new Set<string>();
    for (const mapping of tagMappings) {
      if (
        !isPlainRecord(mapping) ||
        !hasExactlyKeys(mapping, ['source', 'key', 'service', 'values'], ['inheritResourceGroup']) ||
        !isTag(mapping) ||
        !isService(mapping.service) ||
        (mapping.inheritResourceGroup !== undefined && mapping.inheritResourceGroup !== true) ||
        !isPlainRecord(mapping.values)
      )
        return false;
      // Count the keys before listing them, so an oversized object is rejected without copying it.
      let valueCount = 0;
      for (const tag in mapping.values) {
        if (Object.prototype.hasOwnProperty.call(mapping.values, tag) && ++valueCount > MONITORING_EXTERNAL_POLICY_LIMITS.tagMappingValues)
          return false;
      }
      const entries = Object.entries(mapping.values);
      if (
        entries.length === 0 ||
        // Normalised keys cannot collide, so one value never maps to both states.
        !entries.every(([tag, state]) => isNormalisedValue(tag) && (state === 'monitored' || state === 'not-monitored'))
      )
        return false;
      const key = JSON.stringify([mapping.source, String(mapping.key).toLowerCase()]);
      if (keys.has(key)) return false;
      keys.add(key);
    }
  }
  return true;
}

function isMonitoringPolicyConfigurationWithWindows(
  value: unknown,
  validateWindow: (value: unknown) => value is MonitoringApprovedWindowInput,
  stored: boolean
): boolean {
  if (
    !isPlainRecord(value) ||
    !hasExactlyKeys(
      value,
      [],
      [
        'environmentWeights',
        'monitoringTierTag',
        'customAlertTag',
        'resourceCriticalityTag',
        'approvedWindows',
        'loggingDesign',
        'externalMonitoring',
      ]
    )
  )
    return false;
  if (value.externalMonitoring !== undefined && !isExternalMonitoringPolicy(value.externalMonitoring, stored)) return false;
  const { environmentWeights, monitoringTierTag, customAlertTag, resourceCriticalityTag } = value;
  if (
    environmentWeights !== undefined &&
    (!isPlainRecord(environmentWeights) ||
      !hasExactlyKeys(environmentWeights, ['production', 'nonProduction'], ['mixed', 'unknown']) ||
      !isWeight(environmentWeights.production) ||
      !isWeight(environmentWeights.nonProduction) ||
      (environmentWeights.mixed !== undefined && !isWeight(environmentWeights.mixed)) ||
      (environmentWeights.unknown !== undefined && !isWeight(environmentWeights.unknown)) ||
      environmentWeights.production + environmentWeights.nonProduction + (environmentWeights.mixed ?? 0) + (environmentWeights.unknown ?? 0) === 0)
  )
    return false;
  if (monitoringTierTag !== undefined && !isTagMapping(monitoringTierTag, ['24x7', '8x5', 'non-monitored'])) return false;
  if (resourceCriticalityTag !== undefined && !isTagMapping(resourceCriticalityTag, ['critical', 'non-critical'])) return false;
  const { approvedWindows, loggingDesign } = value;
  if (loggingDesign !== undefined && !isMonitoringLoggingDesignPolicy(loggingDesign)) return false;
  if (
    approvedWindows !== undefined &&
    (!Array.isArray(approvedWindows) ||
      approvedWindows.length > MONITORING_APPROVED_WINDOW_LIMIT ||
      !approvedWindows.every(validateWindow) ||
      new Set(approvedWindows.map(window => window.id)).size !== approvedWindows.length)
  )
    return false;
  return (
    customAlertTag === undefined ||
    (isPlainRecord(customAlertTag) &&
      hasExactlyKeys(customAlertTag, ['source', 'key', 'value']) &&
      isTag(customAlertTag) &&
      isBoundedPlainText(customAlertTag.value, 256))
  );
}

export function isMonitoringPolicyConfiguration(value: unknown): value is MonitoringPolicyConfiguration {
  return isMonitoringPolicyConfigurationWithWindows(value, isMonitoringApprovedWindow, true);
}

export function isMonitoringPolicyConfigurationInput(value: unknown): value is MonitoringPolicyConfigurationInput {
  return isMonitoringPolicyConfigurationWithWindows(value, isMonitoringApprovedWindowInput, false);
}

export function isMonitoringPolicyResponse(value: unknown): value is MonitoringPolicyResponse {
  return (
    isPlainRecord(value) &&
    hasExactlyKeys(value, ['companyId', 'revision', 'configuration'], ['scanPolicyRevision', 'loggingDesignRevision']) &&
    isReportEntityId(value.companyId) &&
    isBoundedPlainText(value.revision, 160) &&
    (value.scanPolicyRevision === undefined || isMonitoringScanPolicyRevision(value.scanPolicyRevision)) &&
    (value.loggingDesignRevision === undefined || isMonitoringLoggingDesignRevision(value.loggingDesignRevision)) &&
    isMonitoringPolicyConfiguration(value.configuration)
  );
}
