import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, test } from 'node:test';

import * as esm from '@spottoai/types-package';

const require = createRequire(import.meta.url);
const cjs = require('@spottoai/types-package');
test('caller lookups reconcile their fire counts and distinct identities', () => {
  const caller = { caller: 'pat@example.com', label: 'Pat Example', kind: 'user', firedCount: 44 };
  const response = { firedCount: 44, unresolvedFireCount: 0, omittedCallerCount: 0, callers: [caller] };
  assert.equal(esm.isMonitoringReportCallersResponse(response), true);
  assert.equal(cjs.isMonitoringReportCallersResponse({ ...response, unresolvedFireCount: 1 }), false);
  assert.equal(cjs.isMonitoringReportCallersResponse({ ...response, firedCount: 88, callers: [caller, caller] }), false);
  assert.equal(cjs.isMonitoringReportCallersResponse({ ...response, firedCount: 45, omittedCallerCount: 1 }), false);
});
const fixture = JSON.parse(readFileSync(new URL('../examples/monitoring-report-evidence.json', import.meta.url), 'utf8'));
const awsFixture = JSON.parse(readFileSync(new URL('../examples/monitoring-report-aws-evidence.json', import.meta.url), 'utf8'));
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

test('Monitoring Context has its own unsuffixed template after Reliability', () => {
  for (const contracts of [cjs, esm]) {
    assert.equal(contracts.COMPANY_NOTE_CONTEXT_CATEGORY_ORDER.length, 10);
    const reliability = contracts.COMPANY_NOTE_CONTEXT_CATEGORY_ORDER.indexOf('reliability');
    assert.equal(contracts.COMPANY_NOTE_CONTEXT_CATEGORY_ORDER[reliability + 1], 'monitoring');
    assert.ok(contracts.COMPANY_NOTE_CONTEXT_TEMPLATE_KEYS.includes('monitoring'));
    assert.ok(!contracts.COMPANY_NOTE_CONTEXT_TEMPLATE_KEYS.includes('monitoring-v1'));
  }
});

test('approved monitoring windows distinguish policy writes from server-recorded approval', () => {
  const proposedWindow = {
    id: 'deployment-window',
    scope: { kind: 'subscription', providerScopeId: scope.providerScopeId },
    purpose: 'deployment',
    schedule: { kind: 'weekly', daysOfWeek: [1, 3], localStartTime: '23:00', firstDate: '2026-12-01', durationMinutes: 90 },
    timeZone: 'Pacific/Auckland',
    expectedActivity: 'Restart the deployment slots.',
    stillPagingSeverities: ['sev0', 'sev1'],
  };
  const approvedWindow = { ...proposedWindow, approval: { approvedByUserId: 'user-1', approvedAtUtc: '2026-11-29T23:30:00.000Z' } };
  for (const contracts of [cjs, esm]) {
    assert.equal(contracts.isMonitoringPolicyConfigurationInput({ approvedWindows: [proposedWindow] }), true);
    assert.equal(contracts.isMonitoringPolicyConfigurationInput({ approvedWindows: [approvedWindow] }), false);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ approvedWindows: [approvedWindow] }), true);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ approvedWindows: [proposedWindow] }), false);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ approvedWindows: [approvedWindow, approvedWindow] }), false);
    assert.equal(contracts.isMonitoringApprovedWindow({ ...approvedWindow, stillPagingSeverities: ['unknown'] }), false);
    assert.equal(contracts.isMonitoringApprovedWindow({ ...approvedWindow, timeZone: 'West Mars' }), false);
    assert.equal(
      contracts.isMonitoringApprovedWindowInput({
        ...proposedWindow,
        schedule: {
          kind: 'one-time',
          fromInclusive: '2026-12-01T00:00:00.000Z',
          throughExclusive: '2026-12-01T01:00:00.000Z',
        },
      }),
      true
    );
  }
});

test('logging design and spend keep unread evidence, estimated savings and retirement reminders distinct', () => {
  const counts = { pass: 1, fail: 0, review: 0, unknown: 1 };
  const duplicate = {
    id: 'overlapping-logs',
    sourceNodeId: 'application',
    destinationNodeIds: ['ops-logs', 'legacy-logs'],
    category: 'AppTraces',
    state: 'observed-overlap',
    evidence: [{ source: 'workspace-query', id: 'daily-aggregate' }],
  };
  const warehouse = {
    coverage: { applicationInsights: 'complete', diagnosticSettings: 'complete', machineAssociations: 'not-collected', heartbeat: 'not-collected' },
    unresolvedRouteCount: 0,
    workspaces: rows(),
    actions: rows(),
    designScore: { counts, groups: [{ group: 'collection', weight: 100, counts }], bounds: { minimum: 50, maximum: 100 }, provisional: true },
    duplicateCollection: rows(duplicate),
    spend: { evidenceLevel: 'billing-only', queryCoverage: 'permission-denied' },
    waves: [
      {
        kind: 'retirement-review',
        title: 'Review the old logging destination',
        findingIds: ['overlapping-logs'],
        risk: 'low',
        verifyOnNewerScan: false,
        retirementReviewAtUtc: '2027-01-15T00:00:00.000Z',
      },
    ],
  };
  for (const contracts of [cjs, esm]) {
    const accepts = workspaceArchitecture => contracts.isMonitoringReportEvidence(withReport({ workspaceArchitecture }));
    assert.equal(accepts(warehouse), true);
    assert.equal(accepts({ ...warehouse, designScore: { ...warehouse.designScore, provisional: false } }), false);
    assert.equal(accepts({ ...warehouse, duplicateCollection: rows({ ...duplicate, billableDuplicateGB: 8 }) }), false);
    assert.equal(
      accepts({
        ...warehouse,
        duplicateCollection: rows({ ...duplicate, state: 'confirmed-copy', confirmation: 'matching-records', billableDuplicateGB: 8 }),
      }),
      true
    );
    assert.equal(accepts({ ...warehouse, spend: { ...warehouse.spend, breakdown: { window } } }), false);
    assert.equal(accepts({ ...warehouse, waves: [{ ...warehouse.waves[0], ruleDefinitionIds: ['delete-workspace'] }] }), false);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ loggingDesign: { allowedGeographies: ['Australia'], separateProduction: true } }), true);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ loggingDesign: { allowedGeographies: [] } }), false);
  }
});

test('logging checks, savings and policy revisions follow the shared catalogue', () => {
  const counts = { pass: 0, fail: 1, review: 0, unknown: 0 };
  const check = {
    id: 'data-location.geography',
    group: 'data-location',
    state: 'fail',
    title: 'Telemetry is stored outside an allowed geography',
    explanation: 'An application reports to a component in another geography.',
    evidence: [{ source: 'application-insights', id: 'component-route' }],
    affectedNodeIds: ['application'],
    affectedNodeCount: 30,
  };
  const rate = { provenance: 'retail', region: 'australiaeast', currencyCode: 'AUD', unitRate: '0.5', asOfUtc: window.throughExclusive, meterId: 'meter-1' };
  const materiality = {
    currencyCode: 'AUD',
    minorUnitScale: 2,
    medium: { monthlyAmountMinor: 1000, sharePercent: 5 },
    high: { monthlyAmountMinor: 5000, sharePercent: 10 },
  };
  const gates = kinds => kinds.map(kind => ({ kind, state: 'passed' }));
  const estimated = {
    id: 'basic-logs',
    workspaceId: 'ops-logs',
    title: 'Move eligible tables to Basic',
    kind: 'table-plan',
    gates: gates(['target-plan', 'alert-rules', 'security-detections', 'provider-insights', 'workbooks', 'query-usage', 'retention']),
    state: 'estimated',
    impact: 'medium',
    materiality,
    observationWindow: window,
    inputs: { billableGB: 40, currentPlan: 'analytics', targetPlan: 'basic', rates: [rate] },
    monthlyAmount: { minimumMinor: 1500, maximumMinor: 1800, currencyCode: 'AUD', minorUnitScale: 2 },
  };
  const commitment = { id: 'commitment', workspaceId: 'ops-logs', title: 'Review the commitment tier', kind: 'commitment-tier', gates: [], state: 'needs-review' };
  const base = {
    coverage: { applicationInsights: 'complete', diagnosticSettings: 'complete', machineAssociations: 'not-collected', heartbeat: 'not-collected' },
    unresolvedRouteCount: 0,
    workspaces: rows(),
    actions: rows(),
    designChecks: rows(check),
    designScore: { counts, groups: [{ group: 'data-location', weight: 20, counts }], bounds: { minimum: 0, maximum: 0 }, provisional: false, topCheckId: check.id },
    savings: rows(estimated, commitment),
  };
  for (const contracts of [cjs, esm]) {
    const accepts = workspaceArchitecture => contracts.isMonitoringReportEvidence(withReport({ workspaceArchitecture }));
    assert.equal(accepts(base), true);
    assert.equal(contracts.MONITORING_LOGGING_DESIGN_CHECKS.length, new Set(contracts.MONITORING_LOGGING_DESIGN_CHECKS.map(item => item.id)).size);
    assert.equal(contracts.isMonitoringLoggingDesignPolicy({ separateProduction: true }), true);
    // A known check ID stays in its catalogue group; an unknown ID is accepted so providers can add checks first.
    assert.equal(accepts({ ...base, designChecks: rows({ ...check, group: 'naming' }) }), false);
    assert.equal(accepts({ ...base, designChecks: rows({ ...check, id: 'data-location.future-check' }) }), true);
    assert.equal(accepts({ ...base, designChecks: rows(check, check) }), false);
    assert.equal(accepts({ ...base, designChecks: rows({ ...check, affectedNodeCount: 0 }) }), false);
    // A saving kind fixes its gate set, and only a table-plan saving names a target plan.
    assert.equal(accepts({ ...base, savings: rows({ ...estimated, gates: estimated.gates.slice(1) }) }), false);
    assert.equal(accepts({ ...base, savings: rows({ ...estimated, kind: 'retention' }) }), false);
    assert.equal(accepts({ ...base, savings: rows({ ...commitment, gates: gates(['retention']) }) }), false);
    assert.equal(accepts({ ...base, savings: rows({ ...commitment, kind: 'unknown-kind' }) }), false);
    assert.equal(accepts({ ...base, savings: rows({ ...commitment, kind: undefined }) }), false);
    const response = { companyId, revision: '"policy-1"', configuration: { loggingDesign: { allowedGeographies: ['Australia'] } } };
    assert.equal(contracts.isMonitoringPolicyResponse({ ...response, loggingDesignRevision: 'logging-design-1' }), true);
    assert.equal(contracts.isMonitoringPolicyResponse({ ...response, loggingDesignRevision: '' }), false);
  }
});

test('alert investigation results reject unknown evidence and require derived claim permissions', () => {
  const accountScope = { kind: 'provider-scope', scope };
  const request = { scope, alertInstanceId: 'alert-one' };
  const job = { companyId, runId: 'investigation-one' };
  const access = { kind: 'restricted', requirementIds: ['change-monitoring-view'] };
  const grant = { scope: accountScope, capability: 'changes.window', access };
  const execution = {
    ...request,
    ...job,
    trigger: 'portal',
    admittedByUserId: 'operator-one',
    authorityRevision: 'authorized-revision',
    admittedAtUtc: '2026-12-08T09:00:00.000Z',
    expiresAtUtc: '2026-12-08T09:10:00.000Z',
    grants: [grant],
    limits: { maxReads: 20, maxRows: 80, maxBytes: 65536, maxModelCalls: 5, maxElapsedMs: 480000 },
  };
  const timeline = {
    ...request,
    window,
    alert: {
      id: request.alertInstanceId,
      ruleName: 'Availability',
      target: { kind: 'subscription', id: 'scope-one', label: 'Production' },
      severity: 'sev1',
      startedAtUtc: '2026-12-08T09:00:00.000Z',
      condition: 'fired',
      response: 'new',
      statefulness: 'stateful',
    },
    coverage: [{ source: 'github-actions', state: 'not-connected', reasonCode: 'no-integration', requestedWindow: window }],
    entries: rows(),
  };
  const evidence = {
    id: 'change-summary',
    ...grant,
    sourceId: 'activity-one',
    version: { kind: 'generation', id: 'activity-scan' },
    locator: 'verified-change',
    observation: { kind: 'window', window },
  };
  const claim = {
    id: 'verdict',
    kind: 'verdict',
    verdict: 'actionable-incident',
    summary: 'Fresh activity and impact require review.',
    evidenceIds: [evidence.id],
    access,
  };
  const result = {
    ...job,
    revision: 'result-one',
    completedAtUtc: '2026-12-08T09:05:00.000Z',
    timeline,
    evidence: [evidence],
    claims: [claim],
  };
  const change = {
    id: 'change-one',
    kind: 'management-change',
    relation: 'target',
    title: 'Configuration changed',
    occurredAtUtc: '2026-12-08T08:57:00.000Z',
    attribution: { actor: { state: 'observed', kind: 'user', label: 'On-call engineer' } },
    evidenceIds: [evidence.id],
  };
  const withEntries = (...entries) => ({
    ...timeline,
    coverage: [
      ...timeline.coverage,
      { source: 'relationships-graph', state: 'unavailable', reasonCode: 'graph-unavailable', requestedWindow: window },
    ],
    entries: rows(...entries),
  });
  const deploymentEvidence = { ...evidence, id: 'workflow-event', capability: 'deployments.window' };
  const run = {
    integration: 'github-actions',
    repositoryId: 'repo-one',
    workflowId: 'deploy',
    runId: '42',
    attempt: 2,
    actor: { state: 'not-recorded' },
    outcome: 'failed',
    startedAtUtc: '2026-12-08T08:55:00.000Z',
    finishedAtUtc: '2026-12-08T08:59:00.000Z',
  };
  const deployment = {
    id: 'deployment-one',
    kind: 'deployment-run',
    relation: 'target',
    title: 'Deployment attempt failed',
    occurredAtUtc: run.startedAtUtc,
    evidenceIds: [deploymentEvidence.id],
    run,
  };
  const diff = {
    id: 'diff-one',
    kind: 'configuration-diff',
    relation: 'target',
    title: 'Scale settings changed',
    observedChangeInterval: { afterExclusive: run.startedAtUtc, throughInclusive: run.finishedAtUtc },
    evidenceIds: [evidence.id, deploymentEvidence.id],
    attribution: { deploymentRun: { state: 'exact', run, evidenceIds: [deploymentEvidence.id] } },
  };
  const restrictedConclusion = { accessRequired: true, requirementIds: ['change-monitoring-view'] };
  const { access: _privateAccess, ...visibleEvidence } = evidence;
  const safeChange = { ...change, attribution: { actor: { state: 'withheld', ...restrictedConclusion } } };
  for (const contracts of [cjs, esm]) {
    assert.equal(contracts.isAlertInvestigationJobRequested(job), true);
    assert.equal(contracts.isAlertInvestigationJobRequested(execution), false);
    assert.equal(contracts.isAlertInvestigationExecution(execution), true);
    assert.equal(contracts.isAlertInvestigationExecution({ ...execution, trigger: 'webhook' }), false);
    assert.equal(contracts.isAlertInvestigationStoredResult(result), true);
    assert.equal(contracts.isAlertTimeline({ ...timeline, alert: { ...timeline.alert, response: 'closed', condition: 'resolved' } }), true);
    assert.equal(contracts.isAlertInvestigationStoredResult({ ...result, claims: [{ ...claim, evidenceIds: ['unknown-evidence'] }] }), false);
    assert.equal(contracts.isAlertInvestigationStoredResult({ ...result, claims: [{ ...claim, access: { kind: 'alert-scope' } }] }), false);
    assert.equal(contracts.isAlertInvestigationResult(result), false);
    assert.equal(contracts.isAlertInvestigationStoredResult({ ...result, claims: [] }), false);
    assert.equal(contracts.isAlertInvestigationStoredResult({ ...result, timeline: withEntries(change) }), true);
    assert.equal(contracts.isAlertInvestigationStoredResult({ ...result, timeline: withEntries({ ...change, evidenceIds: [] }) }), false);
    assert.equal(
      contracts.isAlertInvestigationStoredResult({ ...result, timeline: withEntries({ ...change, evidenceIds: ['unknown-evidence'] }) }),
      false
    );
    const publicAccess = { kind: 'alert-scope' };
    assert.equal(
      contracts.isAlertInvestigationStoredResult({
        ...result,
        evidence: [{ ...evidence, access: publicAccess }],
        claims: [{ ...claim, access: publicAccess }],
        timeline: withEntries(change),
      }),
      false
    );
    assert.equal(
      contracts.isAlertInvestigationStoredResult({
        ...result,
        evidence: [evidence, deploymentEvidence],
        timeline: withEntries(change, diff, deployment),
      }),
      true
    );
    assert.equal(
      contracts.isAlertInvestigationStoredResult({
        ...result,
        evidence: [evidence, deploymentEvidence],
        timeline: withEntries({ ...diff, evidenceIds: [evidence.id] }),
      }),
      false
    );
    assert.equal(contracts.isAlertTimeline(withEntries({ ...deployment, run: { ...run, finishedAtUtc: '2026-12-08T08:54:00.000Z' } })), false);
    assert.equal(contracts.isAlertTimeline(withEntries({ ...deployment, run: { ...run, actor: undefined } })), false);
    assert.equal(contracts.isAlertTimeline(withEntries({ ...deployment, evidenceIds: [] })), false);
    assert.equal(contracts.isAlertTimeline(withEntries({ ...diff, evidenceIds: [] })), false);
    const withheldResult = { ...result, evidence: [], claims: [], restrictedConclusion };
    assert.equal(contracts.isAlertInvestigationResult(withheldResult), true);
    assert.equal(contracts.isAlertInvestigationResult({ ...withheldResult, restrictedConclusion: undefined }), false);
    assert.equal(contracts.isAlertInvestigationResult({ ...withheldResult, restrictedConclusion: { accessRequired: true } }), false);
    assert.equal(contracts.isAlertInvestigationResult({ ...withheldResult, evidence: [visibleEvidence] }), false);
    assert.equal(contracts.isAlertInvestigationResult({ ...withheldResult, evidence: [visibleEvidence], timeline: withEntries(safeChange) }), true);
    assert.equal(contracts.isAlertInvestigationResult({ ...withheldResult, timeline: withEntries(safeChange) }), false);
    assert.equal(
      contracts.isAlertTimeline(
        withEntries({
          ...safeChange,
          attribution: { actor: { ...safeChange.attribution.actor, label: 'Hidden actor' } },
        })
      ),
      false
    );
  }
});

test('alert timeline requests, engine requests, runs and feedback accept only authorized, bounded shapes', () => {
  const request = { scope, alertInstanceId: 'alert-one' };
  const alertId = `/subscriptions/${scope.providerScopeId}/providers/Microsoft.AlertsManagement/alerts/0b0e3c2a-7d1f-4a55-9c43-6f5f0d3f1a11`;
  const engineRequest = {
    companyId,
    scope,
    providerAlertId: alertId,
    window: { fromInclusive: '2026-12-08T07:00:00.000Z', throughExclusive: '2026-12-08T09:30:00.000Z' },
    visibility: { changeDetail: false, deploymentIntegrations: ['github-actions'] },
  };
  const run = { runId: 'investigation-one', admittedAtUtc: '2026-12-08T09:00:00.000Z', trigger: 'portal', state: 'queued' };
  const completed = {
    ...run,
    ...request,
    state: 'completed',
    completedAtUtc: '2026-12-08T09:06:00.000Z',
    result: { runId: 'investigation-one', revision: 'result-revision' },
  };
  const feedback = { result: completed.result, decision: 'corrected', actualCause: 'A certificate expired on the gateway.' };
  for (const contracts of [cjs, esm]) {
    assert.equal(contracts.ALERT_TIMELINE_DEFAULT_LOOKBACK_MINUTES, 120);
    assert.equal(contracts.isAlertTimelineRequest(request), true);
    assert.equal(contracts.isAlertTimelineRequest({ ...request, lookbackMinutes: 1440 }), true);
    assert.equal(contracts.isAlertTimelineRequest({ ...request, lookbackMinutes: 1441 }), false);
    assert.equal(contracts.isAlertTimelineRequest({ ...request, lookbackMinutes: 30.5 }), false);
    assert.equal(contracts.isAlertTimelineRequest({ ...request, lookbackMinutes: 0 }), false);
    assert.equal(contracts.isAlertTimelineRequest({ ...request, providerAlertId: alertId }), false);

    assert.equal(contracts.isAlertTimelineEngineRequest(engineRequest), true);
    // The engine never receives the opaque Portal identifier, and the alert must sit in the authorized subscription.
    assert.equal(contracts.isAlertTimelineEngineRequest({ ...engineRequest, alertInstanceId: 'alert-one' }), false);
    assert.equal(
      contracts.isAlertTimelineEngineRequest({
        ...engineRequest,
        providerAlertId: alertId.replace(scope.providerScopeId, '11111111-2222-4333-8444-555555555555'),
      }),
      false
    );
    assert.equal(
      contracts.isAlertTimelineEngineRequest({ ...engineRequest, visibility: { changeDetail: true, deploymentIntegrations: [] } }),
      true
    );
    assert.equal(
      contracts.isAlertTimelineEngineRequest({
        ...engineRequest,
        visibility: { changeDetail: true, deploymentIntegrations: ['github-actions', 'github-actions'] },
      }),
      false
    );
    assert.equal(
      contracts.isAlertTimelineEngineRequest({ ...engineRequest, visibility: { changeDetail: 'yes', deploymentIntegrations: [] } }),
      false
    );
    assert.equal(
      contracts.isAlertTimelineEngineRequest({
        ...engineRequest,
        window: { fromInclusive: engineRequest.window.throughExclusive, throughExclusive: engineRequest.window.fromInclusive },
      }),
      false
    );

    // Timeline queue job: identity only, with the authorized request in the protected record.
    const timelineJob = { companyId: engineRequest.companyId, scope: engineRequest.scope, requestId: 'timeline-one' };
    assert.equal(contracts.isAlertTimelineJobRequested(timelineJob), true);
    assert.equal(contracts.isAlertTimelineJobRequested({ ...timelineJob, request: engineRequest }), false);
    assert.equal(contracts.isAlertTimelineJobRequested({ ...timelineJob, requestId: '../timeline' }), false);
    const record = {
      requestId: 'timeline-one',
      admittedAtUtc: '2026-12-08T09:00:00.000Z',
      expiresAtUtc: '2026-12-08T09:10:00.000Z',
      request: engineRequest,
    };
    assert.equal(contracts.isAlertTimelineRequestRecord(record), true);
    assert.equal(contracts.isAlertTimelineRequestRecord({ ...record, expiresAtUtc: '2026-12-08T09:10:00.001Z' }), false);
    assert.equal(contracts.isAlertTimelineRequestRecord({ ...record, expiresAtUtc: record.admittedAtUtc }), false);
    assert.equal(contracts.isAlertTimelineRequestRecord({ ...record, request: { ...engineRequest, alertInstanceId: 'x' } }), false);
    const failure = { requestId: 'timeline-one', failedAtUtc: '2026-12-08T09:01:00.000Z', reasonCode: 'alert-not-found' };
    assert.equal(contracts.isAlertTimelineFailure(failure), true);
    assert.equal(contracts.isAlertTimelineFailure({ ...failure, reasonCode: 'boom' }), false);
    assert.deepEqual(contracts.alertTimelineStoragePaths(timelineJob), {
      request: 'companies/comp-one/alert-investigations/timelines/timeline-one/request.json'.replace('comp-one', engineRequest.companyId),
      timeline: 'companies/comp-one/alert-investigations/timelines/timeline-one/timeline.json'.replace('comp-one', engineRequest.companyId),
      failure: 'companies/comp-one/alert-investigations/timelines/timeline-one/failure.json'.replace('comp-one', engineRequest.companyId),
    });
    assert.throws(() => contracts.alertTimelineStoragePaths({ companyId: engineRequest.companyId, requestId: 'a/b' }));

    assert.equal(contracts.isAlertInvestigationRun(run), true);
    assert.equal(contracts.isAlertInvestigationRun(completed), true);
    assert.equal(contracts.isAlertInvestigationRun({ ...run, state: 'running', stage: 'synthesis' }), true);
    assert.equal(contracts.isAlertInvestigationRun({ ...run, state: 'running', stage: 'drafting' }), false);
    // The alert instance and scope are carried together or not at all.
    assert.equal(contracts.isAlertInvestigationRun({ ...run, alertInstanceId: 'alert-one' }), false);
    assert.equal(contracts.isAlertInvestigationRun({ ...completed, result: undefined }), false);
    assert.equal(
      contracts.isAlertInvestigationRun({ ...run, state: 'failed', completedAtUtc: '2026-12-08T08:00:00.000Z', reasonCode: 'timed-out' }),
      false
    );
    assert.equal(
      contracts.isAlertInvestigationRun({ ...run, state: 'cancelled', completedAtUtc: '2026-12-08T09:01:00.000Z', reasonCode: 'cancelled-by-user' }),
      true
    );

    assert.equal(contracts.isAlertInvestigationFeedbackInput(feedback), true);
    assert.equal(contracts.isAlertInvestigationFeedbackInput({ result: completed.result, decision: 'confirmed' }), true);
    assert.equal(contracts.isAlertInvestigationFeedbackInput({ ...feedback, decision: 'confirmed' }), false);
    // Who recorded the feedback and when are added by the server, never accepted from a client.
    assert.equal(
      contracts.isAlertInvestigationFeedbackInput({ ...feedback, recordedByUserId: 'operator-one', recordedAtUtc: '2026-12-08T09:10:00.000Z' }),
      false
    );
    assert.equal(contracts.isAlertInvestigationFeedbackInput({ ...feedback, actualCause: '' }), false);
  }
});

test('inventory coverage preserves complete totals and admits only verified web test check identities', () => {
  const counts = { confirmedRoute: 1, unconfirmedRoute: 0, noAlert: 0, unknown: 0, excluded: 0 };
  const row = {
    target: { kind: 'resource', id: 'webtest-one', label: 'Checkout availability test' },
    resourceType: 'microsoft.insights/webtests',
    environment: { value: 'production', source: 'approved-tag' },
    state: 'confirmed-route',
    availabilityActionId: 'a'.repeat(64),
    signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({
      signal,
      state: signal === 'errors' ? 'configured' : 'not-applicable',
    })),
  };
  const resourceCoverage = {
    version: 'azure-resource-coverage-v1',
    counts,
    byEnvironment: [{ environment: 'production', counts }],
    resources: rows(row),
    signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({
      signal,
      configured: Number(signal === 'errors'),
      missing: 0,
      unknown: 0,
      notApplicable: Number(signal !== 'errors'),
    })),
  };
  assert.equal(esm.isMonitoringReportResponse(publicProjection({ ...fixture.report, resourceCoverage })), true);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage })), true);
  const signalEvidence = { signal: 'latency', state: 'unknown', unknownReason: 'applicability-unreviewed' };
  const unknownSignalCoverage = {
    ...resourceCoverage,
    resources: rows({ ...row, signals: row.signals.map(signal => (signal.signal === 'latency' ? signalEvidence : signal)) }),
    signals: resourceCoverage.signals.map(signal => (signal.signal === 'latency' ? { ...signal, unknown: 1, notApplicable: 0 } : signal)),
  };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage: unknownSignalCoverage })), true);
  unknownSignalCoverage.resources.rows[0].signals[0] = { ...signalEvidence, state: 'missing' };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage: unknownSignalCoverage })), false);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage: { ...resourceCoverage, byEnvironment: [] } })), false);
  assert.equal(
    cjs.isMonitoringReportEvidence(
      withReport({ resourceCoverage: { ...resourceCoverage, resources: rows({ ...row, signals: row.signals.slice(1) }) } })
    ),
    false
  );
  assert.equal(
    cjs.isMonitoringReportEvidence(
      withReport({ resourceCoverage: { ...resourceCoverage, resources: rows({ ...row, state: 'unconfirmed-route' }) } })
    ),
    false
  );
  const excluded = {
    target: { kind: 'resource', id: 'excluded-one', label: 'Excluded development resource' },
    resourceType: 'microsoft.compute/virtualmachines',
    environment: { value: 'production', source: 'approved-tag' },
    state: 'excluded',
    exclusionReason: 'monitoring-tier',
    monitoringTier: 'non-monitored',
    signals: [],
  };
  const policyCounts = { ...counts, excluded: 1 };
  const policyCoverage = {
    ...resourceCoverage,
    policyRevision: 'revision-1',
    scanPolicyRevision: 'scan-revision-1',
    counts: policyCounts,
    byEnvironment: [{ environment: 'production', counts: policyCounts }],
    byTier: [
      { tier: '24x7', counts },
      { tier: 'non-monitored', counts: { ...counts, confirmedRoute: 0, excluded: 1 } },
    ],
    byCriticality: [{ criticality: 'critical', counts: policyCounts }],
    resources: rows({ ...row, customAlert: true, monitoringTier: '24x7', criticality: 'critical' }, { ...excluded, criticality: 'critical' }),
  };
  assert.equal(esm.isMonitoringReportEvidence(withReport({ resourceCoverage: policyCoverage })), true);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ resourceCoverage: { ...policyCoverage, policyRevision: undefined } })), false);
  assert.equal(
    esm.isMonitoringReportEvidence(withReport({ resourceCoverage: { ...policyCoverage, byTier: policyCoverage.byTier.slice(0, 1) } })),
    false
  );
  assert.equal(esm.isMonitoringReportEvidence(withReport({ resourceCoverage: { ...policyCoverage, byCriticality: [] } })), false);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage: { ...policyCoverage, scanPolicyRevision: '' } })), false);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage, resourceCoverageUnavailableReason: 'inventory-unavailable' })), false);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ resourceCoverageUnavailableReason: 'inventory-unavailable' })), true);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ resourceCoverageUnavailableReason: 'other' })), false);
  assert.equal(
    cjs.isMonitoringReportEvidence(
      withReport({ resourceCoverage: { ...policyCoverage, resources: rows(row, { ...excluded, signals: row.signals }) } })
    ),
    false
  );
});

test('priority proofs require unique action identities and complete comparable source observations', () => {
  const historicalId = 'c'.repeat(64);
  const row = { actionId: 'b'.repeat(64), previousIds: [historicalId], kind: 'metric-settings-aligned', sources: ['inventory', 'metric-rules'] };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ priorityProofs: rows(row) })), true);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ priorityProofs: rows(row, row) })), false);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ priorityProofs: rows({ ...row, sources: ['metric-rules', 'metric-rules'] }) })), false);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ priorityProofs: rows({ ...row, actionId: 'human-readable-name' }) })), false);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ priorityProofs: rows({ ...row, previousIds: [row.actionId] }) })), false);
  const active = { ...fixture.report.actions.rows[0], previousIds: [historicalId] };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ priorityProofs: rows(row), actions: rows(active) })), false);
  const permissionDenied = fixture.report.sources.map(entry =>
    entry.source === 'metric-rules' ? { ...entry, coverage: { state: 'permission-denied' } } : entry
  );
  assert.equal(esm.isMonitoringReportEvidence(withReport({ priorityProofs: rows(row), sources: permissionDenied })), false);
  assert.equal(esm.isMonitoringReportEvidence(withReport({ priorityProofs: rows() })), true);
});

test('an availability proof requires the independently observed web-test source', () => {
  const kind = 'availability-test-configured';
  const required = cjs.MONITORING_REPORT_PRIORITY_PROOF_SOURCES[kind];
  const coverage = { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'route-observation' };
  const bySource = new Map(fixture.report.sources.map(entry => [entry.source, entry]));
  for (const source of required) bySource.set(source, { source, coverage });
  const sources = [...bySource.values()];
  const row = { actionId: 'e'.repeat(64), kind, sources: required };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ sources, priorityProofs: rows(row) })), true);
  assert.equal(
    esm.isMonitoringReportEvidence(
      withReport({ sources: sources.filter(entry => entry.source !== 'availability-tests'), priorityProofs: rows(row) })
    ),
    false
  );
  assert.equal(
    cjs.isMonitoringReportEvidence(
      withReport({ sources, priorityProofs: rows({ ...row, sources: required.filter(source => source !== 'availability-tests') }) })
    ),
    false
  );
});

test('monitoring actions cannot share a current or previous identity', () => {
  const action = fixture.report.actions.rows[0];
  const next = { ...action, id: 'second-action', previousIds: ['legacy-action'] };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ actions: rows({ ...action, previousIds: ['another-legacy-action'] }, next) })), true);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ actions: rows({ ...action, previousIds: ['legacy-action'] }, next) })), false);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ actions: rows({ ...action, previousIds: [next.id] }, next) })), false);
});

test('reviewed draft conditions are admitted only on resource-specific golden-signal actions', () => {
  const action = {
    ...fixture.report.actions.rows[0],
    target: { kind: 'resource', id: 'example-resource', label: 'Example' },
    priority: 5,
    kind: 'add-monitoring',
    recommendedConditionId: 'golden-example',
  };
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ actions: rows(action) })), true);
  assert.equal(cjs.isMonitoringReportEvidence(withReport({ actions: rows({ ...action, kind: 'verify' }) })), false);
});

test('both package entrypoints validate monitoring policy, recorded receipts and completed rechecks', () => {
  const policy = {
    companyId: 'comp-demo',
    revision: 'default-v1',
    configuration: { environmentWeights: { production: 70, nonProduction: 30 } },
  };
  const input = { channels: ['email', 'webhook'], testedAtUtc: '2026-12-09T05:00:00Z' };
  const receipt = {
    ...input,
    actionGroupId: 'a'.repeat(64),
    providerScopeId: '00000000-0000-0000-0000-000000000001',
    recordedAtUtc: '2026-12-09T05:00:10.000Z',
    recordedBy: 'user-on-call',
  };
  const verification = { state: 'verified', observedAtUtc: receipt.recordedAtUtc, runId: 'completed-scan' };
  for (const contracts of [cjs, esm]) {
    assert.equal(contracts.isMonitoringPolicyResponse(policy), true);
    assert.equal(contracts.isMonitoringPolicyResponse({ ...policy, scanPolicyRevision: 'scan-revision-1' }), true);
    assert.equal(contracts.isMonitoringPolicyResponse({ ...policy, scanPolicyRevision: 42 }), false);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ environmentWeights: { production: 0, nonProduction: 0 } }), false);
    assert.equal(
      contracts.isMonitoringPolicyConfiguration({
        resourceCriticalityTag: { source: 'spotto', key: 'workload-criticality', values: { essential: 'critical' } },
      }),
      true
    );
    assert.equal(
      contracts.isMonitoringPolicyConfiguration({
        resourceCriticalityTag: { source: 'spotto', key: 'workload-criticality', values: { essential: 'high' } },
      }),
      false
    );
    assert.equal(contracts.isMonitoringPolicyConfiguration({ environmentWeights: { production: 0, nonProduction: 0, unknown: 5 } }), true);
    assert.equal(contracts.isMonitoringPolicyConfiguration({ environmentWeights: { production: 70, nonProduction: 30, mixed: 101 } }), false);
    assert.equal(contracts.isMonitoringImportance(100), true);
    assert.equal(contracts.isMonitoringImportance(0), false);
    assert.equal(contracts.isMonitoringImportance('20'), false);
    assert.equal(contracts.isMonitoringDeliveryReceiptInput(input), true);
    assert.equal(contracts.isMonitoringDeliveryReceiptInput(receipt), false);
    assert.equal(contracts.isMonitoringDeliveryReceipt(receipt), true);
    assert.equal(contracts.isMonitoringDeliveryReceipt({ ...receipt, channels: ['other'] }), false);
    assert.equal(contracts.isMonitoringDeliveryReceipt({ ...receipt, channels: ['email', 'email'] }), false);
    assert.equal(contracts.isMonitoringPriorityVerification(verification), true);
    assert.equal(contracts.isMonitoringPriorityVerification({ state: 'verified', runId: 'completed-scan' }), false);
  }
});

test('resource-group fallback is opt-in for classified monitoring tags only', () => {
  for (const contracts of [cjs, esm]) {
    const tier = { source: 'azure', key: 'ServiceLevel', values: { retired: 'non-monitored' } };
    const criticality = { source: 'spotto', key: 'Safety', values: { essential: 'critical' } };
    assert.equal(contracts.isMonitoringPolicyConfiguration({ monitoringTierTag: tier, resourceCriticalityTag: criticality }), true);
    assert.equal(
      contracts.isMonitoringPolicyConfiguration({
        monitoringTierTag: { ...tier, inheritResourceGroup: true },
        resourceCriticalityTag: { ...criticality, inheritResourceGroup: true },
      }),
      true
    );
    assert.equal(contracts.isMonitoringPolicyConfiguration({ monitoringTierTag: { ...tier, inheritResourceGroup: false } }), false);
    assert.equal(
      contracts.isMonitoringPolicyConfiguration({
        customAlertTag: { source: 'azure', key: 'Team', value: 'oncall', inheritResourceGroup: true },
      }),
      false
    );
  }
});

const detailBinding = { ...binding, window };
const findingDetail = {
  conditionId: 'vm-availability',
  target: { kind: 'resource', id: 'vm-one' },
  criticality: 'critical',
  environment: { value: 'production', source: 'approved-tag' },
  rule: { state: 'verified-gap', reason: 'missing-rule' },
  routing: { state: 'missing', delivery: { state: 'unverified' } },
};
const firingDetail = {
  ruleId: 'rule-one',
  target: { kind: 'resource', id: 'workspace-one' },
  affectedResourceId: 'vm-one',
  environment: findingDetail.environment,
  caller: { kind: 'user', actorId: 'a'.repeat(64) },
  utcDate: '2026-11-01',
  severity: 'sev4',
  firstFiredAtUtc: '2026-11-01T12:00:01.000Z',
  lastFiredAtUtc: '2026-11-01T12:00:02.000Z',
  firedCount: 2,
  knownDurationCount: 1,
  shortLivedCount: 1,
};
const detailIndex = {
  schemaVersion: 1,
  ...detailBinding,
  findings: { totalCount: 3, omittedCount: 1, pages: [{ rowCount: 1 }, { rowCount: 1 }] },
  activity: {
    coverage: { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'alert-history-one', observedWindow: window },
    firedCount: 5,
    ungroupedFireCount: 1,
    omittedFireCount: 2,
    shortLivedThresholdSeconds: 300,
    pages: [{ rowCount: 1, firedCount: 2 }],
  },
};
const detailPage = (section, pageIndex, ...items) => ({ schemaVersion: 1, ...detailBinding, section, pageIndex, rows: items });

const awsBinding = {
  companyId: awsFixture.companyId,
  scope: awsFixture.scope,
  artifactGeneration: awsFixture.artifactGeneration,
  awsBinding: awsFixture.awsBinding,
};
const awsReport = awsFixture.report;
const awsProjection = {
  schemaVersion: awsFixture.schemaVersion,
  companyId: awsFixture.companyId,
  window: awsFixture.window,
  results: [{ state: 'available', scope: awsFixture.scope, artifactGeneration: awsFixture.artifactGeneration, report: awsReport }],
};

for (const [format, api] of Object.entries({ esm, cjs })) {
  const { isMonitoringReportEvidence, isMonitoringReportResponse } = api;
  const accepts = report => isMonitoringReportEvidence({ ...awsFixture, report });

  test(`${format} binds AWS report evidence to its native account and private connection`, () => {
    assert.equal(isMonitoringReportEvidence(awsFixture, awsBinding), true);
    assert.equal(isMonitoringReportResponse(awsProjection), true);
    assert.equal(isMonitoringReportResponse({ ...awsProjection, results: [...awsProjection.results, ...publicProjection().results] }), true);
    assert.equal(isMonitoringReportResponse({ ...awsProjection, results: [...awsProjection.results, ...awsProjection.results] }), false);
    for (const providerScopeId of [12345678901, '12345678901', '0123456789012', '012345678901\n', scope.providerScopeId]) {
      const invalid = { ...awsFixture.scope, providerScopeId };
      assert.equal(isMonitoringReportEvidence({ ...awsFixture, scope: invalid }), false);
      assert.equal(isMonitoringReportResponse({ ...awsProjection, results: [{ ...awsProjection.results[0], scope: invalid }] }), false);
    }
    assert.equal(isMonitoringReportEvidence({ ...awsFixture, awsBinding: undefined }), false);
    const { awsBinding: _privateBinding, ...publicBinding } = awsBinding;
    assert.equal(isMonitoringReportEvidence(awsFixture, publicBinding), false);
    for (const field of ['cloudAccountId', 'incarnationId']) {
      assert.equal(isMonitoringReportEvidence(awsFixture, { ...awsBinding, awsBinding: { ...awsBinding.awsBinding, [field]: 'old-owner' } }), false);
    }
    assert.equal(isMonitoringReportResponse({ ...awsProjection, awsBinding: awsBinding.awsBinding }), false);
    const result = { ...awsProjection.results[0], awsBinding: awsBinding.awsBinding };
    assert.equal(isMonitoringReportResponse({ ...awsProjection, results: [result] }), false);
  });

  test(`${format} keeps CloudWatch current state and notification enablement independent of history`, () => {
    const [metric, composite] = awsReport.rules.rows;
    const { currentState } = metric.cloudWatch;
    assert.ok(currentState.transitionedAtUtc < awsFixture.window.fromInclusive);
    assert.equal(metric.cloudWatch.actionsEnabled, false);
    assert.equal(metric.state, 'enabled');
    assert.equal(awsReport.activity.firedCount, 0);
    assert.equal(accepts({ ...awsReport, posture: undefined, activity: { state: 'permission-denied' } }), true);
    assert.equal(accepts({ ...awsReport, rules: rows({ ...metric, activity: { firedCount: 0 } }, composite) }), true);
    assert.equal(accepts({ ...awsReport, rules: rows({ ...metric, activity: { firedCount: 0, openCount: 0 } }, composite) }), false);
    assert.equal(accepts({ ...awsReport, activity: { ...awsReport.activity, activeConditionCount: 0 } }), false);
    for (const patch of [
      { state: 'acknowledged' },
      { response: 'new' },
      { observedAtUtc: '2026-12-08T00:06:00.000Z' },
      { transitionedAtUtc: '2026-12-08T00:04:00.000Z' },
    ]) {
      const invalid = { ...metric, cloudWatch: { ...metric.cloudWatch, currentState: { ...currentState, ...patch } } };
      assert.equal(accepts({ ...awsReport, rules: rows(invalid, composite) }), false);
    }
    assert.equal(accepts({ ...awsReport, activity: { ...awsReport.activity, state: 'complete', reason: undefined } }), false);
    assert.equal(accepts({ ...awsReport, posture: { ...awsReport.posture, burdenAxis: 'below-review-threshold' } }), false);
  });

  test(`${format} keeps native monitoring evidence within its provider`, () => {
    assert.equal(isMonitoringReportEvidence({ ...awsFixture, externalTopologyScopes: [] }), false);
    assert.equal(isMonitoringReportEvidence({ ...fixture, awsBinding: awsFixture.awsBinding }), false);
    assert.equal(isMonitoringReportEvidence({ ...fixture, report: awsReport }), false);
    assert.equal(accepts({ ...awsReport, sources: [...awsReport.sources, { source: 'action-groups', coverage: { state: 'unavailable' } }] }), false);
    assert.equal(accepts({ ...awsReport, openAlerts: { state: 'unavailable' } }), false);
    assert.equal(accepts({ ...awsReport, posture: { ...awsReport.posture, policy: api.MONITORING_REPORT_POSTURE_POLICY } }), false);
    assert.equal(
      accepts({ ...awsReport, rules: rows({ ...awsReport.rules.rows[0], actionGroupIds: ['azure-group'] }, awsReport.rules.rows[1]) }),
      false
    );
    assert.equal(
      accepts({
        ...awsReport,
        rules: rows({ ...awsReport.rules.rows[0], effectiveRouting: { state: 'configured' } }, awsReport.rules.rows[1]),
      }),
      false
    );
  });

  test(`${format} bounds SNS routing data to observed topics and opaque foreign references`, () => {
    const { topology, sources } = awsReport;
    const topic = topology.nodes.rows.find(node => node.id === 'topic-ops');
    const external = topology.nodes.rows.find(node => node.id === 'topic-opaque');
    const change = (id, replacement) => ({
      ...awsReport,
      topology: { ...topology, nodes: rows(...topology.nodes.rows.map(node => (node.id === id ? replacement : node))) },
    });
    assert.equal(accepts({ ...awsReport, sources: sources.filter(source => source.source !== 'sns-topics') }), false);
    assert.equal(accepts(change(topic.id, { ...topic, routing: { state: 'configured', channels: ['sms'] } })), false);
    assert.equal(
      accepts(change(topic.id, { ...topic, subscriptions: { ...topic.subscriptions, data: { ...topic.subscriptions.data, confirmedCount: 2 } } })),
      false
    );
    assert.equal(
      accepts(change(topic.id, { ...topic, subscriptions: { ...topic.subscriptions, data: { ...topic.subscriptions.data, endpoints: [] } } })),
      false
    );
    assert.equal(accepts(change(external.id, { ...external, label: 'Foreign topic name' })), false);
    assert.equal(accepts(change(external.id, { ...external, subscriptions: topic.subscriptions })), false);
  });
}

for (const [format, api] of Object.entries({ esm, cjs })) {
  const { isMonitoringReportDetailIndex, isMonitoringReportDetailPage } = api;

  test(`${format} accepts optional firing target labels as display text`, () => {
    const target = { ...firingDetail.target, label: 'Role assignment on example-app' };
    const page = detailPage('activity', 0, { ...firingDetail, target });
    assert.equal(isMonitoringReportDetailPage(page, detailIndex), true);
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, firingDetail), detailIndex), true);

    for (const label of [null, 42, '', ' padded ', 'x'.repeat(201), 'line\nbreak']) {
      const invalid = { ...firingDetail, target: { ...target, label } };
      assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, invalid), detailIndex), false);
    }
    const expandedFinding = { ...findingDetail, target: { ...findingDetail.target, label: 'Example finding' } };
    assert.equal(isMonitoringReportDetailPage(detailPage('findings', 0, expandedFinding), detailIndex), false);
  });

  test(`${format} accepts independently bounded monitoring detail pages bound to the summary scan`, () => {
    assert.equal(isMonitoringReportDetailIndex(detailIndex, detailBinding), true);
    assert.equal(isMonitoringReportDetailPage(detailPage('findings', 1, findingDetail), detailIndex), true);
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, firingDetail), detailIndex), true);
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, { ...firingDetail, caller: { kind: 'unknown' } }), detailIndex), true);
    const secondPage = { ...detailIndex.activity, firedCount: 7, pages: [...detailIndex.activity.pages, detailIndex.activity.pages[0]] };
    assert.equal(isMonitoringReportDetailIndex({ ...detailIndex, activity: secondPage }, detailBinding), true);
    const emptyActivity = { ...detailIndex.activity, firedCount: 0, ungroupedFireCount: 0, omittedFireCount: 0, pages: [] };
    assert.equal(isMonitoringReportDetailIndex({ ...detailIndex, activity: emptyActivity }, detailBinding), true);
    assert.equal(isMonitoringReportDetailIndex({ ...detailIndex, activity: { coverage: { state: 'permission-denied' } } }, detailBinding), true);
    assert.equal(api.isMonitoringReportEvidence(fixture, binding), true);
    assert.equal(api.isMonitoringReportResponse(publicProjection()), true);
  });

  test(`${format} reconciles index counts and declines foreign scan bindings`, () => {
    const { activity, findings } = detailIndex;
    for (const patch of [
      { schemaVersion: 2 },
      { companyId: 'comp-unrelated' },
      { scope: { ...scope, providerScopeId: '22222222-2222-4222-8222-222222222222' } },
      { artifactGeneration: { ...artifactGeneration, runId: 'other-scan' } },
      { window: { ...window, fromInclusive: '2026-11-02T12:00:00.000Z' } },
      { findings: { ...findings, omittedCount: 2 } },
      { findings: { totalCount: 501, omittedCount: 0, pages: [{ rowCount: 501 }] } },
      { activity: { ...activity, omittedFireCount: 1 } },
      { activity: { ...activity, shortLivedThresholdSeconds: 0 } },
      { activity: { ...activity, pages: [{ rowCount: 3, firedCount: 2 }] } },
      { activity: { coverage: { state: 'permission-denied' }, firedCount: 0 } },
      { activity: { ...activity, coverage: { ...activity.coverage, observedWindow: { ...window, fromInclusive: '2026-11-02T12:00:00.000Z' } } } },
    ]) {
      assert.equal(isMonitoringReportDetailIndex({ ...detailIndex, ...patch }, detailBinding), false);
    }
  });

  test(`${format} declines malformed, undeclared and unreconciled detail pages`, () => {
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 1, firingDetail), detailIndex), false);
    assert.equal(isMonitoringReportDetailPage({ ...detailPage('activity', 0), rows: Array(1) }, detailIndex), false);
    const page = detailPage('activity', 0, firingDetail);
    assert.equal(isMonitoringReportDetailPage({ ...page, artifactGeneration: { ...artifactGeneration, runId: 'other-scan' } }, detailIndex), false);
    assert.equal(isMonitoringReportDetailPage(detailPage('findings', 0, { ...findingDetail, query: 'raw query' }), detailIndex), false);
    const differentObservation = {
      ...detailIndex,
      activity: {
        ...detailIndex.activity,
        coverage: {
          ...detailIndex.activity.coverage,
          state: 'partial',
          reason: 'incomplete',
          observedWindow: { ...window, fromInclusive: '2026-11-01T13:00:00.000Z' },
        },
      },
    };
    assert.equal(isMonitoringReportDetailIndex(differentObservation, detailBinding), true);
    assert.equal(isMonitoringReportDetailPage(page, differentObservation), false);
    for (const patch of [
      { firedCount: 3 },
      { knownDurationCount: 3 },
      { shortLivedCount: 2 },
      { firstFiredAtUtc: '2026-11-01T11:59:59.000Z' },
      { lastFiredAtUtc: '2026-11-02T00:00:00.000Z' },
      { utcDate: '2026-11-02' },
      { caller: { kind: 'user', actorId: 'person@example.invalid' } },
      { caller: { ...firingDetail.caller, displayName: 'Person' } },
      { caller: { kind: 'unknown', actorId: firingDetail.caller.actorId } },
      { caller: { kind: 'unclassified', actorId: firingDetail.caller.actorId } },
      { context: { caller: 'person@example.invalid' } },
    ]) {
      assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, { ...firingDetail, ...patch }), detailIndex), false);
    }
    const duplicates = {
      ...detailIndex,
      activity: { ...detailIndex.activity, firedCount: 7, pages: [{ rowCount: 2, firedCount: 4 }] },
    };
    assert.equal(isMonitoringReportDetailIndex(duplicates, detailBinding), true);
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, firingDetail, firingDetail), duplicates), false);
    const relabeled = { ...firingDetail, target: { ...firingDetail.target, label: 'Example workspace' } };
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, firingDetail, relabeled), duplicates), false);
    assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, firingDetail, { ...firingDetail, severity: 'sev3' }), duplicates), true);
  });

  test(`${format} accepts caller kind without a pseudonym and an unclassified observed caller`, () => {
    for (const kind of ['user', 'service-principal', 'managed-identity', 'unclassified', 'unknown', 'not-applicable']) {
      assert.equal(isMonitoringReportDetailPage(detailPage('activity', 0, { ...firingDetail, caller: { kind } }), detailIndex), true);
    }
  });
}

for (const [format, { isMonitoringReportEvidence, isMonitoringReportResponse }] of Object.entries({ esm, cjs })) {
  test(`${format} accepts configuration evidence with historical disabled activity and a bound report response`, () => {
    const evidence = structuredClone(fixture);
    assert.equal(isMonitoringReportEvidence(evidence, binding), true);
    assert.deepEqual(evidence, fixture);
    assert.equal(isMonitoringReportResponse(publicProjection()), true);
    assert.equal(isMonitoringReportEvidence({ ...fixture, schemaVersion: 2 }), false);
    assert.equal(isMonitoringReportEvidence(fixture, { ...binding, companyId: 'comp-other' }), false);
    assert.equal(isMonitoringReportEvidence(fixture, { ...binding, artifactGeneration: { ...artifactGeneration, runId: 'other-run' } }), false);
    assert.equal(
      isMonitoringReportEvidence(fixture, { ...binding, scope: { ...scope, providerScopeId: '22222222-2222-4222-8222-222222222222' } }),
      false
    );
  });

  test(`${format} distinguishes complete empty activity from incomplete and unobserved history`, () => {
    assert.equal(isMonitoringReportEvidence(withReport({ activity: observed })), true);
    for (const state of ['disabled', 'not-collected', 'permission-denied', 'unavailable', 'unsupported']) {
      assert.equal(isMonitoringReportEvidence(withReport({ activity: { state } })), true);
      assert.equal(isMonitoringReportEvidence(withReport({ activity: { state, firedCount: 0 } })), false);
    }
    const narrower = { ...window, fromInclusive: '2026-11-10T00:00:00.000Z' };
    assert.equal(isMonitoringReportEvidence(withReport({ activity: { ...observed, observedWindow: narrower } })), false);
    assert.equal(
      isMonitoringReportEvidence(withReport({ activity: { ...observed, state: 'partial', observedWindow: narrower, reason: 'truncated' } })),
      true
    );
    assert.equal(isMonitoringReportEvidence(withReport({ activity: { ...observed, state: 'stale', reason: 'previous-observation' } })), true);
    assert.equal(isMonitoringReportEvidence(withReport({ activity: { ...observed, state: 'stale', reason: 'truncated' } })), false);
    assert.equal(isMonitoringReportEvidence(withReport({ activity: { ...observed, activeConditionCount: null } })), false);
  });

  test(`${format} validates full coverage counts and a prior completed observation`, () => {
    const coverageSummary = { configuredMatches: 1, verifiedGaps: 0, unverified: 0 };
    const shift = value => new Date(Date.parse(value) - 86_400_000).toISOString();
    const previousScan = {
      artifactGeneration: { runId: 'prior-monitoring-report', generatedAt: shift(artifactGeneration.generatedAt) },
      coverageSummary,
      alertActivity: {
        window: { fromInclusive: shift(window.fromInclusive), throughExclusive: shift(window.throughExclusive) },
        firedCount: 3,
      },
    };
    const report = { coverageSummary, previousScan, activity: observed };
    assert.equal(isMonitoringReportEvidence(withReport(report)), true);
    assert.equal(isMonitoringReportResponse(publicProjection(withReport(report).report)), true);
    assert.equal(
      isMonitoringReportEvidence(withReport({ ...report, coverageSummary: { ...coverageSummary, configuredMatches: 0, unverified: 1 } })),
      false
    );
    assert.equal(isMonitoringReportEvidence(withReport({ ...report, previousScan: { ...previousScan, artifactGeneration } })), false);
    assert.equal(isMonitoringReportEvidence(withReport({ ...report, activity: { state: 'unavailable' } })), false);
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
    assert.equal(isMonitoringReportEvidence(withReport({ activity, sources, actions: rows(action) })), true);
    assert.equal(isMonitoringReportEvidence(withReport({ activity, actions: rows(action) })), false);
    assert.equal(isMonitoringReportEvidence(withReport({ actions: rows(action) })), false);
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
      assert.equal(isMonitoringReportEvidence(withReport({ activity: { ...activity, ...patch }, sources })), false);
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
      assert.equal(isMonitoringReportResponse(publicProjection(report)), false);
    }
    const response = publicProjection();
    const unavailable = {
      state: 'unavailable',
      scope: { ...scope, providerScopeId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
      reason: 'not-collected',
    };
    assert.equal(isMonitoringReportResponse({ ...response, results: [...response.results, unavailable] }), true);
    assert.equal(
      isMonitoringReportResponse({
        ...response,
        results: [unavailable, { ...unavailable, scope: { ...unavailable.scope, providerScopeId: unavailable.scope.providerScopeId.toUpperCase() } }],
      }),
      false
    );
    assert.equal(isMonitoringReportResponse({ ...response, results: [{ ...unavailable, report: fixture.report }] }), false);
    assert.equal(isMonitoringReportResponse({ ...response, results: Array(1) }), false);
    assert.equal(isMonitoringReportResponse({ ...response, results: Array(51).fill(unavailable) }), false);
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
    assert.equal(isMonitoringReportEvidence(withReport({ findings: rows({ ...finding, routing, responseContext }) })), true);
    assert.equal(
      isMonitoringReportEvidence(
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
      assert.equal(isMonitoringReportEvidence(withReport({ costs: rows({ ...scenario, ...patch }) })), false);
    }
    assert.equal(isMonitoringReportEvidence(withReport({ costs: rows({ ...unavailable, amountMinor: 0 }) })), false);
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
    assert.equal(isMonitoringReportEvidence(withReport({ costs: rows(billed), sources })), true);
    assert.equal(isMonitoringReportEvidence(withReport({ costs: rows({ ...billed, amountMinor: 0 }), sources })), true);
    assert.equal(isMonitoringReportEvidence(withReport({ costs: rows(billed) })), false);
  });
}

// Monitoring map, rule inventory and open alerts (optional version-one sections).
const at = window.throughExclusive;
const mapSources = [
  ...fixture.report.sources,
  { source: 'telemetry', coverage: { state: 'complete', observedAtUtc: at, generationId: 'telemetry-one' } },
  { source: 'diagnostic-settings', coverage: { state: 'partial', reason: 'truncated', observedAtUtc: at, generationId: 'diagnostics-one' } },
];
const appTarget = { kind: 'resource', id: 'app-checkout', label: 'app-checkout' };
const ruleOne = {
  id: 'rule-one',
  name: 'Checkout response time',
  family: 'metric-rules',
  state: 'enabled',
  detail: 'definition',
  severity: 'sev2',
  signal: {
    kind: 'metric',
    criteria: rows({
      metricName: 'HttpResponseTime',
      aggregation: 'Average',
      operator: 'gt',
      threshold: { type: 'static', value: 5 },
      failingPeriods: { violations: 1, periods: 1 },
    }),
    windowSeconds: 900,
    frequencySeconds: 300,
  },
  scope: { kind: 'resources', targets: [appTarget], omittedTargetCount: 0 },
  actionGroupIds: ['ag-app-alerts'],
  matchedConditionIds: fixture.report.findings.rows.map(row => row.conditionId).slice(0, 1),
  settingComparisons: [
    {
      conditionId: fixture.report.findings.rows[0].conditionId,
      managedBy: 'customer',
      rows: [{ setting: 'window', current: '15 min', reference: '5 min' }],
    },
  ],
  evidence: [{ source: 'metric-rules', evidenceId: 'rule-one-definition' }],
};
const inventoryOnly = {
  id: 'rule-heartbeat',
  name: 'VM heartbeat',
  family: 'log-search-rules',
  state: 'unknown',
  detail: 'inventory-only',
  scope: { kind: 'unknown' },
  actionGroupIds: [],
  matchedConditionIds: [],
  evidence: [{ source: 'inventory', evidenceId: 'rule-heartbeat-inventory' }],
};
const topology = {
  nodes: rows(
    { id: 'app-checkout', kind: 'resource', label: 'app-checkout', resourceType: 'microsoft.web/sites', pathState: 'monitored' },
    { id: 'appi-checkout', kind: 'telemetry-component', label: 'appi-checkout', resourceType: 'microsoft.insights/components' },
    { id: 'law-shared', kind: 'workspace', label: 'law-shared' },
    {
      id: 'vm-group',
      kind: 'resource-group',
      label: 'Virtual machines',
      resourceType: 'microsoft.compute/virtualmachines',
      pathState: 'logs-without-rule',
      members: { totalCount: 63, omittedCount: 62, rows: [{ kind: 'resource', id: 'vm-one', label: 'vm-one' }] },
    },
    { id: 'node-rule-one', kind: 'alert-rule', label: 'Checkout response time', ruleId: 'rule-one' },
    { id: 'ag-app-alerts', kind: 'action-group', label: 'ag-app-alerts', routing: { state: 'referenced' } }
  ),
  edges: rows(
    { id: 'e1', kind: 'sends-telemetry', from: 'app-checkout', to: 'appi-checkout', evidence: 'observed', source: 'telemetry' },
    { id: 'e2', kind: 'stores-in', from: 'appi-checkout', to: 'law-shared', evidence: 'configured', source: 'telemetry' },
    {
      id: 'e3',
      kind: 'sends-logs',
      from: 'vm-group',
      to: 'law-shared',
      evidence: 'configured',
      source: 'diagnostic-settings',
      logCategoryCount: 3,
      metrics: true,
    },
    { id: 'e4', kind: 'watches', from: 'node-rule-one', to: 'app-checkout', evidence: 'configured', source: 'metric-rules' },
    { id: 'e5', kind: 'notifies', from: 'node-rule-one', to: 'ag-app-alerts', evidence: 'configured', source: 'metric-rules' }
  ),
};
const openAlert = {
  id: 'alert-one',
  ruleId: 'rule-one',
  ruleName: 'Checkout response time',
  target: appTarget,
  severity: 'sev2',
  startedAtUtc: window.fromInclusive,
  condition: 'resolved',
  response: 'new',
  statefulness: 'stateful',
};
const openAlerts = { state: 'complete', observedAtUtc: at, generationId: observed.generationId, observedWindow: window, alerts: rows(openAlert) };
const mapActivity = {
  ...observed,
  firedCount: 1,
  activeConditionCount: 0,
  openResponseCount: 1,
  byDay: [{ utcDate: window.fromInclusive.slice(0, 10), firedCount: 1 }],
  bySeverity: [{ severity: 'sev2', firedCount: 1 }],
  ruleTargetGroups: rows({ ruleId: ruleOne.id, target: appTarget, firedCount: 1 }),
};
const mapReport = { sources: mapSources, rules: rows(ruleOne, inventoryOnly), activity: mapActivity, openAlerts, topology };

const detailCoverage = { state: 'complete', observedAtUtc: at, generationId: 'detail-one' };
const detail = data => ({ coverage: detailCoverage, data });
const windowedDetail = (data, fromInclusive) => ({
  coverage: { ...detailCoverage, observedWindow: { fromInclusive, throughExclusive: at } },
  data,
});
const receiver = {
  type: 'email',
  label: 'On-call',
  state: 'disabled',
  destination: { kind: 'email-domain', domain: 'example.invalid' },
  useCommonAlertSchema: true,
};
const receiverData = { counts: [{ channel: 'email', count: 1 }], details: rows(receiver) };
const workspaceSettings = {
  configuration: detail({
    pricingTier: 'PerGB2018',
    defaultRetentionDays: 395,
    dailyCap: { state: 'configured', dailyQuotaGB: 1 },
    ingestionStatus: 'over-quota',
  }),
  tables: detail(rows({ name: 'Perf', plan: 'analytics', retentionDays: 30, totalRetentionDays: 395 })),
  billableIngestion: windowedDetail(rows({ name: 'Perf', billableIngestionGB: 26.309 }), '2026-10-31T12:00:00.000Z'),
};
const applicationInsightsSettings = {
  configuration: detail({ ingestionSamplingPercentage: 95, componentRetentionDays: 90 }),
  dailyCap: detail({ state: 'uncapped' }),
  traceSeverity: windowedDetail(rows({ severity: 'information', recordCount: 2048, billableBytes: 2048000 }), '2026-11-24T12:00:00.000Z'),
};
const collectionSettings = detail(
  rows(
    { kind: 'performance-counters', streams: ['Microsoft-Perf'], samplingIntervalSeconds: 10, counterSpecifierCount: 40 },
    {
      kind: 'windows-event-logs',
      queryCount: 2,
      channels: rows({ name: 'Microsoft-Windows-TaskScheduler/Operational', levels: ['warning', 'error'] }),
    }
  )
);
const processingRule = {
  id: 'quiet-maintenance',
  name: 'Quiet during maintenance',
  state: 'enabled',
  scope: {
    kind: 'targets',
    targets: rows(
      { kind: 'resource-group', id: 'rg-checkout', label: 'Checkout' },
      { kind: 'resource-group', id: 'rg-backoffice', label: 'Back office' },
      appTarget
    ),
  },
  action: { kind: 'suppress-notifications' },
  filterCount: 0,
  schedule: {
    kind: 'recurring',
    timeZone: 'AUS Eastern Standard Time',
    recurrences: rows({ kind: 'weekly', daysOfWeek: ['saturday'], startTime: '22:00:00', endTime: '02:00:00' }),
  },
};
const detailSources = [
  ...mapSources.filter(({ source }) => source !== 'action-groups' && source !== 'processing-rules'),
  { source: 'action-groups', coverage: detailCoverage },
  { source: 'processing-rules', coverage: detailCoverage },
];
const detailedNodes = [
  ...topology.nodes.rows.map(node => {
    if (node.kind === 'workspace') return { ...node, workspaceSettings };
    if (node.kind === 'telemetry-component') return { ...node, applicationInsightsSettings };
    if (node.kind === 'action-group') return { ...node, routing: { state: 'configured', channels: ['email'] }, receivers: detail(receiverData) };
    return node;
  }),
  { id: 'dcr-vms', kind: 'data-collection-rule', label: 'VM collection', collectionSettings },
];

for (const [format, api] of Object.entries({ esm, cjs })) {
  const { isMonitoringReportEvidence, isMonitoringReportResponse, isMonitoringLiveOpenAlertsResponse } = api;
  const accepts = report => isMonitoringReportEvidence(withReport({ ...mapReport, ...report }), binding);
  const withNodes = (kind, patch) => ({
    ...topology,
    nodes: rows(...detailedNodes.map(node => (node.kind === kind ? { ...node, ...patch } : node))),
  });

  test(`${format} accepts diagnostic settings read counts only as a whole, consistent group`, () => {
    const base = { kind: 'diagnostic-settings', inventoryResourceCount: 1680, eligibleResourceCount: 1226, skippedAtCap: 0, skippedAtDeadline: 12, timedOut: 1 };
    const counts = { sendsLogsCount: 400, noLogsCount: 700, notReadCount: 126, carriedForwardCount: 600, oldestReadAtUtc: at };
    const withCollection = collection => ({
      sources: mapSources.map(source => (source.source === 'diagnostic-settings' ? { ...source, collection } : source)),
    });
    assert.equal(accepts(withCollection(base)), true, 'reports without the counts stay valid');
    assert.equal(accepts(withCollection({ ...base, ...counts })), true);
    const none = { sendsLogsCount: 0, noLogsCount: 0, notReadCount: 1226, carriedForwardCount: 0 };
    assert.equal(accepts(withCollection({ ...base, ...none })), true, 'no read has no read time');
    assert.equal(accepts(withCollection({ ...base, ...none, oldestReadAtUtc: at })), false, 'a read time needs a read');
    assert.equal(accepts(withCollection({ ...base, ...counts, oldestReadAtUtc: undefined })), false, 'reads need their oldest time');
    assert.equal(accepts(withCollection({ ...base, ...counts, notReadCount: 125 })), false, 'counts partition the eligible resources');
    assert.equal(accepts(withCollection({ ...base, ...counts, carriedForwardCount: 1101 })), false, 'carried reads are reads');
    assert.equal(accepts(withCollection({ ...base, ...counts, carriedForwardCount: undefined })), false, 'the group is whole');
    assert.equal(accepts(withCollection({ ...base, ...counts, sendsLogsCount: 400.5, noLogsCount: 699.5 })), false);
    assert.equal(accepts(withCollection({ ...base, oldestReadAtUtc: at })), false, 'a read time needs the counts');
    assert.equal(accepts(withCollection({ ...base, ...counts, oldestReadAtUtc: 'yesterday' })), false);
  });

  test(`${format} checks full rule and activity counts independently from bounded detail`, () => {
    const ruleInventory = [
      {
        family: 'metric-rules',
        inventoryCount: 2035,
        definitions: { enabled: 2026, disabled: 9, stateUnknown: 0, enabledWithoutActionGroup: 3, enabledWithUnknownActionGroups: 2 },
      },
    ];
    const responseReadiness = {
      enabledRules: { totalCount: 2026, configured: 2000, verifiedGaps: 3, suppressed: 10, unverified: 13, deliveryVerified: 1 },
    };
    const activity = { ...mapActivity, firedRuleCount: 1, knownSuppressedCount: 1, suppressionObservedCount: 1 };
    const report = { ...mapReport, ruleInventory, responseReadiness, activity };
    assert.equal(accepts(report), true);
    assert.equal(isMonitoringReportResponse(publicProjection({ ...fixture.report, ...report })), true);
    for (const patch of [{ firedRuleCount: 2 }, { firedRuleCount: 0 }, { suppressionObservedCount: 0 }, { suppressionObservedCount: 2 }]) {
      assert.equal(accepts({ ...report, activity: { ...activity, ...patch } }), false);
    }
    for (const patch of [{ configured: 1999 }, { deliveryVerified: 2001 }, { totalCount: 300 }]) {
      assert.equal(accepts({ ...report, responseReadiness: { enabledRules: { ...responseReadiness.enabledRules, ...patch } } }), false);
    }
    for (const patch of [{ enabledWithoutActionGroup: 2025 }, { enabledWithUnknownActionGroups: undefined }]) {
      const [inventory] = ruleInventory;
      assert.equal(accepts({ ...report, ruleInventory: [{ ...inventory, definitions: { ...inventory.definitions, ...patch } }] }), false);
    }
    const withheld = api.withholdMonitoringReportNodes({ ...fixture.report, ...report }, new Set(['ag-app-alerts']));
    assert.equal(withheld.responseReadiness, undefined);
    assert.equal(withheld.topology.nodes.rows.find(node => node.id === 'ag-app-alerts').routing.reason, 'outside-authorized-scope');
    assert.equal(isMonitoringReportResponse(publicProjection(withheld)), true);
  });

  test(`${format} checks cap observations and links a cap increase to a priced ingestion scenario`, () => {
    const config = {
      ...workspaceSettings.configuration,
      data: { ...workspaceSettings.configuration.data, quotaNextResetAtUtc: '2026-12-01T22:00:00.000Z' },
    };
    const capHistory = windowedDetail({ daysWithCapEvents: 30 }, window.fromInclusive);
    const cost = { ...fixture.report.costs.rows[0], id: 'cap-cost', component: 'ingestion', assumptions: 'An additional 0.1 GB ingested each day.' };
    const capIncrease = { proposedDailyQuotaGB: 1.1, assumedAdditionalIngestionGBPerDay: 0.1, costId: cost.id };
    const settings = { ...workspaceSettings, configuration: config, capHistory, capIncrease };
    const topologyWithCap = workspaceSettings => withNodes('workspace', { workspaceSettings });
    const action = {
      ...fixture.report.actions.rows[0],
      target: { kind: 'resource', id: 'law-shared', label: 'law-shared' },
      reasonCode: 'workspace-cap-reached',
      evidence: [{ source: 'telemetry', evidenceId: 'law-shared' }],
    };
    const report = { ...mapReport, sources: detailSources, topology: topologyWithCap(settings), costs: rows(cost), actions: rows(action) };
    assert.equal(accepts(report), true);
    assert.equal(isMonitoringReportResponse(publicProjection({ ...fixture.report, ...report })), true);
    assert.equal(accepts({ ...report, costs: rows() }), false);
    assert.equal(accepts({ ...report, costs: rows({ ...cost, component: 'retention' }) }), false);
    for (const patch of [
      { capHistory: { ...capHistory, data: { daysWithCapEvents: 32 } } },
      { capHistory: { ...capHistory, coverage: { state: 'permission-denied' } } },
      { capHistory: windowedDetail({ daysWithCapEvents: 2 }, '2026-12-01T00:00:00.000Z') },
      { configuration: { ...config, data: { ...config.data, quotaNextResetAtUtc: 'tomorrow' } } },
      { capIncrease: { ...capIncrease, proposedDailyQuotaGB: 0.9 } },
      { capIncrease: { ...capIncrease, assumedAdditionalIngestionGBPerDay: 0.2 } },
    ]) {
      assert.equal(accepts({ ...report, topology: topologyWithCap({ ...settings, ...patch }) }), false);
    }
    assert.equal(accepts({ ...report, actions: rows({ ...action, evidence: [] }) }), false);
  });

  test(`${format} qualifies unreadable action groups without exposing provider details`, () => {
    for (const reason of ['outside-authorized-scope', 'permission-denied', 'not-found', 'unavailable', 'not-collected']) {
      assert.equal(
        accepts({ sources: detailSources, topology: withNodes('action-group', { routing: { state: 'referenced', reason }, receivers: undefined }) }),
        true
      );
    }
    assert.equal(
      accepts({
        sources: detailSources,
        topology: withNodes('action-group', { routing: { state: 'configured', channels: ['email'], reason: 'not-found' } }),
      }),
      false
    );
    assert.equal(
      accepts({
        sources: detailSources,
        topology: withNodes('action-group', { routing: { state: 'referenced', reason: 'raw provider error' }, receivers: undefined }),
      }),
      false
    );
  });

  test(`${format} accepts independent settings and observation blocks in stored and public reports`, () => {
    const enriched = { ...mapReport, sources: detailSources, topology: withNodes(), processingRules: detail(rows(processingRule)) };
    assert.equal(accepts(enriched), true);
    assert.equal(isMonitoringReportResponse(publicProjection({ ...fixture.report, ...enriched })), true);
    const denied = { coverage: { state: 'permission-denied' } };
    const report = {
      ...enriched,
      topology: withNodes('workspace', { workspaceSettings: { ...workspaceSettings, billableIngestion: denied } }),
    };
    assert.equal(accepts(report), true);
    assert.equal(
      accepts({ ...report, topology: withNodes('workspace', { workspaceSettings: { billableIngestion: { ...denied, data: rows() } } }) }),
      false
    );
    assert.equal(accepts({ ...report, topology: withNodes('alert-rule', { workspaceSettings }) }), false);
  });

  test(`${format} validates receiver counts and keeps contact details out`, () => {
    const acceptsReceivers = (data, routing) =>
      accepts({
        sources: detailSources,
        topology: withNodes('action-group', { receivers: detail(data), ...(routing ? { routing } : {}) }),
      });
    assert.equal(acceptsReceivers({ counts: receiverData.counts }), true);
    assert.equal(acceptsReceivers({ counts: [{ channel: 'sms', count: 1 }] }), false);
    assert.equal(acceptsReceivers(receiverData, { state: 'referenced' }), false);
    assert.equal(accepts({ topology: withNodes(), sources: detailSources.filter(row => row.source !== 'action-groups') }), false);
    for (const candidate of [
      { ...receiver, label: 'admin@example.invalid' },
      { ...receiver, label: '+61 1234 5678' },
      { ...receiver, label: '\u0660\u0662\u0661 \u0661\u0662\u0663 \u0664\u0665\u0666\u0667' },
      { ...receiver, state: 'delivered' },
      { ...receiver, destination: { kind: 'email-domain', domain: 'admin@example.invalid' } },
      { type: 'webhook', destination: { kind: 'webhook-host', host: 'https://example.invalid/hook?sig=private' } },
      { type: 'logic-app', destination: { kind: 'azure-resource', name: '/subscriptions/private/resourceGroups/rg' } },
      { ...receiver, address: 'admin@example.invalid' },
      { ...receiver, type: 'constructor' },
    ]) {
      const counts = [{ channel: candidate.type === 'webhook' ? 'webhook' : candidate.type === 'logic-app' ? 'automation' : 'email', count: 1 }];
      assert.equal(acceptsReceivers({ counts, details: rows(candidate) }), false);
    }
    assert.equal(acceptsReceivers({ ...receiverData, counts: [{ channel: 'sms', count: 1 }] }), false);
    assert.equal(acceptsReceivers({ ...receiverData, counts: [{ channel: 'email', count: 2 }] }), false);
  });

  test(`${format} requires bounded windows, valid settings and aggregate-only telemetry`, () => {
    const acceptsWorkspace = patch =>
      accepts({ sources: detailSources, topology: withNodes('workspace', { workspaceSettings: { ...workspaceSettings, ...patch } }) });
    assert.equal(acceptsWorkspace({ billableIngestion: detail(rows()) }), false);
    assert.equal(acceptsWorkspace({ billableIngestion: windowedDetail(rows(), '2026-10-30T00:00:00.000Z') }), false);
    assert.equal(
      acceptsWorkspace({ billableIngestion: windowedDetail(rows({ name: 'Perf', billableIngestionGB: -1 }), '2026-11-01T00:00:00.000Z') }),
      false
    );
    assert.equal(acceptsWorkspace({ tables: detail(rows({ name: 'Perf', retentionDays: 90, totalRetentionDays: 30 })) }), false);
    assert.equal(acceptsWorkspace({ tables: detail(rows({ name: 'Perf', plan: 'analytics' }, { name: 'perf', plan: 'basic' })) }), false);
    assert.equal(acceptsWorkspace({ configuration: detail({ dailyCap: { state: 'uncapped', dailyQuotaGB: 0 } }) }), false);
    assert.equal(
      acceptsWorkspace({
        configuration: { ...workspaceSettings.configuration, coverage: { ...detailCoverage, observedAtUtc: '2026-12-04T00:00:00.000Z' } },
      }),
      false
    );

    const acceptsComponent = patch =>
      accepts({
        sources: detailSources,
        topology: withNodes('telemetry-component', {
          applicationInsightsSettings: { ...applicationInsightsSettings, ...patch },
        }),
      });
    const trace = applicationInsightsSettings.traceSeverity.data.rows[0];
    for (const patch of [{ message: 'private log text' }, { severity: 'debug' }, { recordCount: 0 }]) {
      assert.equal(acceptsComponent({ traceSeverity: windowedDetail(rows({ ...trace, ...patch }), '2026-11-24T12:00:00.000Z') }), false);
    }
    assert.equal(acceptsComponent({ traceSeverity: windowedDetail(rows(trace), '2026-11-23T00:00:00.000Z') }), false);
    assert.equal(acceptsComponent({ configuration: detail({ ingestionSamplingPercentage: 101 }) }), false);
    assert.equal(
      accepts({
        sources: detailSources,
        topology: withNodes('data-collection-rule', {
          collectionSettings: detail(rows({ kind: 'windows-event-logs', queryCount: 1, xPathQueries: ['System!*'] })),
        }),
      }),
      false
    );
  });

  test(`${format} qualifies processing rules separately from their applicability to findings`, () => {
    const finding = fixture.report.findings.rows[0];
    const withRule = (rule, id = rule.id) => ({
      sources: detailSources,
      processingRules: detail(rows(rule)),
      findings: rows({ ...finding, routing: { ...finding.routing, processingRuleIds: rows(id) } }),
    });
    assert.equal(accepts(withRule(processingRule)), true);
    assert.equal(accepts(withRule({ ...processingRule, action: { kind: 'add-action-groups', actionGroupIds: rows('ag-app-alerts') } })), true);
    assert.equal(accepts(withRule(processingRule, 'missing-rule')), false);
    assert.equal(accepts(withRule({ ...processingRule, state: 'disabled' })), false);
    assert.equal(accepts(withRule({ ...processingRule, action: undefined })), false);
    assert.equal(accepts(withRule({ ...processingRule, schedule: { kind: 'unverified' } })), false);
    assert.equal(accepts(withRule({ ...processingRule, scope: { kind: 'targets', targets: rows(appTarget, appTarget) } })), false);
    assert.equal(accepts(withRule({ ...processingRule, schedule: { kind: 'one-time', effectiveUntilUtc: at } })), true);
    assert.equal(accepts(withRule({ ...processingRule, schedule: { kind: 'one-time', effectiveFromUtc: at, effectiveUntilUtc: at } })), false);
    assert.equal(accepts({ ...withRule(processingRule), sources: mapSources.filter(row => row.source !== 'processing-rules') }), false);
  });

  const edge = (patch, index = 0) => ({
    topology: { ...topology, edges: rows(...topology.edges.rows.map((row, i) => (i === index ? { ...row, ...patch } : row))) },
  });

  test(`${format} accepts the map, rule inventory and open alerts, and older reports without them`, () => {
    assert.equal(accepts({}), true);
    assert.equal(isMonitoringReportResponse(publicProjection({ ...fixture.report, ...mapReport })), true);
    assert.equal(isMonitoringReportEvidence(fixture, binding), true);
    assert.equal(accepts({ activity: { state: 'permission-denied' }, openAlerts: { state: 'permission-denied' } }), true);
  });

  test(`${format} validates optional effective routing on enabled Azure rule definitions`, () => {
    const withRouting = effectiveRouting => ({ ...mapReport, rules: rows({ ...ruleOne, effectiveRouting }, inventoryOnly) });
    for (const routing of [
      undefined,
      { state: 'configured' },
      { state: 'suppressed' },
      { state: 'verified-gap', reason: 'action-group-not-found' },
      { state: 'verified-gap', reason: 'action-group-no-receivers' },
      { state: 'unverified', reason: 'outside-authorized-scope' },
      { state: 'unverified', reason: 'cross-subscription-action-group' },
    ]) {
      const report = withRouting(routing);
      assert.equal(accepts(report), true);
      assert.equal(isMonitoringReportResponse(publicProjection({ ...fixture.report, ...report })), true);
    }
    for (const routing of [
      null,
      { state: 'missing' },
      { state: 'verified-gap' },
      { state: 'unverified', reason: 'action-group-not-found' },
      { state: 'verified-gap', reason: 'outside-authorized-scope' },
      { state: 'configured', reason: 'action-group-no-receivers' },
      { state: 'unverified', reason: 'raw provider error' },
      { state: 'unverified', reason: 'action-group-unreadable', destinationId: 'private-destination' },
    ]) {
      assert.equal(accepts(withRouting(routing)), false);
    }
    const effectiveRouting = { state: 'suppressed' };
    const disabled = { ...ruleOne, id: 'rule-disabled', state: 'disabled', matchedConditionIds: [], settingComparisons: undefined };
    assert.equal(accepts({ rules: rows(ruleOne, disabled) }), true);
    assert.equal(accepts({ rules: rows(ruleOne, { ...disabled, effectiveRouting }) }), false);
    assert.equal(accepts({ rules: rows(ruleOne, { ...inventoryOnly, effectiveRouting }) }), false);
  });

  test(`${format} reconciles retained routing outcomes with readiness and withholds unauthorized destination evidence`, () => {
    const effectiveRouting = { state: 'unverified', reason: 'cross-subscription-action-group' };
    const report = {
      ...fixture.report,
      ...mapReport,
      rules: rows({ ...ruleOne, effectiveRouting }, inventoryOnly),
      ruleInventory: [{ family: 'metric-rules', definitions: { enabled: 1, disabled: 0, stateUnknown: 0 } }],
      responseReadiness: { enabledRules: { totalCount: 1, configured: 0, verifiedGaps: 0, suppressed: 0, unverified: 1 } },
    };
    assert.equal(accepts(report), true);
    assert.equal(
      accepts({
        ...report,
        responseReadiness: { enabledRules: { totalCount: 1, configured: 1, verifiedGaps: 0, suppressed: 0, unverified: 0 } },
      }),
      false
    );
    const scoped = api.withholdMonitoringReportNodes(report, new Set(['ag-app-alerts']));
    assert.equal(scoped.responseReadiness, undefined);
    assert.deepEqual(scoped.rules.rows[0].effectiveRouting, { state: 'unverified', reason: 'outside-authorized-scope' });
    assert.equal(scoped.rules.rows[1], inventoryOnly);
    assert.deepEqual(report.rules.rows[0].effectiveRouting, effectiveRouting);
    assert.equal(isMonitoringReportResponse(publicProjection(scoped)), true);
  });

  test(`${format} validates rule quality evidence without accepting raw rule payloads`, () => {
    const sources = [
      ...mapSources.filter(({ source }) => source !== 'log-search-rules'),
      { source: 'log-search-rules', coverage: { state: 'complete', observedAtUtc: at, generationId: 'log-rules' } },
    ];
    const log = {
      ...inventoryOnly,
      state: 'enabled',
      detail: 'definition',
      evidence: [{ source: 'log-search-rules', evidenceId: inventoryOnly.id }],
      signal: { kind: 'log-search', tables: ['AzureDiagnostics'] },
    };
    const review = { kind: 'log-query-unaggregated-any-match', affectedCriteriaCount: 1, reason: 'Review whether to group matching events.' };
    const withQuality = (rule, qualityFindings) => {
      const candidate = { ...rule, qualityFindings };
      return accepts({ sources, rules: rule.id === ruleOne.id ? rows(candidate, inventoryOnly) : rows(ruleOne, candidate) });
    };
    assert.equal(withQuality(log, [review]), true);
    assert.equal(withQuality(log, [review, review]), false);
    assert.equal(withQuality(log, [{ ...review, affectedCriteriaCount: 0 }]), false);
    assert.equal(withQuality(log, [{ ...review, query: 'private query' }]), false);
    assert.equal(withQuality(ruleOne, [review]), false);
    assert.equal(withQuality(inventoryOnly, [review]), false);
    assert.equal(withQuality(ruleOne, [{ kind: 'static-threshold-review', conditionId: 'unmatched-condition', reason: 'Review.' }]), false);
    assert.equal(withQuality(ruleOne, [{ kind: 'duplicate-detection', relatedRuleIds: rows(ruleOne.id), reason: 'Review overlap.' }]), false);
  });

  test(`${format} keeps inventory-only rules unresolved and rule details display-safe`, () => {
    assert.equal(accepts({ rules: rows(ruleOne, { ...inventoryOnly, signal: { kind: 'log-search', tables: ['Heartbeat'] } }) }), false);
    assert.equal(accepts({ rules: rows(ruleOne, { ...inventoryOnly, matchedConditionIds: ['cpu'] }) }), false);
    assert.equal(accepts({ rules: rows({ ...ruleOne, signal: { kind: 'log-search', tables: ['Heartbeat'] } }, inventoryOnly) }), false);
    assert.equal(accepts({ rules: rows({ ...ruleOne, signal: { ...ruleOne.signal, query: 'Heartbeat | take 1' } }, inventoryOnly) }), false);
    assert.equal(
      accepts({ rules: rows({ ...ruleOne, settingComparisons: [{ ...ruleOne.settingComparisons[0], conditionId: 'other' }] }, inventoryOnly) }),
      false
    );
    const withRuleActivity = rows({ ...ruleOne, activity: { firedCount: 1, openCount: 1 } }, inventoryOnly);
    assert.equal(accepts({ rules: withRuleActivity }), true);
    const activityDetail = { firedCount: 1, openCount: 1, acknowledgedCount: 1, activeConditionCount: 1, resolvedCount: 0, knownSuppressedCount: 1 };
    assert.equal(accepts({ rules: rows({ ...ruleOne, activity: activityDetail }, inventoryOnly) }), true);
    assert.equal(accepts({ rules: rows({ ...ruleOne, activity: { ...activityDetail, newCount: 1 } }, inventoryOnly) }), false);
    assert.equal(accepts({ rules: rows({ ...ruleOne, activity: { ...activityDetail, resolvedCount: 1 } }, inventoryOnly) }), false);
    assert.equal(accepts({ rules: withRuleActivity, activity: { state: 'disabled' }, openAlerts: undefined }), false, 'history unobserved');
    assert.equal(accepts({ rules: rows({ ...ruleOne, activity: { firedCount: 0, openCount: 1 } }, inventoryOnly) }), false);
    assert.equal(accepts({ rules: rows({ ...ruleOne, evidence: [{ source: 'pricing', evidenceId: 'price-one' }] }, inventoryOnly) }), false);
    assert.equal(accepts({ rules: rows(ruleOne, { ...inventoryOnly, state: 'enabled' }) }), false);
    assert.equal(accepts({ rules: rows(ruleOne, { ...inventoryOnly, actionGroupIds: ['ag-app-alerts'] }) }), false);
    const deniedLogDefinition = { ...inventoryOnly, detail: 'definition', evidence: [{ source: 'log-search-rules', evidenceId: 'rule-heartbeat' }] };
    assert.equal(accepts({ rules: rows(ruleOne, deniedLogDefinition) }), false, 'an unread source cannot substantiate a definition');
    assert.equal(accepts({ rules: rows(inventoryOnly) }), false, 'a complete rule list resolves configured matches');
    assert.equal(accepts({ rules: rows({ ...ruleOne, state: 'disabled', matchedConditionIds: [], settingComparisons: undefined }) }), false);
    assert.equal(accepts({ rules: rows({ ...ruleOne, matchedConditionIds: [], settingComparisons: undefined }) }), false);
    assert.equal(accepts({ rules: { totalCount: 2, omittedCount: 1, rows: [inventoryOnly] }, topology: undefined }), true);
  });

  test(`${format} preserves bounded metric criteria and display-safe dimensions`, () => {
    const cosmos = {
      metricName: 'TotalRequests',
      metricNamespace: 'Microsoft.DocumentDB/databaseAccounts',
      aggregation: 'Count',
      operator: 'gt',
      threshold: { type: 'static', value: 0 },
      dimensions: rows({ name: 'StatusCode', operator: 'include', values: rows('429') }),
    };
    const withCriteria = criteria => accepts({ rules: rows({ ...ruleOne, signal: { ...ruleOne.signal, criteria } }, inventoryOnly) });
    assert.equal(withCriteria(rows(cosmos, ruleOne.signal.criteria.rows[0])), true);
    assert.equal(withCriteria({ totalCount: 2, omittedCount: 1, rows: [cosmos] }), true);
    assert.equal(
      withCriteria(
        rows({ ...cosmos, dimensions: rows({ name: 'TenantId', operator: 'exclude', values: { totalCount: 1, omittedCount: 1, rows: [] } }) })
      ),
      true
    );
    assert.equal(withCriteria(rows({ ...cosmos, dimensions: rows({ name: 'StatusCode', operator: 'include', values: rows() }) })), false);
    assert.equal(withCriteria(rows({ ...cosmos, rawCriteria: {} })), false);
  });

  test(`${format} accepts log triggers and rule behavior while rejecting query text and filter values`, () => {
    const criterion = {
      aggregation: 'average',
      measureColumn: '% Processor Time',
      operator: 'gt',
      threshold: 80,
      failingPeriods: { violations: 2, periods: 3 },
      dimensions: rows({ name: 'RoleName', operator: 'include', valueCount: 2 }),
    };
    const sources = [
      ...mapSources.filter(({ source }) => source !== 'log-search-rules'),
      { source: 'log-search-rules', coverage: { state: 'complete', observedAtUtc: at, generationId: 'log-rules' } },
    ];
    const rule = {
      ...inventoryOnly,
      detail: 'definition',
      state: 'enabled',
      evidence: [{ source: 'log-search-rules', evidenceId: 'rule-heartbeat' }],
      resolution: 'automatic',
      muteActionsDurationSeconds: 900,
      signal: { kind: 'log-search', tables: ['Perf'], criteria: rows(criterion) },
    };
    const acceptsCriterion = entry => accepts({ sources, rules: rows(ruleOne, { ...rule, signal: { ...rule.signal, criteria: rows(entry) } }) });
    assert.equal(acceptsCriterion(criterion), true);
    assert.equal(acceptsCriterion({ ...criterion, query: 'Perf | take 1' }), false);
    assert.equal(
      acceptsCriterion({ ...criterion, dimensions: rows({ name: 'RoleName', operator: 'include', valueCount: 1, values: ['x'] }) }),
      false
    );
    assert.equal(accepts({ sources, rules: rows(ruleOne, { ...rule, muteActionsDurationSeconds: 0 }) }), false);
    assert.equal(accepts({ sources, rules: rows(ruleOne, { ...inventoryOnly, resolution: 'automatic' }) }), false);
  });

  test(`${format} checks map edge direction, evidence and source coverage`, () => {
    assert.equal(accepts(edge({ evidence: 'inferred' }, 3)), false, 'rule links come from definitions');
    assert.equal(accepts(edge({ evidence: 'inferred' }, 0)), true, 'telemetry links can be inferred');
    assert.equal(accepts(edge({ from: 'app-checkout', to: 'node-rule-one' }, 3)), false);
    assert.equal(accepts(edge({ to: 'missing-node' }, 1)), false);
    assert.equal(accepts(edge({ source: 'action-groups' }, 4)), false, 'denied sources cannot supply edges');
    assert.equal(accepts(edge({ source: 'pricing' }, 4)), false, 'pricing cannot establish rule routing');
    assert.equal(accepts(edge({ evidence: 'observed' }, 2)), false, 'diagnostic settings prove configuration only');
    assert.equal(accepts(edge({ evidence: 'observed', source: 'telemetry', logCategoryCount: undefined, metrics: undefined }, 2)), true);
    assert.equal(accepts(edge({ logCategoryCount: 2 }, 3)), false);
    const dcrSources = [
      ...mapSources,
      { source: 'data-collection-associations', coverage: { state: 'complete', observedAtUtc: at, generationId: 'dcr-one' } },
    ];
    assert.equal(
      accepts({ ...edge({ source: 'data-collection-associations' }, 1), sources: dcrSources }),
      true,
      'data collection rules route to workspaces'
    );
    assert.equal(accepts(edge({ source: 'data-collection-associations' }, 1)), false, 'the source must be observed');
    const nodes = topology.nodes.rows.map(node => (node.kind === 'resource-group' ? { ...node, members: rows(node.members.rows[0]) } : node));
    assert.equal(accepts({ topology: { ...topology, nodes: rows(...nodes) } }), false);
    const unknownRule = topology.nodes.rows.map(node => (node.ruleId ? { ...node, ruleId: 'rule-missing' } : node));
    assert.equal(accepts({ topology: { ...topology, nodes: rows(...unknownRule) } }), false);
    const groupNodes = topology.nodes.rows.map(node =>
      node.kind === 'action-group' ? { ...node, routing: { state: 'configured', channels: ['email'] } } : node
    );
    const resolvedGroup = { ...topology, nodes: rows(...groupNodes) };
    assert.equal(accepts({ topology: resolvedGroup }), false, 'rule evidence alone cannot resolve destination channels');
    const observedGroupSources = mapSources.map(source =>
      source.source === 'action-groups' ? { ...source, coverage: { state: 'complete', observedAtUtc: at, generationId: 'groups-one' } } : source
    );
    assert.equal(accepts({ topology: resolvedGroup, sources: observedGroupSources }), true);
    const emptyGroup = groupNodes.map(node => (node.kind === 'action-group' ? { ...node, routing: { state: 'configured', channels: [] } } : node));
    assert.equal(accepts({ topology: { ...topology, nodes: rows(...emptyGroup) }, sources: observedGroupSources }), false);
  });

  test(`${format} keeps independent path evidence and accounts for retained group members`, () => {
    const observedLogFlow = { id: 'e6', kind: 'sends-logs', from: 'vm-group', to: 'law-shared', evidence: 'observed', source: 'telemetry' };
    const subscription = { id: 'scope-one', kind: 'subscription', label: 'Azure subscription' };
    const activityExport = {
      id: 'e7',
      kind: 'sends-logs',
      from: subscription.id,
      to: 'law-shared',
      evidence: 'configured',
      source: 'diagnostic-settings',
    };
    const expanded = { nodes: rows(...topology.nodes.rows, subscription), edges: rows(...topology.edges.rows, observedLogFlow, activityExport) };
    assert.equal(accepts({ topology: expanded }), true);
    assert.equal(accepts({ topology: { ...expanded, edges: rows(...expanded.edges.rows, { ...observedLogFlow, id: 'duplicate-e6' }) } }), false);
    const group = topology.nodes.rows.find(node => node.kind === 'resource-group');
    const sameMember = { ...group, id: 'duplicate-members' };
    assert.equal(accepts({ topology: { ...expanded, nodes: rows(...expanded.nodes.rows, sameMember) } }), false);
    const missingPath = topology.nodes.rows.map(node => (node.kind === 'resource' ? { ...node, pathState: undefined } : node));
    assert.equal(accepts({ topology: { ...topology, nodes: rows(...missingPath) } }), false);
  });

  test(`${format} flags machine agents only from observed data collection evidence`, () => {
    const dcrObserved = [
      ...mapSources,
      { source: 'data-collection-associations', coverage: { state: 'complete', observedAtUtc: at, generationId: 'dcr-one' } },
    ];
    const withAgent = (kind, monitoringAgent) => ({
      topology: { ...topology, nodes: rows(...topology.nodes.rows.map(node => (node.kind === kind ? { ...node, monitoringAgent } : node))) },
    });
    assert.equal(accepts({ ...withAgent('resource-group', 'log-analytics-agent'), sources: dcrObserved }), true, 'retired agent on a machine group');
    assert.equal(accepts({ ...withAgent('resource', 'both'), sources: dcrObserved }), true, 'migration in progress');
    assert.equal(accepts(withAgent('resource-group', 'log-analytics-agent')), false, 'agent needs an observed source');
    assert.equal(accepts({ ...withAgent('resource-group', 'unknown'), sources: dcrObserved }), false, 'absence means unread');
    assert.equal(accepts({ ...withAgent('workspace', 'none'), sources: dcrObserved }), false, 'only resource nodes carry agents');
  });

  test(`${format} explains assessed conditions and resolves every condition reference`, () => {
    const condition = {
      id: 'cosmos-throttling',
      title: 'Cosmos DB throttled requests',
      family: 'metric-rules',
      appliesTo: { kind: 'resource-types', resourceTypes: ['microsoft.documentdb/databaseaccounts'] },
      detects: 'Requests rejected with status 429 because provisioned throughput is exhausted.',
      importance: 'Throttling slows or fails application writes and reads before availability alerts fire.',
      defaultCriticality: 'critical',
      defaultSeverity: 'sev3',
      recommended: {
        kind: 'metric',
        criteria: rows({
          metricName: 'TotalRequests',
          aggregation: 'Count',
          operator: 'gt-or-lt',
          threshold: { type: 'dynamic', sensitivity: 'low' },
          failingPeriods: { violations: 4, periods: 4 },
          dimensions: rows({ name: 'StatusCode', operator: 'include', values: rows('429') }),
        }),
        windowSeconds: 300,
        frequencySeconds: 60,
      },
      reference: { catalog: 'amba', id: '2a1deb2d-1fc0-499b-a828-04aeece855fe' },
    };
    const conditions = rows(condition);
    assert.equal(accepts({ conditions }), true);
    assert.equal(isMonitoringReportResponse(publicProjection({ ...fixture.report, ...mapReport, conditions })), true);
    assert.equal(accepts({ conditions: rows({ ...condition, id: 'other-condition' }) }), false, 'findings must resolve');
    assert.equal(accepts({ conditions: { totalCount: 2, omittedCount: 1, rows: [{ ...condition, id: 'other-condition' }] } }), true);
    assert.equal(accepts({ conditions: rows({ ...condition, recommended: { kind: 'log-search', tables: ['Heartbeat'] } }) }), false);
    assert.equal(accepts({ conditions: rows({ ...condition, defaultSeverity: 'unknown' }) }), false);
    assert.equal(accepts({ conditions: rows({ ...condition, appliesTo: { kind: 'resource-types', resourceTypes: [] } }) }), false);
    assert.equal(accepts({ conditions: rows({ ...condition, appliesTo: { kind: 'subscription' }, recommended: undefined }) }), true);
    assert.equal(accepts({ conditions: rows({ ...condition, reference: { catalog: 'amba', id: 'x', url: 'https://example.com' } }) }), false);
    assert.equal(accepts({ conditions: rows(condition, condition) }), false);

    const serviceHealth = {
      id: 'service-health-incidents',
      title: 'Subscription Service Health incident alerts',
      family: 'activity-log-rules',
      appliesTo: { kind: 'subscription' },
      detects: 'Azure Service Health incidents affecting the subscription.',
      importance: 'Responders can correlate service degradation with an Azure incident.',
      defaultCriticality: 'critical',
      defaultSeverity: 'sev3',
      reference: { catalog: 'amba', id: 'f0dfdd7b-8e50-4a96-ba7f-9a58280f0df0' },
    };
    const activitySignal = { kind: 'activity-log', category: 'ServiceHealth' };
    const acceptsServiceHealth = recommended => accepts({ conditions: rows(condition, { ...serviceHealth, recommended }) });
    assert.equal(acceptsServiceHealth({ ...activitySignal, incidentType: 'Incident' }), true);
    assert.equal(acceptsServiceHealth(activitySignal), true, 'existing category-only signals still validate');
    assert.equal(acceptsServiceHealth({ ...activitySignal, incidentType: 42 }), false);
    assert.equal(acceptsServiceHealth({ ...activitySignal, incidentType: '' }), false);
    assert.equal(acceptsServiceHealth({ ...activitySignal, incidentType: 'Incident', rawCondition: {} }), false);
  });

  test(`${format} accepts external topology scope bindings only in stored evidence`, () => {
    const evidence = withReport(mapReport);
    const externalNode = { nodeId: 'ag-app-alerts', scope: { ...scope, providerScopeId: '22222222-2222-4222-8222-222222222222' } };
    const withScopes = (...externalTopologyScopes) => ({ ...evidence, externalTopologyScopes });
    assert.equal(isMonitoringReportEvidence(withScopes(externalNode), binding), true);
    assert.equal(isMonitoringReportEvidence(withScopes({ ...externalNode, nodeId: 'omitted-node' }), binding), false);
    assert.equal(isMonitoringReportEvidence(withScopes({ ...externalNode, scope }), binding), false);
    assert.equal(isMonitoringReportEvidence(withScopes(externalNode, externalNode), binding), false);
    assert.equal(isMonitoringReportResponse({ ...publicProjection(evidence.report), externalTopologyScopes: [externalNode] }), false);
  });

  test(`${format} validates workspace architecture, bounded review links and external privacy`, () => {
    const workspace = {
      workspace: { id: 'law-shared', kind: 'resource', label: 'Shared workspace' },
      region: 'australiaeast',
      sources: rows({ path: 'application-insights', region: 'southeastasia', environment: 'production', evidence: 'configured', count: 1 }),
      applicationInsights: rows({ id: 'appi-checkout', kind: 'resource', label: 'Checkout' }),
      ruleIds: rows(),
      reviews: [],
      sentinel: 'unverified',
      billedSpend: {
        basis: 'billed',
        provenance: 'billing-backed',
        window,
        currencyCode: 'AUD',
        amountMinor: 1500,
        minorUnitScale: 2,
        coverageDays: 29,
      },
    };
    const workspaceArchitecture = {
      coverage: {
        applicationInsights: 'complete',
        diagnosticSettings: 'partial',
        machineAssociations: 'not-collected',
        heartbeat: 'permission-denied',
      },
      unresolvedRouteCount: 1,
      workspaces: rows(workspace),
      actions: rows(),
    };
    const architectureWith = patch => ({ ...workspaceArchitecture, workspaces: rows({ ...workspace, ...patch }) });
    assert.equal(accepts({ workspaceArchitecture }), true);
    const localAction = { ...fixture.report.actions.rows[0], id: 'workspace-review', kind: 'verify', findingId: undefined };
    const withAction = architectureWith({ reviews: [{ kind: 'cross-region-routing', actionId: localAction.id }] });
    assert.equal(accepts({ workspaceArchitecture: { ...withAction, actions: rows(localAction) } }), true);
    assert.equal(accepts({ workspaceArchitecture: architectureWith({ reviews: [{ kind: 'cross-region-routing', actionId: 'missing' }] }) }), false);
    assert.equal(accepts({ workspaceArchitecture: architectureWith({ ruleIds: rows('rule-one') }) }), false);
    assert.equal(accepts({ workspaceArchitecture: architectureWith({ sentinel: 'confirmed' }) }), false);
    assert.equal(accepts({ workspaceArchitecture: architectureWith({ billedSpend: { ...workspace.billedSpend, provenance: 'estimated' } }) }), false);
    assert.equal(
      isMonitoringReportEvidence(
        {
          ...withReport({ ...mapReport, workspaceArchitecture }),
          externalTopologyScopes: [{ nodeId: 'law-shared', scope: { ...scope, providerScopeId: '22222222-2222-4222-8222-222222222222' } }],
        },
        binding
      ),
      false
    );
  });

  test(`${format} validates scan alert states and binds the list to the activity observation`, () => {
    assert.equal(accepts({ activity: { state: 'disabled' } }), false, 'open alerts need an observed scan');
    assert.equal(accepts({ openAlerts: { ...openAlerts, generationId: 'unrelated-alert-history' } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, observedAtUtc: '2026-12-02T00:00:00.000Z' } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: { totalCount: 2, omittedCount: 1, rows: [openAlert] } } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, condition: undefined }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, response: 'closed' }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, response: 'unknown' }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, condition: 'unknown', response: 'closed' }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, ruleId: 'missing-rule' }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, lastChangedAtUtc: '2026-01-01T00:00:00.000Z' }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, lastChangedAtUtc: '2026-12-02T00:00:00.000Z' }) } }), false);
    assert.equal(accepts({ openAlerts: { ...openAlerts, alerts: rows({ ...openAlert, context: { payload: 1 } }) } }), false);
  });

  test(`${format} distinguishes live evidence, scan fallback, and unavailable open alerts`, () => {
    const live = { schemaVersion: 1, companyId, scope, window, origin: 'live', openAlerts };
    assert.equal(isMonitoringLiveOpenAlertsResponse(live), true);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, fallbackReason: 'permission-denied' }), false);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, openAlerts: { ...openAlerts, alerts: rows() } }), true);
    const partial = { ...openAlerts, state: 'partial', reason: 'truncated', alerts: rows() };
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, openAlerts: partial }), true);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, openAlerts: { ...partial, reason: undefined } }), false);

    const firingClosed = { ...openAlert, condition: 'fired', response: 'closed', statefulness: 'unknown', ruleId: undefined };
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, openAlerts: { ...openAlerts, alerts: rows(firingClosed) } }), true);
    const olderScanTime = '2026-11-30T00:00:00.000Z';
    const olderScan = { ...openAlerts, observedAtUtc: olderScanTime, observedWindow: { ...window, throughExclusive: olderScanTime } };
    const stale = { ...olderScan, state: 'stale', reason: 'previous-observation' };
    const scan = { ...live, origin: 'scan', fallbackReason: 'permission-denied', openAlerts: stale };
    assert.equal(isMonitoringLiveOpenAlertsResponse(scan), true);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...scan, openAlerts: partial }), true);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...scan, openAlerts: olderScan }), false);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...scan, fallbackReason: undefined }), false);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, openAlerts: stale }), false);
    const unavailable = { ...live, origin: 'unavailable', fallbackReason: 'unavailable', openAlerts: { state: 'not-collected' } };
    assert.equal(isMonitoringLiveOpenAlertsResponse(unavailable), true);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...unavailable, origin: 'scan' }), false);
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...unavailable, openAlerts: { state: 'not-collected', alerts: rows() } }), false);
    const narrower = { fromInclusive: '2026-11-10T00:00:00.000Z', throughExclusive: at };
    assert.equal(isMonitoringLiveOpenAlertsResponse({ ...live, window: narrower }), false, 'direct live rows must start within the requested window');
    assert.equal(
      isMonitoringLiveOpenAlertsResponse({ ...live, openAlerts: { ...openAlerts, observedWindow: narrower, alerts: rows() } }),
      false,
      'a complete result must cover the requested window'
    );
  });
}

describe('monitoring logging waves', () => {
  const waveRows = (items) => ({ totalCount: items.length, omittedCount: 0, rows: items });
  const check = (id, state, group) => ({ id, group, state, title: `Check ${id}`, explanation: 'Explanation.', evidence: [], affectedNodeIds: [] });
  const GATES = ['target-plan', 'alert-rules', 'security-detections', 'provider-insights', 'workbooks', 'query-usage', 'retention'];
  const DATA_GATES = ['alert-rules', 'security-detections', 'provider-insights', 'workbooks', 'query-usage'];
  const pending = (id, kind, state, gates) => ({
    id,
    workspaceId: 'workspace-1',
    title: `Saving ${id}`,
    ...(kind ? { kind } : {}),
    state,
    gates: gates.map((gate) => ({ kind: gate, state: state === 'blocked' && gate === 'security-detections' ? 'blocked' : 'unverified' })),
  });
  const estimated = (id, maximumMinor) => ({
    id,
    workspaceId: 'workspace-1',
    title: `Saving ${id}`,
    kind: 'duplicate-collection',
    gates: [...DATA_GATES, 'retention'].map((gate) => ({ kind: gate, state: 'passed' })),
    state: 'estimated',
    impact: 'medium',
    materiality: {
      currencyCode: 'AUD',
      minorUnitScale: 2,
      medium: { monthlyAmountMinor: 1000, sharePercent: 5 },
      high: { monthlyAmountMinor: 5000, sharePercent: 10 },
    },
    observationWindow: { fromInclusive: '2026-11-01T00:00:00.000Z', throughExclusive: '2026-12-01T00:00:00.000Z' },
    inputs: {
      billableGB: 10,
      rates: [{ provenance: 'retail', region: 'australiaeast', currencyCode: 'AUD', unitRate: '4.30', asOfUtc: '2026-12-01T00:00:00.000Z' }],
    },
    monthlyAmount: { minimumMinor: maximumMinor, maximumMinor, currencyCode: 'AUD', minorUnitScale: 2 },
  });
  // Shaped like a real scan: mostly reviews, one informational naming check, gated table plans.
  const architecture = (overrides = {}) => ({
    coverage: { applicationInsights: 'complete', diagnosticSettings: 'complete', machineAssociations: 'complete', heartbeat: 'complete' },
    unresolvedRouteCount: 0,
    workspaces: waveRows([]),
    actions: waveRows([]),
    designChecks: waveRows([
      check('topology.workspace-count', 'review', 'topology'),
      check('topology.auto-created-workspaces', 'pass', 'topology'),
      check('data-location.geography', 'review', 'data-location'),
      check('collection.policy-enforcement', 'review', 'collection'),
      check('collection.duplicate-collection', 'unknown', 'collection'),
      check('access.local-authentication', 'review', 'access'),
      check('retention.retention-fit', 'fail', 'retention'),
      check('alerting.action-group-sprawl', 'review', 'alerting'),
      check('naming.convention', 'review', 'naming'),
      check('custom.future-check', 'fail', 'operations'),
    ]),
    savings: waveRows([
      pending('saving-table-plan', 'table-plan', 'needs-review', GATES),
      pending('saving-blocked', 'table-plan', 'blocked', GATES),
      pending('saving-commitment', 'commitment-tier', 'needs-review', []),
      pending('saving-scope', 'collection-scope', 'needs-review', DATA_GATES),
      pending('saving-unkinded', undefined, 'needs-review', GATES),
    ]),
    ...overrides,
  });
  const stale = [{ kind: 'move-telemetry', title: 'Old', findingIds: ['gone'], risk: 'low', verifyOnNewerScan: false }];

  test('places failing and review checks by catalogue wave and live savings by kind, in wave order', () => {
    for (const contracts of [esm, cjs]) {
      const waves = contracts.deriveMonitoringLoggingWaves(architecture());
      assert.deepEqual(
        waves.map((wave) => [wave.kind, wave.findingIds]),
        [
          ['contain-risk', ['retention.retention-fit', 'access.local-authentication', 'saving-table-plan', 'saving-commitment']],
          ['collect-consistently', ['collection.policy-enforcement', 'saving-scope']],
          ['move-telemetry', ['topology.workspace-count', 'data-location.geography']],
          ['consolidate-routing', ['alerting.action-group-sprawl']],
        ]
      );
    }
  });

  test('fixes each wave title, risk and rollback, verifies on the next scan and invents no effort or cost', () => {
    const waves = esm.deriveMonitoringLoggingWaves(architecture());
    assert.deepEqual(
      waves.map((wave) => [wave.title, wave.risk]),
      [
        ['Contain cost, data-loss and access risk', 'medium'],
        ['Make collection consistent through policy', 'low'],
        ['Move telemetry to its target destination', 'high'],
        ['Consolidate alert routing', 'medium'],
      ]
    );
    for (const wave of waves) {
      assert.equal(wave.verifyOnNewerScan, true);
      assert.ok(wave.rollback);
      assert.equal('effortHours' in wave || 'costScenarios' in wave, false);
      assert.doesNotMatch(`${wave.title} ${wave.rollback}`, /spotto/i);
    }
  });

  test('orders estimated savings by value before savings still under review, and caps a wave at 25 findings', () => {
    const [wave] = esm.deriveMonitoringLoggingWaves(
      architecture({
        designChecks: waveRows([]),
        savings: waveRows([
          pending('review-first', 'duplicate-collection', 'needs-review', [...DATA_GATES, 'retention']),
          estimated('small', 900),
          estimated('large', 12000),
        ]),
      })
    );
    assert.deepEqual(wave.findingIds, ['large', 'small', 'review-first']);
    const many = Array.from({ length: 30 }, (_, index) => pending(`saving-${index}`, 'retention', 'needs-review', [...DATA_GATES, 'retention']));
    const [capped] = esm.deriveMonitoringLoggingWaves(architecture({ designChecks: waveRows([]), savings: waveRows(many) }));
    assert.equal(capped.findingIds.length, 25);
    assert.equal(capped.findingIds[0], 'saving-0');
  });

  test('publishes no retirement review, because no evidence carries its date', () => {
    const retiring = { ...check('topology.workspace-count', 'pass', 'topology'), fix: { kind: 'retire-reminder', description: 'Retire it.' } };
    assert.deepEqual(esm.deriveMonitoringLoggingWaves(architecture({ designChecks: waveRows([retiring]), savings: waveRows([]) })), []);
  });

  test('replaces stored waves with valid derived ones, removes stale ones and leaves plain reports untouched', () => {
    const result = esm.withMonitoringLoggingWaves({ workspaceArchitecture: architecture({ waves: stale }) });
    assert.deepEqual(
      result.workspaceArchitecture.waves.map((wave) => wave.kind),
      ['contain-risk', 'collect-consistently', 'move-telemetry', 'consolidate-routing']
    );
    assert.equal(esm.hasValidMonitoringLoggingDesignSections(result.workspaceArchitecture), true);
    const quiet = esm.withMonitoringLoggingWaves({
      workspaceArchitecture: architecture({ designChecks: waveRows([]), savings: waveRows([]), waves: stale }),
    });
    assert.equal('waves' in quiet.workspaceArchitecture, false);
    const plain = { workspaceArchitecture: { ...architecture(), designChecks: undefined, savings: undefined } };
    assert.equal(esm.withMonitoringLoggingWaves(plain), plain);
    const none = { workspaceArchitecture: undefined };
    assert.equal(esm.withMonitoringLoggingWaves(none), none);
  });

  test('leaves waves out rather than failing the report when they would not validate, and tells the caller', () => {
    const dropped = [];
    const invalid = architecture({
      designChecks: waveRows([check('retention.retention-fit', 'fail', 'retention')]),
      savings: waveRows([pending('bad id!', 'retention', 'needs-review', [...DATA_GATES, 'retention'])]),
    });
    const result = cjs.withMonitoringLoggingWaves({ workspaceArchitecture: invalid }, (count) => dropped.push(count));
    assert.equal('waves' in result.workspaceArchitecture, false);
    assert.deepEqual(result.workspaceArchitecture.designChecks, invalid.designChecks);
    assert.deepEqual(dropped, [1]);
  });
});

describe('external monitoring', () => {
  const externalSource = {
    source: 'external-monitoring',
    coverage: { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'external-one' },
  };
  const sources = [...fixture.report.sources, externalSource];
  const signals = state => esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({ signal, state }));
  const native = {
    target: { kind: 'resource', id: 'vm-native', label: 'Native VM' },
    resourceType: 'microsoft.compute/virtualmachines',
    environment: { value: 'production', source: 'approved-tag' },
    state: 'confirmed-route',
    signals: signals('configured'),
    creditPath: { kind: 'native' },
  };
  const agent = {
    target: { kind: 'resource', id: 'vm-agent', label: 'Datadog VM' },
    resourceType: 'microsoft.compute/virtualmachines',
    environment: { value: 'production', source: 'approved-tag' },
    state: 'unknown',
    coverageReason: 'external-monitoring-unverified',
    signals: signals('unknown'),
    external: [{ service: 'datadog', kinds: ['agent-extension'], path: 'configured' }],
    primaryCause: { kind: 'external-service', service: 'datadog' },
  };
  const ruleId = 'rule-health';
  const scoped = {
    target: { kind: 'resource', id: 'sql-scoped', label: 'Database' },
    resourceType: 'microsoft.sql/servers',
    environment: { value: 'production', source: 'approved-tag' },
    state: 'unknown',
    coverageReason: 'alert-scope-unverified',
    signals: signals('unknown'),
    primaryCause: { kind: 'rule', ruleId },
    // Secondary rules that could also reach the resource; the primary rule is not repeated.
    uncertaintyRuleIds: ['rule-secondary'],
    platformHealthRuleIds: ['rule-platform'],
    externalExclusions: ['datadog'],
  };
  const counts = { confirmedRoute: 1, unconfirmedRoute: 0, noAlert: 0, unknown: 2, excluded: 0 };
  const external = {
    services: [
      {
        service: 'datadog',
        role: 'monitoring',
        confidence: 'resource',
        evidence: [
          { kind: 'agent-extension', resourceCount: 1, failedCount: 1 },
          { kind: 'monitoring-tag', resourceCount: 0, failedCount: 0 },
        ],
        unconfirmedCount: 1,
        creditedCount: 0,
      },
      {
        service: 'grafana',
        role: 'monitoring',
        confidence: 'possible',
        evidence: [{ kind: 'alert-relay', resourceCount: 0, failedCount: 0 }],
        unconfirmedCount: 0,
        creditedCount: 0,
      },
    ],
    exclusionCount: 1,
    sources: [
      { kind: 'agent-extension', coverage: externalSource.coverage },
      { kind: 'partner-integration', coverage: { state: 'permission-denied' } },
      { kind: 'integration-identity', coverage: { ...externalSource.coverage, state: 'partial', reason: 'truncated' } },
    ],
    credit: { nativeCount: 1, externalCount: 0 },
  };
  const unknownCauses = {
    causes: [
      { cause: { kind: 'external-service', service: 'datadog' }, resourceCount: 1 },
      { cause: { kind: 'rule', ruleId }, resourceCount: 1 },
    ],
    omittedResourceCount: 0,
  };
  const coverage = {
    version: 'azure-resource-coverage-v1',
    counts,
    byEnvironment: [{ environment: 'production', counts }],
    resources: rows(native, agent, scoped),
    signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({ signal, configured: 1, missing: 0, unknown: 2, notApplicable: 0 })),
    unknownCauses,
    external,
  };
  const valid = (resourceCoverage, extra = {}) => cjs.isMonitoringReportEvidence(withReport({ sources, resourceCoverage, ...extra }));
  const withRows = (...items) => ({ ...coverage, resources: rows(...items) });

  test('publishes detected services, causes and credit beside the native coverage', () => {
    assert.equal(valid(coverage), true);
    assert.equal(esm.isMonitoringReportEvidence(withReport({ sources, resourceCoverage: coverage })), true);
    assert.equal(esm.isMonitoringReportResponse(publicProjection({ ...fixture.report, sources, resourceCoverage: coverage })), true);
  });

  test('requires the declared external-monitoring source', () => {
    assert.equal(cjs.isMonitoringReportEvidence(withReport({ resourceCoverage: coverage })), false);
    assert.equal(cjs.isMonitoringReportEvidence(withReport({ sources, resourceCoverage: { ...coverage, external: undefined } })), false);
  });

  test('keeps causes and totals reconciled with the full inventory', () => {
    assert.equal(valid({ ...coverage, unknownCauses: { ...unknownCauses, omittedResourceCount: 1 } }), false);
    // With every row visible and room in the list, an omitted cause is never allowed.
    assert.equal(valid({ ...coverage, unknownCauses: { causes: unknownCauses.causes.slice(1), omittedResourceCount: 1 } }), false);
    // With rows omitted, unlisted causes are accounted for in the omitted count.
    const capped = { ...coverage, resources: { totalCount: 3, omittedCount: 1, rows: [native, scoped] } };
    assert.equal(valid({ ...capped, unknownCauses: { causes: unknownCauses.causes.slice(1), omittedResourceCount: 1 } }), true);
    assert.equal(valid({ ...capped, unknownCauses: { causes: unknownCauses.causes.slice(1), omittedResourceCount: 0 } }), false);
    // Visible rows must agree with the listed causes.
    const twoAgents = withRows(native, agent, { ...agent, target: { ...agent.target, id: 'vm-agent-2' } });
    assert.equal(valid(twoAgents), false);
    // Two unlisted services cannot both claim the one omitted resource.
    const newRelic = { ...external.services[0], service: 'new-relic', evidence: [{ kind: 'agent-extension', resourceCount: 1, failedCount: 0 }] };
    const sharedBudget = {
      ...capped,
      resources: { totalCount: 3, omittedCount: 2, rows: [native] },
      unknownCauses: { causes: [unknownCauses.causes[1]], omittedResourceCount: 1 },
      external: { ...external, services: [{ ...external.services[0], evidence: [{ kind: 'agent-extension', resourceCount: 1, failedCount: 0 }] }, newRelic] },
    };
    assert.equal(valid(sharedBudget), false);
    // A listed external cause needs the external summary even when its rows are omitted.
    assert.equal(valid({ ...capped, external: undefined, resources: { totalCount: 3, omittedCount: 2, rows: [native] } }), false);
    // Credit and exclusions must account for the visible rows.
    assert.equal(valid({ ...coverage, external: { ...external, exclusionCount: 0 } }), false);
    // With every row visible, an unlisted service still matches its visible causes.
    const fullList = Array.from({ length: 50 }, (_, index) => ({ cause: { kind: 'rule', ruleId: `rule-${index}` }, resourceCount: 1 }));
    const ruleRows = fullList.map(({ cause }, index) => ({ ...scoped, externalExclusions: undefined, target: { ...scoped.target, id: `sql-${index}` }, primaryCause: cause, uncertaintyRuleIds: undefined }));
    const fullCounts = { ...counts, unknown: 51 };
    const full = {
      ...coverage,
      counts: fullCounts,
      byEnvironment: [{ environment: 'production', counts: fullCounts }],
      signals: coverage.signals.map(signal => ({ ...signal, unknown: 51 })),
      resources: rows(native, agent, ...ruleRows),
      unknownCauses: { causes: fullList, omittedResourceCount: 1 },
      external: { ...external, exclusionCount: 0 },
    };
    assert.equal(valid(full), true);
    const silent = { ...full.external, services: [{ ...external.services[0], unconfirmedCount: 0 }, external.services[1]] };
    assert.equal(valid({ ...full, external: silent }), false);
    assert.equal(valid({ ...coverage, unknownCauses: undefined }), false);
    const duplicate = { causes: [unknownCauses.causes[0], unknownCauses.causes[0]], omittedResourceCount: 0 };
    assert.equal(valid({ ...coverage, unknownCauses: duplicate }), false);
    assert.equal(valid({ ...coverage, external: { ...external, credit: { nativeCount: 0, externalCount: 0 } } }), false);
    const datadog = { ...external.services[0], unconfirmedCount: 2 };
    assert.equal(valid({ ...coverage, external: { ...external, services: [datadog, external.services[1]] } }), false);
  });

  test('ties the external reason, the primary cause and the evidence together', () => {
    assert.equal(valid(withRows(native, { ...agent, coverageReason: 'alert-scope-unverified' }, scoped)), false);
    assert.equal(valid(withRows(native, { ...agent, coverageReason: undefined }, scoped)), false);
    assert.equal(valid(withRows(native, { ...agent, external: undefined }, scoped)), false);
    assert.equal(valid(withRows(native, { ...agent, primaryCause: undefined }, scoped)), false);
    assert.equal(valid(withRows(native, agent, { ...scoped, primaryCause: { kind: 'rule', ruleId: 'rule-secondary' } })), false);
    // A rule that could still reach the resource outranks an external service.
    assert.equal(valid(withRows(native, { ...agent, uncertaintyRuleIds: [ruleId] }, scoped)), false);
    // A resource can be reached by more secondary rules than the evidence-reference cap.
    const reached = Array.from({ length: 13 }, (_, index) => `rule-reach-${index}`);
    assert.equal(valid(withRows(native, agent, { ...scoped, uncertaintyRuleIds: reached })), true);
    // Malformed lists are rejected rather than throwing.
    assert.equal(valid(withRows(native, agent, { ...scoped, uncertaintyRuleIds: null })), false);
    assert.equal(valid(withRows({ ...native, uncertaintyRuleIds: [ruleId] }, agent, scoped)), false);
    assert.equal(valid(withRows({ ...native, primaryCause: { kind: 'configuration' } }, agent, scoped)), false);
  });

  test('classifies evidence paths and keeps presence-only evidence off rows', () => {
    const tagOnly = { service: 'datadog', kinds: ['monitoring-tag'], path: 'declared' };
    const tagSummary = {
      ...external.services[0],
      evidence: [
        { kind: 'agent-extension', resourceCount: 0, failedCount: 1 },
        { kind: 'monitoring-tag', resourceCount: 1, failedCount: 0 },
      ],
    };
    // Scoped carries a Datadog exclusion, so tag evidence for Datadog lives on the agent row only.
    const tagged = { ...withRows(native, { ...agent, external: [tagOnly] }, scoped), external: { ...external, services: [tagSummary, external.services[1]] } };
    assert.equal(valid(tagged), true);
    // A summary must report at least the visible resources for each evidence kind.
    assert.equal(valid(withRows(native, { ...agent, external: [tagOnly] }, scoped)), false);
    // Partner lists show data flow, so their evidence is observed.
    const partner = { service: 'datadog', kinds: ['partner-integration'], path: 'observed' };
    const partnerSummary = { ...external.services[0], evidence: [{ kind: 'partner-integration', resourceCount: 1, failedCount: 0 }] };
    const partnered = { ...withRows(native, { ...agent, external: [partner] }, scoped), external: { ...external, services: [partnerSummary, external.services[1]] } };
    assert.equal(valid(partnered), true);
    assert.equal(valid({ ...partnered, resources: rows(native, { ...agent, external: [{ ...partner, path: 'configured' }] }, scoped) }), false);
    // A denied partner list can still show the integration exists, as possible presence.
    const denied = { ...external.services[0], service: 'dynatrace', confidence: 'possible', evidence: [{ kind: 'partner-integration', resourceCount: 0, failedCount: 0 }], unconfirmedCount: 0 };
    assert.equal(valid({ ...coverage, external: { ...external, services: [...external.services, denied] } }), true);
    assert.equal(valid(withRows(native, { ...agent, external: [{ ...tagOnly, path: 'configured' }] }, scoped)), false);
    assert.equal(valid(withRows(native, { ...agent, external: [{ ...agent.external[0], path: 'observed' }] }, scoped)), false);
    assert.equal(valid(withRows(native, { ...agent, external: [{ ...agent.external[0], kinds: ['alert-relay'] }] }, scoped)), false);
    const grafana = { service: 'grafana', kinds: ['agent-extension'], path: 'configured' };
    assert.equal(valid(withRows(native, { ...agent, external: [...agent.external, grafana] }, scoped)), false);
    const possibleWithCount = { ...external.services[1], unconfirmedCount: 1 };
    assert.equal(valid({ ...coverage, external: { ...external, services: [external.services[0], possibleWithCount] } }), false);
  });

  test('a full per-row service list may omit services', () => {
    const services = ['dynatrace', 'new-relic', 'splunk', 'elastic'];
    const saturated = { ...agent, external: services.map(service => ({ service, kinds: ['agent-extension'], path: 'configured' })), primaryCause: { kind: 'external-service', service: 'dynatrace' } };
    const other = { ...native, target: { ...native.target, id: 'vm-datadog' }, external: [{ service: 'datadog', kinds: ['agent-extension'], path: 'configured' }] };
    const summary = service => ({
      service,
      role: 'monitoring',
      confidence: 'resource',
      // Datadog also runs on the full row, which has no room to list it.
      evidence: [{ kind: 'agent-extension', resourceCount: service === 'datadog' ? 2 : 1, failedCount: 0 }],
      unconfirmedCount: service === 'dynatrace' ? 1 : 0,
      creditedCount: 0,
    });
    const satCounts = { ...counts, confirmedRoute: 2 };
    const sat = {
      ...coverage,
      counts: satCounts,
      byEnvironment: [{ environment: 'production', counts: satCounts }],
      signals: coverage.signals.map(signal => ({ ...signal, configured: 2 })),
      resources: rows(native, saturated, scoped, other),
      unknownCauses: { causes: [{ cause: { kind: 'external-service', service: 'dynatrace' }, resourceCount: 1 }, unknownCauses.causes[1]], omittedResourceCount: 0 },
      external: { ...external, services: [...services, 'datadog'].map(summary), credit: { nativeCount: 2, externalCount: 0 } },
    };
    assert.equal(valid(sat), true);
    // Only one full row lacks Datadog, so it can account for one more resource, not two.
    const tooMany = sat.external.services.map(row => (row.service === 'datadog' ? { ...row, evidence: [{ ...row.evidence[0], resourceCount: 3 }] } : row));
    assert.equal(valid({ ...sat, external: { ...sat.external, services: tooMany } }), false);
    // Without a full row, the totals match the rows exactly.
    const unsaturated = { ...sat, resources: rows(native, { ...saturated, external: saturated.external.slice(0, 3) }, scoped, other) };
    assert.equal(valid({ ...unsaturated, external: { ...sat.external, services: [...services.slice(0, 3), 'datadog'].map(summary) } }), false);
  });

  test('accepts empty optional lists and every owner exclusion', () => {
    assert.equal(valid(withRows({ ...native, external: [], externalExclusions: [], platformHealthRuleIds: [], uncertaintyRuleIds: [] }, agent, scoped)), true);
    assert.equal(valid(withRows({ ...native, uncertaintyRuleIds: ['rule-x'] }, agent, scoped)), false);
    const everything = ['datadog', 'dynatrace', 'new-relic', 'elastic', 'splunk'];
    const noAlert = { confirmedRoute: 0, unconfirmedRoute: 0, noAlert: 1, unknown: 0, excluded: 0 };
    const excluded = {
      ...coverage,
      counts: noAlert,
      byEnvironment: [{ environment: 'production', counts: noAlert }],
      signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({ signal, configured: 0, missing: 1, unknown: 0, notApplicable: 0 })),
      resources: rows({ ...native, state: 'no-alert', creditPath: undefined, signals: signals('missing'), externalExclusions: everything }),
      unknownCauses: undefined,
      external: { services: [], exclusionCount: 1, sources: external.sources, credit: { nativeCount: 0, externalCount: 0 } },
    };
    assert.equal(valid(excluded), true);
  });

  test('bounds evidence by the rows that could hold it, visible or omitted', () => {
    const capped = { ...coverage, resources: { totalCount: 4, omittedCount: 1, rows: [native, agent, scoped] } };
    const cappedCounts = { ...counts, noAlert: 1 };
    const base = {
      ...capped,
      counts: cappedCounts,
      byEnvironment: [{ environment: 'production', counts: cappedCounts }],
      signals: coverage.signals.map(signal => ({ ...signal, missing: 1 })),
    };
    const withAgents = count => ({
      ...base,
      external: { ...external, services: [{ ...external.services[0], evidence: [{ kind: 'agent-extension', resourceCount: count, failedCount: 0 }] }, external.services[1]] },
    });
    assert.equal(valid(withAgents(2)), true);
    assert.equal(valid(withAgents(3)), false);
    // Unconfirmed resources each carry the service's evidence.
    const inflated = withAgents(1);
    const datadog = { ...inflated.external.services[0], unconfirmedCount: 2 };
    assert.equal(
      valid({
        ...inflated,
        unknownCauses: { causes: [{ ...unknownCauses.causes[0], resourceCount: 2 }, unknownCauses.causes[1]], omittedResourceCount: 0 },
        counts: { ...cappedCounts, unknown: 3, noAlert: 0 },
        byEnvironment: [{ environment: 'production', counts: { ...cappedCounts, unknown: 3, noAlert: 0 } }],
        signals: coverage.signals.map(signal => ({ ...signal, unknown: 3 })),
        external: { ...inflated.external, services: [datadog, external.services[1]] },
      }),
      false
    );
  });

  test('a not-monitored tag needs no detected service', () => {
    const tagOnlyExclusion = { ...native, state: 'no-alert', creditPath: undefined, signals: signals('missing'), externalExclusions: ['datadog'] };
    const noAlert = { confirmedRoute: 0, unconfirmedRoute: 0, noAlert: 1, unknown: 0, excluded: 0 };
    const report = {
      ...coverage,
      counts: noAlert,
      byEnvironment: [{ environment: 'production', counts: noAlert }],
      signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({ signal, configured: 0, missing: 1, unknown: 0, notApplicable: 0 })),
      resources: rows(tagOnlyExclusion),
      unknownCauses: undefined,
      external: { services: [], exclusionCount: 1, sources: external.sources, credit: { nativeCount: 0, externalCount: 0 } },
    };
    assert.equal(valid(report), true);
  });

  test('tier uncertainty is an eligibility cause', () => {
    const tierRow = kind => ({ ...scoped, coverageReason: 'monitoring-tier-unverified', primaryCause: { kind }, uncertaintyRuleIds: undefined });
    const tierReport = kind => ({
      ...withRows(native, agent, tierRow(kind)),
      unknownCauses: { causes: [unknownCauses.causes[0], { cause: { kind }, resourceCount: 1 }], omittedResourceCount: 0 },
    });
    assert.equal(valid(tierReport('eligibility')), true);
    assert.equal(valid(tierReport('configuration')), false);
  });

  test('rejects malformed cause lists and phantom unknowns without throwing', () => {
    assert.equal(valid({ ...coverage, unknownCauses: { omittedResourceCount: 0 } }), false);
    assert.equal(valid({ ...coverage, unknownCauses: { causes: [null], omittedResourceCount: 0 } }), false);
    // Two reported unknowns cannot hide in one omitted row when only one visible row is unknown.
    const oneUnknown = { ...coverage, resources: { totalCount: 3, omittedCount: 1, rows: [native, agent] } };
    const phantom = { ...counts, unknown: 3 };
    assert.equal(
      valid({
        ...oneUnknown,
        counts: phantom,
        byEnvironment: [{ environment: 'production', counts: phantom }],
        signals: coverage.signals.map(signal => ({ ...signal, unknown: 3 })),
        unknownCauses: { causes: unknownCauses.causes, omittedResourceCount: 1 },
      }),
      false
    );
  });

  test('a not-monitored tag removes only that service tag evidence', () => {
    const excludedTag = { ...agent, externalExclusions: ['datadog'], external: [{ service: 'datadog', kinds: ['monitoring-tag'], path: 'declared' }] };
    assert.equal(valid(withRows(native, excludedTag, scoped)), false);
    const twoExclusions = withRows(native, { ...agent, externalExclusions: ['datadog'] }, scoped);
    assert.equal(valid({ ...twoExclusions, external: { ...external, exclusionCount: 2 } }), true);
    assert.equal(valid(twoExclusions), false);
  });

  test('an answered service earns external credit with provenance', () => {
    const confirmed = { ...agent, state: 'confirmed-route', coverageReason: undefined, primaryCause: undefined, signals: signals('configured') };
    const answered = {
      ...coverage,
      counts: { ...counts, confirmedRoute: 2, unknown: 1 },
      byEnvironment: [{ environment: 'production', counts: { ...counts, confirmedRoute: 2, unknown: 1 } }],
      signals: coverage.signals.map(signal => ({ ...signal, configured: 2, unknown: 1 })),
      resources: rows(native, { ...confirmed, creditPath: { kind: 'external', service: 'datadog' } }, scoped),
      unknownCauses: { causes: [unknownCauses.causes[1]], omittedResourceCount: 0 },
      external: {
        ...external,
        services: [{ ...external.services[0], unconfirmedCount: 0, creditedCount: 1 }, external.services[1]],
        credit: { nativeCount: 1, externalCount: 1 },
      },
    };
    assert.equal(valid(answered), true);
    assert.equal(valid({ ...answered, resources: rows(native, { ...confirmed, creditPath: { kind: 'external', service: 'dynatrace' } }, scoped) }), false);
    assert.equal(valid({ ...answered, resources: rows(native, { ...agent, creditPath: { kind: 'external', service: 'datadog' } }, scoped) }), false);
    // Totals that contradict the visible credit paths are rejected.
    const nativeOnly = { ...answered.external, services: [{ ...answered.external.services[0], creditedCount: 0 }, external.services[1]], credit: { nativeCount: 2, externalCount: 0 } };
    assert.equal(valid({ ...answered, external: nativeOnly }), false);
  });

  test('external services are scope-local map nodes reached only from external evidence', () => {
    const node = { id: 'svc-datadog', kind: 'external-service', label: 'Datadog', service: 'datadog' };
    const resource = { id: 'vm-agent', kind: 'resource', label: 'Datadog VM', pathState: 'unknown' };
    const edge = { id: 'edge-datadog', kind: 'sends-telemetry', from: 'vm-agent', to: 'svc-datadog', evidence: 'configured', source: 'external-monitoring' };
    const topology = (nodes, edges) => ({ nodes: rows(...nodes), edges: rows(...edges) });
    const withMap = (map, extra = {}) => cjs.isMonitoringReportEvidence({ ...withReport({ sources, resourceCoverage: coverage, topology: map }), ...extra });
    assert.equal(withMap(topology([resource, node], [edge])), true);
    assert.equal(withMap(topology([resource, node], [{ ...edge, evidence: 'inferred' }])), true);
    assert.equal(cjs.isMonitoringReportEvidence(withReport({ topology: topology([resource, node], [edge]) })), false);
    // An external edge needs the published summary.
    assert.equal(cjs.isMonitoringReportEvidence(withReport({ sources, topology: topology([resource, node], [edge]) })), false);
    assert.equal(withMap(topology([resource, node], [{ ...edge, source: 'telemetry' }])), false);
    assert.equal(withMap(topology([resource, node, { ...node, id: 'svc-datadog-2' }], [edge])), false);
    assert.equal(withMap(topology([resource, { ...node, service: 'unknown-vendor' }], [edge])), false);
    // With coverage published, edges agree with the rows and the service summaries.
    assert.equal(valid(coverage, { topology: topology([resource, node], [edge]) }), true);
    assert.equal(valid(coverage, { topology: topology([resource, node], [{ ...edge, evidence: 'observed' }]) }), false);
    const grafana = { ...node, id: 'svc-grafana', label: 'Grafana', service: 'grafana' };
    assert.equal(valid(coverage, { topology: topology([resource, grafana], [{ ...edge, to: 'svc-grafana' }]) }), false);
    const group = {
      id: 'vm-group',
      kind: 'resource-group',
      label: 'Virtual machines',
      resourceType: 'microsoft.compute/virtualmachines',
      pathState: 'unknown',
      members: rows({ kind: 'resource', id: 'vm-agent', label: 'Datadog VM' }, { kind: 'resource', id: 'vm-native', label: 'Native VM' }),
    };
    assert.equal(valid(coverage, { topology: topology([group, node], [{ ...edge, from: 'vm-group' }]) }), false);
    const tagged = {
      ...withRows(native, { ...agent, external: [{ service: 'datadog', kinds: ['monitoring-tag'], path: 'declared' }] }, scoped),
      external: {
        ...external,
        services: [
          {
            ...external.services[0],
            evidence: [
              { kind: 'agent-extension', resourceCount: 0, failedCount: 1 },
              { kind: 'monitoring-tag', resourceCount: 1, failedCount: 0 },
            ],
          },
          external.services[1],
        ],
      },
    };
    assert.equal(valid(tagged, { topology: topology([resource, node], [{ ...edge, evidence: 'inferred' }]) }), true);
    assert.equal(valid(tagged, { topology: topology([resource, node], [edge]) }), false);
    // Observed flow on a row that is not visible still needs a partner list in the summary.
    const hiddenSource = { ...resource, id: 'vm-hidden', label: 'Hidden VM' };
    const capped = { ...coverage, resources: { totalCount: 4, omittedCount: 1, rows: [native, agent, scoped] } };
    const cappedCounts = { ...counts, noAlert: 1 };
    const cappedCoverage = {
      ...capped,
      counts: cappedCounts,
      byEnvironment: [{ environment: 'production', counts: cappedCounts }],
      signals: coverage.signals.map(signal => ({ ...signal, missing: 1 })),
    };
    assert.equal(valid(cappedCoverage), true);
    // The hidden VM's edge is a second Datadog resource, so the summary must count it.
    assert.equal(valid(cappedCoverage, { topology: topology([hiddenSource, node], [{ ...edge, from: 'vm-hidden' }]) }), false);
    const twoAgents = { ...external.services[0], evidence: [{ kind: 'agent-extension', resourceCount: 2, failedCount: 1 }, external.services[0].evidence[1]] };
    cappedCoverage.external = { ...external, services: [twoAgents, external.services[1]] };
    const observedHidden = topology([hiddenSource, node], [{ ...edge, from: 'vm-hidden', evidence: 'observed' }]);
    assert.equal(valid(cappedCoverage, { topology: topology([hiddenSource, node], [{ ...edge, from: 'vm-hidden' }]) }), true);
    assert.equal(valid(cappedCoverage, { topology: observedHidden }), false);
    // One partner-observed resource cannot support an observed edge from a second resource.
    const partner = { service: 'datadog', kinds: ['partner-integration'], path: 'observed' };
    const fullRow = {
      ...native,
      target: { ...native.target, id: 'vm-full' },
      external: ['dynatrace', 'new-relic', 'splunk', 'elastic'].map(service => ({ service, kinds: ['agent-extension'], path: 'configured' })),
    };
    const fullSummaries = ['dynatrace', 'new-relic', 'splunk', 'elastic'].map(service => ({
      service,
      role: 'monitoring',
      confidence: 'resource',
      evidence: [{ kind: 'agent-extension', resourceCount: 1, failedCount: 0 }],
      unconfirmedCount: 0,
      creditedCount: 0,
    }));
    const partnerCounts = { ...counts, confirmedRoute: 2 };
    const partnered = {
      ...coverage,
      counts: partnerCounts,
      byEnvironment: [{ environment: 'production', counts: partnerCounts }],
      signals: coverage.signals.map(signal => ({ ...signal, configured: 2 })),
      resources: rows(native, { ...agent, external: [partner] }, scoped, fullRow),
      external: {
        ...external,
        services: [{ ...external.services[0], evidence: [{ kind: 'partner-integration', resourceCount: 1, failedCount: 0 }] }, external.services[1], ...fullSummaries],
        credit: { nativeCount: 2, externalCount: 0 },
      },
    };
    const fullNode = { ...resource, id: 'vm-full', label: 'Full VM' };
    assert.equal(valid(partnered), true);
    assert.equal(valid(partnered, { topology: topology([fullNode, node], [{ ...edge, from: 'vm-full', evidence: 'observed' }]) }), false);
    // Omitted group members are distinct resources that the summary must support.
    const pair = { ...group, members: { totalCount: 2, omittedCount: 1, rows: [{ kind: 'resource', id: 'vm-agent', label: 'Datadog VM' }] } };
    const partnerOnly = { ...partnered, resources: rows(native, { ...agent, external: [partner] }, scoped) };
    partnerOnly.external = { ...partnered.external, services: partnered.external.services.slice(0, 2) };
    partnerOnly.counts = counts;
    partnerOnly.byEnvironment = coverage.byEnvironment;
    partnerOnly.signals = coverage.signals;
    partnerOnly.external.credit = external.credit;
    assert.equal(valid(partnerOnly, { topology: topology([{ ...resource }, node], [{ ...edge, evidence: 'observed' }]) }), true);
    assert.equal(valid(partnerOnly, { topology: topology([pair, node], [{ ...edge, from: 'vm-group', evidence: 'observed' }]) }), false);
    // An omitted member may be a visible row, so it is not counted twice.
    const twoPartners = {
      ...partnerOnly,
      counts: partnered.counts,
      byEnvironment: partnered.byEnvironment,
      signals: partnered.signals,
      resources: rows(native, { ...agent, external: [partner] }, scoped, { ...native, target: { ...native.target, id: 'vm-partner-2' }, external: [partner] }),
      external: {
        ...partnerOnly.external,
        services: [{ ...partnerOnly.external.services[0], evidence: [{ kind: 'partner-integration', resourceCount: 2, failedCount: 0 }] }, external.services[1]],
        credit: { nativeCount: 2, externalCount: 0 },
      },
    };
    assert.equal(valid(twoPartners), true);
    assert.equal(valid(twoPartners, { topology: topology([pair, node], [{ ...edge, from: 'vm-group', evidence: 'observed' }]) }), true);
    // Two edges from the same group count its omitted member once.
    const both = [
      { ...edge, from: 'vm-group', evidence: 'observed' },
      { ...edge, id: 'edge-datadog-2', from: 'vm-group', evidence: 'configured' },
    ];
    assert.equal(valid(twoPartners, { topology: topology([pair, node], both) }), true);
    // A huge omitted member count is rejected without allocating.
    const huge = { ...pair, members: { totalCount: 4294967297, omittedCount: 4294967296, rows: pair.members.rows } };
    assert.equal(valid(partnerOnly, { topology: topology([huge, node], [{ ...edge, from: 'vm-group', evidence: 'observed' }]) }), false);
    // Inferred edges also need evidence for each resource they leave.
    assert.equal(valid(tagged, { topology: topology([hiddenSource, node], [{ ...edge, from: 'vm-hidden', evidence: 'inferred' }]) }), false);
    // A tag-only summary supports inferred edges, never configured ones.
    assert.equal(valid(tagged, { topology: topology([hiddenSource, node], [{ ...edge, from: 'vm-hidden' }]) }), false);
    const otherScope = { providerName: 'azure', providerScopeId: '22222222-2222-4222-8222-222222222222' };
    assert.equal(withMap(topology([resource, node], [edge]), { externalTopologyScopes: [{ nodeId: 'svc-datadog', scope: otherScope }] }), false);
  });
});

describe('external monitoring policy', () => {
  const input = {
    service: 'datadog',
    scope: { kind: 'subscription', subscriptionId: '11111111-1111-4111-8111-111111111111' },
    answer: 'pages-on-call',
    reviewByUtc: '2027-06-01T00:00:00.000Z',
  };
  const stored = { ...input, confirmedByUserId: 'user-one', confirmedAtUtc: '2026-12-19T00:00:00.000Z' };
  const mapping = { source: 'azure', key: 'Datadog', service: 'datadog', values: { monitored: 'monitored', 'not-monitored': 'not-monitored' } };

  test('separates the write shape from the stored audit fields', () => {
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [input], tagMappings: [mapping] } }), true);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [stored] } }), false);
    assert.equal(cjs.isMonitoringPolicyConfiguration({ externalMonitoring: { confirmations: [stored], tagMappings: [mapping] } }), true);
    assert.equal(cjs.isMonitoringPolicyConfiguration({ externalMonitoring: { confirmations: [input] } }), false);
    const response = { companyId: 'comp-one', revision: 'etag-1', configuration: { externalMonitoring: { confirmations: [stored] } } };
    assert.equal(esm.isMonitoringPolicyResponse(response), true);
  });

  test('accepts every answer and scope, normalised', () => {
    for (const answer of esm.MONITORING_EXTERNAL_ALERTING_ANSWERS)
      assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [{ ...input, answer }] } }), true);
    const scopes = [
      { kind: 'company' },
      { kind: 'resource-type', resourceType: 'microsoft.compute/virtualmachines' },
      { kind: 'tag', source: 'azure', key: 'Team', value: 'payments' },
    ];
    for (const scope of scopes) assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [{ ...input, scope }] } }), true);
    const invalid = [
      { kind: 'subscription', subscriptionId: '11111111-1111-4111-8111-11111111111A' },
      { kind: 'resource-type', resourceType: 'Microsoft.Compute/virtualMachines' },
      { kind: 'tag', source: 'azure', key: 'Team', value: 'Payments' },
      { kind: 'company', extra: true },
      { kind: 'workload' },
    ];
    for (const scope of invalid) assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [{ ...input, scope }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [{ ...input, answer: 'maybe' }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [{ ...input, service: 'nagios' }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [{ ...input, reviewByUtc: 'next week' }] } }), false);
  });

  test('rejects duplicate selectors and mappings, and bounds the lists', () => {
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [input, { ...input, answer: 'notifies' }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [input, { ...input, service: 'dynatrace' }] } }), true);
    const tagScope = key => ({ ...input, scope: { kind: 'tag', source: 'azure', key, value: 'payments' } });
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [tagScope('Team'), tagScope('team')] } }), false);
    // Keys and values containing the separator never collide.
    const colon = (key, value) => ({ ...input, scope: { kind: 'tag', source: 'azure', key, value } });
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: [colon('team:payments', 'prod'), colon('team', 'payments:prod')] } }), true);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { tagMappings: [mapping, { ...mapping, key: 'DATADOG' }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { tagMappings: [{ ...mapping, values: { Monitored: 'monitored' } }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { tagMappings: [{ ...mapping, values: { on: 'yes' } }] } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { tagMappings: [{ ...mapping, values: {} }] } }), false);
    const oversized = Object.fromEntries(Array.from({ length: 100_000 }, (_, index) => [`v${index}`, 'not-monitored']));
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { tagMappings: [{ ...mapping, values: oversized }] } }), false);
    const many = Array.from({ length: 201 }, (_, index) => ({
      ...input,
      scope: { kind: 'resource-type', resourceType: `microsoft.example/type${index}` },
    }));
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: many } }), false);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { confirmations: many.slice(0, 200) } }), true);
    assert.equal(esm.isMonitoringPolicyConfigurationInput({ externalMonitoring: { other: [] } }), false);
  });
});

describe('monitoring coverage input', () => {
  const subscriptionId = fixture.scope.providerScopeId;
  const prefix = `/subscriptions/${subscriptionId}/resourcegroups/app`;
  const vm = `${prefix}/providers/microsoft.compute/virtualmachines/vm-one`;
  const rule = `${prefix}/providers/microsoft.insights/metricalerts/cpu`;
  const coverage = {
    target: { kind: 'resource', id: 'a'.repeat(64), label: 'vm-one' },
    resourceType: 'microsoft.compute/virtualmachines',
    environment: { value: 'production', source: 'approved-tag' },
    state: 'unconfirmed-route',
    signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({ signal, state: 'configured' })),
  };
  const versionOne = {
    schemaVersion: 1,
    artifactGeneration,
    scope,
    companyId,
    rows: [{ resourceId: vm, coverage, ruleIds: [rule] }],
    tagResources: [{ id: vm, type: 'microsoft.compute/virtualmachines', tags: { datadog: 'monitored' } }, { id: rule, tags: {} }],
  };
  const versionTwo = {
    ...versionOne,
    schemaVersion: 2,
    rows: [{ resourceId: vm, coverage: { ...coverage, external: [{ service: 'datadog', kinds: ['monitoring-tag'], path: 'declared' }] }, ruleIds: [rule] }],
    external: {
      sources: [{ kind: 'monitoring-tag', coverage: { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'tags-one' } }],
      presence: [{ service: 'grafana', kinds: ['alert-relay'] }],
    },
  };
  const binding = { companyId, providerScopeId: subscriptionId, artifactGeneration };

  test('reads both versions and checks the generation binding', () => {
    assert.equal(esm.isMonitoringCoverageInput(versionOne, binding), true);
    assert.equal(cjs.isMonitoringCoverageInput(versionTwo, binding), true);
    assert.equal(esm.isMonitoringCoverageInput(versionOne, { ...binding, companyId: 'comp-other' }), false);
    assert.equal(esm.isMonitoringCoverageInput(versionOne, { ...binding, artifactGeneration: { ...artifactGeneration, runId: 'other-run' } }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, schemaVersion: 3 }), false);
  });

  test('keeps version 1 free of version 2 evidence and version 2 complete', () => {
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, external: versionTwo.external }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, rows: versionTwo.rows }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, external: undefined }), false);
    const presenceOnRow = [{ resourceId: vm, coverage: { ...coverage, external: [{ service: 'grafana', kinds: ['alert-relay'], path: 'configured' }] }, ruleIds: [] }];
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, rows: presenceOnRow }), false);
    // A resource-level kind can show presence when its resources could not be read.
    const resourcePresence = { ...versionTwo.external, presence: [{ service: 'dynatrace', kinds: ['partner-integration'] }] };
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, external: resourcePresence }), true);
    const unknownKind = { ...versionTwo.external, presence: [{ service: 'dynatrace', kinds: ['dashboard'] }] };
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, external: unknownKind }), false);
  });

  test('stores only native, policy-neutral rows', () => {
    const credited = { ...versionTwo.rows[0].coverage, creditPath: { kind: 'external', service: 'datadog' } };
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, rows: [{ resourceId: vm, coverage: credited, ruleIds: [rule] }] }), false);
    const withRow = (input, rowCoverage) => esm.isMonitoringCoverageInput({ ...input, rows: [{ resourceId: vm, coverage: rowCoverage, ruleIds: [rule] }] });
    assert.equal(withRow(versionOne, { ...coverage, monitoringTier: '24x7' }), false);
    assert.equal(withRow(versionOne, { ...coverage, state: 'excluded', signals: [], exclusionReason: 'monitor-disable' }), false);
    assert.equal(withRow(versionOne, { ...coverage, state: 'excluded', signals: [], exclusionReason: 'resource-type' }), true);
    assert.equal(withRow(versionOne, { ...coverage, state: 'unknown', coverageReason: 'monitoring-tier-unverified' }), false);
    assert.equal(withRow(versionOne, { ...coverage, creditPath: { kind: 'native' } }), false);
    assert.equal(withRow(versionTwo, { ...coverage, creditPath: { kind: 'native' } }), true);
  });

  test('binds rows, rules and tags to the subscription', () => {
    const foreign = vm.replace(subscriptionId, '22222222-2222-4222-8222-222222222222');
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, rows: [{ ...versionOne.rows[0], resourceId: foreign }] }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, rows: [{ ...versionOne.rows[0], resourceId: vm.toUpperCase() }] }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, rows: [{ ...versionOne.rows[0], ruleIds: [vm] }] }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, tagResources: versionOne.tagResources.slice(0, 1) }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, rows: [versionOne.rows[0], versionOne.rows[0]] }), false);
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, tagResources: [...versionOne.tagResources, { id: `${prefix}/../x` }] }), false);
    const spotto = { ...versionOne.tagResources[0], spottoTags: { Team: { v: 'payments', a: 0 } } };
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, tagResources: [spotto, versionOne.tagResources[1]] }), true);
    const extraKey = { ...spotto, spottoTags: { Team: { v: 'payments', a: 0, extra: true } } };
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, tagResources: [extraKey, versionOne.tagResources[1]] }), false);
    // eslint-disable-next-line no-sparse-arrays
    assert.equal(esm.isMonitoringCoverageInput({ ...versionOne, rows: [versionOne.rows[0], , ] }), false);
  });

  test('rejects oversized private lists before reading them', () => {
    const sources = Array.from({ length: 100_000 }, () => ({ kind: 'monitoring-tag', coverage: { state: 'unavailable' } }));
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, external: { ...versionTwo.external, sources } }), false);
    const kinds = Array.from({ length: 100_000 }, () => ({}));
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, external: { sources: [], presence: [{ service: 'datadog', kinds }] } }), false);
  });

  test('keeps every detected service on a private row', () => {
    const five = ['datadog', 'dynatrace', 'new-relic', 'elastic', 'splunk'].map(service => ({ service, kinds: ['agent-extension'], path: 'configured' }));
    assert.equal(esm.isMonitoringCoverageInput({ ...versionTwo, rows: [{ resourceId: vm, coverage: { ...coverage, external: five }, ruleIds: [rule] }] }), true);
  });

  test('keeps the first version limits and adds Prometheus rule groups in version 2', () => {
    const ruleIds = Array.from({ length: 1001 }, (_, index) => `${prefix}/providers/microsoft.insights/metricalerts/rule-${index}`);
    const many = {
      ...versionOne,
      rows: [{ ...versionOne.rows[0], ruleIds }],
      tagResources: [versionOne.tagResources[0], ...ruleIds.map(id => ({ id, tags: {} }))],
    };
    assert.equal(esm.isMonitoringCoverageInput(many), true);
    const prom = `${prefix}/providers/microsoft.alertsmanagement/prometheusrulegroups/aks-alerts`;
    const withProm = input => ({ ...input, rows: [{ ...input.rows[0], ruleIds: [prom] }], tagResources: [input.tagResources[0], { id: prom, tags: {} }] });
    assert.equal(esm.isMonitoringCoverageInput(withProm(versionTwo)), true);
    assert.equal(esm.isMonitoringCoverageInput(withProm(versionOne)), false);
  });
});

describe('managed Prometheus rule groups and coverage evaluation', () => {
  const at = window.throughExclusive;
  const promSource = { source: 'prometheus-rule-groups', coverage: { state: 'complete', observedAtUtc: at, generationId: 'prom-one' } };
  const cluster = { kind: 'resource', id: 'aks-one', label: 'aks-one' };
  const group = {
    id: 'prom-group-one',
    name: 'KubernetesRecommendedAlerts',
    family: 'prometheus-rule-groups',
    state: 'enabled',
    detail: 'definition',
    signal: { kind: 'prometheus', alertRuleCount: 12, recordingRuleCount: 0, clusterScoped: true, intervalSeconds: 60 },
    scope: { kind: 'resources', targets: [cluster], omittedTargetCount: 0 },
    actionGroupIds: [],
    matchedConditionIds: [],
    evidence: [{ source: 'prometheus-rule-groups', evidenceId: 'prom-group-one-definition' }],
  };
  // The example findings reference rules outside this list, so the list reports them as omitted.
  const partialRules = (...items) => ({ totalCount: items.length + 1, omittedCount: 1, rows: items });
  const withRules = (...items) =>
    cjs.isMonitoringReportEvidence(withReport({ sources: [...fixture.report.sources, promSource], rules: partialRules(...items) }));

  test('collects rule groups as a rule family without their expressions', () => {
    assert.equal(withRules(group), true);
    assert.equal(cjs.isMonitoringReportEvidence(withReport({ rules: partialRules(group) })), false);
    assert.equal(withRules({ ...group, signal: { ...group.signal, expression: 'up == 0' } }), false);
    assert.equal(withRules({ ...group, signal: { kind: 'smart-detector', detector: 'failure-anomalies' } }), false);
    assert.equal(withRules({ ...group, family: 'metric-rules' }), false);
    assert.equal(withRules({ ...group, signal: { ...group.signal, alertRuleCount: -1 } }), false);
    assert.equal(withRules({ ...group, signal: { ...group.signal, clusterScoped: 'yes' } }), false);
  });

  test('rule groups query only an Azure Monitor workspace', () => {
    const ruleNode = { id: 'node-prom', kind: 'alert-rule', label: 'Kubernetes alerts', ruleId: 'prom-group-one' };
    const workspace = { id: 'workspace-prom', kind: 'workspace', label: 'Azure Monitor workspace', resourceType: 'microsoft.monitor/accounts' };
    const component = { id: 'component-one', kind: 'telemetry-component', label: 'Checkout insights' };
    const query = { id: 'edge-query', kind: 'queries', from: 'node-prom', to: 'workspace-prom', evidence: 'configured', source: 'prometheus-rule-groups' };
    const mapped = (nodes, edge) =>
      cjs.isMonitoringReportEvidence(
        withReport({
          sources: [...fixture.report.sources, promSource],
          rules: partialRules(group),
          topology: { nodes: rows(...nodes), edges: rows(edge) },
        })
      );
    assert.equal(mapped([ruleNode, workspace], query), true);
    assert.equal(mapped([ruleNode, component], { ...query, to: 'component-one' }), false);
    // Without a resource type the workspace could be Log Analytics.
    assert.equal(mapped([ruleNode, { ...workspace, resourceType: undefined }], query), false);
    assert.equal(mapped([ruleNode, { ...workspace, resourceType: 'microsoft.operationalinsights/workspaces' }], query), false);
    // A query edge matches its rule's family.
    assert.equal(mapped([ruleNode, workspace], { ...query, source: 'log-search-rules' }), false);
    // An unidentified rule node can make a Prometheus query while the rule list may hold a rule group.
    const anonymous = { id: 'node-anon', kind: 'alert-rule', label: 'Unidentified rule' };
    const anonQuery = { ...query, from: 'node-anon' };
    const withRuleList = list =>
      cjs.isMonitoringReportEvidence(
        withReport({ sources: [...fixture.report.sources, promSource], rules: list, topology: { nodes: rows(anonymous, workspace), edges: rows(anonQuery) } })
      );
    assert.equal(withRuleList(partialRules(group)), true);
    // Existing log query edges keep their meaning, whatever the linked rule's family.
    const metricRule = { id: 'node-metric', kind: 'alert-rule', label: 'Checkout response time', ruleId: 'prom-metric' };
    const metric = { ...group, id: 'prom-metric', family: 'metric-rules', signal: undefined, evidence: [{ source: 'metric-rules', evidenceId: 'prom-metric-definition' }] };
    const logWorkspace = { id: 'workspace-logs', kind: 'workspace', label: 'Logs' };
    const logQuery = { ...query, from: 'node-metric', to: 'workspace-logs', source: 'log-search-rules' };
    // The example does not collect log search rules, so this case marks them collected.
    const logSources = fixture.report.sources.map(source =>
      source.source === 'log-search-rules' ? { source: source.source, coverage: { state: 'complete', observedAtUtc: window.throughExclusive, generationId: 'logs-one' } } : source
    );
    assert.equal(
      cjs.isMonitoringReportEvidence(
        withReport({ sources: [...logSources, promSource], rules: partialRules(group, metric), topology: { nodes: rows(metricRule, logWorkspace), edges: rows(logQuery) } })
      ),
      true
    );
  });

  test('records which policy produced the coverage', () => {
    const counts = { confirmedRoute: 0, unconfirmedRoute: 0, noAlert: 0, unknown: 0, excluded: 0 };
    const base = {
      version: 'azure-resource-coverage-v1',
      counts,
      byEnvironment: [],
      resources: rows(),
      signals: esm.MONITORING_REPORT_GOLDEN_SIGNALS.map(signal => ({ signal, configured: 0, missing: 0, unknown: 0, notApplicable: 0 })),
    };
    const evaluated = (evaluation, extra = {}) =>
      esm.isMonitoringReportResponse(publicProjection({ ...fixture.report, resourceCoverage: { ...base, ...extra, evaluation } }));
    assert.equal(evaluated({ basis: 'scan', evaluatedAtUtc: at }), true);
    // Only a reader records the evaluation, so stored evidence never carries it.
    assert.equal(esm.isMonitoringReportEvidence(withReport({ resourceCoverage: { ...base, evaluation: { basis: 'scan', evaluatedAtUtc: at } } })), false);
    // It cannot predate the generation it evaluates.
    assert.equal(evaluated({ basis: 'current-policy', evaluatedAtUtc: '2000-01-01T00:00:00.000Z' }, { policyRevision: 'etag-1' }), false);
    assert.equal(evaluated({ basis: 'current-policy', evaluatedAtUtc: at }, { policyRevision: 'etag-1' }), true);
    assert.equal(evaluated({ basis: 'current-policy', evaluatedAtUtc: at }), false);
    assert.equal(evaluated({ basis: 'live', evaluatedAtUtc: at }), false);
    assert.equal(evaluated({ basis: 'scan', evaluatedAtUtc: 'today' }), false);
  });
});
