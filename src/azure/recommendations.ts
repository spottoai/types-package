import type { Comment, CommentScope, RecommendationHistory } from './recommendationState';
import type { ProviderScope } from '../common/provider';
import type { ImpersonationAttribution } from '../identity/userImpersonation';
export * from './benefitAssessmentAdmission';
export * from './reportAssessmentBindings';
export type { CommitmentUnusedValueEvidence, CommitmentUnusedValueContext } from './commitmentUnusedValue';
export { isCommitmentUnusedValueEvidence } from './commitmentUnusedValue';
import { SecurityAssessmentStatus, SecurityImpact, SubscriptionSecurityStatus } from './security';
import { SubscriptionSummaryLite } from './subscriptions';
import type {
  CostSavingsAggregationPolicy,
  CostSavingsSpendBasis,
  CostSavingsSummary,
  CurrencySavingsGroup,
  SavingsPotential,
  VmPricePerformanceInsights,
} from './views';
import type { HaloRoutingOverrides } from '../integrations/halo';
import type { AutotaskShareOverrides } from '../integrations/autotask';
import type { AzureDevOpsShareOverrides } from '../integrations/azureDevOps';
import type { GitHubShareOverrides } from '../integrations/github';
import type { Tags } from '../tags';
import type { AzurePortalVersionedArtifact } from './portalArtifacts';
import type { RecommendationSystemTrackClassification } from './recommendationTracks';
import type { LicensingRecommendationRenderData } from './licensing';
import type { ResourceSimpleOptimizationProfile } from './resourceOptimization';
import type { CostComposition, EstimateLens } from './costComposition.js';
import type {
  PortfolioSavingsContributionV2,
  RecommendationSavingsUnavailableReason,
  SavingsAggregateV2,
  ScenarioSavingsPotentialV2,
} from './savings.js';
import type { MetricAggregationType } from './metrics.js';
export enum RecommendationCategory {
  Cost = 'Cost',
  Performance = 'Performance',
  Reliability = 'Reliability',
  Security = 'Security',
  Compliance = 'Compliance',
  OperationalExcellence = 'OperationalExcellence',
  OperationalExcellenceAlternative = 'Operational Excellence',
}

export type RecommendationPriorityTier = 'must_do' | 'normal';
export type RecommendationCostImpactUnit = 'percent';
export type EffortEstimateProfileName = 'clickops' | 'devops' | 'enterprise';

export interface RecommendationBaseScores {
  cost_optimization: number;
  security: number;
  performance: number;
  reliability: number;
  compliance: number;
  operational_excellence: number;
}

export interface RecommendationEffortEstimateBreakdown {
  discovery: number;
  implementation: number;
  validation: number;
  rollbackPlanning: number;
  coordination: number;
}

export interface RecommendationEffortEstimateProfile {
  effortHours: number;
  breakdown: RecommendationEffortEstimateBreakdown;
  reason: string;
}

export interface RecommendationEffortEstimateProfiles {
  clickops: RecommendationEffortEstimateProfile;
  devops: RecommendationEffortEstimateProfile;
  enterprise: RecommendationEffortEstimateProfile;
}

export interface RecommendationBulkEffortEstimateProfile {
  setupHours: number;
  perResourceHours: number;
  validationHours: number;
}

export interface RecommendationBulkEffortEstimateProfiles {
  clickops: RecommendationBulkEffortEstimateProfile;
  devops: RecommendationBulkEffortEstimateProfile;
  enterprise: RecommendationBulkEffortEstimateProfile;
}

export interface RecommendationBulkEffortEstimates {
  supported: boolean;
  threshold: number;
  profiles: RecommendationBulkEffortEstimateProfiles;
}

export interface RecommendationEffortEstimates {
  profiles: RecommendationEffortEstimateProfiles;
  bulk: RecommendationBulkEffortEstimates;
  overridden?: boolean;
  lastUpdatedAt?: string;
  notes?: string;
}

export interface RecommendationActionImpactAssessment {
  downtime: string;
  dataLoss: string;
  accessImpact: string;
  dependencies: string;
}

export type RecommendationActionRiskLevel = 'low' | 'medium' | 'high';

/**
 * Groups recommendation actions the way customers grant Spotto access to them.
 * Values are only ever added; an existing value's meaning never changes.
 * - `configuration`: reversible setting changes, both security (minimum TLS, HTTPS only, public access, FTP) and app settings (HTTP/2, Always On).
 * - `rightsize`: size or tier changes such as VM size, disk tier, App Service plan SKU or database tier.
 * - `power`: deallocate, start, pause or resume a resource.
 * - `licensing`: licence settings such as Azure Hybrid Benefit.
 * - `cleanup`: deletes an unused resource that holds no customer data. Never used for data resources.
 */
export const RECOMMENDATION_ACTION_FIX_TYPES = ['configuration', 'rightsize', 'power', 'licensing', 'cleanup'] as const;

export type RecommendationActionFixType = (typeof RECOMMENDATION_ACTION_FIX_TYPES)[number];

export function isRecommendationActionFixType(value: unknown): value is RecommendationActionFixType {
  return typeof value === 'string' && (RECOMMENDATION_ACTION_FIX_TYPES as readonly string[]).includes(value);
}

export interface RecommendationActionRollback {
  supported: boolean;
  /** Published recovery capability. When absent, supported alone does not imply Undo from history. */
  mode?: OneClickFixRollbackMode;
  description: string;
  limitations: string[];
}

/** A reviewed final setting value. The current resource value is obtained separately. */
export type RecommendationActionPlannedSettingChange = { property: string; label: string } & (
  | { targetValue: string | number | boolean; targetParameter?: never }
  | { targetParameter: string; targetValue?: never }
);

export interface RecommendationActionCheck {
  label: string;
  description: string;
}

export interface RecommendationActionLink {
  label: string;
  url: string;
}

export interface RecommendationActionPostValidation {
  label: string;
  description: string;
  expectedResult: string;
  links?: RecommendationActionLink[];
}

export type RecommendationActionPermissionProvider = 'azure-rbac';

export type RecommendationActionPermissionScope = 'targetResource' | 'resourceGroup' | 'subscription' | 'tenant';

export interface RecommendationActionPermissionRequirement {
  label: string;
  name: string;
  reason: string;
  links?: RecommendationActionLink[];
}

export interface RecommendationActionLeastPrivilegeRole {
  label: string;
  description: string;
}

export interface RecommendationActionSuggestedRole {
  label: string;
  roleName: string;
  roleDefinitionId?: string;
  reason: string;
}

export interface RecommendationActionRequiredPermissions {
  provider: RecommendationActionPermissionProvider;
  scope: RecommendationActionPermissionScope;
  actions: RecommendationActionPermissionRequirement[];
  dataActions: RecommendationActionPermissionRequirement[];
  leastPrivilegeRole?: RecommendationActionLeastPrivilegeRole;
  suggestedRoles?: RecommendationActionSuggestedRole[];
}

export interface RecommendationActionDefinition {
  verified: boolean;
  /** The cleanup action passed its scoped before-state audit and deletion labs. */
  cleanupAuditVersion?: string;
  actionDefinitionId?: string;
  /**
   * Fix type of the executable action, copied from its action definition by the engine.
   * Absent on recommendations published before fix types existed; consumers treat absence as unknown.
   */
  fixType?: RecommendationActionFixType;
  /** Version of the verified action, including its reviewed permissions and parameters. */
  actionVersion?: string;
  title: string;
  description: string;
  estimatedDuration: string;
  riskLevel: RecommendationActionRiskLevel;
  requiredPermissions?: RecommendationActionRequiredPermissions;
  impactAssessment: RecommendationActionImpactAssessment;
  rollback: RecommendationActionRollback;
  /** Intended settings published from the verified action, before any provider writes. */
  plannedSettingChanges?: RecommendationActionPlannedSettingChange[];
  humanPreChecks: RecommendationActionCheck[];
  postValidation: RecommendationActionPostValidation[];
}

export type RecommendationActionMetadata = RecommendationActionDefinition;

export type RecommendationImplementActionImpactAssessment = RecommendationActionImpactAssessment;

export type RecommendationImplementAction = RecommendationActionMetadata;

export type RecommendationFixState = 'ready' | 'needsAccess' | 'needsCheck' | 'mixed' | 'manual';

/** Read-time status for one subscription, including narrower permissions when target evidence is available. */
export type RecommendationFixSubscriptionReadiness = {
  providerScopeId: string;
  cloudAccountId: string;
  checkedAt?: string;
} & (
  | { state: 'ready' }
  | { state: 'needsAccess'; reason: 'disabled' | 'missingPermissions'; missingActions?: string[] }
  | { state: 'needsCheck'; reason: 'unknownAccess' | 'staleAccess' | 'incompleteTargetCoverage' }
  | { state: 'mixed'; readyResourceCount: number; needsAccessResourceCount: number; needsCheckResourceCount: number }
);

export type RecommendationFixReadiness =
  | { state: 'manual' }
  | { state: 'needsCheck'; reason: 'missingFixType' | 'missingPermissions' }
  | {
      state: Exclude<RecommendationFixState, 'manual'>;
      fixType: RecommendationActionFixType;
      subscriptions: RecommendationFixSubscriptionReadiness[];
    };

export interface RecommendationFixSummary {
  /** Counts recommendation rows in the API's authorized result before pagination. */
  counts: Record<RecommendationFixState, number>;
  /** Optional deduplicated portfolio savings unlocked by granting access, grouped by currency and basis. */
  needsAccessSavings?: SavingsAggregateV2[];
}

export interface RecommendationFixFilter {
  /** Includes recommendations with a published verified action even when access is missing or unknown. */
  hasOneClickFix?: boolean;
  fixStates?: RecommendationFixState[];
}

export interface RecommendationResources {
  recommendation: CustomAzureRecommendation;
  resourceIds: string[];
}

export type HddSsdMigrationTargetTier = 'standardSsd' | 'premiumSsd';
export type HddDiskPricingRedundancy = 'LRS' | 'ZRS';

export interface HddOsRetirementCurrentDiskPricing {
  storageTier: 'standardHdd';
  skuName: string;
  pricingRedundancy?: HddDiskPricingRedundancy;
  sizeGiB: number;
  monthlyActual: number;
  monthlyRetail: number;
}

export interface HddOsRetirementTargetDiskPricing {
  storageTier: HddSsdMigrationTargetTier;
  skuName: string;
  pricingRedundancy?: HddDiskPricingRedundancy;
  sizeGiB: number;
  monthlyRetail: number;
}

export interface HddOsRetirementDiskRenderItem {
  resourceId: string;
  resourceName: string;
  resourceType: string;
  /** Canonical location key used for pricing lookup, e.g. "westus". */
  pricingLocation?: string;
  current: HddOsRetirementCurrentDiskPricing;
  standardSsd: HddOsRetirementTargetDiskPricing & { storageTier: 'standardSsd' };
  premiumSsd: HddOsRetirementTargetDiskPricing & { storageTier: 'premiumSsd' };
  defaultSelection?: HddSsdMigrationTargetTier;
}

export interface HddOsRetirementRenderStrategyPayload {
  retirementDate: string;
  retirementLink: string;
  currencyCode?: string;
  currencySymbol?: string;
  defaultTargetTier?: HddSsdMigrationTargetTier;
  impactedDiskCount: number;
  currentMonthlyActual: number;
  currentMonthlyRetail: number;
  standardSsdMonthlyRetail: number;
  premiumSsdMonthlyRetail: number;
  standardSsdMonthlyDelta: number;
  premiumSsdMonthlyDelta: number;
  disks: HddOsRetirementDiskRenderItem[];
}

/**
 * One reservation-purchase compatibility group within the currently loaded
 * recommendation scope. The key includes the provider scope so independently
 * actionable Azure subscriptions never collapse into one purchase group.
 */
export interface ReservedInstanceRecommendationCompatibilityGroup {
  key: string;
  providerScopeId: string;
  sourceRecommendationIds: string[];
  resourceIds: string[];
  location: string;
  skuName: string;
  resourceType: string;
  vmSizeFlexibilityGroup?: string;
  platform?: 'linux' | 'windows' | 'unknown';
}

/**
 * Presentation-family evidence for resource-specific Reserved Instance
 * recommendations. Source IDs remain authoritative for resource-level joins;
 * familyId is only the stable identity of the grouped recommendation surface
 * and must not be used for recommendation state, audit, sharing or actions.
 */
export interface ReservedInstanceRecommendationRenderData {
  kind: 'reserved-instance-opportunity';
  familyId: 'benefits-resource-ri';
  sourceRecommendationIds: string[];
  compatibilityGroups: ReservedInstanceRecommendationCompatibilityGroup[];
}

export type RecommendationKnownRenderData =
  | HddOsRetirementRenderStrategyPayload
  | VmPricePerformanceInsights
  | LicensingRecommendationRenderData
  | ReservedInstanceRecommendationRenderData;

export type AnyRecommendationRenderData = Record<string, unknown>;

export type RecommendationDecisionRelationshipKind = 'review_first' | 'alternative' | 'trade_off' | 'follow_up' | 'unlocks' | 'conflicts_with';

export type RecommendationDecisionContextRole = 'primary' | 'alternative' | 'trade_off' | 'follow_up' | 'supporting';

export type RecommendationDecisionReviewPriority = 'review_first' | 'normal';

/**
 * Resource-specific relationship from one recommendation to another.
 * Used by UIs to explain alternatives and follow-ups without changing recommendation state.
 */
export interface RecommendationDecisionLink {
  recommendationId: string;
  kind: RecommendationDecisionRelationshipKind;
  label?: string;
  reason?: string;
  condition?: string;
}

/**
 * Resource-specific decision context for an existing recommendation.
 * The recommendation remains independently visible and actionable by recommendationId.
 */
export interface RecommendationDecisionContext {
  recommendationId: string;
  role?: RecommendationDecisionContextRole;
  reviewPriority?: RecommendationDecisionReviewPriority;
  groupId?: string;
  title?: string;
  explanation?: string;
  links: RecommendationDecisionLink[];
  selectedLens?: EstimateLens;
  costComposition?: CostComposition;
}

export interface Recommendation {
  /** Exact current claim binding; absence alone never authorizes an enrolled native benefit. */
  benefitAssessmentAdmission?: import('./benefitAssessmentAdmission').AzureBenefitAssessmentAdmissionV1;
  /** Separate nonadditive exposure evidence; never include in savings totals. */
  unusedCommitmentValue?: import('./commitmentUnusedValue').CommitmentUnusedValueEvidence;
  /** Business identity of a recommendation record (routing/state/sharing/dedupe). */
  id: string;
  name: string;
  category: RecommendationCategory;
  subCategory?: string;
  aggregateDescription?: string;
  /** custom */
  type?: string;
  description?: string;
  remediation?: string;
  impact: string;
  impactReason?: string;
  links?: { name: string; url: string }[];
  considerations?: string;
  currency?: string;
  potentialBenefits?: string;
  potentialMonthlySavings?: number;
  /** Canonical savings projection attached by completed view producers. */
  savings?: SavingsPotential;
  effort?: string;
  effortReason?: string;
  /** e.g. 10 hours */
  effortHours?: number;
  /** Detailed implementation estimates by delivery profile and bulk rollout mode. */
  effortEstimates?: RecommendationEffortEstimates;
  risk?: string;
  riskReason?: string;
  severity?: string;
  /** Relative cost percentage, e.g. -40 means a 40% reduction. Never a currency amount. */
  costImpact?: number;
  /** Explicit discriminator for new payloads while legacy percentage-only payloads remain readable. */
  costImpactUnit?: RecommendationCostImpactUnit;
  costImpactReason?: string;
  /*** costImpactDetails is deprecated **/
  // costImpactDetails?: CostImpactDetails;
  performanceImpact?: number;
  performanceImpactReason?: string;
  confidencePercentage?: number;
  confidenceReason?: string;
  /** array of resources that have this recommendation */
  resources?: ResourceReference[];
  /** Compact resource references for resource-specific detail payloads. */
  resourceIds?: string[];
  /** Total affected resources when resourceIds is trimmed or sampled. */
  resourcesCount?: number;
  /** only for security recommendations */
  securityImpactDetails?: SecurityImpact;
  /** whether the recommendation has been resolved or not, eg, Security Assessment is "Healthy" should be true */
  resolved?: boolean;
  securityAssessmentStatuses?: SecurityAssessmentStatus[];
  /** Complete assessment counts retained by compact report evidence. */
  securityAssessmentSummary?: { unhealthyCount: number; totalCount: number };
  /** Reporting projection clipped editorial context; use the source finding instead of an inferred theme. */
  reportingTextTruncated?: boolean;
  /** Deprecated fields, kept for compatibility */
  solution?: string;
  source?: string;
  service?: string;
  /**
   * Stored as string to allow JSON persistence.
   * Uses a different name to avoid conflict with RecommendationWithState.createdAt.
   */
  createdTime?: string;
  /** Avoids conflict with RecommendationWithState.updatedAt */
  lastUpdatedTime?: string;
  /** Business story properties */
  title?: string;
  headline?: string;
  bottomLine?: string;
  plainSummary?: string;
  quickSteps?: string[];
  businessOwner?: string;
  keyConstraint?: string;
  validationEvidence?: string;
  read?: boolean;
  /** Technical playbook (only for multi-step implementations) */
  technicalPlaybook?: string;
  /** Static recommendation scoring metadata (library-level). */
  baseScores?: RecommendationBaseScores;
  overallBaseScore?: number;
  overallBaseReason?: string;
  priorityTier?: RecommendationPriorityTier;
  /** Runtime scoring metadata (per company/tenant). */
  adjustedScore?: number;
  objectiveMultiplier?: number;
  finalScore?: number;
  /** UI display-only normalized score (0-100). */
  normalizedScore?: number;
  /** Optional system-track classification emitted from the checked-in recommendation registry. */
  systemTrackClassification?: RecommendationSystemTrackClassification;
  /** Cross-feature linkage IDs used for deep links and related views. */
  linkingIds?: RecommendationLinkingIds;
  /** Optional UI render payload consumed by recommendation-specific components. */
  renderData?: RecommendationKnownRenderData | AnyRecommendationRenderData;
  /** Optional action definition for implement-capable recommendations. */
  action?: RecommendationActionMetadata;
}

export interface RecommendationLinkingIds {
  serviceRetirementIds?: string[];
}

/** Deprecated **/
export interface CostImpactDetails {
  /** e.g. "Saving Plan", "Reserved Instance", "Windows migration to Linux" */
  name: string;
  monthlySavings?: number;
  currentSpend?: number;
  /** e.g. 20 for 20% */
  savingPercentage?: number;
  minMonthlySavings?: number;
  maxMonthlySavings?: number;
}

export interface RecommendationSummary {
  category: RecommendationCategory;
  total: number;
  high: number;
  medium: number;
  low: number;
}

export interface RecommendationWithResources {
  /** Effective provider-scope state after an authorized owner-bound read; dates are ISO UTC wire strings. */
  recommendationState?: {
    status: 'Active' | 'Dismissed';
    /** Future dismissal end denotes Snoozed; expired dismissal reads Active without an effective end. */
    statusEndAt?: string;
    updatedAt?: string;
  };
  recommendation: Recommendation;
  /** API projection computed on read. Omit from published recommendation artifacts. */
  fixReadiness?: RecommendationFixReadiness;
  /** Total affected resources when the resources array is trimmed or sampled. */
  resourcesCount?: number;
  resources: RecommendationResource[];
  /** Homogeneous-currency savings only. Omit for mixed-currency projections. */
  savings?: SavingsPotential;
  /** Standalone recommendation scenario. This value is not portfolio-additive. */
  scenarioSavings?: ScenarioSavingsPotentialV2;
  /** Canonical producer-attributed contribution. This value is portfolio-additive. */
  portfolioContribution?: PortfolioSavingsContributionV2;
  /** Missing savings are a state, not zero. Omit when a canonical contribution is available. */
  savingsUnavailableReason?: RecommendationSavingsUnavailableReason;
  /** Canonical monetary values when present; `savings` must not contain mixed-currency amounts. */
  savingsByCurrency?: CurrencySavingsGroup[];
  /** Canonical resource ID that owns this recommendation savings amount for aggregation */
  savingsOwnerResourceId?: string;
  /** Resource IDs that may display this recommendation savings amount as context */
  savingsDisplayResourceIds?: string[];
  /** Billable component key used with the owner ID to prevent double counting */
  billableComponentKey?: string;
  /** Aggregation rule for this recommendation savings amount */
  savingsAggregationPolicy?: CostSavingsAggregationPolicy;
}

/**
 * Contextual links from one recommendation row to other resources.
 * Used to model "this disk belongs to that VM" style associations
 * without changing which resource owns savings totals.
 */
export interface RecommendationResourceAssociation {
  id: string;
  name?: string;
  type?: string;
  relationship?: ResourceRelationship;
}

export type RecommendationSavingsCalculationBasis =
  | 'actual-billing'
  | 'projected-monthly'
  | 'projected-runtime'
  | 'target-pricing'
  | 'commitment-pricing';

export interface ResourceRecommendationSavingsDetails {
  headlineScenario: {
    id: string;
    label: string;
    action: string;
    monthlySavings: number;
    targetMonthlyCost: number;
  };
  affectedCost: {
    label: string;
    currentMonthlyCost: number;
    savingsPercentage: number;
  };
  resourceSpend?: {
    last30Days: number;
    savingsPercentage: number;
  };
  calculationBasis: {
    type: RecommendationSavingsCalculationBasis;
    windowStart?: string;
    windowEnd?: string;
  };
}

export type RecommendationMetricEvidencePurpose = 'eligibility' | 'sizing' | 'validation' | 'risk' | 'cost-driver';

export type RecommendationMetricEvidenceStatistic = 'average' | 'p95' | 'p99' | 'maximum' | 'minimum';

export type RecommendationMetricEvidenceThresholdRole = 'target' | 'gate' | 'limit';

export type RecommendationMetricEvidenceDisplayMode = 'inline-chart' | 'stat-strip';

export interface RecommendationMetricEvidenceWindow {
  /** ISO-8601 timestamp when the producer requires a fixed evidence window. */
  start?: string;
  /** ISO-8601 timestamp when the producer requires a fixed evidence window. */
  end?: string;
  /** ISO-8601 duration, such as P30D, when a relative window is sufficient. */
  duration?: string;
}

export interface RecommendationMetricEvidenceThreshold {
  value: number;
  unit?: string;
  label: string;
  role: RecommendationMetricEvidenceThresholdRole;
}

export interface RecommendationMetricEvidenceDisplay {
  mode: RecommendationMetricEvidenceDisplayMode;
  title?: string;
  description?: string;
}

/**
 * Logical reference to metric evidence already available for one resource.
 * It intentionally contains no time-series samples, storage URLs or authorization data.
 */
export interface RecommendationMetricEvidenceHint {
  schemaVersion: 1;
  kind: 'metric';
  /** Stable identity for this hint within the recommendation. */
  id: string;
  /** Canonical Azure resource ID used to prevent cross-resource resolution. */
  resourceId: string;
  /** Preferred exact match for an existing MetricPlot.name when one is stable. */
  plotName?: string;
  /** Semantic metric identity used by the resolver and displayed to the user. */
  metricName: string;
  /** Collected metric group used to disambiguate repeated Azure metric names. */
  sourceCollection?: string;
  /** Azure Monitor metric namespace when available. */
  metricNamespace?: string;
  aggregation: MetricAggregationType;
  purpose: RecommendationMetricEvidencePurpose;
  preferredWindow?: RecommendationMetricEvidenceWindow;
  statistics?: RecommendationMetricEvidenceStatistic[];
  thresholds?: RecommendationMetricEvidenceThreshold[];
  display?: RecommendationMetricEvidenceDisplay;
}

/** Versioned evidence-reference union; additional evidence kinds can be added without changing metric hints. */
export type RecommendationEvidenceHint = RecommendationMetricEvidenceHint;

/** A recommendation carrying a financial scenario scoped to one detailed resource artifact. */
export interface ResourceScopedRecommendation extends Recommendation {
  /** API projection for this resource, computed on read. */
  fixReadiness?: RecommendationFixReadiness;
  savingsDetails?: ResourceRecommendationSavingsDetails;
  /** Optional logical references to evidence already present in this resource's detail artifacts. */
  evidenceHints?: RecommendationEvidenceHint[];
}

export interface RecommendationResource {
  /** UTC start of the current unattached period of this managed disk. */
  orphanedSince?: string;
  id: string;
  name: string;
  type: string;
  /** Authored matches indicate whether Spotto can open this resource from its current inventory. */
  inInventory?: boolean;
  resourceGroup?: string;
  location?: string;
  subscriptionId?: string;
  subscriptionName?: string;
  tags?: Record<string, string>;
  spottoTags?: Tags;
  createdTime?: string;
  typeInfo?: {
    name: string;
    icon: string;
    description: string;
    product: string;
    aliases?: string[];
  };
  /** Billed spend when proved by the producer; unresolved resource evidence omits it rather than fabricating zero. */
  spend?: number;
  /** Absent when the producer has no amortized evidence for every contributing billing row. */
  spendAmortized?: number;
  /** Rolling 30-day source partition used to present proved Azure-native resource spend. */
  financialChargeSpend?: import('./financialChargePolicy.js').AzureResourceFinancialChargeSpendBreakdownV1;
  /** Spend basis used to calculate this recommendation resource's savings. */
  savingsBasis?: CostSavingsSpendBasis;
  optimizationProfile?: ResourceSimpleOptimizationProfile;
  savings?: SavingsPotential;
  /** Standalone recommendation scenario for this resource. This value is not portfolio-additive. */
  scenarioSavings?: ScenarioSavingsPotentialV2;
  /** Canonical producer-attributed contribution for this resource row. */
  portfolioContribution?: PortfolioSavingsContributionV2;
  /** Standalone saving for this recommendation on this resource. */
  savingsDetails?: ResourceRecommendationSavingsDetails;
  /** Canonical resource ID that owns this resource savings amount for aggregation */
  savingsOwnerResourceId?: string;
  /** Resource IDs that may display this resource savings amount as context */
  savingsDisplayResourceIds?: string[];
  /** Billable component key used with the owner ID to prevent double counting */
  billableComponentKey?: string;
  /** Aggregation rule for this resource savings amount */
  savingsAggregationPolicy?: CostSavingsAggregationPolicy;
  currency?: string;
  currencySymbol?: string;
  relationship?: ResourceRelationship;
  associations?: RecommendationResourceAssociation[];
  /**
   * Present when the recommendation's 1-Click Fix cannot change this resource, for example an unattached disk
   * already on Standard HDD for the move-to-Standard-HDD fix. The resource still shows the recommendation's manual
   * guidance; it is left out of fix targets.
   */
  fixUnavailable?: RecommendationResourceFixUnavailable;
}

/** Why a recommendation's 1-Click Fix is not offered for one affected resource. */
export interface RecommendationResourceFixUnavailable {
  /** `alreadyInTargetState`: the fix's own target-state rules already hold on the scanned resource. */
  reason: 'alreadyInTargetState';
}

export interface RecommendationsView extends AzurePortalVersionedArtifact {
  /** API-only counts for the recommendation results. */
  fixSummary?: RecommendationFixSummary;
  /** Missing means legacy/unverified. Pending covers withheld assessment findings/counts, including nonfinancial expiry. */
  benefitAssessmentCoverage?: import('./benefitAssessmentAdmission').AzureBenefitAssessmentCoverageV1;
  /** Complete native assessment subjects collected before projection or row limits. */
  benefitAssessmentDependencies?: import('./benefitAssessmentAdmission').AzureBenefitAssessmentDependenciesV1;
  /** Current Azure scope state is awaiting matching publication; comment-only changes do not set this flag. */
  recommendationStatePendingPublication?: boolean;
  recommendations: RecommendationWithResources[];
  securityImpactDetails?: SecurityImpact[];
  subscriptionSecurityStatus?: SubscriptionSecurityStatus;
  /** Homogeneous-currency savings only. Omit for mixed-currency projections. */
  savings?: SavingsPotential;
  /** Scope savings are unavailable rather than zero when claims cannot be qualified. */
  savingsUnavailableReason?: RecommendationSavingsUnavailableReason;
  /** Canonical monetary values when present; `savings` must not contain mixed-currency amounts. */
  savingsByCurrency?: CurrencySavingsGroup[];
  subscription: SubscriptionSummaryLite;
  costSavingsSummary?: CostSavingsSummary;
  /** Authoritative additive savings total for this complete recommendation scope. */
  savingsAggregate?: SavingsAggregateV2;
  /** Fixed Marketplace-excluding authority for newly generated formal financial reports. */
  formalFinancialAuthority?: import('./financialChargePolicy.js').AzurePolicyBoundSavingsAggregateV1;
  /** Strict billing input; unavailable rather than numeric when source coverage is partial. */
  chargeableSavings?: import('./financialChargePolicy.js').AzureChargeableSavingsV1;
}

export interface ResourceId {
  id: string;
}

export interface ResourceReference {
  id: string;
  name: string;
  type?: string;
  subscriptionName?: string;
  savings?: SavingsPotential;
  currency?: string;
  currencySymbol?: string;
  relationship?: ResourceRelationship;
  associations?: RecommendationResourceAssociation[];
}

export type ResourceRelationship = {
  role?: 'primary' | 'related';
  type?: string;
  allocationId?: string;
  metadata?: Record<string, string>;
};

export interface ReliabilityRecommendation extends Recommendation {
  referenceID: string;
  resourceType: string;
  resourceTypeShortName: string;
  service: string;
}

export interface CustomAzureRecommendation extends Recommendation {
  service: string;
  source: string;
  fileName: string;
}

export interface RecommendationCollection {
  recommendation: CustomAzureRecommendation;
  results: ResourceId[];
}

export interface AzureRecommendationLite {
  /** e.g. Cost, Performance, Reliability, Security, Compliance, OperationalExcellence, Operational Excellence, HighAvailability */
  category: string;
  total: number;
  high: number;
  medium: number;
  low: number;
}

export interface RecommendationStats {
  /** total number of recommendations in the subscription */
  total: number;
  /** total number of high recommendations in the subscription */
  high: number;
  /** total number of medium recommendations in the subscription */
  medium: number;
  /** total number of low recommendations in the subscription */
  low: number;
}

/** Recommendation with state information, name "ExtendedRecommendation" in the portal at the moment */
export interface RecommendationWithState extends Recommendation {
  status?: 'Active' | 'Prioritized' | 'Postponed' | 'Dismissed' | 'Completed' | 'Archived' | 'Implementing' | 'Implemented' | 'Failed';
  read?: boolean;
  scheduledAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  flagged?: boolean;
  comments?: Comment[];
  history?: RecommendationHistory[];
}

export interface DismissRecommendationRequest extends RecommendationActionRequest {
  dismissReason: string;
}

export interface ShareRecommendationRequest extends RecommendationActionRequest {
  shareType: 'email' | 'slack' | 'teams' | 'jira' | 'halo' | 'connectwise' | 'autotask' | 'azuredevops' | 'github';
  email?: string;
  halo?: HaloRoutingOverrides;
  connectwise?: ConnectWiseRoutingFields;
  autotask?: AutotaskShareOverrides;
  azuredevops?: AzureDevOpsShareOverrides;
  github?: GitHubShareOverrides;
}

export type RecommendationActionTargetSelection = 'selectedResources' | 'allAffectedResources';

export interface RecommendationActionRequest extends ProviderScope, ImpersonationAttribution {
  /** `providerScope` maps to subscription identity for Azure providers. */
  scope?: CommentScope;
  /** Optional cloud-account identity enriched by trusted server-side callers before queue publish. */
  cloudAccountId?: string;
  /** Optional user-provided reason for queue-backed actions such as implement. */
  reason?: string;
  /** Legacy field. The public API ignores client-supplied values and resolves permissions from the verified action. */
  requiredPermissions?: RecommendationActionRequiredPermissions;
  recommendationId: string;
  recommendationTitle?: string;
  resourceIds: string[];
  /** Whether resourceIds are the exact selected targets or a sampled display subset for an all-affected action. */
  targetSelection?: RecommendationActionTargetSelection;
  resourceGroupName?: string;
  companyId: string;
  /** Actor fields, including the inherited `impersonatedByUserId`, are set by the API from the verified identity. */
  byUserId?: string;
  byUserDisplayName?: string;
}

export interface RecommendationActionResponse {
  success: boolean;
  message?: string;
  affectedResources?: string[];
  eventId?: string;
  /**
   * From a permission check of a policy-managed fix: a fingerprint of the exact resources it checked. Send it back as
   * `actionSelection.reviewedTargets` so the fix runs only on that reviewed set.
   */
  reviewedTargets?: string;
}

export type RecommendationActionPermissionFailureStatus = 'missing' | 'unknown' | 'unsupported';

export interface RecommendationActionPermissionFailure {
  resourceId: string;
  azureScope: string;
  status: RecommendationActionPermissionFailureStatus;
  message: string;
  missingActions: string[];
  missingDataActions: string[];
}

export interface RecommendationActionPermissionErrorResponse {
  error: 'AzurePermissionMissing';
  message: string;
  action: 'implement';
  providerName: string;
  providerScopeId: string;
  failures: RecommendationActionPermissionFailure[];
  /** Present for Azure RBAC failures that can be resolved through the account's fix-role grant. */
  accessGrant?: { cloudAccountId: string; fixType: RecommendationActionFixType };
}

/** The user-selected input to an immediate recommendation action. Each action admits its own input. */
export type RecommendationActionParameters =
  | { targetSku: string; actionGroupName?: never }
  | { targetSku?: never; actionGroupName: string };

/** Binds a confirmed change to a specific verified action and review. */
export interface RecommendationActionSelection {
  actionId: string;
  actionVersion: string;
  parameters?: RecommendationActionParameters;
  acknowledgeNoRollback?: true;
  /**
   * The `reviewedTargets` fingerprint the permission check returned. Required to run a policy-managed fix on all
   * affected resources; the API refuses the run when the affected set has changed since that check.
   */
  reviewedTargets?: string;
  /**
   * The person confirmed the fix's human pre-checks (for example licence eligibility) for exactly the resources in this
   * request or schedule. Required to run a fix that lists pre-checks.
   */
  confirmedPreChecks?: true;
}

/** The VM incarnation and starting size the API reviewed before it offered target sizes. */
export interface ReviewedVmResize {
  /** Azure `properties.vmId`, which changes when the VM is recreated under the same resource ID. */
  vmId: string;
  currentSku: string;
}

/** The managed disk incarnation and starting type the API reviewed before it offered target types. */
export interface ReviewedDiskSku {
  /** Azure `properties.uniqueId`, which changes when the disk is recreated under the same resource ID. */
  diskId: string;
  currentSku: string;
}

/**
 * The verified action the API approved for a queued run, carried to the engine on the action request. The API derives it
 * after authorization and clients never send it: the engine refuses a SKU change whose live resource no longer matches
 * the reviewed incarnation and starting SKU.
 */
export interface ApprovedRecommendationAction extends RecommendationActionSelection {
  reviewedVmResize?: ReviewedVmResize;
  reviewedDiskSku?: ReviewedDiskSku;
}

/** Asks which sizes or types one resource can change to. The route supplies company and provider. */
export interface RecommendationFixOptionsRequest {
  recommendationId: string;
  providerScopeId: string;
  resourceId: string;
}

/**
 * The sizes or types one resource can change to, and whether the fix can run now. `manual` offers no fix, `needsAccess`
 * needs the fix type allowed or its role granted, and `needsCheck` could not confirm the permissions but may still run.
 */
export type RecommendationFixOptionsResponse = {
  targetSkus: string[];
  cloudAccountId?: string;
} & (
  | { state: Extract<RecommendationFixState, 'manual' | 'needsAccess'> }
  | {
      state: Extract<RecommendationFixState, 'ready' | 'needsCheck'>;
      /** Send back unchanged in the implement request. The version may also bind the reviewed resource and starting SKU. */
      actionSelection: Pick<RecommendationActionSelection, 'actionId' | 'actionVersion'>;
      /** The fix's pre-checks, which the person confirms for this resource before the change runs. */
      humanPreChecks?: RecommendationActionCheck[];
    }
);

export type RecommendationActionExecutionTarget =
  | { scope: 'resource'; providerScopeId: string; resourceId: string }
  | { scope: 'providerScope'; providerScopeId: string; targetSelection: 'selectedResources'; resourceIds: [string, ...string[]] }
  | { scope: 'providerScope'; providerScopeId: string; targetSelection: 'allAffectedResources' };

/** The route supplies actionId. The API resolves user, owned targets and required permissions. */
export interface RecommendationActionExecuteRequest extends Omit<RecommendationActionSelection, 'actionId'> {
  recommendationId: string;
  cloudAccountId?: string;
  target: RecommendationActionExecutionTarget;
  reason?: string;
  idempotencyKey: string;
}

export interface RecommendationActionExecuteResponse {
  accepted: true;
  auditId: string;
  eventId: string;
  status: 'queued';
}

export type RecommendationActionAuditStatus = 'blocked' | 'queued' | 'running' | 'succeeded' | 'failed';

export interface RecommendationActionAuditEntry {
  auditId: string;
  eventId?: string;
  recommendationId: string;
  actionId: string;
  providerScopeId: string;
  cloudAccountId: string;
  resourceId?: string;
  status: RecommendationActionAuditStatus;
  actorUserId: string;
  actorDisplayName?: string;
  requestedAt: string;
  startedAt?: string;
  completedAt?: string;
  description?: string;
  errorMessage?: string;
  blockers?: Array<{ category: 'prerequisite' | 'unsupported' | 'system'; message: string }>;
}

export type RecommendationActionAuditSnapshot =
  | { status: 'available'; downloadUrl: string; expiresAt: string }
  | { status: 'pending' | 'unavailable' };

export interface RecommendationActionAuditDetail extends RecommendationActionAuditEntry {
  before: RecommendationActionAuditSnapshot;
  after: RecommendationActionAuditSnapshot;
}

export interface RecommendationActionAuditListResponse {
  results: RecommendationActionAuditEntry[];
  continuation?: { cursor: string };
}

/** Result for one target of a 1-Click Fix attempt, as recorded by the provider engine. */
export const ONE_CLICK_FIX_OUTCOMES = [
  'changed',
  'alreadyInTargetState',
  'targetStateVerifiedOnRetry',
  'skipped',
  'unknown',
  'blocked',
  'failed',
] as const;

export type OneClickFixOutcome = (typeof ONE_CLICK_FIX_OUTCOMES)[number];

export type OneClickFixAuditStatus = 'running' | 'blocked' | 'succeeded' | 'failed';

/** `rollback` rows record an undo of an earlier `apply` row. Rows written before this field existed are `apply`. */
export type OneClickFixAuditKind = 'apply' | 'rollback';

/**
 * `onDemand`: the original values were saved and the change can be undone from history.
 * `automaticOnly`: the engine restores the original state only when its own post-change check fails.
 * `none`: the change cannot be reversed by the engine.
 */
export type OneClickFixRollbackMode = 'onDemand' | 'automaticOnly' | 'none';

export type OneClickFixTrackedValue = boolean | number | string | null;

/** One tracked setting before and after the change. Non-primitive or oversized values are omitted. */
export interface OneClickFixTrackedChange {
  /** Tracked property path from the action definition. */
  property: string;
  /** Customer-readable label for the setting, when the action definition provides one. */
  label?: string;
  before?: OneClickFixTrackedValue;
  after?: OneClickFixTrackedValue;
}

/** One target of one 1-Click Fix attempt: GET /recommendations/azure/{companyId}/actions/audit. */
export interface OneClickFixAuditRecord {
  auditId: string;
  kind: OneClickFixAuditKind;
  subscriptionId: string;
  /** Absent when the fix targets the subscription itself. */
  resourceId?: string;
  resourceType?: string;
  recommendationId: string;
  actionId: string;
  actionVersion?: string;
  actionTitle?: string;
  /** Requests share one ID; every target in the request has its own record. */
  requestId: string;
  /** Number of targets in the request. */
  targetCount?: number;
  actorUserId?: string;
  actorDisplayName?: string;
  /** The requester's optional note explaining why the fix (or undo) was run. Plain text, at most 1,000 characters. */
  reason?: string;
  requestedAt: string;
  startedAt: string;
  completedAt?: string;
  status: OneClickFixAuditStatus;
  outcome?: OneClickFixOutcome;
  automaticRollbackExecuted: boolean;
  rollbackMode?: OneClickFixRollbackMode;
  /** On `rollback` records: the apply record that was undone. */
  rollbackOfAuditId?: string;
  /** On `apply` records that were undone. */
  rollbackAuditId?: string;
  rolledBackAt?: string;
  rolledBackByUserId?: string;
  rolledBackByDisplayName?: string;
  trackedProperties: string[];
  trackedChanges: OneClickFixTrackedChange[];
  providerFailureCode?: string;
  /** Customer-safe reason a fix or Undo did not complete. */
  failureMessage?: string;
}

export interface OneClickFixAuditPage {
  records: OneClickFixAuditRecord[];
  nextCursor?: string;
}

/** POST /recommendations/{providerName}/{companyId}/actions/audit/{auditId}/rollback */
export interface OneClickFixRollbackRequest {
  reason?: string;
}

export interface OneClickFixRollbackResponse {
  success: true;
  eventId: string;
  message: string;
}

export interface ServiceRetirementRecommendation {
  Id: string;
  ServiceName: string;
  RetiringFeature: string;
  RetirementDate: string;
  Link: string;
  effort: string;
  effortHours: number;
  effortReason: string;
  risk: string;
  riskReason: string;
  considerations: string;
  confidencePercentage: number;
  confidenceReason: string;
  lastProcessedAt: string;
  /** Related recommendation IDs for cross-navigation from retirement tracker. */
  linkedRecommendationIds?: string[];
}

export interface JiraShareDetails {
  projectKey?: string;
  epicKey?: string;
  label?: string;
}

export interface JiraIntegrationRequestBase {
  siteUrl: string;
  email: string;
  secret?: string;
  useStoredSecret?: boolean;
}

export interface JiraIntegrationTestPayload extends JiraIntegrationRequestBase {
  projectKey?: string;
}

export interface JiraIntegrationEpicsPayload extends JiraIntegrationRequestBase {
  projectKey: string;
  maxResults?: number;
}

export interface JiraIntegrationProjectsPayload extends JiraIntegrationRequestBase {
  maxResults?: number;
}

export interface JiraIntegrationLabelsPayload extends JiraIntegrationRequestBase {
  projectKey: string;
  maxResults?: number;
  searchQuery?: string;
}

export interface JiraEntity {
  id: string;
  key: string;
  name: string;
}

export interface JiraLabel {
  name: string;
}

export interface ConnectWiseIntegrationRequestBase {
  siteUrl: string;
  companyId: string;
  publicKey: string;
  secret?: string;
  useStoredSecret?: boolean;
  credentialOwnerCompanyId?: string;
}

export type ConnectWiseId = string | number;

export interface ConnectWiseRoutingFields {
  boardId?: ConnectWiseId;
  boardName?: string;
  statusId?: ConnectWiseId;
  statusName?: string;
  customerId?: ConnectWiseId;
  customerName?: string;
  projectId?: ConnectWiseId;
  projectName?: string;
  typeId?: ConnectWiseId;
  typeName?: string;
  subTypeId?: ConnectWiseId;
  subTypeName?: string;
  itemId?: ConnectWiseId;
  itemName?: string;
  priorityId?: ConnectWiseId;
  priorityName?: string;
  contactId?: ConnectWiseId;
  contactName?: string;
  agreementId?: ConnectWiseId;
  agreementName?: string;
  slaId?: ConnectWiseId;
  slaName?: string;
  source?: string;
}

export interface ConnectWiseIntegrationTestPayload extends ConnectWiseIntegrationRequestBase, ConnectWiseRoutingFields {}

export type ConnectWiseBoardsPayload = ConnectWiseIntegrationRequestBase;
export type ConnectWiseCompaniesPayload = ConnectWiseIntegrationRequestBase;
export type ConnectWiseProjectsPayload = ConnectWiseIntegrationRequestBase;

export interface ConnectWiseStatusesPayload extends ConnectWiseIntegrationRequestBase {
  boardId?: string;
  boardName?: string;
}

export interface ConnectWiseTypesPayload extends ConnectWiseIntegrationRequestBase {
  boardId?: string;
  boardName?: string;
}

export interface ConnectWiseSubTypesPayload extends ConnectWiseIntegrationRequestBase {
  boardId?: string;
  boardName?: string;
  typeId?: string;
  typeName?: string;
}

export interface ConnectWiseItemsPayload extends ConnectWiseIntegrationRequestBase {
  boardId?: string;
  boardName?: string;
  typeId?: string;
  typeName?: string;
  subTypeId?: string;
  subTypeName?: string;
}

export interface ConnectWiseTypeSubTypeItemAssociationsPayload extends ConnectWiseIntegrationRequestBase {
  boardId?: string;
  boardName?: string;
}

export interface ConnectWisePrioritiesPayload extends ConnectWiseIntegrationRequestBase {
  boardId?: string;
  boardName?: string;
}

export interface ConnectWiseContactsPayload extends ConnectWiseIntegrationRequestBase {
  searchQuery?: string;
}

export type ConnectWiseSourcesPayload = ConnectWiseIntegrationRequestBase;

export type ConnectWiseAgreementsPayload = ConnectWiseIntegrationRequestBase;

export type ConnectWiseSlasPayload = ConnectWiseIntegrationRequestBase;

export interface ConnectWiseEntity {
  id: string | number;
  name: string;
}

export interface ConnectWiseTypeSubTypeItemAssociation {
  type?: ConnectWiseEntity;
  subType?: ConnectWiseEntity;
  item?: ConnectWiseEntity;
}

export interface ConnectWiseContact extends ConnectWiseEntity {
  email?: string;
}

export interface ConnectWiseTicketMetadata extends ConnectWiseRoutingFields {
  ticketId: ConnectWiseId;
  ticketUrl?: string;
}
