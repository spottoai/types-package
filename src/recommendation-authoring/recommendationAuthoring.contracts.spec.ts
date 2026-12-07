import type {
  RecommendationAuthoringDefinition,
  RecommendationAuthoringDetectorSchema,
  RecommendationAuthoringDraftDetail,
  RecommendationAuthoringDraftRequest,
  RecommendationAuthoringLibraryEntry,
  RecommendationAuthoringPreviewBinding,
  RecommendationAuthoringPreview,
  RecommendationAuthoringPreviewReport,
  RecommendationAuthoringProposalRefinementRequest,
  RecommendationAuthoringProposalResponse,
  RecommendationAuthoringProjection,
  RecommendationAuthoringPublicationScope,
  RecommendationAuthoringRevisionDetail,
  RecommendationAuthoringRevisionPage,
  RecommendationAuthoringWorkRequested,
} from '../index';
import { RecommendationCategory } from '../azure/recommendations';

const scope = { kind: 'selectedDescendantOnly', receivingCompanyId: 'child' } satisfies RecommendationAuthoringPublicationScope;
const work = { workId: 'work-1' } satisfies RecommendationAuthoringWorkRequested;
const pending = {
  previewId: 'preview-1',
  receivingCompanyId: 'child',
  subscriptionId: 'subscription-1',
  revisionId: 'draft-1',
  progress: 'queued',
} satisfies RecommendationAuthoringPreview;
const unpublishedPreview = {
  ...work,
  kind: 'preview',
  recommendationId: 'rule-1',
  authoringCompanyId: 'msp',
  receivingCompanyId: 'child',
  subscriptionId: 'subscription-1',
  registrationId: 'registration-1',
  registrationVersion: 'registration-version-1',
  revisionId: 'draft-1',
  validatorVersion: 'validator-1',
  detectorDigest: 'detector-digest',
  definitionDigest: 'definition-digest',
} satisfies RecommendationAuthoringPreviewBinding;

// @ts-expect-error Targeted publication identifies the exact receiving company.
const floatingScope: RecommendationAuthoringPublicationScope = { kind: 'selectedDescendantOnly' };
// @ts-expect-error Pending previews cannot include a successful receipt.
const prematureReceipt: RecommendationAuthoringPreview = { ...pending, receipt: { receiptId: 'receipt-1', expiresAt: '2030-01-01T00:00:00Z' } };
// @ts-expect-error Work messages carry an opaque reference only.
const leakedWork: RecommendationAuthoringWorkRequested = { ...work, query: 'Resources' };

declare const definition: RecommendationAuthoringDefinition;
declare const projection: RecommendationAuthoringProjection;
// @ts-expect-error Portable definitions carry no publication ownership.
void definition.authoringCompanyId;
// @ts-expect-error The portable definition does not carry a schema version.
void definition.schemaVersion;
// @ts-expect-error Editor state belongs to the draft contract.
void definition.editor;
// @ts-expect-error Operational views have no access to the detector source.
void projection.detector;
declare const report: RecommendationAuthoringPreviewReport;
// @ts-expect-error The worker cannot issue a publication receipt.
report.outcome.receipt = { receiptId: 'worker-receipt', expiresAt: '2030-01-01T00:00:00Z' };

const schema = {
  provider: 'azure',
  validatorVersion: 'validator-1',
  resourceTypes: [{ type: 'microsoft.storage/storageaccounts', displayName: 'Storage accounts' }],
  locations: { supported: true },
  comparisonOperators: ['==', '!=', '=~', '!~'],
  tagOperators: [{ check: 'missingOrEmpty', description: 'Match an untagged resource or an empty value.' }],
  fields: [],
  limits: { maxQueryLength: 4096, maxPredicates: 12, maxLiteralLength: 128 },
  canonicalSuffix: 'project id = tolower(id) | order by id asc',
} satisfies RecommendationAuthoringDetectorSchema;
const manualDraft = { ...definition } satisfies RecommendationAuthoringDraftRequest;
const guidedDraft = {
  ...definition,
  editor: {
    mode: 'guided',
    conditions: {
      resourceType: 'microsoft.storage/storageaccounts',
      location: 'australiaeast',
      tags: [{ key: 'CostCenter', check: 'missingOrEmpty' }],
    },
  },
} satisfies RecommendationAuthoringDraftRequest;
const draftDetail = {
  recommendationId: 'rule-1',
  revisionId: 'draft-1',
  definition,
  editor: { mode: 'query' },
  validation: { outcome: 'pending' },
} satisfies RecommendationAuthoringDraftDetail;
const publishedRevision = {
  kind: 'published',
  revisionId: 'published-1',
  createdAt: '2030-01-01T00:00:00Z',
  createdBy: 'author-1',
  publishedAt: '2030-01-01T01:00:00Z',
  publishedBy: 'publisher-1',
  scope,
  isActive: true,
  detectorDigest: 'detector-digest',
  validation: { outcome: 'valid' },
} as const;
const revisionPage = {
  revisions: [publishedRevision],
  continuationToken: 'next-page',
} satisfies RecommendationAuthoringRevisionPage;
const revisionDetail = { ...publishedRevision, definition, editor: guidedDraft.editor } satisfies RecommendationAuthoringRevisionDetail;
const libraryEntry = {
  recommendationId: 'rule-1',
  authoringCompanyId: 'msp',
  title: 'Add a CostCenter tag',
  category: RecommendationCategory.OperationalExcellenceAlternative,
  updatedAt: '2030-01-01T00:00:00Z',
  updatedBy: 'author-1',
  hasUnpublishedChanges: false,
  publication: { state: 'draft' },
  canReadSource: true,
} satisfies RecommendationAuthoringLibraryEntry;
const proposal = {
  kind: 'proposal',
  baseRevisionId: draftDetail.revisionId,
  proposal: { definition, assumptions: [], suggestedCases: [] },
  validation: {
    outcome: 'invalid',
    validatorVersion: schema.validatorVersion,
    diagnostics: [{ code: 'unsupportedPredicate', message: 'Use a tag check.' }],
  },
  message: 'The proposed detector needs review.',
} satisfies RecommendationAuthoringProposalResponse;
const refinement = {
  message: 'Explain this result',
  baseRevisionId: draftDetail.revisionId,
  previewId: pending.previewId,
} satisfies RecommendationAuthoringProposalRefinementRequest;

// @ts-expect-error Guided drafts must include the form conditions.
const incompleteGuidedDraft: RecommendationAuthoringDraftRequest = { ...definition, editor: { mode: 'guided' } };
// @ts-expect-error Refinement must pin the draft revision.
const unboundRefinement: RecommendationAuthoringProposalRefinementRequest = { message: 'Explain this result', previewId: pending.previewId };

void scope;
void unpublishedPreview;
void floatingScope;
void prematureReceipt;
void leakedWork;
void manualDraft;
void revisionPage;
void revisionDetail;
void libraryEntry;
void proposal;
void refinement;
void incompleteGuidedDraft;
void unboundRefinement;
