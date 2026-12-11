import type {
  RecommendationAuthoringDefinition,
  RecommendationAuthoringDetectorSchema,
  RecommendationAuthoringDraftDetail,
  RecommendationAuthoringDraftRequest,
  RecommendationAuthoringLibraryEntry,
  RecommendationAuthoringPreviewBinding,
  RecommendationAuthoringPreview,
  RecommendationAuthoringPreviewReport,
  RecommendationAuthoringProposalAccepted,
  RecommendationAuthoringProposalJob,
  RecommendationAuthoringProposalRequest,
  RecommendationAuthoringProposalResult,
  RecommendationAuthoringProposalWorkRequested,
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
  limits: { maxQueryLength: 4096 },
  examples: [
    {
      title: 'Find storage accounts without an Owner tag',
      description: 'Matches storage accounts with a missing or empty Owner tag.',
      query: "Resources | where type =~ 'microsoft.storage/storageaccounts' | where isempty(tostring(tags['Owner']))",
      recommendation: definition.recommendation,
    },
  ],
} satisfies RecommendationAuthoringDetectorSchema;
const manualDraft = { ...definition } satisfies RecommendationAuthoringDraftRequest;
const describedDraft = {
  ...definition,
  editor: { mode: 'query', prompt: 'Find storage accounts without an Owner tag' },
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
const revisionDetail = { ...publishedRevision, definition, editor: describedDraft.editor } satisfies RecommendationAuthoringRevisionDetail;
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
const proposalRequest = {
  provider: 'azure',
  message: 'Add an Owner tag check to the rule in my editor',
  current: definition,
  conversation: [{ role: 'author', content: 'Find storage accounts in australiaeast' }],
  allowWebSearch: true,
} satisfies RecommendationAuthoringProposalRequest;
const accepted = { jobId: 'job-1' } satisfies RecommendationAuthoringProposalAccepted;
const proposalWork = { companyId: 'msp', jobId: accepted.jobId } satisfies RecommendationAuthoringProposalWorkRequested;
const job = {
  ...accepted,
  expiresAt: '2030-01-02T00:00:00Z',
  submittedDigest: 'editor-snapshot-digest',
} as const;
const completed = {
  ...job,
  state: 'completed',
  submitted: { current: proposalRequest.current, message: proposalRequest.message },
  result: {
    kind: 'proposal',
    definition: {
      ...definition,
      recommendation: {
        ...definition.recommendation,
        headline: 'Make storage account ownership visible',
        plainSummary: 'Review accounts missing an Owner tag.',
        businessOwner: 'Infrastructure manager',
        potentialBenefits: 'Clarify who can approve changes.',
        keyConstraint: 'Use your company’s approved tag values.',
        quickSteps: ['Confirm the owner.', 'Add the Owner tag.'],
        considerations: ['Check existing tag conventions.'],
        links: [{ name: 'Azure tagging', url: 'https://learn.microsoft.com/azure/azure-resource-manager/management/tag-resources' }],
      },
    },
    assumptions: ['An empty Owner tag counts as missing.'],
    validation: { outcome: 'valid', validatorVersion: schema.validatorVersion, detectorDigest: 'detector-digest' },
    message: 'Review the proposed Owner tag check.',
    research: {
      searches: [
        { source: 'microsoftLearn', query: 'Azure Resource Graph tags isempty' },
        { source: 'web', query: 'Azure tag naming conventions' },
      ],
      sources: [
        { source: 'microsoftLearn', title: 'Use tags', url: 'https://learn.microsoft.com/azure/azure-resource-manager/management/tag-resources' },
      ],
      webSearch: 'searched',
    },
  },
} satisfies RecommendationAuthoringProposalJob;
const unsupportedWithResearch = {
  kind: 'unsupported',
  message: 'Runtime utilization is not in Azure Resource Graph.',
  research: { searches: [], sources: [], webSearch: 'unavailable' },
} satisfies RecommendationAuthoringProposalResult;
const unknownResearchSource: RecommendationAuthoringProposalResult = {
  ...unsupportedWithResearch,
  // @ts-expect-error Research names a known source.
  research: { searches: [{ source: 'bing', query: 'x' }], sources: [] },
};
const failed = { ...job, state: 'failed', reason: 'modelUnavailable' } satisfies RecommendationAuthoringProposalJob;

// @ts-expect-error Saved editor state uses query mode.
const guidedDraft: RecommendationAuthoringDraftRequest = { ...definition, editor: { mode: 'guided' } };
// @ts-expect-error The worker receives only the scoped job reference.
const leakedProposalWork: RecommendationAuthoringProposalWorkRequested = { ...proposalWork, message: proposalRequest.message };
// @ts-expect-error Completed jobs include the submitted snapshot for review after reload.
const missingSnapshot: RecommendationAuthoringProposalJob = { ...job, state: 'completed', result: completed.result };
// @ts-expect-error A discarded job exposes no submitted editor content.
const discardedWithSnapshot: RecommendationAuthoringProposalJob = { ...job, state: 'discarded', submitted: completed.submitted };
// @ts-expect-error Admission errors are separate from failures of accepted jobs.
const invalidFailure: RecommendationAuthoringProposalJob = { ...job, state: 'failed', reason: 'quotaExceeded' };

void unknownResearchSource;
void scope;
void unpublishedPreview;
void floatingScope;
void prematureReceipt;
void leakedWork;
void manualDraft;
void revisionPage;
void revisionDetail;
void libraryEntry;
void failed;
void guidedDraft;
void leakedProposalWork;
void missingSnapshot;
void discardedWithSnapshot;
void invalidFailure;
