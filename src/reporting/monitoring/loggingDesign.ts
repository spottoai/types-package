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
  affectedNodeIds: string[];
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

export type MonitoringLoggingSaving = {
  id: string;
  workspaceId: string;
  title: string;
  gates: { kind: (typeof MONITORING_LOGGING_SAVINGS_GATES)[number]; state: 'passed' | 'blocked' | 'unverified'; explanation?: string }[];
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
  | { kind: 'contain-risk' | 'collect-consistently' | 'move-telemetry' | 'consolidate-routing'; ruleDefinitionIds?: string[] }
  | { kind: 'retirement-review'; retirementReviewAtUtc: string }
);
