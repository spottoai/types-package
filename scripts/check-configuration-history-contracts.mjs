import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import * as esm from '../dist/esm/entries/root.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/index.js');

const digestA = 'a'.repeat(64);
const digestB = 'b'.repeat(64);

const version = (sequence, reason, observedAt, extra = {}) => ({
  sequence,
  reason,
  observedAt,
  runId: `run-${sequence}`,
  ...(reason === 'deleted' ? {} : { bodyDigest: sequence % 2 ? digestA : digestB }),
  providerSchemaVersion: '2024-03-01',
  catalogueVersion: '1',
  changedPaths: [],
  ...extra,
});

const makeIndex = versions => ({
  schemaVersion: 1,
  timelineId: 'timeline-1',
  provider: 'azure',
  companyId: 'company-1',
  companyConsentGeneration: 'consent-company-1',
  cloudAccountId: 'account-1',
  accountConsentGeneration: 'consent-account-1',
  providerScopeId: 'sub-1',
  scopeRegistrationRevision: 'registration-1',
  resourceId: '/subscriptions/sub-1/resourcegroups/rg/providers/microsoft.network/networksecuritygroups/nsg',
  resourceType: 'microsoft.network/networksecuritygroups',
  firstObservedAt: versions[0].observedAt,
  latestObservation: {
    observedAt: versions.at(-1).observedAt,
    runId: versions.at(-1).runId,
    providerSchemaVersion: versions.at(-1).providerSchemaVersion,
    catalogueVersion: versions.at(-1).catalogueVersion,
  },
  gaps: [],
  versions,
  updatedAt: versions[versions.length - 1].observedAt,
});

for (const [label, api] of [
  ['esm', esm],
  ['cjs', cjs],
]) {
  const {
    CONFIGURATION_HISTORY_CHANGE_REASONS,
    CONFIGURATION_HISTORY_MAX_ATTRIBUTION_CANDIDATES,
    CONFIGURATION_HISTORY_MAX_RETENTION_DAYS,
    getConfigurationHistoryRetentionWindowStart,
    isConfigurationHistoryBody,
    isConfigurationHistoryCloudAccountSettings,
    isConfigurationHistoryCompanySettings,
    isConfigurationHistoryDigest,
    isConfigurationHistoryIndex,
    isConfigurationHistoryPurgeCommand,
    isConfigurationHistoryRebaselineReason,
    isConfigurationHistoryRetentionDays,
    projectConfigurationHistoryVersionSummary,
    resolveConfigurationHistoryVersionAt,
  } = api;

  assert.equal(CONFIGURATION_HISTORY_MAX_RETENTION_DAYS, 180, label);
  assert.deepEqual(
    [...CONFIGURATION_HISTORY_CHANGE_REASONS],
    ['baseline', 'observed-change', 'catalogue-change', 'provider-schema-change', 'recreated', 'deleted'],
    label
  );
  assert.equal(isConfigurationHistoryRebaselineReason('catalogue-change'), true, label);
  assert.equal(isConfigurationHistoryRebaselineReason('observed-change'), false, label);

  // Digests and retention.
  assert.equal(isConfigurationHistoryDigest(digestA), true, label);
  assert.equal(isConfigurationHistoryDigest('A'.repeat(64)), false, label);
  assert.equal(isConfigurationHistoryRetentionDays(180), true, label);
  assert.equal(isConfigurationHistoryRetentionDays(181), false, label);
  assert.equal(isConfigurationHistoryRetentionDays(0), false, label);
  assert.equal(isConfigurationHistoryRetentionDays(30.5), false, label);
  assert.equal(getConfigurationHistoryRetentionWindowStart('2026-12-09T00:00:00.000Z', 180), '2026-06-12T00:00:00.000Z', label);
  assert.throws(() => getConfigurationHistoryRetentionWindowStart('2026-12-09T00:00:00.000Z', 365), RangeError, label);

  // A -> B -> A, then deletion and recreation.
  const timeline = [
    version(1, 'baseline', '2026-12-01T00:00:00.000Z'),
    version(2, 'observed-change', '2026-12-01T12:00:00.000Z', { changedPaths: ['/properties/securityRules'] }),
    version(3, 'observed-change', '2026-12-02T00:00:00.000Z', { changedPaths: ['/properties/securityRules'] }),
    version(4, 'deleted', '2026-12-03T00:00:00.000Z'),
    version(5, 'recreated', '2026-12-04T00:00:00.000Z', { instanceId: 'instance-2' }),
  ];
  const index = makeIndex(timeline);
  assert.equal(isConfigurationHistoryIndex(index), true, label);
  assert.equal(timeline[0].bodyDigest, timeline[2].bodyDigest, `${label}: revert shares the original body`);
  const activeTimeline = Array.from({ length: 1030 }, (_, offset) =>
    version(offset + 1, offset === 0 ? 'baseline' : 'observed-change', new Date(Date.UTC(2026, 11, 1, offset)).toISOString())
  );
  assert.equal(isConfigurationHistoryIndex(makeIndex(activeTimeline)), true, `${label}: retention does not depend on a fixed version count`);

  // Version in force.
  assert.equal(resolveConfigurationHistoryVersionAt(index, '2026-11-30T00:00:00.000Z'), undefined, label);
  assert.equal(resolveConfigurationHistoryVersionAt(index, '2026-12-01T06:00:00.000Z').sequence, 1, label);
  assert.equal(resolveConfigurationHistoryVersionAt(index, '2026-12-03T06:00:00.000Z').reason, 'deleted', label);
  assert.equal(resolveConfigurationHistoryVersionAt(index, 'not-a-date'), undefined, label);

  // Ordering and shape violations.
  assert.equal(isConfigurationHistoryIndex(makeIndex([timeline[1], timeline[0]])), false, `${label}: sequence order`);
  assert.equal(
    isConfigurationHistoryIndex(makeIndex([timeline[0], { ...timeline[1], observedAt: '2026-11-30T00:00:00.000Z' }])),
    false,
    `${label}: observation order`
  );
  assert.equal(isConfigurationHistoryIndex(makeIndex([timeline[3]])), false, `${label}: a lone boundary marker has expired`);
  const retainedAfterDeletion = makeIndex([timeline[3], timeline[4]]);
  assert.equal(isConfigurationHistoryIndex(retainedAfterDeletion), true, `${label}: deletion can anchor a retained timeline`);
  assert.equal(resolveConfigurationHistoryVersionAt(retainedAfterDeletion, '2026-12-03T06:00:00.000Z').reason, 'deleted', label);
  assert.equal(isConfigurationHistoryIndex(makeIndex([{ ...timeline[0], reason: 'observed-change' }])), false, label);
  assert.equal(isConfigurationHistoryIndex(makeIndex([timeline[0], { ...timeline[1], reason: 'baseline' }])), false, label);
  assert.equal(isConfigurationHistoryIndex(makeIndex([timeline[0], { ...timeline[1], bodyDigest: digestA }])), false, label);
  assert.equal(isConfigurationHistoryIndex(makeIndex([timeline[0], { ...timeline[1], runId: timeline[0].runId }])), false, label);
  assert.equal(
    isConfigurationHistoryIndex({ ...index, latestObservation: { ...index.latestObservation, providerSchemaVersion: undefined } }),
    false,
    label
  );
  assert.equal(
    isConfigurationHistoryIndex({
      ...index,
      latestObservation: { observedAt: '2026-12-05T00:00:00.000Z', runId: 'run-6', providerSchemaVersion: '2026-01-01', catalogueVersion: '2' },
      updatedAt: '2026-12-05T00:00:00.000Z',
    }),
    true,
    `${label}: digest-identical observation advances effective versions`
  );
  assert.equal(
    isConfigurationHistoryIndex(makeIndex([timeline[0], timeline[3], version(5, 'observed-change', '2026-12-04T00:00:00.000Z')])),
    false,
    `${label}: only a recreation follows a deletion`
  );
  assert.equal(
    isConfigurationHistoryIndex(makeIndex([{ ...timeline[0], bodyDigest: undefined }])),
    false,
    `${label}: non-deleted versions need a body`
  );
  assert.equal(
    isConfigurationHistoryIndex(makeIndex([{ ...timeline[3], sequence: 1, reason: 'deleted', bodyDigest: digestA }])),
    false,
    `${label}: deletions carry no body`
  );
  assert.equal(
    isConfigurationHistoryIndex({ ...index, latestObservation: { ...index.latestObservation, observedAt: '2026-12-01T00:00:00.000Z' } }),
    false,
    `${label}: watermark cannot trail the last version`
  );
  assert.equal(isConfigurationHistoryIndex({ ...index, provider: 'gcp' }), false, `${label}: unknown provider`);
  assert.equal(isConfigurationHistoryIndex({ ...index, gaps: [{ reason: 'unexpected' }] }), false, `${label}: gap reason`);
  assert.equal(isConfigurationHistoryIndex({ ...index, companyConsentGeneration: undefined }), false, label);
  assert.equal(isConfigurationHistoryIndex({ ...index, timelineId: undefined }), false, label);
  assert.equal(isConfigurationHistoryIndex({ ...index, scopeRegistrationRevision: '../registration' }), false, label);
  assert.equal(isConfigurationHistoryIndex({ ...index, updatedAt: '2026-02-31T00:00:00.000Z' }), false, label);
  assert.equal(isConfigurationHistoryIndex({ ...index, updatedAt: '1' }), false, label);

  // Attribution.
  const candidate = {
    source: 'activity-log',
    eventTime: '2026-12-01T09:00:00.000Z',
    operation: 'Microsoft.Network/networkSecurityGroups/write',
    outcome: 'succeeded',
    actorType: 'user',
  };
  const observationWindow = { windowStart: timeline[0].observedAt, windowEnd: timeline[1].observedAt };
  const attributed = attribution => makeIndex([timeline[0], { ...timeline[1], attribution: { ...observationWindow, ...attribution } }]);
  assert.equal(
    isConfigurationHistoryIndex(attributed({ status: 'linked', windowEnd: timeline[1].observedAt, candidates: [candidate] })),
    true,
    label
  );
  for (const attribution of [
    { windowStart: undefined, candidates: [candidate] },
    { windowStart: '2026-11-30T13:00:00.000Z', candidates: [candidate] },
    { windowStart: '2026-12-01T13:00:00.000Z', windowEnd: timeline[1].observedAt, candidates: [candidate] },
    { windowStart: candidate.eventTime, windowEnd: timeline[1].observedAt, candidates: [candidate] },
    { windowEnd: timeline[1].observedAt, candidates: [{ ...candidate, eventTime: '2026-12-01T12:00:00.001Z' }] },
    { windowEnd: timeline[2].observedAt, candidates: [candidate] },
  ]) {
    assert.equal(isConfigurationHistoryIndex(attributed({ status: 'linked', ...attribution })), false, `${label}: bad attribution window`);
  }
  assert.equal(
    isConfigurationHistoryIndex(attributed({ status: 'linked', windowEnd: timeline[1].observedAt, candidates: [] })),
    false,
    `${label}: linked needs candidates`
  );
  assert.equal(
    isConfigurationHistoryIndex(
      attributed({
        status: 'linked',
        windowEnd: timeline[1].observedAt,
        candidates: Array.from({ length: CONFIGURATION_HISTORY_MAX_ATTRIBUTION_CANDIDATES + 1 }, () => candidate),
      })
    ),
    false,
    `${label}: candidate bound`
  );

  // Body.
  const body = {
    schemaVersion: 1,
    provider: 'azure',
    resourceType: 'microsoft.network/networksecuritygroups',
    digestAlgorithm: 'sha256',
    digest: digestA,
    configuration: { location: 'australiaeast' },
  };
  assert.equal(isConfigurationHistoryBody(body), true, label);
  assert.equal(isConfigurationHistoryBody({ ...body, configuration: [] }), false, label);
  assert.equal(isConfigurationHistoryBody({ ...body, digest: 'abc' }), false, label);
  assert.equal(isConfigurationHistoryBody({ ...body, providerSchemaVersion: '2024-03-01' }), false, label);
  assert.equal(isConfigurationHistoryBody({ ...body, configuration: { value: new Date() } }), false, label);

  const versionWithRestrictedFields = {
    ...timeline[1],
    instanceId: 'private-instance',
    changedPaths: ['/tags/team~1one', '/tagsExtra', '/properties', '/properties/tagValues/team~1one', '/properties/public'],
    changedPathsTruncated: true,
    fieldClassPaths: { tags: ['/properties/tagValues'] },
    attribution: { status: 'linked', ...observationWindow, candidates: [{ ...candidate, privateValue: 'hidden' }] },
  };
  const summary = access => JSON.parse(JSON.stringify(projectConfigurationHistoryVersionSummary(versionWithRestrictedFields, 'version-b', access)));
  assert.deepEqual(summary({ allowedFieldClasses: [], canReadAttribution: false }), {
    versionId: 'version-b',
    sequence: 2,
    reason: 'observed-change',
    observedAt: timeline[1].observedAt,
    providerSchemaVersion: timeline[1].providerSchemaVersion,
    catalogueVersion: timeline[1].catalogueVersion,
    rebaseline: false,
    changedPaths: ['/tagsExtra', '/properties/public'],
  });
  const authorizedSummary = summary({ allowedFieldClasses: ['tags'], canReadAttribution: true });
  assert.deepEqual(authorizedSummary.changedPaths, versionWithRestrictedFields.changedPaths, label);
  assert.deepEqual(authorizedSummary.attribution.candidates, [candidate], label);
  assert.equal(authorizedSummary.bodyDigest, undefined, label);

  // Settings.
  assert.equal(
    isConfigurationHistoryCompanySettings({
      schemaVersion: 1,
      enabled: true,
      companyConsentGeneration: 'consent-1',
      retentionDays: 180,
      updatedAt: '2026-12-09T00:00:00.000Z',
    }),
    true,
    label
  );
  assert.equal(
    isConfigurationHistoryCompanySettings({
      schemaVersion: 1,
      enabled: true,
      companyConsentGeneration: 'consent-1',
      retentionDays: 365,
      updatedAt: '2026-12-09T00:00:00.000Z',
    }),
    false,
    label
  );
  assert.equal(
    isConfigurationHistoryCloudAccountSettings({
      schemaVersion: 1,
      included: true,
      accountConsentGeneration: 'consent-1',
      updatedAt: '2026-12-09T00:00:00.000Z',
    }),
    true,
    label
  );
  assert.equal(
    isConfigurationHistoryCompanySettings({ schemaVersion: 1, enabled: true, retentionDays: 180, updatedAt: timeline[0].observedAt }),
    false,
    label
  );
  assert.equal(isConfigurationHistoryCloudAccountSettings({ schemaVersion: 1, included: false, updatedAt: timeline[0].observedAt }), true, label);
  assert.equal(
    isConfigurationHistoryCloudAccountSettings({
      schemaVersion: 1,
      included: false,
      accountConsentGeneration: 'revoked',
      updatedAt: timeline[0].observedAt,
    }),
    false,
    label
  );
  assert.equal(
    isConfigurationHistoryCloudAccountSettings({ schemaVersion: 1, included: 'yes', updatedAt: '2026-12-09T00:00:00.000Z' }),
    false,
    label
  );

  // Purge commands.
  const purge = {
    kind: 'configuration-history-purge',
    schemaVersion: 1,
    provider: 'azure',
    requestId: 'purge-1',
    companyId: 'company-1',
    companyConsentGeneration: 'consent-company-1',
    reason: 'disabled',
    requestedAt: '2026-12-09T00:00:00.000Z',
  };
  assert.equal(isConfigurationHistoryPurgeCommand(purge), true, label);
  assert.equal(isConfigurationHistoryPurgeCommand({ ...purge, reason: 'account-removed' }), false, `${label}: account removal names the account`);
  const removed = { ...purge, reason: 'account-removed', cloudAccountId: 'account-1', accountConsentGeneration: 'consent-account-1' };
  assert.equal(isConfigurationHistoryPurgeCommand(removed), true, label);
  assert.equal(isConfigurationHistoryPurgeCommand({ ...removed, companyConsentGeneration: undefined }), false, label);
  assert.equal(isConfigurationHistoryPurgeCommand({ ...removed, reason: 'disabled' }), false, label);
  assert.equal(isConfigurationHistoryPurgeCommand({ ...removed, reason: 'scope-offboarded', providerScopeId: 'sub-1' }), false, label);
  assert.equal(
    isConfigurationHistoryPurgeCommand({
      ...removed,
      reason: 'scope-offboarded',
      providerScopeId: 'sub-1',
      scopeRegistrationRevision: 'registration-1',
    }),
    true,
    label
  );
  assert.equal(isConfigurationHistoryPurgeCommand({ ...purge, kind: 'other' }), false, label);
}

console.log('configuration history contracts: ok');
