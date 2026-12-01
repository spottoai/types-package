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
export type MonitoringReportChannelV1 = (typeof MONITORING_REPORT_CHANNELS)[number];

export interface MonitoringReportRoutingV1 {
  state: 'configured' | 'referenced' | 'missing' | 'disabled' | 'unverified';
  suppression: 'suppressed' | 'not-suppressed' | 'unknown';
  /** Authorized destination types only. Unknown channels remain absent. */
  channels?: MonitoringReportChannelV1[];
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

export type MonitoringReportRuleFamilyV1 = (typeof MONITORING_REPORT_RULE_FAMILIES)[number];

export const MONITORING_REPORT_COMPARISON_OPERATORS = ['gt', 'ge', 'lt', 'le', 'eq', 'ne'] as const;

export interface MonitoringReportMetricDimensionV1 {
  name: string;
  operator: 'include' | 'exclude';
  /** Display-safe values only. Withheld values contribute to the omitted count. */
  values: ReportBoundedRows<string>;
}

export interface MonitoringReportMetricCriterionV1 {
  metricName: string;
  metricNamespace?: string;
  aggregation?: string;
  operator?: (typeof MONITORING_REPORT_COMPARISON_OPERATORS)[number];
  threshold?: { type: 'static'; value: number } | { type: 'dynamic'; sensitivity: 'low' | 'medium' | 'high' };
  failingPeriods?: { violations: number; periods: number };
  dimensions?: ReportBoundedRows<MonitoringReportMetricDimensionV1>;
}

/** A display-safe signal summary. Query text, payloads and receiver details have no fields. */
export type MonitoringReportRuleSignalV1 =
  | {
      kind: 'metric';
      /** The metric conditions Azure evaluates together. */
      criteria: ReportBoundedRows<MonitoringReportMetricCriterionV1>;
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
  | { kind: 'activity-log'; category: string }
  | { kind: 'smart-detector'; detector: string };

/** Where a rule applies. Resource lists are bounded and count what they omit. */
export type MonitoringReportRuleScopeV1 =
  | { kind: 'resources'; targets: MonitoringReportTargetV1[]; omittedTargetCount: number }
  | { kind: 'resource-group' | 'subscription' | 'workspace'; target: MonitoringReportTargetV1 }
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
export interface MonitoringReportSettingComparisonV1 {
  conditionId: string;
  managedBy: 'customer' | 'amba';
  rows: { setting: (typeof MONITORING_REPORT_COMPARED_SETTINGS)[number]; current: string; reference: string }[];
}

/** One collected rule, including disabled and inventory-only records and rules that match no condition. */
export interface MonitoringReportRuleV1 {
  /** The same opaque identity used by findings and alert groups. */
  id: string;
  name: string;
  family: MonitoringReportRuleFamilyV1;
  state: 'enabled' | 'disabled' | 'unknown';
  /** `inventory-only` records establish existence only. */
  detail: 'definition' | 'inventory-only';
  severity?: MonitoringReportSeverityV1;
  signal?: MonitoringReportRuleSignalV1;
  scope: MonitoringReportRuleScopeV1;
  /** Opaque action group identities. Matching topology nodes carry their labels and channels. */
  actionGroupIds: string[];
  /** Matched baseline condition identities, bounded by the rule condition limit. */
  matchedConditionIds: string[];
  settingComparisons?: MonitoringReportSettingComparisonV1[];
  /** Absent when alert history is unobserved. Counts cover the report window. */
  activity?: { firedCount: number; openCount: number };
  evidence: MonitoringReportEvidenceRefV1[];
}

export interface MonitoringReportOpenAlertV1 {
  id: string;
  /** Absent when the instance could not be joined to a collected rule. */
  ruleId?: string;
  ruleName: string;
  target: MonitoringReportTargetV1;
  severity: MonitoringReportSeverityV1;
  startedAtUtc: string;
  lastChangedAtUtc?: string;
  condition: 'fired' | 'resolved' | 'unknown';
  response: 'new' | 'acknowledged' | 'closed' | 'unknown';
  /** Azure can leave stateless events fired. Statefulness may be unknown when a rule cannot be resolved. */
  statefulness: 'stateful' | 'stateless' | 'unknown';
}

export type MonitoringReportObservedOpenAlertsV1 = MonitoringReportObservedCoverageV1 & {
  observedWindow: MonitoringReportWindowV1;
  /** Counts describe the observed instances. For partial reads the total across the requested window may be unknown. */
  alerts: ReportBoundedRows<MonitoringReportOpenAlertV1>;
};

export type MonitoringReportOpenAlertsV1 = MonitoringReportUnobservedCoverageV1 | MonitoringReportObservedOpenAlertsV1;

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
export type MonitoringReportMachineAgentV1 = (typeof MONITORING_REPORT_MACHINE_AGENTS)[number];

export type MonitoringReportTopologyNodeKindV1 = (typeof MONITORING_REPORT_TOPOLOGY_NODE_KINDS)[number];
export type MonitoringReportTopologyEdgeKindV1 = (typeof MONITORING_REPORT_TOPOLOGY_EDGE_KINDS)[number];

export type MonitoringReportTopologyRoutingV1 =
  | { state: 'configured'; channels: [MonitoringReportChannelV1, ...MonitoringReportChannelV1[]] }
  | { state: 'disabled'; channels?: MonitoringReportChannelV1[] }
  | { state: 'referenced' | 'unverified'; channels?: never };

export type MonitoringReportTopologyNodeV1 = {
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
      monitoringAgent?: MonitoringReportMachineAgentV1;
    }
  | {
      kind: 'resource-group';
      resourceType: string;
      pathState: (typeof MONITORING_REPORT_PATH_STATES)[number];
      /** Shared by every member, like the path. */
      monitoringAgent?: MonitoringReportMachineAgentV1;
      /** Retained members use their individual report target IDs and share this group's edges. */
      members: ReportBoundedRows<MonitoringReportTargetV1 & { kind: 'resource' }>;
    }
  | { kind: 'telemetry-component' | 'workspace' | 'data-collection-rule'; resourceType?: string }
  | { kind: 'alert-rule'; ruleId?: string }
  | { kind: 'action-group'; routing: MonitoringReportTopologyRoutingV1 }
  | { kind: 'diagnostic-destination'; resourceType?: string; destinationKind: 'storage' | 'event-hub' | 'partner' }
);

export interface MonitoringReportTopologyEdgeV1 {
  id: string;
  kind: MonitoringReportTopologyEdgeKindV1;
  from: string;
  to: string;
  /** Configured from a definition, observed from attributed recent data, or inferred from a documented rule. */
  evidence: 'configured' | 'observed' | 'inferred';
  source: MonitoringReportConfigurationSourceV1;
  /** `sends-logs`: enabled log category count, and whether metrics are exported. */
  logCategoryCount?: number;
  metrics?: boolean;
  /** `collected-by` and `stores-in` from a data collection rule: stream families. */
  streams?: string[];
}

/** Edges reference nodes in the same topology. One link can carry distinct configured and observed evidence rows. */
export interface MonitoringReportTopologyV1 {
  nodes: ReportBoundedRows<MonitoringReportTopologyNodeV1>;
  edges: ReportBoundedRows<MonitoringReportTopologyEdgeV1>;
}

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
  /** Optional: every collected rule. */
  rules?: ReportBoundedRows<MonitoringReportRuleV1>;
  /** Optional: firing conditions and alerts awaiting a response, from the same scan read as activity. */
  openAlerts?: MonitoringReportOpenAlertsV1;
  /** Optional: the monitoring map. */
  topology?: MonitoringReportTopologyV1;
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
  /** Storage only. Owning scopes for retained nodes resolved in other subscriptions. Authorize before exposing their details. */
  externalTopologyScopes?: { nodeId: string; scope: MonitoringReportScopeV1 }[];
}

export type MonitoringReportScopeResultV1 =
  | { state: 'available'; scope: MonitoringReportScopeV1; artifactGeneration: ArtifactGeneration; report: MonitoringReportScopeDataV1 }
  | { state: 'unavailable'; scope: MonitoringReportScopeV1; reason: Exclude<MonitoringReportUnobservedStateV1, 'disabled'> };

export type MonitoringLiveOpenAlertsFallbackReasonV1 = 'permission-denied' | 'unavailable' | 'throttled';

/** Open alerts for one authorized subscription, with the requested window and the result of the live or fallback read. */
export type MonitoringLiveOpenAlertsResponseV1 = {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  scope: MonitoringReportScopeV1;
  window: MonitoringReportWindowV1;
} & (
  | { origin: 'live'; fallbackReason?: never; openAlerts: Exclude<MonitoringReportObservedOpenAlertsV1, { state: 'stale' }> }
  | { origin: 'scan'; fallbackReason: MonitoringLiveOpenAlertsFallbackReasonV1; openAlerts: MonitoringReportObservedOpenAlertsV1 }
  | { origin: 'unavailable'; fallbackReason: MonitoringLiveOpenAlertsFallbackReasonV1; openAlerts: MonitoringReportUnobservedCoverageV1 }
);

/** Results for authorized subscriptions only. The API owns authorization and projection before returning this response. */
export interface MonitoringReportResponseV1 {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  window: MonitoringReportWindowV1;
  results: MonitoringReportScopeResultV1[];
}
