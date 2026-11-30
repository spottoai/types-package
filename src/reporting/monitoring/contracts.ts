import type { ArtifactGeneration } from '../../common/artifactGeneration';
import type { ReportBoundedRows } from '../../common/boundedRows';
import type { ProviderName, ProviderScope } from '../../common/provider';

export const MONITORING_REPORT_SCHEMA_VERSION = 1 as const;

export const MONITORING_REPORT_LIMITS = {
  scopes: 50,
  findings: 200,
  actions: 50,
  ruleTargetGroups: 100,
  changeAssociations: 25,
  utcDays: 31,
  historyDays: 30,
  costs: 50,
  rateInputs: 12,
  evidenceReferences: 12,
} as const;

export const MONITORING_REPORT_CONFIGURATION_SOURCES = [
  'inventory',
  'metric-rules',
  'log-search-rules',
  'activity-log-rules',
  'smart-detectors',
  'action-groups',
  'processing-rules',
  'telemetry',
  'change-history',
  'workload-context',
  'billing',
  'pricing',
] as const;

export type MonitoringReportConfigurationSourceV1 = (typeof MONITORING_REPORT_CONFIGURATION_SOURCES)[number];
export type MonitoringReportSourceV1 = MonitoringReportConfigurationSourceV1 | 'alert-instances';

export interface MonitoringReportScopeV1 extends ProviderScope {
  providerName: ProviderName.Azure;
}

/** Canonical UTC instants with milliseconds, using a half-open interval. */
export interface MonitoringReportWindowV1 {
  fromInclusive: string;
  throughExclusive: string;
}

export const MONITORING_REPORT_UNOBSERVED_STATES = ['not-collected', 'disabled', 'permission-denied', 'unavailable', 'unsupported'] as const;
export type MonitoringReportUnobservedStateV1 = (typeof MONITORING_REPORT_UNOBSERVED_STATES)[number];

export type MonitoringReportObservedCoverageV1 = {
  observedAtUtc: string;
  generationId: string;
  observedWindow?: MonitoringReportWindowV1;
} & (
  | { state: 'complete'; reason?: never }
  | { state: 'partial'; reason: 'incomplete' | 'truncated' | 'scope-mismatch' }
  | { state: 'stale'; reason: 'previous-observation' }
);

export type MonitoringReportUnobservedCoverageV1 = {
  state: MonitoringReportUnobservedStateV1;
  observedAtUtc?: never;
  generationId?: never;
  observedWindow?: never;
  reason?: never;
};

export interface MonitoringReportSourceCoverageV1 {
  source: MonitoringReportConfigurationSourceV1;
  requestedWindow?: MonitoringReportWindowV1;
  coverage: MonitoringReportObservedCoverageV1 | MonitoringReportUnobservedCoverageV1;
}

export const MONITORING_REPORT_RULE_FAMILIES = ['metric-rules', 'log-search-rules', 'activity-log-rules', 'smart-detectors'] as const;

export interface MonitoringReportRuleInventoryV1 {
  family: (typeof MONITORING_REPORT_RULE_FAMILIES)[number];
  /** Count within the available inventory, even when the definitions are unavailable. */
  inventoryCount?: number;
  /** Absent when definition detail is unobserved, rather than a zero count. */
  definitions?: { enabled: number; disabled: number; stateUnknown: number };
}

/** Opaque and scoped to the report. The serving application authorizes each evidence lookup. */
export interface MonitoringReportEvidenceRefV1 {
  source: MonitoringReportSourceV1;
  evidenceId: string;
}

export interface MonitoringReportTargetV1 {
  kind: 'subscription' | 'workload' | 'resource';
  id: string;
  label: string;
}

export type MonitoringReportRuleMatchV1 =
  | { state: 'configured-match'; ruleId: string }
  | { state: 'verified-gap'; reason: 'missing-rule' | 'disabled-only' }
  | { state: 'unverified'; reason: 'incomplete-configuration' | 'scope-unresolved' | 'eligibility-unresolved' | 'access-unavailable' };

export interface MonitoringReportTelemetryV1 {
  path: 'configured' | 'missing' | 'unverified' | 'not-required';
  flow: { state: 'observed' | 'not-observed'; observedAtUtc: string } | { state: 'unverified' | 'not-required'; observedAtUtc?: never };
}

export const MONITORING_REPORT_CHANNELS = ['email', 'sms', 'voice', 'push', 'webhook', 'service-desk', 'event-stream', 'automation'] as const;

export interface MonitoringReportRoutingV1 {
  state: 'configured' | 'referenced' | 'missing' | 'disabled' | 'unverified';
  suppression: 'suppressed' | 'not-suppressed' | 'unknown';
  /** Authorized destination types only. Unknown channels remain absent. */
  channels?: (typeof MONITORING_REPORT_CHANNELS)[number][];
  delivery: { state: 'unverified' } | { state: 'verified'; method: 'route-test' | 'condition-to-response-test' | 'receipt'; verifiedAtUtc: string };
}

export interface MonitoringReportResponseContextV1 {
  owner?: string;
  detectionObjectiveSeconds?: number;
  supportHours?: { summary: string; timeZone: string };
  /** Opaque link to a runbook whose access is checked when it is opened. */
  runbookRef?: string;
}

export interface MonitoringReportFindingV1 {
  /** Stable identity for this condition and target within the subscription. */
  id: string;
  conditionId: string;
  title: string;
  target: MonitoringReportTargetV1;
  criticality: 'critical' | 'non-critical' | 'unknown';
  environment:
    | { value: 'production' | 'non-production' | 'mixed'; source: 'approved-tag' | 'estate-ontology' }
    | { value: 'unknown'; source?: never };
  rule: MonitoringReportRuleMatchV1;
  telemetry: MonitoringReportTelemetryV1;
  routing: MonitoringReportRoutingV1;
  responseContext?: MonitoringReportResponseContextV1;
  evidence: MonitoringReportEvidenceRefV1[];
}

export interface MonitoringReportConditionCountsV1 {
  assessedCritical: number;
  configuredMatches: number;
  verifiedGaps: number;
  unverified: number;
  configuredRoutes: number;
  verifiedRouteGaps: number;
  deliveryVerified: number;
  /** Route or condition-to-response tests. Excludes observed receipts. */
  deliveryTested: number;
  unknownCriticality: number;
}

export interface MonitoringReportActionV1 {
  id: string;
  target: MonitoringReportTargetV1;
  kind: 'verify' | 'add-monitoring' | 'fix-routing' | 'review-alert' | 'tune-alert' | 'remove-alert' | 'optimize-cost';
  /** One is the highest priority. */
  priority: 1 | 2 | 3 | 4 | 5;
  title: string;
  reason: string;
  suggestedOwner?: string;
  verification: string;
  findingId?: string;
  evidence: MonitoringReportEvidenceRefV1[];
}

export const MONITORING_REPORT_SEVERITIES = ['sev0', 'sev1', 'sev2', 'sev3', 'sev4', 'unknown'] as const;
export type MonitoringReportSeverityV1 = (typeof MONITORING_REPORT_SEVERITIES)[number];

export interface MonitoringReportAlertGroupV1 {
  ruleId: string;
  target: MonitoringReportTargetV1;
  firedCount: number;
}

export type MonitoringReportChangeAssociationV1 = {
  id: string;
  target: MonitoringReportTargetV1;
  firedAtUtc: string;
  evidence: MonitoringReportEvidenceRefV1[];
} & ({ classification: 'correlated'; changeAtUtc: string } | { classification: 'confirmed-expected'; changeAtUtc?: string });

export type MonitoringReportAlertActivityV1 =
  | MonitoringReportUnobservedCoverageV1
  | (MonitoringReportObservedCoverageV1 & {
      observedWindow: MonitoringReportWindowV1;
      /** Unique firings visible in the requested window. Partial or stale counts describe the available evidence. */
      firedCount: number;
      unmatchedRuleCount: number;
      /** Fires without a resolved rule or target. These cannot establish a quiet rule-and-target population. */
      ungroupedFireCount: number;
      /** Absent when the source cannot substantiate these counts. Active conditions exclude stateless events. */
      activeConditionCount?: number;
      openResponseCount?: number;
      knownSuppressedCount?: number;
      resolution?: { knownDurationCount: number; shortLivedCount: number; shortLivedThresholdSeconds: number };
      byDay: { utcDate: string; firedCount: number }[];
      bySeverity: { severity: MonitoringReportSeverityV1; firedCount: number }[];
      /** Highest fire counts first, with any omissions at the tail. */
      ruleTargetGroups: ReportBoundedRows<MonitoringReportAlertGroupV1>;
      changeAssociations?: ReportBoundedRows<MonitoringReportChangeAssociationV1>;
    });

export const MONITORING_REPORT_COST_COMPONENTS = ['alert-rules', 'notifications', 'ingestion', 'retention', 'export', 'availability-tests'] as const;

export interface MonitoringReportRateInputV1 {
  meterId: string;
  unit: string;
  minimumQuantity: number;
  maximumQuantity: number;
  /** Exact unit rate in the parent estimate currency. */
  unitRate: string;
  rateAsOfUtc: string;
}

type MonitoringReportCostKindV1 = 'billed-spend' | 'scenario-cost' | 'scenario-savings';

interface MonitoringReportCostBaseV1 {
  id: string;
  component: (typeof MONITORING_REPORT_COST_COMPONENTS)[number];
  window: MonitoringReportWindowV1;
  kind: MonitoringReportCostKindV1;
  actionId?: string;
}

type MonitoringReportAvailableCostV1 = MonitoringReportCostBaseV1 & {
  status: 'available';
  basis: 'billed';
  currencyCode: string;
  minorUnitScale: 0 | 1 | 2 | 3 | 4;
  evidence: MonitoringReportEvidenceRefV1[];
};

export type MonitoringReportCostV1 =
  | (MonitoringReportCostBaseV1 & { status: 'unavailable'; reason: 'missing-billing' | 'missing-rate' | 'missing-quantity' | 'unknown-currency' })
  | (MonitoringReportAvailableCostV1 & {
      kind: 'billed-spend';
      provenance: 'billing-backed';
      attribution: 'direct' | 'shared' | 'unallocated';
      amountMinor: number;
    })
  | (MonitoringReportAvailableCostV1 & {
      kind: 'scenario-cost' | 'scenario-savings';
      provenance: 'retail-derived' | 'estimated';
      aggregation: 'standalone';
      minimumAmountMinor: number;
      maximumAmountMinor: number;
      region: string;
      rates: MonitoringReportRateInputV1[];
      assumptions?: string;
    });

/** Scope-level data used by both the stored evidence and the authorized response. */
export interface MonitoringReportScopeDataV1 {
  baselineVersion: string;
  sources: MonitoringReportSourceCoverageV1[];
  ruleInventory: MonitoringReportRuleInventoryV1[];
  criticalConditions: MonitoringReportConditionCountsV1;
  findings: ReportBoundedRows<MonitoringReportFindingV1>;
  actions: ReportBoundedRows<MonitoringReportActionV1>;
  activity: MonitoringReportAlertActivityV1;
  costs: ReportBoundedRows<MonitoringReportCostV1>;
}

export interface MonitoringReportEvidenceBindingV1 {
  companyId: string;
  scope: MonitoringReportScopeV1;
  artifactGeneration: ArtifactGeneration;
}

/** Versioned engine-produced evidence for one committed subscription generation. */
export interface MonitoringReportEvidenceV1 extends MonitoringReportEvidenceBindingV1 {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  window: MonitoringReportWindowV1;
  report: MonitoringReportScopeDataV1;
}

export type MonitoringReportScopeResultV1 =
  | { state: 'available'; scope: MonitoringReportScopeV1; artifactGeneration: ArtifactGeneration; report: MonitoringReportScopeDataV1 }
  | { state: 'unavailable'; scope: MonitoringReportScopeV1; reason: Exclude<MonitoringReportUnobservedStateV1, 'disabled'> };

/** Results for authorized subscriptions only. The API owns authorization and projection before returning this response. */
export interface MonitoringReportResponseV1 {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  window: MonitoringReportWindowV1;
  results: MonitoringReportScopeResultV1[];
}
