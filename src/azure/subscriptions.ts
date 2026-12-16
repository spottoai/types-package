import type { SubscriptionInfoBase, SubscriptionType } from '../accounts/accounts.js';
import type { ProviderScopeContext } from '../common/provider.js';
import type { CurrencyDisplayProjectionFieldsV1 } from '../common/currencyConversion.js';
import { Budget } from './budgets.js';
import { CostDetails, MiscCost } from './prices.js';
import { Recommendation, RecommendationStats, RecommendationSummary } from './recommendations.js';
import type { RecommendationSavingsUnavailableReason } from './savings.js';
import { ResourceByLocation, ResourceByTag, ResourcesByType } from './resources.js';
import {
  hasValidAzureNativeDiscountEligibleSpendProjectionV1,
  type AzureNativeDiscountEligibleSpendProjectionV1,
} from './nativeDiscountEligibility.js';
import { SavingsPotential } from './views.js';
import type { AdvisorScorePillarScores } from './advisorScore.js';
import type { SecureScoreEvidence } from './secureScore.js';
import type { CostComposition } from './costComposition.js';
import type { RecordedSpendAnalysis } from '../common/recordedSpendAnalysis.js';
import type { RetailCostAvailability } from './retailCost.js';
import {
  isAzureProviderScopeFinancialChargeSpendBreakdownV1,
  type AzureProviderScopeFinancialChargeSpendBreakdownV1,
} from './financialChargePolicy.js';

export type { SecureScoreEvidence, SecureScoreEvidenceStatus } from './secureScore.js';

export type SpendDataSource = 'billing' | 'estimated_metrics_pricing' | 'estimated_sku_pricing' | 'blended' | 'none';

/** Recorded billing days are observations; even a day containing charges is not proof of finalized consumption. */
export interface BillingSpendWindowCoverage {
  status: 'partial' | 'unproven';
  reasonCode: 'billing-days-not-observed' | 'billing-usage-coverage-unavailable';
  basis: 'billed';
  window: { startDate: string; endDate: string; dayCount: number };
  recordedDayCount: number;
  unobservedDayCount: number;
  trailingUnobservedDayCount: number;
  lastRecordedDate?: string;
  finality: 'unknown';
}

export interface SubscriptionSummaryLite {
  companyId: string;
  tenantId: string;
  subscriptionId: string;
  displayName: string;
  properties?: SubscriptionProperties;
}

export interface CompanySubscription extends SubscriptionInfoBase {
  /** Partition Key */
  companyId: string;
  /** Azure Subscription ID */
  id: string;
  monitoringImportance?: number;
}

/** Public company-subscription response with authoritative readiness. */
export type CompanySubscriptionResponse = Omit<CompanySubscription, 'ready'> & {
  ready: boolean;
  /**
   * Optional billed-basis rolling 30-day total after the configured native discount,
   * in major units of the returned currency. Preserves billing-backed/estimated
   * source provenance; never substitutes amortized or calendar-month spend.
   * Aliases totalCost when present; the two fields are not additive.
   */
  spend30Days?: number;
} & CurrencyDisplayProjectionFieldsV1;

export interface SubscriptionScope extends ProviderScopeContext {
  companyId: string;
  id: string;
  name: string;
  friendlyName?: string;
  cloudAccountId: string;
  cloudAccountName: string;
  groupName?: string;
  icon?: string;
  subscriptionType?: SubscriptionType;
  monitoringImportance?: number;
  /** Company-configured discount (positive) or markup (negative) on native (non-Marketplace) charges; see SubscriptionInfoBase. */
  nativeDiscountPercent?: SubscriptionInfoBase['nativeDiscountPercent'];
  status?: string;
  statusLabel?: string;
  currency?: string;
  currencySymbol?: string;
  foundCurrency?: boolean;
  ready?: boolean;
  secureScore?: number;
  secureScoreEvidence?: SecureScoreEvidence;
  totalCost?: number;
  /** Observed rolling 30-day aggregated billing row count; absent when unavailable. */
  billingItems?: number;
  /** Observed rolling 30-day collected activity event count; absent when unavailable. */
  activityItems?: number;
}

/** Public subscription-scope response with authoritative readiness. */
export type SubscriptionScopeResponse = Omit<SubscriptionScope, 'ready'> & {
  ready: boolean;
  /**
   * Optional billed-basis rolling 30-day total after the configured native discount,
   * in major units of the returned currency. Preserves billing-backed/estimated
   * source provenance; never substitutes amortized or calendar-month spend.
   * Aliases totalCost when present; the two fields are not additive.
   */
  spend30Days?: number;
} & CurrencyDisplayProjectionFieldsV1;

export interface SubscriptionSummary {
  companyId: string;
  tenantId: string;
  subscriptionId: string;
  displayName: string;
  properties?: SubscriptionProperties;
  recommendationSummary: RecommendationSummary[];
  /** Additive published savings; absent when the producer cannot qualify money. */
  savings?: SavingsPotential;
  savingsUnavailableReason?: RecommendationSavingsUnavailableReason;
  /** List-price monthly valuation, never billed/amortized spend. Missing is not zero. */
  totalRetailCost?: number;
  retailCostAvailability?: RetailCostAvailability;
  spendingLimit: boolean;
  budgets: Budget[];
  recommendations: Recommendation[];
  stats: SubscriptionStats;
  miscCost?: MiscCost;
}

export interface Subscription {
  companyId: string;
  tenantId: string;
  tenantSubscriptionIds: string[];
  subscriptionId: string;
  displayName: string;
  /** Optional subscription type (Production, Non-Production, Mixed) */
  subscriptionType?: SubscriptionType;
  properties?: SubscriptionProperties;
  recommendations?: Recommendation[];
  spendingLimit: boolean;
  quotaId: string;
  budgets?: Budget[];
  stats?: SubscriptionStats;
  recommendationSummary?: RecommendationSummary[];
  /** This is for any cost that doesn't belong to a resource, such as Defender for Cloud */
  miscCost?: CostDetails;
}

export type ResourceTotalBasis = 'legacy-analyzed-v1' | 'canonical-visible-v1';

export interface ResourceInventoryStats {
  /** Counting contract used for resourcesTotal and canonicalResourceCount. */
  basis: ResourceTotalBasis;
  /** Unique resource IDs present in the discovered subscription inventory. */
  discoveredResourceCount: number;
  /** Unique customer-visible resource IDs after configured exclusions. */
  canonicalResourceCount: number;
  /** Unique resource IDs processed through primary provider files. */
  analyzedResourceCount: number;
  /** Discovered resource IDs intentionally excluded from customer-visible inventory. */
  excludedResourceCount: number;
}

/**
 * Non-authoritative dashboard display projection. The major-unit fields and
 * group arrays inherit period/currency from the containing subscription view.
 * Billing and formal reports must use `financialChargeSpend` when present.
 */
export interface AzureNativeSubscriptionFinancialStatsV1 extends AzureNativeDiscountEligibleSpendProjectionV1 {
  contractVersion: 'azure-native-subscription-financial-stats/v1';
  policyRef: 'azure-cloud-services-excluding-marketplace/v1';
  /** Partial means material rows with unknown publisher provenance were excluded. */
  status: 'complete' | 'partial';
  financialChargeSpend?: AzureProviderScopeFinancialChargeSpendBreakdownV1;
  resourcesByLocation: ResourceByLocation[];
  resourcesByType: ResourcesByType[];
  spend30Days?: number;
  spend30DaysAmortized?: number;
  spendPrevious30Days?: number;
  spendPrevious30DaysAmortized?: number;
  spend7Days?: number;
  spend7DaysAmortized?: number;
  spendPrevious7Days?: number;
  spendPrevious7DaysAmortized?: number;
  spend30DaysBillingBacked?: number;
  spend30DaysAmortizedBillingBacked?: number;
  spend30DaysEstimated?: number;
  spend30DaysAmortizedEstimated?: number;
}

const AZURE_NATIVE_STATS_OPTIONAL_MONEY_FIELDS = [
  'spend30Days',
  'spend30DaysAmortized',
  'spendPrevious30Days',
  'spendPrevious30DaysAmortized',
  'spend7Days',
  'spend7DaysAmortized',
  'spendPrevious7Days',
  'spendPrevious7DaysAmortized',
  'spend30DaysBillingBacked',
  'spend30DaysAmortizedBillingBacked',
  'spend30DaysEstimated',
  'spend30DaysAmortizedEstimated',
] as const;

const isFinancialStatsRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** These holders are native-only; all-eligible covered fields must equal their native base. */
const hasValidNativeStatsEligibility = (value: Record<string, unknown>): boolean =>
  hasValidAzureNativeDiscountEligibleSpendProjectionV1(value) &&
  (value.azureNativeDiscountEligibility !== 'all-eligible' ||
    Object.entries(value.azureNativeDiscountEligible as Record<string, number>).every(([key, amount]) => amount === value[key]));

/** Exact top-level validator for the dashboard Azure-native display projection. */
export const isAzureNativeSubscriptionFinancialStatsV1 = (value: unknown): value is AzureNativeSubscriptionFinancialStatsV1 => {
  if (!isFinancialStatsRecord(value)) return false;
  const required = ['contractVersion', 'policyRef', 'status', 'resourcesByLocation', 'resourcesByType'];
  const allowed = new Set([
    ...required,
    'financialChargeSpend',
    'azureNativeDiscountEligible',
    'azureNativeDiscountEligibility',
    ...AZURE_NATIVE_STATS_OPTIONAL_MONEY_FIELDS,
  ]);
  if (!required.every(field => Object.prototype.hasOwnProperty.call(value, field)) || !Object.keys(value).every(field => allowed.has(field))) {
    return false;
  }
  return (
    value.contractVersion === 'azure-native-subscription-financial-stats/v1' &&
    value.policyRef === 'azure-cloud-services-excluding-marketplace/v1' &&
    (value.status === 'complete' || value.status === 'partial') &&
    (value.financialChargeSpend === undefined || isAzureProviderScopeFinancialChargeSpendBreakdownV1(value.financialChargeSpend)) &&
    Array.isArray(value.resourcesByLocation) &&
    Array.isArray(value.resourcesByType) &&
    hasValidNativeStatsEligibility(value) &&
    [...value.resourcesByLocation, ...value.resourcesByType].every(
      group =>
        !isFinancialStatsRecord(group) ||
        (group.azureNativeDiscountEligible === undefined && group.azureNativeDiscountEligibility === undefined) ||
        hasValidNativeStatsEligibility(group)
    ) &&
    AZURE_NATIVE_STATS_OPTIONAL_MONEY_FIELDS.every(
      field => value[field] === undefined || (typeof value[field] === 'number' && Number.isFinite(value[field]))
    )
  );
};

export interface SubscriptionStats {
  /** Separate dated recorded-charge analysis; primary spend30Days keeps its recorded display window. */
  recordedSpendAnalysis?: RecordedSpendAnalysis;
  /** Coverage qualification independent of imported arithmetic; absence never proves complete billing. */
  spend30DaysCoverage?: BillingSpendWindowCoverage;
  /** Total unique customer-visible resources for resourcesTotalBasis. */
  resourcesTotal: number;
  /** Versioned counting contract for resourcesTotal. Missing on legacy payloads. */
  resourcesTotalBasis?: ResourceTotalBasis;
  /** Legacy diagnostic count of unique resources processed through primary provider files. */
  resourcesAnalyzedTotal?: number;
  /** Resource inventory reconciliation diagnostics. */
  resourceInventory?: ResourceInventoryStats;
  recommendations: RecommendationStats;
  recommendationsUnique: RecommendationStats;
  recommendationsCustom: RecommendationStats;
  resourcesByLocation: ResourceByLocation[];
  resourcesByType: ResourcesByType[];
  /** Rolling 30-day spend by effective tag value; absent when the producer does not publish tag spend. */
  resourcesByTag?: ResourceByTag[];
  /** Default customer financial view; Marketplace and unknown charges are excluded. */
  azureNativeFinancialStats?: AzureNativeSubscriptionFinancialStatsV1;
  spend30Days?: number;
  spend30DaysAmortized?: number;
  spendPrevious30Days?: number;
  spendPrevious30DaysAmortized?: number;
  spend7Days?: number;
  spend7DaysAmortized?: number;
  spendPrevious7Days?: number;
  spendPrevious7DaysAmortized?: number;
  /** Source of spend30Days after billing-first + estimation fallback reconciliation */
  spend30DaysSource?: SpendDataSource;
  /** Source of spend30DaysAmortized after billing-first + estimation fallback reconciliation */
  spend30DaysAmortizedSource?: SpendDataSource;
  /** Confidence level for the spend30Days source attribution */
  spend30DaysSourceConfidence?: 'high' | 'unknown';
  /** Billing-backed (actual) portion of spend30Days */
  spend30DaysActual?: number;
  /** Billing-backed (actual) portion of spend30DaysAmortized */
  spend30DaysAmortizedActual?: number;
  /** Estimated-only portion of spend30Days */
  spend30DaysEstimated?: number;
  /** Estimated-only portion of spend30DaysAmortized */
  spend30DaysAmortizedEstimated?: number;
  /** Billing-only portion of spend30Days */
  spend30DaysBilling?: number;
  /** Billing-only portion of spend30DaysAmortized */
  spend30DaysAmortizedBilling?: number;
  /** Breakdown of estimated fallback by estimator source */
  spend30DaysEstimatedSourceBreakdown?: {
    billing: number;
    estimated_metrics_pricing: number;
    estimated_sku_pricing: number;
  };
  spend30DaysComposition?: CostComposition;
}

export interface SubscriptionHistory {
  id?: string;
  subscriptionId: string;
  displayName: string;
  history: SubscriptionHistoryItem[];
}

export interface SubscriptionHistoryItem {
  /** 20250520 */
  date: number;
  /** Omitted when the provider did not supply complete, current score evidence. */
  secureScore?: number;
  secureScoreEvidence?: SecureScoreEvidence;
  advisorScore?: number;
  advisorScores?: AdvisorScorePillarScores;
  resourcesTotal: number;
  /** Versioned counting contract for resourcesTotal. Missing means legacy-analyzed-v1. */
  resourcesTotalBasis?: ResourceTotalBasis;
  /** Legacy diagnostic count retained across the canonical-visible migration. */
  resourcesAnalyzedTotal?: number;
  recommendations: RecommendationStats;
  recommendationsUnique: RecommendationStats;
  recommendationsCustom: RecommendationStats;
  recommendationSummary: RecommendationSummary[];
}

export interface SubscriptionPolicies {
  locationPlacementId: string;
  quotaId: string;
  spendingLimit: string;
}

export interface SubscriptionProperties {
  /** Omitted when no current or last-known Defender for Cloud score exists. */
  secureScore?: number;
  secureScoreEvidence?: SecureScoreEvidence;
  advisorScore?: number;
  advisorScoreCost?: number;
  advisorScoreSecurity?: number;
  advisorScorePerformance?: number;
  advisorScoreReliability?: number;
  advisorScoreOperationalExcellence?: number;
  currency: string;
  currencySymbol: string;
  foundCurrency: boolean;
  showAmortizedCosts: boolean;
}
