import { ProviderName } from '../src';
import type {
  ActionExecutionRequestMessage,
  AzureGdapCloudAccountTenantSyncRequestMessage,
  AzureResourceNotes,
  Comment,
  CompanyContextActor,
  CompanyNoteAuditFields,
  CreatePolicyExemptionRequestMessage,
  ImpersonationAttribution,
  NonGdapCloudAccountTenantSyncRequestMessage,
  PortalFeatureSetAuditEvent,
  PortalPromotionTemplateAuditEvent,
  RecommendationActionRequest,
  RecommendationAuditEventRowColumns,
  RecommendationHistory,
  UserImpersonationContext,
  UserImpersonationRefusalCode,
  UserProfile,
  WorkItemShareQueueMessage,
} from '../src';
import {
  POLICY_EXEMPTION_COMMAND_SCHEMA_VERSION,
  USER_IMPERSONATION_HEADER,
  USER_IMPERSONATION_REFUSAL_CODES,
  isUserImpersonationRefusalCode,
} from '../src';

type Assert<T extends true> = T;
type Exact<T, U> = [T] extends [U] ? ([U] extends [T] ? true : false) : false;
/** True only when `T` has an optional `impersonatedByUserId: string`, exactly as `ImpersonationAttribution` declares it. */
type OptionalAttribution<T> = 'impersonatedByUserId' extends keyof T
  ? Exact<Pick<T, 'impersonatedByUserId' & keyof T>, Required<ImpersonationAttribution>> extends true
    ? false
    : Exact<Pick<T, 'impersonatedByUserId' & keyof T>, ImpersonationAttribution>
  : false;

type HeaderName = Assert<Exact<typeof USER_IMPERSONATION_HEADER, 'X-Spotto-Impersonate-User'>>;
type RefusalCodes = Assert<
  Exact<
    UserImpersonationRefusalCode,
    | 'impersonation_not_allowed'
    | 'impersonation_self'
    | 'impersonation_target_unavailable'
    | 'impersonation_target_protected'
    | 'impersonation_header_invalid'
  >
>;
type RefusalCodeList = Assert<Exact<(typeof USER_IMPERSONATION_REFUSAL_CODES)[number], UserImpersonationRefusalCode>>;
type MeBlock = Assert<Exact<UserImpersonationContext, { impersonatedByUserId: string; impersonatedByDisplayName: string }>>;
type MeBlockIsOptional = Assert<Exact<UserProfile['impersonation'], UserImpersonationContext | undefined>>;

// Every engine command that carries `byUserId` carries the optional administrator beside it.
type ActionCommand = Assert<OptionalAttribution<ActionExecutionRequestMessage>>;
type PolicyExemptionCommand = Assert<OptionalAttribution<CreatePolicyExemptionRequestMessage>>;
type TenantSyncCommand = Assert<OptionalAttribution<NonGdapCloudAccountTenantSyncRequestMessage>>;
type GdapTenantSyncCommand = Assert<OptionalAttribution<AzureGdapCloudAccountTenantSyncRequestMessage>>;
type WorkItemShareCommand = Assert<OptionalAttribution<WorkItemShareQueueMessage>>;
type RecommendationActionCommand = Assert<OptionalAttribution<RecommendationActionRequest>>;

// Records and audit streams with actor fields.
type HistoryRecord = Assert<OptionalAttribution<RecommendationHistory>>;
type CommentRecord = Assert<OptionalAttribution<Comment>>;
type CompanyNoteRecord = Assert<OptionalAttribution<CompanyNoteAuditFields>>;
type ResourceNotesRecord = Assert<OptionalAttribution<AzureResourceNotes>>;
type FeatureSetAudit = Assert<OptionalAttribution<PortalFeatureSetAuditEvent>>;
type TemplateAudit = Assert<OptionalAttribution<PortalPromotionTemplateAuditEvent>>;
type RevisionActor = Assert<OptionalAttribution<Extract<CompanyContextActor, { kind: 'user' }>>>;
type AuditRowColumn = Assert<Exact<RecommendationAuditEventRowColumns['ImpersonatedByUserId'], string | undefined>>;
// Service actors are never impersonated.
type ServiceActor = Assert<Exact<Extract<keyof Extract<CompanyContextActor, { kind: 'service' }>, 'impersonatedByUserId'>, never>>;

const me: UserProfile = {
  id: 'user-target',
  firstName: 'Bob',
  lastName: 'Smith',
  email: 'bob@example.com',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  Timestamp: '2026-12-01T00:00:00.000Z',
  criticalAlertsEnabled: true,
  emailNotificationsEnabled: true,
  language: 'en',
  marketingNotificationsEnabled: false,
  monthlyReportsEnabled: true,
  newRecommendationsNotify: true,
  impersonation: { impersonatedByUserId: 'user-admin', impersonatedByDisplayName: 'Alex Admin' },
};

const exemption: CreatePolicyExemptionRequestMessage = {
  entity: 'governance',
  action: 'create-policy-exemption',
  schemaVersion: POLICY_EXEMPTION_COMMAND_SCHEMA_VERSION,
  providerName: 'azure',
  subscriptionId: '00000000-0000-4000-8000-000000000001',
  companyId: 'company-1',
  cloudAccountId: 'cloud-account-1',
  tenantId: 'tenant-1',
  clientId: 'client-1',
  eventId: 'event-1',
  byUserId: 'user-target',
  impersonatedByUserId: 'user-admin',
  requestId: 'request-1',
  targetScope: '/subscriptions/00000000-0000-4000-8000-000000000001',
  policyAssignmentId: '/subscriptions/00000000-0000-4000-8000-000000000001/providers/Microsoft.Authorization/policyAssignments/a1',
  policyDefinitionReferenceIds: ['ref-1'],
  category: 'Waiver',
  displayName: 'Exemption',
  description: 'Accepted risk.',
};

const auditRow: RecommendationAuditEventRowColumns = {
  CompanyId: 'company-1',
  ProviderName: ProviderName.Azure,
  ProviderScopeId: 'sub-1',
  SubscriptionId: 'sub-1',
  RowKind: 'resource-view:target',
  RecommendationId: 'rec-1',
  EventType: 'Dismissed',
  UserId: 'user-target',
  ImpersonatedByUserId: 'user-admin',
  Source: 'portal',
  Date: '2026-12-14T00:00:00.000Z',
  EventId: 'event-1',
};

const revisionActor: CompanyContextActor = { kind: 'user', userId: 'user-target', impersonatedByUserId: 'user-admin' };

const refusal: unknown = 'impersonation_self';
if (isUserImpersonationRefusalCode(refusal)) {
  const narrowed: UserImpersonationRefusalCode = refusal;
  void narrowed;
}

void me;
void exemption;
void auditRow;
void revisionActor;
