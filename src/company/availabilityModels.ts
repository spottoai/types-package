import type { ProviderName } from '../common/provider';
import type { SlaAssessmentStatus } from '../azure/slaAssessments';

/**
 * Availability models: a named, company-scoped description of an application as paths of steps, used to compute
 * composite SLAs. A model is its own object: it is not a Space and does not copy estate ontology membership; it may
 * name an estate ontology workload as its subject. Composites are computed on read by the shared composition function
 * from the latest SLA assessments, so every surface shows the same result.
 *
 * Spec: `specs/protection/availability-sla/availability-sla-types-package.md`
 * (parent: core `specs/protection/availability-sla/availability-sla.md`).
 */
export const AVAILABILITY_MODEL_SCHEMA_VERSION = 1 as const;

/** Bounds the API enforces on a model. */
export const AVAILABILITY_MODEL_LIMITS = {
  nameLength: 120,
  descriptionLength: 2000,
  paths: 20,
  stepsPerPath: 50,
  membersPerGroup: 20,
  noteLength: 500,
} as const;

/** One resource in a model, with the provider scope that authorizes reading its assessment. */
export interface AvailabilityResourceMember {
  providerName: ProviderName;
  /** Provider scope id: the Azure subscription id or the AWS account id. */
  scopeId: string;
  resourceId: string;
  /** Display label; the resource name is used when absent. */
  label?: string;
}

export interface AvailabilityResourceStep {
  kind: 'resource';
  /** Stable within the path. */
  stepId: string;
  member: AvailabilityResourceMember;
}

/**
 * Resources in parallel: the step is available while any member is (`1 − Π(1 − aᵢ)`). `native` groups are proven by
 * provider evidence (a redundancy set); `stated` groups are the user's own statement and are labelled as such.
 */
export interface AvailabilityRedundancyGroupStep {
  kind: 'redundancyGroup';
  stepId: string;
  name: string;
  basis: 'native' | 'stated';
  /** The provider redundancy set that proves a `native` group. */
  redundancySetId?: string;
  members: AvailabilityResourceMember[];
  note?: string;
}

/** A dependency outside the estate (for example a payment gateway) with a stated SLA, or none. */
export interface AvailabilityExternalStep {
  kind: 'external';
  stepId: string;
  name: string;
  /** The stated uptime percentage, or null when the dependency has none. */
  percent: number | null;
  /** Where the stated SLA comes from, for example a contract or status page. */
  sourceNote: string;
}

export type AvailabilityStep = AvailabilityResourceStep | AvailabilityRedundancyGroupStep | AvailabilityExternalStep;

/** An ordered list of steps in series, for example "Customer portal" or "Document upload". */
export interface AvailabilityPath {
  pathId: string;
  name: string;
  description?: string;
  steps: AvailabilityStep[];
}

/** The editable fields of a model: the create and update request body. */
export interface AvailabilityModelInput {
  name: string;
  description?: string;
  /** An estate ontology workload the model describes. */
  workloadId?: string;
  paths: AvailabilityPath[];
}

export interface AvailabilityModel extends AvailabilityModelInput {
  schemaVersion: typeof AVAILABILITY_MODEL_SCHEMA_VERSION;
  modelId: string;
  companyId: string;
  /** Increases on every update; an update names the revision it replaces. */
  revision: number;
  createdAt: string;
  createdByUserId?: string;
  createdByDisplayName?: string;
  updatedAt: string;
  updatedByUserId?: string;
  updatedByDisplayName?: string;
}

export type AvailabilityModelSummary = Pick<
  AvailabilityModel,
  'modelId' | 'companyId' | 'name' | 'description' | 'workloadId' | 'revision' | 'updatedAt'
> & { pathCount: number };

/**
 * Why a step contributes no known percentage:
 * - `noSla`: an assessment of `no-financial-sla`, or an external dependency with no stated SLA;
 * - `unknown` / `unmapped`: the assessment status;
 * - `notAssessed`: no current assessment exists for the resource (deleted, or no longer collected);
 * - `unauthorized`: the caller cannot read the member's scope. The path composite is then unavailable, never computed
 *   without the member.
 */
export type AvailabilityGapReason = 'noSla' | 'unknown' | 'unmapped' | 'notAssessed' | 'unauthorized';

export interface AvailabilityMemberResult {
  resourceId: string;
  percent: number | null;
  status?: SlaAssessmentStatus;
  offerKey?: string;
  gap?: AvailabilityGapReason;
}

export interface AvailabilityStepResult {
  stepId: string;
  kind: AvailabilityStep['kind'];
  /** The step's availability: the member's percentage, the parallel combination, or the stated percentage. */
  percent: number | null;
  /** Members of resource and redundancy group steps. */
  members?: AvailabilityMemberResult[];
  /** Present when the step contributes no known percentage. */
  gap?: AvailabilityGapReason;
  /** True for a `stated` redundancy group, whose parallel combination rests on the user's statement. */
  stated?: true;
}

/** The assessment artifacts a composite read used, so a result can name the generation it reflects. */
export interface AvailabilityAssessmentGeneration {
  providerName: ProviderName;
  scopeId: string;
  generatedAt: string;
}

/**
 * The composite SLA of a path or a graph selection: components in series multiply; redundancy groups combine in
 * parallel. When any step has a gap the composite is incomplete and `percent` is the product of the known steps, an
 * upper bound. A composite is a contractual floor under worst-case assumptions, not a prediction of measured
 * availability.
 */
export interface AvailabilityCompositeResult {
  /** The composite percentage; an upper bound when `complete` is false; null when unavailable. */
  percent: number | null;
  complete: boolean;
  /** Present when no composite can be shown, for example a member the caller cannot read. */
  unavailableReason?: 'unauthorized';
  /** Downtime `percent` allows in a 730-hour month; null with `percent`. */
  allowedDowntimeMinutesPerMonth: number | null;
  steps: AvailabilityStepResult[];
  /** Steps with a gap, in path order. */
  gapStepIds: string[];
  assessmentGenerations: AvailabilityAssessmentGeneration[];
}

export interface AvailabilityPathComposite extends AvailabilityCompositeResult {
  pathId: string;
}

/** A model with its path composites, as the API returns it on read. */
export interface AvailabilityModelWithComposites extends AvailabilityModel {
  composites: AvailabilityPathComposite[];
  computedAt: string;
}
