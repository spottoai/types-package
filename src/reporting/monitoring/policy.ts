import { hasExactlyKeys, isBoundedPlainText, isPlainRecord, isReportEntityId } from '../shared/reportingIds';

export interface MonitoringPolicyTag {
  source: 'azure' | 'spotto';
  key: string;
}

export type MonitoringPolicyTier = '24x7' | '8x5' | 'non-monitored';
export type MonitoringPolicyTierTag = MonitoringPolicyTag & { values: Readonly<Record<string, MonitoringPolicyTier>> };

export interface MonitoringEnvironmentWeights {
  production: number;
  nonProduction: number;
  mixed?: number;
  unknown?: number;
}

export interface MonitoringPolicyConfiguration {
  environmentWeights?: MonitoringEnvironmentWeights;
  monitoringTierTag?: MonitoringPolicyTierTag;
  customAlertTag?: MonitoringPolicyTag & { value: string };
}

export interface MonitoringPolicyResponse {
  companyId: string;
  revision: string;
  configuration: MonitoringPolicyConfiguration;
}

const isWeight = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
export const isMonitoringImportance = (value: unknown): value is number => isWeight(value) && value > 0;
const isTag = (value: Record<string, unknown>) =>
  (value.source === 'azure' || value.source === 'spotto') && isBoundedPlainText(value.key, 256);

export function isMonitoringPolicyConfiguration(value: unknown): value is MonitoringPolicyConfiguration {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, [], ['environmentWeights', 'monitoringTierTag', 'customAlertTag'])) return false;
  const { environmentWeights, monitoringTierTag, customAlertTag } = value;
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
  if (monitoringTierTag !== undefined) {
    if (
      !isPlainRecord(monitoringTierTag) ||
      !hasExactlyKeys(monitoringTierTag, ['source', 'key', 'values']) ||
      !isTag(monitoringTierTag) ||
      !isPlainRecord(monitoringTierTag.values)
    )
      return false;
    const values = Object.entries(monitoringTierTag.values);
    if (
      values.length === 0 ||
      values.length > 30 ||
      !values.every(([tag, tier]) => isBoundedPlainText(tag, 256) && (tier === '24x7' || tier === '8x5' || tier === 'non-monitored'))
    )
      return false;
  }
  return (
    customAlertTag === undefined ||
    (isPlainRecord(customAlertTag) &&
      hasExactlyKeys(customAlertTag, ['source', 'key', 'value']) &&
      isTag(customAlertTag) &&
      isBoundedPlainText(customAlertTag.value, 256))
  );
}

export function isMonitoringPolicyResponse(value: unknown): value is MonitoringPolicyResponse {
  return (
    isPlainRecord(value) &&
    hasExactlyKeys(value, ['companyId', 'revision', 'configuration']) &&
    isReportEntityId(value.companyId) &&
    isBoundedPlainText(value.revision, 160) &&
    isMonitoringPolicyConfiguration(value.configuration)
  );
}
