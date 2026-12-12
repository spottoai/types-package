import { MONITORING_REPORT_SEVERITIES, type MonitoringReportSeverity, type MonitoringReportWindow } from './contracts';
import {
  hasExactlyKeys,
  isBoundedPlainText,
  isCalendarDate,
  isIanaTimeZone,
  isIsoUtcTimestamp,
  isPlainRecord,
  isReportEntityId,
  isReportProviderScopeId,
} from '../shared/reportingIds';

export const MONITORING_APPROVED_WINDOW_LIMIT = 32;

export type MonitoringApprovedWindowScope = { providerScopeId: string } & (
  | { kind: 'subscription' }
  | { kind: 'workload'; workloadId: string }
  | { kind: 'resource-group'; resourceGroupName: string }
  | { kind: 'tag'; key: string; value: string }
);

export type MonitoringApprovedWindowSchedule =
  | ({ kind: 'one-time' } & MonitoringReportWindow)
  | {
      kind: 'weekly';
      /** ISO weekdays, Monday = 1. Repetition follows the window's local time zone. */
      daysOfWeek: number[];
      localStartTime: string;
      durationMinutes: number;
      firstDate: string;
      lastDate?: string;
    };

/** Request fields. Approval is stamped by the API on an authorized edit. */
export interface MonitoringApprovedWindowInput {
  id: string;
  scope: MonitoringApprovedWindowScope;
  schedule: MonitoringApprovedWindowSchedule;
  timeZone: string;
  purpose: 'maintenance' | 'deployment' | 'test';
  expectedActivity: string;
  stillPagingSeverities: Exclude<MonitoringReportSeverity, 'unknown'>[];
}

export interface MonitoringApprovedWindow extends MonitoringApprovedWindowInput {
  approval: { approvedByUserId: string; approvedAtUtc: string };
}

function isApprovedWindowScope(value: unknown): value is MonitoringApprovedWindowScope {
  if (!isPlainRecord(value) || !isReportProviderScopeId(value.providerScopeId)) return false;
  const keys = ['kind', 'providerScopeId'];
  switch (value.kind) {
    case 'subscription':
      return hasExactlyKeys(value, keys);
    case 'workload':
      return hasExactlyKeys(value, [...keys, 'workloadId']) && isBoundedPlainText(value.workloadId, 256);
    case 'resource-group':
      return hasExactlyKeys(value, [...keys, 'resourceGroupName']) && isBoundedPlainText(value.resourceGroupName, 90);
    case 'tag':
      return hasExactlyKeys(value, [...keys, 'key', 'value']) && isBoundedPlainText(value.key, 256) && isBoundedPlainText(value.value, 256);
    default:
      return false;
  }
}

function isApprovedWindowSchedule(value: unknown): value is MonitoringApprovedWindowSchedule {
  if (!isPlainRecord(value)) return false;
  if (value.kind === 'one-time') {
    return (
      hasExactlyKeys(value, ['kind', 'fromInclusive', 'throughExclusive']) &&
      isIsoUtcTimestamp(value.fromInclusive) &&
      isIsoUtcTimestamp(value.throughExclusive) &&
      value.fromInclusive < value.throughExclusive
    );
  }
  return (
    value.kind === 'weekly' &&
    hasExactlyKeys(value, ['kind', 'daysOfWeek', 'localStartTime', 'durationMinutes', 'firstDate'], ['lastDate']) &&
    Array.isArray(value.daysOfWeek) &&
    value.daysOfWeek.length > 0 &&
    value.daysOfWeek.length <= 7 &&
    new Set(value.daysOfWeek).size === value.daysOfWeek.length &&
    value.daysOfWeek.every(day => typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 7) &&
    typeof value.localStartTime === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.localStartTime) &&
    typeof value.durationMinutes === 'number' &&
    Number.isInteger(value.durationMinutes) &&
    value.durationMinutes > 0 &&
    value.durationMinutes <= 1440 &&
    isCalendarDate(value.firstDate) &&
    (value.lastDate === undefined || (isCalendarDate(value.lastDate) && value.lastDate >= value.firstDate))
  );
}

const approvedWindowFields = ['id', 'scope', 'schedule', 'timeZone', 'purpose', 'expectedActivity', 'stillPagingSeverities'];

function hasApprovedWindowFields(value: Record<string, unknown>): boolean {
  return (
    isReportEntityId(value.id) &&
    isApprovedWindowScope(value.scope) &&
    isApprovedWindowSchedule(value.schedule) &&
    isIanaTimeZone(value.timeZone) &&
    (value.purpose === 'maintenance' || value.purpose === 'deployment' || value.purpose === 'test') &&
    isBoundedPlainText(value.expectedActivity, 500) &&
    Array.isArray(value.stillPagingSeverities) &&
    value.stillPagingSeverities.length < MONITORING_REPORT_SEVERITIES.length &&
    new Set(value.stillPagingSeverities).size === value.stillPagingSeverities.length &&
    value.stillPagingSeverities.every(severity => severity !== 'unknown' && MONITORING_REPORT_SEVERITIES.includes(severity))
  );
}

export function isMonitoringApprovedWindowInput(value: unknown): value is MonitoringApprovedWindowInput {
  return isPlainRecord(value) && hasExactlyKeys(value, approvedWindowFields) && hasApprovedWindowFields(value);
}

export function isMonitoringApprovedWindow(value: unknown): value is MonitoringApprovedWindow {
  return (
    isPlainRecord(value) &&
    hasExactlyKeys(value, [...approvedWindowFields, 'approval']) &&
    hasApprovedWindowFields(value) &&
    isPlainRecord(value.approval) &&
    hasExactlyKeys(value.approval, ['approvedByUserId', 'approvedAtUtc']) &&
    isBoundedPlainText(value.approval.approvedByUserId, 128) &&
    isIsoUtcTimestamp(value.approval.approvedAtUtc)
  );
}
