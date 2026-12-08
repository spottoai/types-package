import { AWS_ACCOUNT_ID_PATTERN } from '../aws/validationHelpers';
import { RecommendationCategory } from '../azure/recommendations';
import { isReportScenarioSavings } from '../azure/reportSavingsContributionValidation';
import type { RecommendationSavingsUnavailableReason } from '../azure/savings';
import type { ArtifactProvider } from '../common/artifactGeneration';
import {
  hasExactlyKeys,
  isCalendarDate,
  isIsoUtcTimestamp,
  isPlainRecord,
  isReportEntityId,
  isReportGuid,
  isReportJobCompanyId,
} from '../reporting/shared/reportingIds';
import {
  RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION,
  type RecommendationInvestigationBoundEvidenceV1,
  type RecommendationInvestigationDiscoveryArtifactV1,
  type RecommendationInvestigationExecutionV1,
  type RecommendationInvestigationJobRequestedV1,
  type RecommendationInvestigationOccurrenceV1,
  type RecommendationInvestigationResultRefV1,
  type RecommendationInvestigationResultV1,
  type RecommendationInvestigationScopeV1,
  type RecommendationInvestigationSavingsV1,
  type RecommendationInvestigationStartRequestV1,
} from './contracts';

const categories = new Set<unknown>(
  Object.values(RecommendationCategory).filter(category => category !== RecommendationCategory.OperationalExcellenceAlternative)
);
const specialists = new Set<unknown>(['cost', 'performance', 'reliability', 'security', 'operations']);
const setAsideReasons = new Set<unknown>([
  'represented-by-case',
  'non-production',
  'prerequisite',
  'not-worthwhile-now',
  'withheld',
  'outside-focus',
  'candidate-limit',
]);

const list = <T>(value: unknown, check: (item: unknown) => item is T): value is T[] => Array.isArray(value) && Array.from(value).every(check);
const identifiers = (value: unknown): value is string[] => list(value, isReportEntityId) && value.length === new Set(value).size;
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const textList = (value: unknown): value is string[] => list(value, text);
const categoryList = (value: unknown): boolean =>
  Array.isArray(value) && Array.from(value).every(category => categories.has(category)) && value.length === new Set(value).size;
const unavailableSavingsReasons = {
  'not-estimated': true,
  'not-applicable': true,
  'missing-currency': true,
  'mixed-currencies': true,
  'restated-savings': true,
  'overlapping-savings': true,
  'missing-billing-attribution': true,
  'partial-billing-coverage': true,
  'billing-generation-mismatch': true,
  'incompatible-cost-basis': true,
  'below-minimum-spend': true,
  'commitment-covered': true,
  'missing-pricing-reference': true,
  'unsupported-pricing': true,
} satisfies Record<RecommendationSavingsUnavailableReason, true>;

function isSourceAccess(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  if (value.kind === 'recommendations-scope') return hasExactlyKeys(value, ['kind']);
  return (
    value.kind === 'restricted' &&
    hasExactlyKeys(value, ['kind', 'recommendationCategories', 'accessRequirementIds']) &&
    Array.isArray(value.recommendationCategories) &&
    categoryList(value.recommendationCategories) &&
    identifiers(value.accessRequirementIds) &&
    value.recommendationCategories.length + value.accessRequirementIds.length > 0
  );
}
const isProvider = (value: unknown): value is ArtifactProvider => value === 'azure' || value === 'aws';
const isScopeId = (provider: ArtifactProvider, value: unknown): value is string =>
  provider === 'azure' ? isReportGuid(value) : typeof value === 'string' && AWS_ACCOUNT_ID_PATTERN.test(value);

function isScopeList(provider: unknown, scopeIds: unknown): scopeIds is string[] {
  return (
    isProvider(provider) &&
    list(scopeIds, (value): value is string => isScopeId(provider, value)) &&
    scopeIds.length > 0 &&
    scopeIds.length === new Set(scopeIds.map(id => id.toLowerCase())).size
  );
}

const isScope = (value: unknown): value is RecommendationInvestigationScopeV1 =>
  isPlainRecord(value) &&
  hasExactlyKeys(value, ['companyId', 'providerName', 'providerScopeIds']) &&
  isReportJobCompanyId(value.companyId) &&
  isScopeList(value.providerName, value.providerScopeIds);

export const isRecommendationInvestigationStartRequestV1 = (value: unknown): value is RecommendationInvestigationStartRequestV1 =>
  isPlainRecord(value) &&
  hasExactlyKeys(value, ['schemaVersion', 'providerName', 'providerScopeIds'], ['brief']) &&
  value.schemaVersion === RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION &&
  isScopeList(value.providerName, value.providerScopeIds) &&
  (value.brief === undefined ||
    (text(value.brief) &&
      value.brief === value.brief.trim() &&
      // eslint-disable-next-line no-control-regex
      !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value.brief)));

export const isRecommendationInvestigationJobRequestedV1 = (value: unknown): value is RecommendationInvestigationJobRequestedV1 =>
  isPlainRecord(value) &&
  hasExactlyKeys(value, ['schemaVersion', 'companyId', 'runId']) &&
  value.schemaVersion === RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION &&
  isReportJobCompanyId(value.companyId) &&
  isReportEntityId(value.runId);

export const isRecommendationInvestigationResultRefV1 = (value: unknown): value is RecommendationInvestigationResultRefV1 =>
  isPlainRecord(value) &&
  hasExactlyKeys(value, ['runId', 'resultRevision']) &&
  isReportEntityId(value.runId) &&
  isReportEntityId(value.resultRevision);

const inScope = (value: unknown, scope: RecommendationInvestigationScopeV1): value is string =>
  isScopeId(scope.providerName, value) && scope.providerScopeIds.some(id => id.toLowerCase() === value.toLowerCase());

function isEvidenceScope(value: unknown, scope: RecommendationInvestigationScopeV1): boolean {
  if (!isPlainRecord(value)) return false;
  if (value.kind === 'company') return hasExactlyKeys(value, ['kind']);
  return value.kind === 'provider-scope' && hasExactlyKeys(value, ['kind', 'providerScopeId']) && inScope(value.providerScopeId, scope);
}

export const isRecommendationInvestigationExecutionV1 = (value: unknown): value is RecommendationInvestigationExecutionV1 => {
  if (
    !isPlainRecord(value) ||
    !hasExactlyKeys(value, ['schemaVersion', 'runId', 'scope', 'authorityRevision', 'admittedAt', 'expiresAt', 'evidenceGrants'])
  )
    return false;
  const { scope, admittedAt, expiresAt, evidenceGrants } = value;
  return (
    value.schemaVersion === RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION &&
    isReportEntityId(value.runId) &&
    isScope(scope) &&
    isReportEntityId(value.authorityRevision) &&
    isIsoUtcTimestamp(admittedAt) &&
    isIsoUtcTimestamp(expiresAt) &&
    admittedAt < expiresAt &&
    Array.isArray(evidenceGrants) &&
    Array.from(evidenceGrants).every(
      grant =>
        isPlainRecord(grant) &&
        hasExactlyKeys(grant, ['scope', 'capabilityId', 'access']) &&
        isEvidenceScope(grant.scope, scope) &&
        isReportEntityId(grant.capabilityId) &&
        isSourceAccess(grant.access)
    )
  );
};

function isWindow(value: unknown): boolean {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, ['fromInclusive', 'throughExclusive', 'dateBasis'], ['timeZone'])) return false;
  const { fromInclusive, throughExclusive, dateBasis, timeZone } = value;
  const isDate = dateBasis === 'utc' ? isIsoUtcTimestamp : isCalendarDate;
  return (
    (dateBasis === 'utc' || dateBasis === 'billing-calendar' || dateBasis === 'company-local') &&
    isDate(fromInclusive) &&
    isDate(throughExclusive) &&
    fromInclusive < throughExclusive &&
    (timeZone === undefined || text(timeZone))
  );
}

function isBoundEvidence(value: unknown, scope: RecommendationInvestigationScopeV1): value is RecommendationInvestigationBoundEvidenceV1 {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, ['id', 'scope', 'capabilityId', 'sourceId', 'version', 'locator', 'observation', 'access']))
    return false;
  const { version, observation } = value;
  return (
    isReportEntityId(value.id) &&
    isEvidenceScope(value.scope, scope) &&
    isReportEntityId(value.capabilityId) &&
    isReportEntityId(value.sourceId) &&
    text(value.locator) &&
    isPlainRecord(version) &&
    hasExactlyKeys(version, ['kind', 'id']) &&
    (version.kind === 'revision' || version.kind === 'generation') &&
    text(version.id) &&
    isPlainRecord(observation) &&
    ((observation.kind === 'instant' && hasExactlyKeys(observation, ['kind', 'observedAt']) && isIsoUtcTimestamp(observation.observedAt)) ||
      (observation.kind === 'window' && hasExactlyKeys(observation, ['kind', 'window']) && isWindow(observation.window))) &&
    isSourceAccess(value.access)
  );
}

export function isRecommendationInvestigationDiscoveryArtifactV1(value: unknown): value is RecommendationInvestigationDiscoveryArtifactV1 {
  if (
    !isPlainRecord(value) ||
    !hasExactlyKeys(value, ['schemaVersion', 'companyId', 'providerName', 'providerScopeId', 'sourceGenerationId', 'records'])
  )
    return false;
  const { companyId, providerName, providerScopeId } = value;
  if (
    value.schemaVersion !== RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION ||
    !isReportJobCompanyId(companyId) ||
    !isProvider(providerName) ||
    !isScopeId(providerName, providerScopeId) ||
    !text(value.sourceGenerationId)
  )
    return false;
  const scope = { companyId, providerName, providerScopeIds: [providerScopeId] };
  return (
    Array.isArray(value.records) &&
    Array.from(value.records).every(
      entry =>
        isPlainRecord(entry) &&
        hasExactlyKeys(entry, ['checkId', 'ruleVersion', 'category', 'resourceIds', 'evidence', 'outcome', 'missingEvidence']) &&
        isReportEntityId(entry.checkId) &&
        text(entry.ruleVersion) &&
        categories.has(entry.category) &&
        textList(entry.resourceIds) &&
        entry.resourceIds.length > 0 &&
        Array.isArray(entry.evidence) &&
        Array.from(entry.evidence).every(item => isBoundEvidence(item, scope)) &&
        ((entry.outcome === 'qualified' && entry.evidence.length > 0) ||
          entry.outcome === 'not-qualified' ||
          entry.outcome === 'insufficient-evidence') &&
        textList(entry.missingEvidence)
    )
  );
}

function isResource(value: unknown, scope: RecommendationInvestigationScopeV1): boolean {
  return (
    isPlainRecord(value) &&
    hasExactlyKeys(value, ['providerScopeId', 'resourceId']) &&
    inScope(value.providerScopeId, scope) &&
    text(value.resourceId)
  );
}

function isOccurrence(value: unknown, scope: RecommendationInvestigationScopeV1): value is RecommendationInvestigationOccurrenceV1 {
  return (
    isPlainRecord(value) &&
    hasExactlyKeys(value, ['occurrenceId', 'providerScopeId', 'recommendationId', 'category'], ['resourceId']) &&
    isReportEntityId(value.occurrenceId) &&
    inScope(value.providerScopeId, scope) &&
    text(value.recommendationId) &&
    categories.has(value.category) &&
    (value.resourceId === undefined || text(value.resourceId))
  );
}

function isSavings(value: unknown): value is RecommendationInvestigationSavingsV1 {
  if (!isPlainRecord(value)) return false;
  if (value.status === 'unavailable') {
    return (
      hasExactlyKeys(value, ['status', 'reason']) &&
      typeof value.reason === 'string' &&
      Object.prototype.hasOwnProperty.call(unavailableSavingsReasons, value.reason)
    );
  }
  return (
    value.status === 'available' &&
    hasExactlyKeys(value, ['status', 'basis', 'estimateAuthority', 'baselineWindow', 'scenario', 'evidenceIds']) &&
    (value.basis === 'billed' || value.basis === 'amortized') &&
    (value.estimateAuthority === 'billed-resource-spend' || value.estimateAuthority === 'provider-estimate') &&
    isWindow(value.baselineWindow) &&
    isReportScenarioSavings(value.scenario) &&
    identifiers(value.evidenceIds) &&
    value.evidenceIds.length > 0
  );
}

function isCoverage(value: unknown, represented: number, setAside: number, investigated: number): boolean {
  if (!isPlainRecord(value) || !hasExactlyKeys(value, ['status'], ['occurrences'])) return false;
  if (value.status !== 'complete' && value.status !== 'partial' && value.status !== 'unavailable') return false;
  if (value.occurrences === undefined) return value.status !== 'complete' && represented === 0 && setAside === 0;
  const counts = value.occurrences;
  return (
    isPlainRecord(counts) &&
    hasExactlyKeys(counts, ['enumerated', 'investigated', 'represented', 'setAside']) &&
    counts.represented === represented &&
    counts.setAside === setAside &&
    counts.enumerated === represented + setAside &&
    counts.investigated === investigated
  );
}

/** Checks the stored shape and provenance links. Ownership, publication and reader authorization are separate checks. */
export function isRecommendationInvestigationResultV1(value: unknown): value is RecommendationInvestigationResultV1 {
  if (
    !isPlainRecord(value) ||
    !hasExactlyKeys(
      value,
      [
        'schemaVersion',
        'scope',
        'runId',
        'resultRevision',
        'generatedAt',
        'evidenceAsOf',
        'policyVersion',
        'engineVersion',
        'cases',
        'evidence',
        'setAside',
        'specialistCoverage',
        'coverage',
      ],
      ['resolvedFocus']
    )
  )
    return false;
  const { scope, cases, evidence, setAside, specialistCoverage, resolvedFocus } = value;
  if (
    value.schemaVersion !== RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION ||
    !isScope(scope) ||
    !isReportEntityId(value.runId) ||
    !isReportEntityId(value.resultRevision) ||
    !isIsoUtcTimestamp(value.generatedAt) ||
    !isIsoUtcTimestamp(value.evidenceAsOf) ||
    value.evidenceAsOf > value.generatedAt ||
    !text(value.policyVersion) ||
    !text(value.engineVersion) ||
    !list(evidence, (entry): entry is RecommendationInvestigationBoundEvidenceV1 => isBoundEvidence(entry, scope)) ||
    !Array.isArray(cases) ||
    !Array.isArray(setAside) ||
    !Array.isArray(specialistCoverage)
  )
    return false;

  const known = new Set(evidence.map(entry => entry.id));
  const references = (entry: unknown): entry is string[] => identifiers(entry) && entry.every(id => known.has(id));
  if (
    known.size !== evidence.length ||
    (resolvedFocus !== undefined &&
      (!isPlainRecord(resolvedFocus) ||
        !hasExactlyKeys(resolvedFocus, ['label', 'contributingEvidenceIds']) ||
        !text(resolvedFocus.label) ||
        !references(resolvedFocus.contributingEvidenceIds)))
  )
    return false;

  const caseIds = new Set<string>();
  const represented = new Set<string>();
  for (const [index, entry] of cases.entries()) {
    if (
      !isPlainRecord(entry) ||
      !hasExactlyKeys(entry, [
        'caseId',
        'title',
        'rank',
        'rationale',
        'whyNow',
        'readiness',
        'nextSteps',
        'prerequisites',
        'counterevidence',
        'recommendations',
        'resources',
        'evidenceIds',
        'rankingFactors',
        'questions',
        'contributingEvidenceIds',
        'savings',
      ])
    )
      return false;
    if (
      !isReportEntityId(entry.caseId) ||
      caseIds.has(entry.caseId) ||
      entry.rank !== index + 1 ||
      !text(entry.title) ||
      !text(entry.rationale) ||
      !text(entry.whyNow) ||
      (entry.readiness !== 'ready-for-review' && entry.readiness !== 'needs-a-decision') ||
      !textList(entry.nextSteps) ||
      !textList(entry.prerequisites) ||
      !textList(entry.counterevidence) ||
      !Array.isArray(entry.resources) ||
      !Array.from(entry.resources).every(resource => isResource(resource, scope)) ||
      !references(entry.contributingEvidenceIds) ||
      entry.contributingEvidenceIds.length === 0 ||
      !references(entry.evidenceIds) ||
      entry.evidenceIds.length === 0 ||
      !list(entry.recommendations, (item): item is RecommendationInvestigationOccurrenceV1 => isOccurrence(item, scope)) ||
      entry.recommendations.length + entry.resources.length === 0 ||
      !Array.isArray(entry.rankingFactors) ||
      !Array.isArray(entry.questions) ||
      !isSavings(entry.savings)
    )
      return false;
    const contributors = new Set(entry.contributingEvidenceIds);
    if (
      !entry.evidenceIds.every(id => contributors.has(id)) ||
      (entry.savings.status === 'available' && !entry.savings.evidenceIds.every(id => contributors.has(id))) ||
      !Array.from(entry.rankingFactors).every(
        factor =>
          isPlainRecord(factor) &&
          hasExactlyKeys(factor, ['factor', 'value', 'evidenceIds']) &&
          text(factor.factor) &&
          text(factor.value) &&
          references(factor.evidenceIds) &&
          (factor.value === 'unknown' || factor.evidenceIds.length > 0) &&
          factor.evidenceIds.every(id => contributors.has(id))
      ) ||
      !Array.from(entry.questions).every(
        question =>
          isPlainRecord(question) &&
          hasExactlyKeys(question, ['decision', 'resources', 'options', 'evidenceThatWouldChange']) &&
          text(question.decision) &&
          Array.isArray(question.resources) &&
          Array.from(question.resources).every(resource => isResource(resource, scope)) &&
          textList(question.options) &&
          text(question.evidenceThatWouldChange)
      )
    )
      return false;
    caseIds.add(entry.caseId);
    for (const item of entry.recommendations) represented.add(item.occurrenceId);
  }

  const excluded = new Set<string>();
  let investigated = represented.size;
  for (const entry of setAside) {
    if (
      !isPlainRecord(entry) ||
      !hasExactlyKeys(entry, ['recommendation', 'reason', 'investigated', 'contributingEvidenceIds'], ['representedByCaseId']) ||
      !isOccurrence(entry.recommendation, scope) ||
      !setAsideReasons.has(entry.reason) ||
      !references(entry.contributingEvidenceIds) ||
      typeof entry.investigated !== 'boolean' ||
      (entry.reason === 'represented-by-case' && entry.representedByCaseId === undefined) ||
      (entry.representedByCaseId !== undefined && (!isReportEntityId(entry.representedByCaseId) || !caseIds.has(entry.representedByCaseId))) ||
      represented.has(entry.recommendation.occurrenceId) ||
      excluded.has(entry.recommendation.occurrenceId)
    )
      return false;
    excluded.add(entry.recommendation.occurrenceId);
    if (entry.investigated) investigated++;
  }
  return (
    isCoverage(value.coverage, represented.size, excluded.size, investigated) &&
    Array.from(specialistCoverage).every(
      entry =>
        isPlainRecord(entry) &&
        hasExactlyKeys(entry, ['specialist', 'status']) &&
        specialists.has(entry.specialist) &&
        (entry.status === 'complete' || entry.status === 'limited' || entry.status === 'skipped' || entry.status === 'failed')
    )
  );
}
