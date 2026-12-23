import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const builds = [
  ['commonjs', require('../dist/index.js')],
  ['esm', await import('../dist/esm/entries/root.js')],
];

const completedAt = '2026-12-22T01:00:00.000Z';
const scope = { kind: 'azure-subscription', companyId: 'company-1', cloudAccountId: 'account-1', subscriptionId: 'subscription-1' };
const sourceBinding = {
  kind: 'azure-subscription-view-set',
  viewSetSchemaVersion: 1,
  scope: { kind: 'azure-subscription', tenantId: 'tenant-1', companyId: 'company-1', subscriptionId: 'subscription-1' },
  publicationId: 'publication:1/source',
  portalRunId: 'portal:run/1',
  pluginRunId: 'plugin:run/1',
  economicsGenerationId: 'economics:1/source',
  economicsFingerprint: 'sha256:source-owned/fingerprint',
  completedAt,
};
const authorityOrder = {
  portalCompletedAt: '2026-12-22T00:50:00.000Z',
  portalRunId: 'portal:run/1',
  pluginCompletedAt: completedAt,
  pluginRunId: 'plugin:run/1',
  publicationId: 'publication:1/source',
};
const receipt = { kind: 'scan', publicationId: 'publication:1/source' };
const rated = {
  ruleId: 'backups.protection',
  ruleVersion: 1,
  status: 'rated',
  score: 45,
  band: 'act-now',
  metricValue: 0.45,
  adjustments: [],
  coverage: 'complete',
  binding: 'same-run',
  evidence: '5 of 11 resources have a backup (45%). Good is 90% or more.',
  facts: { protected: 5, evaluated: 11 },
};
const notRated = {
  ruleId: 'security.secure-score',
  ruleVersion: 1,
  status: 'not-rated',
  reason: 'unavailable',
  coverage: 'unavailable',
  binding: 'same-run',
  evidence: 'Secure Score could not be read for this subscription.',
};
const monitoring = {
  ...rated,
  ruleId: 'monitoring.routing',
  score: 85,
  band: 'good',
  policyRevision: 'policy-7',
  dependencyScopes: { subscriptionIds: [], complete: true },
  evidence: '9 of 9 enabled alert rules reach a person. Good is 90% or more.',
};
const document = {
  schemaVersion: 1,
  scope,
  sourceBinding,
  authorityOrder,
  catalogVersion: 1,
  evaluatedAt: '2026-12-22T01:05:00.000Z',
  results: [rated, notRated],
};
const entry = {
  date: '2026-12-22',
  ruleId: 'backups.protection',
  ruleVersion: 1,
  status: 'rated',
  score: 45,
  band: 'act-now',
  coverage: 'complete',
  binding: 'same-run',
  authorityOrder,
  evaluatedAt: '2026-12-22T01:05:00.000Z',
};
const target = {
  page: 'backups',
  subscriptionId: 'subscription-1',
  label: 'View 6 unprotected resources',
  count: 6,
  query: { status: 'notProtected' },
};
const ruleView = {
  ruleId: 'backups.protection',
  status: 'rated',
  score: 45,
  band: 'act-now',
  evidence: rated.evidence,
  checks: 'Share of in-scope resources with backup protection, and any failed backups',
  nextStep: 'Fix any failed backups, then protect the unprotected production resources',
  target,
};
const ratedCell = {
  areaId: 'backups',
  state: 'rated',
  score: 45,
  band: 'act-now',
  headlineEvidence: rated.evidence,
  whyItMatters: 'Resources without working backups cannot be recovered after deletion, corruption or ransomware.',
  rules: [ruleView],
  notes: [],
  action: target,
};
const notRatedCell = {
  areaId: 'security',
  state: 'not-rated',
  reason: 'unavailable',
  howToRate: 'Grant read access to the security posture so it can be collected.',
  whyItMatters: 'The secure score shows how many recommended protections are in place.',
  rules: [],
  notes: [],
  action: { page: 'security', subscriptionId: 'subscription-1', label: 'Open Security' },
};
const grid = {
  schemaVersion: 1,
  companyId: 'company-1',
  generatedAt: '2026-12-22T02:00:00.000Z',
  catalogVersion: 1,
  shownCount: 1,
  totalCount: 3,
  areas: [
    { areaId: 'backups', name: 'Backups', section: 'operations', distribution: { good: 1, 'needs-attention': 0, 'act-now': 1, 'not-rated': 1 } },
    { areaId: 'security', name: 'Security', section: 'security', distribution: { good: 2, 'needs-attention': 0, 'act-now': 0, 'not-rated': 1 } },
    { areaId: 'tags', name: 'Resources', section: 'operations', distribution: { good: 0, 'needs-attention': 0, 'act-now': 0, 'not-rated': 0 } },
  ],
  subscriptions: [
    {
      subscriptionId: 'subscription-1',
      name: 'Production',
      cloudAccountId: 'account-1',
      objectives: { state: 'applied', revision: 'etag-1' },
      summary: { distribution: { good: 0, 'needs-attention': 0, 'act-now': 1, 'not-rated': 1 }, actNowCount: 1, weightedMean: 45 },
      cells: [ratedCell, notRatedCell, { areaId: 'tags', state: 'not-in-plan' }],
    },
  ],
};

for (const [build, api] of builds) {
  test(`${build}: contract values match the rule catalog`, () => {
    assert.equal(api.FEATURE_RATING_AREA_IDS.length, 12);
    assert.equal(api.FEATURE_RATING_AREA_IDS.includes('alerts'), false, 'alerts stay off the grid');
    assert.equal(api.FEATURE_RATING_RULE_IDS.length, 22);
    assert.equal(
      api.FEATURE_RATING_RULE_IDS.some(id => id.startsWith('alerts.') || id === 'spend.cost-anomalies'),
      false
    );
    for (const ruleId of api.FEATURE_RATING_RULE_IDS) {
      assert.ok(api.FEATURE_RATING_AREA_IDS.includes(ruleId.split('.')[0]), `${ruleId} belongs to a known area`);
      assert.ok(api.FEATURE_RATING_RULE_BINDINGS[ruleId], `${ruleId} declares a binding`);
    }
    assert.equal(api.FEATURE_RATING_RULE_BINDINGS['recommendations.high-priority'], 'same-run');
    assert.deepEqual(api.FEATURE_RATING_CATEGORIZED_RULE_IDS, ['recommendations.high-priority']);
    assert.equal(Object.values(api.FEATURE_RATING_RULE_BINDINGS).includes('read-time'), false, 'no catalog rule is read-time');
    assert.deepEqual(api.FEATURE_RATING_NOT_RATED_REASONS.slice(0, 3), ['failed', 'unavailable', 'stale'], 'precedence order');
    assert.deepEqual(api.FEATURE_RATING_BAND_RANGES.good, { min: 80, max: 100 });
  });

  test(`${build}: scores and outcomes agree with their band`, () => {
    assert.equal(api.isFeatureRatingScoreInBand(80, 'good'), true);
    assert.equal(api.isFeatureRatingScoreInBand(79, 'good'), false);
    assert.equal(api.isFeatureRatingScoreInBand(49.5, 'act-now'), false);
    assert.equal(api.isFeatureRatingRuleResult(rated), true);
    assert.equal(api.isFeatureRatingRuleResult({ ...rated, score: 60 }), false);
    assert.equal(api.isFeatureRatingRuleResult({ ...rated, coverage: 'failed' }), false, 'terminal coverage cannot rate');
    assert.equal(api.isFeatureRatingRuleResult({ ...notRated, reason: 'partial' }), false, 'terminal coverage keeps its own reason');
    const proven = { ...rated, score: 40, adjustments: ['proven-problem'], outcome: 'effective-management-path' };
    assert.equal(api.isFeatureRatingRuleResult({ ...proven, ruleId: 'perimeter.management-exposure' }), true);
    assert.equal(api.isFeatureRatingRuleResult({ ...proven, score: 30 }), false, 'proven problems score 40');
    assert.equal(api.isFeatureRatingRuleResult({ ...proven, band: 'good', score: 90 }), false);
    assert.equal(api.isFeatureRatingRuleResult({ ...proven, outcome: undefined }), false);
  });

  test(`${build}: rule inputs record facts with an admission receipt`, () => {
    const input = {
      ruleId: 'perimeter.management-exposure',
      coverage: 'complete',
      binding: 'same-run',
      receipt,
      metric: { kind: 'count', count: 1, evaluated: 4, unknown: 0 },
      provenProblems: ['effective-management-path'],
    };
    assert.equal(api.isFeatureRatingRuleInput(input), true);
    assert.equal(api.isFeatureRatingRuleInput({ ...input, band: 'act-now' }), false, 'producers never set a band');
    assert.equal(api.isFeatureRatingRuleInput({ ...input, receipt: undefined }), false, 'same-run inputs need a scan receipt');
    assert.equal(api.isFeatureRatingRuleInput({ ...input, binding: 'observed', observedAt: completedAt }), false, 'binding is the catalog binding');
    assert.equal(api.isFeatureRatingRuleInput({ ...input, ruleId: 'alerts.open-critical' }), false);
    assert.equal(api.isFeatureRatingRuleInput({ ...input, missingNotEnumerated: true }), false);
    assert.equal(api.isFeatureRatingRuleInput({ ...input, coverage: 'partial', missingNotEnumerated: true }), true);
    assert.equal(api.isFeatureRatingRuleInput({ ...input, observedAt: completedAt }), false, 'same-run inputs carry no observation time');
    const density = {
      ruleId: 'recommendations.high-priority',
      coverage: 'complete',
      binding: 'same-run',
      receipt,
      metric: { kind: 'quotient', numerator: 14, denominator: 9, evaluated: 9 },
    };
    assert.equal(api.isFeatureRatingRuleInput(density), true, 'a density can exceed its population');
    assert.equal(api.isFeatureRatingRuleInput({ ...density, binding: 'read-time', receipt: undefined }), false, 'binding is the catalog binding');
    const budget = {
      ruleId: 'spend.budget',
      coverage: 'complete',
      binding: 'same-run',
      receipt,
      metric: { kind: 'quotient', numerator: 1250.5, denominator: 1000, evaluated: 1 },
    };
    assert.equal(api.isFeatureRatingRuleInput(budget), true, 'forecast over budget');
    assert.equal(api.isFeatureRatingRuleInput({ ...budget, metric: { kind: 'proportion', matching: 5, evaluated: 4, unknown: 0 } }), false);
    const coverage = {
      ruleId: 'monitoring.coverage',
      coverage: 'complete',
      binding: 'same-run',
      receipt,
      metric: { kind: 'native-score', value: 72, evaluated: 40, bounds: { lower: 65, upper: 81 } },
      policyRevision: 'policy-7',
      dependencyScopes: { subscriptionIds: ['subscription-2'], complete: false },
    };
    assert.equal(api.isFeatureRatingRuleInput(coverage), true);
    assert.equal(api.isFeatureRatingRuleInput({ ...coverage, metric: { ...coverage.metric, bounds: { lower: 75, upper: 81 } } }), false);
    assert.equal(api.isFeatureRatingRuleInput({ ...coverage, dependencyScopes: undefined }), false, 'monitoring needs dependency scopes');
    assert.equal(api.isFeatureRatingRuleInput({ ...coverage, policyRevision: undefined }), false, 'monitoring needs a policy revision');
    assert.equal(
      api.isFeatureRatingRuleInput({ ruleId: 'monitoring.coverage', coverage: 'failed', binding: 'same-run', receipt }),
      true,
      'a failed stage carries no provenance'
    );
  });

  test(`${build}: dependency scope lists use their own limit`, () => {
    const ids = count => Array.from({ length: count }, (_, index) => `subscription-${index + 2}`);
    const input = count => ({ ...monitoring, dependencyScopes: { subscriptionIds: ids(count), complete: true } });
    for (const count of [50, 51, 200]) assert.equal(api.isFeatureRatingRuleResult(input(count)), true, `${count} scopes`);
    assert.equal(api.isFeatureRatingRuleResult(input(201)), false);
    assert.equal(api.isFeatureRatingRuleResult({ ...monitoring, dependencyScopes: { subscriptionIds: ['a', 'a'], complete: true } }), false);
  });

  test(`${build}: rating documents are bound, stored-only and consistent`, () => {
    assert.equal(api.isFeatureRatingDocument(document), true);
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [rated, rated] }), false);
    assert.equal(
      api.isFeatureRatingDocument({
        ...document,
        results: [
          { ...rated, category: 'a' },
          { ...rated, category: 'b' },
        ],
      }),
      true
    );
    // eslint-disable-next-line no-sparse-arrays
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [rated, , notRated] }), false, 'sparse arrays are rejected');
    assert.equal(api.isFeatureRatingDocument({ ...document, scope: { ...scope, subscriptionId: 'subscription-2' } }), false);
    assert.equal(api.isFeatureRatingDocument({ ...document, evaluatedAt: '2026-12-22T00:59:59.999Z' }), false);
    assert.equal(api.isFeatureRatingDocument({ ...document, authorityOrder: { ...authorityOrder, publicationId: 'other' } }), false);
    assert.equal(api.isFeatureRatingDocument({ ...document, weights: {} }), false, 'documents store no weights');
    const readTime = { ...rated, ruleId: 'recommendations.high-priority', binding: 'read-time' };
    assert.equal(api.isFeatureRatingRuleResult(readTime), false, 'binding is the catalog binding');
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [{ ...rated, binding: 'observed', observedAt: completedAt }] }), false);
    const expiring = { ...monitoring, expiresAt: '2027-01-10T00:00:00.000Z' };
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [rated, expiring] }), false, 'expiry must be recorded');
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [rated, expiring], expiresAt: '2027-01-10T00:00:00.000Z' }), true);
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [rated, expiring], expiresAt: '2027-01-11T00:00:00.000Z' }), false);
    assert.equal(api.isFeatureRatingDocument({ ...document, expiresAt: '2027-01-10T00:00:00.000Z' }), false);
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [{ ...monitoring, dependencyScopes: undefined }] }), false);
  });

  test(`${build}: categorized rules store per-category counts with their result`, () => {
    const recommendations = {
      ...rated,
      ruleId: 'recommendations.high-priority',
      score: 62,
      band: 'needs-attention',
      metricValue: 5,
      evidence: 'There are 5 weighted high-priority recommendations per 100 resources.',
    };
    const counts = {
      ruleId: 'recommendations.high-priority',
      coverage: 'complete',
      receipt,
      evaluated: 40,
      categories: [
        { category: 'Security', highPriority: 1, highScoring: 1, unscored: 0 },
        { category: 'Cost', highPriority: 0, highScoring: 0, unscored: 2 },
      ],
    };
    const withCounts = { ...document, results: [rated, recommendations], categoryCounts: [counts] };
    assert.equal(api.isFeatureRatingCategoryCounts(counts), true);
    assert.equal(api.isFeatureRatingDocument(withCounts), true);
    assert.equal(api.isFeatureRatingDocument({ ...withCounts, categoryCounts: undefined }), false, 'a categorized result needs its counts');
    assert.equal(api.isFeatureRatingDocument({ ...document, categoryCounts: [counts] }), false, 'counts never stand without a result');
    const unsupported = {
      ...notRated,
      ruleId: 'recommendations.high-priority',
      reason: 'unsupported',
      coverage: 'unsupported',
      evidence: 'Not rated: this check is not available for this subscription yet.',
    };
    assert.equal(api.isFeatureRatingDocument({ ...document, results: [rated, unsupported] }), true, 'terminal coverage needs no counts');
    assert.equal(api.isFeatureRatingDocument({ ...withCounts, categoryCounts: [counts, counts] }), false);
    assert.equal(
      api.isFeatureRatingDocument({ ...withCounts, categoryCounts: [{ ...counts, receipt: { kind: 'scan', publicationId: 'other' } }] }),
      false,
      'same publication'
    );
    assert.equal(
      api.isFeatureRatingDocument({ ...withCounts, categoryCounts: [{ ...counts, coverage: 'partial' }] }),
      false,
      'same coverage as the result'
    );
    assert.equal(
      api.isFeatureRatingDocument({ ...withCounts, results: [rated, { ...recommendations, category: 'Security' }] }),
      false,
      'the stored result is the whole'
    );
    assert.equal(api.isFeatureRatingCategoryCounts({ ...counts, ruleId: 'backups.protection' }), false, 'only categorized rules');
    assert.equal(
      api.isFeatureRatingCategoryCounts({ ...counts, categories: [{ category: 'Security', highPriority: 1, highScoring: 2, unscored: 0 }] }),
      false
    );
    assert.equal(
      api.isFeatureRatingCategoryCounts({ ...counts, categories: [counts.categories[0], counts.categories[0]] }),
      false,
      'one entry per category'
    );
    assert.equal(
      api.isFeatureRatingCategoryCounts({ ...counts, categories: [{ category: 'Cost', highPriority: 0, highScoring: 0, unscored: 0 }] }),
      false,
      'no empty categories'
    );
    assert.equal(
      api.isFeatureRatingCategoryCounts({ ...counts, receipt: { kind: 'observation', evaluationId: 'e', subscriptionId: 's', completedAt } }),
      false
    );
    assert.equal(api.isFeatureRatingCategoryCounts({ ...counts, coverage: 'unavailable' }), false, 'terminal coverage carries no counts');
    assert.equal(api.isFeatureRatingCategoryCounts({ ...counts, coverage: 'unavailable', evaluated: 0, categories: [] }), true);
    const many = Array.from({ length: 33 }, (_, index) => ({ category: `category-${index}`, highPriority: 1, highScoring: 0, unscored: 0 }));
    assert.equal(api.isFeatureRatingCategoryCounts({ ...counts, categories: many }), false, 'bounded categories');
  });

  test(`${build}: history months hold one entry per day, rule and category`, () => {
    const month = { schemaVersion: 1, scope, month: '2026-12', entries: [entry] };
    assert.equal(api.isFeatureRatingHistoryMonth(month), true);
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [entry, entry] }), false);
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...entry, date: '2026-11-30' }] }), false);
    assert.equal(
      api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...entry, date: '2026-12-21' }] }),
      false,
      'date matches the evaluation day'
    );
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...entry, date: '2026-12-32' }] }), false);
    const relabelled = { ...entry, ruleId: 'recommendations.high-priority' };
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [relabelled] }), false, 'a rated categorized entry needs its counts');
    const categoryCounts = { evaluated: 40, categories: [{ category: 'Security', highPriority: 1, highScoring: 0, unscored: 0 }] };
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...relabelled, categoryCounts }] }), true);
    assert.equal(
      api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...relabelled, categoryCounts, category: 'Security' }] }),
      false,
      'one uncategorized entry'
    );
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...entry, categoryCounts }] }), false, 'counts only for categorized rules');
    const notRatedEntry = { ...relabelled, status: 'not-rated', reason: 'unavailable', coverage: 'unavailable', score: undefined, band: undefined };
    delete notRatedEntry.score;
    delete notRatedEntry.band;
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [notRatedEntry] }), true);
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [{ ...notRatedEntry, categoryCounts }] }), false);
    const monitoringEntry = { ...entry, ruleId: 'monitoring.routing', score: 85, band: 'good' };
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [monitoringEntry] }), false, 'monitoring history needs provenance');
    assert.equal(
      api.isFeatureRatingHistoryMonth({
        ...month,
        entries: [{ ...monitoringEntry, policyRevision: 'policy-7', dependencyScopes: { subscriptionIds: [], complete: true } }],
      }),
      true
    );
    // eslint-disable-next-line no-sparse-arrays
    assert.equal(api.isFeatureRatingHistoryMonth({ ...month, entries: [entry, ,] }), false);
  });

  test(`${build}: refused reads and retained values are recorded where they cost the rule something`, () => {
    assert.deepEqual(
      [...api.FEATURE_RATING_ACCESS_SOURCES],
      ['cost-data', 'reservations', 'savings-plans', 'security-posture', 'key-vault-metadata', 'tenant-root-reader', 'directory-principals']
    );
    const input = { ruleId: 'commitments.utilization', coverage: 'unavailable', binding: 'same-run', receipt };
    assert.equal(api.isFeatureRatingRuleInput({ ...input, accessDenied: ['reservations', 'savings-plans'] }), true);
    assert.equal(api.isFeatureRatingRuleInput({ ...input, accessDenied: [] }), false, 'a refusal names a source');
    assert.equal(api.isFeatureRatingRuleInput({ ...input, accessDenied: ['reservations', 'reservations'] }), false, 'no duplicates');
    assert.equal(api.isFeatureRatingRuleInput({ ...input, accessDenied: ['billing-admin'] }), false, 'known sources only');
    const complete = { ...input, coverage: 'complete', metric: { kind: 'proportion', matching: 9, evaluated: 10, unknown: 0 } };
    assert.equal(api.isFeatureRatingRuleInput({ ...complete, accessDenied: ['reservations'] }), false, 'a complete read was not refused');
    const retained = { ...complete, retained: { observedAt: '2026-12-13T05:59:36.662Z' } };
    assert.equal(api.isFeatureRatingRuleInput(retained), true);
    assert.equal(api.isFeatureRatingRuleInput({ ...retained, accessDenied: ['reservations'] }), true, 'retained because the read was refused');
    assert.equal(api.isFeatureRatingRuleInput({ ...retained, retained: { observedAt: '13 Dec' } }), false);
    assert.equal(api.isFeatureRatingRuleInput({ ...retained, retained: { observedAt: completedAt, by: 'x' } }), false);
    assert.equal(api.isFeatureRatingRuleInput({ ...input, retained: { observedAt: completedAt } }), false, 'retained values are never terminal');

    assert.equal(api.isFeatureRatingRuleResult({ ...notRated, accessDenied: ['security-posture'] }), true);
    assert.equal(api.isFeatureRatingRuleResult({ ...rated, accessDenied: ['security-posture'] }), false, 'a complete rating carries no refusal');
    assert.equal(api.isFeatureRatingRuleResult({ ...rated, coverage: 'partial', accessDenied: ['security-posture'] }), true);
    const asOf = '2026-12-18T05:59:36.662Z';
    const expiresAt = '2026-12-25T05:59:36.662Z';
    const retainedResult = { ...rated, asOf, expiresAt, accessDenied: ['reservations'] };
    assert.equal(api.isFeatureRatingRuleResult(retainedResult), true);
    assert.equal(api.isFeatureRatingRuleResult({ ...retainedResult, expiresAt: undefined }), false, 'a retained rating expires');
    assert.equal(api.isFeatureRatingRuleResult({ ...retainedResult, expiresAt: asOf }), false, 'and outlives its values');
    assert.equal(api.isFeatureRatingRuleResult({ ...retainedResult, asOf: 'yesterday' }), false);
    assert.equal(api.isFeatureRatingRuleResult({ ...notRated, asOf }), false, 'nothing read, nothing retained');
    assert.equal(
      api.isFeatureRatingRuleResult({ ...notRated, coverage: 'complete', reason: 'unsupported', asOf }),
      false,
      'unsupported never claims retained values'
    );
    assert.equal(api.isFeatureRatingRuleResult({ ...notRated, coverage: 'complete', reason: 'stale', asOf, accessDenied: ['reservations'] }), true);
    assert.equal(
      api.isFeatureRatingRuleResult({ ...notRated, coverage: 'complete', reason: 'too-few', accessDenied: ['reservations'] }),
      false,
      'a complete read was not refused'
    );
    assert.equal(api.isFeatureRatingDocument({ ...document, expiresAt, results: [{ ...rated, asOf, expiresAt }, notRated] }), true);
    assert.equal(
      api.isFeatureRatingDocument({
        ...document,
        expiresAt: document.evaluatedAt,
        results: [{ ...rated, asOf, expiresAt: document.evaluatedAt }, notRated],
      }),
      false,
      'a retained rating that has already lapsed'
    );
    assert.equal(
      api.isFeatureRatingDocument({ ...document, results: [{ ...rated, asOf: '2026-12-23T00:00:00.000Z' }, notRated] }),
      false,
      'retained values cannot postdate the evaluation'
    );
    assert.equal(api.isFeatureRatingHistoryEntry({ ...entry, asOf }), true);
    assert.equal(api.isFeatureRatingHistoryEntry({ ...entry, asOf: '2026-12-23T00:00:00.000Z' }), false);
    const notRatedHistory = { ...entry, status: 'not-rated', reason: 'unavailable', coverage: 'unavailable' };
    delete notRatedHistory.score;
    delete notRatedHistory.band;
    assert.equal(api.isFeatureRatingHistoryEntry(notRatedHistory), true);
    assert.equal(api.isFeatureRatingHistoryEntry({ ...notRatedHistory, asOf }), false, 'history agrees with results on retained values');

    const need = { source: 'reservations', missing: 'Reservations access', fix: 'Grant the connector the Reservations Reader role.' };
    const withRule = rule => ({
      ...grid,
      subscriptions: [{ ...grid.subscriptions[0], cells: [{ ...ratedCell, rules: [rule] }, notRatedCell, { areaId: 'tags', state: 'not-in-plan' }] }],
    });
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf, accessNeeded: [need] })), true);
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf, accessNeeded: [] })), false);
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf, accessNeeded: [need, need] })), false, 'one entry per source');
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf, accessNeeded: [{ ...need, source: 'owner' }] })), false);
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf, accessNeeded: [{ ...need, fix: 'x'.repeat(241) }] })), false);
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf: 'Dec 13' })), false);
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, accessNeeded: [need] })),
      false,
      'a complete, current rating needs no access'
    );
    const partialCell = {
      ...grid,
      subscriptions: [
        {
          ...grid.subscriptions[0],
          cells: [
            { ...ratedCell, notes: ['partial'], rules: [{ ...ruleView, accessNeeded: [need] }] },
            notRatedCell,
            { areaId: 'tags', state: 'not-in-plan' },
          ],
        },
      ],
    };
    assert.equal(api.isFeatureRatingsCompanyGridResponse(partialCell), true, 'a partial rating can need access');
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(withRule({ ...ruleView, asOf: '2026-12-22T02:00:00.001Z' })),
      false,
      'not after the response'
    );
    const evaluatedColumn = rule => ({
      ...grid,
      subscriptions: [
        {
          ...grid.subscriptions[0],
          evaluatedAt: '2026-12-22T01:05:00.000Z',
          cells: [{ ...ratedCell, rules: [rule] }, notRatedCell, { areaId: 'tags', state: 'not-in-plan' }],
        },
      ],
    });
    assert.equal(api.isFeatureRatingsCompanyGridResponse(evaluatedColumn({ ...ruleView, asOf })), true);
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(evaluatedColumn({ ...ruleView, asOf: '2026-12-22T01:05:00.001Z' })),
      false,
      'not after the subscription was evaluated'
    );
    const notRatedView = {
      ruleId: 'security.secure-score',
      status: 'not-rated',
      reason: 'unsupported',
      evidence: notRated.evidence,
      checks: 'Secure Score',
      target: notRatedCell.action,
    };
    const withNotRatedRule = rule => ({
      ...grid,
      subscriptions: [{ ...grid.subscriptions[0], cells: [ratedCell, { ...notRatedCell, rules: [rule] }, { areaId: 'tags', state: 'not-in-plan' }] }],
    });
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withNotRatedRule(notRatedView)), true);
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(withNotRatedRule({ ...notRatedView, asOf })),
      false,
      'unsupported never claims retained values'
    );
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withNotRatedRule({ ...notRatedView, reason: 'stale', asOf })), true);
  });

  test(`${build}: the company grid response agrees with its cells`, () => {
    assert.equal(api.isFeatureRatingsCompanyGridResponse(grid), true);
    const column = grid.subscriptions[0];
    const withColumn = change => ({ ...grid, subscriptions: [{ ...column, ...change }] });
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(withColumn({ objectives: { state: 'applied' } })),
      false,
      'applied objectives name a revision'
    );
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withColumn({ objectives: { state: 'withheld' } })), true);
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(withColumn({ summary: { ...column.summary, actNowCount: 2 } })),
      false,
      'summary agrees with cells'
    );
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withColumn({ cells: [ratedCell, ratedCell] })), false, 'one cell per area');
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(withColumn({ cells: [{ areaId: 'tags', state: 'not-in-plan', band: 'good' }] })),
      false,
      'not-in-plan carries no rating'
    );
    const goodWithStep = { ...ratedCell, score: 90, band: 'good', rules: [{ ...ruleView, score: 90, band: 'good' }] };
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(
        withColumn({
          cells: [goodWithStep],
          summary: { distribution: { good: 1, 'needs-attention': 0, 'act-now': 0, 'not-rated': 0 }, actNowCount: 0, weightedMean: 90 },
        })
      ),
      false,
      'Good shows no next step'
    );
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(
        withColumn({ cells: [{ ...ratedCell, action: { ...target, query: { status: 'expired' } } }, notRatedCell] })
      ),
      false,
      'only supported query values'
    );
    assert.equal(
      api.isFeatureRatingsCompanyGridResponse(
        withColumn({
          cells: [
            { ...ratedCell, action: { page: 'cost-tree', subscriptionId: 'subscription-1', label: 'Open Cost Tree', query: { period: '7d' } } },
            notRatedCell,
          ],
        })
      ),
      false,
      'pages without supported parameters take no query'
    );
    assert.equal(api.isFeatureRatingsCompanyGridResponse(withColumn({ cells: [{ ...notRatedCell, howToRate: undefined }, ratedCell] })), false);
    assert.equal(api.isFeatureRatingsCompanyGridResponse({ ...grid, shownCount: 2 }), false);
  });
}
