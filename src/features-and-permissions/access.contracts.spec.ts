import type {
  PortalAccessBootstrapResponse,
  PortalDataScopeMode,
  PortalFeatureActionAccess,
  PortalFeatureSetAuditAction,
  PortalFeatureSetAuditContinuation,
  PortalFeatureSetAuditEvent,
  PortalFeatureSetAuditPage,
  PortalFeatureSetConfigurationResponse,
  PortalFeatureSetHierarchyCell,
  PortalFeatureSetHierarchyResponse,
  PortalFeatureSetHierarchyResult,
} from '../index';

type Assert<T extends true> = T;
type IsExact<TActual, TExpected> = [TActual] extends [TExpected] ? ([TExpected] extends [TActual] ? true : false) : false;

type DataScopeModeIsClosed = Assert<IsExact<PortalDataScopeMode, 'unrestricted' | 'restricted' | 'none' | 'unavailable'>>;
type RollingActionModeIsOptional = Assert<IsExact<PortalFeatureActionAccess['dataScopeMode'], PortalDataScopeMode | undefined>>;
type FeatureSetAuditActionsAreClosed = Assert<
  IsExact<PortalFeatureSetAuditAction, 'override_created' | 'override_updated' | 'override_deleted' | 'locked' | 'unlocked'>
>;

const restrictedBootstrap: PortalAccessBootstrapResponse = {
  customerId: 'company-1',
  principalType: 'user',
  principalId: 'user-1',
  catalogVersion: '5',
  featureSets: [],
  scopeSummary: {
    fingerprint: 'opaque-fingerprint',
    eligibleSubscriptionCount: 1,
    scopes: [{ id: 'production', name: 'Production' }],
  },
  features: [
    {
      featureKey: 'resources',
      entitlementState: 'enabled',
      visibilityState: 'visible',
      actions: {
        view: {
          action: 'view',
          actionabilityState: 'actionable',
          reasonCode: 'allowed',
          dataScopeMode: 'restricted',
        },
      },
    },
  ],
};

void restrictedBootstrap;

const auditActorDisplayName: PortalFeatureSetAuditEvent['actorDisplayName'] = 'admin@example.com';
const auditActorEmail: PortalFeatureSetAuditEvent['actorEmail'] = 'admin@example.com';
const auditContinuation: PortalFeatureSetAuditContinuation = {
  NextPartitionKey: 'company-1',
  NextRowKey: 'reverse-time|event-1',
};
const auditPage: PortalFeatureSetAuditPage = { events: [], continuation: auditContinuation };
const featureSetConfiguration: PortalFeatureSetConfigurationResponse = {
  customerId: 'company-1',
  featureSets: [
    {
      featureSetKey: 'kanban_board',
      entitlementState: 'enabled',
      visibilityState: 'visible',
      reasonCode: 'allowed',
      presentationMode: 'normal',
      sources: [],
      appliesTo: 'all_users',
    },
  ],
};

const featureSetHierarchy: PortalFeatureSetHierarchyResponse = {
  customerId: 'msp',
  catalogVersion: '5',
  featureSetKeys: ['branded_reporting'],
  companies: [
    {
      companyId: 'msp',
      companyName: 'Example MSP',
      depth: 0,
      featureSetsVisible: true,
      results: [{ featureSetKey: 'branded_reporting', localCompanyUsers: { entitlementState: 'enabled' } }],
    },
    {
      companyId: 'bronze',
      companyName: 'Bronze',
      parentCompanyId: 'msp',
      depth: 1,
      featureSetsVisible: true,
      results: [
        {
          featureSetKey: 'branded_reporting',
          localCompanyUsers: { entitlementState: 'blocked_by_parent', sourceCompanyId: 'bronze', restrictionSource: 'override' },
        },
      ],
    },
    {
      companyId: 'adatum',
      companyName: 'Adatum',
      parentCompanyId: 'bronze',
      depth: 2,
      featureSetsVisible: true,
      results: [
        {
          featureSetKey: 'branded_reporting',
          localCompanyUsers: { entitlementState: 'blocked_by_parent', sourceCompanyId: 'bronze', restrictionSource: 'override' },
          delegatedAdmins: { entitlementState: 'blocked_by_parent', sourceCompanyId: 'bronze', restrictionSource: 'override' },
        },
      ],
    },
    { companyId: 'litware', companyName: 'Litware', parentCompanyId: 'bronze', depth: 2, featureSetsVisible: false },
  ],
  overrides: [
    { companyId: 'bronze', featureSetKey: 'branded_reporting', decision: 'restrict', appliesTo: 'all_users' },
    {
      companyId: 'adatum',
      featureSetKey: 'branded_reporting',
      decision: 'allow',
      appliesTo: 'all_users',
      blockedBy: { companyId: 'bronze', appliesTo: 'all_users' },
    },
  ],
  overrideCounts: [
    { featureSetKey: 'branded_reporting', overrideCount: 2 },
    { featureSetKey: 'ai_assistant', overrideCount: 0 },
  ],
};

type HierarchyDelegatedResultIsOptional = Assert<
  IsExact<PortalFeatureSetHierarchyCell['delegatedAdmins'], PortalFeatureSetHierarchyResult | undefined>
>;

// @ts-expect-error A hierarchy override always states its audience.
const hierarchyOverrideWithoutAudience: PortalFeatureSetHierarchyResponse['overrides'][number] = {
  companyId: 'bronze',
  featureSetKey: 'branded_reporting',
  decision: 'restrict',
};

void auditActorDisplayName;
void auditActorEmail;
void auditPage;
void featureSetConfiguration;
void featureSetHierarchy;
void hierarchyOverrideWithoutAudience;

export type { DataScopeModeIsClosed, RollingActionModeIsOptional, FeatureSetAuditActionsAreClosed, HierarchyDelegatedResultIsOptional };
