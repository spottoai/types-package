/**
 * Availability SLA assessments: the financially backed uptime offer each resource qualifies for, decided from its
 * configuration against the provider's published SLA catalogue. Published by the provider engine per subscription as
 * `azure-portal/subscriptions/{id}/sla-assessments.json`; served by the API; shown on resource detail, the backups page,
 * relationship graph nodes and availability model composites.
 *
 * Spec: `specs/protection/availability-sla/availability-sla-types-package.md`
 * (parent: core `specs/protection/availability-sla/availability-sla.md`).
 *
 * Additive: consumers tolerate unknown fields. A percentage is never present unless the catalogue offer was met; a
 * missing deciding fact yields `unknown`, never the best offer.
 */
export const SLA_ASSESSMENTS_SCHEMA_VERSION = 1 as const;
export const SLA_ASSESSMENTS_SOURCE = 'AzureSlaAssessments' as const;
export const SLA_ASSESSMENTS_PORTAL_FILE = 'sla-assessments.json' as const;

/** Composite SLAs express allowed downtime over a 730-hour month. */
export const SLA_HOURS_PER_MONTH = 730 as const;

export const SLA_ASSESSMENT_STATUSES = ['qualified', 'group-dependent', 'no-financial-sla', 'unknown', 'unmapped'] as const;
/**
 * - `qualified`: the facts meet an offer's conditions; the highest such offer applies.
 * - `group-dependent`: a higher offer depends on other resources; `percent` is the offer the resource earns alone and
 *   the redundancy set carries the group offer.
 * - `no-financial-sla`: the configuration has no financially backed offer (for example a free or developer tier).
 * - `unknown`: a fact that decides the offer is missing or stale; no percentage is claimed.
 * - `unmapped`: the resource type has a reviewed decision not to map it to a catalogue service (`reason` says why).
 */
export type SlaAssessmentStatus = (typeof SLA_ASSESSMENT_STATUSES)[number];

export const SLA_OPERATIONS = ['read', 'write'] as const;
export type SlaOperation = (typeof SLA_OPERATIONS)[number];

export const SLA_REDUNDANCY_SET_KINDS = ['availabilitySet', 'dedicatedHostGroup', 'scaleSet', 'zones'] as const;
export type SlaRedundancySetKind = (typeof SLA_REDUNDANCY_SET_KINDS)[number];

/**
 * How an offer's percentage is measured, from the published definition:
 * - `time`: the share of minutes the service is available (Maximum Available Minutes less Downtime), so the percentage
 *   converts to allowed downtime;
 * - `requests`: the share of requests, transactions, executions or jobs that succeed; it says nothing about how long the
 *   service may be down;
 * - `mixed`: one offer combines both.
 */
export const SLA_MEASURE_KINDS = ['time', 'requests', 'mixed'] as const;
export type SlaMeasureKind = (typeof SLA_MEASURE_KINDS)[number];

export const SLA_CONDITION_OPERATORS = ['eq', 'ne', 'in', 'notIn', 'gte', 'lte', 'contains', 'regex', 'exists'] as const;
export type SlaConditionOperator = (typeof SLA_CONDITION_OPERATORS)[number];

export type SlaFactValue = string | number | boolean | string[];
export type SlaConditionValue = string | number | boolean | Array<string | number | boolean>;

/** Where a fact was read: the resource it came from and the property path or expression. */
export interface SlaFactSource {
  resourceId: string;
  path: string;
}

/** One configuration fact in the catalogue condition vocabulary; a key may repeat (one `diskType` per disk). */
export interface SlaFact {
  key: string;
  value: SlaFactValue;
  source: SlaFactSource;
  observedAt?: string;
}

export interface SlaOfferReference {
  /** Stable, reviewed offer key, for example `virtual-machines/single/premium`. */
  offerKey: string;
  percent: number;
  /** How this offer's percentage is measured; absent from engines that predate it. */
  measureKind?: SlaMeasureKind;
}

/** The offer for one operation of an operation-dependent service (for example storage reads and writes). */
export interface SlaOperationOffer extends SlaOfferReference {
  operation: SlaOperation;
}

/** The offer for one separately published component of a resource (for example an AKS Automatic cluster's API server). */
export interface SlaComponentOffer extends SlaOfferReference {
  component: string;
}

/** A condition of a higher offer that the resource does not meet, or cannot be shown to meet. */
export interface SlaUnmetCondition {
  key: string;
  operator: SlaConditionOperator;
  value: SlaConditionValue;
  /** The resource's current values for the key; absent when the fact is missing. */
  actual?: SlaFactValue[];
  missing?: true;
}

/** The next higher offer and what the resource would need to change to earn it. Not a recommendation by itself. */
export interface SlaUpgradePath extends SlaOfferReference {
  unmet: SlaUnmetCondition[];
}

/** Resources that together earn (or could earn) a group offer, proven from native membership, never names or tags. */
export interface SlaRedundancySet {
  id: string;
  kind: SlaRedundancySetKind;
  memberIds: string[];
  /** Present only when the set earns the group offer. */
  offerKey?: string;
  percent?: number;
  /** How the group offer's percentage is measured. */
  measureKind?: SlaMeasureKind;
}

/** A provider recovery commitment (RTO or RPO). Separate from uptime; never folded into `percent`. */
export interface SlaRecoveryCommitment {
  offerKey: string;
  /** For example `Recovery Time Objective`. */
  metric: string;
  durationSeconds: number;
}

export interface SlaAssessment {
  /** The ARM resource id, lowercase (as are redundancy set ids and member ids), so readers can join on it directly. */
  resourceId: string;
  /** Lowercase ARM type, for example `microsoft.compute/virtualmachines`. */
  resourceType: string;
  /** Catalogue service id, for example `virtual-machines`; absent for `unmapped`. */
  serviceId?: string;
  status: SlaAssessmentStatus;
  /** The headline uptime percentage, or null when none can be claimed. */
  percent: number | null;
  offerKey?: string;
  /** What the SLA measures, for example API-server availability only. */
  measures?: string;
  /** How the headline offer's percentage is measured; absent from engines that predate it. */
  measureKind?: SlaMeasureKind;
  facts: SlaFact[];
  /** The offer the resource earns on its own when a redundancy set decides the headline. */
  ownOffer?: SlaOfferReference;
  /** Per-operation offers; the headline is the lowest. */
  operationOffers?: SlaOperationOffer[];
  /** Operations with no published offer for this configuration; the headline never covers them. */
  uncoveredOperations?: SlaOperation[];
  /** Per-component offers; the headline is the lowest. */
  componentOffers?: SlaComponentOffer[];
  /** Components with no published offer for this configuration; the headline never covers them. */
  uncoveredComponents?: string[];
  /** The redundancy set (in `SlaAssessmentsProjection.redundancySets`) the resource belongs to. */
  redundancySetId?: string;
  /** The next higher offer; for `group-dependent`, the closest group offer. */
  upgradePath?: SlaUpgradePath;
  /**
   * Only on `group-dependent`: the next higher offer the resource can earn on its own, without the other members of its
   * redundancy set (for example Premium SSD for a single VM). `upgradePath` stays the group offer.
   */
  ownUpgradePath?: SlaUpgradePath;
  recoveryCommitments?: SlaRecoveryCommitment[];
  /** Why no percentage is claimed, or what decided the status. Plain prose, never a URL. */
  reason?: string;
  /** An https link to the provider page that supports `reason`, shown as a source link. */
  reasonSource?: string;
  notes?: string[];
}

/** The catalogue edition the assessments were made against. */
export interface SlaCatalogueReference {
  /** Source document title, for example `Service Level Agreements for Online Services`. */
  title?: string;
  /** Edition, for example `December 2026`. */
  edition: string;
  documentSha256: string;
}

/** Resources of a type with no catalogue mapping at all; they are counted here, not listed as assessments. */
export interface SlaUnassessedType {
  resourceType: string;
  count: number;
}

export interface SlaAssessmentsSummary {
  /** Number of entries in `assessments`. */
  assessed: number;
  byStatus: Record<SlaAssessmentStatus, number>;
  unassessedTypes: SlaUnassessedType[];
}

export interface SlaAssessmentsIssue {
  severity: 'warning' | 'error';
  resourceId?: string;
  code: string;
  message: string;
}

export interface SlaAssessmentsProjection {
  schemaVersion: typeof SLA_ASSESSMENTS_SCHEMA_VERSION;
  source: typeof SLA_ASSESSMENTS_SOURCE;
  subscriptionId: string;
  tenantId?: string;
  generatedAt: string;
  catalogue: SlaCatalogueReference;
  summary: SlaAssessmentsSummary;
  /** Every resource of a mapped type or of a type with a reviewed unmapped decision. */
  assessments: SlaAssessment[];
  redundancySets: SlaRedundancySet[];
  issues: SlaAssessmentsIssue[];
}

/**
 * The compact SLA view one resource carries on other surfaces: relationship graph nodes, backups page rows and resource
 * lists. Built from the full assessment with `toSlaAvailabilitySummary`, so every surface shows the same values.
 */
export interface SlaAvailabilitySummary {
  status: SlaAssessmentStatus;
  /** The headline percentage, or null when none can be claimed. */
  percent: number | null;
  offerKey?: string;
  measures?: string;
  /** How the headline offer's percentage is measured. */
  measureKind?: SlaMeasureKind;
  /** Present when the resource belongs to a proven redundancy set. */
  redundancySetId?: string;
  /** The set's group offer, when the set earns one and it covers this resource (a member outside it keeps its own offer). */
  groupPercent?: number;
  /** The next higher offer's percentage, when one exists. */
  upgradePercent?: number;
  /** True when operations or components without a published offer keep the headline from covering the whole resource. */
  partial?: true;
}

/** Projects a full assessment to the compact summary used on graph nodes and page rows. */
export function toSlaAvailabilitySummary(assessment: SlaAssessment, redundancySets: readonly SlaRedundancySet[] = []): SlaAvailabilitySummary {
  const set = assessment.redundancySetId ? redundancySets.find(candidate => candidate.id === assessment.redundancySetId) : undefined;
  const partial = (assessment.uncoveredOperations?.length ?? 0) > 0 || (assessment.uncoveredComponents?.length ?? 0) > 0;
  return {
    status: assessment.status,
    percent: assessment.percent,
    ...(assessment.offerKey ? { offerKey: assessment.offerKey } : {}),
    ...(assessment.measures ? { measures: assessment.measures } : {}),
    ...(assessment.measureKind ? { measureKind: assessment.measureKind } : {}),
    ...(assessment.redundancySetId ? { redundancySetId: assessment.redundancySetId } : {}),
    ...(set?.percent !== undefined && set.offerKey === assessment.offerKey ? { groupPercent: set.percent } : {}),
    ...(assessment.upgradePath ? { upgradePercent: assessment.upgradePath.percent } : {}),
    ...(partial ? { partial: true as const } : {}),
  };
}

/** Downtime a monthly uptime percentage allows, in minutes over a 730-hour month. Use only when {@link isTimeBasedSlaMeasure}. */
export function slaAllowedDowntimeMinutesPerMonth(percent: number): number {
  return ((100 - percent) / 100) * SLA_HOURS_PER_MONTH * 60;
}

/** Fallback for offers without `measureKind`: measures counted in failed requests, transactions or deliveries, or in events. */
const SLA_NOT_TIME_MEASURE =
  /success|transaction|request|response|deliver|failover|mitigation|minutes|calls|token|operations|messages|starts|sign-in/i;
/** Measures of the time a service is reachable or running. */
const SLA_TIME_MEASURE = /connectivity|availability|uptime/i;

/** An offer, assessment or summary that says what its SLA measures. */
export type SlaMeasured = { measures?: string; measureKind?: SlaMeasureKind };

/**
 * Whether an offer's percentage is a share of time the service is available, so it converts to allowed downtime. The
 * offer's `measureKind` decides: only `time` qualifies. A share of failed requests or transactions (storage, Cosmos DB)
 * says nothing about how long a service may be down. Without `measureKind` (an engine that predates it, or a bare
 * `measures` string) the free-text `measures` is read cautiously: missing or unrecognised measures get no downtime.
 */
export function isTimeBasedSlaMeasure(offer: string | SlaMeasured | undefined): boolean {
  if (offer !== undefined && typeof offer === 'object' && offer.measureKind !== undefined) return offer.measureKind === 'time';
  const measures = typeof offer === 'string' ? offer : offer?.measures;
  return typeof measures === 'string' && !SLA_NOT_TIME_MEASURE.test(measures) && SLA_TIME_MEASURE.test(measures);
}
