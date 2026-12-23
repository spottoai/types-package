import { isEnvironmentSourceBindingV1 } from '../environment/validation';
import {
  hasExactKeys,
  hasSafeContainerShape,
  isBoundedString,
  isCanonicalUtcTimestamp,
  isNonNegativeInteger,
  isRecord,
  isSafeLabel,
  isScopeIdentifier,
  isSourceIdentity,
} from '../environment/internal';
import {
  FEATURE_RATING_ACCESS_SOURCES,
  FEATURE_RATING_ADJUSTMENTS,
  FEATURE_RATING_AREA_IDS,
  FEATURE_RATING_BAND_RANGES,
  FEATURE_RATING_BANDS,
  FEATURE_RATING_CATEGORIZED_RULE_IDS,
  FEATURE_RATING_COVERAGE_STATES,
  FEATURE_RATING_EVIDENCE_BINDINGS,
  FEATURE_RATING_LIMITS,
  FEATURE_RATING_NOT_RATED_REASONS,
  FEATURE_RATING_PROVEN_PROBLEM_SCORE,
  FEATURE_RATING_PROVENANCE_RULE_IDS,
  FEATURE_RATING_RULE_BINDINGS,
  FEATURE_RATING_RULE_IDS,
  FEATURE_RATING_SCHEMA_VERSION,
  FEATURE_RATING_SECTIONS,
  FEATURE_RATING_TARGET_PAGES,
  type FeatureRatingAuthorityOrder,
  type FeatureRatingBand,
  type FeatureRatingCategoryCounts,
  type FeatureRatingCategoryCountSet,
  type FeatureRatingDependencyScopes,
  type FeatureRatingDocument,
  type FeatureRatingEvidenceReceipt,
  type FeatureRatingHistoryEntry,
  type FeatureRatingHistoryMonth,
  type FeatureRatingMetricFacts,
  type FeatureRatingRuleId,
  type FeatureRatingRuleInput,
  type FeatureRatingRuleResult,
  type FeatureRatingScope,
  type FeatureRatingsCompanyGridResponse,
} from './contracts';

const BANDS = new Set<string>(FEATURE_RATING_BANDS);
const ACCESS_SOURCES = new Set<string>(FEATURE_RATING_ACCESS_SOURCES);
const REASONS = new Set<string>(FEATURE_RATING_NOT_RATED_REASONS);
const COVERAGE = new Set<string>(FEATURE_RATING_COVERAGE_STATES);
const BINDINGS = new Set<string>(FEATURE_RATING_EVIDENCE_BINDINGS);
const ADJUSTMENTS = new Set<string>(FEATURE_RATING_ADJUSTMENTS);
const RULE_IDS = new Set<string>(FEATURE_RATING_RULE_IDS);
const AREA_IDS = new Set<string>(FEATURE_RATING_AREA_IDS);
const SECTIONS = new Set<string>(FEATURE_RATING_SECTIONS);
const TARGET_PAGES = new Set<string>(FEATURE_RATING_TARGET_PAGES);
const PROVENANCE_RULES = new Set<string>(FEATURE_RATING_PROVENANCE_RULE_IDS);
const CATEGORIZED_RULES = new Set<string>(FEATURE_RATING_CATEGORIZED_RULE_IDS);
/** Coverage states that end evaluation as not rated with the same reason. */
const TERMINAL_COVERAGE = new Set<string>(['unavailable', 'failed', 'not-collected', 'unsupported']);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const MONTH_PATTERN = /^\d{4}-\d{2}$/u;
/** Largest list any feature-rating field allows; each field also checks its own limit. */
const MAX_LIST_ITEMS = Math.max(
  FEATURE_RATING_LIMITS.dependencyScopes,
  FEATURE_RATING_LIMITS.resultsPerDocument,
  FEATURE_RATING_LIMITS.historyEntriesPerMonth
);

const isOneOf = (set: Set<string>, value: unknown): value is string => typeof value === 'string' && set.has(value);
const isUniqueStrings = (values: readonly string[]): boolean => new Set(values).size === values.length;
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isRevision = (value: unknown): boolean => isBoundedString(value, FEATURE_RATING_LIMITS.revisionChars, { trimmed: true, controls: true });
const isCategory = (value: unknown): boolean => isBoundedString(value, FEATURE_RATING_LIMITS.categoryChars, { trimmed: true, controls: true });
const isOutcomeName = (value: unknown): boolean => isBoundedString(value, FEATURE_RATING_LIMITS.outcomeChars, { trimmed: true, controls: true });
const isOutcomeList = (value: unknown): boolean => Array.isArray(value) && value.every(isOutcomeName) && isUniqueStrings(value as string[]);
const isDisplayText = (value: unknown, maximum: number): boolean => isBoundedString(value, maximum, { trimmed: true, controls: true });
const isUtcDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const milliseconds = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString().startsWith(value);
};
/** Dense JSON arrays only, with every list bounded. */
/** A non-empty, duplicate-free list of known access sources. */
const isAccessSourceList = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length >= 1 &&
  value.length <= FEATURE_RATING_ACCESS_SOURCES.length &&
  value.every(item => isOneOf(ACCESS_SOURCES, item)) &&
  isUniqueStrings(value as string[]);
const isRetainedEvidence = (value: unknown): boolean =>
  isRecord(value) && hasExactKeys(value, ['observedAt']) && isCanonicalUtcTimestamp(value.observedAt);
const notAfter = (earlier: string, later: string): boolean => Date.parse(earlier) <= Date.parse(later);
/** Reasons that say nothing was read, so they never come with retained values. */
const NOT_RETAINED_REASONS = new Set(['failed', 'unavailable', 'not-collected', 'unsupported']);
/** Retained values pair only with coverage that describes them and a reason that allows them. */
const isRetainedState = (coverage: unknown, status: unknown, reason: unknown): boolean =>
  !TERMINAL_COVERAGE.has(coverage as string) && (status === 'rated' || !NOT_RETAINED_REASONS.has(reason as string));
/** A refusal is reported only where it cost the rule something: partial or no coverage, or retained values. */
const isRefusalPlaced = (coverage: unknown, asOf: unknown): boolean =>
  asOf !== undefined || coverage === 'partial' || TERMINAL_COVERAGE.has(coverage as string);
const hasSafeShape = (value: unknown): boolean => hasSafeContainerShape(value, 0, new Set(), true, MAX_LIST_ITEMS);

/** True when the score is a whole number inside the band's inclusive range. */
export const isFeatureRatingScoreInBand = (score: unknown, band: FeatureRatingBand): boolean =>
  isNonNegativeInteger(score) && score >= FEATURE_RATING_BAND_RANGES[band].min && score <= FEATURE_RATING_BAND_RANGES[band].max;

/** True for rules that need a policy revision and a dependency-scope set. */
export const isFeatureRatingProvenanceRule = (ruleId: FeatureRatingRuleId): boolean => PROVENANCE_RULES.has(ruleId);

export const isFeatureRatingScope = (value: unknown): value is FeatureRatingScope =>
  isRecord(value) &&
  hasExactKeys(value, ['kind', 'companyId', 'cloudAccountId', 'subscriptionId']) &&
  value.kind === 'azure-subscription' &&
  isScopeIdentifier(value.companyId) &&
  isScopeIdentifier(value.cloudAccountId) &&
  isScopeIdentifier(value.subscriptionId);

export const isFeatureRatingAuthorityOrder = (value: unknown): value is FeatureRatingAuthorityOrder =>
  isRecord(value) &&
  hasExactKeys(value, ['portalCompletedAt', 'portalRunId', 'pluginCompletedAt', 'pluginRunId', 'publicationId']) &&
  isCanonicalUtcTimestamp(value.portalCompletedAt) &&
  isSourceIdentity(value.portalRunId) &&
  isCanonicalUtcTimestamp(value.pluginCompletedAt) &&
  isSourceIdentity(value.pluginRunId) &&
  isSourceIdentity(value.publicationId);

export const isFeatureRatingDependencyScopes = (value: unknown): value is FeatureRatingDependencyScopes =>
  isRecord(value) &&
  hasExactKeys(value, ['subscriptionIds', 'complete']) &&
  typeof value.complete === 'boolean' &&
  Array.isArray(value.subscriptionIds) &&
  value.subscriptionIds.length <= FEATURE_RATING_LIMITS.dependencyScopes &&
  value.subscriptionIds.every(isScopeIdentifier) &&
  isUniqueStrings(value.subscriptionIds as string[]);

export const isFeatureRatingEvidenceReceipt = (value: unknown): value is FeatureRatingEvidenceReceipt => {
  if (!isRecord(value)) return false;
  if (value.kind === 'scan') return hasExactKeys(value, ['kind', 'publicationId']) && isSourceIdentity(value.publicationId);
  if (value.kind === 'observation') {
    return (
      hasExactKeys(value, ['kind', 'evaluationId', 'subscriptionId', 'completedAt']) &&
      isSourceIdentity(value.evaluationId) &&
      isScopeIdentifier(value.subscriptionId) &&
      isCanonicalUtcTimestamp(value.completedAt)
    );
  }
  return false;
};

const isEvidenceFacts = (value: unknown): boolean =>
  isRecord(value) &&
  Object.keys(value).length <= FEATURE_RATING_LIMITS.factKeys &&
  Object.keys(value).every(key => isCategory(key)) &&
  Object.values(value).every(
    fact => typeof fact === 'boolean' || isFiniteNumber(fact) || isBoundedString(fact, FEATURE_RATING_LIMITS.factStringChars, { controls: true })
  );

export const isFeatureRatingMetricFacts = (value: unknown): value is FeatureRatingMetricFacts => {
  if (!isRecord(value)) return false;
  switch (value.kind) {
    case 'proportion':
      return (
        hasExactKeys(value, ['kind', 'matching', 'evaluated', 'unknown']) &&
        isNonNegativeInteger(value.matching) &&
        isNonNegativeInteger(value.evaluated) &&
        isNonNegativeInteger(value.unknown) &&
        value.matching <= value.evaluated
      );
    case 'quotient':
      return (
        hasExactKeys(value, ['kind', 'numerator', 'denominator', 'evaluated']) &&
        isFiniteNumber(value.numerator) &&
        isFiniteNumber(value.denominator) &&
        value.denominator >= 0 &&
        isNonNegativeInteger(value.evaluated)
      );
    case 'count':
      return (
        hasExactKeys(value, ['kind', 'count', 'evaluated', 'unknown']) &&
        isNonNegativeInteger(value.count) &&
        isNonNegativeInteger(value.evaluated) &&
        isNonNegativeInteger(value.unknown)
      );
    case 'age':
      return (
        hasExactKeys(value, ['kind', 'days', 'evaluated']) &&
        (value.days === null || isFiniteNumber(value.days)) &&
        isNonNegativeInteger(value.evaluated)
      );
    case 'native-score': {
      if (
        !hasExactKeys(value, ['kind', 'value', 'evaluated'], ['bounds']) ||
        !isFiniteNumber(value.value) ||
        !isNonNegativeInteger(value.evaluated)
      ) {
        return false;
      }
      if (value.bounds === undefined) return true;
      const bounds = value.bounds;
      return (
        isRecord(bounds) &&
        hasExactKeys(bounds, ['lower', 'upper']) &&
        isFiniteNumber(bounds.lower) &&
        isFiniteNumber(bounds.upper) &&
        bounds.lower <= value.value &&
        value.value <= bounds.upper
      );
    }
    case 'outcome':
      return hasExactKeys(value, ['kind', 'outcome']) && isOutcomeName(value.outcome);
    default:
      return false;
  }
};

/** True for rules whose stored result is recomputed per reader from per-category counts. */
export const isFeatureRatingCategorizedRule = (ruleId: FeatureRatingRuleId): boolean => CATEGORIZED_RULES.has(ruleId);

const isCategoryCount = (value: unknown): boolean =>
  isRecord(value) &&
  hasExactKeys(value, ['category', 'highPriority', 'highScoring', 'unscored']) &&
  isCategory(value.category) &&
  isNonNegativeInteger(value.highPriority) &&
  isNonNegativeInteger(value.highScoring) &&
  isNonNegativeInteger(value.unscored) &&
  value.highScoring <= value.highPriority &&
  value.highPriority + value.unscored > 0;

/** One shared population, one entry per category, and every listed category has something counted. */
export const isFeatureRatingCategoryCountSet = (value: unknown): value is FeatureRatingCategoryCountSet =>
  hasSafeShape(value) &&
  isRecord(value) &&
  hasExactKeys(value, ['evaluated', 'categories']) &&
  isNonNegativeInteger(value.evaluated) &&
  Array.isArray(value.categories) &&
  value.categories.length <= FEATURE_RATING_LIMITS.categoriesPerRule &&
  value.categories.every(isCategoryCount) &&
  isUniqueStrings((value.categories as { category: string }[]).map(item => item.category));

/** A categorized rule's scan-time counts; terminal coverage carries none. */
export const isFeatureRatingCategoryCounts = (value: unknown): value is FeatureRatingCategoryCounts => {
  if (!hasSafeShape(value) || !isRecord(value)) return false;
  if (
    !hasExactKeys(value, ['ruleId', 'coverage', 'receipt', 'evaluated', 'categories']) ||
    !isOneOf(CATEGORIZED_RULES, value.ruleId) ||
    !isOneOf(COVERAGE, value.coverage) ||
    !isFeatureRatingEvidenceReceipt(value.receipt) ||
    value.receipt.kind !== 'scan' ||
    !isFeatureRatingCategoryCountSet({ evaluated: value.evaluated, categories: value.categories })
  ) {
    return false;
  }
  return !TERMINAL_COVERAGE.has(value.coverage as string) || (value.evaluated === 0 && (value.categories as unknown[]).length === 0);
};

/** Optional fields shared by inputs and results; `observedAt` is required exactly for observed evidence. */
const hasValidSharedOptionals = (value: Record<string, unknown>): boolean =>
  (value.category === undefined || isCategory(value.category)) &&
  (value.binding === 'observed' ? isCanonicalUtcTimestamp(value.observedAt) : value.observedAt === undefined) &&
  (value.facts === undefined || isEvidenceFacts(value.facts)) &&
  (value.policyRevision === undefined || isRevision(value.policyRevision)) &&
  (value.expiresAt === undefined || isCanonicalUtcTimestamp(value.expiresAt)) &&
  (value.dependencyScopes === undefined || isFeatureRatingDependencyScopes(value.dependencyScopes));

const SHARED_OPTIONAL_KEYS = ['category', 'observedAt', 'facts', 'policyRevision', 'expiresAt', 'dependencyScopes'] as const;

/** Provenance rules need a policy revision and a dependency-scope set whenever they can be rated. */
const hasRequiredProvenance = (value: Record<string, unknown>): boolean =>
  !PROVENANCE_RULES.has(value.ruleId as string) || (value.policyRevision !== undefined && value.dependencyScopes !== undefined);

/** Receipts prove admission: a scan receipt for same-run, an observation receipt for observed, none for read-time. */
const hasMatchingReceipt = (value: Record<string, unknown>): boolean => {
  if (value.binding === 'read-time') return value.receipt === undefined;
  if (!isFeatureRatingEvidenceReceipt(value.receipt)) return false;
  return value.binding === 'same-run' ? value.receipt.kind === 'scan' : value.receipt.kind === 'observation';
};

export const isFeatureRatingRuleInput = (value: unknown): value is FeatureRatingRuleInput =>
  hasSafeShape(value) &&
  isRecord(value) &&
  hasExactKeys(
    value,
    ['ruleId', 'coverage', 'binding'],
    [...SHARED_OPTIONAL_KEYS, 'receipt', 'metric', 'missingNotEnumerated', 'provenProblems', 'conditions', 'accessDenied', 'retained']
  ) &&
  isOneOf(RULE_IDS, value.ruleId) &&
  isOneOf(COVERAGE, value.coverage) &&
  isOneOf(BINDINGS, value.binding) &&
  value.binding === FEATURE_RATING_RULE_BINDINGS[value.ruleId as FeatureRatingRuleId] &&
  hasMatchingReceipt(value) &&
  (value.metric === undefined || isFeatureRatingMetricFacts(value.metric)) &&
  (value.missingNotEnumerated === undefined || (value.missingNotEnumerated === true && value.coverage === 'partial')) &&
  (value.provenProblems === undefined || isOutcomeList(value.provenProblems)) &&
  (value.conditions === undefined || isOutcomeList(value.conditions)) &&
  (TERMINAL_COVERAGE.has(value.coverage as string) || hasRequiredProvenance(value)) &&
  // Retained values stand in for a full read, so they never come with a terminal coverage state.
  (value.retained === undefined || (isRetainedEvidence(value.retained) && !TERMINAL_COVERAGE.has(value.coverage as string))) &&
  // A refusal is recorded only where it cost the rule something: partial or no coverage, or retained values.
  (value.accessDenied === undefined ||
    (isAccessSourceList(value.accessDenied) &&
      (value.retained !== undefined || (value.coverage !== 'complete' && value.coverage !== 'complete-empty')))) &&
  hasValidSharedOptionals(value);

const isEvidenceSentence = (value: unknown): boolean => isDisplayText(value, FEATURE_RATING_LIMITS.evidenceSentenceChars);

export const isFeatureRatingRuleResult = (value: unknown): value is FeatureRatingRuleResult => {
  if (!hasSafeShape(value) || !isRecord(value)) return false;
  const common =
    isOneOf(RULE_IDS, value.ruleId) &&
    isNonNegativeInteger(value.ruleVersion) &&
    value.ruleVersion >= 1 &&
    isOneOf(COVERAGE, value.coverage) &&
    isOneOf(BINDINGS, value.binding) &&
    value.binding === FEATURE_RATING_RULE_BINDINGS[value.ruleId as FeatureRatingRuleId] &&
    isEvidenceSentence(value.evidence) &&
    hasValidSharedOptionals(value) &&
    (value.asOf === undefined ||
      (isCanonicalUtcTimestamp(value.asOf) &&
        isRetainedState(value.coverage, value.status, value.reason) &&
        // A rating from retained values lapses when they pass the rule's age.
        (value.status !== 'rated' || (typeof value.expiresAt === 'string' && Date.parse(value.expiresAt) > Date.parse(value.asOf))))) &&
    (value.accessDenied === undefined || (isAccessSourceList(value.accessDenied) && isRefusalPlaced(value.coverage, value.asOf)));
  if (!common) return false;
  const base = ['ruleId', 'ruleVersion', 'coverage', 'binding', 'evidence', 'status'];
  const resultOptionals = [...SHARED_OPTIONAL_KEYS, 'accessDenied', 'asOf'];
  if (value.status === 'rated') {
    if (
      !hasExactKeys(value, [...base, 'score', 'band', 'metricValue', 'adjustments'], [...resultOptionals, 'outcome', 'boundsAgreed']) ||
      TERMINAL_COVERAGE.has(value.coverage as string) ||
      !isOneOf(BANDS, value.band) ||
      !isFeatureRatingScoreInBand(value.score, value.band as FeatureRatingBand) ||
      !(value.metricValue === null || isFiniteNumber(value.metricValue)) ||
      !Array.isArray(value.adjustments) ||
      !value.adjustments.every(item => isOneOf(ADJUSTMENTS, item)) ||
      !isUniqueStrings(value.adjustments as string[]) ||
      !(value.outcome === undefined || isOutcomeName(value.outcome)) ||
      !(value.boundsAgreed === undefined || value.boundsAgreed === true) ||
      !hasRequiredProvenance(value)
    ) {
      return false;
    }
    // A proven problem sets Act now at its fixed score and names the condition.
    return (
      !value.adjustments.includes('proven-problem') ||
      (value.band === 'act-now' && value.score === FEATURE_RATING_PROVEN_PROBLEM_SCORE && value.outcome !== undefined)
    );
  }
  if (value.status === 'not-rated') {
    return (
      hasExactKeys(value, [...base, 'reason'], resultOptionals) &&
      isOneOf(REASONS, value.reason) &&
      (!TERMINAL_COVERAGE.has(value.coverage as string) || value.reason === value.coverage)
    );
  }
  return false;
};

const resultKey = (result: { ruleId: string; category?: string }): string => `${result.ruleId}\u0000${result.category ?? ''}`;
const isSameOrderSource = (order: FeatureRatingAuthorityOrder, publicationId: string, portalRunId: string, pluginRunId: string): boolean =>
  order.publicationId === publicationId && order.portalRunId === portalRunId && order.pluginRunId === pluginRunId;

/**
 * A stored categorized result is the uncategorized whole. Unless its coverage is terminal, it has
 * exactly one counts entry from the same publication with the same coverage; counts never stand
 * without their result.
 */
const hasMatchingCategoryCounts = (value: unknown, results: readonly FeatureRatingRuleResult[], publicationId: string): boolean => {
  const categorized = results.filter(result => CATEGORIZED_RULES.has(result.ruleId));
  if (categorized.some(result => result.category !== undefined)) return false;
  if (
    value !== undefined &&
    (!Array.isArray(value) || value.length > FEATURE_RATING_CATEGORIZED_RULE_IDS.length || !value.every(isFeatureRatingCategoryCounts))
  )
    return false;
  const counts = (value ?? []) as FeatureRatingCategoryCounts[];
  if (!isUniqueStrings(counts.map(item => item.ruleId))) return false;
  const countsMatch = counts.every(item => {
    const result = categorized.find(candidate => candidate.ruleId === item.ruleId);
    return result !== undefined && result.coverage === item.coverage && item.receipt.publicationId === publicationId;
  });
  return countsMatch && categorized.every(result => TERMINAL_COVERAGE.has(result.coverage) || counts.some(item => item.ruleId === result.ruleId));
};

/**
 * Validates a private rating document: one view set, stored (non-read-time) results only,
 * one result per rule and category, and an expiry equal to the earliest result expiry.
 */
export const isFeatureRatingDocument = (value: unknown): value is FeatureRatingDocument => {
  if (!hasSafeShape(value) || !isRecord(value)) return false;
  if (
    !hasExactKeys(
      value,
      ['schemaVersion', 'scope', 'sourceBinding', 'authorityOrder', 'catalogVersion', 'evaluatedAt', 'results'],
      ['expiresAt', 'categoryCounts']
    ) ||
    value.schemaVersion !== FEATURE_RATING_SCHEMA_VERSION ||
    !isFeatureRatingScope(value.scope) ||
    !isEnvironmentSourceBindingV1(value.sourceBinding) ||
    value.sourceBinding.scope.companyId !== value.scope.companyId ||
    value.sourceBinding.scope.subscriptionId !== value.scope.subscriptionId ||
    !isFeatureRatingAuthorityOrder(value.authorityOrder) ||
    !isSameOrderSource(value.authorityOrder, value.sourceBinding.publicationId, value.sourceBinding.portalRunId, value.sourceBinding.pluginRunId) ||
    !isNonNegativeInteger(value.catalogVersion) ||
    value.catalogVersion < 1 ||
    !isCanonicalUtcTimestamp(value.evaluatedAt) ||
    Date.parse(value.evaluatedAt) < Date.parse(value.sourceBinding.completedAt) ||
    (value.expiresAt !== undefined && !isCanonicalUtcTimestamp(value.expiresAt)) ||
    !Array.isArray(value.results) ||
    value.results.length > FEATURE_RATING_LIMITS.resultsPerDocument ||
    !value.results.every(isFeatureRatingRuleResult)
  ) {
    return false;
  }
  const results = value.results as FeatureRatingRuleResult[];
  if (results.some(result => result.binding === 'read-time')) return false;
  const evaluatedAt = value.evaluatedAt;
  if (results.some(result => result.asOf !== undefined && !notAfter(result.asOf, evaluatedAt))) return false;
  // A retained rating is already expired when it does not outlive its evaluation.
  if (
    results.some(
      result => result.status === 'rated' && result.asOf !== undefined && !(Date.parse(result.expiresAt as string) > Date.parse(evaluatedAt))
    )
  )
    return false;
  if (new Set(results.map(resultKey)).size !== results.length) return false;
  if (!hasMatchingCategoryCounts(value.categoryCounts, results, value.sourceBinding.publicationId)) return false;
  const expiries = results.flatMap(result => (result.expiresAt === undefined ? [] : [Date.parse(result.expiresAt)]));
  return expiries.length === 0
    ? value.expiresAt === undefined
    : value.expiresAt !== undefined && Date.parse(value.expiresAt) === Math.min(...expiries);
};

/** A categorized rule keeps one uncategorized entry per day, with its counts exactly when rated. */
const hasHistoryCategoryCounts = (value: Record<string, unknown>): boolean => {
  if (!CATEGORIZED_RULES.has(value.ruleId as string)) return value.categoryCounts === undefined;
  if (value.category !== undefined) return false;
  return value.status === 'rated' ? isFeatureRatingCategoryCountSet(value.categoryCounts) : value.categoryCounts === undefined;
};

export const isFeatureRatingHistoryEntry = (value: unknown): value is FeatureRatingHistoryEntry => {
  if (!isRecord(value)) return false;
  const required = ['date', 'ruleId', 'ruleVersion', 'status', 'coverage', 'binding', 'authorityOrder', 'evaluatedAt'];
  const common =
    isUtcDate(value.date) &&
    isOneOf(RULE_IDS, value.ruleId) &&
    isNonNegativeInteger(value.ruleVersion) &&
    value.ruleVersion >= 1 &&
    isOneOf(COVERAGE, value.coverage) &&
    isOneOf(BINDINGS, value.binding) &&
    value.binding !== 'read-time' &&
    value.binding === FEATURE_RATING_RULE_BINDINGS[value.ruleId as FeatureRatingRuleId] &&
    isFeatureRatingAuthorityOrder(value.authorityOrder) &&
    isCanonicalUtcTimestamp(value.evaluatedAt) &&
    value.evaluatedAt.startsWith(`${value.date}T`) &&
    (value.category === undefined || isCategory(value.category)) &&
    (value.policyRevision === undefined || isRevision(value.policyRevision)) &&
    (value.dependencyScopes === undefined || isFeatureRatingDependencyScopes(value.dependencyScopes)) &&
    (value.asOf === undefined ||
      (isCanonicalUtcTimestamp(value.asOf) &&
        notAfter(value.asOf, value.evaluatedAt as string) &&
        isRetainedState(value.coverage, value.status, value.reason))) &&
    hasHistoryCategoryCounts(value);
  if (!common) return false;
  const optional = ['category', 'policyRevision', 'dependencyScopes', 'categoryCounts', 'asOf'];
  if (value.status === 'rated') {
    return (
      hasExactKeys(value, [...required, 'score', 'band'], optional) &&
      !TERMINAL_COVERAGE.has(value.coverage as string) &&
      isOneOf(BANDS, value.band) &&
      isFeatureRatingScoreInBand(value.score, value.band as FeatureRatingBand) &&
      hasRequiredProvenance(value)
    );
  }
  if (value.status === 'not-rated') {
    return (
      hasExactKeys(value, [...required, 'reason'], optional) &&
      isOneOf(REASONS, value.reason) &&
      (!TERMINAL_COVERAGE.has(value.coverage as string) || value.reason === value.coverage)
    );
  }
  return false;
};

/** Validates a monthly history file: entries fall in the month, one per day, rule and category. */
export const isFeatureRatingHistoryMonth = (value: unknown): value is FeatureRatingHistoryMonth => {
  if (!hasSafeShape(value) || !isRecord(value)) return false;
  if (
    !hasExactKeys(value, ['schemaVersion', 'scope', 'month', 'entries']) ||
    value.schemaVersion !== FEATURE_RATING_SCHEMA_VERSION ||
    !isFeatureRatingScope(value.scope) ||
    typeof value.month !== 'string' ||
    !MONTH_PATTERN.test(value.month) ||
    !isUtcDate(`${value.month}-01`) ||
    !Array.isArray(value.entries) ||
    value.entries.length > FEATURE_RATING_LIMITS.historyEntriesPerMonth ||
    !value.entries.every(isFeatureRatingHistoryEntry)
  ) {
    return false;
  }
  const month = value.month;
  const entries = value.entries as FeatureRatingHistoryEntry[];
  return (
    entries.every(entry => entry.date.startsWith(`${month}-`)) &&
    new Set(entries.map(entry => `${entry.date}\u0000${resultKey(entry)}`)).size === entries.length
  );
};

// ---- Company grid response ----

const isActionTarget = (value: unknown, subscriptionId: string): boolean => {
  if (!isRecord(value) || !hasExactKeys(value, ['page', 'subscriptionId', 'label'], ['query', 'count'])) return false;
  if (!isOneOf(TARGET_PAGES, value.page) || value.subscriptionId !== subscriptionId || !isSafeLabel(value.label)) return false;
  if (value.count !== undefined && !isNonNegativeInteger(value.count)) return false;
  if (value.query === undefined) return true;
  const query = value.query;
  if (!isRecord(query)) return false;
  if (value.page === 'commitments') {
    return hasExactKeys(query, ['commitmentsView']) && (query.commitmentsView === 'renewals' || query.commitmentsView === 'recommendations');
  }
  if (value.page === 'backups') return hasExactKeys(query, ['status']) && (query.status === 'failed' || query.status === 'notProtected');
  return false;
};

const isTrendComparison = (value: unknown): boolean =>
  isRecord(value) &&
  hasExactKeys(value, ['trend', 'previousDate', 'previousBand', 'previousScore']) &&
  (value.trend === 'better' || value.trend === 'steady' || value.trend === 'worse') &&
  isUtcDate(value.previousDate) &&
  isOneOf(BANDS, value.previousBand) &&
  isFeatureRatingScoreInBand(value.previousScore, value.previousBand as FeatureRatingBand);

const isAccessNeed = (value: unknown): boolean =>
  isRecord(value) &&
  hasExactKeys(value, ['source', 'missing', 'fix']) &&
  isOneOf(ACCESS_SOURCES, value.source) &&
  isDisplayText(value.missing, FEATURE_RATING_LIMITS.accessLabelChars) &&
  isDisplayText(value.fix, FEATURE_RATING_LIMITS.remediationChars);
const isAccessNeeds = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length >= 1 &&
  value.length <= FEATURE_RATING_ACCESS_SOURCES.length &&
  value.every(isAccessNeed) &&
  isUniqueStrings((value as Array<{ source: string }>).map(need => need.source));

/** Grid context for a rule view: whether its cell is partial, and the latest an `asOf` may be. */
interface RuleViewContext {
  areaId: string;
  subscriptionId: string;
  partial: boolean;
  asOfCeiling: number;
}

const isRuleView = (value: unknown, { areaId, subscriptionId, partial, asOfCeiling }: RuleViewContext): boolean => {
  if (!isRecord(value)) return false;
  if (
    !hasExactKeys(
      value,
      ['ruleId', 'status', 'evidence', 'checks', 'target'],
      ['score', 'band', 'reason', 'trend', 'nextStep', 'visibleCategoriesOnly', 'asOf', 'accessNeeded']
    ) ||
    (value.asOf !== undefined &&
      !(
        isCanonicalUtcTimestamp(value.asOf) &&
        Date.parse(value.asOf) <= asOfCeiling &&
        (value.status === 'rated' || !NOT_RETAINED_REASONS.has(value.reason as string))
      )) ||
    (value.accessNeeded !== undefined && !isAccessNeeds(value.accessNeeded)) ||
    // A rated rule needs access only when the refusal left it partial or on retained values.
    (value.status === 'rated' && value.accessNeeded !== undefined && !partial && value.asOf === undefined) ||
    !isOneOf(RULE_IDS, value.ruleId) ||
    !value.ruleId.startsWith(`${areaId}.`) ||
    !isEvidenceSentence(value.evidence) ||
    !isEvidenceSentence(value.checks) ||
    !isActionTarget(value.target, subscriptionId) ||
    (value.trend !== undefined && !(value.trend === 'better' || value.trend === 'steady' || value.trend === 'worse')) ||
    (value.visibleCategoriesOnly !== undefined && value.visibleCategoriesOnly !== true)
  ) {
    return false;
  }
  if (value.status === 'rated') {
    return (
      value.reason === undefined &&
      isOneOf(BANDS, value.band) &&
      isFeatureRatingScoreInBand(value.score, value.band as FeatureRatingBand) &&
      // Good shows no next step; Needs attention and Act now always do.
      (value.band === 'good' ? value.nextStep === undefined : isEvidenceSentence(value.nextStep))
    );
  }
  if (value.status === 'not-rated') {
    return (
      value.score === undefined &&
      value.band === undefined &&
      value.nextStep === undefined &&
      value.trend === undefined &&
      isOneOf(REASONS, value.reason)
    );
  }
  return false;
};

const CELL_NOTES = new Set(['partial', 'stale', 'visible-rules-only', 'objectives-unavailable']);
const isNotes = (value: unknown): boolean =>
  Array.isArray(value) && value.every(note => isOneOf(CELL_NOTES, note)) && isUniqueStrings(value as string[]);
const isRuleViews = (value: unknown, context: RuleViewContext): boolean =>
  Array.isArray(value) &&
  value.length <= FEATURE_RATING_LIMITS.rulesPerArea &&
  value.every(rule => isRuleView(rule, context)) &&
  isUniqueStrings((value as Array<{ ruleId: string }>).map(rule => rule.ruleId));

const isAreaCell = (value: unknown, subscriptionId: string, asOfCeiling: number): boolean => {
  if (!isRecord(value) || !isOneOf(AREA_IDS, value.areaId)) return false;
  const areaId = value.areaId;
  const ruleContext: RuleViewContext = {
    areaId,
    subscriptionId,
    partial: Array.isArray(value.notes) && value.notes.includes('partial'),
    asOfCeiling,
  };
  if (value.state === 'not-in-plan') return hasExactKeys(value, ['areaId', 'state']);
  const whyItMatters = isDisplayText(value.whyItMatters, FEATURE_RATING_LIMITS.evidenceSentenceChars);
  if (value.state === 'rated') {
    return (
      hasExactKeys(
        value,
        ['areaId', 'state', 'score', 'band', 'headlineEvidence', 'whyItMatters', 'rules', 'notes', 'action'],
        ['trend', 'mattersMoreForObjectives']
      ) &&
      isOneOf(BANDS, value.band) &&
      isFeatureRatingScoreInBand(value.score, value.band as FeatureRatingBand) &&
      (value.trend === undefined || isTrendComparison(value.trend)) &&
      isEvidenceSentence(value.headlineEvidence) &&
      whyItMatters &&
      (value.mattersMoreForObjectives === undefined || value.mattersMoreForObjectives === true) &&
      isRuleViews(value.rules, ruleContext) &&
      (value.rules as unknown[]).length > 0 &&
      isNotes(value.notes) &&
      isActionTarget(value.action, subscriptionId)
    );
  }
  if (value.state === 'not-rated') {
    return (
      hasExactKeys(value, ['areaId', 'state', 'reason', 'howToRate', 'whyItMatters', 'rules', 'notes', 'action']) &&
      isOneOf(REASONS, value.reason) &&
      isDisplayText(value.howToRate, FEATURE_RATING_LIMITS.remediationChars) &&
      whyItMatters &&
      isRuleViews(value.rules, ruleContext) &&
      isNotes(value.notes) &&
      isActionTarget(value.action, subscriptionId)
    );
  }
  return false;
};

const DISTRIBUTION_KEYS = [...FEATURE_RATING_BANDS, 'not-rated'] as const;
const isDistribution = (value: unknown): value is Record<(typeof DISTRIBUTION_KEYS)[number], number> =>
  isRecord(value) && hasExactKeys(value, DISTRIBUTION_KEYS) && DISTRIBUTION_KEYS.every(key => isNonNegativeInteger(value[key]));
const distributionTotal = (value: Record<(typeof DISTRIBUTION_KEYS)[number], number>): number =>
  DISTRIBUTION_KEYS.reduce((total, key) => total + value[key], 0);

const isSubscriptionColumn = (value: unknown, areaCount: number, generatedAt: string): boolean => {
  if (!isRecord(value)) return false;
  if (
    !hasExactKeys(value, ['subscriptionId', 'name', 'cloudAccountId', 'objectives', 'summary', 'cells'], ['evaluatedAt']) ||
    !isScopeIdentifier(value.subscriptionId) ||
    !isSafeLabel(value.name) ||
    !isScopeIdentifier(value.cloudAccountId) ||
    (value.evaluatedAt !== undefined && !isCanonicalUtcTimestamp(value.evaluatedAt))
  ) {
    return false;
  }
  const subscriptionId = value.subscriptionId;
  const objectives = value.objectives;
  if (
    !isRecord(objectives) ||
    !hasExactKeys(objectives, ['state'], ['revision']) ||
    !['applied', 'default', 'unavailable', 'withheld'].includes(objectives.state as string) ||
    (objectives.state === 'applied' ? !isRevision(objectives.revision) : objectives.revision !== undefined)
  ) {
    return false;
  }
  // Retained values are never newer than the column's evaluation or the response itself.
  const asOfCeiling = Math.min(Date.parse(generatedAt), value.evaluatedAt === undefined ? Infinity : Date.parse(value.evaluatedAt as string));
  if (!Array.isArray(value.cells) || value.cells.length > areaCount || !value.cells.every(cell => isAreaCell(cell, subscriptionId, asOfCeiling)))
    return false;
  const cells = value.cells as Array<{ areaId: string; state: string; band?: string }>;
  if (!isUniqueStrings(cells.map(cell => cell.areaId))) return false;
  const summary = value.summary;
  if (
    !isRecord(summary) ||
    !hasExactKeys(summary, ['distribution', 'actNowCount'], ['weightedMean', 'notRatedReason']) ||
    !isDistribution(summary.distribution) ||
    !isNonNegativeInteger(summary.actNowCount)
  ) {
    return false;
  }
  // The summary agrees with the cells beneath it; not-in-plan cells are not counted.
  const counted = cells.filter(cell => cell.state !== 'not-in-plan');
  const distribution = summary.distribution;
  const anyRated = counted.some(cell => cell.state === 'rated');
  return (
    distributionTotal(distribution) === counted.length &&
    distribution['not-rated'] === counted.filter(cell => cell.state === 'not-rated').length &&
    FEATURE_RATING_BANDS.every(band => distribution[band] === counted.filter(cell => cell.band === band).length) &&
    summary.actNowCount === distribution['act-now'] &&
    (anyRated
      ? isFiniteNumber(summary.weightedMean) && summary.weightedMean >= 0 && summary.weightedMean <= 100 && summary.notRatedReason === undefined
      : summary.weightedMean === undefined &&
        (counted.length === 0 ? summary.notRatedReason === undefined : isOneOf(REASONS, summary.notRatedReason)))
  );
};

/** Validates the company grid response: exact shapes, unique rows and columns, and summaries that agree with their cells. */
export const isFeatureRatingsCompanyGridResponse = (value: unknown): value is FeatureRatingsCompanyGridResponse => {
  if (!hasSafeShape(value) || !isRecord(value)) return false;
  if (
    !hasExactKeys(value, ['schemaVersion', 'companyId', 'generatedAt', 'catalogVersion', 'shownCount', 'totalCount', 'areas', 'subscriptions']) ||
    value.schemaVersion !== FEATURE_RATING_SCHEMA_VERSION ||
    !isScopeIdentifier(value.companyId) ||
    !isCanonicalUtcTimestamp(value.generatedAt) ||
    !isNonNegativeInteger(value.catalogVersion) ||
    value.catalogVersion < 1 ||
    !isNonNegativeInteger(value.shownCount) ||
    !isNonNegativeInteger(value.totalCount) ||
    value.shownCount > value.totalCount ||
    value.shownCount > FEATURE_RATING_LIMITS.gridSubscriptions ||
    !Array.isArray(value.areas) ||
    !Array.isArray(value.subscriptions) ||
    value.subscriptions.length !== value.shownCount
  ) {
    return false;
  }
  const areas = value.areas;
  const areasValid = areas.every(
    area =>
      isRecord(area) &&
      hasExactKeys(area, ['areaId', 'name', 'section', 'distribution']) &&
      isOneOf(AREA_IDS, area.areaId) &&
      isSafeLabel(area.name) &&
      isOneOf(SECTIONS, area.section) &&
      isDistribution(area.distribution)
  );
  if (!areasValid) return false;
  const areaIds = (areas as Array<{ areaId: string }>).map(area => area.areaId);
  if (!isUniqueStrings(areaIds)) return false;
  const subscriptions = value.subscriptions;
  const generatedAt = value.generatedAt as string;
  if (!subscriptions.every(column => isSubscriptionColumn(column, areaIds.length, generatedAt))) return false;
  const columns = subscriptions as Array<{ subscriptionId: string; cells: Array<{ areaId: string }> }>;
  return (
    isUniqueStrings(columns.map(column => column.subscriptionId)) &&
    columns.every(column => column.cells.every(cell => areaIds.includes(cell.areaId)))
  );
};
