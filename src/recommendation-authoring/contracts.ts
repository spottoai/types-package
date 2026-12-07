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

type RecommendationAuthoringTagCheck = 'missingOrEmpty' | 'populated';

/** Versioned Azure grammar and curated editor suggestions. Validation is authoritative for the query. */
export interface RecommendationAuthoringDetectorSchema {
  provider: 'azure';
  validatorVersion: string;
  resourceTypes: { type: string; displayName: string }[];
  /** Values are suggestions. When omitted, the editor can accept a location literal. */
  locations: { supported: false } | { supported: true; values?: string[] };
  /** Comparisons supported for resource type and location. */
  comparisonOperators: ('==' | '!=' | '=~' | '!~')[];
  tagOperators: { check: RecommendationAuthoringTagCheck; description: string }[];
  fields: { path: string; type: string; description: string; absenceRule: string }[];
  limits: { maxQueryLength: number; maxPredicates: number; maxLiteralLength: number };
  canonicalSuffix: string;
}

/** Presentation state for the saved draft. The detector query is the execution input. */
export type RecommendationAuthoringEditorState =
  | {
      mode: 'guided';
      conditions: {
        resourceType: string;
        /** One location filter. The validator combines filters with AND. */
        location?: string;
        tags?: { key: string; check: RecommendationAuthoringTagCheck }[];
      };
    }
  | { mode: 'query' };

export interface RecommendationAuthoringDraftRequest extends RecommendationAuthoringDefinition {
  /** Omit when saving a manual or imported definition in query mode. */
  editor?: RecommendationAuthoringEditorState;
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
  category: RecommendationCategory;
  updatedAt: string;
  /** Stable author user ID. */
  updatedBy: string;
  /** Compares the draft and published definition digests. */
  hasUnpublishedChanges: boolean;
  /** Time the current publication revision was published. Absent before the first publication. */
  publishedAt?: string;
  /** Counts of eligible subscriptions by evaluation state, within the caller's access. */
  evaluationSummary?: Record<RecommendationAuthoringEvaluationStatus['state'], number>;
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

export type RecommendationAuthoringDraftValidation = RecommendationAuthoringValidation | { outcome: 'pending' } | { outcome: 'unavailable' };

export interface RecommendationAuthoringDraftResponse {
  recommendationId: string;
  revisionId: string;
  /** Draft writes queue validation. The public draft read returns the same revision with diagnostics once available. */
  validation: RecommendationAuthoringDraftValidation;
}

export interface RecommendationAuthoringDraftDetail extends RecommendationAuthoringDraftResponse {
  definition: RecommendationAuthoringDefinition;
  /** Defaults to query mode for a definition saved without editor state. */
  editor: RecommendationAuthoringEditorState;
}

export type RecommendationAuthoringRevisionSummary = {
  revisionId: string;
  createdAt: string;
  /** Stable author user ID. */
  createdBy: string;
  /** Available after successful detector validation. */
  detectorDigest?: string;
  validation: { outcome: RecommendationAuthoringDraftValidation['outcome'] };
} & (
  | { kind: 'draft'; isActive: false }
  | {
      kind: 'published';
      /** Whether the current publication record selects this revision. */
      isActive: boolean;
      publishedAt: string;
      /** Stable publisher user ID. */
      publishedBy: string;
      scope: RecommendationAuthoringPublicationScope;
    }
);

export interface RecommendationAuthoringRevisionPage {
  /** Newest first. */
  revisions: RecommendationAuthoringRevisionSummary[];
  continuationToken?: string;
}

/** Source access is required to read an immutable revision's definition. */
export type RecommendationAuthoringRevisionDetail = RecommendationAuthoringRevisionSummary & {
  definition: RecommendationAuthoringDefinition;
  editor: RecommendationAuthoringEditorState;
};

export interface RecommendationAuthoringDraftProposal {
  definition: RecommendationAuthoringDefinition;
  assumptions: string[];
  suggestedCases: { outcome: 'matched' | 'excluded'; description: string }[];
}

export interface RecommendationAuthoringProposalRequest {
  message: string;
  conversation?: { role: 'user' | 'assistant'; content: string }[];
}

export interface RecommendationAuthoringProposalRefinementRequest extends RecommendationAuthoringProposalRequest {
  baseRevisionId: string;
  /** Uses sanitized diagnostics from an authorized preview of this rule. */
  previewId?: string;
}

export type RecommendationAuthoringProposalResponse =
  | {
      kind: 'proposal';
      baseRevisionId?: string;
      proposal: RecommendationAuthoringDraftProposal;
      editor?: RecommendationAuthoringEditorState;
      validation: RecommendationAuthoringValidation;
      message: string;
    }
  | { kind: 'suggestions'; message: string; options: { title: string; summary: string }[] }
  | { kind: 'unsupported'; message: string }
  | { kind: 'clarification'; message: string };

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
