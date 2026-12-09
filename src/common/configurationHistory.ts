import type { ProviderName } from './provider';

/**
 * Configuration history contracts.
 *
 * Provider engines write the stored artifacts (index, body, coverage, purge outcome) and own their paths;
 * the API reads them under current authorization and serves the generic DTOs below. The API writes the
 * settings and publishes purge commands. Per-type projection catalogues stay in the provider engines.
 *
 * Core feature: core/specs/monitoring/configuration-history/configuration-history.md
 */
export const CONFIGURATION_HISTORY_SCHEMA_VERSION = 1 as const;

/** Upper bound on any company's retention window. */
export const CONFIGURATION_HISTORY_MAX_RETENTION_DAYS = 180 as const;

/** Bounds shared by producers and readers. */
export const CONFIGURATION_HISTORY_MAX_CHANGED_PATHS = 200 as const;
export const CONFIGURATION_HISTORY_MAX_ATTRIBUTION_CANDIDATES = 10 as const;
export const CONFIGURATION_HISTORY_MAX_PAGE_SIZE = 200 as const;

/** Why a version entry exists. Re-baselines are hidden from change views by default. */
export const CONFIGURATION_HISTORY_CHANGE_REASONS = [
  'baseline',
  'observed-change',
  'catalogue-change',
  'provider-schema-change',
  'recreated',
  'deleted',
] as const;
export type ConfigurationHistoryChangeReason = (typeof CONFIGURATION_HISTORY_CHANGE_REASONS)[number];

export const CONFIGURATION_HISTORY_REBASELINE_REASONS = ['catalogue-change', 'provider-schema-change'] as const;
export type ConfigurationHistoryRebaselineReason = (typeof CONFIGURATION_HISTORY_REBASELINE_REASONS)[number];

/** Why an interval has no complete observation. A gap is never evidence of "unchanged". */
export const CONFIGURATION_HISTORY_GAP_REASONS = [
  'scan-failed',
  'collection-incomplete',
  'collection-cached',
  'permission-limited',
  'capture-failed',
] as const;
export type ConfigurationHistoryGapReason = (typeof CONFIGURATION_HISTORY_GAP_REASONS)[number];

/**
 * Catalogue-declared path classes that need a field permission in addition to resource read access.
 * The API maps each class to an existing resource-detail permission (`tags` -> `resource_tags.view`).
 */
export const CONFIGURATION_HISTORY_FIELD_AUTHORIZATION_CLASSES = ['tags'] as const;
export type ConfigurationHistoryFieldAuthorizationClass = (typeof CONFIGURATION_HISTORY_FIELD_AUTHORIZATION_CLASSES)[number];

/** Effective JSON Pointer prefixes per field class, including both sides of a reported change. */
export type ConfigurationHistoryFieldClassPaths = Partial<Record<ConfigurationHistoryFieldAuthorizationClass, string[]>>;

export type ConfigurationHistoryResourceSupport = 'supported' | 'unsupported';

/** Result of comparing two points in time. `unknown` means a gap prevents a confident answer. */
export type ConfigurationHistoryIntervalState = 'changed' | 'unchanged' | 'unknown';

// ---------------------------------------------------------------------------
// Settings (API-written, engine-read)
// ---------------------------------------------------------------------------

/** Company consent. Missing settings mean not enabled. */
export type ConfigurationHistoryCompanySettings = {
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  /** Effective retention window in days, 1 to CONFIGURATION_HISTORY_MAX_RETENTION_DAYS. */
  retentionDays: number;
  updatedAt: string;
} & ({ enabled: true; companyConsentGeneration: string } | { enabled: false; companyConsentGeneration?: never });

/** Per-cloud-account inclusion. Only meaningful while the company setting is enabled. */
export type ConfigurationHistoryCloudAccountSettings = {
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  updatedAt: string;
} & ({ included: true; accountConsentGeneration: string } | { included: false; accountConsentGeneration?: never });

/** Request body for the company settings update; cloud accounts omitted from the list keep their inclusion. */
export interface ConfigurationHistorySettingsUpdateRequest {
  enabled: boolean;
  cloudAccounts?: Array<{ cloudAccountId: string; included: boolean }>;
}

// ---------------------------------------------------------------------------
// Stored artifacts (engine-written)
// ---------------------------------------------------------------------------

export interface ConfigurationHistoryObservation {
  observedAt: string;
  runId: string;
  providerSchemaVersion: string;
  catalogueVersion: string;
}

export interface ConfigurationHistoryGap {
  /** Last confirmed observation before the gap, when one exists. */
  from?: string;
  /** Next confirmed observation, or absent while the gap is open. */
  to?: string;
  reason: ConfigurationHistoryGapReason;
}

export type ConfigurationHistoryActorType = 'user' | 'service-principal' | 'managed-identity' | 'platform' | 'unknown';
export type ConfigurationHistoryAttributionSource = 'activity-log' | 'resource-graph-changes' | 'cloudtrail';

/** Compact, retained copy of one activity event; survives expiry of the source activity evidence. */
export interface ConfigurationHistoryAttributionCandidate {
  source: ConfigurationHistoryAttributionSource;
  /** Candidate event time; never a proven configuration-change time. */
  eventTime: string;
  operation: string;
  outcome: 'succeeded' | 'failed' | 'unknown';
  actorType: ConfigurationHistoryActorType;
  actorDisplayName?: string;
  correlationId?: string;
}

/**
 * `linked`: candidates found. `none-found`: activity was available and had no match.
 * `unavailable`: activity evidence could not be read. `pending`: late reconciliation may still add candidates.
 */
export type ConfigurationHistoryAttributionStatus = 'linked' | 'none-found' | 'unavailable' | 'pending';

export interface ConfigurationHistoryAttribution {
  status: ConfigurationHistoryAttributionStatus;
  /** Window searched: previous confirmed observation (exclusive) to this observation (inclusive). */
  windowStart: string;
  windowEnd: string;
  candidates: ConfigurationHistoryAttributionCandidate[];
}

/** One timeline entry. Several versions may reference the same body (for example A -> B -> A). */
export type ConfigurationHistoryVersion = ConfigurationHistoryObservation & {
  /** Strictly increasing per resource, starting at 1. */
  sequence: number;
  /** Provider-issued instance identity, when the type has one. */
  instanceId?: string;
  /** JSON Pointers that changed against the previous version; empty for baselines and deletions. */
  changedPaths: string[];
  changedPathsTruncated?: boolean;
  fieldClassPaths?: ConfigurationHistoryFieldClassPaths;
  attribution?: ConfigurationHistoryAttribution;
} & ({ reason: 'deleted'; bodyDigest?: never } | { reason: Exclude<ConfigurationHistoryChangeReason, 'deleted'>; bodyDigest: string });

/** Exact company, cloud account and native registration under which an observation is retained. */
export interface ConfigurationHistoryScope {
  provider: ProviderName;
  companyId: string;
  companyConsentGeneration: string;
  cloudAccountId: string;
  accountConsentGeneration: string;
  /** Native scope ID: Azure subscription ID or AWS account ID. */
  providerScopeId: string;
  scopeRegistrationRevision: string;
}

/** Per-resource index: the authority for a resource's timeline. */
export interface ConfigurationHistoryIndex extends ConfigurationHistoryScope {
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  /** Fresh identity when a resource starts a new timeline, including after its old index expires. */
  timelineId: string;
  /** Provider resource identity (lowercase ARM ID for Azure). */
  resourceId: string;
  resourceType: string;
  firstObservedAt: string;
  /** Latest complete observation, including effective schema and catalogue after an unchanged observation. */
  latestObservation: ConfigurationHistoryObservation;
  gaps: ConfigurationHistoryGap[];
  /** Ordered by sequence; observation times never decrease. */
  versions: ConfigurationHistoryVersion[];
  updatedAt: string;
}

/** Write-once projected configuration keyed by its canonical SHA-256 digest. */
export interface ConfigurationHistoryBody {
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  provider: ProviderName;
  resourceType: string;
  digestAlgorithm: 'sha256';
  digest: string;
  /** Default-deny configuration projection. Never contains secret or unprojected values. */
  configuration: Record<string, unknown>;
}

export type ConfigurationHistoryDeletionProofState = 'proven' | 'unproven' | 'not-applicable';

export type ConfigurationHistoryTypeCoverage = {
  resourceType: string;
  runId: string;
  observedAt: string;
} & (
  | { status: 'unsupported'; deletionProof: 'not-applicable' }
  | { status: 'gap'; gapReason: ConfigurationHistoryGapReason; deletionProof: 'unproven' }
  | { status: 'observed'; resourceCount: number; newVersionCount: number; deletionProof: ConfigurationHistoryDeletionProofState }
);

/** Latest coverage per resource family. Component refreshes advance only the families they attempted. */
export interface ConfigurationHistoryCoverage extends ConfigurationHistoryScope {
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  updatedAt: string;
  /** True only when the latest attempt for every supported family was complete. */
  complete: boolean;
  types: ConfigurationHistoryTypeCoverage[];
}

// ---------------------------------------------------------------------------
// Purge (API -> engine command, engine-written outcome)
// ---------------------------------------------------------------------------

/** A durable revocation. Its target stays the same if the company or account opts back in. */
export type ConfigurationHistoryPurgeTarget = Pick<ConfigurationHistoryScope, 'provider' | 'companyId' | 'companyConsentGeneration'> &
  (
    | {
        reason: 'disabled';
        cloudAccountId?: never;
        accountConsentGeneration?: never;
        providerScopeId?: never;
        scopeRegistrationRevision?: never;
      }
    | (Pick<ConfigurationHistoryScope, 'cloudAccountId' | 'accountConsentGeneration'> & {
        reason: 'account-removed' | 'account-offboarded';
        providerScopeId?: never;
        scopeRegistrationRevision?: never;
      })
    | (Pick<ConfigurationHistoryScope, 'cloudAccountId' | 'accountConsentGeneration' | 'providerScopeId' | 'scopeRegistrationRevision'> & {
        reason: 'scope-offboarded';
      })
  );

export type ConfigurationHistoryPurgeReason = ConfigurationHistoryPurgeTarget['reason'];

export type ConfigurationHistoryPurgeCommand = ConfigurationHistoryPurgeTarget & {
  kind: 'configuration-history-purge';
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  requestId: string;
  requestedAt: string;
};

export type ConfigurationHistoryPurgeStatus = 'completed' | 'failed';

export type ConfigurationHistoryPurgeOutcome = ConfigurationHistoryPurgeTarget & {
  schemaVersion: typeof CONFIGURATION_HISTORY_SCHEMA_VERSION;
  requestId: string;
  status: ConfigurationHistoryPurgeStatus;
  completedAt: string;
  deletedObjectCount?: number;
  reasonCode?: string;
};

// ---------------------------------------------------------------------------
// Public API DTOs (generic; no provider-service branches)
// ---------------------------------------------------------------------------

export interface ConfigurationHistoryNotEnabledResponse {
  status: 'not-enabled';
}

export interface ConfigurationHistoryRetentionInfo {
  retentionDays: number;
  windowStart: string;
}

/** Public projection produced by projectConfigurationHistoryVersionSummary after authorization. */
export type ConfigurationHistoryVersionSummary = Pick<
  ConfigurationHistoryVersion,
  'sequence' | 'reason' | 'observedAt' | 'providerSchemaVersion' | 'catalogueVersion' | 'changedPaths' | 'changedPathsTruncated' | 'attribution'
> & {
  /** Opaque API version reference bound to the current scope and timeline. */
  versionId: string;
  rebaseline: boolean;
  bodyDigest?: never;
  fieldClassPaths?: never;
  runId?: never;
  instanceId?: never;
};

/** Maps only public fields, using field and Change Monitoring authorization derived by the API. */
export function projectConfigurationHistoryVersionSummary(
  version: ConfigurationHistoryVersion,
  versionId: string,
  access: {
    allowedFieldClasses: readonly ConfigurationHistoryFieldAuthorizationClass[];
    canReadAttribution: boolean;
  }
): ConfigurationHistoryVersionSummary {
  const withheldPrefixes = CONFIGURATION_HISTORY_FIELD_AUTHORIZATION_CLASSES.filter(
    fieldClass => !access.allowedFieldClasses.includes(fieldClass)
  ).flatMap(fieldClass => version.fieldClassPaths?.[fieldClass] ?? []);
  if (!access.allowedFieldClasses.includes('tags')) withheldPrefixes.push('/tags');

  const summary: ConfigurationHistoryVersionSummary = {
    versionId,
    sequence: version.sequence,
    reason: version.reason,
    observedAt: version.observedAt,
    providerSchemaVersion: version.providerSchemaVersion,
    catalogueVersion: version.catalogueVersion,
    rebaseline: CONFIGURATION_HISTORY_REBASELINE_REASONS.some(reason => reason === version.reason),
    changedPaths: version.changedPaths.filter(
      path => !withheldPrefixes.some(prefix => path === prefix || path.startsWith(prefix + '/') || prefix.startsWith(path + '/'))
    ),
  };
  if (version.changedPathsTruncated !== undefined && withheldPrefixes.length === 0) {
    summary.changedPathsTruncated = version.changedPathsTruncated;
  }
  if (access.canReadAttribution && version.attribution) {
    const { status, windowStart, windowEnd, candidates } = version.attribution;
    summary.attribution = {
      status,
      windowStart,
      windowEnd,
      candidates: candidates.map(({ source, eventTime, operation, outcome, actorType, actorDisplayName, correlationId }) => ({
        source,
        eventTime,
        operation,
        outcome,
        actorType,
        actorDisplayName,
        correlationId,
      })),
    };
  }
  return summary;
}

export interface ConfigurationHistoryVersionListQuery {
  includeRebaselines?: boolean;
  cursor?: string;
  limit?: number;
}

export interface ConfigurationHistoryVersionListResponse {
  status: 'enabled';
  provider: ProviderName;
  providerScopeId: string;
  resourceId: string;
  resourceType: string;
  support: ConfigurationHistoryResourceSupport;
  deleted: boolean;
  retention: ConfigurationHistoryRetentionInfo;
  latestObservation?: ConfigurationHistoryObservation;
  gaps: ConfigurationHistoryGap[];
  /** Newest first. */
  versions: ConfigurationHistoryVersionSummary[];
  hiddenRebaselineCount: number;
  nextCursor?: string;
}

export interface ConfigurationHistoryVersionContentResponse {
  status: 'enabled';
  resourceId: string;
  version: ConfigurationHistoryVersionSummary;
  /** Absent for `deleted` versions. Paths in withheld field classes are removed. */
  configuration?: Record<string, unknown>;
  withheldFieldClasses: ConfigurationHistoryFieldAuthorizationClass[];
}

export type ConfigurationHistoryChangeKind = 'added' | 'removed' | 'modified';

export interface ConfigurationHistoryPropertyChange {
  path: string;
  kind: ConfigurationHistoryChangeKind;
  before?: unknown;
  after?: unknown;
}

export interface ConfigurationHistoryDifferenceQuery {
  fromVersionId: string;
  toVersionId: string;
}

export interface ConfigurationHistoryDifferenceResponse {
  status: 'enabled';
  resourceId: string;
  from: ConfigurationHistoryVersionSummary;
  to: ConfigurationHistoryVersionSummary;
  /** `unknown` when a gap lies between the two versions' observations. */
  interval: ConfigurationHistoryIntervalState;
  gaps: ConfigurationHistoryGap[];
  changes: ConfigurationHistoryPropertyChange[];
  withheldFieldClasses: ConfigurationHistoryFieldAuthorizationClass[];
}

export interface ConfigurationHistoryChangedSinceQuery {
  since: string;
  includeRebaselines?: boolean;
  includeDeleted?: boolean;
  cursor?: string;
  limit?: number;
}

export interface ConfigurationHistoryChangedSinceItem {
  providerScopeId: string;
  resourceId: string;
  resourceType: string;
  deleted: boolean;
  latestVersion: ConfigurationHistoryVersionSummary;
  versionCountSince: number;
}

/** Coverage for the returned page; a page can be complete while later pages are pending. */
export interface ConfigurationHistoryPageCoverage {
  complete: boolean;
  gapResourceCount: number;
  unsupportedTypeCount: number;
}

export interface ConfigurationHistoryChangedSinceResponse {
  status: 'enabled';
  since: string;
  retention: ConfigurationHistoryRetentionInfo;
  items: ConfigurationHistoryChangedSinceItem[];
  coverage: ConfigurationHistoryPageCoverage;
  nextCursor?: string;
}

export type ConfigurationHistoryResponse<T> = T | ConfigurationHistoryNotEnabledResponse;
