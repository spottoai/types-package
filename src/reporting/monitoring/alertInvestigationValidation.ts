import { AWS_ACCOUNT_ID_PATTERN } from '../../aws/validationHelpers';
import { isBoundedRows } from '../../common/validationHelpers';
import { hasExactlyKeys, isBoundedPlainText, isIsoUtcTimestamp, isPlainRecord, isReportEntityId, isReportGuid } from '../shared/reportingIds';
import {
  ALERT_INVESTIGATION_CAPABILITIES,
  ALERT_INVESTIGATION_TIMELINE_SOURCES,
  ALERT_INVESTIGATION_TRIGGER_KINDS,
  ALERT_INVESTIGATION_VERDICTS,
  ALERT_TIMELINE_FAILURE_REASONS,
  ALERT_TIMELINE_MAX_LOOKBACK_MINUTES,
  ALERT_TIMELINE_REQUEST_TTL_MINUTES,
  type AlertInvestigationAccess,
  type AlertInvestigationBoundClaim,
  type AlertInvestigationBoundEvidence,
  type AlertInvestigationCapability,
  type AlertInvestigationClaim,
  type AlertInvestigationEvidenceReference,
  type AlertInvestigationExecution,
  type AlertInvestigationFeedbackInput,
  type AlertInvestigationJobRequested,
  type AlertInvestigationResult,
  type AlertInvestigationRun,
  type AlertInvestigationStartRequest,
  type AlertInvestigationStoredResult,
  type AlertTimeline,
  type AlertTimelineChangeAttribution,
  type AlertTimelineDeploymentRun,
  type AlertTimelineEntry,
  type AlertTimelineEngineRequest,
  type AlertTimelineFailure,
  type AlertTimelineJobRequested,
  type AlertTimelineRequestRecord,
  type AlertTimelineStoragePaths,
  type AlertTimelineRequest,
} from './alertInvestigation';
import type { MonitoringReportWindow } from './contracts';
import { isMonitoringReportAlertInstance } from './validation';

const id = (value: unknown): value is string => isReportEntityId(value) && !value.includes('..');
const text = (value: unknown): value is string => isBoundedPlainText(value, 200);
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const oneOf = <T>(value: unknown, choices: readonly T[]): boolean => choices.includes(value as T);
const optional = (value: unknown, validate: (value: unknown) => boolean): boolean => value === undefined || validate(value);

function shape(value: unknown, required: readonly string[], additional: readonly string[] = []): value is Record<string, unknown> {
  return isPlainRecord(value) && Object.getPrototypeOf(value) === Object.prototype && hasExactlyKeys(value, required, additional);
}

function list<T>(value: unknown, limit: number, check: (value: unknown) => value is T): value is T[] {
  return Array.isArray(value) && value.length <= limit && value.every(check);
}

function ids(value: unknown, limit: number, minimum = 0): value is string[] {
  return list(value, limit, id) && value.length >= minimum && new Set(value).size === value.length;
}

const window = (value: unknown): value is MonitoringReportWindow =>
  shape(value, ['fromInclusive', 'throughExclusive']) &&
  isIsoUtcTimestamp(value.fromInclusive) &&
  isIsoUtcTimestamp(value.throughExclusive) &&
  value.fromInclusive < value.throughExclusive;

function isAlertScope(value: unknown): boolean {
  return (
    shape(value, ['providerName', 'providerScopeId']) &&
    (value.providerName === 'azure'
      ? isReportGuid(value.providerScopeId)
      : value.providerName === 'aws' && typeof value.providerScopeId === 'string' && AWS_ACCOUNT_ID_PATTERN.test(value.providerScopeId))
  );
}

export function isAlertInvestigationStartRequest(value: unknown): value is AlertInvestigationStartRequest {
  return shape(value, ['scope', 'alertInstanceId']) && isAlertScope(value.scope) && id(value.alertInstanceId);
}

export function isAlertTimelineRequest(value: unknown): value is AlertTimelineRequest {
  return (
    shape(value, ['scope', 'alertInstanceId'], ['lookbackMinutes']) &&
    isAlertInvestigationStartRequest({ scope: value.scope, alertInstanceId: value.alertInstanceId }) &&
    optional(value.lookbackMinutes, minutes => count(minutes) && minutes <= ALERT_TIMELINE_MAX_LOOKBACK_MINUTES)
  );
}

const DEPLOYMENT_INTEGRATIONS = ['github-actions', 'azure-pipelines'] as const;

/** An Azure alert lives under its subscription; the identifier must name the scope the API authorized. */
function isProviderAlertId(value: unknown, scope: Record<string, unknown>): boolean {
  if (!isBoundedPlainText(value, 1024)) return false;
  if (scope.providerName !== 'azure') return true;
  return value.toLowerCase().startsWith(`/subscriptions/${String(scope.providerScopeId).toLowerCase()}/`);
}

export function isAlertTimelineEngineRequest(value: unknown): value is AlertTimelineEngineRequest {
  return (
    shape(value, ['companyId', 'scope', 'providerAlertId', 'window', 'visibility']) &&
    id(value.companyId) &&
    isAlertScope(value.scope) &&
    isProviderAlertId(value.providerAlertId, value.scope as Record<string, unknown>) &&
    window(value.window) &&
    shape(value.visibility, ['changeDetail', 'deploymentIntegrations']) &&
    typeof value.visibility.changeDetail === 'boolean' &&
    list(value.visibility.deploymentIntegrations, DEPLOYMENT_INTEGRATIONS.length, (integration): integration is string =>
      oneOf(integration, DEPLOYMENT_INTEGRATIONS)
    ) &&
    new Set(value.visibility.deploymentIntegrations).size === value.visibility.deploymentIntegrations.length
  );
}

const STAGES = ['timeline', 'specialists', 'synthesis', 'critique'] as const;
const resultReference = (value: unknown): boolean => shape(value, ['runId', 'revision']) && id(value.runId) && text(value.revision);

export function isAlertInvestigationRun(value: unknown): value is AlertInvestigationRun {
  if (!isPlainRecord(value)) return false;
  const base = ['runId', 'admittedAtUtc', 'trigger', 'state'];
  const optionalKeys = ['alertInstanceId', 'scope', 'viewerCanCancel'];
  const stateKeys: Record<string, string[]> = {
    queued: [],
    running: ['stage'],
    completed: ['completedAtUtc', 'result'],
    failed: ['completedAtUtc', 'reasonCode'],
    cancelled: ['completedAtUtc', 'reasonCode'],
  };
  const extra = typeof value.state === 'string' ? stateKeys[value.state] : undefined;
  if (!extra || !shape(value, [...base, ...extra], optionalKeys)) return false;
  const alertBound =
    value.alertInstanceId === undefined && value.scope === undefined
      ? true
      : isAlertInvestigationStartRequest({ scope: value.scope, alertInstanceId: value.alertInstanceId });
  return (
    id(value.runId) &&
    isIsoUtcTimestamp(value.admittedAtUtc) &&
    oneOf(value.trigger, ALERT_INVESTIGATION_TRIGGER_KINDS) &&
    alertBound &&
    (value.state !== 'running' || oneOf(value.stage, STAGES)) &&
    (value.completedAtUtc === undefined || (isIsoUtcTimestamp(value.completedAtUtc) && value.completedAtUtc >= value.admittedAtUtc)) &&
    (value.state !== 'completed' || resultReference(value.result)) &&
    (value.reasonCode === undefined || id(value.reasonCode)) &&
    (value.viewerCanCancel === undefined || typeof value.viewerCanCancel === 'boolean')
  );
}

export function isAlertInvestigationFeedbackInput(value: unknown): value is AlertInvestigationFeedbackInput {
  return (
    shape(value, ['result', 'decision'], ['actualCause']) &&
    resultReference(value.result) &&
    oneOf(value.decision, ['confirmed', 'corrected']) &&
    // A confirmation agrees with the result; only a correction names another cause.
    (value.actualCause === undefined || (value.decision === 'corrected' && isBoundedPlainText(value.actualCause, 1200)))
  );
}

export function isAlertInvestigationJobRequested(value: unknown): value is AlertInvestigationJobRequested {
  return shape(value, ['companyId', 'runId']) && id(value.companyId) && id(value.runId);
}

const isAccess = (value: unknown): value is AlertInvestigationAccess =>
  (shape(value, ['kind']) && value.kind === 'alert-scope') ||
  (shape(value, ['kind', 'requirementIds']) && value.kind === 'restricted' && ids(value.requirementIds, 24, 1));

function isAccessRequired(value: unknown, additionalKeys: readonly string[] = []): boolean {
  return shape(value, ['accessRequired', 'requirementIds', ...additionalKeys]) && value.accessRequired === true && ids(value.requirementIds, 24, 1);
}

function isEvidenceScope(value: unknown): boolean {
  return (
    (shape(value, ['kind']) && value.kind === 'company') ||
    (shape(value, ['kind', 'scope'], ['resourceId']) &&
      value.kind === 'provider-scope' &&
      isAlertScope(value.scope) &&
      optional(value.resourceId, text))
  );
}

export function isAlertInvestigationExecution(value: unknown): value is AlertInvestigationExecution {
  if (
    !shape(value, [
      'companyId',
      'runId',
      'scope',
      'alertInstanceId',
      'trigger',
      'admittedByUserId',
      'authorityRevision',
      'admittedAtUtc',
      'expiresAtUtc',
      'grants',
      'limits',
    ], ['providerAlertId', 'window'])
  )
    return false;
  return (
    isAlertInvestigationJobRequested({ companyId: value.companyId, runId: value.runId }) &&
    isAlertInvestigationStartRequest({ scope: value.scope, alertInstanceId: value.alertInstanceId }) &&
    oneOf(value.trigger, ALERT_INVESTIGATION_TRIGGER_KINDS) &&
    text(value.admittedByUserId) &&
    text(value.authorityRevision) &&
    isIsoUtcTimestamp(value.admittedAtUtc) &&
    isIsoUtcTimestamp(value.expiresAtUtc) &&
    value.admittedAtUtc < value.expiresAtUtc &&
    Array.isArray(value.grants) &&
    value.grants.length > 0 &&
    value.grants.length <= 100 &&
    value.grants.every(
      grant =>
        shape(grant, ['capability', 'scope', 'access']) &&
        oneOf(grant.capability, ALERT_INVESTIGATION_CAPABILITIES) &&
        isEvidenceScope(grant.scope) &&
        isAccess(grant.access)
    ) &&
    shape(value.limits, ['maxReads', 'maxRows', 'maxBytes', 'maxModelCalls', 'maxElapsedMs']) &&
    Object.values(value.limits).every(count) &&
    (value.providerAlertId === undefined || providerAlertIn(value.providerAlertId, value.scope)) &&
    (value.window === undefined || window(value.window))
  );
}

/** A lowercased Azure alert resource ID inside the run's subscription. */
function providerAlertIn(value: unknown, scope: unknown): boolean {
  if (typeof value !== 'string' || value.length > 512 || value !== value.toLowerCase()) return false;
  const scopeId = isPlainRecord(scope) && typeof scope.providerScopeId === 'string' ? scope.providerScopeId.toLowerCase() : undefined;
  return Boolean(scopeId) && value.startsWith(`/subscriptions/${scopeId}/providers/microsoft.alertsmanagement/alerts/`) && !/[\s?#]/u.test(value);
}

function isActor(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  switch (value.state) {
    case 'observed':
      return shape(value, ['state', 'kind', 'label']) && oneOf(value.kind, ['user', 'workload-identity', 'platform']) && text(value.label);
    case 'not-recorded':
      return shape(value, ['state']);
    case 'withheld':
      return isAccessRequired(value, ['state']);
    default:
      return false;
  }
}

function isDeploymentRun(value: unknown): value is AlertTimelineDeploymentRun {
  return (
    shape(
      value,
      ['integration', 'repositoryId', 'workflowId', 'runId', 'attempt', 'outcome', 'actor'],
      ['commitSha', 'startedAtUtc', 'finishedAtUtc']
    ) &&
    oneOf(value.integration, ['github-actions', 'azure-pipelines']) &&
    text(value.repositoryId) &&
    text(value.workflowId) &&
    id(value.runId) &&
    count(value.attempt) &&
    optional(value.commitSha, sha => typeof sha === 'string' && /^(?:[\da-f]{40}|[\da-f]{64})$/i.test(sha)) &&
    isActor(value.actor) &&
    oneOf(value.outcome, ['queued', 'running', 'succeeded', 'failed', 'cancelled', 'skipped', 'unknown']) &&
    optional(value.startedAtUtc, isIsoUtcTimestamp) &&
    optional(value.finishedAtUtc, isIsoUtcTimestamp) &&
    (value.outcome !== 'queued' || value.startedAtUtc === undefined) &&
    (!oneOf(value.outcome, ['queued', 'running']) || value.finishedAtUtc === undefined) &&
    (typeof value.startedAtUtc !== 'string' || typeof value.finishedAtUtc !== 'string' || value.finishedAtUtc >= value.startedAtUtc)
  );
}

function isAttribution(value: unknown): value is AlertTimelineChangeAttribution {
  if (!shape(value, [], ['actor', 'deploymentSource', 'deploymentRun'])) return false;
  return (
    optional(value.actor, isActor) &&
    optional(
      value.deploymentSource,
      source =>
        shape(source, ['integration', 'repositoryId'], ['environment']) &&
        oneOf(source.integration, ['github-actions', 'azure-pipelines']) &&
        text(source.repositoryId) &&
        optional(source.environment, text)
    ) &&
    optional(
      value.deploymentRun,
      run =>
        (shape(run, ['state', 'run', 'evidenceIds']) && run.state === 'exact' && isDeploymentRun(run.run) && ids(run.evidenceIds, 24, 1)) ||
        (shape(run, ['state', 'runs']) && run.state === 'candidates' && isBoundedRows(run.runs, 25, isDeploymentRun))
    )
  );
}

function hasBoundAttribution(value: unknown, evidenceIds: readonly string[]): boolean {
  if (value === undefined) return true;
  if (!isAttribution(value)) return false;
  const run = value.deploymentRun;
  return run?.state !== 'exact' || run.evidenceIds.every(evidenceId => evidenceIds.includes(evidenceId));
}

function isTimelineEntry(value: unknown): value is AlertTimelineEntry {
  if (
    !isPlainRecord(value) ||
    !id(value.id) ||
    !text(value.title) ||
    !optional(value.targetId, text) ||
    !ids(value.evidenceIds, 24) ||
    !oneOf(value.relation, ['target', 'verified-dependency', 'workload', 'subscription'])
  )
    return false;
  const base = ['id', 'title', 'kind', 'relation', 'evidenceIds'];
  if (value.kind === 'configuration-diff') {
    const interval = value.observedChangeInterval;
    return (
      shape(value, [...base, 'observedChangeInterval'], ['targetId', 'candidateEventAtUtc', 'attribution']) &&
      value.evidenceIds.length > 0 &&
      shape(interval, ['afterExclusive', 'throughInclusive']) &&
      isIsoUtcTimestamp(interval.afterExclusive) &&
      isIsoUtcTimestamp(interval.throughInclusive) &&
      interval.afterExclusive < interval.throughInclusive &&
      (value.candidateEventAtUtc === undefined ||
        (isIsoUtcTimestamp(value.candidateEventAtUtc) &&
          value.candidateEventAtUtc > interval.afterExclusive &&
          value.candidateEventAtUtc <= interval.throughInclusive)) &&
      hasBoundAttribution(value.attribution, value.evidenceIds)
    );
  }
  if (!isIsoUtcTimestamp(value.occurredAtUtc)) return false;
  base.push('occurredAtUtc');
  if (value.kind === 'management-change')
    return (
      shape(value, base, ['targetId', 'attribution']) && value.evidenceIds.length > 0 && hasBoundAttribution(value.attribution, value.evidenceIds)
    );
  if (value.kind === 'deployment-run')
    return shape(value, [...base, 'run'], ['targetId']) && value.evidenceIds.length > 0 && isDeploymentRun(value.run);
  return (
    oneOf(value.kind, ['alert', 'health-event', 'approved-window', 'context-window', 'metric-inflection']) &&
    shape(value, base, ['targetId', 'endsAtUtc']) &&
    (value.endsAtUtc === undefined || (isIsoUtcTimestamp(value.endsAtUtc) && value.endsAtUtc >= value.occurredAtUtc))
  );
}

function isTimelineCoverage(value: unknown): boolean {
  if (!isPlainRecord(value) || !oneOf(value.source, ALERT_INVESTIGATION_TIMELINE_SOURCES) || !window(value.requestedWindow)) return false;
  const base = ['source', 'state', 'requestedWindow'];
  if (value.state === 'complete') {
    return (
      shape(value, [...base, 'observedAtUtc', 'observedWindow']) &&
      isIsoUtcTimestamp(value.observedAtUtc) &&
      window(value.observedWindow) &&
      value.observedWindow.fromInclusive <= value.requestedWindow.fromInclusive &&
      value.observedWindow.throughExclusive >= value.requestedWindow.throughExclusive
    );
  }
  if (!id(value.reasonCode)) return false;
  if (value.state === 'partial')
    return (
      shape(value, [...base, 'reasonCode'], ['observedAtUtc', 'observedWindow']) &&
      optional(value.observedAtUtc, isIsoUtcTimestamp) &&
      optional(value.observedWindow, window)
    );
  return oneOf(value.state, ['unavailable', 'not-connected', 'not-entitled']) && shape(value, [...base, 'reasonCode']);
}

export function isAlertTimeline(value: unknown): value is AlertTimeline {
  return (
    shape(value, ['scope', 'alertInstanceId', 'alert', 'window', 'coverage', 'entries']) &&
    isAlertInvestigationStartRequest({ scope: value.scope, alertInstanceId: value.alertInstanceId }) &&
    isMonitoringReportAlertInstance(value.alert) &&
    value.alert.id === value.alertInstanceId &&
    window(value.window) &&
    Array.isArray(value.coverage) &&
    value.coverage.length <= ALERT_INVESTIGATION_TIMELINE_SOURCES.length &&
    value.coverage.every(isTimelineCoverage) &&
    new Set(value.coverage.map(source => source.source)).size === value.coverage.length &&
    isBoundedRows(value.entries, 500, isTimelineEntry) &&
    new Set(value.entries.rows.map(entry => entry.id)).size === value.entries.rows.length
  );
}

export function isAlertTimelineJobRequested(value: unknown): value is AlertTimelineJobRequested {
  return shape(value, ['companyId', 'scope', 'requestId']) && id(value.companyId) && isAlertScope(value.scope) && id(value.requestId);
}

export function isAlertTimelineRequestRecord(value: unknown): value is AlertTimelineRequestRecord {
  if (
    !shape(value, ['requestId', 'admittedAtUtc', 'expiresAtUtc', 'request']) ||
    !id(value.requestId) ||
    !isIsoUtcTimestamp(value.admittedAtUtc) ||
    !isIsoUtcTimestamp(value.expiresAtUtc)
  )
    return false;
  const lifetime = Date.parse(value.expiresAtUtc) - Date.parse(value.admittedAtUtc);
  return lifetime > 0 && lifetime <= ALERT_TIMELINE_REQUEST_TTL_MINUTES * 60_000 && isAlertTimelineEngineRequest(value.request);
}

export function isAlertTimelineFailure(value: unknown): value is AlertTimelineFailure {
  return (
    shape(value, ['requestId', 'failedAtUtc', 'reasonCode']) &&
    id(value.requestId) &&
    isIsoUtcTimestamp(value.failedAtUtc) &&
    oneOf(value.reasonCode, ALERT_TIMELINE_FAILURE_REASONS)
  );
}

/** Paths in the `azure-conformed` container under the company's alert investigation area. Throws on unsafe identifiers. */
export function alertTimelineStoragePaths(job: Pick<AlertTimelineJobRequested, 'companyId' | 'requestId'>): AlertTimelineStoragePaths {
  if (!id(job.companyId) || !id(job.requestId)) throw new Error('Invalid alert timeline identity.');
  const prefix = `companies/${job.companyId}/alert-investigations/timelines/${job.requestId}`;
  return { request: `${prefix}/request.json`, timeline: `${prefix}/timeline.json`, failure: `${prefix}/failure.json` };
}

function isEvidenceReference(value: unknown, bound: boolean): value is AlertInvestigationEvidenceReference {
  const keys = ['id', 'capability', 'scope', 'sourceId', 'version', 'locator', 'observation'];
  if (
    !shape(value, bound ? [...keys, 'access'] : keys) ||
    !id(value.id) ||
    !oneOf(value.capability, ALERT_INVESTIGATION_CAPABILITIES) ||
    !isEvidenceScope(value.scope) ||
    !text(value.sourceId) ||
    !text(value.locator) ||
    !shape(value.version, ['kind', 'id']) ||
    !oneOf(value.version.kind, ['generation', 'revision']) ||
    !text(value.version.id) ||
    (bound && !isAccess(value.access))
  )
    return false;
  const { observation } = value;
  return (
    (shape(observation, ['kind', 'observedAtUtc']) && observation.kind === 'instant' && isIsoUtcTimestamp(observation.observedAtUtc)) ||
    (shape(observation, ['kind', 'window']) && observation.kind === 'window' && window(observation.window))
  );
}

function isClaim(value: unknown, bound: boolean): value is AlertInvestigationClaim {
  if (
    !isPlainRecord(value) ||
    !id(value.id) ||
    !isBoundedPlainText(value.summary, 1200) ||
    !ids(value.evidenceIds, 24, 1) ||
    (bound && !isAccess(value.access))
  )
    return false;
  const base = ['id', 'kind', 'summary', 'evidenceIds', ...(bound ? ['access'] : [])];
  switch (value.kind) {
    case 'verdict':
      return shape(value, [...base, 'verdict']) && oneOf(value.verdict, ALERT_INVESTIGATION_VERDICTS);
    case 'likely-cause':
      return shape(value, [...base, 'confidence']) && oneOf(value.confidence, ['low', 'medium', 'high']);
    case 'follow-up':
      return shape(value, [...base, 'action']) && oneOf(value.action, ['coverage-review', 'rule-tuning', 'verify-evidence']);
    default:
      return oneOf(value.kind, ['impact', 'alternative-cause', 'responder', 'next-step', 'blind-spot']) && shape(value, base);
  }
}

const requirementIds = (access: AlertInvestigationAccess): readonly string[] => (access.kind === 'restricted' ? access.requirementIds : []);

function timelineEntryHasSourceAccess(entry: AlertTimelineEntry, manifest: ReadonlyMap<string, AlertInvestigationEvidenceReference>): boolean {
  const hasRestrictedEvidence = (capability: AlertInvestigationCapability): boolean =>
    entry.evidenceIds.some(evidenceId => {
      const evidence = manifest.get(evidenceId) as AlertInvestigationBoundEvidence | undefined;
      return evidence?.capability === capability && evidence.access.kind === 'restricted';
    });

  if (entry.kind === 'deployment-run') return hasRestrictedEvidence('deployments.window');
  if (entry.kind !== 'management-change' && entry.kind !== 'configuration-diff') return true;
  const attribution = entry.attribution;
  if (attribution?.actor?.state === 'observed' && !hasRestrictedEvidence('changes.window')) return false;
  if (attribution?.deploymentRun && !hasRestrictedEvidence('deployments.window')) return false;
  return !attribution?.deploymentSource || hasRestrictedEvidence('changes.window') || hasRestrictedEvidence('deployments.window');
}

function validateResult(value: unknown, bound: boolean): boolean {
  if (
    !shape(value, ['runId', 'revision', 'companyId', 'completedAtUtc', 'timeline', 'evidence', 'claims'], bound ? [] : ['restrictedConclusion']) ||
    !id(value.runId) ||
    !text(value.revision) ||
    !id(value.companyId) ||
    !isIsoUtcTimestamp(value.completedAtUtc) ||
    !isAlertTimeline(value.timeline) ||
    !list(value.evidence, 500, (row): row is AlertInvestigationEvidenceReference => isEvidenceReference(row, bound)) ||
    !list(value.claims, 100, (row): row is AlertInvestigationClaim => isClaim(row, bound))
  )
    return false;
  const manifest = new Map(value.evidence.map(ref => [ref.id, ref]));
  const verdictCount = value.claims.filter(claim => claim.kind === 'verdict').length;
  if (manifest.size !== value.evidence.length || new Set(value.claims.map(claim => claim.id)).size !== value.claims.length || verdictCount > 1)
    return false;
  const citedIds = new Set([...value.timeline.entries.rows, ...value.claims].flatMap(item => item.evidenceIds));
  if ([...citedIds].some(evidenceId => !manifest.has(evidenceId))) return false;
  if (!bound) {
    return (
      citedIds.size === manifest.size &&
      optional(value.restrictedConclusion, isAccessRequired) &&
      (verdictCount === 1 || value.restrictedConclusion !== undefined)
    );
  }
  if (verdictCount !== 1 || !value.timeline.entries.rows.every(entry => timelineEntryHasSourceAccess(entry, manifest))) return false;
  return (value.claims as AlertInvestigationBoundClaim[]).every(claim => {
    const required = new Set(requirementIds(claim.access));
    return claim.evidenceIds.every(evidenceId =>
      requirementIds((manifest.get(evidenceId) as AlertInvestigationBoundEvidence).access).every(access => required.has(access))
    );
  });
}

export function isAlertInvestigationStoredResult(value: unknown): value is AlertInvestigationStoredResult {
  return validateResult(value, true);
}

export function isAlertInvestigationResult(value: unknown): value is AlertInvestigationResult {
  return validateResult(value, false);
}
