import type {
  AuthoredRecommendationActionAuditRecord,
  AuthoredRecommendationActionCatalogOperation,
  AuthoredRecommendationActionEnablementRequest,
  AuthoredRecommendationActionExecuteRequest,
  AuthoredRecommendationActionRecipe,
  AuthoredRecommendationActionSummary,
  AuthoredRecommendationActionVerification,
} from '../index';

const recipe = {
  provider: 'azure',
  title: 'Apply the approved monitoring setting',
  description: 'Sets the selected resource to the approved configuration.',
  operationId: 'approved-monitoring-setting',
  inputs: { enabled: true },
} satisfies AuthoredRecommendationActionRecipe;

const execute = {
  recommendationId: 'rule-1',
  expectedBindingId: 'binding-1',
  idempotencyKey: 'request-1',
  target: { scope: 'resource', providerScopeId: 'subscription-1', resourceId: 'resource-1' },
} satisfies AuthoredRecommendationActionExecuteRequest;

// @ts-expect-error Recipe drafts select an operation and cannot supply their own endpoint.
const arbitraryEndpoint: AuthoredRecommendationActionRecipe = { ...recipe, endpoint: 'https://example.com' };
const bulkFix: AuthoredRecommendationActionExecuteRequest = {
  ...execute,
  // @ts-expect-error The authored action runs against one exact resource.
  target: { scope: 'providerScope', providerScopeId: 'subscription-1', targetSelection: 'allAffectedResources' },
};
// @ts-expect-error Enablement must name at least one subscription.
const emptyEnablement: AuthoredRecommendationActionEnablementRequest = { expectedBindingId: 'binding-1', subscriptionIds: [] };

declare const summary: AuthoredRecommendationActionSummary;
// @ts-expect-error Receiving companies cannot get private recipe inputs from the summary.
void summary.inputs;
declare const verified: Extract<AuthoredRecommendationActionVerification, { status: 'verified' }>;
const stoppedMatching: 'excluded' = verified.detectorChecks.afterApply;
declare const missingRollbackEvidence: Omit<typeof verified, 'rollbackVerified'>;
// @ts-expect-error The successful detector checks do not replace rollback state verification.
const unprovenRollback: typeof verified = missingRollbackEvidence;
declare const resourceAudit: AuthoredRecommendationActionAuditRecord;
const exactAuditedTarget: string = resourceAudit.resourceId;
declare const operation: AuthoredRecommendationActionCatalogOperation;
const initialFixType: 'configuration' = operation.fixType;
void arbitraryEndpoint;
void bulkFix;
void emptyEnablement;
void stoppedMatching;
void unprovenRollback;
void exactAuditedTarget;
void initialFixType;
