import type { RecommendationCategory } from '../azure/recommendations';

export const RECOMMENDATION_AUTHORING_FEATURE_SET_KEY = 'recommendation_authoring';
export const RECOMMENDATION_AUTHORING_PUBLICATION_FEATURE_KEY = 'recommendation_authoring_publication';

type AuthoredRecommendationAssessmentLevel = 'High' | 'Medium' | 'Low';

export interface AuthoredRecommendationGuidance {
  title: string;
  category: RecommendationCategory;
  description: string;
  guidance: string;
  conditionExplanation: string;
  subCategory?: string;
  headline?: string;
  plainSummary?: string;
  impact?: AuthoredRecommendationAssessmentLevel;
  impactReason?: string;
  effort?: AuthoredRecommendationAssessmentLevel;
  effortHours?: number;
  effortReason?: string;
  risk?: AuthoredRecommendationAssessmentLevel;
  riskReason?: string;
  potentialBenefits?: string;
  /** The role responsible for reviewing or acting on the recommendation. */
  businessOwner?: string;
  keyConstraint?: string;
  quickSteps?: string[];
  considerations?: string[];
  /** Official or author-provided references validated as HTTPS URLs on save. */
  links?: { name: string; url: string }[];
}

/** Portable content. The API assigns company ownership, IDs and publication state. */
export interface RecommendationAuthoringDefinition {
  recommendation: AuthoredRecommendationGuidance;
  detector: {
    provider: 'azure';
    query: string;
  };
}

/** Versioned Azure query limits and complete rule examples for the editor. */
export interface RecommendationAuthoringDetectorSchema {
  provider: 'azure';
  validatorVersion: string;
  limits: { maxQueryLength: number };
  commonResourceFields?: string[];
  examples?: { title: string; description: string; query: string; recommendation?: AuthoredRecommendationGuidance }[];
}

/** Presentation state for the saved draft. The detector query is the execution input. */
export type RecommendationAuthoringEditorState = {
  mode: 'query';
  /** Last accepted Describe prompt, up to 2,000 characters. Excluded from definition and detector digests. */
  prompt?: string;
};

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
  sourceAccessPolicy?: 'librarySourceGrant';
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

export interface RecommendationAuthoringProposalSnapshot {
  /** The author's description, from 1 to 2,000 characters. */
  message: string;
  /** The definition in the editor at submission time, including unsaved edits. */
  current?: RecommendationAuthoringDefinition;
}

export interface RecommendationAuthoringProposalRequest extends RecommendationAuthoringProposalSnapshot {
  provider: 'azure';
  /** Up to ten earlier Describe turns, newest last. */
  conversation?: { role: 'author' | 'assistant'; content: string }[];
  /** Authorize a finished preview before including its sanitized summary in Describe. */
  preview?: { ruleId: string; previewId: string };
  /**
   * The author allows a public web search for this request. Only general search terms leave Spotto, never the
   * author's text. Microsoft Learn lookups don't need this and are always allowed.
   */
  allowWebSearch?: boolean;
}

export interface RecommendationAuthoringProposalAccepted {
  jobId: string;
}

/** The Azure request and authoring queues carry an opaque company-scoped job reference. */
export interface RecommendationAuthoringProposalWorkRequested {
  companyId: string;
  jobId: string;
}

export type RecommendationAuthoringResearchSource = 'microsoftLearn' | 'web';

/** What Describe looked up before drafting, so the author can see exactly what left Spotto and what was read. */
export interface RecommendationAuthoringProposalResearch {
  /** The search terms sent, at most eight. */
  searches: { source: RecommendationAuthoringResearchSource; query: string }[];
  /** The pages read, at most ten HTTPS links. */
  sources: { source: RecommendationAuthoringResearchSource; title: string; url: string }[];
  /** Present only when the author allowed web search. Unavailable means drafting continued without it. */
  webSearch?: 'searched' | 'notNeeded' | 'unavailable';
}

export type RecommendationAuthoringProposalResult = (
  | {
      kind: 'proposal';
      definition: RecommendationAuthoringDefinition;
      validation: RecommendationAuthoringValidation;
      assumptions: string[];
      /** Suggested conditions to test. Proposals generated before this field was added omit it. */
      suggestedTests?: { shouldMatch: string[]; shouldBeExcluded: string[] };
      message: string;
    }
  | { kind: 'suggestions'; message: string; options: { title: string; summary: string }[] }
  | { kind: 'unsupported'; message: string }
  | { kind: 'clarification'; message: string }
) & {
  /** Results generated before research was recorded omit it, as do requests that needed no lookups. */
  research?: RecommendationAuthoringProposalResearch;
};

/** Terminal failures of an accepted job. Admission errors use HTTP status codes. */
export type RecommendationAuthoringProposalFailure = 'timeout' | 'modelUnavailable' | 'aiDisabled' | 'permissionRevoked' | 'internal';

export type RecommendationAuthoringProposalJob = {
  jobId: string;
  /** The job expires 24 hours after submission. */
  expiresAt: string;
  /** Lowercase hexadecimal SHA-256 of canonical UTF-8 JSON for the submitted snapshot. */
  submittedDigest: string;
} & (
  | { state: 'queued' | 'running' | 'discarded' }
  | {
      state: 'completed';
      /** The original editor content for before/after review after a reload. */
      submitted: RecommendationAuthoringProposalSnapshot;
      result: RecommendationAuthoringProposalResult;
    }
  | { state: 'failed'; reason: RecommendationAuthoringProposalFailure }
);

export type RecommendationAuthoringResourceOutcome = 'matched' | 'excluded' | 'unverifiable';
export type RecommendationAuthoringResourceTestReason = 'notFound' | 'conflict' | 'replayIncomplete';

export interface RecommendationAuthoringResourceTest {
  resourceId: string;
  outcome: RecommendationAuthoringResourceOutcome;
  reason?: RecommendationAuthoringResourceTestReason;
}

export interface RecommendationAuthoringPreviewReceipt {
  receiptId: string;
  expiresAt: string;
}

export type RecommendationAuthoringIncompleteReason =
  | 'awaitingInventory'
  | 'coverageUnverified'
  | 'providerBudgetExhausted'
  | 'busy'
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
      /** Lower bound for a sample. Older results use displayTruncated to indicate a possible lower bound. */
      verifiedMatchCount: number;
      coverage?: 'complete' | 'sample';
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
  /** Time from preview admission through the terminal result. */
  durationMs?: number;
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
