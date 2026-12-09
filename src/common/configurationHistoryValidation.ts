import {
  CONFIGURATION_HISTORY_CHANGE_REASONS,
  CONFIGURATION_HISTORY_FIELD_AUTHORIZATION_CLASSES,
  CONFIGURATION_HISTORY_GAP_REASONS,
  CONFIGURATION_HISTORY_MAX_ATTRIBUTION_CANDIDATES,
  CONFIGURATION_HISTORY_MAX_CHANGED_PATHS,
  CONFIGURATION_HISTORY_MAX_RETENTION_DAYS,
  CONFIGURATION_HISTORY_REBASELINE_REASONS,
  CONFIGURATION_HISTORY_SCHEMA_VERSION,
  type ConfigurationHistoryBody,
  type ConfigurationHistoryChangeReason,
  type ConfigurationHistoryCloudAccountSettings,
  type ConfigurationHistoryCompanySettings,
  type ConfigurationHistoryIndex,
  type ConfigurationHistoryObservation,
  type ConfigurationHistoryPurgeCommand,
  type ConfigurationHistoryRebaselineReason,
  type ConfigurationHistoryVersion,
} from './configurationHistory';
import { ProviderName } from './provider';
import {
  assertExactKeys,
  assertPlainJson,
  isRecord,
  isString as isNonEmptyString,
  isOptionalString as isOptionalNonEmptyString,
} from './validationHelpers';

const DAY_MS = 24 * 60 * 60 * 1000;
const SHA256_HEX = /^[0-9a-f]{64}$/;
const STORAGE_ID = /^[A-Za-z0-9_-]{1,128}$/;
const JSON_POINTER = /^(?:\/(?:[^~/]|~[01])*)+$/;
const PROVIDERS = new Set<string>(Object.values(ProviderName));
const CHANGE_REASONS = new Set<string>(CONFIGURATION_HISTORY_CHANGE_REASONS);
const REBASELINE_REASONS = new Set<string>(CONFIGURATION_HISTORY_REBASELINE_REASONS);
const GAP_REASONS = new Set<string>(CONFIGURATION_HISTORY_GAP_REASONS);
const FIELD_CLASSES = new Set<string>(CONFIGURATION_HISTORY_FIELD_AUTHORIZATION_CLASSES);
const ATTRIBUTION_STATUSES = new Set(['linked', 'none-found', 'unavailable', 'pending']);
const ATTRIBUTION_SOURCES = new Set(['activity-log', 'resource-graph-changes', 'cloudtrail']);
const ACTOR_TYPES = new Set(['user', 'service-principal', 'managed-identity', 'platform', 'unknown']);
const OUTCOMES = new Set(['succeeded', 'failed', 'unknown']);
const time = (value: string): number => Date.parse(value);
const isStorageId = (value: unknown): value is string => typeof value === 'string' && STORAGE_ID.test(value);
const isJsonPointer = (value: unknown): value is string => typeof value === 'string' && JSON_POINTER.test(value);

function isTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const milliseconds = time(value);
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString() === value;
}

function isObservation(value: unknown): value is ConfigurationHistoryObservation {
  return (
    isRecord(value) &&
    isTimestamp(value.observedAt) &&
    isNonEmptyString(value.runId) &&
    isNonEmptyString(value.providerSchemaVersion) &&
    isNonEmptyString(value.catalogueVersion)
  );
}

function isPointerList(value: unknown, limit: number): boolean {
  return Array.isArray(value) && value.length <= limit && Array.from(value).every(isJsonPointer) && new Set(value).size === value.length;
}

/** True for a valid lowercase hex SHA-256 digest. */
export function isConfigurationHistoryDigest(value: unknown): value is string {
  return typeof value === 'string' && SHA256_HEX.test(value);
}

/** True for an integer retention window from 1 to the shared maximum. */
export function isConfigurationHistoryRetentionDays(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= CONFIGURATION_HISTORY_MAX_RETENTION_DAYS;
}

export function isConfigurationHistoryRebaselineReason(reason: ConfigurationHistoryChangeReason): reason is ConfigurationHistoryRebaselineReason {
  return REBASELINE_REASONS.has(reason);
}

/** Start of the retention window ending at `now`. */
export function getConfigurationHistoryRetentionWindowStart(now: Date | string, retentionDays: number): string {
  if (!isConfigurationHistoryRetentionDays(retentionDays)) throw new RangeError('retentionDays is out of range');
  const nowMs = typeof now === 'string' ? (isTimestamp(now) ? time(now) : NaN) : now.getTime();
  if (Number.isNaN(nowMs)) throw new RangeError('now is not a valid time');
  return new Date(nowMs - retentionDays * DAY_MS).toISOString();
}

/**
 * The version in force at `at`: the latest version observed at or before `at`.
 * Returns undefined before the first version, and the `deleted` version when the resource was deleted by then.
 * A gap around `at` is reported by the caller from `index.gaps`; this helper does not hide it.
 */
export function resolveConfigurationHistoryVersionAt(
  index: Pick<ConfigurationHistoryIndex, 'versions'>,
  at: Date | string
): ConfigurationHistoryVersion | undefined {
  const atMs = typeof at === 'string' ? (isTimestamp(at) ? time(at) : NaN) : at.getTime();
  if (Number.isNaN(atMs)) return undefined;
  let found: ConfigurationHistoryVersion | undefined;
  for (const version of index.versions) {
    if (time(version.observedAt) > atMs) break;
    found = version;
  }
  return found;
}

export function isConfigurationHistoryCompanySettings(value: unknown): value is ConfigurationHistoryCompanySettings {
  return (
    isRecord(value) &&
    value.schemaVersion === CONFIGURATION_HISTORY_SCHEMA_VERSION &&
    typeof value.enabled === 'boolean' &&
    (value.enabled ? isStorageId(value.companyConsentGeneration) : value.companyConsentGeneration === undefined) &&
    isConfigurationHistoryRetentionDays(value.retentionDays) &&
    isTimestamp(value.updatedAt)
  );
}

export function isConfigurationHistoryCloudAccountSettings(value: unknown): value is ConfigurationHistoryCloudAccountSettings {
  return (
    isRecord(value) &&
    value.schemaVersion === CONFIGURATION_HISTORY_SCHEMA_VERSION &&
    typeof value.included === 'boolean' &&
    (value.included ? isStorageId(value.accountConsentGeneration) : value.accountConsentGeneration === undefined) &&
    isTimestamp(value.updatedAt)
  );
}

function isAttribution(value: unknown, observedAt: string): boolean {
  if (value === undefined) return true;
  if (!isRecord(value) || !ATTRIBUTION_STATUSES.has(value.status as string)) return false;
  if (value.windowEnd !== observedAt || !isTimestamp(value.windowStart)) return false;
  const start = time(value.windowStart);
  const end = time(observedAt);
  if (start > end) return false;
  if (!Array.isArray(value.candidates) || value.candidates.length > CONFIGURATION_HISTORY_MAX_ATTRIBUTION_CANDIDATES) return false;
  if ((value.status === 'linked') !== value.candidates.length > 0) return false;
  return Array.from(value.candidates).every(
    candidate =>
      isRecord(candidate) &&
      ATTRIBUTION_SOURCES.has(candidate.source as string) &&
      isTimestamp(candidate.eventTime) &&
      time(candidate.eventTime) > start &&
      time(candidate.eventTime) <= end &&
      isNonEmptyString(candidate.operation) &&
      OUTCOMES.has(candidate.outcome as string) &&
      ACTOR_TYPES.has(candidate.actorType as string) &&
      isOptionalNonEmptyString(candidate.actorDisplayName) &&
      isOptionalNonEmptyString(candidate.correlationId)
  );
}

function isFieldClassPaths(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return Object.entries(value).every(([key, paths]) => FIELD_CLASSES.has(key) && isPointerList(paths, CONFIGURATION_HISTORY_MAX_CHANGED_PATHS));
}

function isVersion(value: unknown): value is ConfigurationHistoryVersion {
  if (!isRecord(value)) return false;
  if (!Number.isSafeInteger(value.sequence) || (value.sequence as number) < 1) return false;
  if (!CHANGE_REASONS.has(value.reason as string)) return false;
  if ((value.sequence === 1) !== (value.reason === 'baseline')) return false;
  if (value.reason === 'baseline' && value.attribution !== undefined) return false;
  if (value.reason === 'deleted' ? value.bodyDigest !== undefined : !isConfigurationHistoryDigest(value.bodyDigest)) return false;
  if (!isOptionalNonEmptyString(value.instanceId)) return false;
  const paths = value.changedPaths;
  if (!Array.isArray(paths) || !isPointerList(paths, CONFIGURATION_HISTORY_MAX_CHANGED_PATHS)) return false;
  if ((value.reason === 'baseline' || value.reason === 'deleted') && (paths.length !== 0 || value.changedPathsTruncated === true)) return false;
  if (value.changedPathsTruncated !== undefined && typeof value.changedPathsTruncated !== 'boolean') return false;
  return isObservation(value) && isFieldClassPaths(value.fieldClassPaths) && isAttribution(value.attribution, value.observedAt);
}

function isGap(value: unknown): boolean {
  return (
    isRecord(value) &&
    GAP_REASONS.has(value.reason as string) &&
    (value.from === undefined || isTimestamp(value.from)) &&
    (value.to === undefined || isTimestamp(value.to)) &&
    (value.from === undefined || value.to === undefined || time(value.from as string) <= time(value.to as string))
  );
}

/**
 * Validates a stored per-resource index, including timeline ordering:
 * sequences strictly increase, observation times never decrease, and the watermark covers the last version.
 * A retained timeline may begin after the baseline, including with a boundary deletion preceding recreation.
 */
export function isConfigurationHistoryIndex(value: unknown): value is ConfigurationHistoryIndex {
  try {
    return isIndexUnsafe(value);
  } catch {
    return false;
  }
}

function isIndexUnsafe(value: unknown): value is ConfigurationHistoryIndex {
  if (!isRecord(value) || value.schemaVersion !== CONFIGURATION_HISTORY_SCHEMA_VERSION) return false;
  if (!PROVIDERS.has(value.provider as string)) return false;
  for (const key of [
    'companyId',
    'companyConsentGeneration',
    'cloudAccountId',
    'accountConsentGeneration',
    'providerScopeId',
    'scopeRegistrationRevision',
    'timelineId',
  ] as const) {
    if (!isStorageId(value[key])) return false;
  }
  if (!isNonEmptyString(value.resourceId) || !isNonEmptyString(value.resourceType)) return false;
  if (!isTimestamp(value.firstObservedAt) || !isTimestamp(value.updatedAt)) return false;
  const latest = value.latestObservation;
  if (!isObservation(latest)) return false;
  if (!Array.isArray(value.gaps) || !Array.from(value.gaps).every(isGap)) return false;
  const versions = value.versions;
  if (!Array.isArray(versions) || versions.length === 0) return false;
  const runIds = new Set<string>();
  let previous: ConfigurationHistoryVersion | undefined;
  for (const current of versions) {
    if (!isVersion(current) || runIds.has(current.runId)) return false;
    runIds.add(current.runId);
    if (previous && !isTimelineTransition(previous, current)) return false;
    previous = current;
  }
  const first = versions[0] as ConfigurationHistoryVersion;
  if (!previous || (first.reason === 'deleted' && versions.length === 1)) return false;
  return time(latest.observedAt) >= time(previous.observedAt) && time(value.firstObservedAt) <= time(first.observedAt);
}

function isTimelineTransition(previous: ConfigurationHistoryVersion, current: ConfigurationHistoryVersion): boolean {
  if (current.sequence <= previous.sequence || time(current.observedAt) < time(previous.observedAt)) return false;
  if (previous.reason === 'deleted' && current.reason !== 'recreated') return false;
  if (current.attribution && time(current.attribution.windowStart) < time(previous.observedAt)) return false;
  const requiresDifferentBody = current.reason === 'observed-change' || isConfigurationHistoryRebaselineReason(current.reason);
  return !requiresDifferentBody || current.bodyDigest !== previous.bodyDigest;
}

/** Validates a stored body envelope. Digest recomputation is the producer's and reader's responsibility. */
export function isConfigurationHistoryBody(value: unknown): value is ConfigurationHistoryBody {
  if (!isRecord(value) || Object.keys(value).length !== 6) return false;
  if (value.schemaVersion !== CONFIGURATION_HISTORY_SCHEMA_VERSION || !PROVIDERS.has(value.provider as string)) return false;
  if (!isNonEmptyString(value.resourceType) || value.digestAlgorithm !== 'sha256' || !isConfigurationHistoryDigest(value.digest)) return false;
  if (!isRecord(value.configuration)) return false;
  try {
    assertExactKeys(value, ['schemaVersion', 'provider', 'resourceType', 'digestAlgorithm', 'digest', 'configuration'], 'history body');
    assertPlainJson(value, 'history body');
    return true;
  } catch {
    return false;
  }
}

export function isConfigurationHistoryPurgeCommand(value: unknown): value is ConfigurationHistoryPurgeCommand {
  if (!isRecord(value) || value.kind !== 'configuration-history-purge' || value.schemaVersion !== CONFIGURATION_HISTORY_SCHEMA_VERSION) return false;
  if (!PROVIDERS.has(value.provider as string) || !isStorageId(value.requestId) || !isTimestamp(value.requestedAt)) return false;
  if (!isStorageId(value.companyId) || !isStorageId(value.companyConsentGeneration)) return false;
  const noScope = value.providerScopeId === undefined && value.scopeRegistrationRevision === undefined;
  if (value.reason === 'disabled') return noScope && value.cloudAccountId === undefined && value.accountConsentGeneration === undefined;
  if (!isStorageId(value.cloudAccountId) || !isStorageId(value.accountConsentGeneration)) return false;
  if (value.reason === 'account-removed' || value.reason === 'account-offboarded') return noScope;
  return value.reason === 'scope-offboarded' && isStorageId(value.providerScopeId) && isStorageId(value.scopeRegistrationRevision);
}
