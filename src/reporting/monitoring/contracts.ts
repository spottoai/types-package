import type { ArtifactGeneration } from '../../common/artifactGeneration';
import type { ReportBoundedRows } from '../../common/boundedRows';
import type { ProviderName, ProviderScope } from '../../common/provider';
import type {
  MonitoringLoggingBlueprint,
  MonitoringLoggingDesignCheck,
  MonitoringLoggingDesignScore,
  MonitoringLoggingDuplicateCollection,
  MonitoringLoggingRegion,
  MonitoringLoggingRoute,
  MonitoringLoggingSaving,
  MonitoringLoggingSpend,
  MonitoringLoggingWave,
} from './loggingDesign';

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
  ruleQualityFindings: 10,
  relatedQualityRules: 10,
  metricCriteria: 10,
  metricDimensions: 10,
  metricDimensionValues: 10,
  logTables: 10,
  logCriteria: 10,
  openAlerts: 100,
  topologyNodes: 400,
  topologyEdges: 1200,
  groupMembers: 100,
  topologyMembers: 1200,
  dataStreams: 12,
  actionGroupReceivers: 50,
  workspaceTables: 50,
  workspaceIngestionDays: 31,
  architectureWorkspaces: 100,
  workspaceArchitectureActions: 25,
  workspaceSourceGroups: 20,
  workspaceArchitectureLinks: 20,
  traceSeverityDays: 7,
  topologyDetailRows: 2000,
  processingRules: 100,
  processingRuleRecurrences: 16,
  dataCollectionInputs: 30,
  eventChannels: 30,
  coverageResources: 500,
  priorityProofs: 500,
  previousActionIds: 4,
  externalServices: 24,
  externalEvidenceKinds: 10,
  rowExternalServices: 4,
  unknownCauses: 50,
  /** Secondary and platform-health rule IDs on one row. Producers keep the rules that reach the most resources. */
  rowRuleIds: 100,
} as const;

export const MONITORING_REPORT_CONFIGURATION_SOURCES = [
  'inventory',
  'metric-rules',
  'log-search-rules',
  'activity-log-rules',
  'smart-detectors',
  /** Azure Monitor managed Prometheus rule groups. */
  'prometheus-rule-groups',
  'action-groups',
  'processing-rules',
  'availability-tests',
  'telemetry',
  /** Resource and subscription diagnostic settings. */
  'diagnostic-settings',
  /** Data collection rule associations and the rules' workspace destinations. */
  'data-collection-associations',
  /** Provider evidence that a monitoring service outside Azure Monitor receives telemetry. */
  'external-monitoring',
  'change-history',
  'workload-context',
  'billing',
  'pricing',
] as const;

export const AWS_MONITORING_REPORT_RULE_FAMILIES = ['metric-rules', 'composite-alarms'] as const;
export const AWS_MONITORING_REPORT_CONFIGURATION_SOURCES = [
  'inventory',
  ...AWS_MONITORING_REPORT_RULE_FAMILIES,
  'sns-topics',
  'log-groups',
  'telemetry',
  'change-history',
  'workload-context',
  'billing',
  'pricing',
] as const;

/** Existing Azure configuration vocabulary used by Azure consumers and label maps. */
export type MonitoringReportConfigurationSource = (typeof MONITORING_REPORT_CONFIGURATION_SOURCES)[number];
export type AwsMonitoringReportConfigurationSource = (typeof AWS_MONITORING_REPORT_CONFIGURATION_SOURCES)[number];
export type MonitoringReportSource = MonitoringReportSourceCoverage['source'] | 'alert-instances' | 'alarm-history';

export interface MonitoringReportScope<Provider extends ProviderName = ProviderName> extends ProviderScope {
  providerName: Provider;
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
  source: MonitoringReportConfigurationSource | AwsMonitoringReportConfigurationSource;
  requestedWindow?: MonitoringReportWindow;
  coverage: MonitoringReportObservedCoverage | MonitoringReportUnobservedCoverage;
  collection?: MonitoringReportSourceCollection;
}

export type MonitoringReportSourceCollection =
  | {
      kind: 'diagnostic-settings';
      inventoryResourceCount: number;
      eligibleResourceCount: number;
      skippedAtCap: number;
      skippedAtDeadline: number;
      timedOut: number;
      /**
       * Eligible resources by their current diagnostic settings read: settings that send log categories, none that
       * do, and no read within the engine's maximum age. Present together and add up to `eligibleResourceCount`.
       */
      sendsLogsCount?: number;
      noLogsCount?: number;
      notReadCount?: number;
      /** Current reads kept from earlier scans. */
      carriedForwardCount?: number;
      /** The oldest current read the counts use. */
      oldestReadAtUtc?: string;
    }
  | { kind: 'heartbeat-workspaces'; skippedAtCap: number; skippedAtDeadline: number; timedOut: number };

/** Rule families every Azure scan collects. Consumers use this list for completeness, so it does not grow. */
export const MONITORING_REPORT_RULE_FAMILIES = ['metric-rules', 'log-search-rules', 'activity-log-rules', 'smart-detectors'] as const;
/** Azure Monitor managed Prometheus rule groups: collected when available, never required for completeness. */
export const MONITORING_REPORT_PROMETHEUS_RULE_FAMILY = 'prometheus-rule-groups' as const;
export const MONITORING_REPORT_OPTIONAL_RULE_FAMILIES = [MONITORING_REPORT_PROMETHEUS_RULE_FAMILY] as const;

export interface MonitoringReportRuleInventory {
  family: MonitoringReportRuleFamily;
  /** Count within the available inventory, even when the definitions are unavailable. */
  inventoryCount?: number;
  /** Absent when definition detail is unobserved, rather than a zero count. */
  definitions?: { enabled: number; disabled: number; stateUnknown: number } & (
    | {
        /** Enabled definitions with a verified empty direct action group list, before display limits. */
        enabledWithoutActionGroup: number;
        /** Enabled definitions whose direct action group references could not be determined. */
        enabledWithUnknownActionGroups: number;
      }
    | { enabledWithoutActionGroup?: never; enabledWithUnknownActionGroups?: never }
  );
}

export interface MonitoringReportResponseReadiness {
  /** Mutually exclusive effective routing outcomes for all observed enabled definitions. Use rule source coverage to qualify the total. */
  enabledRules: {
    totalCount: number;
    configured: number;
    verifiedGaps: number;
    suppressed: number;
    unverified: number;
    /** Subset of configured routes supported by a delivery test or receipt. */
    deliveryVerified?: number;
  };
}

export const MONITORING_REPORT_EFFECTIVE_ROUTING_GAP_REASONS = [
  'no-action-group',
  'action-group-not-found',
  'action-group-disabled',
  'action-group-no-receivers',
  'no-effective-route',
] as const;

export const MONITORING_REPORT_EFFECTIVE_ROUTING_UNVERIFIED_REASONS = [
  'outside-authorized-scope',
  'cross-subscription-action-group',
  'action-group-unreadable',
  'rule-scope-unverified',
  'processing-rules-unverified',
  'mixed-target-outcomes',
] as const;

/** Routing assessment for an enabled Azure rule, including applicable alert processing rules. */
export type MonitoringReportEffectiveRouting =
  | { state: 'configured' }
  | { state: 'suppressed' }
  | { state: 'verified-gap'; reason: (typeof MONITORING_REPORT_EFFECTIVE_ROUTING_GAP_REASONS)[number] }
  | { state: 'unverified'; reason: (typeof MONITORING_REPORT_EFFECTIVE_ROUTING_UNVERIFIED_REASONS)[number] };

/** Opaque and scoped to the report. The serving application authorizes each evidence lookup. */
export interface MonitoringReportEvidenceRef {
  source: MonitoringReportSource;
  evidenceId: string;
}

export interface MonitoringReportTarget {
  kind: 'subscription' | 'account' | 'workload' | 'resource';
  id: string;
  label: string;
}

export type MonitoringReportRuleMatch =
  | { state: 'configured-match'; ruleId: string }
  | { state: 'verified-gap'; reason: 'missing-rule' | 'disabled-only' }
  | {
      state: 'unverified';
      reason: 'incomplete-configuration' | 'scope-unresolved' | 'eligibility-unresolved' | 'access-unavailable';
      blockers?: MonitoringReportVerificationBlocker[];
    };

export const MONITORING_REPORT_VERIFICATION_BLOCKERS = [
  'rule-definitions-incomplete',
  'metric-criteria-or-scope-unproven',
  'resource-health-criteria-or-scope-unproven',
  'log-query-unavailable',
  'log-target-types-unproven',
  'log-resource-identity-unproven',
  'log-cross-resource-query',
  'log-query-unsupported',
  'log-signal-or-telemetry-unproven',
] as const;
export type MonitoringReportVerificationBlocker = (typeof MONITORING_REPORT_VERIFICATION_BLOCKERS)[number];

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
  /** Processing rules proved applicable to this route evaluation. */
  processingRuleIds?: ReportBoundedRows<string>;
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
    | {
        value: 'production' | 'non-production' | 'mixed';
        source: 'approved-tag' | 'estate-ontology' | 'inherited-resource' | 'inherited-resource-group' | 'subscription' | 'spotto-tag-rule';
      }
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

export const MONITORING_REPORT_POSTURE_POLICY = {
  version: 'azure-monitoring-posture-v1',
  windowDays: 30,
  reviewFireCount: 10,
} as const;

export const AWS_MONITORING_REPORT_POSTURE_POLICY = {
  ...MONITORING_REPORT_POSTURE_POLICY,
  version: 'aws-monitoring-posture-v1',
} as const;

export type MonitoringReportPosturePolicy = typeof MONITORING_REPORT_POSTURE_POLICY | typeof AWS_MONITORING_REPORT_POSTURE_POLICY;

export interface MonitoringReportPostureInputs {
  coverage: {
    assessedCritical: number;
    covered: number;
    gaps: number;
    unverified: number;
    unknownCriticality: number;
    deliveryTested: number;
  };
  burden: {
    scopeCount: number;
    observedScopeCount: number;
    completeWindowScopeCount: number;
    groupableWindowScopeCount: number;
    observedFireCount: number;
    busiestCompleteWindowGroupFireCount: number;
    ungroupedFireCount: number;
  };
}

export interface MonitoringReportPosture extends MonitoringReportPostureInputs {
  policy: MonitoringReportPosturePolicy;
  coverageAxis: 'limited' | 'adequate' | 'unplaced';
  burdenAxis: 'high' | 'below-review-threshold' | 'unplaced';
  position: 'firefighting' | 'noisy' | 'dark' | 'healthy' | 'unplaced';
}

export const MONITORING_REPORT_ACTION_REASON_CODES = [
  'workspace-cap-reached',
  'workspace-cap-recurrence',
  'notification-suppressed',
  'no-action-group',
  'action-group-unreadable',
  'availability-test-unverified',
  'availability-rules-unverified',
  'availability-alert-missing',
  'availability-alert-disabled',
  'availability-route-missing',
  'availability-route-suppressed',
  'availability-route-unverified',
] as const;
export type MonitoringReportActionReasonCode = (typeof MONITORING_REPORT_ACTION_REASON_CODES)[number];

export interface MonitoringReportAction {
  id: string;
  /** Equivalent historical IDs for existing tracked work. */
  previousIds?: string[];
  target: MonitoringReportTarget;
  kind: 'verify' | 'add-monitoring' | 'fix-routing' | 'review-alert' | 'tune-alert' | 'remove-alert' | 'optimize-cost';
  /** One is the highest priority. */
  priority: 1 | 2 | 3 | 4 | 5;
  title: string;
  reason: string;
  /** Structured reason linked to the action's evidence. The text remains available for legacy consumers. */
  reasonCode?: MonitoringReportActionReasonCode;
  suggestedOwner?: string;
  verification: string;
  findingId?: string;
  /** The reviewed alert definition for a resource-specific golden-signal improvement. */
  recommendedConditionId?: string;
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
      /** Distinct matched rule identities across all observed firings, before display limits. */
      firedRuleCount?: number;
      unmatchedRuleCount: number;
      /** Fires without a resolved rule or target. These cannot establish a quiet rule-and-target population. */
      ungroupedFireCount: number;
      /** Absent when the source cannot substantiate these counts. Active conditions exclude stateless events. */
      activeConditionCount?: number;
      openResponseCount?: number;
      knownSuppressedCount?: number;
      /** Fires whose suppression status was observed, including fires explicitly marked unsuppressed. */
      suppressionObservedCount?: number;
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

export type MonitoringReportRuleFamily =
  | (typeof MONITORING_REPORT_RULE_FAMILIES)[number]
  | (typeof MONITORING_REPORT_OPTIONAL_RULE_FAMILIES)[number]
  | (typeof AWS_MONITORING_REPORT_RULE_FAMILIES)[number];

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

export const MONITORING_REPORT_LOG_AGGREGATIONS = ['count', 'average', 'minimum', 'maximum', 'total'] as const;

export interface MonitoringReportLogCriterion {
  aggregation?: (typeof MONITORING_REPORT_LOG_AGGREGATIONS)[number];
  measureColumn?: string;
  operator?: (typeof MONITORING_REPORT_COMPARISON_OPERATORS)[number];
  threshold?: number;
  failingPeriods?: { violations: number; periods: number };
  /** Log dimension values can contain identifiers or sensitive literals. Report the names and counts. */
  dimensions?: ReportBoundedRows<{ name: string; operator: 'include' | 'exclude'; valueCount: number }>;
}

/** A display-safe signal summary. Query text, payloads and receiver details have no fields. */
export type MonitoringReportRuleSignal =
  | {
      kind: 'metric';
      /** The metric conditions the rule evaluates together. */
      criteria: ReportBoundedRows<MonitoringReportMetricCriterion>;
      windowSeconds?: number;
      frequencySeconds?: number;
    }
  | {
      kind: 'log-search';
      /** Log table names referenced by the query, never the query itself. */
      tables: string[];
      criteria?: ReportBoundedRows<MonitoringReportLogCriterion>;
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
  | { kind: 'smart-detector'; detector: string }
  | {
      kind: 'prometheus';
      /** Enabled alerting rules in the group. Recording rules produce series and never alert. */
      alertRuleCount: number;
      recordingRuleCount?: number;
      /** The group narrows its Azure Monitor workspace to one cluster. */
      clusterScoped: boolean;
      intervalSeconds?: number;
    };

/** Where a rule applies. Resource lists are bounded and count what they omit. */
export type MonitoringReportRuleScope =
  | { kind: 'resources'; targets: MonitoringReportTarget[]; omittedTargetCount: number }
  | { kind: 'resource-group' | 'subscription' | 'account' | 'workspace'; target: MonitoringReportTarget }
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

export const MONITORING_REPORT_LOG_QUERY_REVIEW_KINDS = [
  'log-query-wildcard-search',
  'log-query-no-explicit-time-filter',
  'log-query-unaggregated-any-match',
  'log-query-tables-unverified',
] as const;

/** An evidenced review candidate. It does not change a rule or its coverage classification. */
export type MonitoringReportRuleQualityFinding = { reason: string } & (
  | { kind: 'static-threshold-review'; conditionId: string }
  | { kind: 'baseline-timing-review'; conditionId: string; settings: ('window' | 'frequency')[] }
  | { kind: 'frequency-exceeds-window'; frequencySeconds: number; windowSeconds: number }
  | { kind: (typeof MONITORING_REPORT_LOG_QUERY_REVIEW_KINDS)[number]; affectedCriteriaCount: number }
  | { kind: 'automatic-resolution-disabled' }
  | { kind: 'duplicate-detection'; relatedRuleIds: ReportBoundedRows<string> }
  | { kind: 'low-severity-interruptive-route'; severity: 'sev3' | 'sev4'; channels: ('sms' | 'voice')[] }
  | { kind: 'mostly-short-lived'; firedCount: number; knownDurationCount: number; shortLivedCount: number; thresholdSeconds: number }
  | { kind: 'administrative-alert-recurrence'; targetId: string; firedCount: number; windowDays: number }
);

/** CloudWatch's scan-time observation is independent of the alert history window. */
export interface MonitoringReportCloudWatchAlarm {
  currentState?: {
    state: 'alarm' | 'ok' | 'insufficient-data';
    observedAtUtc: string;
    transitionedAtUtc?: string;
  };
  /** Whether CloudWatch can dispatch configured actions when the state changes. */
  actionsEnabled?: boolean;
  /** Opaque SNS topic node IDs for entry into ALARM. Omit when these references are unknown. */
  notificationTargetIds?: string[];
  treatMissingData?: 'breaching' | 'notBreaching' | 'ignore' | 'missing';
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
  /** The configured Azure alert resolution behavior when the definition reports it. */
  resolution?: 'automatic' | 'manual';
  /** Rule-level notification mute duration, separate from alert processing rules. */
  muteActionsDurationSeconds?: number;
  scope: MonitoringReportRuleScope;
  /** Opaque Azure action group identities. Empty for AWS rules. */
  actionGroupIds: string[];
  /** The scan's routing outcome for an enabled Azure rule definition. Omitted when the report provides no per-rule assessment. */
  effectiveRouting?: MonitoringReportEffectiveRouting;
  /** Provider configuration and scan-time condition for a CloudWatch alarm. */
  cloudWatch?: MonitoringReportCloudWatchAlarm;
  /** Matched baseline condition identities, bounded by the rule condition limit. */
  matchedConditionIds: string[];
  settingComparisons?: MonitoringReportSettingComparison[];
  /** Review candidates supported by this scan's definition, routing or firing evidence. */
  qualityFindings?: MonitoringReportRuleQualityFinding[];
  /** Absent when alert history is unobserved. Counts cover the report window. */
  /** Counts from the report's alert observation, calculated before limiting open-alert rows. */
  activity?: {
    firedCount: number;
    /** Azure's open instances in the observed window. CloudWatch reports its current condition separately. */
    openCount?: number;
    newCount?: number;
    acknowledgedCount?: number;
    activeConditionCount?: number;
    resolvedCount?: number;
    knownSuppressedCount?: number;
  };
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
  /** Resource types the condition applies to, or the provider scope for scope-wide signals. */
  appliesTo: { kind: 'resource-types'; resourceTypes: string[] } | { kind: 'subscription' | 'account' };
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
  'account',
  'resource',
  /** Resources of one type with the same evidence-qualified path. */
  'resource-group',
  'telemetry-component',
  'workspace',
  'data-collection-rule',
  'diagnostic-destination',
  'alert-rule',
  'action-group',
  'sns-topic',
  /** A monitoring service outside the cloud provider, local to the report scope. */
  'external-service',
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
  'depends-on',
] as const;

/** Azure Monitor agents on a machine. `log-analytics-agent` is the retired agent; `both` is a migration in progress. */
export const MONITORING_REPORT_MACHINE_AGENTS = ['azure-monitor-agent', 'log-analytics-agent', 'both', 'none'] as const;
export type MonitoringReportMachineAgent = (typeof MONITORING_REPORT_MACHINE_AGENTS)[number];

export type MonitoringReportTopologyNodeKind = (typeof MONITORING_REPORT_TOPOLOGY_NODE_KINDS)[number];
export type MonitoringReportTopologyEdgeKind = (typeof MONITORING_REPORT_TOPOLOGY_EDGE_KINDS)[number];

export const MONITORING_REPORT_ACTION_GROUP_UNREAD_REASONS = [
  'outside-authorized-scope',
  'permission-denied',
  'not-found',
  'unavailable',
  'not-collected',
] as const;
export type MonitoringReportActionGroupUnreadReason = (typeof MONITORING_REPORT_ACTION_GROUP_UNREAD_REASONS)[number];

export type MonitoringReportTopologyRouting =
  | { state: 'configured'; channels: [MonitoringReportChannel, ...MonitoringReportChannel[]]; reason?: never }
  | { state: 'disabled'; channels?: MonitoringReportChannel[]; reason?: never }
  | { state: 'referenced' | 'unverified'; channels?: never; reason?: MonitoringReportActionGroupUnreadReason };

export interface MonitoringReportSnsSubscriptions {
  /** Confirmed subscriptions with the same owner as the topic and a supported channel. */
  confirmedCount: number;
  channels: { channel: MonitoringReportChannel; count: number }[];
}

/** The exact evidence and freshness of one independently collected detail. */
export type MonitoringReportDetail<T, Observation extends MonitoringReportObservedCoverage = MonitoringReportObservedCoverage> =
  | { coverage: Observation; data: T }
  | { coverage: MonitoringReportUnobservedCoverage; data?: never };

type MonitoringReportWindowedDetail<T> = MonitoringReportDetail<T, MonitoringReportObservedCoverage & { observedWindow: MonitoringReportWindow }>;

export const MONITORING_REPORT_RECEIVER_CHANNELS = {
  email: 'email',
  'arm-role': 'email',
  sms: 'sms',
  voice: 'voice',
  'azure-app-push': 'push',
  webhook: 'webhook',
  'secure-webhook': 'webhook',
  itsm: 'service-desk',
  'event-hub': 'event-stream',
  'automation-runbook': 'automation',
  'azure-function': 'automation',
  'logic-app': 'automation',
} as const satisfies Record<string, MonitoringReportChannel>;

export type MonitoringReportReceiverType = keyof typeof MONITORING_REPORT_RECEIVER_CHANNELS;

type MonitoringReportReceiverDestination =
  | { kind: 'email-domain'; domain: string }
  | { kind: 'webhook-host'; host: string }
  | { kind: 'azure-resource'; name: string };

/** Configured receiver display metadata. It has no addresses, phone numbers, full URLs or credentials. */
export type MonitoringReportActionGroupReceiver = {
  /** Azure display label, omitted unless safe to show. */
  label?: string;
  /** Receiver enablement when Azure reports it. The group can also be disabled independently. */
  state?: 'enabled' | 'disabled' | 'unknown';
  /** Absent if Azure did not return a setting for this receiver. */
  useCommonAlertSchema?: boolean;
} & (
  | { type: 'email'; destination?: Extract<MonitoringReportReceiverDestination, { kind: 'email-domain' }> }
  | { type: 'webhook' | 'secure-webhook'; destination?: Extract<MonitoringReportReceiverDestination, { kind: 'webhook-host' }> }
  | {
      type: 'automation-runbook' | 'azure-function' | 'logic-app' | 'event-hub';
      destination?: Extract<MonitoringReportReceiverDestination, { kind: 'azure-resource' }>;
    }
  | { type: 'arm-role' | 'sms' | 'voice' | 'azure-app-push' | 'itsm'; destination?: never }
);

export type MonitoringReportActionGroupReceivers = MonitoringReportDetail<{
  /** Counts describe observed receiver definitions, including omitted detail rows. */
  counts: { channel: MonitoringReportChannel; count: number }[];
  /** Authorized views may show safe detail. Shared exports use counts by default. */
  details?: ReportBoundedRows<MonitoringReportActionGroupReceiver>;
}>;

/** An absent cap is unknown. `uncapped` is a verified setting. GB are decimal. */
export type MonitoringReportDailyCap = { state: 'configured'; dailyQuotaGB: number } | { state: 'uncapped'; dailyQuotaGB?: never };

export const MONITORING_REPORT_WORKSPACE_INGESTION_STATUSES = [
  'respect-quota',
  'approaching-quota',
  'over-quota',
  'force-on',
  'force-off',
  'subscription-suspended',
] as const;

export interface MonitoringReportWorkspaceConfiguration {
  pricingTier?: string;
  defaultRetentionDays?: number;
  dailyCap?: MonitoringReportDailyCap;
  /** The next reset as reported by Azure for a configured workspace cap. */
  quotaNextResetAtUtc?: string;
  /** Status at the observation timestamp. It does not measure a frequency or duration. */
  ingestionStatus?: (typeof MONITORING_REPORT_WORKSPACE_INGESTION_STATUSES)[number];
}

export const MONITORING_REPORT_WORKSPACE_TABLE_PLANS = ['analytics', 'basic', 'auxiliary'] as const;

export interface MonitoringReportWorkspaceTable {
  name: string;
  plan?: (typeof MONITORING_REPORT_WORKSPACE_TABLE_PLANS)[number];
  /** Effective interactive retention, after applying any workspace default. */
  retentionDays?: number;
  totalRetentionDays?: number;
}

export interface MonitoringReportWorkspaceTableIngestion {
  name: string;
  /** Billable ingestion volume in decimal GB for the enclosing observation window. */
  billableIngestionGB: number;
}

export interface MonitoringReportWorkspaceSettings {
  configuration?: MonitoringReportDetail<MonitoringReportWorkspaceConfiguration>;
  tables?: MonitoringReportDetail<ReportBoundedRows<MonitoringReportWorkspaceTable>>;
  /** Workspace Usage rows are independent of the current table definitions. Join by table name. */
  billableIngestion?: MonitoringReportWindowedDetail<ReportBoundedRows<MonitoringReportWorkspaceTableIngestion>>;
  /** Distinct UTC dates with at least one cap event inside the observed window. */
  capHistory?: MonitoringReportWindowedDetail<{ daysWithCapEvents: number }>;
  /** Optional priced scenario for the extra billable ingestion a higher cap could allow. */
  capIncrease?: {
    proposedDailyQuotaGB: number;
    assumedAdditionalIngestionGBPerDay: number;
    /** An available ingestion scenario cost in this report's costs. */
    costId: string;
  };
}

export const MONITORING_REPORT_TRACE_SEVERITIES = ['verbose', 'information', 'warning', 'error', 'critical', 'unknown'] as const;

export interface MonitoringReportTraceSeverity {
  severity: (typeof MONITORING_REPORT_TRACE_SEVERITIES)[number];
  recordCount: number;
  billableBytes: number;
}

export interface MonitoringReportApplicationInsightsSettings {
  configuration?: MonitoringReportDetail<{
    /** Azure component ingestion sampling. No assumption about application or SDK sampling. */
    ingestionSamplingPercentage?: number;
    /** The component property. Effective workspace-based retention comes from its workspace tables. */
    componentRetentionDays?: number;
  }>;
  /** The component's own cap, independent of the workspace cap. */
  dailyCap?: MonitoringReportDetail<MonitoringReportDailyCap>;
  /** Aggregate AppTraces rows attributed to this component for at most seven days. */
  traceSeverity?: MonitoringReportWindowedDetail<ReportBoundedRows<MonitoringReportTraceSeverity>>;
}

export const MONITORING_REPORT_PROCESSING_WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

export type MonitoringReportProcessingRecurrence = {
  /** Local time in the enclosing schedule's time zone. Both absent means all day. */
  startTime?: string;
  endTime?: string;
} & (
  | { kind: 'daily' }
  | { kind: 'weekly'; daysOfWeek: (typeof MONITORING_REPORT_PROCESSING_WEEKDAYS)[number][] }
  | { kind: 'monthly'; daysOfMonth: number[] }
);

export type MonitoringReportProcessingSchedule =
  | { kind: 'always' | 'unverified' }
  | ({ kind: 'one-time' } & ({ effectiveFromUtc: string; effectiveUntilUtc?: string } | { effectiveFromUtc?: string; effectiveUntilUtc: string }))
  | {
      kind: 'recurring';
      /** Azure schedule time zone, which can be a Windows time zone name. */
      timeZone: string;
      effectiveFromUtc?: string;
      effectiveUntilUtc?: string;
      recurrences: ReportBoundedRows<MonitoringReportProcessingRecurrence>;
    };

export interface MonitoringReportProcessingTarget {
  kind: 'subscription' | 'resource-group' | 'resource';
  id: string;
  label: string;
}

export type MonitoringReportProcessingScope = { kind: 'unknown' } | { kind: 'targets'; targets: ReportBoundedRows<MonitoringReportProcessingTarget> };

export interface MonitoringReportProcessingRule {
  id: string;
  name: string;
  state: 'enabled' | 'disabled' | 'unknown';
  scope: MonitoringReportProcessingScope;
  action?: { kind: 'suppress-notifications' } | { kind: 'add-action-groups'; actionGroupIds: ReportBoundedRows<string> };
  /** Zero for a known scope-only rule. Absent when filter configuration is unknown. */
  filterCount?: number;
  schedule: MonitoringReportProcessingSchedule;
}

export const MONITORING_REPORT_WINDOWS_EVENT_LEVELS = ['log-always', 'critical', 'error', 'warning', 'information', 'verbose'] as const;
export const MONITORING_REPORT_SYSLOG_LEVELS = ['emergency', 'alert', 'critical', 'error', 'warning', 'notice', 'info', 'debug'] as const;

export type MonitoringReportDataCollectionInput = {
  label?: string;
  streams?: string[];
} & (
  | { kind: 'performance-counters'; samplingIntervalSeconds: number; counterSpecifierCount: number }
  | {
      kind: 'windows-event-logs';
      queryCount: number;
      /** Channels and levels that could be identified without publishing the XPath. */
      channels?: ReportBoundedRows<{ name: string; levels?: (typeof MONITORING_REPORT_WINDOWS_EVENT_LEVELS)[number][] }>;
    }
  | { kind: 'syslog'; facilities?: string[]; levels?: (typeof MONITORING_REPORT_SYSLOG_LEVELS)[number][] }
);

export type MonitoringReportTopologyNode = {
  /** Resource and scope nodes reuse the report target ID for that entity. */
  id: string;
  label: string;
} & (
  | { kind: 'subscription' }
  | { kind: 'account' }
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
  | { kind: 'telemetry-component'; resourceType?: string; applicationInsightsSettings?: MonitoringReportApplicationInsightsSettings }
  | { kind: 'workspace'; resourceType?: string; workspaceSettings?: MonitoringReportWorkspaceSettings }
  | {
      kind: 'data-collection-rule';
      resourceType?: string;
      collectionSettings?: MonitoringReportDetail<ReportBoundedRows<MonitoringReportDataCollectionInput>>;
    }
  | { kind: 'alert-rule'; ruleId?: string }
  | { kind: 'action-group'; routing: MonitoringReportTopologyRouting; receivers?: MonitoringReportActionGroupReceivers }
  | { kind: 'sns-topic'; routing: MonitoringReportTopologyRouting; subscriptions?: MonitoringReportDetail<MonitoringReportSnsSubscriptions> }
  | { kind: 'diagnostic-destination'; resourceType?: string; destinationKind: 'storage' | 'event-hub' | 'partner' }
  | { kind: 'external-service'; service: MonitoringReportExternalService }
);

export interface MonitoringReportTopologyEdge {
  id: string;
  kind: MonitoringReportTopologyEdgeKind;
  from: string;
  to: string;
  /** Configured from a definition, observed from attributed recent data, or inferred from a documented rule. */
  evidence: 'configured' | 'observed' | 'inferred';
  source: MonitoringReportSourceCoverage['source'];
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

export interface MonitoringReportWorkspaceSourceGroup {
  path: 'application-insights' | 'diagnostic-settings' | 'machine-agent';
  region?: string;
  environment: 'production' | 'non-production' | 'unknown';
  evidence: 'configured' | 'observed';
  count: number;
}

export interface MonitoringReportWorkspaceArchitecture {
  /** Independent coverage for the loaded routes. Counts describe the available scan evidence. */
  coverage: {
    applicationInsights: MonitoringReportSourceCoverage['coverage']['state'];
    diagnosticSettings: MonitoringReportSourceCoverage['coverage']['state'];
    machineAssociations: MonitoringReportSourceCoverage['coverage']['state'];
    heartbeat: MonitoringReportSourceCoverage['coverage']['state'];
  };
  /** Known routes whose workspace could not be resolved inside the current subscription inventory. */
  unresolvedRouteCount: number;
  workspaces: ReportBoundedRows<MonitoringReportWorkspaceArchitectureRow>;
  /** Workspace verification actions have a separate bound from the report's priorities. */
  actions: ReportBoundedRows<MonitoringReportAction>;
  designChecks?: ReportBoundedRows<MonitoringLoggingDesignCheck>;
  designScore?: MonitoringLoggingDesignScore;
  regions?: ReportBoundedRows<MonitoringLoggingRegion>;
  routes?: ReportBoundedRows<MonitoringLoggingRoute>;
  blueprint?: MonitoringLoggingBlueprint;
  duplicateCollection?: ReportBoundedRows<MonitoringLoggingDuplicateCollection>;
  spend?: MonitoringLoggingSpend;
  savings?: ReportBoundedRows<MonitoringLoggingSaving>;
  waves?: MonitoringLoggingWave[];
}

export interface MonitoringReportWorkspaceArchitectureRow {
  workspace: MonitoringReportTarget;
  region?: string;
  sources: ReportBoundedRows<MonitoringReportWorkspaceSourceGroup>;
  applicationInsights: ReportBoundedRows<MonitoringReportTarget>;
  /** Configured log search rules that query the workspace or a component writing to it. */
  ruleIds: ReportBoundedRows<string>;
  reviews: {
    kind: 'cross-region-routing' | 'shared-environments' | 'application-insights-consolidation';
    actionId: string;
  }[];
  /** Whole-workspace spend from the resource billing view. Workspace rows are display context. */
  billedSpend?: {
    basis: 'billed';
    provenance: 'billing-backed';
    window: MonitoringReportWindow;
    amountMinor: number;
    minorUnitScale: 0 | 1 | 2 | 3 | 4;
    currencyCode: string;
    coverageDays?: number;
  };
  sentinel: 'confirmed' | 'unverified';
  /** Reference to the existing workspace recommendation when it established Sentinel evidence. */
  sentinelRecommendationId?: string;
}

/** Counts every assessed finding, including findings omitted from the displayed list. */
export interface MonitoringReportCoverageSummary {
  configuredMatches: number;
  verifiedGaps: number;
  unverified: number;
}

export const MONITORING_REPORT_GOLDEN_SIGNALS = ['latency', 'traffic', 'errors', 'saturation'] as const;
export const MONITORING_REPORT_RESOURCE_STATES = ['confirmed-route', 'unconfirmed-route', 'no-alert', 'unknown', 'excluded'] as const;
export const MONITORING_REPORT_GOLDEN_SIGNAL_STATES = ['configured', 'missing', 'unknown', 'not-applicable'] as const;
export const MONITORING_REPORT_RESOURCE_COVERAGE_REASONS = [
  'web-test-disabled',
  'web-test-unverified',
  'configuration-incomplete',
  'alert-scope-unverified',
  'monitoring-tier-unverified',
  /** A monitoring service outside the provider receives this resource's telemetry; whether it alerts is unconfirmed. */
  'external-monitoring-unverified',
] as const;
export const MONITORING_REPORT_RESOURCE_COVERAGE_UNAVAILABLE_REASONS = ['inventory-unavailable', 'monitoring-policy-unavailable'] as const;
export const MONITORING_REPORT_RESOURCE_TIERS = [
  '24x7',
  '8x5',
  'non-monitored',
  'untagged',
  'conflicting',
  'unmapped',
  'metadata-unavailable',
] as const;
export type MonitoringReportGoldenSignal = (typeof MONITORING_REPORT_GOLDEN_SIGNALS)[number];
export type MonitoringReportResourceCoverageState = (typeof MONITORING_REPORT_RESOURCE_STATES)[number];
export type MonitoringReportResourceCoverageReason = (typeof MONITORING_REPORT_RESOURCE_COVERAGE_REASONS)[number];
export type MonitoringReportResourceCoverageUnavailableReason = (typeof MONITORING_REPORT_RESOURCE_COVERAGE_UNAVAILABLE_REASONS)[number];
export type MonitoringReportGoldenSignalState = (typeof MONITORING_REPORT_GOLDEN_SIGNAL_STATES)[number];
export const MONITORING_REPORT_GOLDEN_SIGNAL_UNKNOWN_REASONS = [
  'applicability-unreviewed',
  'configuration-unverified',
  'rule-signal-unclassified',
  'monitoring-tier-unverified',
] as const;
export type MonitoringReportGoldenSignalUnknownReason = (typeof MONITORING_REPORT_GOLDEN_SIGNAL_UNKNOWN_REASONS)[number];
export type MonitoringReportResourceTier = (typeof MONITORING_REPORT_RESOURCE_TIERS)[number];
export type MonitoringReportResourceCriticality = 'critical' | 'non-critical' | 'unknown';

export interface MonitoringReportResourceCoverageCounts {
  confirmedRoute: number;
  unconfirmedRoute: number;
  noAlert: number;
  unknown: number;
  excluded: number;
}

export interface MonitoringReportResourceCoverageRow {
  target: MonitoringReportTarget;
  resourceType: string;
  environment: MonitoringReportFinding['environment'];
  state: MonitoringReportResourceCoverageState;
  exclusionReason?: 'resource-type' | 'monitor-disable' | 'monitoring-tier';
  /** Observed reason for a gap or unavailable assessment. */
  coverageReason?: MonitoringReportResourceCoverageReason;
  /** Classification observed for the configured tier tag in this scan. */
  monitoringTier?: MonitoringReportResourceTier;
  criticality?: MonitoringReportResourceCriticality;
  /** An enabled alert covering this resource matched the company's configured custom-alert tag. */
  customAlert?: true;
  /** Stable availability check ID, present when the scan verified the linked test's route. */
  availabilityActionId?: string;
  signals: {
    signal: MonitoringReportGoldenSignal;
    state: MonitoringReportGoldenSignalState;
    /** Evidence needed to distinguish an unknown signal from an expected alert gap. */
    unknownReason?: MonitoringReportGoldenSignalUnknownReason;
    /** A reviewed catalogue condition with a deployable intent for this gap. */
    recommendedConditionId?: string;
  }[];
  /** Positive resource-level evidence, per service, that remains after owner tag exclusions. */
  external?: MonitoringReportResourceExternalEvidence[];
  /** Services whose monitoring tag on this resource says it is not monitored. */
  externalExclusions?: MonitoringReportExternalService[];
  /** The path that earned a covered row's credit. Absent means native. */
  creditPath?: MonitoringReportCreditPath;
  /** The one cause counted for an unknown row. */
  primaryCause?: MonitoringReportUnknownCause;
  /**
   * Unresolved rules that could still reach this unknown resource. These are its secondary causes. At most
   * `rowRuleIds`; producers keep the rules that reach the most resources.
   */
  uncertaintyRuleIds?: string[];
  /** Broad Resource Health rules that give platform health context without coverage. At most `rowRuleIds`. */
  platformHealthRuleIds?: string[];
}

export const MONITORING_REPORT_EXTERNAL_SERVICES = [
  'datadog',
  'dynatrace',
  'new-relic',
  'elastic',
  'splunk',
  'sumo-logic',
  'zabbix',
  'prometheus',
  'grafana',
  'site24x7',
  'logicmonitor',
  'appdynamics',
  'other',
] as const;
/** Evidence that marks individual resources, strongest first. The order breaks primary-cause and credit ties. */
export const MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS = [
  'partner-integration',
  'agent-extension',
  'site-extension',
  'diagnostic-destination',
  'log-forwarder',
  'monitoring-tag',
] as const;
/** Evidence that a service is possibly present in the scope. It never marks a resource or creates a map edge. */
export const MONITORING_REPORT_EXTERNAL_PRESENCE_EVIDENCE_KINDS = [
  'integration-identity',
  'activity-caller',
  'platform-infrastructure',
  'alert-relay',
] as const;
export const MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS = [
  ...MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS,
  ...MONITORING_REPORT_EXTERNAL_PRESENCE_EVIDENCE_KINDS,
] as const;
export type MonitoringReportExternalService = (typeof MONITORING_REPORT_EXTERNAL_SERVICES)[number];
export type MonitoringReportExternalResourceEvidenceKind = (typeof MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS)[number];
export type MonitoringReportExternalPresenceEvidenceKind = (typeof MONITORING_REPORT_EXTERNAL_PRESENCE_EVIDENCE_KINDS)[number];
export type MonitoringReportExternalEvidenceKind = (typeof MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS)[number];

/**
 * `declared` is an owner monitoring tag alone, `observed` a partner list showing data flow, and `configured` any other
 * resource-level evidence.
 */
export interface MonitoringReportResourceExternalEvidence {
  service: MonitoringReportExternalService;
  kinds: MonitoringReportExternalResourceEvidenceKind[];
  path: 'declared' | 'configured' | 'observed';
}

export type MonitoringReportCreditPath = { kind: 'native'; service?: never } | { kind: 'external'; service: MonitoringReportExternalService };

export type MonitoringReportUnknownCause =
  | { kind: 'eligibility'; ruleId?: never; service?: never }
  | { kind: 'configuration'; ruleId?: never; service?: never }
  | { kind: 'rule'; ruleId: string; service?: never }
  | { kind: 'external-service'; service: MonitoringReportExternalService; ruleId?: never };

/** Totals over the full inventory, computed after policy projection and before row caps. */
export interface MonitoringReportUnknownCauses {
  causes: { cause: MonitoringReportUnknownCause; resourceCount: number }[];
  /** Unknown resources whose cause is not listed. Listed counts plus this equal the unknown count. */
  omittedResourceCount: number;
}

export interface MonitoringReportExternalSource {
  kind: MonitoringReportExternalEvidenceKind;
  coverage: MonitoringReportObservedCoverage | MonitoringReportUnobservedCoverage;
}

export interface MonitoringReportExternalServiceSummary {
  service: MonitoringReportExternalService;
  role: 'monitoring' | 'logging';
  /** `resource` when any resource-level evidence exists, otherwise `possible`. */
  confidence: 'resource' | 'possible';
  evidence: { kind: MonitoringReportExternalEvidenceKind; resourceCount: number; failedCount: number }[];
  /** Unknown resources whose primary cause is this service. */
  unconfirmedCount: number;
  /** Covered resources whose winning path is this service. */
  creditedCount: number;
}

/** External monitoring detected in the scope. Rows and totals are reprojected together with the coverage. */
export interface MonitoringReportExternalMonitoring {
  services: MonitoringReportExternalServiceSummary[];
  /** Resources with at least one not-monitored service tag. */
  exclusionCount: number;
  /** Collection status for each evidence kind. */
  sources: MonitoringReportExternalSource[];
  /** Covered resources by winning path. The two counts equal the confirmed and unconfirmed routes. */
  credit: { nativeCount: number; externalCount: number };
}

export interface MonitoringReportGoldenSignalCounts {
  signal: MonitoringReportGoldenSignal;
  configured: number;
  missing: number;
  unknown: number;
  notApplicable: number;
}

/** Which policy produced the coverage, so every output can state its basis. */
export interface MonitoringReportCoverageEvaluation {
  /** `current-policy` when re-applied at read time; `scan` when the scan-time result is served. */
  basis: 'current-policy' | 'scan';
  evaluatedAtUtc: string;
}

export interface MonitoringReportResourceCoverage {
  version: 'azure-resource-coverage-v1';
  /** Set by the reader that serves or renders the coverage. The engine omits it. */
  evaluation?: MonitoringReportCoverageEvaluation;
  /** Revision of a persisted company monitoring policy bound to this scan. */
  policyRevision?: string;
  /** Changes only when a setting applied by the scan changes. */
  scanPolicyRevision?: string;
  /** Includes every eligible and excluded resource from the verified inventory. */
  counts: MonitoringReportResourceCoverageCounts;
  byEnvironment: {
    environment: MonitoringReportFinding['environment']['value'];
    counts: MonitoringReportResourceCoverageCounts;
  }[];
  /** Complete inventory counts for the tier policy applied by this scan. */
  byTier?: { tier: MonitoringReportResourceTier; counts: MonitoringReportResourceCoverageCounts }[];
  /** Complete inventory counts for the resource criticality policy applied by this scan. */
  byCriticality?: { criticality: MonitoringReportResourceCriticality; counts: MonitoringReportResourceCoverageCounts }[];
  /** Bounded drill-down. Counts include resources omitted from this list. */
  resources: ReportBoundedRows<MonitoringReportResourceCoverageRow>;
  /** Applicable signals are evaluated on eligible resources. */
  signals: MonitoringReportGoldenSignalCounts[];
  /** One primary cause per unknown resource. */
  unknownCauses?: MonitoringReportUnknownCauses;
  /** External monitoring detected in the scope, with its credit after policy projection. */
  external?: MonitoringReportExternalMonitoring;
}

const METRIC_PROOF_SOURCES = ['inventory', 'metric-rules', 'action-groups', 'processing-rules'] as const;
export const MONITORING_REPORT_PRIORITY_PROOF_SOURCES = {
  'metric-route-configured': METRIC_PROOF_SOURCES,
  'metric-rule-enabled': METRIC_PROOF_SOURCES,
  'service-health-configured': ['activity-log-rules', 'action-groups'],
  'golden-signal-configured': METRIC_PROOF_SOURCES,
  'availability-test-configured': [...METRIC_PROOF_SOURCES, 'availability-tests'],
  'metric-settings-aligned': ['inventory', 'metric-rules'],
} as const satisfies Record<string, readonly MonitoringReportSource[]>;

export interface MonitoringReportPriorityProof {
  actionId: string;
  /** Unambiguous historical identities for the same finding, if established by the scan. */
  previousIds?: string[];
  kind: keyof typeof MONITORING_REPORT_PRIORITY_PROOF_SOURCES;
  /** Complete scan observations that establish the specific outcome. */
  sources: MonitoringReportSource[];
}

/** Comparable evidence from a previous completed report for the same subscription. */
export interface MonitoringReportPreviousScan {
  artifactGeneration: ArtifactGeneration;
  coverageSummary?: MonitoringReportCoverageSummary;
  alertActivity?: { window: MonitoringReportWindow; firedCount: number };
}

/** Scope-level data used by both the stored evidence and the authorized response. */
export interface MonitoringReportScopeData {
  baselineVersion: string;
  sources: MonitoringReportSourceCoverage[];
  ruleInventory: MonitoringReportRuleInventory[];
  criticalConditions: MonitoringReportConditionCounts;
  findings: ReportBoundedRows<MonitoringReportFinding>;
  actions: ReportBoundedRows<MonitoringReportAction>;
  /** Positive clearing evidence for stable action IDs, independent of the gap list cap. */
  priorityProofs?: ReportBoundedRows<MonitoringReportPriorityProof>;
  activity: MonitoringReportAlertActivity;
  costs: ReportBoundedRows<MonitoringReportCost>;
  coverageSummary?: MonitoringReportCoverageSummary;
  responseReadiness?: MonitoringReportResponseReadiness;
  resourceCoverage?: MonitoringReportResourceCoverage;
  /** The known blocker when this scan could not produce inventory coverage. */
  resourceCoverageUnavailableReason?: MonitoringReportResourceCoverageUnavailableReason;
  posture?: MonitoringReportPosture;
  previousScan?: MonitoringReportPreviousScan;
  /** Optional: the baseline conditions assessed in this report. */
  conditions?: ReportBoundedRows<MonitoringReportCondition>;
  /** Optional: every collected rule. */
  rules?: ReportBoundedRows<MonitoringReportRule>;
  /** Optional: firing conditions and alerts awaiting a response, from the same scan read as activity. */
  openAlerts?: MonitoringReportOpenAlerts;
  /** Optional: the monitoring map. */
  topology?: MonitoringReportTopology;
  /** Optional: workspace placement and operational boundaries derived from the scan. */
  workspaceArchitecture?: MonitoringReportWorkspaceArchitecture;
  /** Routing configuration. Per-finding applicability is expressed separately. */
  processingRules?: MonitoringReportDetail<ReportBoundedRows<MonitoringReportProcessingRule>>;
}

export interface MonitoringReportEvidenceBinding<Provider extends ProviderName = ProviderName> {
  companyId: string;
  scope: MonitoringReportScope<Provider>;
  artifactGeneration: ArtifactGeneration;
}

/** Storage-only identity from the current AWS account connection and lifecycle authority. */
export interface MonitoringReportAwsBinding {
  cloudAccountId: string;
  incarnationId: string;
}

type AzureMonitoringReportStoredBinding = MonitoringReportEvidenceBinding<ProviderName.Azure> & { awsBinding?: never };
type AwsMonitoringReportStoredBinding = MonitoringReportEvidenceBinding<ProviderName.Aws> & { awsBinding: MonitoringReportAwsBinding };

export type MonitoringReportStoredEvidenceBinding = AzureMonitoringReportStoredBinding | AwsMonitoringReportStoredBinding;

/** Versioned engine-produced evidence for one committed subscription or account generation. */
export type MonitoringReportEvidence = {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  window: MonitoringReportWindow;
  report: MonitoringReportScopeData;
} & (
  | (AzureMonitoringReportStoredBinding & {
      /** Storage only. Authorize each owning subscription before exposing the node's details. */
      externalTopologyScopes?: { nodeId: string; scope: MonitoringReportScope<ProviderName.Azure> }[];
    })
  | (AwsMonitoringReportStoredBinding & { externalTopologyScopes?: never })
);

export type MonitoringReportScopeResult =
  | { state: 'available'; scope: MonitoringReportScope; artifactGeneration: ArtifactGeneration; report: MonitoringReportScopeData }
  | { state: 'unavailable'; scope: MonitoringReportScope; reason: Exclude<MonitoringReportUnobservedState, 'disabled'> };

export type MonitoringLiveOpenAlertsFallbackReason = 'permission-denied' | 'unavailable' | 'throttled';

/** Open alerts for one authorized subscription, with the requested window and the result of the live or fallback read. */
export type MonitoringLiveOpenAlertsResponse = {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  scope: MonitoringReportScope<ProviderName.Azure>;
  window: MonitoringReportWindow;
} & (
  | { origin: 'live'; fallbackReason?: never; openAlerts: Exclude<MonitoringReportObservedOpenAlerts, { state: 'stale' }> }
  | { origin: 'scan'; fallbackReason: MonitoringLiveOpenAlertsFallbackReason; openAlerts: MonitoringReportObservedOpenAlerts }
  | { origin: 'unavailable'; fallbackReason: MonitoringLiveOpenAlertsFallbackReason; openAlerts: MonitoringReportUnobservedCoverage }
);

/** Results for authorized subscriptions and accounts. The API owns authorization and projection before returning this response. */
export interface MonitoringReportResponse {
  schemaVersion: typeof MONITORING_REPORT_SCHEMA_VERSION;
  companyId: string;
  window: MonitoringReportWindow;
  results: MonitoringReportScopeResult[];
}
