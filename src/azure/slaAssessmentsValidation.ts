import { isCount, isDateTime, isFiniteNumber, isRecord, isString, isStringArray } from '../common/validationHelpers';
import {
  SLA_ASSESSMENTS_SCHEMA_VERSION,
  SLA_ASSESSMENTS_SOURCE,
  SLA_ASSESSMENT_STATUSES,
  SLA_CONDITION_OPERATORS,
  SLA_MEASURE_KINDS,
  SLA_OPERATIONS,
  SLA_REDUNDANCY_SET_KINDS,
  type SlaAssessment,
  type SlaAssessmentsProjection,
  type SlaAvailabilitySummary,
  type SlaRedundancySet,
} from './slaAssessments';

const STATUSES = new Set<string>(SLA_ASSESSMENT_STATUSES);
const OPERATIONS = new Set<string>(SLA_OPERATIONS);
const SET_KINDS = new Set<string>(SLA_REDUNDANCY_SET_KINDS);
const OPERATORS = new Set<string>(SLA_CONDITION_OPERATORS);
const MEASURE_KINDS = new Set<string>(SLA_MEASURE_KINDS);

const isPercent = (value: unknown): value is number => isFiniteNumber(value) && value >= 0 && value <= 100;
const isNullablePercent = (value: unknown): boolean => value === null || isPercent(value);
const isOptionalString = (value: unknown): boolean => value === undefined || isString(value);
const isOptionalMeasureKind = (value: unknown): boolean => value === undefined || (isString(value) && MEASURE_KINDS.has(value));
const isOptionalArrayOf = (value: unknown, check: (item: unknown) => boolean): boolean =>
  value === undefined || (Array.isArray(value) && value.every(check));
const isScalar = (value: unknown): boolean => typeof value === 'string' || typeof value === 'boolean' || isFiniteNumber(value);
const isFactValue = (value: unknown): boolean =>
  typeof value === 'string' ||
  typeof value === 'boolean' ||
  isFiniteNumber(value) ||
  (Array.isArray(value) && value.every(item => typeof item === 'string'));
const isConditionValue = (value: unknown): boolean => isScalar(value) || (Array.isArray(value) && value.every(isScalar));

/** A percentage is claimed only for a met offer. */
const isClaimedPercent = (status: unknown, percent: unknown): boolean =>
  isNullablePercent(percent) && (percent === null || status === 'qualified' || status === 'group-dependent');

const normalizedId = (id: string): string => id.trim().toLowerCase().replace(/\/+$/, '');

const isOfferReference = (value: unknown): boolean =>
  isRecord(value) && isString(value.offerKey) && isPercent(value.percent) && isOptionalMeasureKind(value.measureKind);

const isFact = (value: unknown): boolean =>
  isRecord(value) &&
  isString(value.key) &&
  isFactValue(value.value) &&
  isRecord(value.source) &&
  typeof value.source.resourceId === 'string' &&
  isString(value.source.path) &&
  (value.observedAt === undefined || isDateTime(value.observedAt));

const isUnmetCondition = (value: unknown): boolean =>
  isRecord(value) &&
  isString(value.key) &&
  isString(value.operator) &&
  OPERATORS.has(value.operator) &&
  isConditionValue(value.value) &&
  isOptionalArrayOf(value.actual, isFactValue) &&
  (value.missing === undefined || value.missing === true);

const isUpgradePath = (value: unknown): boolean =>
  isOfferReference(value) && isRecord(value) && Array.isArray(value.unmet) && value.unmet.every(isUnmetCondition);

/** An absolute https URL with a host and no whitespace. */
const isHttpsUrl = (value: unknown): boolean => isString(value) && /^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#]\S*)?$/i.test(value);

const isRecoveryCommitment = (value: unknown): boolean =>
  isRecord(value) && isString(value.offerKey) && isString(value.metric) && isFiniteNumber(value.durationSeconds) && value.durationSeconds >= 0;

export const isSlaRedundancySet = (value: unknown): value is SlaRedundancySet =>
  isRecord(value) &&
  isString(value.id) &&
  isString(value.kind) &&
  SET_KINDS.has(value.kind) &&
  isStringArray(value.memberIds) &&
  isOptionalString(value.offerKey) &&
  (value.percent === undefined || isPercent(value.percent)) &&
  isOptionalMeasureKind(value.measureKind);

export const isSlaAssessment = (value: unknown): value is SlaAssessment =>
  isRecord(value) &&
  isString(value.resourceId) &&
  isString(value.resourceType) &&
  isOptionalString(value.serviceId) &&
  isString(value.status) &&
  STATUSES.has(value.status) &&
  isClaimedPercent(value.status, value.percent) &&
  isOptionalString(value.offerKey) &&
  isOptionalString(value.measures) &&
  isOptionalMeasureKind(value.measureKind) &&
  Array.isArray(value.facts) &&
  value.facts.every(isFact) &&
  (value.ownOffer === undefined || isOfferReference(value.ownOffer)) &&
  isOptionalArrayOf(
    value.operationOffers,
    offer => isOfferReference(offer) && isRecord(offer) && isString(offer.operation) && OPERATIONS.has(offer.operation)
  ) &&
  isOptionalArrayOf(value.uncoveredOperations, operation => isString(operation) && OPERATIONS.has(operation)) &&
  isOptionalArrayOf(value.componentOffers, offer => isOfferReference(offer) && isRecord(offer) && isString(offer.component)) &&
  isOptionalArrayOf(value.uncoveredComponents, isString) &&
  isOptionalString(value.redundancySetId) &&
  (value.upgradePath === undefined || isUpgradePath(value.upgradePath)) &&
  (value.ownUpgradePath === undefined || isUpgradePath(value.ownUpgradePath)) &&
  isOptionalArrayOf(value.recoveryCommitments, isRecoveryCommitment) &&
  isOptionalString(value.reason) &&
  (value.reasonSource === undefined || isHttpsUrl(value.reasonSource)) &&
  isOptionalArrayOf(value.notes, isString);

export const isSlaAvailabilitySummary = (value: unknown): value is SlaAvailabilitySummary =>
  isRecord(value) &&
  isString(value.status) &&
  STATUSES.has(value.status) &&
  isClaimedPercent(value.status, value.percent) &&
  isOptionalString(value.offerKey) &&
  isOptionalString(value.measures) &&
  isOptionalMeasureKind(value.measureKind) &&
  isOptionalString(value.redundancySetId) &&
  (value.groupPercent === undefined || isPercent(value.groupPercent)) &&
  (value.upgradePercent === undefined || isPercent(value.upgradePercent)) &&
  (value.partial === undefined || value.partial === true);

/**
 * Structural validation plus the cross-checks a reader relies on: one row per resource, summary counts that match the
 * rows, and redundancy set references that name a set the resource belongs to (or, for a scale set, the set it is).
 */
export const isSlaAssessmentsProjection = (value: unknown): value is SlaAssessmentsProjection => {
  if (
    !(
      isRecord(value) &&
      value.schemaVersion === SLA_ASSESSMENTS_SCHEMA_VERSION &&
      value.source === SLA_ASSESSMENTS_SOURCE &&
      isString(value.subscriptionId) &&
      isOptionalString(value.tenantId) &&
      isDateTime(value.generatedAt) &&
      isRecord(value.catalogue) &&
      isOptionalString(value.catalogue.title) &&
      isString(value.catalogue.edition) &&
      isString(value.catalogue.documentSha256) &&
      isRecord(value.summary) &&
      isCount(value.summary.assessed) &&
      isRecord(value.summary.byStatus) &&
      SLA_ASSESSMENT_STATUSES.every(status => isCount((value.summary as { byStatus: Record<string, unknown> }).byStatus[status])) &&
      Array.isArray(value.summary.unassessedTypes) &&
      value.summary.unassessedTypes.every(entry => isRecord(entry) && isString(entry.resourceType) && isCount(entry.count)) &&
      Array.isArray(value.assessments) &&
      value.assessments.every(isSlaAssessment) &&
      Array.isArray(value.redundancySets) &&
      value.redundancySets.every(isSlaRedundancySet) &&
      Array.isArray(value.issues) &&
      value.issues.every(
        issue =>
          isRecord(issue) &&
          (issue.severity === 'warning' || issue.severity === 'error') &&
          isOptionalString(issue.resourceId) &&
          isString(issue.code) &&
          isString(issue.message)
      )
    )
  ) {
    return false;
  }
  const projection = value as unknown as SlaAssessmentsProjection;
  if (projection.summary.assessed !== projection.assessments.length) return false;
  if (new Set(projection.assessments.map(assessment => normalizedId(assessment.resourceId))).size !== projection.assessments.length) {
    return false;
  }
  const counts = new Map<string, number>();
  for (const assessment of projection.assessments) counts.set(assessment.status, (counts.get(assessment.status) ?? 0) + 1);
  if (!SLA_ASSESSMENT_STATUSES.every(status => projection.summary.byStatus[status] === (counts.get(status) ?? 0))) return false;
  const sets = new Map(projection.redundancySets.map(set => [set.id, set]));
  if (sets.size !== projection.redundancySets.length) return false;
  return projection.assessments.every(assessment => {
    if (assessment.redundancySetId === undefined) return true;
    const set = sets.get(assessment.redundancySetId);
    if (!set) return false;
    const resourceId = normalizedId(assessment.resourceId);
    return normalizedId(set.id) === resourceId || set.memberIds.some(memberId => normalizedId(memberId) === resourceId);
  });
};
