import {
  isMicrosoft365PricingOverride,
  isMicrosoft365AgreementTerms,
  isMicrosoft365PricingProjection,
  isMicrosoft365PricingRevision,
  type Microsoft365AgreementTerms,
  type Microsoft365PricingProjection,
} from './microsoft365PricingOverrides';
import { isMicrosoft365AccountReviewReason, type Microsoft365AccountReviewReason } from './microsoft365AccountReview';
import { isMicrosoft365PricingFacts, type Microsoft365PricingFacts } from './microsoft365PricingFacts';
import {
  isMicrosoft365AccountCapabilities,
  isMicrosoft365CapabilityProjection,
  isMicrosoft365ProductCapabilities,
  type Microsoft365AccountCapabilities,
  type Microsoft365CapabilityProjection,
  type Microsoft365ProductCapabilities,
} from './microsoft365Capabilities';
import {
  isMicrosoft365AccountProfile,
  isMicrosoft365AccountUsage,
  isMicrosoft365LicenseBreakdownRow,
  isMicrosoft365LicenseProductUsage,
  isMicrosoft365UsageSummary,
  type Microsoft365AccountProfile,
  type Microsoft365AccountUsage,
  type Microsoft365LicenseBreakdownRow,
  type Microsoft365LicenseProductUsage,
  type Microsoft365SignInStatus,
  type Microsoft365UsageSummary,
} from './microsoft365Usage';

export const MICROSOFT_365_LICENSE_SOURCES = [
  'subscribedSkus',
  'users',
  'signInActivity',
  'reportSettings',
  'officeActiveUsers',
  'officeAppUsage',
  'copilotUsage',
  'subscriptions',
  'organization',
  // Append only: engine collection checkpoints address sources by position.
  'mailboxUsage',
  'oneDriveUsage',
  'officeActiveUserCounts',
] as const;
export type Microsoft365SourceName = (typeof MICROSOFT_365_LICENSE_SOURCES)[number];
/** Sources added after the first release. Artifacts and views collected earlier do not have them. */
export const MICROSOFT_365_LATER_LICENSE_SOURCES = [
  'subscriptions',
  'organization',
  'mailboxUsage',
  'oneDriveUsage',
  'officeActiveUserCounts',
] as const;
export type Microsoft365LaterSourceName = (typeof MICROSOFT_365_LATER_LICENSE_SOURCES)[number];
/** Per-source record in which later sources are optional. */
export type Microsoft365SourceRecord<T> = Record<Exclude<Microsoft365SourceName, Microsoft365LaterSourceName>, T> &
  Partial<Record<Microsoft365LaterSourceName, T>>;
export type Microsoft365CoverageState = 'complete' | 'partial' | 'denied' | 'unavailable' | 'failed';
export type Microsoft365RecoveryAction = 'review_access' | 'retry_collection' | 'none';
export interface Microsoft365LicenseSource {
  endpoint: string;
  requiredPermissions: string[];
  state: Microsoft365CoverageState;
  reason?: string;
  httpStatus?: number;
  attemptedAt: string;
  observedAt: string | null;
  data: Record<string, unknown>[] | null;
  period?: 'D30' | 'D28' | 'D180';
  recovery?: { action: Microsoft365RecoveryAction; optional: boolean };
}
export interface Microsoft365LicenseArtifact {
  schemaVersion: 'microsoft-365-licenses/v1';
  tenantId: string;
  generatedAt: string;
  tenantSyncRunId?: string;
  sources: Microsoft365SourceRecord<Microsoft365LicenseSource>;
  reportIdentity: {
    concealment: 'concealed' | 'identifiable' | 'unknown';
    correlation: 'not_performed' | 'performed' | 'identities_concealed';
  };
}
export interface Microsoft365LicenseCoverage extends Omit<Microsoft365LicenseSource, 'data' | 'endpoint' | 'recovery'> {
  recovery: { action: Microsoft365RecoveryAction; optional: boolean };
  observedRowCount: number | null;
  omittedRowCount: number;
  /** Users coverage records account workload dates omitted by the view's byte guard. */
  notes?: 'workload_dates_omitted_for_size'[];
}
export interface Microsoft365LicenseRow {
  /** Conditional stock/term review. Reference valuation never establishes cancellable contracted cash. */
  commercialReview?: Microsoft365SeatCommercialReview;
  /** Full-population counts for enabled accounts holding this SKU; null when usage evidence is unavailable. */
  usage?: Microsoft365LicenseProductUsage | null;
  /** Live tenant service-plan evidence; absent on older snapshots. */
  capabilities?: Microsoft365ProductCapabilities;
  skuId: string;
  skuPartNumber: string;
  /** Engine-resolved display name; absent on older views or when product identity is unknown. */
  productName?: string;
  appliesTo: string | null;
  capabilityStatus: string | null;
  enabledUnits: number | null;
  consumedUnits: number | null;
  unallocatedUnits: number | null;
  warningUnits: number | null;
  suspendedUnits: number | null;
  /**
   * Commercial subscriptions for this product, earliest lifecycle date first; absent when subscription evidence was
   * not collected. `nextLifecycleDateTime` is when the subscription moves to its next state if it is not renewed.
   */
  renewals?: Microsoft365LicenseRenewal[];
  /** Subscriptions beyond the published `renewals` bound. Absent means none were omitted. Calculations use the full population. */
  omittedRenewalCount?: number;
}
/** Display evidence about the next lifecycle date, never a commercial term, renewal, commitment or reduction date. */
export type Microsoft365LicenseLifecycleDateState = 'future' | 'elapsed_at_scan' | 'placeholder' | 'unavailable';
/**
 * `monthly_movement`: the date moved one calendar month between adjacent monthly observations, both within 35 days (inferred).
 * `near_horizon`: future and within 35 days, without observed movement. `long_horizon`: future and more than 35 days away;
 * inconsistent with an ordinary monthly term end but does not establish term, commitment, renewal or reduction eligibility.
 * `none`: not Enabled, a trial, no identity, or no future date.
 */
export type Microsoft365LicenseLifecycleSignal = 'monthly_movement' | 'near_horizon' | 'long_horizon' | 'none';
export interface Microsoft365LicenseRenewal {
  sourceSubscriptionId?: string | null;
  createdDateTime?: string | null;
  observedAt?: string | null;
  /** Enabled, Warning (expired, in grace), Suspended, LockedOut or Deleted. */
  status: string | null;
  isTrial: boolean | null;
  totalLicenses: number | null;
  nextLifecycleDateTime: string | null;
  /** Absent when lifecycle evidence was not evaluated. Display only; never read by pricing or term selection. */
  lifecycleDateState?: Microsoft365LicenseLifecycleDateState;
  lifecycleSignal?: Microsoft365LicenseLifecycleSignal;
  /** The two ascending observation months (YYYY-MM) supporting `monthly_movement`; otherwise empty. */
  lifecycleMovementMonths?: string[];
}
/** Seats per lifecycle date (UTC calendar day). Signal quantities sum to `quantity`. */
export interface Microsoft365SeatCapacityByDate {
  date: string;
  quantity: number;
  contractCount: number;
  monthlyMovementQuantity: number;
  nearHorizonQuantity: number;
  longHorizonQuantity: number;
}
/** Observed contract capacity by next lifecycle date. Dates are not commitment ends or reduction dates. */
export interface Microsoft365SeatCommercialTerms {
  observedAt: string;
  /** Date ascending, unique, at most MICROSOFT365_SEAT_CAPACITY_DATE_LIMIT. */
  capacityByDate: Microsoft365SeatCapacityByDate[];
  /** Seats on contracts whose lifecycle date is not in the future. Dated plus undated equals enabled units. */
  undatedQuantity: number;
}
/** `on_date`/`through_date` carry a capacity date; signal groups carry null. */
export interface Microsoft365UnassignedSeatAllocationGroup {
  kind: 'on_date' | 'through_date' | 'monthly_movement' | 'long_horizon';
  date: string | null;
  quantity: number;
  /** max(0, unassigned − (enabled − quantity)) */
  minUnassigned: number;
  /** min(unassigned, quantity) */
  maxUnassigned: number;
}
/**
 * Bounds on how many unassigned seats could sit in each contract group, treating stock as interchangeable. Microsoft does not
 * attribute assigned seats to contracts. Groups overlap: never add their bounds. Never reducible quantities or savings.
 */
export interface Microsoft365UnassignedSeatAllocation {
  basis: 'interchangeable_stock_bounds';
  enabledUnits: number;
  unassignedUnits: number;
  /** At most 2 × MICROSOFT365_SEAT_CAPACITY_DATE_LIMIT + 2, unique by kind and date. */
  groups: Microsoft365UnassignedSeatAllocationGroup[];
}
export const MICROSOFT365_SEAT_CAPACITY_DATE_LIMIT = 16;
/** Published `renewals` rows per product; the remainder is counted in `omittedRenewalCount`. */
export const MICROSOFT365_LICENSE_RENEWAL_ROW_LIMIT = 32;
/** Decoded summary bytes readers accept. Publishers bound optional enrichment to stay under it. */
export const MICROSOFT365_LICENSE_SUMMARY_MAX_BYTES = 16 * 1024 * 1024;

export interface Microsoft365SeatCommercialReview {
  observedAt: string;
  candidateUnassignedUnits: number | null;
  recentStockReview: 'review-owner-reseller' | 'not-indicated' | 'unassessed';
  retainedEntitlements: 'unassessed';
  accountPurposeAndAssignmentPaths: 'unassessed';
  immediateRemoval: { verifiedUnits: null; monthlyCashReduction: null; effectiveAt: null };
  reassignment: { candidateUnits: number | null; status: 'owner-validation-required' };
  futureAvoidance: { verifiedMonthlyAmount: null; effectiveAt: null };
  renewalReduction: { verifiedUnits: null; monthlyCashReduction: null; effectiveAt: null };
  referenceUnassignedMonthlyValues: Array<{ amount: number; currency: string; basis: 'list_price_estimate' }>;
  /** Both objects or both 'unassessed'. Objects only when contract quantities reconcile to enabled units. */
  commercialTerms: 'unassessed' | Microsoft365SeatCommercialTerms;
  unassignedAllocationToSubscriptions: 'unassessed' | Microsoft365UnassignedSeatAllocation;
}
export interface Microsoft365LicensedAccountRow {
  /** API's single primary review reason, after current license decisions; absent on stored/older rows. */
  mainReviewReason?: Microsoft365AccountReviewReason;
  /** Assignment enablement; neither provisioning success nor measured deployment/usage. */
  capabilities?: Microsoft365AccountCapabilities;
  id: string;
  displayName: string | null;
  userPrincipalName: string | null;
  accountEnabled: boolean | null;
  skuIds: string[] | null;
  lastSuccessfulSignInAt: string | null;
  signInOlderThan90Days: boolean | null;
  userType?: 'Member' | 'Guest' | null;
  createdAt?: string | null;
  /** Derived from the same evidence and 90-day thresholds as signInOlderThan90Days. */
  signInStatus?: Microsoft365SignInStatus;
  profile?: Microsoft365AccountProfile;
  usage?: Microsoft365AccountUsage;
}
export interface Microsoft365UsageRow {
  key: string;
  userPrincipalName: string | null;
  displayName: string | null;
  reportRefreshDate: string | null;
  lastActivityDate: string | null;
  fields: Record<string, string>;
}
export type Microsoft365UsageSource = 'officeActiveUsers' | 'officeAppUsage' | 'copilotUsage';
export interface Microsoft365LicenseView {
  /** Default estimate market derived from the tenant organization's country; not invoice currency evidence. */
  marketCurrency?: string;
  pricingFacts?: Microsoft365PricingFacts;
  pricingRevision?: string;
  /** Full-population usage counts computed before account/report detail trimming. */
  usage?: Microsoft365UsageSummary;
  /** Independent capability facts/notices; never silently added to monetary totals. */
  capabilities?: Microsoft365CapabilityProjection;
  schemaVersion: 'microsoft-365-license-view/v1';
  tenantId: string;
  generatedAt: string;
  tenantSyncRunId?: string;
  coverage: Microsoft365SourceRecord<Microsoft365LicenseCoverage>;
  reportIdentity: Microsoft365LicenseArtifact['reportIdentity'];
  summary: {
    productCount: number | null;
    licensedAccountCount: number | null;
    disabledLicensedAccountCount: number | null;
    /** Confirmed full-population minimum when an exact total is unavailable; independent of detail truncation. */
    observedLicensedAccountCount?: number;
    observedDisabledLicensedAccountCount?: number;
    accountsWithUnknownAssignments: number | null;
  };
  licenses: Microsoft365LicenseRow[];
  accounts: Microsoft365LicensedAccountRow[];
  reports: Record<Microsoft365UsageSource, Microsoft365UsageRow[]>;
  /**
   * Stored by the engine: one list-price estimate per supported market currency (for example USD, NZD, AUD).
   * The tenant view is shared across companies, so the API returns the viewer's market as `pricing` instead.
   */
  pricingByCurrency?: Record<string, Microsoft365LicensePricing>;
  /** Served by the API for the explicit or inferred estimate currency. Unavailable currencies have no estimate. */
  pricing?: Microsoft365LicensePricing;
  /** Duplicate and downgrade findings from curated rules; absent on older snapshots. */
  insights?: Microsoft365LicenseInsights;
  /** The tenant's Microsoft 365 organization; absent on older snapshots or without organization evidence. */
  organization?: Microsoft365Organization;
}
export interface Microsoft365Organization {
  displayName: string | null;
  /** The organization's default verified domain, for example `contoso.com`. */
  defaultDomain: string | null;
}
/**
 * overlap: the product's capabilities are already included in another product on the same enabled, recently active account.
 * downgrade: a usage or premium-feature scenario; qualification distinguishes selected eligible edges from conditional reviews.
 */
export type Microsoft365LicenseInsightKind = 'overlap' | 'downgrade';
/** available: report rows matched by exact user principal name. Otherwise downgrade counts are unknown. */
export type Microsoft365DowngradeEvidence = 'available' | 'report_unavailable' | 'identities_concealed';
/**
 * Why downgrade evidence is report_unavailable; several can apply. app_usage_report_unavailable: Microsoft's Microsoft 365
 * Apps usage report was not received. account_inventory_incomplete: the product inventory or account list was incomplete.
 * app_usage_incomplete: the Apps report arrived but was partial or did not cover every account a rule needed.
 * copilot_usage_incomplete: the Copilot usage report did not cover every account a Copilot rule needed.
 */
export type Microsoft365DowngradeEvidenceGap =
  | 'app_usage_report_unavailable'
  | 'account_inventory_incomplete'
  | 'app_usage_incomplete'
  | 'copilot_usage_incomplete';
export const MICROSOFT365_DOWNGRADE_EVIDENCE_GAPS: readonly Microsoft365DowngradeEvidenceGap[] = [
  'app_usage_report_unavailable',
  'account_inventory_incomplete',
  'app_usage_incomplete',
  'copilot_usage_incomplete',
];
export interface Microsoft365LicenseInsight {
  accountId: string;
  /** The redundant (overlap) or downgradable product assignment. */
  skuId: string;
  kind: Microsoft365LicenseInsightKind;
  ruleId: string;
  /** Overlap: products on the same account that already include this one. */
  coveredBySkuIds?: string[];
  /** Downgrade: suggested replacement; null means the product could be removed. */
  targetSkuPartNumber?: string | null;
  targetProductName?: string | null;
  /** True when the assignment comes only from group-based licensing, so the change belongs on the group. */
  assignedByGroup?: boolean;
  /** Only the selected eligible scenario contributes financial estimates; absent means legacy eligibility. */
  qualification?: 'eligible' | 'conditional' | 'alternative';
  /** Facts supporting the downgrade review, independent of whether a target storage limit blocked it. */
  evidence?: {
    windows: boolean | null;
    mac: boolean | null;
    web: boolean | null;
    mobile: boolean | null;
    mailboxUsedBytes: number | null;
    mailboxHasArchive: boolean | null;
    oneDriveUsedBytes: number | null;
    /** True only when every applicable target storage limit was checked. */
    storageChecked: boolean;
    noOfficeDesktopApps?: boolean | null;
    /** Entitlements alone do not prove premium features unused. */
    premiumRequirementsVerified?: boolean;
  };
  /** Informational downgrade finding, excluded from candidate counts and savings. */
  blockedBy?: (
    | 'mailbox_over_target_limit'
    | 'onedrive_over_target_limit'
    | 'storage_unknown'
    | 'archive_requires_review'
    | 'premium_requirements_unverified'
  )[];
}
export interface Microsoft365LicenseInsights {
  rulesVersion: string;
  /** Totals across every observed account; null when the evidence they need is unavailable. */
  overlapAssignmentCount: number | null;
  overlapAccountCount: number | null;
  /** Accounts with at least one downgrade suggestion. */
  downgradeCandidateCount: number | null;
  /** Accounts with blocked scenarios and no eligible target; excluded from downgradeCandidateCount. */
  downgradeBlockedCount?: number | null;
  downgradeEvidence: Microsoft365DowngradeEvidence;
  /** Why downgrade evidence is report_unavailable, each gap once; absent on older scans and whenever evidence is not report_unavailable. */
  downgradeEvidenceGaps?: Microsoft365DowngradeEvidenceGap[];
  /** Findings for the listed account and product rows only. */
  findings: Microsoft365LicenseInsight[];
}
/**
 * paid: known commercially paid per-user product, even when this market has no price. free: no-cost/trial/viral entitlement.
 * capacity: tenant-level capacity, not a human seat. unpriced: product without a reliable commercial classification/reference price.
 */
export type Microsoft365LicenseProductCategory = 'paid' | 'free' | 'capacity' | 'unpriced';
/** Product family for grouping and icons. */
export type Microsoft365LicenseProductFamily =
  | 'microsoft365'
  | 'copilot'
  | 'exchange'
  | 'teams'
  | 'sharepoint'
  | 'powerBi'
  | 'powerPlatform'
  | 'visio'
  | 'project'
  | 'dynamics'
  | 'security'
  | 'windows'
  | 'other';
/** verified: taken from the publisher's current price list. reference: long-standing list price that has not been re-verified this cycle. */
export type Microsoft365LicensePriceConfidence = 'verified' | 'reference';
export type Microsoft365LicensePriceDerivation = 'usd_list' | 'observed_local' | 'market_factor' | 'customer_override';
export interface Microsoft365LicenseProductPricing {
  referenceUnitPriceMonthly?: number | null;
  skuId: string;
  skuPartNumber: string;
  productName: string;
  family: Microsoft365LicenseProductFamily;
  category: Microsoft365LicenseProductCategory;
  priceConfidence: Microsoft365LicensePriceConfidence | null;
  /**
   * How the unit price in this currency was obtained: the USD list price itself, a local price observed on the
   * publisher's site, or a legacy USD conversion. `priceConfidence` describes the selected unit price.
   */
  priceDerivation?: Microsoft365LicensePriceDerivation | null;
  /** Review date and publisher source for the selected price; absent on legacy snapshots. */
  priceCheckedAt?: string | null;
  priceSource?: string | null;
  /** Per user per month in `Microsoft365LicensePricing.currency`, annual commitment, excluding tax. */
  unitPriceMonthly: number | null;
  purchasedUnits: number | null;
  assignedUnits: number | null;
  unassignedUnits: number | null;
  /** Assignments on disabled accounts in the listed account rows; null when user evidence is unavailable. */
  disabledAccountUnits: number | null;
  /** Assignments on enabled accounts whose last successful sign-in is older than 90 days; null when sign-in evidence is unavailable. */
  inactiveAccountUnits: number | null;
  monthlyCost: number | null;
  unassignedMonthlyCost: number | null;
  disabledMonthlyCost: number | null;
  inactiveMonthlyCost: number | null;
  /** Recently signed-in enabled seats with no Office activity in 30 days. Review value, never reclaim. */
  noOfficeActivityMonthlyCost?: number | null;
  /** Redundant assignments on enabled, recently active accounts (disjoint from disabled and inactive); absent on older snapshots. */
  overlapAccountUnits?: number | null;
  overlapMonthlyCost?: number | null;
  /** Downgrade candidates holding this product and the monthly saving of the suggested change. */
  downgradeAccountUnits?: number | null;
  downgradeMonthlySaving?: number | null;
}
export interface Microsoft365LicensePricing {
  /** Known non-saving target edges; consumers suppress these findings instead of recommending a zero-value downgrade. */
  nonSavingDowngradeEdges?: import('./microsoft365PricingFacts').Microsoft365PricingEdge[];
  /** Full-population account groups with monthly list-price estimates in this entry's currency. Never stored in history. */
  breakdowns?: {
    domain: Microsoft365LicenseBreakdownRow[];
    department: Microsoft365LicenseBreakdownRow[];
    /** Country, falling back to usageLocation. */
    country: Microsoft365LicenseBreakdownRow[];
  };
  basis: 'list_price_estimate' | 'customer_price_estimate' | 'mixed_price_estimate';
  projection?: Microsoft365PricingProjection;
  /** The tenant's saved agreement terms, passed through by the API so every viewer sees the same action timing. */
  agreementTerms?: Microsoft365AgreementTerms;
  breakdownsUnavailableReason?: 'pricing_facts_unavailable' | 'group_limit_exceeded' | 'contribution_limit_exceeded';
  /** Price list identifier, for example `microsoft-2026-07`. */
  priceListVersion: string;
  /** ISO currency of every amount. */
  currency: string;
  /** Legacy USD substitution flag. Current producers return false and never substitute another currency. */
  currencyFallback: boolean;
  term: 'annual_commitment' | 'customer_agreement' | 'mixed';
  /** Product rows sorted by unused monthly value, highest first. */
  products: Microsoft365LicenseProductPricing[];
  /**
   * Estimated list price per month for each listed account id with at least one priced license. The engine stores
   * this empty (and omits the two id lists below) in `pricingByCurrency`, because one copy per currency would crowd
   * accounts out of the bounded snapshot; the API adds all three for the served currency with
   * `withMicrosoft365AccountPricing` from `@spottoai/platform/calc/licensing`.
   */
  accountMonthlyCosts: Record<string, number>;
  /** Accounts holding chargeable paid or unpriced licenses, independent of market prices; excludes confirmed nonpaid trial stock. */
  paidAccountIds?: string[];
  /** Accounts whose assigned products include a missing or unknown price; their monetary values are partial. */
  partialAccountPriceIds?: string[];
  /**
   * Totals are null when the evidence they need is unavailable (denied, failed or partial sources, or unknown
   * quantities), never a zero. Money is a subtotal of priced products; pricesComplete and pricedPaidUnits disclose gaps.
   * Current seat totals include paid and unpriced chargeable products, independent of market prices. Account-based counts are minimums when their completeness flag is false.
   */
  summary: {
    paidProductCount: number | null;
    unpricedProductCount: number | null;
    purchasedPaidUnits: number | null;
    assignedPaidUnits: number | null;
    unassignedPaidUnits: number | null;
    /** Priced subset of all paid products/seats; absent on legacy snapshots. */
    pricedPaidProductCount?: number | null;
    pricedPaidUnits?: number | null;
    /** False for incomplete inventory, unknown classifications or any paid product without a price. */
    pricesComplete?: boolean;
    monthlyCost: number | null;
    unassignedMonthlyCost: number | null;
    disabledAccountCount: number | null;
    disabledMonthlyCost: number | null;
    inactiveAccountCount: number | null;
    inactiveMonthlyCost: number | null;
    /** Recently signed-in enabled accounts with no Office activity; disjoint from disabled and 90-day sign-in groups. */
    noOfficeActivityAccountCount?: number | null;
    /** Priced value of the above seats, excluding tax; a review figure, never added to reclaim. */
    noOfficeActivityMonthlyCost?: number | null;
    /** Value of duplicate assignments; adds to the other reclaim values. Absent on older snapshots. */
    overlapMonthlyCost?: number | null;
    /** Saving if every priced downgrade candidate moved to its suggested product; not part of the reclaim total. */
    downgradeMonthlySaving?: number | null;
    /** True only when user and sign-in sources are complete, every listed account is known and no rows were omitted. */
    accountsComplete: boolean;
    /** True when every disabled licensed account is known and listed, even if other rows were omitted. */
    disabledAccountsComplete: boolean;
  };
}
export interface Microsoft365LicenseTenant {
  cloudAccountId: string;
  name: string;
  tenantId: string;
  supportsAccessUpdate: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.length <= 512;
const nullableText = (value: unknown): boolean => value === null || text(value);
const count = (value: unknown): boolean => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const nullableCount = (value: unknown): boolean => value === null || count(value);
const nullableBoolean = (value: unknown): boolean => value === null || typeof value === 'boolean';
const date = (value: unknown): boolean => text(value) && Number.isFinite(Date.parse(value));
const rows = (value: unknown, predicate: (row: unknown) => boolean): boolean =>
  Array.isArray(value) && value.length <= 2000 && value.every(predicate);

const money = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const nullableMoney = (value: unknown): boolean => value === null || money(value);
const PRICING_SUMMARY_COUNTS = [
  'paidProductCount',
  'unpricedProductCount',
  'purchasedPaidUnits',
  'assignedPaidUnits',
  'unassignedPaidUnits',
  'disabledAccountCount',
  'inactiveAccountCount',
] as const;
const PRICING_SUMMARY_MONEY = ['monthlyCost', 'unassignedMonthlyCost', 'disabledMonthlyCost', 'inactiveMonthlyCost'] as const;
const OPTIONAL_SUMMARY_MONEY = ['overlapMonthlyCost', 'downgradeMonthlySaving', 'noOfficeActivityMonthlyCost'] as const;
const OPTIONAL_PRODUCT_COUNTS = ['overlapAccountUnits', 'downgradeAccountUnits'] as const;
const OPTIONAL_PRODUCT_MONEY = ['overlapMonthlyCost', 'downgradeMonthlySaving', 'noOfficeActivityMonthlyCost'] as const;
const optional = (value: unknown, predicate: (value: unknown) => boolean): boolean => value === undefined || predicate(value);
const calendarDate = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const calendarMonth = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}$/.test(value) && calendarDate(`${value}-01`);
const LIFECYCLE_DATE_STATES = ['future', 'elapsed_at_scan', 'placeholder', 'unavailable'];
const LIFECYCLE_SIGNALS = ['monthly_movement', 'near_horizon', 'long_horizon', 'none'];
/** Display-only lifecycle fields are all present or all absent, and a signal never outruns its date state. */
const isRenewalLifecycle = (renewal: Record<string, unknown>): boolean => {
  const present = ['lifecycleDateState', 'lifecycleSignal', 'lifecycleMovementMonths'].filter(key => renewal[key] !== undefined).length;
  if (present === 0) return true;
  const months = renewal.lifecycleMovementMonths;
  return (
    present === 3 &&
    LIFECYCLE_DATE_STATES.includes(renewal.lifecycleDateState as string) &&
    LIFECYCLE_SIGNALS.includes(renewal.lifecycleSignal as string) &&
    Array.isArray(months) &&
    months.every(calendarMonth) &&
    (renewal.lifecycleSignal === 'monthly_movement' ? months.length === 2 && months[0] < months[1] : months.length === 0) &&
    (renewal.lifecycleSignal === 'none' || renewal.lifecycleDateState === 'future') &&
    (renewal.lifecycleDateState === 'unavailable') === (renewal.nextLifecycleDateTime === null)
  );
};
const isSeatCapacityByDate = (value: unknown): value is Record<string, number> & { date: string } =>
  isRecord(value) &&
  calendarDate(value.date) &&
  ['quantity', 'contractCount', 'monthlyMovementQuantity', 'nearHorizonQuantity', 'longHorizonQuantity'].every(key => count(value[key])) &&
  Number(value.contractCount) > 0 &&
  Number(value.monthlyMovementQuantity) + Number(value.nearHorizonQuantity) + Number(value.longHorizonQuantity) === value.quantity;
type SeatCapacityRows = { capacityByDate: Array<Record<string, number> & { date: string }>; undatedQuantity: number };
const isSeatCommercialTerms = (value: unknown): value is SeatCapacityRows =>
  isRecord(value) &&
  date(value.observedAt) &&
  count(value.undatedQuantity) &&
  Array.isArray(value.capacityByDate) &&
  value.capacityByDate.length <= MICROSOFT365_SEAT_CAPACITY_DATE_LIMIT &&
  value.capacityByDate.every(isSeatCapacityByDate) &&
  value.capacityByDate.every((row, index, all) => index === 0 || all[index - 1].date < row.date);
/** Bounds are recomputed from the capacity table: a publisher cannot widen or invent an allocation. */
const isUnassignedSeatAllocation = (value: unknown, terms: SeatCapacityRows): boolean => {
  if (
    !isRecord(value) ||
    value.basis !== 'interchangeable_stock_bounds' ||
    !count(value.enabledUnits) ||
    !count(value.unassignedUnits) ||
    value.enabledUnits === 0 ||
    Number(value.unassignedUnits) > Number(value.enabledUnits) ||
    !Array.isArray(value.groups) ||
    value.groups.length > MICROSOFT365_SEAT_CAPACITY_DATE_LIMIT * 2 + 2
  )
    return false;
  const enabled = value.enabledUnits as number,
    unassigned = value.unassignedUnits as number,
    rows = terms.capacityByDate;
  if (rows.reduce((total, row) => total + row.quantity, terms.undatedQuantity) !== enabled) return false;
  const expected = (kind: unknown, day: unknown): number | null => {
    if (kind === 'monthly_movement' || kind === 'long_horizon') {
      if (day !== null) return null;
      const key = kind === 'monthly_movement' ? 'monthlyMovementQuantity' : 'longHorizonQuantity';
      return rows.reduce((total, row) => total + row[key], 0);
    }
    const index = rows.findIndex(row => row.date === day);
    if (index < 0) return null;
    if (kind === 'on_date') return rows[index].quantity;
    if (kind === 'through_date') return rows.slice(0, index + 1).reduce((total, row) => total + row.quantity, 0);
    return null;
  };
  // The complete group set: every date's on_date and through_date group, then the two horizon totals, each only when
  // its quantity is positive. Matching the count after each group is checked unique and exact rules out omitted groups.
  let through = 0;
  const expectedCount =
    rows.reduce((total, row) => {
      through += row.quantity;
      return total + (row.quantity > 0 ? 1 : 0) + (through > 0 ? 1 : 0);
    }, 0) +
    (rows.some(row => row.monthlyMovementQuantity > 0) ? 1 : 0) +
    (rows.some(row => row.longHorizonQuantity > 0) ? 1 : 0);
  if (value.groups.length !== expectedCount) return false;
  const seen = new Set<string>();
  return value.groups.every(group => {
    if (!isRecord(group) || !count(group.quantity) || !count(group.minUnassigned) || !count(group.maxUnassigned)) return false;
    const identity = `${String(group.kind)}|${String(group.date)}`;
    if (seen.has(identity)) return false;
    seen.add(identity);
    const quantity = expected(group.kind, group.date);
    return (
      quantity !== null &&
      quantity > 0 &&
      group.quantity === quantity &&
      group.minUnassigned === Math.max(0, unassigned - (enabled - quantity)) &&
      group.maxUnassigned === Math.min(unassigned, quantity)
    );
  });
};
/** An allocation describes its own product's stock, not another row's. */
const allocationMatchesRow = (review: unknown, row: Record<string, unknown>): boolean => {
  const allocation = (review as Microsoft365SeatCommercialReview).unassignedAllocationToSubscriptions;
  return allocation === 'unassessed' || (allocation.enabledUnits === row.enabledUnits && allocation.unassignedUnits === row.unallocatedUnits);
};
const isSeatCommercialReview = (value: unknown): boolean =>
  isRecord(value) &&
  date(value.observedAt) &&
  nullableCount(value.candidateUnassignedUnits) &&
  ['review-owner-reseller', 'not-indicated', 'unassessed'].includes(value.recentStockReview as string) &&
  ['retainedEntitlements', 'accountPurposeAndAssignmentPaths'].every(key => value[key] === 'unassessed') &&
  (value.commercialTerms === 'unassessed'
    ? value.unassignedAllocationToSubscriptions === 'unassessed'
    : isSeatCommercialTerms(value.commercialTerms) && isUnassignedSeatAllocation(value.unassignedAllocationToSubscriptions, value.commercialTerms)) &&
  ['immediateRemoval', 'renewalReduction'].every(
    key => isRecord(value[key]) && value[key].verifiedUnits === null && value[key].monthlyCashReduction === null && value[key].effectiveAt === null
  ) &&
  isRecord(value.reassignment) &&
  nullableCount(value.reassignment.candidateUnits) &&
  value.reassignment.status === 'owner-validation-required' &&
  isRecord(value.futureAvoidance) &&
  value.futureAvoidance.verifiedMonthlyAmount === null &&
  value.futureAvoidance.effectiveAt === null &&
  Array.isArray(value.referenceUnassignedMonthlyValues) &&
  value.referenceUnassignedMonthlyValues.length <= 32 &&
  value.referenceUnassignedMonthlyValues.every(
    row =>
      isRecord(row) &&
      typeof row.amount === 'number' &&
      Number.isFinite(row.amount) &&
      row.amount >= 0 &&
      typeof row.currency === 'string' &&
      /^[A-Z]{3}$/.test(row.currency) &&
      row.basis === 'list_price_estimate'
  );
const PRODUCT_COUNTS = ['purchasedUnits', 'assignedUnits', 'unassignedUnits'] as const;
const PRODUCT_MONEY = ['unitPriceMonthly', 'monthlyCost', 'unassignedMonthlyCost', 'disabledMonthlyCost', 'inactiveMonthlyCost'] as const;
const PRODUCT_FAMILIES: readonly Microsoft365LicenseProductFamily[] = [
  'microsoft365',
  'copilot',
  'exchange',
  'teams',
  'sharepoint',
  'powerBi',
  'powerPlatform',
  'visio',
  'project',
  'dynamics',
  'security',
  'windows',
  'other',
];

/** Validates one bounded list-price estimate (engine `pricingByCurrency` entry or API `pricing`). */
export function isMicrosoft365LicensePricing(value: unknown): value is Microsoft365LicensePricing {
  if (
    !isRecord(value) ||
    typeof value.basis !== 'string' ||
    !['list_price_estimate', 'customer_price_estimate', 'mixed_price_estimate'].includes(value.basis) ||
    typeof value.term !== 'string' ||
    !['annual_commitment', 'customer_agreement', 'mixed'].includes(value.term) ||
    !text(value.priceListVersion) ||
    typeof value.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(value.currency) ||
    typeof value.currencyFallback !== 'boolean' ||
    !isRecord(value.summary) ||
    !isRecord(value.accountMonthlyCosts)
  )
    return false;
  const summary = value.summary;
  if (
    !PRICING_SUMMARY_COUNTS.every(key => nullableCount(summary[key])) ||
    !PRICING_SUMMARY_MONEY.every(key => nullableMoney(summary[key])) ||
    !OPTIONAL_SUMMARY_MONEY.every(key => optional(summary[key], nullableMoney)) ||
    !optional(summary.noOfficeActivityAccountCount, nullableCount) ||
    typeof summary.accountsComplete !== 'boolean' ||
    typeof summary.disabledAccountsComplete !== 'boolean'
  )
    return false;
  if (
    (summary.pricedPaidProductCount !== undefined && !nullableCount(summary.pricedPaidProductCount)) ||
    (summary.pricedPaidUnits !== undefined && !nullableCount(summary.pricedPaidUnits)) ||
    (summary.pricesComplete !== undefined && typeof summary.pricesComplete !== 'boolean') ||
    (typeof summary.pricedPaidProductCount === 'number' &&
      typeof summary.paidProductCount === 'number' &&
      summary.pricedPaidProductCount > summary.paidProductCount) ||
    (typeof summary.pricedPaidUnits === 'number' &&
      typeof summary.purchasedPaidUnits === 'number' &&
      summary.pricedPaidUnits > summary.purchasedPaidUnits) ||
    ![value.paidAccountIds, value.partialAccountPriceIds].every(ids => ids === undefined || rows(ids, id => text(id) && !!id))
  )
    return false;
  const costs = Object.entries(value.accountMonthlyCosts);
  if (costs.length > 2000 || !costs.every(([key, cost]) => text(key) && !!key && money(cost))) return false;
  if (
    value.breakdowns !== undefined &&
    (!isRecord(value.breakdowns) ||
      !Object.keys(value.breakdowns).every(key => ['domain', 'department', 'country'].includes(key)) ||
      !['domain', 'department', 'country'].every(key => {
        const groups = (value.breakdowns as Record<string, unknown>)[key];
        // Up to 25 ordinary groups plus the always-retained Not Set and synthetic Other rows.
        return Array.isArray(groups) && groups.length <= 27 && groups.every(isMicrosoft365LicenseBreakdownRow);
      }))
  )
    return false;
  if (
    !optional(value.projection, isMicrosoft365PricingProjection) ||
    !optional(value.agreementTerms, isMicrosoft365AgreementTerms) ||
    !optional(value.breakdownsUnavailableReason, text)
  )
    return false;
  if (
    value.nonSavingDowngradeEdges !== undefined &&
    (!Array.isArray(value.nonSavingDowngradeEdges) ||
      value.nonSavingDowngradeEdges.length > 100000 ||
      !value.nonSavingDowngradeEdges.every(
        edge =>
          isRecord(edge) &&
          text(edge.skuId) &&
          !!edge.skuId &&
          (edge.targetSkuId === undefined || edge.targetSkuId === null || text(edge.targetSkuId)) &&
          nullableText(edge.targetSkuPartNumber) &&
          count(edge.count) &&
          Object.keys(edge).every(key => ['skuId', 'targetSkuId', 'targetSkuPartNumber', 'count'].includes(key))
      ))
  )
    return false;
  return rows(
    value.products,
    row =>
      isRecord(row) &&
      text(row.skuId) &&
      !!row.skuId &&
      text(row.skuPartNumber) &&
      text(row.productName) &&
      PRODUCT_FAMILIES.includes(row.family as Microsoft365LicenseProductFamily) &&
      ['paid', 'free', 'capacity', 'unpriced'].includes(String(row.category)) &&
      (row.priceConfidence === null || row.priceConfidence === 'verified' || row.priceConfidence === 'reference') &&
      (row.priceCheckedAt === undefined || row.priceCheckedAt === null || date(row.priceCheckedAt)) &&
      (row.priceSource === undefined || nullableText(row.priceSource)) &&
      optional(row.referenceUnitPriceMonthly, nullableMoney) &&
      optional(row.priceOverride, isMicrosoft365PricingOverride) &&
      (row.priceDerivation === undefined ||
        row.priceDerivation === null ||
        (typeof row.priceDerivation === 'string' &&
          ['usd_list', 'observed_local', 'market_factor', 'customer_override'].includes(row.priceDerivation))) &&
      PRODUCT_COUNTS.every(key => nullableCount(row[key])) &&
      nullableCount(row.disabledAccountUnits) &&
      nullableCount(row.inactiveAccountUnits) &&
      PRODUCT_MONEY.every(key => nullableMoney(row[key])) &&
      OPTIONAL_PRODUCT_COUNTS.every(key => optional(row[key], nullableCount)) &&
      OPTIONAL_PRODUCT_MONEY.every(key => optional(row[key], nullableMoney))
  );
}

/** Validates one person-level finding; collection limits belong to each envelope. */
export function isMicrosoft365LicenseInsight(row: unknown): row is Microsoft365LicenseInsight {
  return (
    isRecord(row) &&
    text(row.accountId) &&
    !!row.accountId &&
    text(row.skuId) &&
    !!row.skuId &&
    (row.kind === 'overlap' || row.kind === 'downgrade') &&
    text(row.ruleId) &&
    !!row.ruleId &&
    optional(row.coveredBySkuIds, ids => Array.isArray(ids) && ids.length <= 16 && ids.every(id => text(id) && !!id)) &&
    optional(row.targetSkuPartNumber, nullableText) &&
    optional(row.targetProductName, nullableText) &&
    optional(row.assignedByGroup, flag => typeof flag === 'boolean') &&
    optional(row.qualification, value => value === 'eligible' || value === 'conditional' || value === 'alternative') &&
    optional(
      row.evidence,
      evidence =>
        isRecord(evidence) &&
        ['windows', 'mac', 'web', 'mobile', 'mailboxHasArchive'].every(key => nullableBoolean(evidence[key])) &&
        nullableCount(evidence.mailboxUsedBytes) &&
        nullableCount(evidence.oneDriveUsedBytes) &&
        typeof evidence.storageChecked === 'boolean' &&
        optional(evidence.noOfficeDesktopApps, nullableBoolean) &&
        optional(evidence.premiumRequirementsVerified, flag => typeof flag === 'boolean')
    ) &&
    optional(
      row.blockedBy,
      reasons =>
        row.kind === 'downgrade' &&
        Array.isArray(reasons) &&
        reasons.length > 0 &&
        reasons.length <= 5 &&
        new Set(reasons).size === reasons.length &&
        reasons.every(reason =>
          [
            'mailbox_over_target_limit',
            'onedrive_over_target_limit',
            'storage_unknown',
            'archive_requires_review',
            'premium_requirements_unverified',
          ].includes(reason)
        )
    )
  );
}

/** Distinct known gaps, at least one, and only beside report_unavailable evidence. */
function isMicrosoft365DowngradeEvidenceGaps(value: unknown, evidence: unknown): boolean {
  return (
    evidence === 'report_unavailable' &&
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(gap => MICROSOFT365_DOWNGRADE_EVIDENCE_GAPS.includes(gap as Microsoft365DowngradeEvidenceGap)) &&
    new Set(value).size === value.length
  );
}

/** Validates bounded duplicate and downgrade findings. */
export function isMicrosoft365LicenseInsights(value: unknown): value is Microsoft365LicenseInsights {
  return (
    isRecord(value) &&
    text(value.rulesVersion) &&
    !!value.rulesVersion &&
    nullableCount(value.overlapAssignmentCount) &&
    nullableCount(value.overlapAccountCount) &&
    nullableCount(value.downgradeCandidateCount) &&
    optional(value.downgradeBlockedCount, nullableCount) &&
    ['available', 'report_unavailable', 'identities_concealed'].includes(String(value.downgradeEvidence)) &&
    optional(value.downgradeEvidenceGaps, gaps => isMicrosoft365DowngradeEvidenceGaps(gaps, value.downgradeEvidence)) &&
    rows(value.findings, isMicrosoft365LicenseInsight)
  );
}

/** Validates one licensed account; collection limits belong to each envelope. */
export function isMicrosoft365LicensedAccountRow(row: unknown): row is Microsoft365LicensedAccountRow {
  return (
    isRecord(row) &&
    optional(row.mainReviewReason, isMicrosoft365AccountReviewReason) &&
    text(row.id) &&
    !!row.id &&
    nullableText(row.displayName) &&
    nullableText(row.userPrincipalName) &&
    nullableBoolean(row.accountEnabled) &&
    (row.lastSuccessfulSignInAt === null || date(row.lastSuccessfulSignInAt)) &&
    nullableBoolean(row.signInOlderThan90Days) &&
    optional(row.capabilities, isMicrosoft365AccountCapabilities) &&
    optional(row.userType, type => type === null || type === 'Member' || type === 'Guest') &&
    optional(row.createdAt, created => created === null || date(created)) &&
    optional(
      row.signInStatus,
      status => typeof status === 'string' && ['recent', 'older_than_90_days', 'never_signed_in', 'new_account', 'unknown'].includes(status)
    ) &&
    optional(row.profile, isMicrosoft365AccountProfile) &&
    optional(row.usage, isMicrosoft365AccountUsage) &&
    (row.skuIds === null || (Array.isArray(row.skuIds) && row.skuIds.length <= 128 && row.skuIds.every(text)))
  );
}

/** Validates the bounded engine projection at API/storage boundaries. */
export function isMicrosoft365LicenseView(value: unknown): value is Microsoft365LicenseView {
  if (
    isRecord(value) &&
    (!optional(value.pricingFacts, isMicrosoft365PricingFacts) || !optional(value.pricingRevision, isMicrosoft365PricingRevision))
  )
    return false;
  if (
    !isRecord(value) ||
    value.schemaVersion !== 'microsoft-365-license-view/v1' ||
    !text(value.tenantId) ||
    !value.tenantId ||
    !date(value.generatedAt) ||
    (value.tenantSyncRunId !== undefined && !text(value.tenantSyncRunId)) ||
    !optional(value.marketCurrency, currency => typeof currency === 'string' && /^[A-Z]{3}$/.test(currency))
  )
    return false;
  if (
    !isRecord(value.reportIdentity) ||
    !['concealed', 'identifiable', 'unknown'].includes(String(value.reportIdentity.concealment)) ||
    typeof value.reportIdentity.correlation !== 'string' ||
    !['not_performed', 'performed', 'identities_concealed'].includes(value.reportIdentity.correlation)
  )
    return false;
  if (
    !isRecord(value.coverage) ||
    !MICROSOFT_365_LICENSE_SOURCES.every(name => {
      const source = (value.coverage as Record<string, unknown>)[name];
      if (source === undefined && (MICROSOFT_365_LATER_LICENSE_SOURCES as readonly string[]).includes(name)) return true;
      return (
        isRecord(source) &&
        ['complete', 'partial', 'denied', 'unavailable', 'failed'].includes(String(source.state)) &&
        date(source.attemptedAt) &&
        (source.observedAt === null || date(source.observedAt)) &&
        Array.isArray(source.requiredPermissions) &&
        source.requiredPermissions.length <= 8 &&
        source.requiredPermissions.every(text) &&
        isRecord(source.recovery) &&
        ['none', 'review_access', 'retry_collection'].includes(String(source.recovery.action)) &&
        typeof source.recovery.optional === 'boolean' &&
        nullableCount(source.observedRowCount) &&
        count(source.omittedRowCount) &&
        (source.reason === undefined || text(source.reason)) &&
        (source.httpStatus === undefined ||
          (typeof source.httpStatus === 'number' && Number.isInteger(source.httpStatus) && source.httpStatus >= 100 && source.httpStatus <= 599)) &&
        (source.period === undefined || source.period === 'D30' || source.period === 'D28' || source.period === 'D180') &&
        optional(source.notes, notes => Array.isArray(notes) && notes.length <= 1 && notes.every(note => note === 'workload_dates_omitted_for_size'))
      );
    })
  )
    return false;
  if (
    !isRecord(value.summary) ||
    !['productCount', 'licensedAccountCount', 'disabledLicensedAccountCount', 'accountsWithUnknownAssignments'].every(key =>
      nullableCount((value.summary as Record<string, unknown>)[key])
    ) ||
    !optional(value.summary.observedLicensedAccountCount, count) ||
    !optional(value.summary.observedDisabledLicensedAccountCount, count)
  )
    return false;
  const summary = value.summary;
  for (const [exact, minimum] of [
    [summary.licensedAccountCount, summary.observedLicensedAccountCount],
    [summary.disabledLicensedAccountCount, summary.observedDisabledLicensedAccountCount],
  ]) {
    if (typeof exact === 'number' && typeof minimum === 'number' && minimum > exact) return false;
  }
  const licensed = summary.licensedAccountCount ?? summary.observedLicensedAccountCount;
  const disabled = summary.disabledLicensedAccountCount ?? summary.observedDisabledLicensedAccountCount;
  if (typeof licensed === 'number' && typeof disabled === 'number' && disabled > licensed) return false;
  if (
    !rows(
      value.licenses,
      row =>
        isRecord(row) &&
        text(row.skuId) &&
        !!row.skuId &&
        text(row.skuPartNumber) &&
        nullableText(row.appliesTo) &&
        optional(row.productName, text) &&
        optional(row.capabilities, isMicrosoft365ProductCapabilities) &&
        optional(row.usage, usage => usage === null || isMicrosoft365LicenseProductUsage(usage)) &&
        optional(row.commercialReview, review => isSeatCommercialReview(review) && allocationMatchesRow(review, row)) &&
        nullableText(row.capabilityStatus) &&
        ['enabledUnits', 'consumedUnits', 'unallocatedUnits', 'warningUnits', 'suspendedUnits'].every(key => nullableCount(row[key])) &&
        optional(
          row.omittedRenewalCount,
          value => count(value) && (value === 0 || (Array.isArray(row.renewals) && row.renewals.length === MICROSOFT365_LICENSE_RENEWAL_ROW_LIMIT))
        ) &&
        optional(
          row.renewals,
          renewals =>
            Array.isArray(renewals) &&
            renewals.length <= MICROSOFT365_LICENSE_RENEWAL_ROW_LIMIT &&
            renewals.every(
              renewal =>
                isRecord(renewal) &&
                nullableText(renewal.status) &&
                nullableBoolean(renewal.isTrial) &&
                nullableCount(renewal.totalLicenses) &&
                optional(renewal.sourceSubscriptionId, nullableText) &&
                optional(renewal.createdDateTime, value => value === null || date(value)) &&
                optional(renewal.observedAt, value => value === null || date(value)) &&
                (renewal.nextLifecycleDateTime === null || date(renewal.nextLifecycleDateTime)) &&
                isRenewalLifecycle(renewal)
            )
        )
    )
  )
    return false;
  if (!rows(value.accounts, isMicrosoft365LicensedAccountRow)) return false;
  if (
    !isRecord(value.reports) ||
    !['officeActiveUsers', 'officeAppUsage', 'copilotUsage'].every(name =>
      rows(
        (value.reports as Record<string, unknown>)[name],
        row =>
          isRecord(row) &&
          text(row.key) &&
          nullableText(row.userPrincipalName) &&
          nullableText(row.displayName) &&
          nullableText(row.reportRefreshDate) &&
          nullableText(row.lastActivityDate) &&
          isRecord(row.fields) &&
          Object.keys(row.fields).length <= 100 &&
          Object.entries(row.fields).every(([key, field]) => text(key) && text(field))
      )
    )
  )
    return false;
  if (value.pricing !== undefined && !isMicrosoft365LicensePricing(value.pricing)) return false;
  if (value.insights !== undefined && !isMicrosoft365LicenseInsights(value.insights)) return false;
  if (value.usage !== undefined && !isMicrosoft365UsageSummary(value.usage)) return false;
  if (value.capabilities !== undefined) {
    if (!isMicrosoft365CapabilityProjection(value.capabilities)) return false;
    const definitions = new Set(value.capabilities.definitions.map(definition => definition.id));
    const licenses = value.licenses as Microsoft365LicenseRow[];
    const accounts = value.accounts as Microsoft365LicensedAccountRow[];
    const skuIds = new Set(licenses.map(row => row.skuId));
    const accountIds = new Set(accounts.map(row => row.id));
    if (
      !licenses.every(
        row =>
          (row.capabilities?.plans ?? []).every(plan => plan.capabilityId === null || definitions.has(plan.capabilityId)) &&
          (!row.capabilities?.comparison ||
            [...row.capabilities.comparison.addedCapabilityIds, ...row.capabilities.comparison.lostCapabilityIds].every(id => definitions.has(id)))
      ) ||
      !accounts.every(
        row =>
          !row.capabilities ||
          [
            row.capabilities.enabledIds,
            row.capabilities.disabledIds,
            row.capabilities.unknownIds,
            row.capabilities.errorIds,
            row.capabilities.unavailableIds,
          ]
            .flat()
            .every(id => definitions.has(id))
      ) ||
      !value.capabilities.notices.every(
        notice =>
          skuIds.has(notice.skuId) &&
          (notice.accountId === undefined || accountIds.has(notice.accountId)) &&
          (notice.coveredBySkuIds ?? []).every(id => skuIds.has(id))
      ) ||
      !value.capabilities.summary.every(row => (row.includedSkuIds ?? []).every(id => skuIds.has(id)))
    )
      return false;
  }
  if (
    value.organization !== undefined &&
    (!isRecord(value.organization) || !nullableText(value.organization.displayName) || !nullableText(value.organization.defaultDomain))
  )
    return false;
  if (value.pricingByCurrency !== undefined) {
    if (!isRecord(value.pricingByCurrency)) return false;
    const estimates = Object.entries(value.pricingByCurrency);
    if (estimates.length > 16 || !estimates.every(([currency, estimate]) => isMicrosoft365LicensePricing(estimate) && estimate.currency === currency))
      return false;
  }
  return true;
}

/**
 * Adds the per-account list-price fields to one estimate, from the listed accounts and that estimate's product
 * prices. An account's cost is the sum of its priced paid products; any product without a known price (or an
 * unknown assignment list) makes its value partial. Paid account ids need complete inventory evidence.
 */
/** @deprecated Compatibility for older consumers; current valuation lives in @spottoai/platform/calc/licensing. */
export function withMicrosoft365AccountPricing(
  pricing: Microsoft365LicensePricing,
  view: Pick<Microsoft365LicenseView, 'accounts' | 'coverage'> & Partial<Pick<Microsoft365LicenseView, 'licenses'>>
): Microsoft365LicensePricing {
  const products = new Map(pricing.products.map(product => [product.skuId, product]));
  // Graph supplies aggregate trial stock, but does not identify which accounts consume paid seats.
  // licenses is additive for older callers; a withheld assigned quantity also prevents false attribution.
  const ambiguousSkuIds = new Set(
    view.licenses
      ?.filter(license =>
        license.renewals?.some(
          renewal =>
            renewal.isTrial === true &&
            ['Enabled', 'Warning'].includes(renewal.status ?? '') &&
            (renewal.totalLicenses === null || renewal.totalLicenses > 0)
        )
      )
      .map(license => license.skuId) ?? []
  );
  const inventoryKnown = view.coverage.subscribedSkus.state === 'complete' && view.coverage.subscribedSkus.omittedRowCount === 0;
  const accountMonthlyCosts: Record<string, number> = {};
  const paidAccountIds: string[] = [];
  let paidMembershipKnown = true;
  const partialAccountPriceIds: string[] = [];
  for (const account of view.accounts) {
    let cost = 0;
    let paid = false;
    let hasKnownPrice = false;
    let partial = account.skuIds === null;
    for (const skuId of account.skuIds ?? []) {
      const product = products.get(skuId);
      if (!product || product.category === 'unpriced') partial = true;
      if (product?.category !== 'paid') continue;
      if (ambiguousSkuIds.has(skuId) || product.assignedUnits === null) {
        partial = true;
        paidMembershipKnown = false;
        continue;
      }
      paid = true;
      if (product.unitPriceMonthly === null) partial = true;
      else {
        cost += product.unitPriceMonthly;
        hasKnownPrice = true;
      }
    }
    if (hasKnownPrice) accountMonthlyCosts[account.id] = Math.round(cost * 100) / 100;
    if (paid) paidAccountIds.push(account.id);
    if (partial) partialAccountPriceIds.push(account.id);
  }
  return {
    ...pricing,
    accountMonthlyCosts,
    paidAccountIds: inventoryKnown && paidMembershipKnown ? paidAccountIds : undefined,
    partialAccountPriceIds,
  };
}
