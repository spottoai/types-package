import type {
  ConfigurationHistoryBody,
  ConfigurationHistoryChangeReason,
  ConfigurationHistoryDifferenceQuery,
  ConfigurationHistoryDifferenceResponse,
  ConfigurationHistoryIndex,
  ConfigurationHistoryPurgeCommand,
  ConfigurationHistoryResponse,
  ConfigurationHistoryVersionListResponse,
  ConfigurationHistoryVersionSummary,
  ConfigurationHistoryVersion,
} from '../index';
import {
  ProviderName,
  isConfigurationHistoryRebaselineReason,
  projectConfigurationHistoryVersionSummary,
  resolveConfigurationHistoryVersionAt,
} from '../index';

const digestA = 'a'.repeat(64);

const baseline: ConfigurationHistoryVersion = {
  sequence: 1,
  reason: 'baseline',
  observedAt: '2026-12-01T00:00:00.000Z',
  runId: 'run-1',
  bodyDigest: digestA,
  providerSchemaVersion: '2024-03-01',
  catalogueVersion: '1',
  changedPaths: [],
};

const deleted: ConfigurationHistoryVersion = {
  sequence: 2,
  reason: 'deleted',
  observedAt: '2026-12-02T00:00:00.000Z',
  runId: 'run-2',
  providerSchemaVersion: '2024-03-01',
  catalogueVersion: '1',
  changedPaths: [],
  attribution: {
    status: 'linked',
    windowStart: '2026-12-01T00:00:00.000Z',
    windowEnd: '2026-12-02T00:00:00.000Z',
    candidates: [
      {
        source: 'activity-log',
        eventTime: '2026-12-01T09:00:00.000Z',
        operation: 'Microsoft.Network/networkSecurityGroups/delete',
        outcome: 'succeeded',
        actorType: 'user',
      },
    ],
  },
};

const index: ConfigurationHistoryIndex = {
  schemaVersion: 1,
  timelineId: 'timeline-1',
  provider: ProviderName.Azure,
  companyId: 'company-1',
  companyConsentGeneration: 'company-consent-1',
  cloudAccountId: 'account-1',
  accountConsentGeneration: 'account-consent-1',
  providerScopeId: '00000000-0000-0000-0000-000000000001',
  scopeRegistrationRevision: 'registration-1',
  resourceId: '/subscriptions/00000000-0000-0000-0000-000000000001/resourcegroups/rg/providers/microsoft.network/networksecuritygroups/nsg',
  resourceType: 'microsoft.network/networksecuritygroups',
  firstObservedAt: baseline.observedAt,
  latestObservation: {
    observedAt: deleted.observedAt,
    runId: deleted.runId,
    providerSchemaVersion: deleted.providerSchemaVersion,
    catalogueVersion: deleted.catalogueVersion,
  },
  gaps: [{ from: baseline.observedAt, reason: 'collection-cached' }],
  versions: [baseline, deleted],
  updatedAt: deleted.observedAt,
};

const body: ConfigurationHistoryBody = {
  schemaVersion: 1,
  provider: ProviderName.Azure,
  resourceType: index.resourceType,
  digestAlgorithm: 'sha256',
  digest: digestA,
  configuration: { location: 'australiaeast', properties: { securityRules: [] } },
};

const purgeAll: ConfigurationHistoryPurgeCommand = {
  kind: 'configuration-history-purge',
  schemaVersion: 1,
  provider: ProviderName.Azure,
  requestId: 'purge-1',
  companyId: 'company-1',
  companyConsentGeneration: 'company-consent-1',
  reason: 'disabled',
  requestedAt: '2026-12-09T00:00:00.000Z',
};

const summary = projectConfigurationHistoryVersionSummary(baseline, 'version-a', { allowedFieldClasses: [], canReadAttribution: false });
// @ts-expect-error Stored versions cannot be serialized as public summaries, including through object spread.
const invalidSummary: ConfigurationHistoryVersionSummary = { ...baseline, versionId: 'version-a', rebaseline: false };

const notEnabled: ConfigurationHistoryResponse<ConfigurationHistoryVersionListResponse> = { status: 'not-enabled' };

const difference: ConfigurationHistoryDifferenceResponse = {
  status: 'enabled',
  resourceId: index.resourceId,
  from: summary,
  to: { ...summary, versionId: 'version-b', sequence: 3, reason: 'observed-change', changedPaths: ['/properties/securityRules'] },
  interval: 'unknown',
  gaps: index.gaps,
  changes: [{ path: '/properties/securityRules', kind: 'modified', before: [], after: [{ name: 'example-rule' }] }],
  withheldFieldClasses: ['tags'],
};
const differenceQuery: ConfigurationHistoryDifferenceQuery = { fromVersionId: difference.from.versionId, toVersionId: difference.to.versionId };
// @ts-expect-error Sequence values alone can alias an expired timeline.
const invalidDifferenceQuery: ConfigurationHistoryDifferenceQuery = { fromSequence: 1, toSequence: 3 };

// @ts-expect-error Change reasons are a closed set.
const invalidReason: ConfigurationHistoryChangeReason = 'manual';

const inForce: ConfigurationHistoryVersion | undefined = resolveConfigurationHistoryVersionAt(index, '2026-12-01T12:00:00.000Z');
const rebaseline: boolean = isConfigurationHistoryRebaselineReason('catalogue-change');

// @ts-expect-error A deleted version cannot have a body digest.
const invalidDeletion: ConfigurationHistoryVersion = { ...deleted, bodyDigest: digestA };
// @ts-expect-error A scope purge must identify the revoked scope registration.
const invalidScopePurge: ConfigurationHistoryPurgeCommand = {
  ...purgeAll,
  reason: 'scope-offboarded',
  cloudAccountId: 'account-1',
  accountConsentGeneration: 'account-consent-1',
  providerScopeId: 'subscription-1',
};

void [
  body,
  purgeAll,
  notEnabled,
  difference,
  differenceQuery,
  invalidDifferenceQuery,
  invalidReason,
  invalidSummary,
  inForce,
  rebaseline,
  invalidDeletion,
  invalidScopePurge,
];
