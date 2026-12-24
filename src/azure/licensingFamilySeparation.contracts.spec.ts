import type {
  LicensingBillingFreshnessInput,
  LicensingFamilyOpportunityTotals,
  LicensingFreshness,
  LicensingReasonCode,
  LicensingResourceAssessment,
  LicensingResourceEconomics,
  LicensingShapeChangeEvidence,
  LicensingShapeExclusion,
  LicensingSummary,
} from '../index';

const assessments: LicensingResourceAssessment[] = ['applied', 'opportunity', 'review', 'ineligible'];

// @ts-expect-error assessments are a closed set.
const invalidAssessment: LicensingResourceAssessment = 'needs-review';

const recentShapeChange: LicensingReasonCode = 'recent-shape-change';

const priorShape: LicensingShapeExclusion = {
  category: 'prior-shape',
  window: { start: '2026-11-24', end: '2026-12-11', stableDays: 18 },
  billedShapes: [{ vCpuCount: 32 }, { sizeNames: ['Standard_E32ds_v6'] }],
  licenseCharge: { availability: 'available', amount: { amount: 8463.82, currency: 'NZD' } },
  provenance: 'billed',
  billedVmHours: { availability: 'available', hours: 432 },
  sourceIds: ['billing-current'],
  meterIds: ['meter-sql-enterprise-32'],
};

const unpricedTransitionDay: LicensingShapeExclusion = {
  category: 'transition-day',
  window: { start: '2026-12-11', end: '2026-12-11', stableDays: 1 },
  billedShapes: [{ vCpuRange: { min: 1, max: 4 } }],
  licenseCharge: { availability: 'unavailable', reason: 'missing-billed-amount' },
  provenance: 'billed',
  billedVmHours: { availability: 'unavailable', reason: 'missing-usage-units' },
  sourceIds: ['billing-current'],
};

const invalidUnavailableExcludedMoney: LicensingShapeExclusion = {
  ...unpricedTransitionDay,
  // @ts-expect-error unavailable excluded money carries no amount.
  licenseCharge: { availability: 'unavailable', reason: 'missing-fx-rate', amount: { amount: 0, currency: 'NZD' } },
};

const invalidExclusionCategory: LicensingShapeExclusion = {
  ...priorShape,
  // @ts-expect-error categories are a closed set.
  category: 'resize',
};

const shapeChange: LicensingShapeChangeEvidence = {
  nonAdditive: true,
  originalWindow: { start: '2026-11-24', end: '2026-12-15', stableDays: 22 },
  effectiveWindow: { start: '2026-12-12', end: '2026-12-15', stableDays: 4 },
  currentShape: { vCpuCount: 16, sizeName: 'Standard_E16ds_v6', basis: 'active-vcpus' },
  minimumStableDays: 7,
  reassessAfter: '2026-12-18',
  exclusions: [priorShape, unpricedTransitionDay],
};

const emptyEffectiveWindow: LicensingShapeChangeEvidence = {
  ...shapeChange,
  effectiveWindow: undefined,
  exclusions: [priorShape],
};

const invalidEmptyExclusions: LicensingShapeChangeEvidence = {
  ...shapeChange,
  // @ts-expect-error shape-change evidence needs at least one exclusion.
  exclusions: [],
};

const invalidAdditiveShapeChange: LicensingShapeChangeEvidence = {
  ...shapeChange,
  // @ts-expect-error excluded usage is never additional savings.
  nonAdditive: false,
};

const unavailableAfterResize: LicensingResourceEconomics = {
  outcome: 'unavailable',
  unavailableReason: 'recent-shape-change',
  shapeChange,
};

const windowsTotals: LicensingFamilyOpportunityTotals = {
  productFamily: 'windows-server',
  currency: 'NZD',
  opportunityCount: 5,
  chargeEvidenceResourceCount: 5,
  purchaseScenarioResourceCount: 5,
  licenseRequirementResourceCount: 5,
  potentialAzureLicenseChargeAvoidedMonthly: 8625.77,
  advertisedMonthlyEquivalent: 809.67,
  advertisedNetBenefitMonthlyEquivalent: 7816.1,
  advertisedFullTermInvestment: 9716,
  advertisedNetBenefitOverTerm: 93793.24,
  advertisedPaybackMonths: 1.13,
  requiredLicenseCores: 160,
  requiredPackCount: 20,
  packSizeCores: 8,
  commitmentTermMonths: 12,
};

const sqlPartialMixedTerms: LicensingFamilyOpportunityTotals = {
  productFamily: 'sql-server',
  currency: 'NZD',
  opportunityCount: 3,
  chargeEvidenceResourceCount: 3,
  purchaseScenarioResourceCount: 2,
  licenseRequirementResourceCount: 2,
  potentialAzureLicenseChargeAvoidedMonthly: 11828.73,
  byPackSizeAndTerm: [
    {
      packSizeCores: 2,
      commitmentTermMonths: 12,
      opportunityCount: 1,
      requiredLicenseCores: 8,
      requiredPackCount: 4,
      advertisedFullTermInvestment: 50467,
      advertisedNetBenefitOverTerm: 12000,
    },
    {
      packSizeCores: 2,
      commitmentTermMonths: 36,
      opportunityCount: 1,
      requiredLicenseCores: 8,
      requiredPackCount: 4,
      advertisedFullTermInvestment: 151401,
      advertisedNetBenefitOverTerm: 30000,
    },
  ],
};

const invalidUnknownFamilyTotals: LicensingFamilyOpportunityTotals = {
  ...windowsTotals,
  // @ts-expect-error family totals exist only for a known product family.
  productFamily: 'unknown',
};

const summaryWithFamilyTotals: Pick<LicensingSummary, 'currencies' | 'familyOpportunityTotals'> = {
  currencies: [],
  familyOpportunityTotals: [windowsTotals, sqlPartialMixedTerms],
};

const legacySummary: Pick<LicensingSummary, 'currencies' | 'familyOpportunityTotals'> = { currencies: [] };

const billingFreshness: LicensingBillingFreshnessInput = {
  status: 'current',
  asOf: '2026-12-21',
  warning: 'Billing is stable through 2026-12-21.',
  excludedDates: ['2026-12-22', '2026-12-23'],
  excludedEstimatedRowCount: 42,
};

const legacyBillingFreshness: LicensingFreshness['billing'] = { status: 'unavailable', warning: 'Billing unavailable.' };

const freshnessBilling: LicensingFreshness['billing'] = billingFreshness;

void assessments;
void invalidAssessment;
void recentShapeChange;
void invalidUnavailableExcludedMoney;
void invalidExclusionCategory;
void emptyEffectiveWindow;
void invalidEmptyExclusions;
void invalidAdditiveShapeChange;
void unavailableAfterResize;
void invalidUnknownFamilyTotals;
void summaryWithFamilyTotals;
void legacySummary;
void legacyBillingFreshness;
void freshnessBilling;
