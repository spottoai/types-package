import type { ReportBoundedRows } from '../../common/boundedRows';
import type { MonitoringReportOpenAlert, MonitoringReportScope, MonitoringReportWindow } from './contracts';

export interface AlertInvestigationStartRequest {
  scope: MonitoringReportScope;
  /** Opaque alert instance identifier issued by the authorized monitoring reader. */
  alertInstanceId: string;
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
}

export type AlertInvestigationStage = 'timeline' | 'specialists' | 'synthesis' | 'critique';
export interface AlertInvestigationResultReference {
  runId: string;
  revision: string;
}

export type AlertInvestigationRun = {
  runId: string;
  admittedAtUtc: string;
  trigger: AlertInvestigationTriggerKind;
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

export interface AlertTimeline extends AlertInvestigationStartRequest {
  alert: MonitoringReportOpenAlert;
  window: MonitoringReportWindow;
  coverage: AlertTimelineCoverage[];
  entries: ReportBoundedRows<AlertTimelineEntry>;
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

/** Reporter identity and timestamp are server-owned and the feedback leaves the cited result immutable. */
export interface AlertInvestigationFeedback {
  result: AlertInvestigationResultReference;
  decision: 'confirmed' | 'corrected';
  actualCause?: string;
  recordedByUserId: string;
  recordedAtUtc: string;
}
