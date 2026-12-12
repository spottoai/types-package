import type { AICustomerDecisionBriefOutput, AIChatRetrievalSourceType } from './index.js';
import type { AIChatWorkspaceGraphPayload } from './workspaceGraph.js';
import type { AIChatWorkspaceTimelinePayload } from './workspaceTimeline.js';

export type AIChatWorkspaceArtifactKind =
  | 'metricGroup'
  | 'chart'
  | 'table'
  | 'document'
  | 'resourceList'
  | 'decisionBrief'
  | 'kpi'
  | 'scenario'
  | 'recommendations'
  | 'graph'
  | 'timeline';

export type AIChatWorkspaceArtifactDataMode = 'snapshot' | 'liveView' | 'snapshotWithLiveRefresh';

export type AIChatWorkspacePresentation =
  | 'metricGroup'
  | 'bar'
  | 'line'
  | 'area'
  | 'table'
  | 'resourceList'
  | 'decisionBrief'
  | 'kpi'
  | 'report'
  | 'scenario'
  | 'recommendations'
  | 'graph'
  | 'timeline';

export type AIChatWorkspaceTimeRangePreset = 'P7D' | 'P30D' | 'P90D' | 'P180D' | 'P1Y' | 'currentBillingPeriod' | 'previousBillingPeriod';

export const AI_CHAT_WORKSPACE_CAPABILITIES = [
  {
    viewId: 'azure.security.secureScoreTrend',
    version: 1,
    artifactKind: 'chart',
    presentations: ['line'],
    dataModes: ['snapshot', 'snapshotWithLiveRefresh'],
  },
  {
    viewId: 'azure.cost.subscriptionSpendTrend',
    version: 1,
    artifactKind: 'chart',
    presentations: ['area', 'line'],
    dataModes: ['snapshot', 'snapshotWithLiveRefresh'],
  },
  {
    viewId: 'azure.serviceRetirement.upcoming',
    version: 1,
    artifactKind: 'table',
    presentations: ['table'],
    dataModes: ['snapshot', 'snapshotWithLiveRefresh'],
  },
  {
    viewId: 'azure.governance.complianceSummary',
    version: 1,
    artifactKind: 'metricGroup',
    presentations: ['metricGroup'],
    dataModes: ['snapshot', 'snapshotWithLiveRefresh'],
  },
  {
    viewId: 'azure.resource.metrics',
    version: 1,
    artifactKind: 'chart',
    presentations: ['line', 'area', 'bar'],
    dataModes: ['liveView', 'snapshotWithLiveRefresh'],
  },
  /**
   * Report strategies are fixed, reviewed Portal renderers over existing report-domain loaders and
   * pure models. The model selects only the strategy, an authorized subject reference and a title;
   * it never supplies report data, markup, endpoint names or URLs.
   */
  {
    viewId: 'security.landscape',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'cost.changeWaterfall',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'changes.recent',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'cost.analysis',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'cost.tree',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'commitments.planning',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'licensing.hybridBenefit',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'governance.posture',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'backups.posture',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  {
    viewId: 'retirement.tracker',
    version: 1,
    artifactKind: 'document',
    presentations: ['report'],
    dataModes: ['liveView'],
  },
  /**
   * Generic views are server-produced snapshots over an authorized tool result already held by the
   * turn. They have no live recipe and no endpoint binding: the API builds the payload from the same
   * shaped tool output that grounded the answer, so the model never selects data, endpoint or shape.
   */
  {
    viewId: 'genericTable',
    version: 1,
    artifactKind: 'table',
    presentations: ['table'],
    dataModes: ['snapshot'],
  },
  {
    viewId: 'genericBarChart',
    version: 1,
    artifactKind: 'chart',
    presentations: ['bar'],
    dataModes: ['snapshot'],
  },
  {
    viewId: 'genericLineChart',
    version: 1,
    artifactKind: 'chart',
    presentations: ['line'],
    dataModes: ['snapshot'],
  },
  {
    viewId: 'genericKpi',
    version: 1,
    artifactKind: 'kpi',
    presentations: ['kpi'],
    dataModes: ['snapshot'],
  },
  /** A bounded, server-produced relationship snapshot; topology never comes from model intent. */
  {
    viewId: 'cloud.relationships.graph',
    version: 1,
    artifactKind: 'graph',
    presentations: ['graph'],
    dataModes: ['snapshot'],
  },
  /** A server-priced what-if comparison (for example a VM's sizes and OS disk tiers); the client only selects and sums. */
  {
    viewId: 'genericScenario',
    version: 1,
    artifactKind: 'scenario',
    presentations: ['scenario'],
    dataModes: ['snapshot'],
  },
  /** Up to five recommendation cards a reader can open, ask about or prioritise. */
  {
    viewId: 'genericRecommendations',
    version: 1,
    artifactKind: 'recommendations',
    presentations: ['recommendations'],
    dataModes: ['snapshot'],
  },
  /** A bounded, server-built timeline of live alerts, Activity Log changes and Service Health events; never model-authored. */
  {
    viewId: 'cloud.activity.timeline',
    version: 1,
    artifactKind: 'timeline',
    presentations: ['timeline'],
    dataModes: ['snapshot'],
  },
] as const;

export const AI_CHAT_WORKSPACE_GENERIC_VIEW_IDS = [
  'genericTable',
  'genericBarChart',
  'genericLineChart',
  'genericKpi',
  'cloud.relationships.graph',
  'genericScenario',
  'genericRecommendations',
  'cloud.activity.timeline',
] as const;
export const AI_CHAT_REPORT_STRATEGY_IDS = [
  'security.landscape@1',
  'cost.changeWaterfall@1',
  'changes.recent@1',
  'cost.analysis@1',
  'cost.tree@1',
  'commitments.planning@1',
  'licensing.hybridBenefit@1',
  'governance.posture@1',
  'backups.posture@1',
  'retirement.tracker@1',
] as const;

export type AIChatWorkspaceCapability = (typeof AI_CHAT_WORKSPACE_CAPABILITIES)[number];
export type AIChatWorkspaceViewId = AIChatWorkspaceCapability['viewId'];
export type AIChatWorkspaceGenericViewId = (typeof AI_CHAT_WORKSPACE_GENERIC_VIEW_IDS)[number];
export type AIChatReportStrategyId = (typeof AI_CHAT_REPORT_STRATEGY_IDS)[number];
/** View ids that resolve to a registered live-data recipe. Generic snapshot views never do. */
export type AIChatWorkspaceLiveViewId = Exclude<AIChatWorkspaceViewId, AIChatWorkspaceGenericViewId>;
export type AIChatWorkspaceCapabilityVersion = AIChatWorkspaceCapability['version'];

/** Immutable identity of the registry view that produced an artifact, pinned by both registries. */
export interface AIChatWorkspaceArtifactViewIdentity {
  viewId: AIChatWorkspaceViewId;
  version: 1;
}

export interface AIChatWorkspaceArtifactIntent {
  schemaVersion: 1;
  /** Generic snapshot views are never requestable: the API produces them from its own tool results. */
  viewId: AIChatWorkspaceLiveViewId;
  /** Question-shaped plain text only. The server validates and carries it; renderers never interpret it as markup. */
  title?: string;
  presentationHint?: AIChatWorkspacePresentation;
  subjectRefs: string[];
  requestedMeasureKeys?: string[];
  requestedTimeRange?: AIChatWorkspaceTimeRangePreset;
}

export interface AIChatWorkspaceSecureScoreTrendBinding {
  bindingKind: 'secureScoreTrend';
  companyId: string;
  subscriptionIds: string[];
  timeRange: Extract<AIChatWorkspaceTimeRangePreset, 'P30D' | 'P90D' | 'P180D' | 'P1Y'>;
}

export interface AIChatWorkspaceSubscriptionSpendTrendBinding {
  bindingKind: 'subscriptionSpendTrend';
  companyId: string;
  subscriptionIds: string[];
  timeRange: Extract<AIChatWorkspaceTimeRangePreset, 'P30D' | 'P90D' | 'P180D' | 'P1Y' | 'currentBillingPeriod' | 'previousBillingPeriod'>;
  costBasis: 'actual' | 'amortized';
}

export interface AIChatWorkspaceUpcomingRetirementsBinding {
  bindingKind: 'upcomingRetirements';
  companyId: string;
  subscriptionIds: string[];
  horizonDays: 30 | 90 | 180 | 365;
}

export interface AIChatWorkspaceComplianceSummaryBinding {
  bindingKind: 'complianceSummary';
  companyId: string;
  subscriptionIds: string[];
}

export interface AIChatWorkspaceResourceMetricsBinding {
  bindingKind: 'resourceMetrics';
  companyId: string;
  subscriptionId: string;
  resourceId: string;
  metricKeys: string[];
  timeRange: Extract<AIChatWorkspaceTimeRangePreset, 'P7D' | 'P30D' | 'P90D'>;
}

/**
 * Server-issued scope of a live report shown in a Space answer. It names the Space and the selection the report was
 * bound against; it never authorizes anything. Every load re-resolves the Space for the viewer and keeps only the
 * subscriptions the Space still selects whole, so a stale or edited copy cannot widen what the report shows.
 */
export interface AIChatWorkspaceSpaceScope {
  spaceId: string;
  revision: number;
  /** Digest of the Space selection (whole and narrowed subscriptions with their filters) at answer time. */
  selectionFingerprint: string;
  /** Space subscriptions narrowed by resource group, tag or scope, and so left out of a whole-subscription report. */
  narrowedSubscriptionCount: number;
}

type AIChatWorkspaceReportStrategyBindingBase<StrategyId extends AIChatReportStrategyId> = {
  bindingKind: 'reportStrategy';
  strategyId: StrategyId;
  companyId: string;
  subscriptionIds: string[];
  /** Present only on reports in a Space answer; the report then shows only the Space's whole subscriptions. */
  spaceScope?: AIChatWorkspaceSpaceScope;
};

export type AIChatWorkspaceReportStrategyBinding<StrategyId extends AIChatReportStrategyId = AIChatReportStrategyId> =
  AIChatWorkspaceReportStrategyBindingBase<StrategyId> &
    (StrategyId extends 'changes.recent@1'
      ? { requestedTimeRange?: Extract<AIChatWorkspaceTimeRangePreset, 'P7D' | 'P30D' | 'P90D'> }
      : { requestedTimeRange?: never });

export interface AIChatWorkspaceViewBindingMap {
  'azure.security.secureScoreTrend': AIChatWorkspaceSecureScoreTrendBinding;
  'azure.cost.subscriptionSpendTrend': AIChatWorkspaceSubscriptionSpendTrendBinding;
  'azure.serviceRetirement.upcoming': AIChatWorkspaceUpcomingRetirementsBinding;
  'azure.governance.complianceSummary': AIChatWorkspaceComplianceSummaryBinding;
  'azure.resource.metrics': AIChatWorkspaceResourceMetricsBinding;
  'security.landscape': AIChatWorkspaceReportStrategyBinding<'security.landscape@1'>;
  'cost.changeWaterfall': AIChatWorkspaceReportStrategyBinding<'cost.changeWaterfall@1'>;
  'changes.recent': AIChatWorkspaceReportStrategyBinding<'changes.recent@1'>;
  'cost.analysis': AIChatWorkspaceReportStrategyBinding<'cost.analysis@1'>;
  'cost.tree': AIChatWorkspaceReportStrategyBinding<'cost.tree@1'>;
  'commitments.planning': AIChatWorkspaceReportStrategyBinding<'commitments.planning@1'>;
  'licensing.hybridBenefit': AIChatWorkspaceReportStrategyBinding<'licensing.hybridBenefit@1'>;
  'governance.posture': AIChatWorkspaceReportStrategyBinding<'governance.posture@1'>;
  'backups.posture': AIChatWorkspaceReportStrategyBinding<'backups.posture@1'>;
  'retirement.tracker': AIChatWorkspaceReportStrategyBinding<'retirement.tracker@1'>;
}

export interface AIChatWorkspaceViewPresentationMap {
  'azure.security.secureScoreTrend': 'line';
  'azure.cost.subscriptionSpendTrend': 'area' | 'line';
  'azure.serviceRetirement.upcoming': 'table';
  'azure.governance.complianceSummary': 'metricGroup';
  'azure.resource.metrics': 'line' | 'area' | 'bar';
  'security.landscape': 'report';
  'cost.changeWaterfall': 'report';
  'changes.recent': 'report';
  'cost.analysis': 'report';
  'cost.tree': 'report';
  'commitments.planning': 'report';
  'licensing.hybridBenefit': 'report';
  'governance.posture': 'report';
  'backups.posture': 'report';
  'retirement.tracker': 'report';
}

export type AIChatWorkspaceResolvedBinding = AIChatWorkspaceViewBindingMap[AIChatWorkspaceLiveViewId];

export type AIChatWorkspaceRefreshMode = 'manual' | 'onOpen';

interface AIChatWorkspaceLiveViewRecipeBase<ViewId extends AIChatWorkspaceLiveViewId> {
  viewId: ViewId;
  version: 1;
  presentation: AIChatWorkspaceViewPresentationMap[ViewId];
  binding: AIChatWorkspaceViewBindingMap[ViewId];
  refresh: AIChatWorkspaceRefreshMode;
}

export type AIChatWorkspaceLiveViewRecipe = {
  [ViewId in AIChatWorkspaceLiveViewId]: AIChatWorkspaceLiveViewRecipeBase<ViewId>;
}[AIChatWorkspaceLiveViewId];

export type AIChatWorkspaceCoverage = 'complete' | 'partial' | 'unavailable' | 'stale' | 'not-collected';

export type AIChatWorkspaceProvenanceReasonCode = 'partialSubscriptionCoverage' | 'sourceStale' | 'sourceUnavailable' | 'notCollected' | 'truncated';

export interface AIChatWorkspaceArtifactProvenance {
  citationIds: string[];
  sourceTypes: AIChatRetrievalSourceType[];
  sourceAsOf?: string;
  coverage: AIChatWorkspaceCoverage;
  reasonCode?: AIChatWorkspaceProvenanceReasonCode;
}

/**
 * Where a visual sits inside the answer (interactive answers, 1.1.24). `afterSection` places it right after the bold
 * section label it illustrates; without an anchor (or when the label is not found) it follows the whole answer.
 */
export type AIChatWorkspaceArtifactAnchor = { kind: 'afterLead' } | { kind: 'afterSection'; sectionLabel: string };

export interface AIChatWorkspaceArtifactPlacement {
  region: 'afterAnswer';
  order: number;
  anchor?: AIChatWorkspaceArtifactAnchor;
  /** Visuals sharing a pair id may render side by side on wide screens. */
  pairId?: string;
}

export const AI_CHAT_WORKSPACE_DRILL_DOWN_IDS = ['subject.explain@1', 'dimension.breakdown@1', 'period.explain@1', 'option.explain@1'] as const;
export type AIChatWorkspaceDrillDownId = (typeof AI_CHAT_WORKSPACE_DRILL_DOWN_IDS)[number];

/**
 * Clickable elements of a chart (category points) or table (rows). `elementKeys` and `prompts` are parallel to the
 * elements; an empty key means that element is not drillable. A click sends only the opaque key back
 * (`AIChatDrillDownInvocationV1`); the server re-reads its own binding and rebuilds the question.
 */
export interface AIChatWorkspaceDrillDownV1 {
  drillDownId: AIChatWorkspaceDrillDownId;
  elementKeys: string[];
  /** The exact question a click sends, written by the server. */
  prompts: string[];
}

export const AI_CHAT_WORKSPACE_DRILL_DOWN_LIMITS_V1 = Object.freeze({
  elementsPerArtifact: 60,
  elementKeyChars: 16,
  promptChars: 200,
} as const);

/** Composition-chart and sparkline bounds (Milestone 3). */
export const AI_CHAT_WORKSPACE_COMPOSITION_LIMITS_V1 = Object.freeze({ slices: 8 } as const);
export const AI_CHAT_WORKSPACE_SPARKLINE_LIMITS_V1 = Object.freeze({ points: 31 } as const);

/**
 * A per-row trend drawn inside a numeric table column (for example a utilisation p95 with its daily p95 behind it).
 * `values` is parallel to the table rows; a null row or a null point is a gap, never zero.
 */
export interface AIChatWorkspaceTableSparkline {
  values: Array<Array<number | null> | null>;
  axisMax?: number;
}

export interface AIChatWorkspaceArtifactTruncation {
  rowsOmitted: number;
  reason: string;
}

export interface AIChatWorkspaceInternalLink {
  kind: 'internal';
  label: string;
  portalRoute: string;
}

export interface AIChatWorkspaceExternalLink {
  kind: 'external';
  label: string;
  externalUrl: string;
  /** Product guides on docs.spotto.ai link to the page's web version, never its Markdown rendition. */
  externalHost: 'portal.azure.com' | 'learn.microsoft.com' | 'docs.spotto.ai';
}

export type AIChatWorkspaceLink = AIChatWorkspaceInternalLink | AIChatWorkspaceExternalLink;
export type AIChatWorkspaceLinkTable = Record<string, AIChatWorkspaceLink>;

export type AIChatWorkspaceMetricUnit = 'count' | 'percentage' | 'score' | 'currency' | 'duration' | 'bytes' | 'ratio' | 'other';

export interface AIChatWorkspaceMetricDelta {
  value: number;
  direction: 'increase' | 'decrease' | 'unchanged';
  comparisonLabel: string;
}

export interface AIChatWorkspaceMetric {
  key: string;
  label: string;
  semantic: string;
  value: number;
  unit: AIChatWorkspaceMetricUnit;
  currencyCode?: string;
  delta?: AIChatWorkspaceMetricDelta;
  citationIds: string[];
}

export interface AIChatWorkspaceMetricGroupPayload {
  metrics: AIChatWorkspaceMetric[];
}

export interface AIChatWorkspaceChartPoint {
  x: string | number;
  /** `null` is a gap (no observation for that x); renderers break the line rather than drawing zero. */
  y: number | null;
  citationIds?: string[];
}

/** Money basis vocabulary shared by KPI tiles, chart value axes and table money columns (WP-G). */
export type AIChatWorkspaceMoneyBasis = 'billed' | 'amortized' | 'projected' | 'estimated' | 'stable-savings';

export interface AIChatWorkspaceChartSeries {
  key: string;
  label: string;
  points: AIChatWorkspaceChartPoint[];
}

export interface AIChatWorkspaceChartAxis {
  type: 'category' | 'time' | 'number';
  label?: string;
  unit?: AIChatWorkspaceMetricUnit;
  currencyCode?: string;
}

export type AIChatWorkspaceChartAnnotation =
  | { kind: 'point'; x: string | number; label: string }
  | { kind: 'threshold'; y: number; label: string }
  | { kind: 'range'; fromX: string | number; toX: string | number; label: string };

export interface AIChatWorkspaceChartPayload {
  /**
   * `composition` shows a reconciled mix: one series of 2..8 non-negative parts of a positive whole over category slices
   * (an "Other" remainder included), never percentages and never annotations.
   */
  chartType: 'bar' | 'line' | 'area' | 'composition';
  /** 1..8 series; more than one series is a multi-series chart (grouped, or stacked when `stacked`). */
  series: AIChatWorkspaceChartSeries[];
  xAxis: AIChatWorkspaceChartAxis;
  yAxis: AIChatWorkspaceChartAxis;
  /** Bars only. */
  stacked?: boolean;
  annotations?: AIChatWorkspaceChartAnnotation[];
  /** WP-G value presentation, additive to the axis descriptors. */
  valueUnit?: string;
  valueFormat?: 'money' | 'number' | 'percent';
  currencyCode?: string;
  basis?: AIChatWorkspaceMoneyBasis;
  xAxisLabel?: string;
  yAxisLabel?: string;
  drillDown?: AIChatWorkspaceDrillDownV1;
}

/** WP-G KPI row: 1..6 tiles of server-computed values with optional server-decided deltas. */
export type AIChatWorkspaceKpiValue =
  | { kind: 'money'; amount: string; currencyCode: string; basis: AIChatWorkspaceMoneyBasis }
  | { kind: 'number'; value: number; unit?: string }
  | { kind: 'percent'; value: number }
  | { kind: 'text'; text: string };

export interface AIChatWorkspaceKpiDelta {
  value: number;
  kind: 'absolute' | 'percent';
  direction: 'up' | 'down' | 'flat';
  /** Server decides from the measure's polarity: spend up is bad, secure score up is good. */
  sentiment: 'good' | 'bad' | 'neutral';
  period: string;
}

export interface AIChatWorkspaceKpiTile {
  id: string;
  label: string;
  value: AIChatWorkspaceKpiValue;
  delta?: AIChatWorkspaceKpiDelta;
  caption?: string;
  link?: AIChatWorkspaceLink;
}

export interface AIChatWorkspaceKpiPayload {
  tiles: AIChatWorkspaceKpiTile[];
}

export type AIChatWorkspaceTableColumnType = 'string' | 'number' | 'currency' | 'date' | 'resource';
export type AIChatWorkspaceTableCell = string | number | null;

export type AIChatWorkspaceTableColumnKind = 'text' | 'number' | 'money' | 'percent' | 'date' | 'link';

export interface AIChatWorkspaceTableColumn {
  key: string;
  label: string;
  type: AIChatWorkspaceTableColumnType;
  align?: 'start' | 'center' | 'end';
  currencyCode?: string;
  /** WP-G presentation kind; `type` stays for older renderers. */
  kind?: AIChatWorkspaceTableColumnKind;
  basis?: AIChatWorkspaceMoneyBasis;
  /** Default true for number/money/percent/date columns, false for text unless set. */
  sortable?: boolean;
}

export interface AIChatWorkspaceTablePayload {
  columns: AIChatWorkspaceTableColumn[];
  rows: Array<Record<string, AIChatWorkspaceTableCell>>;
  totals?: Record<string, AIChatWorkspaceTableCell>;
  sort?: { key: string; direction: 'ascending' | 'descending' };
  /** WP-G initial sort applied by the renderer; `columnId` is a column key. */
  defaultSort?: { columnId: string; direction: 'asc' | 'desc' };
  /** Total rows in the source when `rows` was capped, so the renderer can say "showing N of M". */
  totalRowCount?: number;
  /**
   * Parallel to `rows`. Each entry lists the `links` keys that apply to that row, so a table row can
   * offer the same server-constructed internal/external navigation a resource list already does.
   * Keys that are absent from `links` are ignored by the renderer.
   */
  rowLinks?: string[][];
  drillDown?: AIChatWorkspaceDrillDownV1;
  /** Keyed by a numeric column's key. */
  sparklines?: Record<string, AIChatWorkspaceTableSparkline>;
}

/**
 * What-if comparison (1.1.24): up to three independent choices for one subject (a VM's size, its OS disk tier), each a
 * list of server-priced options. The client adds the chosen options' server prices and never prices anything itself.
 * `drillDown` is parallel to the first choice's options. Travels without a `view` until a view id is registered.
 */
export interface AIChatWorkspaceScenarioOption {
  optionId: string;
  label: string;
  group: 'current' | 'recommended' | 'burstable' | 'tradeOff' | 'alternative';
  monthlyCost: number;
  /** Keyed by `metrics[].key`. */
  values?: Record<string, number | string | boolean | null>;
  notes?: string[];
  warnings?: string[];
  /** Capability tokens this option brings (`premiumDisk`) and needs from the other chosen options. */
  provides?: string[];
  requires?: string[];
}

/** One choice of a what-if comparison (a VM's size, its OS disk tier). */
export interface AIChatWorkspaceScenarioDimension {
  key: string;
  label: string;
  currentOptionId: string;
  /**
   * The option the comparison opens on (1.1.31), when the question is about one option ("What would change if vm-app-01
   * moved to Standard_D4as_v4?"). Must be one of `options`. Without it the client opens on the first recommended option.
   */
  selectedOptionId?: string;
  options: AIChatWorkspaceScenarioOption[];
}

export interface AIChatWorkspaceScenarioPayload {
  subjectLabel: string;
  currencyCode: string;
  costBasis: 'list' | 'billed' | 'estimated';
  costNote?: string;
  /** 1..3 choices of 2..12 options each. */
  dimensions: AIChatWorkspaceScenarioDimension[];
  metrics: Array<{
    key: string;
    label: string;
    format: 'number' | 'percent' | 'gb' | 'score' | 'text';
    better?: 'higher' | 'lower';
    /** Values above this are flagged (projected utilisation over a safe limit). */
    warnAbove?: number;
  }>;
  drillDown?: AIChatWorkspaceDrillDownV1;
}

/** Recommendation cards (1.1.24): 1..5 recommendations a reader can open, ask about or prioritise. */
export interface AIChatWorkspaceRecommendationCard {
  recommendationId: string;
  subscriptionId: string;
  title: string;
  category?: string;
  impact?: string;
  effort?: string;
  resourceCount?: number;
  scopeLabel?: string;
  savings?: { monthly: number; minimum?: number; currencyCode: string };
  summary?: string;
  /** At most four quick steps. */
  steps?: string[];
  /** Affected resources, for actions taken from the card (at most 50). */
  resourceIds?: string[];
  /** Key into the artifact's `links` (an internal link to the recommendation). */
  linkKey: string;
}

export interface AIChatWorkspaceRecommendationCardsPayload {
  items: AIChatWorkspaceRecommendationCard[];
  drillDown?: AIChatWorkspaceDrillDownV1;
}

export type AIChatWorkspaceDocumentBlock =
  | { kind: 'heading'; level: 2 | 3 | 4; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'keyValue'; pairs: Array<{ key: string; value: string }> }
  | { kind: 'callout'; tone: 'info' | 'warn' | 'risk'; text: string }
  | { kind: 'tableRef'; artifactId: string }
  | { kind: 'chartRef'; artifactId: string }
  | { kind: 'resourceRef'; resourceRefId: string };

export interface AIChatWorkspaceDocumentPayload {
  blocks: AIChatWorkspaceDocumentBlock[];
}

export interface AIChatWorkspaceResourceListItem {
  resourceRefId: string;
  displayName: string;
  resourceType: string;
  subscriptionLabel: string;
  monthlyCost?: { value: number; currencyCode: string; basis: 'actual' | 'amortized' };
  tags?: Record<string, string>;
}

export interface AIChatWorkspaceResourceListPayload {
  resources: AIChatWorkspaceResourceListItem[];
}

export interface AIChatWorkspaceDecisionBriefPayload {
  value: AICustomerDecisionBriefOutput;
  citationIds: string[];
  assumptions: string[];
  sourceLimitations: string[];
}

export interface AIChatWorkspaceArtifactBase {
  schemaVersion: 1;
  artifactId: string;
  turnId: string;
  kind: AIChatWorkspaceArtifactKind;
  dataMode: AIChatWorkspaceArtifactDataMode;
  /**
   * Registry view that produced this artifact. Optional while older producers drain; required in
   * practice for snapshot-only artifacts so replay and the client registry can pin `viewId@version`.
   */
  view?: AIChatWorkspaceArtifactViewIdentity;
  title: string;
  subtitle?: string;
  createdAt: string;
  accessibleSummary: string;
  placement: AIChatWorkspaceArtifactPlacement;
  provenance: AIChatWorkspaceArtifactProvenance;
  truncated?: AIChatWorkspaceArtifactTruncation;
  links?: AIChatWorkspaceLinkTable;
}

type AIChatWorkspaceSnapshotContent =
  | { kind: 'metricGroup'; snapshot: { payload: AIChatWorkspaceMetricGroupPayload } }
  | { kind: 'chart'; snapshot: { payload: AIChatWorkspaceChartPayload } }
  | { kind: 'table'; snapshot: { payload: AIChatWorkspaceTablePayload } }
  | { kind: 'document'; snapshot: { payload: AIChatWorkspaceDocumentPayload } }
  | { kind: 'resourceList'; snapshot: { payload: AIChatWorkspaceResourceListPayload } }
  | { kind: 'decisionBrief'; snapshot: { payload: AIChatWorkspaceDecisionBriefPayload } }
  | { kind: 'kpi'; snapshot: { payload: AIChatWorkspaceKpiPayload } }
  | { kind: 'scenario'; snapshot: { payload: AIChatWorkspaceScenarioPayload } }
  | { kind: 'recommendations'; snapshot: { payload: AIChatWorkspaceRecommendationCardsPayload } }
  | { kind: 'graph'; snapshot: { payload: AIChatWorkspaceGraphPayload } }
  | { kind: 'timeline'; snapshot: { payload: AIChatWorkspaceTimelinePayload } };

type AIChatWorkspaceChartRecipe = Extract<
  AIChatWorkspaceLiveViewRecipe,
  { viewId: 'azure.security.secureScoreTrend' | 'azure.cost.subscriptionSpendTrend' | 'azure.resource.metrics' }
>;
type AIChatWorkspaceTableRecipe = Extract<AIChatWorkspaceLiveViewRecipe, { viewId: 'azure.serviceRetirement.upcoming' }>;
type AIChatWorkspaceMetricGroupRecipe = Extract<AIChatWorkspaceLiveViewRecipe, { viewId: 'azure.governance.complianceSummary' }>;
type AIChatWorkspaceReportStrategyRecipe = Extract<
  AIChatWorkspaceLiveViewRecipe,
  {
    viewId:
      | 'security.landscape'
      | 'cost.changeWaterfall'
      | 'changes.recent'
      | 'cost.analysis'
      | 'cost.tree'
      | 'commitments.planning'
      | 'licensing.hybridBenefit'
      | 'governance.posture'
      | 'backups.posture'
      | 'retirement.tracker';
  }
>;

export type AIChatWorkspaceSnapshotArtifact = AIChatWorkspaceArtifactBase & { dataMode: 'snapshot' } & AIChatWorkspaceSnapshotContent;

export type AIChatWorkspaceLiveViewArtifact = AIChatWorkspaceArtifactBase &
  (
    | { kind: 'chart'; dataMode: 'liveView'; liveView: AIChatWorkspaceChartRecipe }
    | { kind: 'table'; dataMode: 'liveView'; liveView: AIChatWorkspaceTableRecipe }
    | { kind: 'metricGroup'; dataMode: 'liveView'; liveView: AIChatWorkspaceMetricGroupRecipe }
    | { kind: 'document'; dataMode: 'liveView'; liveView: AIChatWorkspaceReportStrategyRecipe }
  );

export type AIChatWorkspaceSnapshotWithLiveRefreshArtifact = AIChatWorkspaceArtifactBase &
  (
    | {
        kind: 'chart';
        dataMode: 'snapshotWithLiveRefresh';
        snapshot: { payload: AIChatWorkspaceChartPayload };
        liveView: AIChatWorkspaceChartRecipe;
      }
    | {
        kind: 'table';
        dataMode: 'snapshotWithLiveRefresh';
        snapshot: { payload: AIChatWorkspaceTablePayload };
        liveView: AIChatWorkspaceTableRecipe;
      }
    | {
        kind: 'metricGroup';
        dataMode: 'snapshotWithLiveRefresh';
        snapshot: { payload: AIChatWorkspaceMetricGroupPayload };
        liveView: AIChatWorkspaceMetricGroupRecipe;
      }
  );

export type AIChatWorkspaceArtifact =
  | AIChatWorkspaceSnapshotArtifact
  | AIChatWorkspaceLiveViewArtifact
  | AIChatWorkspaceSnapshotWithLiveRefreshArtifact;

export interface AIChatWorkspaceArtifactSummary {
  artifactId: string;
  turnId: string;
  kind: AIChatWorkspaceArtifactKind;
  dataMode: AIChatWorkspaceArtifactDataMode;
  title: string;
  accessibleSummary: string;
  sourceAsOf?: string;
  coverage: AIChatWorkspaceCoverage;
  truncated?: AIChatWorkspaceArtifactTruncation;
  supportedActions: Array<'expand' | 'refresh' | 'downloadCsv' | 'downloadPng' | 'downloadDocx'>;
  /**
   * Where the artifact sat in its answer (1.1.28), so a reloaded answer keeps visuals after their sections and can
   * still be presented as slides before each visual is lazily loaded. Optional: older summaries have none.
   */
  placement?: AIChatWorkspaceArtifactPlacement;
}

export type AIChatWorkspaceArtifactFailureReason = 'validationFailed' | 'budgetExceeded' | 'unavailable' | 'unsupported';
