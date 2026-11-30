import type {
  CompanyContextSource,
  RecommendationInvestigationJobRequestedV1,
  RecommendationInvestigationResultProjectionV1,
  RecommendationInvestigationResultV1,
} from '../index';

const pointer = { schemaVersion: 1, companyId: 'comp-a', runId: 'run-a' } satisfies RecommendationInvestigationJobRequestedV1;
const citation: CompanyContextSource = {
  companyId: pointer.companyId,
  kind: 'recommendation-investigation',
  sourceId: pointer.runId,
  version: { kind: 'revision', revisionId: 'result-a' },
  locator: { kind: 'case', caseId: 'case-a' },
};
// @ts-expect-error Investigation citations need an exact result revision.
const floating: CompanyContextSource = { ...citation, version: { kind: 'generation', generationId: 'scan-a' } };
// @ts-expect-error Investigation citations address a case.
const withoutCase: CompanyContextSource = { ...citation, locator: { kind: 'document' } };
declare const projection: RecommendationInvestigationResultProjectionV1;
// @ts-expect-error Only the requester's run view can carry the raw brief.
void projection.brief;
declare const stored: RecommendationInvestigationResultV1;
// @ts-expect-error Source requirements live in the stored result, outside the public evidence projection.
const evidenceProjection: RecommendationInvestigationResultProjectionV1['evidence'] = stored.evidence;
// @ts-expect-error Internal case provenance must be explicitly projected out.
const caseProjection: RecommendationInvestigationResultProjectionV1['cases'] = stored.cases;
void evidenceProjection;
void caseProjection;
void floating;
void withoutCase;
