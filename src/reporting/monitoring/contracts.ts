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
  conditions: 300,
  conditionResourceTypes: 20,
  rules: 300,
  ruleTargets: 20,
  ruleActionGroups: 10,
  ruleConditions: 20,
  ruleSettingComparisons: 10,
  metricCriteria: 10,
  metricDimensions: 10,
  metricDimensionValues: 10,
  logTables: 10,
  openAlerts: 100,
  topologyNodes: 400,
  topologyEdges: 1200,
  groupMembers: 100,
  topologyMembers: 1200,
  dataStreams: 12,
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
  /** Resource and subscription diagnostic settings. */
  'diagnostic-settings',
  /** Data collection rule associations and the rules' workspace destinations. */
  'data-collection-associations',
  'change-history',
  'workload-context',
  'billing',
  'pricing',
] as const;

export type MonitoringReportConfigurationSource = (typeof MONITORING_REPORT_CONFIGURATION_SOURCES)[number];
export type MonitoringReportSource = MonitoringReportConfigurationSource | 'alert-instances';

export interface MonitoringReportScope extends ProviderScope {
  providerName: ProviderName.Azure;
}

/** Canonical UTC instants with milliseconds, using a half-open interval. */
export interface MonitoringReportWindow {
  fromInclusive: string;
  throughExclusive: string;
}

export const MONITORING_REPORT_UNOBSERVED_STATES = ['not-collected', 'disabled', 'permission-denied', 'unavailable', 'unsupported'] as const;
export type MonitoringReportUnobservedState = (typeof MONITORING_REPORT_UNOBSERVED_STATES)[number];

export type MonitoringReportObservedCoverage = {
  observedAtUtc: string;
  generationId: string;
  observedWindow?: MonitoringReportWindow;
} & (
  | { state: 'complete'; reason?: never }
  | { state: 'partial'; reason: 'incomplete' | 'truncated' | 'scope-mismatch' }
  | { state: 'stale'; reason: 'previous-observation' }
);

export type MonitoringReportUnobservedCoverage = {
  state: MonitoringReportUnobservedState;
  observedAtUtc?: never;
  generationId?: never;
  observedWindow?: never;
  reason?: never;
};

export interface MonitoringReportSourceCoverage {
  source: MonitoringReportConfigurationSource;
  requestedWindow?: MonitoringReportWindow;
  coverage: MonitoringReportObservedCoverage | MonitoringReportUnobservedCoverage;
}

export const MONITORING_REPORT_RULE_FAMILIES = ['metric-rules', 'log-search-rules', 'activity-log-rules', 'smart-detectors'] as const;

export interface MonitoringReportRuleInventory {
  family: (typeof MONITORING_REPORT_RULE_FAMILIES)[number];
  /** Count within the available inventory, even when the definitions are unavailable. */
  inventoryCount?: number;
  /** Absent when definition detail is unobserved, rather than a zero count. */
  definitions?: { enabled: number; disabled: number; stateUnknown: number };
}

/** Opaque and scoped to the report. The serving application authorizes each evidence lookup. */
export interface MonitoringReportEvidenceRef {
  source: MonitoringReportSource;
  evidenceId: string;
}

export interface MonitoringReportTarget {
  kind: 'subscription' | 'workload' | 'resource';
  id: string;
  label: string;
}

export type MonitoringReportRuleMatch =
  | { state: 'configured-match'; ruleId: string }
  | { state: 'verified-gap'; reason: 'missing-rule' | 'disabled-only' }
  | { state: 'unverified'; reason: 'incomplete-configuration' | 'scope-unresolved' | 'eligibility-unresolved' | 'access-unavailable' };

export interface MonitoringReportTelemetry {
  path: 'configured' | 'missing' | 'unverified' | 'not-required';
  flow: { state: 'observed' | 'not-observed'; observedAtUtc: string } | { state: 'unverified' | 'not-required'; observedAtUtc?: never };
}

export const MONITORING_REPORT_CHANNELS = ['email', 'sms', 'voice', 'push', 'webhook', 'service-desk', 'event-stream', 'automation'] as const;
export type MonitoringReportChannel = (typeof MONITORING_REPORT_CHANNELS)[number];

export interface MonitoringReportRouting {
  state: 'configured' | 'referenced' | 'missing' | 'disabled' | 'unverified';
  suppression: 'suppressed' | 'not-suppressed' | 'unknown';
  /** Authorized destination types only. Unknown channels remain absent. */
  channels?: MonitoringReportChannel[];
  delivery: { state: 'unverified' } | { state: 'verified'; method: 'route-test' | 'condition-to-response-test' | 'receipt'; verifiedAtUtc: string };
}

export interface MonitoringReportResponseContext {
  owner?: string;
  detectionObjectiveSeconds?: number;
  supportHours?: { summary: string; timeZone: string };
  /** Opaque link to a runbook whose access is checked when it is opened. */
  runbookRef?: string;
}

export interface MonitoringReportFinding {
  /** Stable identity for this condition and target within the subscription. */
  id: string;
  conditionId: string;
  title: string;
  target: MonitoringReportTarget;
  criticality: 'critical' | 'non-critical' | 'unknown';
  environment:
    | { value: 'production' | 'non-production' | 'mixed'; source: 'approved-tag' | 'estate-ontology' }
    | { value: 'unknown'; source?: never };
  rule: MonitoringReportRuleMatch;
  telemetry: MonitoringReportTelemetry;
  routing: MonitoringReportRouting;
  responseContext?: MonitoringReportResponseContext;
  evidence: MonitoringReportEvidenceRef[];
}

export interface MonitoringReportConditionCounts {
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

export interface MonitoringReportAction {
  id: string;
  target: MonitoringReportTarget;
  kind: 'verify' | 'add-monitoring' | 'fix-routing' | 'review-alert' | 'tune-alert' | 'remove-alert' | 'optimize-cost';
  /** One is the highest priority. */
  priority: 1 | 2 | 3 | 4 | 5;
  title: string;
  reason: string;
  suggestedOwner?: string;
  verification: string;
  findingId?: string;
  evidence: MonitoringReportEvidenceRef[];
}

export const MONITORING_REPORT_SEVERITIES = ['sev0', 'sev1', 'sev2', 'sev3', 'sev4', 'unknown'] as const;
export type MonitoringReportSeverity = (typeof MONITORING_REPORT_SEVERITIES)[number];

export interface MonitoringReportAlertGroup {
  ruleId: string;
  target: MonitoringReportTarget;
  firedCount: number;
}

export type MonitoringReportChangeAssociation = {
  id: string;
  target: MonitoringReportTarget;
  firedAtUtc: string;
  evidence: MonitoringReportEvidenceRef[];
} & ({ classification: 'correlated'; changeAtUtc: string } | { classification: 'confirmed-expected'; changeAtUtc?: string });

export type MonitoringReportAlertActivity =
  | MonitoringReportUnobservedCoverage
  | (MonitoringReportObservedCoverage & {
      observedWindow: MonitoringReportWindow;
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
      bySeverity: { severity: MonitoringReportSeverity; firedCount: number }[];
      /** Highest fire counts first, with any omissions at the tail. */
      ruleTargetGroups: ReportBoundedRows<MonitoringReportAlertGroup>;
      changeAssociations?: ReportBoundedRows<MonitoringReportChangeAssociation>;
    });

export const MONITORING_REPORT_COST_COMPONENTS = ['alert-rules', 'notifications', 'ingestion', 'retention', 'export', 'availability-tests'] as const;

export interface MonitoringReportRateInput {
  meterId: string;
  unit: string;
  minimumQuantity: number;
  maximumQuantity: number;
  /** Exact unit rate in the parent estimate currency. */
  unitRate: string;
  rateAsOfUtc: string;
}

type MonitoringReportCostKind = 'billed-spend' | 'scenario-cost' | 'scenario-savings';

interface MonitoringReportCostBase {
  id: string;
  component: (typeof MONITORING_REPORT_COST_COMPONENTS)[number];
  window: MonitoringReportWindow;
  kind: MonitoringReportCostKind;
  actionId?: string;
}

type MonitoringReportAvailableCost = MonitoringReportCostBase & {
  status: 'available';
  basis: 'billed';
  currencyCode: string;
  minorUnitScale: 0 | 1 | 2 | 3 | 4;
  evidence: MonitoringReportEvidenceRef[];
};

export type MonitoringReportCost =
  | (MonitoringReportCostBase & { status: 'unavailable'; reason: 'missing-billing' | 'missing-rate' | 'missing-quantity' | 'unknown-currency' })
  | (MonitoringReportAvailableCost & {
      kind: 'billed-spend';
      provenance: 'billing-backed';
      attribution: 'direct' | 'shared' | 'unallocated';
      amountMinor: number;
    })
  | (MonitoringReportAvailableCost & {
      kind: 'scenario-cost' | 'scenario-savings';
      provenance: 'retail-derived' | 'estimated';
      aggregation: 'standalone';
      minimumAmountMinor: number;
      maximumAmountMinor: number;
      region: string;
      rates: MonitoringReportRateInput[];
      assumptions?: string;
    });

export type MonitoringReportRuleFamily = (typeof MONITORING_REPORT_RULE_FAMILIES)[number];

export const MONITORING_REPORT_COMPARISON_OPERATORS = ['gt', 'ge', 'lt', 'le', 'eq', 'ne', 'gt-or-lt'] as const;

export interface MonitoringReportMetricDimension {
  name: string;
  operator: 'include' | 'exclude';
  /** Display-safe values only. Withheld values contribute to the omitted count. */
  values: ReportBoundedRows<string>;
}

export interface MonitoringReportMetricCriterion {
  metricName: string;
  metricNamespace?: string;
  aggregation?: string;
  operator?: (typeof MONITORING_REPORT_COMPARISON_OPERATORS)[number];
  threshold?: { type: 'static'; value: number } | { type: 'dynamic'; sensitivity: 'low' | 'medium' | 'high' };
  failingPeriods?: { violations: number; periods: number };
  dimensions?: ReportBoundedRows<MonitoringReportMetricDimension>;
}

/** A display-safe signal summary. Query text, payloads and receiver details have no fields. */
export type MonitoringReportRuleSignal =
  | {
      kind: 'metric';
      /** The metric conditions Azure evaluates together. */
      criteria: ReportBoundedRows<MonitoringReportMetricCriterion>;
      windowSeconds?: number;
      frequencySeconds?: number;
    }
  | {
      kind: 'log-search';
      /** Log table names referenced by the query, never the query itself. */
      tables: string[];
      windowSeconds?: number;
      frequencySeconds?: number;
      failingPeriods?: { violations: number; periods: number };
    }
  | {
      kind: 'activity-log';
      category: string;
      /** Service Health incident type filter when the rule specifies one. */
      incidentType?: string;
    }
  | { kind: 'smart-detector'; detector: string };

/** Where a rule applies. Resource lists are bounded and count what they omit. */
export type MonitoringReportRuleScope =
  | { kind: 'resources'; targets: MonitoringReportTarget[]; omittedTargetCount: number }
  | { kind: 'resource-group' | 'subscription' | 'workspace'; target: MonitoringReportTarget }
  | { kind: 'unknown' };

export const MONITORING_REPORT_COMPARED_SETTINGS = [
  'threshold-type',
  'threshold',
  'sensitivity',
  'operator',
  'aggregation',
  'window',
  'frequency',
  'failing-periods',
  'severity',
] as const;

/** Structured difference from the baseline reference for one matched condition. */
export interface MonitoringReportSettingComparison {
  conditionId: string;
  managedBy: 'customer' | 'amba';
  rows: { setting: (typeof MONITORING_REPORT_COMPARED_SETTINGS)[number]; current: string; reference: string }[];
}

/** One collected rule, including disabled and inventory-only records and rules that match no condition. */
export interface MonitoringReportRule {
  /** The same opaque identity used by findings and alert groups. */
  id: string;
  name: string;
  family: MonitoringReportRuleFamily;
  state: 'enabled' | 'disabled' | 'unknown';
  /** `inventory-only` records establish existence only. */
  detail: 'definition' | 'inventory-only';
  severity?: MonitoringReportSeverity;
  signal?: MonitoringReportRuleSignal;
  scope: MonitoringReportRuleScope;
  /** Opaque action group identities. Matching topology nodes carry their labels and channels. */
  actionGroupIds: string[];
  /** Matched baseline condition identities, bounded by the rule condition limit. */
  matchedConditionIds: string[];
  settingComparisons?: MonitoringReportSettingComparison[];
  /** Absent when alert history is unobserved. Counts cover the report window. */
  activity?: { firedCount: number; openCount: number };
  evidence: MonitoringReportEvidenceRef[];
}

/**
 * One baseline condition assessed for this subscription: what it detects, why it matters and the
 * recommended rule. Findings, rule matches and setting comparisons reference it by `id`.
 */
export interface MonitoringReportCondition {
  /** The condition identity used by findings and rules. */
  id: string;
  title: string;
  family: MonitoringReportRuleFamily;
  /** Resource types the condition applies to, or the subscription for activity log and health signals. */
  appliesTo: { kind: 'resource-types'; resourceTypes: string[] } | { kind: 'subscription' };
  /** The failure or degradation the condition detects. */
  detects: string;
  /** Why it matters: the impact when this goes undetected. */
  importance: string;
  /** Baseline criticality before workload context. Findings carry the resolved criticality. */
  defaultCriticality: 'critical' | 'non-critical';
  defaultSeverity: Exclude<MonitoringReportSeverity, 'unknown'>;
  /** The recommended rule signal, using the same display-safe summary as collected rules. */
  recommended?: MonitoringReportRuleSignal;
  /** Catalogue entry the condition comes from, within the report's baseline version. */
  reference: { catalog: 'amba' | 'spotto'; id: string };
}

export interface MonitoringReportOpenAlert {
  id: string;
  /** Absent when the instance could not be joined to a collected rule. */
  ruleId?: string;
  ruleName: string;
  target: MonitoringReportTarget;
  severity: MonitoringReportSeverity;
  startedAtUtc: string;
  lastChangedAtUtc?: string;
  condition: 'fired' | 'resolved' | 'unknown';
  response: 'new' | 'acknowledged' | 'closed' | 'unknown';
  /** Azure can leave stateless events fired. Statefulness may be unknown when a rule cannot be resolved. */
  statefulness: 'stateful' | 'stateless' | 'unknown';
}

export type MonitoringReportObservedOpenAlerts = MonitoringReportObservedCoverage & {
  observedWindow: MonitoringReportWindow;
  /** Counts describe the observed instances. For partial reads the total across the requested window may be unknown. */
  alerts: ReportBoundedRows<MonitoringReportOpenAlert>;
};

export type MonitoringReportOpenAlerts = MonitoringReportUnobservedCoverage | MonitoringReportObservedOpenAlerts;

export const MONITORING_REPORT_TOPOLOGY_NODE_KINDS = [
  'subscription',
  'resource',
  /** Resources of one type with the same evidence-qualified path. */
  'resource-group',
  'telemetry-component',
  'workspace',
  'data-collection-rule',
  'diagnostic-destination',
  'alert-rule',
  'action-group',
] as const;

export const MONITORING_REPORT_PATH_STATES = [
  'monitored',
  'logs-without-rule',
  'signal-without-rule',
  'rule-without-route',
  'no-telemetry',
  'unknown',
] as const;

export const MONITORING_REPORT_TOPOLOGY_EDGE_KINDS = [
  'sends-telemetry',
  'sends-logs',
  'collected-by',
  'stores-in',
  'watches',
  'queries',
  'notifies',
] as const;

/** Azure Monitor agents on a machine. `log-analytics-agent` is the retired agent; `both` is a migration in progress. */
export const MONITORING_REPORT_MACHINE_AGENTS = ['azure-monitor-agent', 'log-analytics-agent', 'both', 'none'] as const;
export type MonitoringReportMachineAgent = (typeof MONITORING_REPORT_MACHINE_AGENTS)[number];

export type MonitoringReportTopologyNodeKind = (typeof MONITORING_REPORT_TOPOLOGY_NODE_KINDS)[number];
export type MonitoringReportTopologyEdgeKind = (typeof MONITORING_REPORT_TOPOLOGY_EDGE_KINDS)[number];

export type MonitoringReportTopologyRouting =
  | { state: 'configured'; channels: [MonitoringReportChannel, ...MonitoringReportChannel[]] }
  | { state: 'disabled'; channels?: MonitoringReportChannel[] }
  | { state: 'referenced' | 'unverified'; channels?: never };

export type MonitoringReportTopologyNode = {
  /** Resource and subscription nodes reuse the report target ID for that entity. */
  id: string;
  label: string;
} & (
  | { kind: 'subscription' }
  | {
      kind: 'resource';
      resourceType?: string;
      pathState: (typeof MONITORING_REPORT_PATH_STATES)[number];
      /** Machines only. Absent when the machine's extensions were not read. */
      monitoringAgent?: MonitoringReportMachineAgent;
    }
  | {
      kind: 'resource-group';
      resourceType: string;
      pathState: (typeof MONITORING_REPORT_PATH_STATES)[number];
      /** Shared by every member, like the path. */
      monitoringAgent?: MonitoringReportMachineAgent;
      /** Retained members use their individual report target IDs and share this group's edges. */
      members: ReportBoundedRows<MonitoringReportTarget & { kind: 'resource' }>;
    }
  | { kind: 'telemetry-component' | 'workspace' | 'data-collection-rule'; resourceType?: string }
  | { kind: 'alert-rule'; ruleId?: string }
  | { kind: 'action-group'; routing: MonitoringReportTopologyRouting }
  | { kind: 'diagnostic-destination'; resourceType?: string; destinationKind: 'storage' | 'event-hub' | 'partner' }
);

export interface MonitoringReportTopologyEdge {
  id: string;
  kind: MonitoringReportTopologyEdgeKind;
  from: string;
  to: string;
  /** Configured from a definition, observed from attributed recent data, or inferred from a documented rule. */
  evidence: 'configured' | 'observed' | 'inferred';
  source: MonitoringReportConfigurationSource;
  /** `sends-logs`: enabled log category count, and whether metrics are exported. */
  logCategoryCount?: number;
  metrics?: boolean;
  /** `collected-by` and `stores-in` from a data collection rule: stream families. */
  streams?: string[];
}

/** Edges reference nodes in the same topology. One link can carry distinct configured and observed evidence rows. */
export interface MonitoringReportTopology {
  nodes: ReportBoundedRows<MonitoringReportTopologyNode>;
  edges: ReportBoundedRows<MonitoringReportTopologyEdge>;
}

/** Scope-level data used by both the stored evidence and the authorized response. */
export interface MonitoringReportScopeData {
  baselineVersion: string;
  sources: MonitoringReportSourceCoverage[];
  ruleInventory: MonitoringReportRuleInventory[];
  criticalConditions: MonitoringReportConditionCounts;
  findings: ReportBoundedRows<MonitoringReportFinding>;
  actions: ReportBoundedRows<MonitoringReportAction>;
  activity: MonitoringReportAlertActivity;
  costs: ReportBoundedRows<MonitoringReportCost>;
  /** Optional: the baseline conditions assessed in this report. */
  conditions?: ReportBoundedRows<MonitoringReportCondition>;
  /** Optional: every collected rule. */
  rules?: ReportBoundedRows<MonitoringReportRule>;
  /** Optional: firing conditions and alerts awaiting a response, from the same scan read as activity. */
  openAlerts?: MonitoringReportOpenAlerts;
  /** Optional: the monitoring map. */
  topology?: MonitoringReportTopology;
}

export interface MonitoringReportEvidenceBinding {
  companyId: string;
  scope: MonitoringReportScope;
  artifactGeneration: ArtifactGeneration;
}

/** Versioned engine-produced evidence for one committed subscription generation. */
export interface MonitoringReportEvidence extends MonitoringReportEvidenceBinding {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  window: MonitoringReportWindow;
  report: MonitoringReportScopeData;
  /** Storage only. Owning scopes for retained nodes resolved in other subscriptions. Authorize before exposing their details. */
  externalTopologyScopes?: { nodeId: string; scope: MonitoringReportScope }[];
}

export type MonitoringReportScopeResult =
  | { state: 'available'; scope: MonitoringReportScope; artifactGeneration: ArtifactGeneration; report: MonitoringReportScopeData }
  | { state: 'unavailable'; scope: MonitoringReportScope; reason: Exclude<MonitoringReportUnobservedState, 'disabled'> };

export type MonitoringLiveOpenAlertsFallbackReason = 'permission-denied' | 'unavailable' | 'throttled';

/** Open alerts for one authorized subscription, with the requested window and the result of the live or fallback read. */
export type MonitoringLiveOpenAlertsResponse = {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  scope: MonitoringReportScope;
  window: MonitoringReportWindow;
} & (
  | { origin: 'live'; fallbackReason?: never; openAlerts: Exclude<MonitoringReportObservedOpenAlerts, { state: 'stale' }> }
  | { origin: 'scan'; fallbackReason: MonitoringLiveOpenAlertsFallbackReason; openAlerts: MonitoringReportObservedOpenAlerts }
  | { origin: 'unavailable'; fallbackReason: MonitoringLiveOpenAlertsFallbackReason; openAlerts: MonitoringReportUnobservedCoverage }
);

/** Results for authorized subscriptions only. The API owns authorization and projection before returning this response. */
export interface MonitoringReportResponse {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  window: MonitoringReportWindow;
  results: MonitoringReportScopeResult[];
}
