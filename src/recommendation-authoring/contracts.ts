import type { RecommendationCategory } from '../azure/recommendations';

export const RECOMMENDATION_AUTHORING_FEATURE_SET_KEY = 'recommendation_authoring';
export const RECOMMENDATION_AUTHORING_PUBLICATION_FEATURE_KEY = 'recommendation_authoring_publication';

export interface AuthoredRecommendationGuidance {
  title: string;
  category: RecommendationCategory;
  description: string;
  guidance: string;
  conditionExplanation: string;
}

/** Portable content. The API assigns company ownership, IDs and publication state. */
export interface RecommendationAuthoringDefinition {
  recommendation: AuthoredRecommendationGuidance;
  detector: {
    provider: 'azure';
    query: string;
  };
}

export type RecommendationAuthoringPublicationScope =
  | { kind: 'companyOnly' }
  | { kind: 'companyAndDescendants' }
  | { kind: 'selectedDescendantOnly'; receivingCompanyId: string };

export type RecommendationAuthoringPublicationState = 'draft' | 'active' | 'paused' | 'withdrawn';

export type RecommendationAuthoringPublication =
  | { state: 'draft' }
  | {
      state: Exclude<RecommendationAuthoringPublicationState, 'draft'>;
      revisionId: string;
      detectorActivation: string;
      scope: RecommendationAuthoringPublicationScope;
    };

export interface RecommendationAuthoringLibraryEntry {
  recommendationId: string;
  authoringCompanyId: string;
  title: string;
  draftRevisionId?: string;
  publication: RecommendationAuthoringPublication;
  canReadSource: boolean;
}

export interface RecommendationAuthoringLibraryPage {
  rules: RecommendationAuthoringLibraryEntry[];
  continuationToken?: string;
}

export interface RecommendationAuthoringTargets {
  publicationScopes: RecommendationAuthoringPublicationScope[];
  previewTargets: {
    receivingCompanyId: string;
    companyName: string;
    subscriptionId: string;
    subscriptionName: string;
  }[];
  continuationToken?: string;
}

export type RecommendationAuthoringPublicationRequest =
  | {
      action: 'publish' | 'revert' | 'changeScope';
      revisionId: string;
      scope: RecommendationAuthoringPublicationScope;
      previewReceiptId: string;
      confirmEmpty?: true;
      /** Required by the API when publishing a changed detector under a new or existing policy ID. */
      identityDecision?: 'preserve' | 'new';
    }
  | { action: 'pause' | 'resume' | 'withdraw' };

export interface RecommendationAuthoringPreviewRequest {
  /** Selects a saved draft version or an immutable published revision for testing. */
  revisionId: string;
  receivingCompanyId: string;
  subscriptionId: string;
  knownResourceIds?: string[];
}

export interface RecommendationAuthoringDiagnostic {
  code: string;
  message: string;
  line?: number;
  column?: number;
}

export type RecommendationAuthoringValidation =
  | { outcome: 'valid'; validatorVersion: string; detectorDigest: string }
  | { outcome: 'invalid'; validatorVersion: string; diagnostics: RecommendationAuthoringDiagnostic[] };

export interface RecommendationAuthoringDraftResponse {
  recommendationId: string;
  revisionId: string;
  validation: RecommendationAuthoringValidation;
}

export interface RecommendationAuthoringDraftProposal {
  definition: RecommendationAuthoringDefinition;
  assumptions: string[];
  suggestedCases: { outcome: 'matched' | 'excluded'; description: string }[];
}

export type RecommendationAuthoringResourceOutcome = 'matched' | 'excluded' | 'unverifiable';

export interface RecommendationAuthoringResourceTest {
  resourceId: string;
  outcome: RecommendationAuthoringResourceOutcome;
}

export interface RecommendationAuthoringPreviewReceipt {
  receiptId: string;
  expiresAt: string;
}

export type RecommendationAuthoringIncompleteReason =
  | 'awaitingInventory'
  | 'coverageUnverified'
  | 'providerBudgetExhausted'
  | 'throttled'
  | 'timedOut'
  | 'invalidResourceIdentity';

type VerifiedPreviewObservation = {
  observedAt: string;
  knownResourceTests: RecommendationAuthoringResourceTest[];
};

type VerifiedPreviewOutcome =
  | (VerifiedPreviewObservation & {
      kind: 'verifiedMatches';
      resourceIds: [string, ...string[]];
      /** When displayTruncated is true, this count is a lower bound. */
      verifiedMatchCount: number;
      displayTruncated: boolean;
    })
  | (VerifiedPreviewObservation & { kind: 'completeEmpty'; verifiedMatchCount: 0 });

type UnverifiedPreviewOutcome =
  | { kind: 'invalid'; diagnostics: RecommendationAuthoringDiagnostic[] }
  | {
      kind: 'incomplete';
      reason: RecommendationAuthoringIncompleteReason;
      observedAt?: string;
      verifiedResourceIds?: string[];
      knownResourceTests?: RecommendationAuthoringResourceTest[];
    }
  | { kind: 'unavailable' | 'failed'; reasonCode: string };

export type RecommendationAuthoringPreviewOutcome =
  | (VerifiedPreviewOutcome & { receipt?: RecommendationAuthoringPreviewReceipt })
  | UnverifiedPreviewOutcome;

export type RecommendationAuthoringPreview = {
  previewId: string;
  receivingCompanyId: string;
  subscriptionId: string;
  revisionId: string;
} & ({ progress: 'queued' | 'running' } | { progress: 'finished'; outcome: RecommendationAuthoringPreviewOutcome });

export type RecommendationAuthoringEvaluationStatus =
  | { state: 'pending' }
  | { state: 'current'; observedAt: string }
  | { state: 'stale'; observedAt: string; reasonCode: string }
  | { state: 'failed'; reasonCode: string };

/** An authorized operational read carries the displayed content and evidence, with no query or library access. */
export interface RecommendationAuthoringProjection {
  recommendationId: string;
  authoringCompanyId: string;
  receivingCompanyId: string;
  subscriptionId: string;
  recommendation: AuthoredRecommendationGuidance;
  evaluation: RecommendationAuthoringEvaluationStatus;
}

/** Queue redelivery resolves the same admitted job through its API-issued reference. */
export interface RecommendationAuthoringWorkRequested {
  workId: string;
}

interface RecommendationAuthoringAdmittedWork extends RecommendationAuthoringWorkRequested {
  recommendationId: string;
  authoringCompanyId: string;
  receivingCompanyId: string;
  subscriptionId: string;
  registrationId: string;
  registrationVersion: string;
  revisionId: string;
  validatorVersion: string;
  detectorDigest: string;
}

/** The server pins the exact tested definition, including unpublished drafts. */
export interface RecommendationAuthoringPreviewBinding extends RecommendationAuthoringAdmittedWork {
  kind: 'preview';
  definitionDigest: string;
  knownResourceIds?: string[];
}

/** Opening a connection still requires current service authorization. */
export interface RecommendationAuthoringEvaluationBinding extends RecommendationAuthoringAdmittedWork {
  kind: 'evaluation';
  detectorActivation: string;
  eligibilityGeneration: string;
  requestOrder: number;
}

export type RecommendationAuthoringWorkBinding = RecommendationAuthoringPreviewBinding | RecommendationAuthoringEvaluationBinding;

/** The API issues the receipt after projecting and authorizing the worker's observations. */
export interface RecommendationAuthoringPreviewReport extends RecommendationAuthoringWorkRequested {
  definitionDigest: string;
  validatorVersion: string;
  detectorDigest: string;
  outcome: (VerifiedPreviewOutcome | UnverifiedPreviewOutcome) & { receipt?: never };
}

/** Complete results use a staged, private payload reference, including a complete zero. */
export type RecommendationAuthoringEvaluationReport = RecommendationAuthoringWorkRequested &
  (
    | { outcome: 'complete'; observedAt: string; stagedResultId: string; matchCount: number }
    | { outcome: 'incomplete' | 'unavailable' | 'failed'; reasonCode: string }
  );
