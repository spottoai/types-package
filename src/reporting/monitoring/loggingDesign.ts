import type { ReportBoundedRows } from '../../common/boundedRows';
import type { MonitoringReportWindow, MONITORING_REPORT_WORKSPACE_TABLE_PLANS } from './contracts';

export const MONITORING_LOGGING_DESIGN_GROUPS = [
  'topology',
  'data-location',
  'environment',
  'application-telemetry',
  'collection',
  'access',
  'retention',
  'alerting',
  'naming',
  'operations',
  'security',
] as const;
export type MonitoringLoggingDesignGroup = (typeof MONITORING_LOGGING_DESIGN_GROUPS)[number];

export const MONITORING_LOGGING_DESIGN_CHECK_STATES = ['pass', 'fail', 'review', 'unknown'] as const;
export type MonitoringLoggingDesignCheckState = (typeof MONITORING_LOGGING_DESIGN_CHECK_STATES)[number];

/** Ordered planning waves. The API derives them on read; `retirement-review` comes from `retire-reminder` fixes. */
export const MONITORING_LOGGING_WAVE_KINDS = [
  'contain-risk',
  'collect-consistently',
  'move-telemetry',
  'consolidate-routing',
  'retirement-review',
] as const;
export type MonitoringLoggingWaveKind = (typeof MONITORING_LOGGING_WAVE_KINDS)[number];
type MonitoringLoggingChangeWave = Exclude<MonitoringLoggingWaveKind, 'retirement-review'>;

export interface MonitoringLoggingDesignCheckDefinition {
  id: string;
  group: MonitoringLoggingDesignGroup;
  /** Omitted for informational checks that never join a wave. */
  wave?: MonitoringLoggingChangeWave;
}

/**
 * Known design checks. A published check row uses one of these IDs as its `id`, once per report. Readers accept
 * other IDs so a provider can add a check before every reader knows it; an unknown ID joins no wave.
 */
export const MONITORING_LOGGING_DESIGN_CHECKS = [
  { id: 'topology.workspace-count', group: 'topology', wave: 'move-telemetry' },
  { id: 'topology.auto-created-workspaces', group: 'topology', wave: 'move-telemetry' },
  { id: 'topology.monitoring-only-region', group: 'topology', wave: 'move-telemetry' },
  { id: 'data-location.geography', group: 'data-location', wave: 'move-telemetry' },
  { id: 'data-location.regional-colocation', group: 'data-location', wave: 'move-telemetry' },
  { id: 'environment.shared-production', group: 'environment', wave: 'move-telemetry' },
  { id: 'application-telemetry.workspace-based', group: 'application-telemetry', wave: 'collect-consistently' },
  { id: 'application-telemetry.component-per-workload', group: 'application-telemetry', wave: 'move-telemetry' },
  { id: 'application-telemetry.component-region', group: 'application-telemetry', wave: 'move-telemetry' },
  { id: 'application-telemetry.sampling', group: 'application-telemetry', wave: 'collect-consistently' },
  { id: 'collection.policy-enforcement', group: 'collection', wave: 'collect-consistently' },
  { id: 'collection.resource-specific-tables', group: 'collection', wave: 'collect-consistently' },
  { id: 'collection.duplicate-collection', group: 'collection', wave: 'contain-risk' },
  { id: 'collection.legacy-agents', group: 'collection', wave: 'collect-consistently' },
  { id: 'collection.activity-log-export', group: 'collection', wave: 'collect-consistently' },
  { id: 'collection.platform-log-destination', group: 'collection', wave: 'contain-risk' },
  { id: 'access.access-control-mode', group: 'access', wave: 'contain-risk' },
  { id: 'access.local-authentication', group: 'access', wave: 'contain-risk' },
  { id: 'retention.retention-fit', group: 'retention', wave: 'contain-risk' },
  { id: 'alerting.workspace-health', group: 'alerting', wave: 'collect-consistently' },
  { id: 'alerting.service-health-scope', group: 'alerting', wave: 'collect-consistently' },
  { id: 'alerting.processing-rule-hygiene', group: 'alerting', wave: 'consolidate-routing' },
  { id: 'alerting.action-group-sprawl', group: 'alerting', wave: 'consolidate-routing' },
  { id: 'naming.convention', group: 'naming' },
  { id: 'operations.workbooks-and-dashboards', group: 'operations' },
  { id: 'security.sentinel-health', group: 'security', wave: 'contain-risk' },
] as const satisfies readonly MonitoringLoggingDesignCheckDefinition[];
export type MonitoringLoggingDesignCheckId = (typeof MONITORING_LOGGING_DESIGN_CHECKS)[number]['id'];

export interface MonitoringLoggingSpendMateriality {
  currencyCode: string;
  minorUnitScale: 0 | 1 | 2 | 3 | 4;
  medium: { monthlyAmountMinor: number; sharePercent: number };
  high: { monthlyAmountMinor: number; sharePercent: number };
}

/** The enclosing Monitoring Policy revision identifies all explicitly configured answers. */
export interface MonitoringLoggingDesignPolicy {
  allowedGeographies?: string[];
  requireRegionalColocation?: boolean;
  separateProduction?: boolean;
  securityDestination?: 'separate' | 'shared' | 'evaluate-commitment';
  accessMode?: 'resource-context' | 'workspace';
  namingConvention?: { kind: 'caf' | 'law' } | { kind: 'custom'; pattern: string };
  productionRetention?: { auditMinimumDays?: number; securityMinimumDays?: number };
  spendMateriality?: MonitoringLoggingSpendMateriality;
}

export const MONITORING_LOGGING_EVIDENCE_SOURCES = [
  'inventory',
  'diagnostic-settings',
  'policy-assignments',
  'data-collection-rules',
  'machine-agents',
  'application-insights',
  'container-apps',
  'workspace-settings',
  'alert-rules',
  'action-groups',
  'processing-rules',
  'workbooks-and-dashboards',
  'sentinel',
  'workspace-query',
  'query-audit',
  'billing',
  'pricing',
  'monitoring-policy',
] as const;

export interface MonitoringLoggingEvidenceReference {
  source: (typeof MONITORING_LOGGING_EVIDENCE_SOURCES)[number];
  /** An opaque, authorization-checked evidence locator. */
  id: string;
}

export interface MonitoringLoggingDesignCheck {
  id: string;
  group: MonitoringLoggingDesignGroup;
  state: MonitoringLoggingDesignCheckState;
  title: string;
  explanation: string;
  evidence: MonitoringLoggingEvidenceReference[];
  /** At most 25 examples. */
  affectedNodeIds: string[];
  /** Total affected nodes, including those beyond `affectedNodeIds`. */
  affectedNodeCount?: number;
  guidanceUrl?: string;
  fix?: { kind: 'review' | 'configuration' | 'retire-reminder'; description: string };
}

export interface MonitoringLoggingDesignScore {
  counts: Record<MonitoringLoggingDesignCheckState, number>;
  groups: { group: MonitoringLoggingDesignGroup; weight: number; counts: Record<MonitoringLoggingDesignCheckState, number> }[];
  /** Values are in percentage points. A score is unavailable when no group has applicable weight. */
  bounds?: { minimum: number; maximum: number };
  provisional: boolean;
  topCheckId?: string;
}

export interface MonitoringLoggingRegion {
  region: string;
  geography?: string;
  resourceCount: number;
  /** Omitted when inventory completeness does not establish a verdict. */
  monitoringOnly?: boolean;
}

export type MonitoringLoggingRoute = {
  id: string;
  sourceNodeId: string;
  mechanism: 'application-insights' | 'diagnostic-settings' | 'data-collection-rule' | 'machine-agent' | 'container-apps';
  sourceRegion?: string;
  sourceGeography?: string;
} & (
  | {
      state: 'configured' | 'observed';
      destinationNodeId: string;
      destinationRegion?: string;
      destinationGeography?: string;
      placement: 'allowed' | 'in-geography-cross-region' | 'crossing-to-review' | 'outside-policy' | 'unknown';
    }
  | { state: 'no-storage' | 'unresolved' | 'unread' }
);

export interface MonitoringLoggingBlueprint {
  policyRevision?: string;
  answers: {
    key: keyof MonitoringLoggingDesignPolicy;
    source: 'company-policy' | 'provider-guidance' | 'inventory-default';
  }[];
  workspaces: ReportBoundedRows<{
    id: string;
    geography: string;
    region?: string;
    environment: 'production' | 'non-production' | 'shared' | 'unknown';
    purpose: 'operations' | 'security' | 'combined';
    checkIds: string[];
  }>;
  applicationInsights: ReportBoundedRows<{
    id: string;
    workloadId: string;
    workspaceId: string;
    environment: 'production' | 'non-production' | 'unknown';
  }>;
  routes: ReportBoundedRows<{ fromNodeId: string; workspaceId: string; mechanism: MonitoringLoggingRoute['mechanism']; checkIds: string[] }>;
}

export type MonitoringLoggingDuplicateCollection = {
  id: string;
  sourceNodeId: string;
  destinationNodeIds: string[];
  category: string;
  evidence: MonitoringLoggingEvidenceReference[];
  /** A deliberate copy remains visible as an approved exception. */
  exception?: { approvedByUserId: string; approvedAtUtc: string; reason: string };
} & (
  | { state: 'configured-overlap' | 'observed-overlap'; billableDuplicateGB?: never }
  | { state: 'confirmed-copy'; confirmation: 'confirmed-routes' | 'matching-records'; billableDuplicateGB?: number }
);

type LoggingTablePlan = (typeof MONITORING_REPORT_WORKSPACE_TABLE_PLANS)[number];

export interface MonitoringLoggingSpendRate {
  provenance: 'billing-effective' | 'retail';
  region: string;
  currencyCode: string;
  /** Decimal currency per billable GB. */
  unitRate: string;
  asOfUtc: string;
  meterId?: string;
}

export interface MonitoringLoggingSpendRow {
  id: string;
  label: string;
  workspaceId: string;
  billableGB: number;
  plan?: LoggingTablePlan;
  sourceNodeId?: string;
  /** Cost attribution derived from quantity and rate. Billed totals remain on workspace rows. */
  allocatedEstimate?: { amountMinor: number; minorUnitScale: 0 | 1 | 2 | 3 | 4; rate: MonitoringLoggingSpendRate };
}

export interface MonitoringLoggingSpend {
  evidenceLevel: 'billing-only' | 'configuration' | 'log-query';
  queryCoverage: 'complete' | 'partial' | 'permission-denied' | 'not-collected' | 'unavailable';
  breakdown?: {
    window: MonitoringReportWindow;
    byTable?: ReportBoundedRows<MonitoringLoggingSpendRow>;
    byResource?: ReportBoundedRows<MonitoringLoggingSpendRow>;
    byVerbosity?: ReportBoundedRows<MonitoringLoggingSpendRow>;
  };
  dailyUsage?: ReportBoundedRows<{ date: string; workspaceId: string; table: string; plan?: LoggingTablePlan; billableGB: number }>;
}

export const MONITORING_LOGGING_SAVINGS_GATES = [
  'target-plan',
  'alert-rules',
  'security-detections',
  'provider-insights',
  'workbooks',
  'query-usage',
  'retention',
] as const;

export type MonitoringLoggingSavingsGate = (typeof MONITORING_LOGGING_SAVINGS_GATES)[number];

export const MONITORING_LOGGING_SAVING_KINDS = [
  'table-plan',
  'retention',
  'commitment-tier',
  'dedicated-cluster',
  'duplicate-collection',
  'collection-scope',
  'sentinel-separation',
] as const;
export type MonitoringLoggingSavingKind = (typeof MONITORING_LOGGING_SAVING_KINDS)[number];

const DATA_DEPENDENCY_GATES = ['alert-rules', 'security-detections', 'provider-insights', 'workbooks', 'query-usage'] as const;

/**
 * The wave each kind of saving joins and the gates it must list. A saving of a kind lists exactly these gates;
 * pricing-only kinds have none.
 */
export const MONITORING_LOGGING_SAVING_RULES = {
  'table-plan': { wave: 'contain-risk', gates: MONITORING_LOGGING_SAVINGS_GATES },
  retention: { wave: 'contain-risk', gates: [...DATA_DEPENDENCY_GATES, 'retention'] },
  'commitment-tier': { wave: 'contain-risk', gates: [] },
  'dedicated-cluster': { wave: 'contain-risk', gates: [] },
  'duplicate-collection': { wave: 'contain-risk', gates: [...DATA_DEPENDENCY_GATES, 'retention'] },
  'collection-scope': { wave: 'collect-consistently', gates: DATA_DEPENDENCY_GATES },
  'sentinel-separation': { wave: 'move-telemetry', gates: [...DATA_DEPENDENCY_GATES, 'retention'] },
} as const satisfies Readonly<
  Record<MonitoringLoggingSavingKind, { wave: MonitoringLoggingChangeWave; gates: readonly MonitoringLoggingSavingsGate[] }>
>;

export type MonitoringLoggingSaving = {
  id: string;
  workspaceId: string;
  title: string;
  kind?: MonitoringLoggingSavingKind;
  gates: { kind: MonitoringLoggingSavingsGate; state: 'passed' | 'blocked' | 'unverified'; explanation?: string }[];
  /** Points to another finding when it removes the same volume first. */
  preferredChangeId?: string;
} & (
  | { state: 'needs-review' | 'blocked' }
  | {
      state: 'estimated';
      impact: 'low' | 'medium' | 'high';
      materiality: MonitoringLoggingSpendMateriality;
      observationWindow: MonitoringReportWindow;
      inputs: { billableGB: number; currentPlan?: LoggingTablePlan; targetPlan?: LoggingTablePlan; rates: MonitoringLoggingSpendRate[] };
      monthlyAmount: { minimumMinor: number; maximumMinor: number; currencyCode: string; minorUnitScale: 0 | 1 | 2 | 3 | 4 };
    }
);

/** API-derived plan; definitions and retirement reminders are reviewed by an engineer. */
export type MonitoringLoggingWave = {
  title: string;
  findingIds: string[];
  risk: 'low' | 'medium' | 'high';
  effortHours?: number;
  costScenarios?: { beforeCostId?: string; afterCostId?: string };
  rollback?: string;
  verifyOnNewerScan: boolean;
} & (
  | { kind: MonitoringLoggingChangeWave; ruleDefinitionIds?: string[] }
  | { kind: 'retirement-review'; retirementReviewAtUtc: string }
);
