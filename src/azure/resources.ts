import type { RecommendationEffortEstimateBreakdown } from './recommendations';
import type { ImpersonationAttribution } from '../identity/userImpersonation';
import type { AzureNativeDiscountEligibleSpendProjectionV1 } from './nativeDiscountEligibility.js';
import type { KnownResourceGroupSpend } from '../common/knownResourceGroupSpend.js';

export interface ResourcesByType extends AzureNativeDiscountEligibleSpendProjectionV1 {
  type: string;
  resources: number;
  /** Qualified captured subtotal when complete group spend is unavailable. Counts are independent for each monetary basis. */
  knownSpend30Days?: KnownResourceGroupSpend;
  /** effective spend baseline used by summaries (rolling 30-day window in current pipeline) */
  spendBilling?: number;
  /** amortized variant of spendBilling */
  spendBillingAmortized?: number;
  /** previous-window baseline aligned with spendBilling semantics */
  spendPreviousBilling?: number;
  spendPreviousBillingAmortized?: number;
  /** total spend over the last 30 days */
  spend30Days?: number;
  spend30DaysAmortized?: number;
  /** Billing-backed/estimated portions of this group's own rolling 30-day spend. */
  spend30DaysActual?: number;
  spend30DaysAmortizedActual?: number;
  spend30DaysEstimated?: number;
  spend30DaysAmortizedEstimated?: number;
  /** total spend over the previous 30 days */
  spendPrevious30Days?: number;
  spendPrevious30DaysAmortized?: number;
  /** total spend over the last 7 days */
  spend7Days?: number;
  spend7DaysAmortized?: number;
  /** total spend over the previous 7 days */
  spendPrevious7Days?: number;
  spendPrevious7DaysAmortized?: number;
}

export interface ResourceByLocation extends AzureNativeDiscountEligibleSpendProjectionV1 {
  location: string;
  resources: number;
  /** effective spend baseline used by summaries (rolling 30-day window in current pipeline) */
  spendBilling?: number;
  /** amortized variant of spendBilling */
  spendBillingAmortized?: number;
  /** previous-window baseline aligned with spendBilling semantics */
  spendPreviousBilling?: number;
  spendPreviousBillingAmortized?: number;
  /** total spend over the last 30 days */
  spend30Days?: number;
  spend30DaysAmortized?: number;
  /** Billing-backed/estimated portions of this group's own rolling 30-day spend. */
  spend30DaysActual?: number;
  spend30DaysAmortizedActual?: number;
  spend30DaysEstimated?: number;
  spend30DaysAmortizedEstimated?: number;
  /** total spend over the previous 30 days */
  spendPrevious30Days?: number;
  spendPrevious30DaysAmortized?: number;
  /** total spend over the last 7 days */
  spend7Days?: number;
  spend7DaysAmortized?: number;
  /** total spend over the previous 7 days */
  spendPrevious7Days?: number;
  spendPrevious7DaysAmortized?: number;
}

/**
 * Rolling 30-day spend for one tag value in one subscription, published in
 * `SubscriptionStats.resourcesByTag`. Tags are the effective tags the Cost Tree
 * groups by: Spotto rule tags win over Azure tags for the same key (keys compared
 * case-insensitively, values trimmed).
 *
 * Every published key's rows (values, the optional folded row and the optional
 * untagged row) sum to the subscription's `spend30Days` (and the matching amortized
 * and previous-window totals). Each key lists at most 25 values per subscription.
 * Spend on a billed resource that is not in the inventory carries the tags the
 * company's tag rules give its id (as in the Cost Tree), otherwise it is untagged;
 * it adds spend but not resources.
 */
export interface ResourceByTag {
  /** Tag key in its most common casing in this subscription. */
  tagKey: string;
  /** Tag value; null is either the spend without this tag or, when `otherValueCount` is set, the folded remainder. */
  tagValue: string | null;
  /** Present (greater than 0) only on the folded remainder row: how many tag values were folded into it. */
  otherValueCount?: number;
  /** Resources in this row. */
  resources: number;
  /** Rolling 30-day spend on the same basis as the subscription's `spend30Days`, rounded to cents. Omitted only when the window is unavailable. */
  spend30Days?: number;
  spend30DaysAmortized?: number;
  /** Spend over the 30 days before that, rounded to cents. Omitted only when the window is unavailable. */
  spendPrevious30Days?: number;
  spendPrevious30DaysAmortized?: number;
}

export interface ResourceTypeReference {
  type: string;
}

export interface ResourceLink {
  name: string;
  url: string;
  doc: string;
  disabled?: boolean;
}

export interface AzureResourceNotesFields {
  knownIssues?: string;
  troubleshooting?: string;
  performance?: string;
  maintenance?: string;
  migration?: string;
  dependencies?: string;
  securityCompliance?: string;
}

export type AzureResourceNotesField = keyof AzureResourceNotesFields;

export interface GetAzureResourceNotesQuery {
  resourceId: string;
}

export interface AzureResourceNotes extends ImpersonationAttribution {
  resourceId: string;
  subscriptionId: string;
  notes: AzureResourceNotesFields;
  updatedAt?: string;
  updatedByUserId?: string;
  updatedByDisplayName?: string;
}

export interface SaveAzureResourceNotesRequest {
  resourceId: string;
  notes: AzureResourceNotesFields;
}

export interface RecommendationEffortEstimateProfileOverride {
  effortHours?: number;
  breakdown?: RecommendationEffortEstimateBreakdown;
}

export interface RecommendationEffortEstimateProfilesOverride {
  clickops?: RecommendationEffortEstimateProfileOverride;
  devops?: RecommendationEffortEstimateProfileOverride;
  enterprise?: RecommendationEffortEstimateProfileOverride;
}

export interface RecommendationBulkEffortEstimateProfileOverride {
  setupHours?: number;
  perResourceHours?: number;
  validationHours?: number;
}

export interface RecommendationBulkEffortEstimateProfilesOverride {
  clickops?: RecommendationBulkEffortEstimateProfileOverride;
  devops?: RecommendationBulkEffortEstimateProfileOverride;
  enterprise?: RecommendationBulkEffortEstimateProfileOverride;
}

export interface RecommendationBulkEffortEstimatesOverride {
  supported?: boolean;
  threshold?: number;
  profiles?: RecommendationBulkEffortEstimateProfilesOverride;
}

export interface RecommendationEffortEstimatesOverride {
  profiles?: RecommendationEffortEstimateProfilesOverride;
  bulk?: RecommendationBulkEffortEstimatesOverride;
  notes?: string;
}

export interface AzureResourceEffortEstimateOverride {
  recommendationId: string;
  effortEstimatesOverride: RecommendationEffortEstimatesOverride;
  updatedAt?: string;
  updatedByUserId?: string;
  updatedByDisplayName?: string;
}

export interface AzureResourceEffortEstimatesDocument {
  version: '1.0';
  overrides: AzureResourceEffortEstimateOverride[];
}
