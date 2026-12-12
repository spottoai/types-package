import { hasExactlyKeys, isBoundedPlainText, isPlainRecord, isReportEntityId } from '../shared/reportingIds';
import {
  isMonitoringApprovedWindow,
  isMonitoringApprovedWindowInput,
  MONITORING_APPROVED_WINDOW_LIMIT,
  type MonitoringApprovedWindow,
  type MonitoringApprovedWindowInput,
} from './approvedWindows';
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

export interface MonitoringPolicyConfiguration {
  environmentWeights?: MonitoringEnvironmentWeights;
  monitoringTierTag?: MonitoringPolicyTierTag;
  resourceCriticalityTag?: MonitoringPolicyCriticalityTag;
  customAlertTag?: MonitoringPolicyTag & { value: string };
  approvedWindows?: MonitoringApprovedWindow[];
  loggingDesign?: MonitoringLoggingDesignPolicy;
}

/** Write shape. The approval fields are intentionally present only in the stored and returned configuration. */
export type MonitoringPolicyConfigurationInput = Omit<MonitoringPolicyConfiguration, 'approvedWindows'> & {
  approvedWindows?: MonitoringApprovedWindowInput[];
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

function isMonitoringPolicyConfigurationWithWindows(
  value: unknown,
  validateWindow: (value: unknown) => value is MonitoringApprovedWindowInput
): boolean {
  if (
    !isPlainRecord(value) ||
    !hasExactlyKeys(
      value,
      [],
      ['environmentWeights', 'monitoringTierTag', 'customAlertTag', 'resourceCriticalityTag', 'approvedWindows', 'loggingDesign']
    )
  )
    return false;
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
  return isMonitoringPolicyConfigurationWithWindows(value, isMonitoringApprovedWindow);
}

export function isMonitoringPolicyConfigurationInput(value: unknown): value is MonitoringPolicyConfigurationInput {
  return isMonitoringPolicyConfigurationWithWindows(value, isMonitoringApprovedWindowInput);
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
