import { ProviderName } from '../../common/provider';
import type { Tags } from '../../tags/tags';
import { hasExactlyKeys, isIsoUtcTimestamp, isPlainRecord, isReportEntityId, isReportGuid } from '../shared/reportingIds';
import {
  MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS,
  MONITORING_REPORT_EXTERNAL_SERVICES,
  MONITORING_REPORT_LIMITS,
  type MonitoringReportExternalEvidenceKind,
  type MonitoringReportExternalService,
  type MonitoringReportExternalSource,
  type MonitoringReportResourceCoverageRow,
} from './contracts';
import { isMonitoringCoverageInputRowCoverage, isMonitoringReportExternalSource } from './validation';

/**
 * Private, policy-neutral coverage evidence that the Azure engine writes beside the monitoring report. The API and the
 * report worker re-apply the company's current monitoring policy to it. It is never served to a browser.
 */
export const MONITORING_COVERAGE_INPUT_FILE = 'monitoring-coverage-input.json';
/**
 * `bytes` bounds the raw artifact for readers. The reader checks it before parsing, since a parsed value no longer has a
 * size. Writers keep to `writerBytes` until every reader accepts `bytes`. Rule IDs per row are bounded only by the
 * artifact size, as in the first version.
 */
export const MONITORING_COVERAGE_INPUT_LIMITS = {
  rows: 10_000,
  tagResources: 20_000,
  bytes: 16 * 1024 * 1024,
  writerBytes: 8 * 1024 * 1024,
} as const;

export interface MonitoringCoverageInputRow {
  /** Lowercase ARM resource ID within the bound subscription. */
  resourceId: string;
  /**
   * The native result before company policy: no tier, criticality, custom alert, availability action, policy exclusion
   * or external credit.
   */
  coverage: MonitoringReportResourceCoverageRow;
  /** Lowercase IDs of the enabled alert rules covering the resource. */
  ruleIds: readonly string[];
}

export interface MonitoringCoverageTagResource {
  id: string;
  name?: string;
  location?: string;
  type?: string;
  sku?: string | { name?: string; tier?: string };
  /** Effective Azure tags. An empty object means the resource has no tags; absent means they could not be read. */
  tags?: Readonly<Record<string, string>>;
  spottoTags?: Tags;
}

/** Version 2 evidence used to rebuild the external monitoring summary after policy projection. */
export interface MonitoringCoverageInputExternal {
  sources: readonly MonitoringReportExternalSource[];
  /**
   * Services seen without resource-level evidence, with the kinds that showed them. A resource-level kind appears here
   * when its source showed the service but not its resources, such as a partner list that could not be read.
   */
  presence: readonly { service: MonitoringReportExternalService; kinds: readonly MonitoringReportExternalEvidenceKind[] }[];
}

interface MonitoringCoverageInputBase {
  artifactGeneration: { runId: string; generatedAt: string };
  scope: { providerName: `${ProviderName.Azure}`; providerScopeId: string };
  companyId: string;
  rows: readonly MonitoringCoverageInputRow[];
  tagResources: readonly MonitoringCoverageTagResource[];
}

/** Readers accept both versions. Version 1 has no external evidence or causes; version 2 always carries `external`. */
export type MonitoringCoverageInput =
  | (MonitoringCoverageInputBase & { schemaVersion: 1; external?: never })
  | (MonitoringCoverageInputBase & { schemaVersion: 2; external: MonitoringCoverageInputExternal });

/** The generation the input must belong to: the report it was written with. */
export interface MonitoringCoverageInputBinding {
  companyId: string;
  providerScopeId: string;
  artifactGeneration: { runId: string; generatedAt: string };
}

const RULE_TYPE =
  /\/providers\/(?:microsoft\.insights\/(?:metricalerts|activitylogalerts|scheduledqueryrules)|microsoft\.alertsmanagement\/smartdetectoralertrules)\/[^/]+$/;
/** Version 2 adds managed Prometheus rule groups. */
const PROMETHEUS_RULE_TYPE = /\/providers\/microsoft\.alertsmanagement\/prometheusrulegroups\/[^/]+$/;
const VERSION_TWO_ROW_FIELDS = [
  'external',
  'externalExclusions',
  'creditPath',
  'primaryCause',
  'uncertaintyRuleIds',
  'platformHealthRuleIds',
] as const;

/** Checks a record's own values one at a time, stopping at the first failure without copying them. */
function everyOwnValue(record: Record<string, unknown>, check: (value: unknown) => boolean): boolean {
  for (const key in record) if (Object.prototype.hasOwnProperty.call(record, key) && !check(record[key])) return false;
  return true;
}

/** Rejects sparse arrays, whose holes `every` would skip. */
function isDenseArray(value: unknown): value is unknown[] {
  if (!Array.isArray(value)) return false;
  for (let index = 0; index < value.length; index += 1) if (!(index in value)) return false;
  return true;
}
const isOptionalString = (value: unknown) => value === undefined || typeof value === 'string';

function isScopedId(value: unknown, prefix: string): value is string {
  return (
    typeof value === 'string' &&
    value.length <= 2048 &&
    value === value.trim() &&
    value.toLowerCase().startsWith(prefix) &&
    !/[\\\p{Cc}]/u.test(value) &&
    value
      .slice(prefix.length)
      .split('/')
      .every(segment => segment !== '' && segment !== '.' && segment !== '..')
  );
}

function isTagResource(value: unknown, prefix: string): value is MonitoringCoverageTagResource {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, ['id'], ['name', 'location', 'type', 'sku', 'tags', 'spottoTags'])) return false;
  const { id, name, location, type, sku, tags, spottoTags } = value;
  return (
    isScopedId(id, prefix) &&
    [name, location, type].every(isOptionalString) &&
    (sku === undefined ||
      typeof sku === 'string' ||
      (isPlainRecord(sku) && hasExactlyKeys(sku, [], ['name', 'tier']) && isOptionalString(sku.name) && isOptionalString(sku.tier))) &&
    (tags === undefined || (isPlainRecord(tags) && everyOwnValue(tags, tag => typeof tag === 'string'))) &&
    (spottoTags === undefined ||
      (isPlainRecord(spottoTags) &&
        Object.values(spottoTags).every(
          tag =>
            isPlainRecord(tag) && hasExactlyKeys(tag, ['v', 'a']) && typeof tag.v === 'string' && typeof tag.a === 'number' && Number.isFinite(tag.a)
        )))
  );
}

function isExternal(value: unknown): value is MonitoringCoverageInputExternal {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, ['sources', 'presence'])) return false;
  const { sources, presence } = value;
  return (
    Array.isArray(sources) &&
    // Sizes are checked before anything iterates or copies the lists.
    sources.length <= MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS.length &&
    isDenseArray(sources) &&
    sources.every(isMonitoringReportExternalSource) &&
    new Set(sources.map(source => (source as MonitoringReportExternalSource).kind)).size === sources.length &&
    Array.isArray(presence) &&
    presence.length <= MONITORING_REPORT_LIMITS.externalServices &&
    isDenseArray(presence) &&
    new Set(presence.map(entry => (isPlainRecord(entry) ? entry.service : undefined))).size === presence.length &&
    presence.every(
      entry =>
        isPlainRecord(entry) &&
        hasExactlyKeys(entry, ['service', 'kinds']) &&
        (MONITORING_REPORT_EXTERNAL_SERVICES as readonly unknown[]).includes(entry.service) &&
        Array.isArray(entry.kinds) &&
        entry.kinds.length > 0 &&
        entry.kinds.length <= MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS.length &&
        isDenseArray(entry.kinds) &&
        new Set(entry.kinds).size === entry.kinds.length &&
        entry.kinds.every(kind => (MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS as readonly unknown[]).includes(kind))
    )
  );
}

/** Policy is applied when coverage is read, so a stored row carries none of its results. */
function isPolicyNeutral(coverage: MonitoringReportResourceCoverageRow): boolean {
  return (
    coverage.monitoringTier === undefined &&
    coverage.criticality === undefined &&
    coverage.customAlert === undefined &&
    coverage.availabilityActionId === undefined &&
    coverage.coverageReason !== 'monitoring-tier-unverified' &&
    (coverage.state !== 'excluded' || coverage.exclusionReason === 'resource-type') &&
    coverage.creditPath?.kind !== 'external'
  );
}

/**
 * Validates the private coverage input and, when given, its binding to the report generation. The reader still checks
 * that each row's target ID is the hash of its resource ID and that the row count matches the report.
 */
export function isMonitoringCoverageInput(value: unknown, expected?: MonitoringCoverageInputBinding): value is MonitoringCoverageInput {
  if (!isPlainRecord(value)) return false;
  const version = value.schemaVersion;
  if (version !== 1 && version !== 2) return false;
  const base = ['schemaVersion', 'artifactGeneration', 'scope', 'companyId', 'rows', 'tagResources'];
  if (!hasExactlyKeys(value, version === 2 ? [...base, 'external'] : base)) return false;
  const { artifactGeneration, scope, companyId, rows, tagResources } = value;
  if (
    !isReportEntityId(companyId) ||
    !isPlainRecord(scope) ||
    !hasExactlyKeys(scope, ['providerName', 'providerScopeId']) ||
    scope.providerName !== ProviderName.Azure ||
    !isReportGuid(scope.providerScopeId) ||
    !isPlainRecord(artifactGeneration) ||
    !hasExactlyKeys(artifactGeneration, ['runId', 'generatedAt']) ||
    !isReportEntityId(artifactGeneration.runId) ||
    !isIsoUtcTimestamp(artifactGeneration.generatedAt) ||
    (expected !== undefined &&
      (companyId !== expected.companyId ||
        scope.providerScopeId.toLowerCase() !== expected.providerScopeId.toLowerCase() ||
        artifactGeneration.runId !== expected.artifactGeneration.runId ||
        artifactGeneration.generatedAt !== expected.artifactGeneration.generatedAt)) ||
    !Array.isArray(rows) ||
    rows.length > MONITORING_COVERAGE_INPUT_LIMITS.rows ||
    !isDenseArray(rows) ||
    !Array.isArray(tagResources) ||
    tagResources.length > MONITORING_COVERAGE_INPUT_LIMITS.tagResources ||
    !isDenseArray(tagResources) ||
    (version === 2 && !isExternal(value.external))
  )
    return false;

  const prefix = `/subscriptions/${scope.providerScopeId.toLowerCase()}/`;
  const tagIds = new Set<string>();
  for (const entry of tagResources) {
    if (!isTagResource(entry, prefix)) return false;
    const id = entry.id.toLowerCase();
    if (tagIds.has(id)) return false;
    tagIds.add(id);
  }
  const rowIds = new Set<string>();
  for (const row of rows) {
    if (!isPlainRecord(row) || !hasExactlyKeys(row, ['resourceId', 'coverage', 'ruleIds'])) return false;
    const { resourceId, coverage, ruleIds } = row;
    if (
      !isScopedId(resourceId, prefix) ||
      resourceId !== resourceId.toLowerCase() ||
      rowIds.has(resourceId) ||
      !tagIds.has(resourceId) ||
      !isMonitoringCoverageInputRowCoverage(coverage) ||
      !isPolicyNeutral(coverage) ||
      (version === 1 && VERSION_TWO_ROW_FIELDS.some(field => coverage[field] !== undefined)) ||
      !isDenseArray(ruleIds) ||
      // Types are checked before the IDs are copied into a set.
      !ruleIds.every(id => typeof id === 'string') ||
      new Set(ruleIds).size !== ruleIds.length ||
      !ruleIds.every(
        id =>
          isScopedId(id, prefix) &&
          id === id.toLowerCase() &&
          (RULE_TYPE.test(id) || (version === 2 && PROMETHEUS_RULE_TYPE.test(id))) &&
          tagIds.has(id)
      )
    )
      return false;
    rowIds.add(resourceId);
  }
  return true;
}
