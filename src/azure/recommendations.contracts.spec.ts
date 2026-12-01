import type {
  ApprovedRecommendationAction,
  HddOsRetirementRenderStrategyPayload,
  Recommendation,
  RecommendationActionRequest,
  RecommendationActionExecuteRequest,
  RecommendationFixReadiness,
  RecommendationActionMetadata,
  RecommendationActionFixType,
  RecommendationActionRequiredPermissions,
  RecommendationActionSelection,
  RecommendationFixOptionsRequest,
  RecommendationFixOptionsResponse,
  RecommendationEvidenceHint,
  RecommendationEffortEstimates,
  RecommendationMetricEvidenceHint,
  ResourceScopedRecommendation,
} from './recommendations';
import { ProviderName } from '../common/provider';
import { RecommendationCategory, RECOMMENDATION_ACTION_FIX_TYPES } from './recommendations';

const executeFix: RecommendationActionExecuteRequest = {
  recommendationId: 'recommendation-1',
  actionVersion: 'action-1',
  target: { scope: 'providerScope', providerScopeId: 'subscription-1', targetSelection: 'allAffectedResources' },
  idempotencyKey: 'request-1',
};
void executeFix;

const executeWithSample: RecommendationActionExecuteRequest = {
  ...executeFix,
  // @ts-expect-error All affected resources are resolved by the server.
  target: { scope: 'providerScope', providerScopeId: 'subscription-1', targetSelection: 'allAffectedResources', resourceIds: ['sample-1'] },
};
void executeWithSample;

const needsCheck: RecommendationFixReadiness = { state: 'needsCheck', reason: 'missingFixType' };
void needsCheck;

const approvedDiskChange: ApprovedRecommendationAction = {
  actionId: 'compute-disks_change-sku',
  actionVersion: 'action-1',
  parameters: { targetSku: 'StandardSSD_LRS' },
  reviewedDiskSku: { diskId: 'disk-guid', currentSku: 'Premium_LRS' },
};
void approvedDiskChange;

const approvedResize: ApprovedRecommendationAction = {
  actionId: 'compute-virtualmachines_resize',
  actionVersion: 'action-1',
  reviewedVmResize: { vmId: 'vm-guid', currentSku: 'Standard_D4s_v5' },
};
void approvedResize;

const clientSelection: RecommendationActionSelection = {
  actionId: 'compute-virtualmachines_resize',
  actionVersion: 'action-1',
  // @ts-expect-error A client selection never carries the server-reviewed SKU baseline.
  reviewedVmResize: { vmId: 'vm-guid', currentSku: 'Standard_D4s_v5' },
};
void clientSelection;

const fixOptionsRequest: RecommendationFixOptionsRequest = {
  recommendationId: 'compute-disks_change-sku',
  providerScopeId: 'subscription-1',
  resourceId: '/subscriptions/subscription-1/resourceGroups/rg/providers/Microsoft.Compute/disks/disk-1',
};
void fixOptionsRequest;

const readyFixOptions: RecommendationFixOptionsResponse = {
  state: 'ready',
  targetSkus: ['StandardSSD_LRS'],
  cloudAccountId: 'cloud-account-1',
  actionSelection: { actionId: 'compute-disks_change-sku', actionVersion: 'review-1' },
  humanPreChecks: [{ label: 'Workload', description: 'The disk is not needed at Premium performance.' }],
};
void readyFixOptions;

const manualFixOptions: RecommendationFixOptionsResponse = { state: 'manual', targetSkus: [] };
void manualFixOptions;

const needsAccessWithAction: RecommendationFixOptionsResponse = {
  state: 'needsAccess',
  targetSkus: ['StandardSSD_LRS'],
  // @ts-expect-error A fix that cannot run offers no action to send back.
  actionSelection: { actionId: 'compute-disks_change-sku', actionVersion: 'review-1' },
};
void needsAccessWithAction;

// @ts-expect-error One resource has one state; mixed applies only to aggregate readiness.
const mixedFixOptions: RecommendationFixOptionsResponse = { state: 'mixed', targetSkus: [] };
void mixedFixOptions;

const effortEstimates: RecommendationEffortEstimates = {
  profiles: {
    clickops: {
      effortHours: 12,
      breakdown: {
        discovery: 2,
        implementation: 4,
        validation: 3,
        rollbackPlanning: 1,
        coordination: 2,
      },
      reason:
        'Manual metric review, portal-based scaling setup, non-production testing, and staged rollout create several hands-on steps across the affected compute platform.',
    },
    devops: {
      effortHours: 10,
      breakdown: {
        discovery: 2,
        implementation: 3,
        validation: 3,
        rollbackPlanning: 1,
        coordination: 1,
      },
      reason:
        'Infrastructure as code and scripted rollout reduce repeated configuration work, but threshold tuning, load testing, and telemetry validation still take time.',
    },
    enterprise: {
      effortHours: 15,
      breakdown: {
        discovery: 2,
        implementation: 4,
        validation: 4,
        rollbackPlanning: 2,
        coordination: 3,
      },
      reason:
        'Formal change control, approval gates, dependency reviews, and production rollout coordination add overhead beyond the technical scaling work.',
    },
  },
  bulk: {
    supported: true,
    threshold: 5,
    profiles: {
      clickops: {
        setupHours: 2,
        perResourceHours: 1.5,
        validationHours: 3,
      },
      devops: {
        setupHours: 5,
        perResourceHours: 0.5,
        validationHours: 3,
      },
      enterprise: {
        setupHours: 6,
        perResourceHours: 0.75,
        validationHours: 4,
      },
    },
  },
};

const recommendationWithEffortEstimates: Recommendation = {
  id: 'rec-123',
  name: 'Stable Overutilization without Autoscaling',
  category: RecommendationCategory.Performance,
  service: 'Any Compute Resource (App Service, Virtual Machines, Container Apps, SQL Databases, etc)',
  impact: 'High',
  headline: 'Your app is stuck in traffic with no spare lane',
  bottomLine: 'Enable automatic scaling or add baseline capacity -> Reduce slowdown and timeout risk -> Medium effort, about 12 hours',
  plainSummary:
    'This workload runs close to its limit for long periods, so normal demand changes can turn into slow pages, errors, or missed service targets.',
  quickSteps: [
    'Open Azure Monitor and check CPU and memory trends over the last 30 days',
    'Confirm with service owners that the sustained high usage is not expected',
  ],
  businessOwner: 'Application portfolio manager',
  keyConstraint: 'Scaling can cause brief restarts or move the bottleneck elsewhere, so test first and use a planned change window.',
  validationEvidence:
    'Check Azure Monitor metrics showing CPU or memory above 80% for 7+ days and Application Insights showing rising latency or failures.',
  effort: 'Medium',
  effortHours: 12,
  effortReason: 'Requires baseline review, platform-specific scaling design, non-production testing, rollout planning, and post-change validation.',
  effortEstimates,
};

const legacyRecommendationWithoutEffortEstimates: Recommendation = {
  ...recommendationWithEffortEstimates,
  id: 'rec-124',
  effortEstimates: undefined,
};

const recommendationWithSampledResourceIds: Recommendation = {
  ...recommendationWithEffortEstimates,
  id: 'rec-sampled-resource-ids',
  resourceIds: ['/subscriptions/sub-dev/resourcegroups/rg-dev/providers/microsoft.compute/disks/disk-high-cost'],
  resourcesCount: 315,
};

const allAffectedRecommendationActionRequest: RecommendationActionRequest = {
  companyId: 'company-1',
  providerName: ProviderName.Azure,
  providerScopeId: 'sub-dev',
  recommendationId: 'rec-sampled-resource-ids',
  resourceIds: [],
  targetSelection: 'allAffectedResources',
};

const hddRetirementRenderData: HddOsRetirementRenderStrategyPayload = {
  retirementDate: '2028-09-08',
  retirementLink: 'https://learn.microsoft.com/en-us/azure/virtual-machines/disks-hdd-os-retirement',
  currencyCode: 'NZD',
  currencySymbol: '$',
  defaultTargetTier: 'standardSsd',
  impactedDiskCount: 1,
  currentMonthlyActual: 31.5,
  currentMonthlyRetail: 31.48033,
  standardSsdMonthlyRetail: 45.353018,
  premiumSsdMonthlyRetail: 66.021957,
  standardSsdMonthlyDelta: 13.872688,
  premiumSsdMonthlyDelta: 34.541627,
  disks: [
    {
      resourceId: '/subscriptions/sub-dev/resourcegroups/rg-dev-003/providers/microsoft.compute/disks/disk-dev-hdd-db1-os',
      resourceName: 'disk-dev-hdd-db1-os',
      resourceType: 'microsoft.compute/disks',
      current: {
        storageTier: 'standardHdd',
        skuName: 'S15 LRS',
        sizeGiB: 256,
        monthlyActual: 31.5,
        monthlyRetail: 31.48033,
      },
      standardSsd: {
        storageTier: 'standardSsd',
        skuName: 'E15 LRS',
        sizeGiB: 256,
        monthlyRetail: 45.353018,
      },
      premiumSsd: {
        storageTier: 'premiumSsd',
        skuName: 'P15 LRS',
        sizeGiB: 256,
        monthlyRetail: 66.021957,
      },
      defaultSelection: 'standardSsd',
    },
  ],
};

const recommendationWithRenderStrategy: Recommendation = {
  ...recommendationWithEffortEstimates,
  id: 'rec-125',
  renderData: hddRetirementRenderData,
};

const recommendationAction: RecommendationActionMetadata = {
  verified: false,
  title: 'Set minimum TLS version to TLS 1.2',
  description: 'Updates the storage account minimum TLS version to TLS 1.2.',
  estimatedDuration: '2-5 minutes',
  riskLevel: 'medium',
  fixType: 'configuration',
  requiredPermissions: {
    provider: 'azure-rbac',
    scope: 'targetResource',
    actions: [
      {
        label: 'Update storage account configuration',
        name: 'Microsoft.Storage/storageAccounts/write',
        reason: 'Required to update the storage account minimum TLS setting.',
        links: [
          {
            label: 'Azure resource provider operations',
            url: 'https://learn.microsoft.com/azure/role-based-access-control/resource-provider-operations',
          },
        ],
      },
    ],
    dataActions: [],
    leastPrivilegeRole: {
      label: 'Custom least-privilege role',
      description: 'A custom Azure role can grant only the required action permissions listed above.',
    },
    suggestedRoles: [
      {
        label: 'Storage Account Contributor',
        roleName: 'Storage Account Contributor',
        reason: 'Common built-in role that includes storage account configuration write permissions.',
      },
      {
        label: 'Contributor',
        roleName: 'Contributor',
        reason: 'Broad built-in fallback role that includes this permission, but grants more access than needed.',
      },
    ],
  },
  impactAssessment: {
    downtime: 'none expected',
    dataLoss: 'none',
    accessImpact: 'Clients that only support TLS 1.0 or TLS 1.1 will fail.',
    dependencies: 'Applications and integrations that connect to this storage account',
  },
  rollback: {
    supported: false,
    description: 'This action cannot roll back to TLS 1.0 or TLS 1.1 after enforcement.',
    limitations: [
      'Azure Storage no longer supports TLS 1.0 or TLS 1.1 for client connections.',
      'Compatibility issues must be remediated by updating clients to use TLS 1.2 or later.',
    ],
  },
  humanPreChecks: [
    {
      label: 'Confirm client compatibility',
      description: 'Verify required applications and integrations support TLS 1.2 or later.',
    },
  ],
  postValidation: [
    {
      label: 'Confirm TLS setting',
      description: 'Verify the storage account minimum TLS version is TLS 1.2.',
      expectedResult: 'The storage account reports minimumTlsVersion as TLS1_2.',
      links: [
        {
          label: 'Enforce a minimum TLS version for Azure Storage',
          url: 'https://learn.microsoft.com/azure/storage/common/transport-layer-security-configure-minimum-version',
        },
      ],
    },
  ],
};

const recommendationWithAction: Recommendation = {
  ...recommendationWithEffortEstimates,
  id: 'rec-126',
  action: recommendationAction,
};

const vmssCpuEvidenceHint: RecommendationMetricEvidenceHint = {
  schemaVersion: 1,
  kind: 'metric',
  id: 'vmss-cpu-utilization',
  resourceId: '/subscriptions/sub-dev/resourceGroups/rg-dev/providers/Microsoft.Compute/virtualMachineScaleSets/vmss-dev',
  plotName: 'percentagecpu',
  metricName: 'Percentage CPU',
  sourceCollection: 'cpu-utilization',
  metricNamespace: 'Microsoft.Compute/virtualMachineScaleSets',
  aggregation: 'Average',
  purpose: 'sizing',
  preferredWindow: {
    duration: 'P30D',
  },
  statistics: ['average', 'p95', 'maximum'],
  thresholds: [
    {
      value: 40,
      unit: 'percent',
      label: 'Proceed only while p95 CPU remains below 40%',
      role: 'gate',
    },
  ],
  display: {
    mode: 'inline-chart',
    title: 'CPU utilization',
    description: 'Utilization evidence supporting the proposed VM scale set capacity.',
  },
};

const resourceScopedRecommendationWithEvidence: ResourceScopedRecommendation = {
  ...recommendationWithEffortEstimates,
  id: 'rec-vmss-right-size',
  evidenceHints: [vmssCpuEvidenceHint],
};

const legacyResourceScopedRecommendationWithoutEvidence: ResourceScopedRecommendation = {
  ...recommendationWithEffortEstimates,
  id: 'rec-resource-scoped-legacy',
};

void effortEstimates;
void recommendationWithEffortEstimates;
void legacyRecommendationWithoutEffortEstimates;
void recommendationWithSampledResourceIds;
void allAffectedRecommendationActionRequest;
void hddRetirementRenderData;
void recommendationWithRenderStrategy;
void recommendationAction;
void recommendationWithAction;
void vmssCpuEvidenceHint;
void resourceScopedRecommendationWithEvidence;
void legacyResourceScopedRecommendationWithoutEvidence;

const missingEnterpriseProfile: RecommendationEffortEstimates = {
  // @ts-expect-error enterprise profile is required.
  profiles: {
    clickops: effortEstimates.profiles.clickops,
    devops: effortEstimates.profiles.devops,
  },
  bulk: effortEstimates.bulk,
};

const invalidBreakdownShape: RecommendationEffortEstimates = {
  profiles: {
    clickops: {
      effortHours: 12,
      // @ts-expect-error rollbackPlanning is required in the breakdown.
      breakdown: {
        discovery: 2,
        implementation: 4,
        validation: 3,
        coordination: 2,
      },
      reason: 'Broken breakdown shape.',
    },
    devops: effortEstimates.profiles.devops,
    enterprise: effortEstimates.profiles.enterprise,
  },
  bulk: effortEstimates.bulk,
};

const invalidBulkProfileField: RecommendationEffortEstimates = {
  profiles: effortEstimates.profiles,
  bulk: {
    supported: true,
    threshold: 5,
    profiles: {
      clickops: {
        setupHours: 2,
        perResourceHours: 1.5,
        // @ts-expect-error validationHours must be numeric.
        validationHours: '3',
      },
      devops: effortEstimates.bulk.profiles.devops,
      enterprise: effortEstimates.bulk.profiles.enterprise,
    },
  },
};

const invalidHddCurrentStorageTier: HddOsRetirementRenderStrategyPayload = {
  ...hddRetirementRenderData,
  disks: [
    {
      ...hddRetirementRenderData.disks[0],
      current: {
        ...hddRetirementRenderData.disks[0].current,
        // @ts-expect-error current disk in HDD retirement must be standardHdd.
        storageTier: 'standardSsd',
      },
    },
  ],
};

const invalidActionRiskLevel: RecommendationActionMetadata = {
  ...recommendationAction,
  // @ts-expect-error action risk level must use the supported UI risk labels.
  riskLevel: 'critical',
};

const actionWithoutFixType: RecommendationActionMetadata = { ...recommendationAction, fixType: undefined };

const invalidActionFixType: RecommendationActionMetadata = {
  ...recommendationAction,
  // @ts-expect-error action fix type must use a published fix type.
  fixType: 'delete',
};

const everyFixType: readonly RecommendationActionFixType[] = RECOMMENDATION_ACTION_FIX_TYPES;

const invalidActionPermissionProvider: RecommendationActionRequiredPermissions = {
  ...recommendationAction.requiredPermissions!,
  // @ts-expect-error action permission provider must use the supported provider values.
  provider: 'azure-resource-graph',
};

const invalidActionPermissionScope: RecommendationActionRequiredPermissions = {
  ...recommendationAction.requiredPermissions!,
  // @ts-expect-error action permission scope must use the supported scope values.
  scope: 'managementGroup',
};

const invalidEvidenceHintVersion: RecommendationEvidenceHint = {
  ...vmssCpuEvidenceHint,
  // @ts-expect-error metric evidence hint schema version must be supported.
  schemaVersion: 2,
};

const invalidEvidenceHintPurpose: RecommendationMetricEvidenceHint = {
  ...vmssCpuEvidenceHint,
  // @ts-expect-error metric evidence purpose must use a supported decision role.
  purpose: 'observability',
};

const invalidEvidenceThresholdRole: RecommendationMetricEvidenceHint = {
  ...vmssCpuEvidenceHint,
  thresholds: [
    {
      value: 40,
      label: 'Unsupported threshold role',
      // @ts-expect-error thresholds distinguish targets, gates and hard limits.
      role: 'warning',
    },
  ],
};

const invalidEvidenceStatistic: RecommendationMetricEvidenceHint = {
  ...vmssCpuEvidenceHint,
  // @ts-expect-error only statistics supported by recommendation evidence are accepted.
  statistics: ['median'],
};

void missingEnterpriseProfile;
void invalidBreakdownShape;
void invalidBulkProfileField;
void invalidHddCurrentStorageTier;
void invalidActionRiskLevel;
void invalidActionPermissionProvider;
void invalidActionPermissionScope;
void actionWithoutFixType;
void invalidActionFixType;
void everyFixType;
void invalidEvidenceHintVersion;
void invalidEvidenceHintPurpose;
void invalidEvidenceThresholdRole;
void invalidEvidenceStatistic;
