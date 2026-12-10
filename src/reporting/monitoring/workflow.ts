import { MONITORING_REPORT_CHANNELS, type MonitoringReportChannel } from './contracts';
import type { ProviderName } from '../../common/provider';
import { hasExactlyKeys, isBoundedPlainText, isIsoUtcTimestamp, isPlainRecord, isReportEntityId } from '../shared/reportingIds';

export interface MonitoringActionGroupRow {
  /** Opaque report node ID, derived from the normalized Azure resource ID. */
  id: string;
  resourceId: string;
  name: string;
  resourceGroup: string;
  enabled: boolean;
}

export interface MonitoringActionGroupsResponse {
  companyId: string;
  scope: { providerName: ProviderName.Azure; providerScopeId: string };
  actionGroups: MonitoringActionGroupRow[];
  truncated: boolean;
}

export interface MonitoringDeliveryReceiptInput {
  channels: MonitoringReportChannel[];
  testedAtUtc: string;
  configurationRevision?: string;
}

/** Engineer-confirmed test of the selected Azure action group destination. */
export interface MonitoringDeliveryReceipt extends MonitoringDeliveryReceiptInput {
  actionGroupId: string;
  providerScopeId: string;
  recordedAtUtc: string;
  recordedBy: string;
}

interface MonitoringVerificationBinding {
  observedAtUtc: string;
  runId: string;
}

export interface MonitoringVerifiedPriority extends MonitoringVerificationBinding {
  state: 'verified';
}

export type MonitoringPriorityVerification =
  | MonitoringVerifiedPriority
  | ({ state: 'still-found' } & MonitoringVerificationBinding)
  | ({ state: 'could-not-verify' } & Partial<MonitoringVerificationBinding>);

const RECEIPT_INPUT_FIELDS = ['channels', 'testedAtUtc'] as const;
const RECEIPT_RESULT_FIELDS = [...RECEIPT_INPUT_FIELDS, 'actionGroupId', 'providerScopeId', 'recordedAtUtc', 'recordedBy'] as const;
const OPTIONAL_RECEIPT_FIELDS = ['configurationRevision'] as const;

function isWorkflowTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/.exec(value);
  return Boolean(match && isIsoUtcTimestamp(`${match[1]}.${(match[2] ?? '').padEnd(3, '0')}Z`));
}

function hasReceiptEvidence(value: Record<string, unknown>): boolean {
  const { channels, testedAtUtc, configurationRevision } = value;
  return (
    Array.isArray(channels) &&
    channels.length > 0 &&
    channels.length <= MONITORING_REPORT_CHANNELS.length &&
    channels.every(channel => MONITORING_REPORT_CHANNELS.includes(channel)) &&
    isWorkflowTimestamp(testedAtUtc) &&
    (configurationRevision === undefined ||
      (typeof configurationRevision === 'string' && /^[a-z0-9._:-]{1,128}$/i.test(configurationRevision)))
  );
}

export function isMonitoringDeliveryReceiptInput(value: unknown): value is MonitoringDeliveryReceiptInput {
  return isPlainRecord(value) && hasExactlyKeys(value, RECEIPT_INPUT_FIELDS, OPTIONAL_RECEIPT_FIELDS) && hasReceiptEvidence(value);
}

export function isMonitoringDeliveryReceipt(value: unknown): value is MonitoringDeliveryReceipt {
  return (
    isPlainRecord(value) &&
    hasExactlyKeys(value, RECEIPT_RESULT_FIELDS, OPTIONAL_RECEIPT_FIELDS) &&
    hasReceiptEvidence(value) &&
    Array.isArray(value.channels) &&
    new Set(value.channels).size === value.channels.length &&
    typeof value.actionGroupId === 'string' &&
    /^[a-f0-9]{64}$/.test(value.actionGroupId) &&
    isReportEntityId(value.providerScopeId) &&
    isIsoUtcTimestamp(value.recordedAtUtc) &&
    isBoundedPlainText(value.recordedBy, 160)
  );
}

export function isMonitoringPriorityVerification(value: unknown): value is MonitoringPriorityVerification {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, ['state'], ['observedAtUtc', 'runId'])) return false;
  const { state, observedAtUtc, runId } = value;
  const binding = isWorkflowTimestamp(observedAtUtc) && isBoundedPlainText(runId, 180);
  if (state === 'verified' || state === 'still-found') return binding;
  return state === 'could-not-verify' && (binding || (observedAtUtc === undefined && runId === undefined));
}
