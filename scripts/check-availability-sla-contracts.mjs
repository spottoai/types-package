// Contract check for availability SLA (specs/protection/availability-sla/availability-sla-types-package.md).
// Synthetic identifiers only. Negatives apply one patch per rejection rule.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ProviderName,
  SLA_ASSESSMENTS_SCHEMA_VERSION,
  SLA_ASSESSMENTS_SOURCE,
  isSlaAssessment,
  isSlaAssessmentsProjection,
  isSlaAvailabilitySummary,
  isTimeBasedSlaMeasure,
  slaAllowedDowntimeMinutesPerMonth,
  toSlaAvailabilitySummary,
  validateAvailabilityModelInput,
} from '../dist/index.js';

const subscriptionId = '11111111-2222-4333-8444-555555555555';
const rg = `/subscriptions/${subscriptionId}/resourcegroups/rg-fixture`;
const vm = name => `${rg}/providers/microsoft.compute/virtualmachines/${name}`;
const storage = `${rg}/providers/microsoft.storage/storageaccounts/stfixture`;

const assessment = (resourceId, patch = {}) => ({
  resourceId,
  resourceType: 'microsoft.compute/virtualmachines',
  serviceId: 'virtual-machines',
  status: 'group-dependent',
  percent: 99.9,
  offerKey: 'virtual-machines/single/premium',
  measures: 'Virtual machine connectivity',
  measureKind: 'time',
  facts: [{ key: 'diskType', value: 'Premium SSD', source: { resourceId, path: 'properties.storageProfile.osDisk' } }],
  ownOffer: { offerKey: 'virtual-machines/single/premium', percent: 99.9, measureKind: 'time' },
  redundancySetId: 'zones:fixture',
  upgradePath: { offerKey: 'virtual-machines/zones', percent: 99.99, unmet: [{ key: 'zoneCount', operator: 'gte', value: 2, actual: [1] }] },
  ...patch,
});

const projection = () => ({
  schemaVersion: SLA_ASSESSMENTS_SCHEMA_VERSION,
  source: SLA_ASSESSMENTS_SOURCE,
  subscriptionId,
  generatedAt: '2026-12-12T01:00:00.000Z',
  catalogue: { title: 'Service Level Agreements for Online Services', edition: 'December 2026', documentSha256: 'a'.repeat(64) },
  summary: {
    assessed: 4,
    byStatus: { qualified: 1, 'group-dependent': 2, 'no-financial-sla': 0, unknown: 1, unmapped: 0 },
    unassessedTypes: [{ resourceType: 'microsoft.network/networkinterfaces', count: 3 }],
  },
  assessments: [
    assessment(vm('vm-a')),
    assessment(vm('vm-b'), {
      percent: 99.5,
      offerKey: 'virtual-machines/single/standard-ssd',
      facts: [{ key: 'diskType', value: 'Standard SSD', source: { resourceId: vm('vm-b'), path: 'properties.storageProfile.osDisk' } }],
      ownOffer: { offerKey: 'virtual-machines/single/standard-ssd', percent: 99.5, measureKind: 'time' },
      ownUpgradePath: {
        offerKey: 'virtual-machines/single/premium',
        percent: 99.9,
        measureKind: 'time',
        unmet: [{ key: 'diskType', operator: 'in', value: ['Premium SSD'], actual: ['Standard SSD'] }],
      },
    }),
    {
      resourceId: storage,
      resourceType: 'microsoft.storage/storageaccounts',
      serviceId: 'storage-accounts',
      status: 'qualified',
      percent: 99.9,
      offerKey: 'storage-accounts/hot/write',
      facts: [{ key: 'accessTier', value: 'Hot', source: { resourceId: storage, path: 'properties.accessTier' } }],
      operationOffers: [
        { operation: 'read', offerKey: 'storage-accounts/hot/read', percent: 99.99 },
        { operation: 'write', offerKey: 'storage-accounts/hot/write', percent: 99.9 },
      ],
    },
    {
      resourceId: vm('vm-c'),
      resourceType: 'microsoft.compute/virtualmachines',
      serviceId: 'virtual-machines',
      status: 'unknown',
      percent: null,
      facts: [],
      reason: 'diskType: the OS disk is not collected.',
      reasonSource: 'https://learn.microsoft.com/azure/virtual-machines/disks-types',
    },
  ],
  redundancySets: [{ id: 'zones:fixture', kind: 'zones', memberIds: [vm('vm-a'), vm('vm-b')], offerKey: 'virtual-machines/zones', percent: 99.99 }],
  issues: [],
});

test('a complete projection validates', () => {
  assert.equal(isSlaAssessmentsProjection(projection()), true);
});

test('the projection rejects inconsistent or optimistic content', () => {
  const cases = {
    'wrong schema version': p => (p.schemaVersion = 2),
    'summary count mismatch': p => (p.summary.assessed = 3),
    'status counts mismatch': p => (p.summary.byStatus.qualified = 2),
    'status counts swapped with the same total': p => {
      p.summary.byStatus.qualified = 0;
      p.summary.byStatus.unknown = 2;
    },
    'duplicate resource in another case': p => (p.assessments[1].resourceId = vm('vm-a').toUpperCase()),
    'redundancy set the resource is not in': p => (p.assessments[3].redundancySetId = 'zones:fixture'),
    'unknown status': p => (p.assessments[0].status = 'maybe'),
    'percent on unknown': p => (p.assessments[3].percent = 99.9),
    'percent out of range': p => (p.assessments[2].percent = 120),
    'dangling redundancy set': p => (p.assessments[0].redundancySetId = 'missing'),
    'duplicate redundancy set': p => p.redundancySets.push({ ...p.redundancySets[0] }),
    'unknown operation': p => (p.assessments[2].operationOffers[0].operation = 'list'),
    'unknown operator': p => (p.assessments[0].upgradePath.unmet[0].operator = 'between'),
    'own upgrade path without unmet conditions': p => delete p.assessments[1].ownUpgradePath.unmet,
    'own upgrade path with an unknown measure kind': p => (p.assessments[1].ownUpgradePath.measureKind = 'calls'),
    'reason source that is not https': p => (p.assessments[3].reasonSource = 'http://learn.microsoft.com/azure'),
    'reason source that is not a URL': p => (p.assessments[3].reasonSource = 'Azure SLA document'),
    'missing catalogue hash': p => delete p.catalogue.documentSha256,
    'unknown measure kind': p => (p.assessments[0].measureKind = 'minutes'),
    'unknown offer measure kind': p => (p.assessments[0].ownOffer.measureKind = 'calls'),
    'unknown set measure kind': p => (p.redundancySets[0].measureKind = 'calls'),
  };
  for (const [name, patch] of Object.entries(cases)) {
    const candidate = projection();
    patch(candidate);
    assert.equal(isSlaAssessmentsProjection(candidate), false, name);
  }
});

test('the availability summary carries the covering group offer, upgrade and partial coverage', () => {
  const p = projection();
  const summary = toSlaAvailabilitySummary(p.assessments[0], p.redundancySets);
  assert.deepEqual(summary, {
    status: 'group-dependent',
    percent: 99.9,
    offerKey: 'virtual-machines/single/premium',
    measures: 'Virtual machine connectivity',
    measureKind: 'time',
    redundancySetId: 'zones:fixture',
    upgradePercent: 99.99,
  });
  assert.equal(isSlaAvailabilitySummary(summary), true);
  // Only a member the set's offer covers shows the group percentage; another member of the same set keeps its own.
  const covered = assessment(vm('vm-a'), { status: 'qualified', percent: 99.99, offerKey: 'virtual-machines/zones', upgradePath: undefined });
  assert.equal(toSlaAvailabilitySummary(covered, p.redundancySets).groupPercent, 99.99);
  const partial = toSlaAvailabilitySummary(
    assessment(vm('vm-d'), { status: 'no-financial-sla', percent: null, uncoveredOperations: ['write'], redundancySetId: undefined })
  );
  assert.equal(partial.partial, true);
  assert.equal(partial.percent, null);
  assert.equal(isSlaAssessment(assessment(vm('vm-e'), { status: 'no-financial-sla', percent: 99.9 })), false);
  assert.equal(isSlaAvailabilitySummary({ status: 'unknown', percent: 99.9 }), false);
});

test('allowed downtime uses a 730-hour month', () => {
  assert.equal(Math.round(slaAllowedDowntimeMinutesPerMonth(99.9) * 10) / 10, 43.8);
  assert.equal(slaAllowedDowntimeMinutesPerMonth(100), 0);
});
test('downtime applies only to time-based measures', () => {
  for (const measures of [
    'Virtual Machine connectivity',
    'Database connectivity',
    'Load Balancer data path availability',
    'Kubernetes API server uptime',
  ])
    assert.equal(isTimeBasedSlaMeasure(measures), true, measures);
  for (const measures of [
    'Storage transaction success rate',
    'Key Vault transaction success',
    'Managed HSM transaction availability',
    'Grafana workspace request availability',
    'Failover of a protected instance',
    'Scheduled contact minutes able to pass data end to end',
    undefined,
    '',
  ])
    assert.equal(isTimeBasedSlaMeasure(measures), false, String(measures));
  // A structured measure kind decides over the words: request-counted "availability" gets no downtime, and a
  // minute-counted "transaction success" offer does.
  assert.equal(isTimeBasedSlaMeasure({ measures: 'Event Hub availability', measureKind: 'requests' }), false);
  assert.equal(isTimeBasedSlaMeasure({ measures: 'Key Vault transaction success', measureKind: 'time' }), true);
  assert.equal(isTimeBasedSlaMeasure({ measures: 'Stream Analytics API call success and job availability', measureKind: 'mixed' }), false);
  // Without a kind, an offer object falls back to its words.
  assert.equal(isTimeBasedSlaMeasure({ measures: 'Virtual Machine connectivity' }), true);
  assert.equal(isTimeBasedSlaMeasure({}), false);
});

test('availability model input validation', () => {
  const member = name => ({ providerName: ProviderName.Azure, scopeId: subscriptionId, resourceId: vm(name) });
  const model = () => ({
    name: 'Customer portal',
    paths: [
      {
        pathId: 'p1',
        name: 'Sign in',
        steps: [
          { kind: 'resource', stepId: 's1', member: member('vm-a') },
          {
            kind: 'redundancyGroup',
            stepId: 's2',
            name: 'Web tier',
            basis: 'native',
            redundancySetId: 'zones:fixture',
            members: [member('vm-a'), member('vm-b')],
          },
          { kind: 'external', stepId: 's3', name: 'Payment gateway', percent: null, sourceNote: 'No published SLA' },
        ],
      },
    ],
  });
  assert.deepEqual(validateAvailabilityModelInput(model()), []);
  const cases = {
    'no paths': m => (m.paths = []),
    'repeated path id': m => m.paths.push({ ...m.paths[0] }),
    'repeated step id': m => (m.paths[0].steps[1].stepId = 's1'),
    'group of one': m => (m.paths[0].steps[1].members = [member('vm-a')]),
    'native group without set': m => delete m.paths[0].steps[1].redundancySetId,
    'stated group with a non-string set': m => Object.assign(m.paths[0].steps[1], { basis: 'stated', redundancySetId: 7 }),
    'same member twice in a group': m => (m.paths[0].steps[1].members = [member('vm-a'), { ...member('vm-a'), resourceId: vm('VM-A') }]),
    'unknown provider': m => (m.paths[0].steps[0].member.providerName = 'oracle'),
    'external percent out of range': m => (m.paths[0].steps[2].percent = 101),
    'external without source': m => delete m.paths[0].steps[2].sourceNote,
    'unknown step kind': m => (m.paths[0].steps[0].kind = 'queue'),
    'name too long': m => (m.name = 'x'.repeat(121)),
  };
  for (const [name, patch] of Object.entries(cases)) {
    const candidate = model();
    patch(candidate);
    assert.ok(validateAvailabilityModelInput(candidate).length > 0, name);
  }
});
