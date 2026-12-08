import type { RecommendationCategory } from '../azure/recommendations';
import type { RecommendationSavingsUnavailableReason, ScenarioSavingsPotentialV2, SavingsEstimateAuthorityV2 } from '../azure/savings';
import type { CostSavingsSpendBasis } from '../azure/views';
import type { ArtifactObservedRange } from '../common/artifactEvidence';
import type { ArtifactProvider } from '../common/artifactGeneration';

export const RECOMMENDATION_INVESTIGATION_SCHEMA_VERSION = 1 as const;

/** Starting configuration for the pilot. The API and worker enforce their configured limits. */
export const RECOMMENDATION_INVESTIGATION_PILOT_LIMITS = {
  maxScopes: 10,
  maxBriefChars: 4000,
  maxCases: 5,
} as const;

export type RecommendationInvestigationCategory = Exclude<RecommendationCategory, RecommendationCategory.OperationalExcellenceAlternative>;

export interface RecommendationInvestigationScopeV1 {
  companyId: string;
  providerName: ArtifactProvider;
  providerScopeIds: string[];
}

/** The API binds company and requester from the route and authenticated request. */
export interface RecommendationInvestigationStartRequestV1 extends Omit<RecommendationInvestigationScopeV1, 'companyId'> {
  schemaVersion: 1;
  brief?: string;
}

export interface RecommendationInvestigationJobRequestedV1 {
  schemaVersion: 1;
  companyId: string;
  runId: string;
}

export type RecommendationInvestigationEvidenceScopeV1 = { kind: 'company' } | { kind: 'provider-scope'; providerScopeId: string };

/** Explicit disclosure classification from the evidence owner. Restricted evidence needs at least one requirement. */
export type RecommendationInvestigationSourceAccessV1 =
  | { kind: 'recommendations-scope' }
  | ({ kind: 'restricted' } & (
      | { recommendationCategories: [RecommendationInvestigationCategory, ...RecommendationInvestigationCategory[]]; accessRequirementIds: string[] }
      | { recommendationCategories: []; accessRequirementIds: [string, ...string[]] }
    ));

export interface RecommendationInvestigationEvidenceGrantV1 {
  scope: RecommendationInvestigationEvidenceScopeV1;
  capabilityId: string;
  access: RecommendationInvestigationSourceAccessV1;
}

/** Protected API-issued scope. The worker must check current authority and the revision before it commits. */
export interface RecommendationInvestigationExecutionV1 {
  schemaVersion: 1;
  runId: string;
  scope: RecommendationInvestigationScopeV1;
  authorityRevision: string;
  admittedAt: string;
  expiresAt: string;
  evidenceGrants: RecommendationInvestigationEvidenceGrantV1[];
}

/** Exact immutable result selected for reporting. The surrounding request binds the company. */
export interface RecommendationInvestigationResultRefV1 {
  runId: string;
  resultRevision: string;
}

export interface RecommendationInvestigationStartResponseV1 {
  schemaVersion: 1;
  runId: string;
  acceptedAt: string;
}

export type RecommendationInvestigationSpecialist = 'cost' | 'performance' | 'reliability' | 'security' | 'operations';

export interface RecommendationInvestigationSpecialistCoverageV1 {
  specialist: RecommendationInvestigationSpecialist;
  status: 'complete' | 'limited' | 'skipped' | 'failed';
}

/** API view for the requester. Raw transcripts and checkpoint data have no public fields. */
export type RecommendationInvestigationRunV1 = {
  schemaVersion: 1;
  runId: string;
  scope: RecommendationInvestigationScopeV1;
  admittedAt: string;
  brief?: string;
} & (
  | { status: 'queued' }
  | {
      status: 'running';
      stage: 'evidence' | 'specialists' | 'reconciliation';
      specialistCoverage?: RecommendationInvestigationSpecialistCoverageV1[];
    }
  | { status: 'completed' | 'partial'; result: RecommendationInvestigationResultRefV1; completedAt: string }
  | { status: 'failed' | 'cancelled'; reasonCode: string }
);

/** Evidence identities are logical locators. Resolve them through their owner under current authority. */
export interface RecommendationInvestigationEvidenceRefV1 {
  id: string;
  scope: RecommendationInvestigationEvidenceScopeV1;
  capabilityId: string;
  sourceId: string;
  version: { kind: 'generation' | 'revision'; id: string };
  locator: string;
  observation: { kind: 'instant'; observedAt: string } | { kind: 'window'; window: ArtifactObservedRange };
}

/** Store requirements with evidence, so derivation and publication can fail closed. */
export interface RecommendationInvestigationBoundEvidenceV1 extends RecommendationInvestigationEvidenceRefV1 {
  access: RecommendationInvestigationSourceAccessV1;
}

export interface RecommendationInvestigationDiscoveryRecordV1 {
  checkId: string;
  ruleVersion: string;
  category: RecommendationInvestigationCategory;
  resourceIds: string[];
  evidence: RecommendationInvestigationBoundEvidenceV1[];
  outcome: 'qualified' | 'not-qualified' | 'insufficient-evidence';
  missingEvidence: string[];
}

export interface RecommendationInvestigationDiscoveryArtifactV1 {
  schemaVersion: 1;
  companyId: string;
  providerName: ArtifactProvider;
  providerScopeId: string;
  /** Exact completed publication that contains the inputs to the checks. */
  sourceGenerationId: string;
  records: RecommendationInvestigationDiscoveryRecordV1[];
}

export interface RecommendationInvestigationOccurrenceV1 {
  occurrenceId: string;
  providerScopeId: string;
  recommendationId: string;
  category: RecommendationInvestigationCategory;
  resourceId?: string;
}

export interface RecommendationInvestigationResourceV1 {
  providerScopeId: string;
  resourceId: string;
}

export interface RecommendationInvestigationQuestionV1 {
  decision: string;
  resources: RecommendationInvestigationResourceV1[];
  options: string[];
  evidenceThatWouldChange: string;
}

export type RecommendationInvestigationSavingsV1 =
  | { status: 'unavailable'; reason: RecommendationSavingsUnavailableReason }
  | {
      status: 'available';
      basis: CostSavingsSpendBasis;
      estimateAuthority: SavingsEstimateAuthorityV2;
      baselineWindow: ArtifactObservedRange;
      /** Standalone monthly estimate. The baseline window describes the evidence for it. */
      scenario: ScenarioSavingsPotentialV2;
      evidenceIds: [string, ...string[]];
    };

export interface RecommendationInvestigationCaseV1 {
  caseId: string;
  title: string;
  rank: number;
  rationale: string;
  whyNow: string;
  readiness: 'ready-for-review' | 'needs-a-decision';
  nextSteps: string[];
  prerequisites: string[];
  counterevidence: string[];
  recommendations: RecommendationInvestigationOccurrenceV1[];
  resources: RecommendationInvestigationResourceV1[];
  evidenceIds: string[];
  rankingFactors: { factor: string; value: string; evidenceIds: string[] }[];
  questions: RecommendationInvestigationQuestionV1[];
  savings: RecommendationInvestigationSavingsV1;
}

export interface RecommendationInvestigationStoredCaseV1 extends RecommendationInvestigationCaseV1 {
  /** Complete input provenance for access checks, including uncited counterevidence and context that influenced the case. */
  contributingEvidenceIds: [string, ...string[]];
}

export type RecommendationInvestigationSetAsideReason =
  | 'represented-by-case'
  | 'non-production'
  | 'prerequisite'
  | 'not-worthwhile-now'
  | 'withheld'
  | 'outside-focus'
  | 'candidate-limit';

export interface RecommendationInvestigationSetAsideOccurrenceV1 {
  recommendation: RecommendationInvestigationOccurrenceV1;
  reason: RecommendationInvestigationSetAsideReason;
  investigated: boolean;
  contributingEvidenceIds: string[];
  /** A projection of a linked row inherits the linked case's access requirements. */
  representedByCaseId?: string;
}

export interface RecommendationInvestigationSetAsideGroupV1 {
  category: RecommendationInvestigationCategory;
  reason: RecommendationInvestigationSetAsideReason;
  occurrenceCount: number;
  /** API-issued link to the Recommendations view filtered to this group in the exact result revision. */
  recommendationsLink?: string;
  representedByCaseId?: string;
}

/** One page of set-aside group members visible under the reader's current Recommendations access. */
export interface RecommendationInvestigationSetAsideGroupMembersPage extends RecommendationInvestigationResultRefV1 {
  schemaVersion: 1;
  /** Opaque API-issued identity of the group within this result revision. */
  groupId: string;
  occurrences: RecommendationInvestigationOccurrenceV1[];
  /** Opaque cursor for the next page of this exact group. Omitted on the last page. */
  nextCursor?: string;
}

export interface RecommendationInvestigationCoverageV1 {
  status: 'complete' | 'partial' | 'unavailable';
  /** Counts relate to visible enumerated occurrences, with partial coverage indicated by status. */
  occurrences?: { enumerated: number; investigated: number; represented: number; setAside: number };
}

interface RecommendationInvestigationResultIdentityV1 extends RecommendationInvestigationResultRefV1 {
  schemaVersion: 1;
  scope: RecommendationInvestigationScopeV1;
  generatedAt: string;
  evidenceAsOf: string;
  policyVersion: string;
}

/** Company-owned, private storage shape. Resolve an authorized projection before serving any of it. */
export interface RecommendationInvestigationResultV1 extends RecommendationInvestigationResultIdentityV1 {
  engineVersion: string;
  resolvedFocus?: { label: string; contributingEvidenceIds: string[] };
  cases: RecommendationInvestigationStoredCaseV1[];
  evidence: RecommendationInvestigationBoundEvidenceV1[];
  setAside: RecommendationInvestigationSetAsideOccurrenceV1[];
  specialistCoverage: RecommendationInvestigationSpecialistCoverageV1[];
  coverage: RecommendationInvestigationCoverageV1;
}

/** Reader-specific view. The API recomputes ranks, set-aside groups and coverage after access checks. */
export interface RecommendationInvestigationResultProjectionV1 extends RecommendationInvestigationResultIdentityV1 {
  resolvedFocus?: string;
  cases: (RecommendationInvestigationCaseV1 & { contributingEvidenceIds?: never })[];
  evidence: (RecommendationInvestigationEvidenceRefV1 & { access?: never })[];
  setAside: RecommendationInvestigationSetAsideGroupV1[];
  coverage: RecommendationInvestigationCoverageV1;
}
