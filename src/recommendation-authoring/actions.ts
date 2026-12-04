import type {
  RecommendationActionExecutionTarget,
  RecommendationActionFixType,
  RecommendationActionRequiredPermissions,
  RecommendationActionRollback,
  SingleClickFixAuditRecord,
} from '../azure/recommendations';
import type { RecommendationAuthoringDiagnostic, RecommendationAuthoringResourceOutcome } from './contracts';

type AuthoredFixType = Extract<RecommendationActionFixType, 'configuration'>;
type ReversibleAction = RecommendationActionRollback & { supported: true };

export type AuthoredRecommendationActionInput = {
  name: string;
  label: string;
  required: boolean;
} & ({ kind: 'string'; allowedValues?: string[] } | { kind: 'number'; minimum?: number; maximum?: number } | { kind: 'boolean' });

/** Read-only operation contract from the Azure engine catalogue. */
export interface AuthoredRecommendationActionCatalogOperation {
  operationId: string;
  operationContractDigest: string;
  resourceType: string;
  fixType: AuthoredFixType;
  inputs: AuthoredRecommendationActionInput[];
  requiredPermissions: RecommendationActionRequiredPermissions;
  rollback: ReversibleAction;
}

/** Private portable recipe. The engine resolves the vetted REST operations and checks. */
export interface AuthoredRecommendationActionRecipe {
  provider: 'azure';
  title: string;
  description: string;
  operationId: string;
  inputs: Record<string, string | number | boolean>;
}

export type AuthoredRecommendationActionValidation =
  | { outcome: 'valid'; operation: AuthoredRecommendationActionCatalogOperation }
  | { outcome: 'invalid'; diagnostics: RecommendationAuthoringDiagnostic[] };

export interface AuthoredRecommendationActionRecipeRef {
  recipeId: string;
  recipeRevisionId: string;
}

export interface AuthoredRecommendationActionSandboxDesignation {
  sandboxDesignationId: string;
  sandboxCompanyId: string;
  subscriptionId: string;
  registrationId: string;
  designatedAt: string;
}

export interface AuthoredRecommendationActionVerificationRequest extends AuthoredRecommendationActionRecipeRef {
  recommendationId: string;
  expectedDetectorActivation: string;
  sandboxCompanyId: string;
  subscriptionId: string;
  resourceId: string;
}

interface AuthoredRecommendationActionDetectorChecks {
  beforeApply: RecommendationAuthoringResourceOutcome;
  afterApply: RecommendationAuthoringResourceOutcome;
  afterRollback: RecommendationAuthoringResourceOutcome;
}

interface AuthoredRecommendationActionVerificationRef extends AuthoredRecommendationActionRecipeRef {
  verificationId: string;
  recommendationId: string;
  detectorActivation: string;
  operationContractDigest: string;
}

/** Safe verification summary. Sandbox resource evidence uses the separately scoped audit. */
export type AuthoredRecommendationActionVerification = AuthoredRecommendationActionVerificationRef &
  (
    | { status: 'queued' | 'running' }
    | {
        status: 'verified';
        completedAt: string;
        detectorChecks: { beforeApply: 'matched'; afterApply: 'excluded'; afterRollback: 'matched' };
        targetStateVerified: true;
        alreadyCorrectVerified: true;
        rollbackVerified: true;
      }
    | {
        status: 'failed' | 'unverifiable';
        completedAt: string;
        reasonCode: string;
        detectorChecks?: Partial<AuthoredRecommendationActionDetectorChecks>;
      }
  );

/** Execution inputs resolved server-side from the authorized sandbox test. */
export interface AuthoredRecommendationActionSandboxBinding extends AuthoredRecommendationActionVerificationRef {
  workId: string;
  authoringCompanyId: string;
  sandboxCompanyId: string;
  sandboxDesignationId: string;
  subscriptionId: string;
  registrationId: string;
  registrationVersion: string;
  resourceId: string;
}

export type AuthoredRecommendationActionSandboxReport = {
  workId: string;
  verification: Extract<AuthoredRecommendationActionVerification, { status: 'verified' | 'failed' | 'unverifiable' }>;
};

export interface AuthoredRecommendationActionPublishRequest extends AuthoredRecommendationActionRecipeRef {
  recommendationId: string;
  verificationId: string;
}

/** The API resolves this binding. A guidance-only recommendation revision can keep it. */
export interface AuthoredRecommendationActionBinding extends AuthoredRecommendationActionRecipeRef {
  bindingId: string;
  authoringCompanyId: string;
  recommendationId: string;
  detectorActivation: string;
  operationContractDigest: string;
  fixType: AuthoredFixType;
}

/** The route supplies the receiving company. Approval is stored separately for each selected subscription. */
export interface AuthoredRecommendationActionEnablementRequest {
  expectedBindingId: string;
  subscriptionIds: [string, ...string[]];
}

export type AuthoredRecommendationActionReadiness = {
  subscriptionId: string;
} & ({ state: 'needsEnablement' | 'ready' } | { state: 'needsAccess' | 'needsCheck'; reasonCode: string });

/** Receiving-company view. It exposes provenance and the reviewed effects without recipe inputs. */
export interface AuthoredRecommendationActionSummary {
  bindingId: string;
  recipeRevisionId: string;
  authoringCompanyId: string;
  recommendationId: string;
  title: string;
  description: string;
  fixType: AuthoredFixType;
  requiredPermissions: RecommendationActionRequiredPermissions;
  rollback: ReversibleAction;
  readiness: AuthoredRecommendationActionReadiness[];
}

/** The API resolves company ownership, credentials and permissions. Only one resource can be selected. */
export interface AuthoredRecommendationActionExecuteRequest {
  recommendationId: string;
  expectedBindingId: string;
  target: Extract<RecommendationActionExecutionTarget, { scope: 'resource' }>;
  idempotencyKey: string;
}

/** Protected execution binding for the live detector check and first Azure write. */
export interface AuthoredRecommendationActionExecutionBinding extends AuthoredRecommendationActionBinding {
  workId: string;
  auditId: string;
  receivingCompanyId: string;
  subscriptionId: string;
  resourceId: string;
  registrationId: string;
  registrationVersion: string;
  eligibilityGeneration: string;
  recommendationRevisionId: string;
}

export interface AuthoredRecommendationActionAuditRecord extends SingleClickFixAuditRecord {
  resourceId: string;
  targetCount?: 1;
  authoredAction: AuthoredRecommendationActionRecipeRef & {
    bindingId: string;
    authoringCompanyId: string;
    receivingCompanyId: string;
    recommendationRevisionId: string;
  };
}
