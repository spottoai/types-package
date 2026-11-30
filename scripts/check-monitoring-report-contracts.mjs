import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import * as esm from '@spottoai/types-package';

const require = createRequire(import.meta.url);
const cjs = require('@spottoai/types-package');
const fixture = JSON.parse(readFileSync(new URL('../examples/monitoring-report-evidence-v1.json', import.meta.url), 'utf8'));
const { companyId, scope, artifactGeneration, window } = fixture;
const binding = { companyId, scope, artifactGeneration };
const rows = (...items) => ({ totalCount: items.length, omittedCount: 0, rows: items });

const observed = {
  state: 'complete',
  observedAtUtc: window.throughExclusive,
  generationId: 'alert-history-one',
  observedWindow: window,
  firedCount: 0,
  unmatchedRuleCount: 0,
  ungroupedFireCount: 0,
  byDay: [],
  bySeverity: [],
  ruleTargetGroups: rows(),
};

function withReport(report) {
  return { ...fixture, report: { ...fixture.report, ...report } };
}

function publicProjection(report = fixture.report) {
  return { schemaVersion: 1, companyId, window, results: [{ state: 'available', scope, artifactGeneration, report }] };
}

for (const [format, { isMonitoringReportEvidenceV1, isMonitoringReportResponseV1 }] of Object.entries({ esm, cjs })) {
  test(`${format} accepts configuration evidence with historical disabled activity and a bound report response`, () => {
    const evidence = structuredClone(fixture);
    assert.equal(isMonitoringReportEvidenceV1(evidence, binding), true);
    assert.deepEqual(evidence, fixture);
    assert.equal(isMonitoringReportResponseV1(publicProjection()), true);
    assert.equal(isMonitoringReportEvidenceV1({ ...fixture, schemaVersion: 2 }), false);
    assert.equal(isMonitoringReportEvidenceV1(fixture, { ...binding, companyId: 'comp-other' }), false);
    assert.equal(isMonitoringReportEvidenceV1(fixture, { ...binding, artifactGeneration: { ...artifactGeneration, runId: 'other-run' } }), false);
    assert.equal(
      isMonitoringReportEvidenceV1(fixture, { ...binding, scope: { ...scope, providerScopeId: '22222222-2222-4222-8222-222222222222' } }),
      false
    );
  });

  test(`${format} distinguishes complete empty activity from incomplete and unobserved history`, () => {
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: observed })), true);
    for (const state of ['disabled', 'not-collected', 'permission-denied', 'unavailable', 'unsupported']) {
      assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { state } })), true);
      assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { state, firedCount: 0 } })), false);
    }
    const narrower = { ...window, fromInclusive: '2026-11-10T00:00:00.000Z' };
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { ...observed, observedWindow: narrower } })), false);
    assert.equal(
      isMonitoringReportEvidenceV1(withReport({ activity: { ...observed, state: 'partial', observedWindow: narrower, reason: 'truncated' } })),
      true
    );
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { ...observed, state: 'stale', reason: 'previous-observation' } })), true);
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { ...observed, state: 'stale', reason: 'truncated' } })), false);
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { ...observed, activeConditionCount: null } })), false);
  });

  test(`${format} checks counts, requested dates, and evidence for tuning and change associations`, () => {
    const target = fixture.report.findings.rows[0].target;
    const association = {
      id: 'fire-one',
      target,
      classification: 'correlated',
      firedAtUtc: '2026-11-09T12:00:00.000Z',
      changeAtUtc: '2026-11-09T11:55:00.000Z',
      evidence: [{ source: 'change-history', evidenceId: 'change-one' }],
    };
    const activity = {
      ...observed,
      firedCount: 2,
      unmatchedRuleCount: 1,
      ungroupedFireCount: 1,
      activeConditionCount: 1,
      byDay: [{ utcDate: '2026-11-09', firedCount: 2 }],
      bySeverity: [{ severity: 'sev1', firedCount: 2 }],
      ruleTargetGroups: rows({ ruleId: 'rule-one', target, firedCount: 1 }),
      changeAssociations: rows(association),
    };
    const sources = [
      ...fixture.report.sources,
      { source: 'change-history', coverage: { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'changes-one' } },
    ];
    const action = {
      ...fixture.report.actions.rows[0],
      kind: 'tune-alert',
      evidence: [{ source: 'alert-instances', evidenceId: 'fires-one' }],
    };
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity, sources, actions: rows(action) })), true);
    assert.equal(isMonitoringReportEvidenceV1(withReport({ activity, actions: rows(action) })), false);
    assert.equal(isMonitoringReportEvidenceV1(withReport({ actions: rows(action) })), false);
    for (const patch of [
      { unmatchedRuleCount: 3 },
      { ungroupedFireCount: 0 },
      { resolution: { knownDurationCount: 1, shortLivedCount: 2, shortLivedThresholdSeconds: 45 } },
      { byDay: [{ utcDate: '2026-11-09', firedCount: 1 }] },
      { byDay: [{ utcDate: '2026-12-02', firedCount: 2 }] },
      {
        bySeverity: [
          { severity: 'sev1', firedCount: 1 },
          { severity: 'sev1', firedCount: 1 },
        ],
      },
      { ruleTargetGroups: rows({ ruleId: 'rule-one', target, firedCount: 2 }) },
      { ruleTargetGroups: rows() },
      { changeAssociations: rows({ ...association, classification: 'confirmed-expected' }) },
    ]) {
      assert.equal(isMonitoringReportEvidenceV1(withReport({ activity: { ...activity, ...patch }, sources })), false);
    }
  });

  test(`${format} rejects raw provider fields, unsupported classifications and duplicate or oversized scope results`, () => {
    const finding = fixture.report.findings.rows[0];
    for (const patch of [
      { rawAlert: {} },
      { environment: { value: 'production', source: 'name' } },
      { rule: { ...finding.rule, query: 'raw query' } },
      { routing: { ...finding.routing, receiverEmail: 'example@example.invalid' } },
      { routing: { ...finding.routing, channels: ['example@example.invalid'] } },
      { routing: { ...finding.routing, delivery: { state: 'verified' } } },
      { responseContext: { runbookRef: 'https://example.invalid/runbook?sig=private' } },
      { evidence: [{ source: 'metric-rules', evidenceId: 'https://example.invalid/evidence' }] },
    ]) {
      const report = { ...fixture.report, findings: rows({ ...finding, ...patch }) };
      assert.equal(isMonitoringReportResponseV1(publicProjection(report)), false);
    }
    const response = publicProjection();
    const unavailable = {
      state: 'unavailable',
      scope: { ...scope, providerScopeId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
      reason: 'not-collected',
    };
    assert.equal(isMonitoringReportResponseV1({ ...response, results: [...response.results, unavailable] }), true);
    assert.equal(
      isMonitoringReportResponseV1({
        ...response,
        results: [unavailable, { ...unavailable, scope: { ...unavailable.scope, providerScopeId: unavailable.scope.providerScopeId.toUpperCase() } }],
      }),
      false
    );
    assert.equal(isMonitoringReportResponseV1({ ...response, results: [{ ...unavailable, report: fixture.report }] }), false);
    assert.equal(isMonitoringReportResponseV1({ ...response, results: Array(1) }), false);
    assert.equal(isMonitoringReportResponseV1({ ...response, results: Array(51).fill(unavailable) }), false);
  });

  test(`${format} preserves tested delivery and scoped response context`, () => {
    const finding = fixture.report.findings.rows[0];
    const responseContext = {
      owner: 'Service desk',
      supportHours: { summary: 'Weekdays 08:00 to 18:00', timeZone: 'UTC' },
      detectionObjectiveSeconds: 300,
      runbookRef: 'checkout-runbook',
    };
    const routing = {
      state: 'configured',
      suppression: 'unknown',
      channels: ['service-desk'],
      delivery: { state: 'verified', method: 'route-test', verifiedAtUtc: fixture.artifactGeneration.generatedAt },
    };
    assert.equal(isMonitoringReportEvidenceV1(withReport({ findings: rows({ ...finding, routing, responseContext }) })), true);
    assert.equal(
      isMonitoringReportEvidenceV1(
        withReport({ findings: rows({ ...finding, routing, responseContext: { ...responseContext, detectionObjectiveSeconds: 0 } }) })
      ),
      false
    );
  });

  test(`${format} requires distinct billed, scenario and unavailable price evidence`, () => {
    const [scenario, unavailable] = fixture.report.costs.rows;
    for (const patch of [
      { currencyCode: '' },
      { basis: 'amortized' },
      { provenance: 'billing-backed' },
      { aggregation: 'portfolio' },
      { minimumAmountMinor: scenario.maximumAmountMinor + 1 },
      { rates: [{ ...scenario.rates[0], unitRate: 0.000995 }] },
    ]) {
      assert.equal(isMonitoringReportEvidenceV1(withReport({ costs: rows({ ...scenario, ...patch }) })), false);
    }
    assert.equal(isMonitoringReportEvidenceV1(withReport({ costs: rows({ ...unavailable, amountMinor: 0 }) })), false);
    const billed = {
      id: 'billed-notification-credit',
      component: 'notifications',
      window,
      kind: 'billed-spend',
      status: 'available',
      basis: 'billed',
      provenance: 'billing-backed',
      attribution: 'direct',
      currencyCode: 'AUD',
      minorUnitScale: 2,
      amountMinor: -23,
      evidence: [{ source: 'billing', evidenceId: 'billed-notifications' }],
    };
    const sources = [
      ...fixture.report.sources,
      { source: 'billing', coverage: { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'billing-one' } },
    ];
    assert.equal(isMonitoringReportEvidenceV1(withReport({ costs: rows(billed), sources })), true);
    assert.equal(isMonitoringReportEvidenceV1(withReport({ costs: rows({ ...billed, amountMinor: 0 }), sources })), true);
    assert.equal(isMonitoringReportEvidenceV1(withReport({ costs: rows(billed) })), false);
  });
}
