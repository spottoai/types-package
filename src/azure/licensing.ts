import type { SubscriptionSummaryLite } from './subscriptions';
import type { SavingsPotential } from './views';
import type { UtilizationProfile } from '../common/utilizationStories';

export type LicensingPlanningVersion = '1.0';

export type LicensingProductFamily = 'windows-server' | 'sql-server' | 'unknown';

export type LicensingServiceModel =
  | 'virtual-machine'
  | 'virtual-machine-scale-set'
  | 'sql-virtual-machine'
  | 'sql-database'
  | 'sql-elastic-pool'
  | 'sql-managed-instance'
  | 'unknown';

export type LicensingConfigurationStatus = 'enabled' | 'disabled' | 'not-applicable' | 'unknown';

export type LicensingTechnicalEligibilityStatus = 'eligible' | 'conditionally-eligible' | 'ineligible' | 'unknown';

export type LicensingCoverageStatus = 'covered' | 'partially-covered' | 'uncovered' | 'unknown';

export type LicensingEntitlementStatus = 'customer-confirmed' | 'unknown';

export type LicensingEvidenceBasis = 'observed-billing' | 'azure-retail' | 'public-guide' | 'unavailable';

export type LicensingConfidence = 'high' | 'medium' | 'low' | 'unknown';

export type LicensingEstimateOutcome = 'indicative-saving' | 'payg-may-be-cheaper' | 'unavailable';

export type LicensingSubscriptionPricingClassification = 'standard' | 'dev-test' | 'unknown';

export type LicensingRetailPriceType = 'consumption' | 'devtestconsumption' | 'unknown';

export type LicensingTargetStateAvailability = 'available' | 'review-required';

export type LicensingTargetStateDependencyCode = 'resize' | 'scheduled-runtime';

export type LicensingTargetRuntimeSource = 'company-business-hours' | 'fallback-business-hours-only' | 'recommendation-schedule';

export type LicensingFreshnessStatus = 'current' | 'stale' | 'partial' | 'unavailable';

export type LicensingDecisionStatus =
  | 'strong-candidate'
  | 'worth-getting-quote'
  | 'marginal-review-runtime'
  | 'payg-likely-preferable'
  | 'existing-rights-may-be-available'
  | 'eligibility-or-pricing-unresolved'
  | 'not-currently-eligible'
  | 'modernization-required-first'
  | 'benefit-already-enabled';

export type LicensingOfferQualifyingRightsStatus = 'approved' | 'unverified' | 'not-qualifying';

export type LicensingAcquisitionModel = 'annual-subscription';

export type LicensingBillingCadence = 'upfront' | 'monthly' | 'annual' | 'unknown';

export type LicensingCancellationTerms = 'non-cancellable' | 'cancellable' | 'unknown';

export type LicensingPriceUnit = 'core-pack-term';

export type LicensingScenarioType = 'advertised-public-price';

export type LicensingRequirementBasis = 'per-resource-minimum' | 'per-instance-minimum' | 'normalized-core-ratio';

export type LicensingHistoricalMonthStatus = 'observed' | 'partial' | 'zero' | 'unavailable' | 'conflicting';

export type LicensingPersistenceStatus = 'new' | 'intermittent' | 'persistent' | 'declining' | 'unknown';

export type LicensingImplementationEffort = 'low' | 'medium' | 'high' | 'unknown';

export type LicensingBooleanOrUnknown = boolean | 'unknown';

/**
 * Engine-assigned assessment from the feature's ordered table; every resource item has exactly one.
 * Summary Applied/Opportunity/Review/Ineligible counts follow it. A financial projection that changes
 * charge availability, positivity or outcome reassigns it. Readers apply the table only to legacy items without it.
 */
export type LicensingResourceAssessment = 'applied' | 'opportunity' | 'review' | 'ineligible';

export type LicensingActionRole =
  | 'procurement'
  | 'licensing-administrator'
  | 'software-asset-manager'
  | 'billing-administrator'
  | 'azure-resource-owner'
  | 'database-owner'
  | 'finops-owner';

export type LicensingReasonCode =
  | 'hybrid-benefit-enabled'
  | 'hybrid-benefit-disabled'
  | 'eligible-opportunity'
  | 'centrally-managed-coverage'
  | 'partial-billing-coverage'
  | 'insufficient-billing-evidence'
  | 'unsupported-service-model'
  | 'unsupported-purchasing-model'
  | 'unsupported-edition'
  | 'missing-resource-shape'
  | 'missing-retail-price'
  | 'ambiguous-retail-price'
  | 'missing-public-price'
  | 'unverified-qualifying-rights'
  | 'not-qualifying-offer'
  | 'stale-public-price'
  | 'missing-fx-rate'
  | 'stale-fx-rate'
  | 'dev-test-standard-retail-excluded'
  | 'target-shape-incomplete'
  | 'target-retail-price-missing'
  | 'target-runtime-invalid'
  | 'entitlement-not-confirmed'
  | 'insufficient-history'
  | 'partial-historical-coverage'
  | 'conflicting-historical-evidence'
  | 'migration-required'
  | 'system-database'
  /** A shape change left fewer than seven stable days, or no usable licence evidence, at the current shape. */
  | 'recent-shape-change'
  | 'unknown';

export interface LicensingMoneyAmount {
  amount: number;
  currency: string;
}

export type LicensingSubscriptionPricingContext =
  | {
      classification: 'standard';
      retailPriceType: 'consumption';
      displayName: 'Standard';
      source: 'subscription-quota';
    }
  | {
      classification: 'dev-test';
      retailPriceType: 'devtestconsumption';
      displayName: 'Dev/Test';
      source: 'subscription-quota';
    }
  | {
      classification: 'unknown';
      retailPriceType: 'unknown';
      displayName: 'Unknown';
      source: 'unknown';
    };

export interface LicensingObservationWindow {
  start: string;
  end: string;
  stableDays?: number;
}

export interface LicensingEstimateSource {
  id: string;
  type: 'billing' | 'azure-retail' | 'public-guide' | 'fx' | 'rule' | 'unknown';
  name?: string;
  url?: string;
  asOf?: string;
  snapshotId?: string;
}

export interface LicensingAssumption {
  code: string;
  label: string;
  value?: string;
  explanation: string;
}

export interface LicensingDecision {
  status: LicensingDecisionStatus;
  headline: string;
  explanation: string;
  confidence: LicensingConfidence;
  attentionReasons: string[];
}

export interface LicensingResourceEvidence {
  basis: LicensingEvidenceBasis;
  confidence: LicensingConfidence;
  observationWindow?: LicensingObservationWindow;
  matchedMeterIds?: string[];
  sourceIds?: string[];
  notes?: string[];
}

/** Charge-bearing usage in VM-hours, not a wall-clock uptime measurement or an inferred power schedule. */
export type LicensingBilledVmHours =
  | { availability: 'available'; hours: number }
  | {
      availability: 'unavailable';
      reason: 'missing-usage-units' | 'unusable-usage-quantities' | 'incomplete-hour-evidence';
      hours?: never;
    };

interface LicensingWindowsLicenseChargeComponentEvidence {
  /** Billing, retail and any FX evidence used for this component, referencing the pricing context's sources. */
  sourceIds: [string, ...string[]];
  /** Matched billing meter identities when present; meter names alone need not provide an ID. */
  meterIds?: string[];
}

/**
 * Components share the enclosing observation window and the parent charge's display currency.
 * Direct charges use billed (not amortized) money. Retail components estimate a licence portion;
 * they do not establish what Azure billed for that portion. Different rates require distinct components.
 */
export type LicensingWindowsLicenseChargeComponent = LicensingWindowsLicenseChargeComponentEvidence &
  (
    | {
        kind: 'separate-license-charges';
        billedVmHours: LicensingBilledVmHours;
        billedCharge: LicensingMoneyAmount;
        hourlyLicenseRate?: never;
        estimatedCharge?: never;
      }
    | {
        /** Combined compute uses Windows-minus-base retail; fallback uses an exactly qualified licence-meter rate. */
        kind: 'license-included-compute' | 'compute-hours-retail-fallback';
        billedVmHours: Extract<LicensingBilledVmHours, { availability: 'available' }>;
        /** Money per VM-hour in the parent charge's currency, after any evidenced FX conversion. */
        hourlyLicenseRate: LicensingMoneyAmount;
        /** Window estimate: measured VM-hours multiplied by the hourly licence rate. */
        estimatedCharge: LicensingMoneyAmount;
        billedCharge?: never;
      }
  );

/**
 * Engine-produced explanation of a current Windows licence charge, not acquisition cost or portfolio savings.
 * Optional on the parent for backwards compatibility; omission supplies no hours or calculation evidence.
 * Consumers display these results instead of reconstructing amounts from rounded monthly money or prose.
 *
 * Producers validate finite nonnegative hours/rates, real inclusive UTC dates and positive calendar days.
 * All money uses the parent charge's currency with source/FX evidence; no currency default or basis substitution.
 * Retain rate, component and window calculation precision; round the parent monthly amount after normalization.
 * Formatting can round for display but must not replace this evidence. Omit the calculation if any contributing
 * licence exposure cannot be priced; it must fully explain the parent charge. This declaration does not validate wire arithmetic.
 */
export interface LicensingWindowsLicenseChargeCalculation {
  version: '1.0';
  /** Explanatory amounts overlap the parent charge and must not be added to savings totals. */
  nonAdditive: true;
  /**
   * Inclusive UTC calendar-day labels, not an elapsed timestamp interval: start/end may use YYYY-MM-DD or
   * ISO UTC midnight. stableDays = UTC calendar date(end) - UTC calendar date(start) + 1, including off-days.
   * This window is authoritative for the explanation; any parent window must agree on dates and declared days.
   * It is not necessarily the latest 30 days.
   */
  observationWindow: LicensingObservationWindow & { stableDays: number };
  /**
   * Distinct licence-bearing VM-hours across components; no overlap or fabricated 730-hour fallback.
   * Unavailable if any contributing component's hours are unknown, even when its billed charge is known.
   * VM scale sets report aggregate instance-hours, not per-instance uptime.
   */
  billedVmHours: LicensingBilledVmHours;
  /**
   * Provenance of the complete window total. 'billed' requires only separate billed components and parent
   * basis 'observed-billing'; 'retail-estimate' and 'mixed' require parent basis 'azure-retail', indicative true.
   * Readers label mixed components separately instead of presenting the entire amount as directly billed.
   */
  provenance: 'billed' | 'retail-estimate' | 'mixed';
  components: [LicensingWindowsLicenseChargeComponent, ...LicensingWindowsLicenseChargeComponent[]];
  /** Complete window sum at calculation precision, before monthly normalization or display rounding. */
  windowLicenseCharge: LicensingMoneyAmount;
  /** Parent monthly amount = windowLicenseCharge / stableDays * 30, rounded once; annualized remains monthly * 12. */
  normalizationDays: 30;
  /** Future usage is assumed to repeat this window, including off-days; committed purchase cost stays fixed. */
  projectionAssumption: 'observed-usage-repeats';
}

export interface LicensingAzureLicenseCharge {
  monthly: LicensingMoneyAmount;
  annualized: LicensingMoneyAmount;
  basis: Exclude<LicensingEvidenceBasis, 'public-guide' | 'unavailable'>;
  confidence: LicensingConfidence;
  indicative: boolean;
  observationWindow?: LicensingObservationWindow;
  sourceIds: string[];
  assumptionCodes?: string[];
  /** Optional Windows usage/cost explanation; SQL and older artifacts may omit it. */
  calculation?: LicensingWindowsLicenseChargeCalculation;
}

/** Licensable shape stated by a billing row: an exact count, a meter range such as 1-4 vCPU, or ARM size names. */
export interface LicensingBilledShape {
  vCpuCount?: number;
  vCpuRange?: { min: number; max: number };
  /** Normalized ARM size names, including each name in a combined meter such as D4a v4/D4as v4. */
  sizeNames?: string[];
}

/** Current shape that billing rows were compared with, under the product family's core-requirement rules. */
export interface LicensingComparedShape {
  vCpuCount: number;
  sizeName?: string;
  /** Windows Server keeps the parent size's vCPUs; SQL Server uses the linked VM's active vCPUs. */
  basis: 'parent-vm-vcpus' | 'active-vcpus';
}

/**
 * prior-shape: usage billed at a shape other than the current one.
 * earlier-matching-shape: current-shape usage before a later prior-shape day (an A, B, A sequence).
 * transition-day: the last day with prior-shape usage, including its current-shape hours.
 */
export type LicensingShapeExclusionCategory = 'prior-shape' | 'earlier-matching-shape' | 'transition-day';

export type LicensingExcludedLicenseCharge =
  | { availability: 'available'; amount: LicensingMoneyAmount }
  | {
      availability: 'unavailable';
      reason: 'missing-billed-amount' | 'missing-fx-rate' | 'unpriceable-license-component';
      amount?: never;
    };

/**
 * One category of usage removed from the current-state projection. Licence money only: whole
 * licence-included compute spend is never reported as a licence amount. Omit empty categories.
 */
export interface LicensingShapeExclusion {
  category: LicensingShapeExclusionCategory;
  /** Inclusive UTC calendar-day labels covered by this category. */
  window: LicensingObservationWindow & { stableDays: number };
  /** Shapes stated by the excluded billing rows; empty when a row states none. */
  billedShapes: LicensingBilledShape[];
  /** In the resource's billing currency after the same FX evidence as the charge, or unavailable with a reason. */
  licenseCharge: LicensingExcludedLicenseCharge;
  provenance: 'billed' | 'retail-estimate' | 'mixed';
  billedVmHours: LicensingBilledVmHours;
  sourceIds: [string, ...string[]];
  /** Bounded matched meter identities when present. */
  meterIds?: string[];
}

/**
 * Evidence of a shape change inside the observation window, on resource economics rather than the charge
 * so it survives when no current charge can be calculated. Never additional savings, and never part of the
 * charge calculation, which explains only its parent charge over the effective window.
 */
export interface LicensingShapeChangeEvidence {
  nonAdditive: true;
  /** The stable window before exclusion. */
  originalWindow: LicensingObservationWindow & { stableDays: number };
  /** Window after the last prior-shape day; absent when that day is the last stable day. */
  effectiveWindow?: LicensingObservationWindow & { stableDays: number };
  currentShape: LicensingComparedShape;
  /** Seven stable days at the current shape are required; fewer gives reason 'recent-shape-change'. */
  minimumStableDays: 7;
  /** Earliest UTC date the estimate can be repeated: last prior-shape date plus seven days. */
  reassessAfter: string;
  exclusions: [LicensingShapeExclusion, ...LicensingShapeExclusion[]];
}

interface LicensingTargetAzureLicenseChargeBase {
  monthly: LicensingMoneyAmount;
  annualized: LicensingMoneyAmount;
  basis: 'modelled-target';
  confidence: LicensingConfidence;
  indicative: true;
  sourceIds: [string, ...string[]];
  sourceRecommendationIds: [string, ...string[]];
  assumptionCodes?: string[];
}

export type LicensingTargetAzureLicenseCharge = LicensingTargetAzureLicenseChargeBase &
  (
    | {
        sourceBasis: 'observed-billing';
        sourceObservationWindow: LicensingObservationWindow;
        sourceAsOf?: never;
      }
    | {
        sourceBasis: 'azure-retail';
        sourceObservationWindow?: never;
        sourceAsOf: string;
      }
  );

export interface LicensingLicenseRequirement {
  basis: LicensingRequirementBasis;
  resourceCoreCount?: number;
  instanceCount?: number;
  minimumLicensableCores: number;
  requiredLicenseCores: number;
  normalizedCoreCount?: number;
  normalizedCoreRatio?: number;
  packSizeCores: number;
  requiredPackCount: number;
}

export interface LicensingAdvertisedOffer {
  productKey: string;
  productName: string;
  offerId?: string;
  productFamily: Exclude<LicensingProductFamily, 'unknown'>;
  productVersion?: string;
  edition: string;
  acquisitionModel: LicensingAcquisitionModel;
  qualifyingRightsStatus: LicensingOfferQualifyingRightsStatus;
  advertisedUnitPrice: LicensingMoneyAmount;
  priceUnit: LicensingPriceUnit;
  packSizeCores: number;
  commitmentTermMonths: number;
  billingCadence: LicensingBillingCadence;
  cancellationTerms: LicensingCancellationTerms;
  taxTreatment: string;
  sourceId: string;
  asOf: string;
  reviewAfter?: string;
  expiresAt?: string;
}

export interface LicensingCurrencyConversion {
  sourceCurrency: string;
  displayCurrency: string;
  rate: string;
  asOf: string;
  sourceId: string;
  sourceUnitPrice: LicensingMoneyAmount;
  convertedUnitPrice: LicensingMoneyAmount;
}

export interface LicensingRuntimeScenario {
  expectedRuntimeMonths: number;
  licenseTermsRequired: number;
  committedLicenseCost: LicensingMoneyAmount;
  azureLicenseChargeAvoided: LicensingMoneyAmount;
  netBenefit: LicensingMoneyAmount;
  roiPercent?: number;
}

export interface LicensingPurchaseScenarioEconomics {
  fullTermInvestment: LicensingMoneyAmount;
  monthlyEquivalent: LicensingMoneyAmount;
  grossAvoidedOverTerm: LicensingMoneyAmount;
  netBenefitOverTerm: LicensingMoneyAmount;
  netBenefitMonthlyEquivalent: LicensingMoneyAmount;
  paybackMonths: number;
  roiOverTermPercent: number;
  breakEvenUtilizationPercent: number;
  maximumUsageReductionBeforeLossPercent: number;
  runtimeScenarios: LicensingRuntimeScenario[];
}

export interface LicensingPurchaseScenarioCalculation {
  version: '1.0';
  fullTermInvestmentBasis: 'converted-unit-price-times-required-packs';
  runtimeLicenseCostBasis: 'whole-committed-terms-required';
  paybackBasis: 'full-term-investment-divided-by-monthly-avoidable-charge';
  moneyDecimalPlaces: number;
  ratioDecimalPlaces: number;
}

export interface LicensingPurchaseScenario {
  scenarioType: LicensingScenarioType;
  offer: LicensingAdvertisedOffer;
  conversion?: LicensingCurrencyConversion;
  /** Optional read-time display price. The original offer conversion remains immutable source evidence. */
  displayUnitPrice?: LicensingMoneyAmount;
  calculation: LicensingPurchaseScenarioCalculation;
  economics: LicensingPurchaseScenarioEconomics;
  confidence: LicensingConfidence;
  sourceIds: string[];
  assumptionCodes: string[];
}

export interface LicensingTargetPurchaseScenarioEconomics
  extends Omit<LicensingPurchaseScenarioEconomics, 'paybackMonths' | 'breakEvenUtilizationPercent'> {
  /** Unavailable when the modelled target has no avoidable Azure charge. */
  paybackMonths?: number;
  /** Unavailable when the modelled target has no avoidable Azure charge. */
  breakEvenUtilizationPercent?: number;
}

export interface LicensingTargetPurchaseScenario extends Omit<LicensingPurchaseScenario, 'economics'> {
  economics: LicensingTargetPurchaseScenarioEconomics;
}

export interface LicensingTargetShape {
  sourceRecommendationId: string;
  skuName: string;
  vCpuCount?: number;
  vCoreCount?: number;
  instanceCount?: number;
}

export interface LicensingTargetRuntime {
  sourceRecommendationId: string;
  source: LicensingTargetRuntimeSource;
  baselineHoursPerMonth: number;
  projectedHoursPerMonth: number;
  usageRatio: number;
  windowSummary?: string;
}

interface LicensingTargetStateScenarioBase {
  kind: 'target-state';
  /** Current and target state are alternatives; this scenario is never portfolio-additive. */
  nonAdditive: true;
}

export type LicensingTargetStateDependencyCodes = ['resize'] | ['scheduled-runtime'] | ['resize', 'scheduled-runtime'];

type LicensingAvailableTargetStateEvidence =
  | {
      dependencyCodes: ['resize'];
      targetShape: LicensingTargetShape;
      runtime?: never;
    }
  | {
      dependencyCodes: ['scheduled-runtime'];
      targetShape?: never;
      runtime: LicensingTargetRuntime;
    }
  | {
      dependencyCodes: ['resize', 'scheduled-runtime'];
      targetShape: LicensingTargetShape;
      runtime: LicensingTargetRuntime;
    };

export type LicensingAvailableTargetStateScenario = LicensingTargetStateScenarioBase &
  LicensingAvailableTargetStateEvidence & {
    availability: 'available';
    reasonCodes?: never;
    licenseRequirement: LicensingLicenseRequirement;
    azureLicenseCharge: LicensingTargetAzureLicenseCharge;
    purchaseScenario: LicensingTargetPurchaseScenario;
    outcome: Exclude<LicensingEstimateOutcome, 'unavailable'>;
    unavailableReason?: never;
  };

export interface LicensingReviewRequiredTargetStateScenario extends LicensingTargetStateScenarioBase {
  availability: 'review-required';
  dependencyCodes: LicensingTargetStateDependencyCodes;
  targetShape?: LicensingTargetShape;
  runtime?: LicensingTargetRuntime;
  reasonCodes: LicensingReasonCode[];
  licenseRequirement?: never;
  azureLicenseCharge?: never;
  purchaseScenario?: never;
  outcome: 'unavailable';
  unavailableReason: LicensingReasonCode;
}

export type LicensingTargetStateScenario = LicensingAvailableTargetStateScenario | LicensingReviewRequiredTargetStateScenario;

export interface LicensingResourceEconomics {
  /** Marker for the backward-compatible top-level economics fields. */
  currentStateKind?: 'current-state';
  azureLicenseCharge?: LicensingAzureLicenseCharge;
  purchaseScenario?: LicensingPurchaseScenario;
  outcome: LicensingEstimateOutcome;
  recommendationSavings?: SavingsPotential;
  unavailableReason?: LicensingReasonCode;
  /** Optional evidence of a shape change in the observation window; present with or without a current charge. */
  shapeChange?: LicensingShapeChangeEvidence;
  /** Optional, source-backed scenario after ordered resize/runtime changes. */
  targetState?: LicensingTargetStateScenario;
}

export interface LicensingHistoricalWindow {
  startDate: string;
  endDate: string;
  stableCutoffDate: string;
  lookbackMonths: number;
  basis: 'stable-actual-billing';
}

export interface LicensingHistoricalMonth {
  month: string;
  status: LicensingHistoricalMonthStatus;
  includedCharge?: LicensingMoneyAmount;
  observedStartDate?: string;
  observedEndDate?: string;
  sourceIds: string[];
  reasonCodes: LicensingReasonCode[];
}

export interface LicensingHistoricalCoverage {
  observedMonths: number;
  partialMonths: number;
  zeroMonths: number;
  unavailableMonths: number;
  conflictingMonths: number;
}

export interface LicensingHistoricalEvidence {
  window: LicensingHistoricalWindow;
  grossPotential?: LicensingMoneyAmount;
  averageObservedMonthlyCharge?: LicensingMoneyAmount;
  minimumObservedMonthlyCharge?: LicensingMoneyAmount;
  maximumObservedMonthlyCharge?: LicensingMoneyAmount;
  consecutiveObservedMonths: number;
  firstObservedChargeDate?: string;
  lastObservedChargeDate?: string;
  persistence: LicensingPersistenceStatus;
  confidence: LicensingConfidence;
  coverage: LicensingHistoricalCoverage;
  months: LicensingHistoricalMonth[];
  sourceIds: string[];
  reasonCodes: LicensingReasonCode[];
}

export interface LicensingActionLink {
  label: string;
  url: string;
}

export interface LicensingActionStep {
  order: number;
  code: string;
  title: string;
  description: string;
  link?: LicensingActionLink;
}

export interface LicensingActionProfile {
  implementationEffort: LicensingImplementationEffort;
  serviceRestartRequired: LicensingBooleanOrUnknown;
  reversible: LicensingBooleanOrUnknown;
  procurementRequired: LicensingBooleanOrUnknown;
  licenseTrackingRequired: boolean;
  renewalRequired: LicensingBooleanOrUnknown;
  renewalIntervalMonths?: number;
  rolesRequired: LicensingActionRole[];
  steps: LicensingActionStep[];
}

export interface LicensingCommitmentContext {
  recommendationIds?: string[];
  commitmentIds?: string[];
  coveragePercent?: number;
  summary?: string;
}

export interface LicensingResourceItem {
  resourceId: string;
  resourceName: string;
  resourceType: string;
  subscriptionId: string;
  subscriptionName?: string;
  resourceGroup?: string;
  location?: string;
  serviceModel: LicensingServiceModel;
  productFamily: LicensingProductFamily;
  edition?: string;
  skuName?: string;
  pricingTier?: string;
  vCpuCount?: number;
  vCoreCount?: number;
  configurationStatus: LicensingConfigurationStatus;
  technicalEligibilityStatus: LicensingTechnicalEligibilityStatus;
  coverageStatus: LicensingCoverageStatus;
  entitlementStatus: LicensingEntitlementStatus;
  reasonCodes: LicensingReasonCode[];
  explanations?: string[];
  /** Engine-assigned assessment; restricted reads keep it after removing financial evidence. Legacy items omit it. */
  assessment?: LicensingResourceAssessment;
  decision: LicensingDecision;
  evidence: LicensingResourceEvidence;
  /** Existing resource/story profile; use its running evidence without CPU colouring or changing licence economics. */
  utilizationProfile?: UtilizationProfile;
  licenseRequirement?: LicensingLicenseRequirement;
  economics: LicensingResourceEconomics;
  historicalEvidence?: LicensingHistoricalEvidence;
  actionProfile: LicensingActionProfile;
  recommendationIds?: string[];
  commitmentContext?: LicensingCommitmentContext;
}

export interface LicensingStatusCount<TStatus extends string> {
  status: TStatus;
  count: number;
}

export interface LicensingCurrencySummary {
  currency: string;
  chargeEvidenceResourceCount: number;
  purchaseScenarioResourceCount: number;
  historicalEvidenceResourceCount: number;
  potentialAzureLicenseChargeAvoidedMonthly?: number;
  advertisedFullTermInvestment?: number;
  advertisedMonthlyEquivalent?: number;
  advertisedNetBenefitOverTerm?: number;
  advertisedNetBenefitMonthlyEquivalent?: number;
  advertisedPaybackMonths?: number;
  historicalGrossPotential?: number;
}

/** Licence quantity and term-bound money for opportunities sharing one pack size and commitment term. */
export interface LicensingFamilyPackTermTotal {
  packSizeCores: number;
  commitmentTermMonths: number;
  opportunityCount: number;
  requiredLicenseCores: number;
  requiredPackCount: number;
  advertisedFullTermInvestment: number;
  advertisedNetBenefitOverTerm: number;
}

/**
 * Opportunity totals for one product family in one currency. Only Opportunity resources are members.
 * A subtotal is complete when its coverage count equals opportunityCount; otherwise readers label it partial.
 * Monthly money sums the members that carry it. Cores, packs, full-term investment and net over term are
 * combined only when every member shares one pack size and term; otherwise they appear only per pack size
 * and term. Payback is present only for complete membership with one pack size and term, calculated as
 * summed full-term investment divided by summed monthly avoidable charge; never an average.
 * API financial projections rebuild these totals from projected resources or omit them.
 */
export interface LicensingFamilyOpportunityTotals {
  productFamily: Exclude<LicensingProductFamily, 'unknown'>;
  currency: string;
  opportunityCount: number;
  chargeEvidenceResourceCount: number;
  purchaseScenarioResourceCount: number;
  licenseRequirementResourceCount: number;
  potentialAzureLicenseChargeAvoidedMonthly?: number;
  advertisedMonthlyEquivalent?: number;
  advertisedNetBenefitMonthlyEquivalent?: number;
  advertisedFullTermInvestment?: number;
  advertisedNetBenefitOverTerm?: number;
  advertisedPaybackMonths?: number;
  requiredLicenseCores?: number;
  requiredPackCount?: number;
  packSizeCores?: number;
  commitmentTermMonths?: number;
  byPackSizeAndTerm?: LicensingFamilyPackTermTotal[];
}

export interface LicensingSummary {
  resourceCount: number;
  appliedCount: number;
  opportunityCount: number;
  needsReviewCount: number;
  ineligibleCount: number;
  configuration: Array<LicensingStatusCount<LicensingConfigurationStatus>>;
  technicalEligibility: Array<LicensingStatusCount<LicensingTechnicalEligibilityStatus>>;
  coverage: Array<LicensingStatusCount<LicensingCoverageStatus>>;
  entitlement: Array<LicensingStatusCount<LicensingEntitlementStatus>>;
  byProductFamily?: Array<{ productFamily: LicensingProductFamily; count: number }>;
  byServiceModel?: Array<{ serviceModel: LicensingServiceModel; count: number }>;
  /** Compatibility total over every purchase scenario across product families; not a saving headline. */
  currencies: LicensingCurrencySummary[];
  /** Opportunity-only totals per product family and currency; use these for headlines. Older artifacts omit them. */
  familyOpportunityTotals?: LicensingFamilyOpportunityTotals[];
}

export interface LicensingPricingSnapshot {
  id: string;
  sourceName: string;
  sourceUrl?: string;
  baseCurrency: string;
  asOf: string;
  retrievedAt?: string;
  reviewAfter?: string;
  indicative: boolean;
}

export interface LicensingPricingContext {
  displayCurrency?: string;
  publicPriceSnapshot?: LicensingPricingSnapshot;
  fxSnapshot?: LicensingPricingSnapshot;
  azureRetailAsOf?: string;
  sources: LicensingEstimateSource[];
  assumptions: LicensingAssumption[];
  disclaimer: string;
}

export interface LicensingFreshnessInput {
  status: LicensingFreshnessStatus;
  asOf?: string;
  ageDays?: number;
  warning?: string;
}

/**
 * Billing freshness with structured exclusions; asOf is the stable-through date. The warning sentence stays for
 * older readers. Upgraded readers group subscriptions by asOf and excludedDates and drop the matching sentence.
 */
export interface LicensingBillingFreshnessInput extends LicensingFreshnessInput {
  /** UTC dates excluded from the stable window, ascending. */
  excludedDates?: string[];
  /** Estimated billing rows excluded from the stable window. */
  excludedEstimatedRowCount?: number;
}

export interface LicensingFreshness {
  status: LicensingFreshnessStatus;
  resources: LicensingFreshnessInput;
  billing: LicensingBillingFreshnessInput;
  historicalBilling?: LicensingFreshnessInput;
  azureRetail: LicensingFreshnessInput;
  publicPricing: LicensingFreshnessInput;
  fx: LicensingFreshnessInput;
}

export interface LicensingDiagnostics {
  candidateCount?: number;
  analysedCount?: number;
  chargeEstimateCount?: number;
  purchaseScenarioCount?: number;
  unavailableChargeCount?: number;
  unavailablePurchaseScenarioCount?: number;
  historicalEvidenceCount?: number;
  reasonCounts?: Partial<Record<LicensingReasonCode, number>>;
  boundedSampleResourceIds?: string[];
  durationMs?: number;
}

export interface LicensingPlanningView {
  version: LicensingPlanningVersion;
  generatedAt: string;
  sourceRunId?: string;
  subscription?: SubscriptionSummaryLite;
  summary: LicensingSummary;
  resources: LicensingResourceItem[];
  subscriptionPricingContext?: LicensingSubscriptionPricingContext;
  pricingContext: LicensingPricingContext;
  freshness: LicensingFreshness;
  warnings?: string[];
  diagnostics?: LicensingDiagnostics;
}

export interface LicensingRecommendationResourceEstimate {
  resourceId: string;
  productFamily: LicensingProductFamily;
  serviceModel?: LicensingServiceModel;
  decision: LicensingDecision;
  licenseRequirement?: LicensingLicenseRequirement;
  azureLicenseCharge?: LicensingAzureLicenseCharge;
  purchaseScenario?: LicensingPurchaseScenario;
  targetState?: LicensingTargetStateScenario;
  historicalEvidence?: LicensingHistoricalEvidence;
  actionProfile?: LicensingActionProfile;
  outcome: LicensingEstimateOutcome;
  confidence: LicensingConfidence;
  reasonCodes: LicensingReasonCode[];
}

export interface LicensingRecommendationRenderData {
  kind: 'licensing-estimate';
  productFamily: LicensingProductFamily;
  serviceModel?: LicensingServiceModel;
  resourceIds: string[];
  licensingResourceIds?: string[];
  /** Exact estimates for resource-detail consumers. Aggregate fields above remain the grouped recommendation totals. */
  resourceEstimates?: LicensingRecommendationResourceEstimate[];
  decision: LicensingDecision;
  licenseRequirement?: LicensingLicenseRequirement;
  azureLicenseCharge?: LicensingAzureLicenseCharge;
  purchaseScenario?: LicensingPurchaseScenario;
  historicalEvidence?: LicensingHistoricalEvidence;
  actionProfile?: LicensingActionProfile;
  outcome: LicensingEstimateOutcome;
  confidence: LicensingConfidence;
  reasonCodes: LicensingReasonCode[];
}
