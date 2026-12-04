import type {
  RecommendationAuthoringDefinition,
  RecommendationAuthoringPreviewBinding,
  RecommendationAuthoringPreview,
  RecommendationAuthoringPreviewReport,
  RecommendationAuthoringProjection,
  RecommendationAuthoringPublicationScope,
  RecommendationAuthoringWorkRequested,
} from '../index';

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
// @ts-expect-error Operational views have no access to the detector source.
void projection.detector;
declare const report: RecommendationAuthoringPreviewReport;
// @ts-expect-error The worker cannot issue a publication receipt.
report.outcome.receipt = { receiptId: 'worker-receipt', expiresAt: '2030-01-01T00:00:00Z' };
void scope;
void unpublishedPreview;
void floatingScope;
void prematureReceipt;
void leakedWork;
