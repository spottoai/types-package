import type { ReportBoundedRows } from '../../common/boundedRows';
import type { MonitoringReportOpenAlert, MonitoringReportScope, MonitoringReportWindow } from './contracts';

export interface AlertInvestigationStartRequest {
  scope: MonitoringReportScope;
  /** Opaque alert instance identifier issued by the authorized monitoring reader. */
  alertInstanceId: string;
}

/** Minutes the timeline looks back before the first firing when the engineer has not widened it. */
export const ALERT_TIMELINE_DEFAULT_LOOKBACK_MINUTES = 120;
/** The widest look-back an engineer can choose: 24 hours before the first firing. */
export const ALERT_TIMELINE_MAX_LOOKBACK_MINUTES = 1440;

/** A timeline request from a reader. The window ends at resolution or the request time. */
export interface AlertTimelineRequest extends AlertInvestigationStartRequest {
  /** Whole minutes before the first firing, at most `ALERT_TIMELINE_MAX_LOOKBACK_MINUTES`; the default applies when omitted. */
  lookbackMinutes?: number;
}

export const ALERT_INVESTIGATION_CAPABILITIES = [
  'alerts.history',
  'metrics.window',
  'logs.catalogQuery',
  'changes.window',
  'configHistory.diff',
  'deployments.window',
  'health.events',
  'topology.neighbours',
  'policy.approvedWindows',
  'context.monitoring',
  'context.priorInvestigations',
  'docs.learn',
] as const;
export type AlertInvestigationCapability = (typeof ALERT_INVESTIGATION_CAPABILITIES)[number];

export type AlertInvestigationAccess = { kind: 'alert-scope' } | { kind: 'restricted'; requirementIds: [string, ...string[]] };

export type AlertInvestigationEvidenceScope = { kind: 'company' } | { kind: 'provider-scope'; scope: MonitoringReportScope; resourceId?: string };

export interface AlertInvestigationEvidenceGrant {
  capability: AlertInvestigationCapability;
  scope: AlertInvestigationEvidenceScope;
  access: AlertInvestigationAccess;
}

export interface AlertInvestigationLimits {
  maxReads: number;
  maxRows: number;
  maxBytes: number;
  maxModelCalls: number;
  maxElapsedMs: number;
}

/** Queue carries identity only. The worker resolves authority from the protected execution record. */
export interface AlertInvestigationJobRequested {
  companyId: string;
  runId: string;
}

export const ALERT_INVESTIGATION_TRIGGER_KINDS = ['portal', 'ask-spotto', 'mcp'] as const;
export type AlertInvestigationTriggerKind = (typeof ALERT_INVESTIGATION_TRIGGER_KINDS)[number];

export interface AlertInvestigationExecution extends AlertInvestigationStartRequest, AlertInvestigationJobRequested {
  trigger: AlertInvestigationTriggerKind;
  admittedByUserId: string;
  authorityRevision: string;
  admittedAtUtc: string;
  expiresAtUtc: string;
  grants: AlertInvestigationEvidenceGrant[];
  limits: AlertInvestigationLimits;
  /**
   * The lowercased Azure alert resource ID the API resolved at admission, inside the scope. The worker reads this alert
   * directly instead of searching for it. Absent on runs admitted before it was recorded.
   */
  providerAlertId?: string;
  /**
   * The incident window worked out at admission from the live alert: the look-back before the firing through its
   * resolution, or through the firing for an alert that records one event. Absent on runs admitted before it was recorded.
   */
  window?: MonitoringReportWindow;
}

export type AlertInvestigationStage = 'timeline' | 'specialists' | 'synthesis' | 'critique';
export interface AlertInvestigationResultReference {
  runId: string;
  revision: string;
}

/**
 * A run as its readers see it. The alert instance and scope appear together, so earlier runs of one alert can be listed
 * and resumed; runs recorded before they were carried omit both.
 */
export type AlertInvestigationRun = {
  runId: string;
  admittedAtUtc: string;
  trigger: AlertInvestigationTriggerKind;
  alertInstanceId?: string;
  scope?: MonitoringReportScope;
  /** Set only in a response, never stored: whether the reader may cancel this run, which only its initiator can do. */
  viewerCanCancel?: boolean;
} & (
  | { state: 'queued' }
  | { state: 'running'; stage: AlertInvestigationStage }
  | { state: 'completed'; completedAtUtc: string; result: AlertInvestigationResultReference }
  | { state: 'failed' | 'cancelled'; completedAtUtc: string; reasonCode: string }
);

/** Existing run lookup never includes evidence or findings in progress. */
export type AlertInvestigationStartResponse =
  | { state: 'accepted'; runId: string }
  | { state: 'existing'; runId: string; stage?: AlertInvestigationStage };

export const ALERT_INVESTIGATION_TIMELINE_SOURCES = [
  'alert-history',
  'activity',
  'configuration-history',
  'github-actions',
  'azure-pipelines',
  'resource-health',
  'service-health',
  'relationships-graph',
  'approved-windows',
  'monitoring-context',
] as const;
export type AlertInvestigationTimelineSource = (typeof ALERT_INVESTIGATION_TIMELINE_SOURCES)[number];

export type AlertTimelineCoverage = {
  source: AlertInvestigationTimelineSource;
  requestedWindow: MonitoringReportWindow;
} & (
  | { state: 'complete'; observedAtUtc: string; observedWindow: MonitoringReportWindow }
  | { state: 'partial'; reasonCode: string; observedAtUtc?: string; observedWindow?: MonitoringReportWindow }
  | { state: 'unavailable' | 'not-connected' | 'not-entitled'; reasonCode: string }
);

/** Names of missing access requirements, without restricted source identifiers or content. */
export interface AlertInvestigationAccessRequired {
  accessRequired: true;
  requirementIds: [string, ...string[]];
}

export type AlertTimelineActor =
  | { state: 'observed'; kind: 'user' | 'workload-identity' | 'platform'; label: string }
  | { state: 'not-recorded' }
  | ({ state: 'withheld' } & AlertInvestigationAccessRequired);

export interface AlertTimelineDeploymentRun {
  integration: 'github-actions' | 'azure-pipelines';
  repositoryId: string;
  workflowId: string;
  runId: string;
  attempt: number;
  commitSha?: string;
  actor: AlertTimelineActor;
  outcome: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled' | 'skipped' | 'unknown';
  /** May be unavailable or absent before a run begins. */
  startedAtUtc?: string;
  /** May be unavailable or absent while a run is active. */
  finishedAtUtc?: string;
}

export interface AlertTimelineChangeAttribution {
  actor?: AlertTimelineActor;
  deploymentSource?: { integration: AlertTimelineDeploymentRun['integration']; repositoryId: string; environment?: string };
  deploymentRun?:
    | { state: 'exact'; run: AlertTimelineDeploymentRun; evidenceIds: [string, ...string[]] }
    | { state: 'candidates'; runs: ReportBoundedRows<AlertTimelineDeploymentRun> };
}

export type AlertTimelineEntry = {
  id: string;
  relation: 'target' | 'verified-dependency' | 'workload' | 'subscription';
  title: string;
  targetId?: string;
} & (
  | {
      kind: 'configuration-diff';
      evidenceIds: [string, ...string[]];
      observedChangeInterval: { afterExclusive: string; throughInclusive: string };
      candidateEventAtUtc?: string;
      attribution?: AlertTimelineChangeAttribution;
    }
  | { kind: 'management-change'; evidenceIds: [string, ...string[]]; occurredAtUtc: string; attribution?: AlertTimelineChangeAttribution }
  | { kind: 'deployment-run'; evidenceIds: [string, ...string[]]; occurredAtUtc: string; run: AlertTimelineDeploymentRun }
  | {
      kind: 'alert' | 'health-event' | 'approved-window' | 'context-window' | 'metric-inflection';
      evidenceIds: string[];
      occurredAtUtc: string;
      endsAtUtc?: string;
    }
);

/**
 * The authorized timeline request the API sends to the provider engine. The API resolves the alert from the reader's
 * opaque identifier and authorized scope first, so neither the opaque Portal identifier nor a client-chosen scope
 * reaches the engine; the API binds the opaque identifier to the timeline it returns.
 */
export interface AlertTimelineEngineRequest {
  companyId: string;
  /** The subscription or account that holds the alert, as resolved by the API. */
  scope: MonitoringReportScope;
  /** The provider's own alert identifier, inside `scope`. */
  providerAlertId: string;
  /** The look-back before the first firing through resolution or the request time. */
  window: MonitoringReportWindow;
  /** What this reader may see. The engine omits what is not visible rather than relying on a later projection. */
  visibility: {
    /** Actors and operation details of management changes; without it a change shows only that it occurred and its target. */
    changeDetail: boolean;
    /** Deployment integrations that are connected for the company and visible to this reader. */
    deploymentIntegrations: AlertTimelineDeploymentRun['integration'][];
  };
}

export interface AlertTimeline extends AlertInvestigationStartRequest {
  alert: MonitoringReportOpenAlert;
  window: MonitoringReportWindow;
  coverage: AlertTimelineCoverage[];
  entries: ReportBoundedRows<AlertTimelineEntry>;
}

/** Longest a timeline request stays admissible after the API admits it. The engine fails a later request as expired. */
export const ALERT_TIMELINE_REQUEST_TTL_MINUTES = 10;

/**
 * Queue pointer the API publishes for one timeline assembly, as `{ entity: 'alert-timeline', action: 'assemble', job }`.
 * Identity only: the authorized request is in the protected record the API writes first.
 */
export interface AlertTimelineJobRequested {
  companyId: string;
  scope: MonitoringReportScope;
  requestId: string;
}

/** Protected record the API writes before it publishes the job. */
export interface AlertTimelineRequestRecord {
  requestId: string;
  admittedAtUtc: string;
  expiresAtUtc: string;
  request: AlertTimelineEngineRequest;
}

export const ALERT_TIMELINE_FAILURE_REASONS = [
  'request-expired',
  'request-invalid',
  'subscription-not-found',
  'alert-not-found',
  'assembly-failed',
] as const;
export type AlertTimelineFailureReason = (typeof ALERT_TIMELINE_FAILURE_REASONS)[number];

/** What the engine writes in place of a timeline when it cannot assemble one. */
export interface AlertTimelineFailure {
  requestId: string;
  failedAtUtc: string;
  reasonCode: AlertTimelineFailureReason;
}

/** Storage paths of one timeline request, in the `azure-conformed` container. */
export interface AlertTimelineStoragePaths {
  /** Written by the API: `AlertTimelineRequestRecord`. */
  request: string;
  /** Written once by the engine: `AlertTimeline`. */
  timeline: string;
  /** Written once by the engine when no timeline can be assembled: `AlertTimelineFailure`. */
  failure: string;
}

export interface AlertInvestigationEvidenceReference {
  id: string;
  capability: AlertInvestigationCapability;
  scope: AlertInvestigationEvidenceScope;
  sourceId: string;
  version: { kind: 'generation' | 'revision'; id: string };
  /** Logical locator within the named revision. Never a Blob path, provider credential, or query. */
  locator: string;
  observation: { kind: 'instant'; observedAtUtc: string } | { kind: 'window'; window: MonitoringReportWindow };
}

export interface AlertInvestigationBoundEvidence extends AlertInvestigationEvidenceReference {
  access: AlertInvestigationAccess;
}

export const ALERT_INVESTIGATION_VERDICTS = ['actionable-incident', 'expected-activity', 'platform-issue', 'noisy-rule', 'inconclusive'] as const;
export type AlertInvestigationVerdict = (typeof ALERT_INVESTIGATION_VERDICTS)[number];

/** Every published claim cites evidence. The API derives access from the full dependency set. */
export type AlertInvestigationClaim = {
  id: string;
  summary: string;
  evidenceIds: [string, ...string[]];
} & (
  | { kind: 'verdict'; verdict: AlertInvestigationVerdict }
  | { kind: 'likely-cause'; confidence: 'low' | 'medium' | 'high' }
  | { kind: 'follow-up'; action: 'coverage-review' | 'rule-tuning' | 'verify-evidence' }
  | { kind: 'impact' | 'alternative-cause' | 'responder' | 'next-step' | 'blind-spot' }
);

export type AlertInvestigationBoundClaim = AlertInvestigationClaim & { access: AlertInvestigationAccess };

/** Private model output and checkpoint data are absent from both result contracts. */
export interface AlertInvestigationStoredResult extends AlertInvestigationResultReference {
  companyId: string;
  completedAtUtc: string;
  timeline: AlertTimeline;
  evidence: AlertInvestigationBoundEvidence[];
  claims: AlertInvestigationBoundClaim[];
}

/** Build counts and citations after current source authorization. Hidden claims have no placeholders. */
export interface AlertInvestigationResult extends AlertInvestigationResultReference {
  companyId: string;
  completedAtUtc: string;
  timeline: AlertTimeline;
  evidence: AlertInvestigationEvidenceReference[];
  claims: AlertInvestigationClaim[];
  restrictedConclusion?: AlertInvestigationAccessRequired;
}

/** What an engineer submits about a result. Who recorded it and when are added by the server. */
export interface AlertInvestigationFeedbackInput {
  result: AlertInvestigationResultReference;
  decision: 'confirmed' | 'corrected';
  /** The cause the engineer found, only with a correction. */
  actualCause?: string;
}

/** Reporter identity and timestamp are server-owned and the feedback leaves the cited result immutable. */
export interface AlertInvestigationFeedback extends AlertInvestigationFeedbackInput {
  recordedByUserId: string;
  recordedAtUtc: string;
}
