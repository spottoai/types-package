import {
  ProviderName,
  ProviderScopeType,
  type AwsProviderSyncProgress,
  type AwsScanRegionCoverage,
  type CloudAccountSyncRequestReceipt,
  type CloudAccountTenantSyncAcceptedResponse,
  type AzureProviderSyncProgress,
  type ProviderSyncProgress,
  type ProviderSyncStageProgress,
  type ProviderSyncSubStepProgress,
  type SubscriptionSyncProgressStepStatus,
  type SyncProgressStatus,
} from '../index';

const awsViewCheckpoint = {
  id: 'account-summary',
  label: 'Account summary',
  status: 'completed',
  attempts: 1,
  lastUpdated: '2026-07-30T01:02:00.000Z',
  completedAt: '2026-07-30T01:02:00.000Z',
  issue: {
    type: 'partialData',
    scope: 'component',
    code: 'partial-data',
    message: 'Account summary completed with partial evidence.',
    degraded: true,
  },
} satisfies ProviderSyncSubStepProgress;

const awsStage = {
  id: 'discovery',
  label: 'Discover resources',
  order: 1,
  status: 'inProgress',
  statusLabel: 'Discovering AWS resources',
  attempts: 1,
  active: true,
  expectedWorkItemCount: 12,
  completedWorkItemCount: 7,
  startedAt: '2026-07-30T01:00:00.000Z',
  updatedAt: '2026-07-30T01:02:00.000Z',
  subSteps: [awsViewCheckpoint],
  subStepsTruncated: true,
} satisfies ProviderSyncStageProgress;

const awsSyncProgress = {
  providerName: ProviderName.Aws,
  providerScopeId: '123456789012',
  scopeType: ProviderScopeType.Account,
  cloudAccountId: 'aws-cloud-account-123',
  runId: 'run-123',
  requestCorrelationId: 'opaque-api-command-correlation',
  overallStatus: 'processing',
  statusLabel: 'Scanning AWS account',
  hasIssues: true,
  currentStageId: 'discovery',
  requestedAt: '2026-07-30T00:59:00.000Z',
  startedAt: '2026-07-30T01:00:00.000Z',
  updatedAt: '2026-07-30T01:02:00.000Z',
  lastSuccessfulSyncAt: '2026-07-29T01:00:00.000Z',
  summary: {
    totalStages: 8,
    completedStages: 2,
    failedStages: 0,
    activeStages: 1,
    issueStages: 1,
  },
  stages: [awsStage],
} satisfies AwsProviderSyncProgress;

const idleAzureSyncProgress = {
  providerName: ProviderName.Azure,
  providerScopeId: '12345678-1234-1234-1234-123456789012',
  scopeType: ProviderScopeType.Subscription,
  cloudAccountId: 'azure-cloud-account-123',
  overallStatus: 'idle',
  statusLabel: 'Not currently syncing',
  summary: {
    totalStages: 0,
    completedStages: 0,
    failedStages: 0,
    activeStages: 0,
  },
  stages: [],
} satisfies AzureProviderSyncProgress;

const providerSyncProgress: ProviderSyncProgress[] = [awsSyncProgress, idleAzureSyncProgress];
const awsProgressWithRegionalCoverage: AwsProviderSyncProgress = {
  ...awsSyncProgress,
  scanRegionCoverage: {
    configuredMode: 'selected',
    scopeStatus: 'resolved',
    effectiveRegions: ['ap-southeast-2'],
    coveredRegions: [],
    issues: [{ region: 'ap-southeast-2', reason: 'access-denied', checkId: 'backup' }],
  },
};

const unavailableSelectedRegions: AwsScanRegionCoverage = {
  configuredMode: 'selected',
  scopeStatus: 'no-effective-regions',
  effectiveRegions: [],
  coveredRegions: [],
  issues: [{ region: 'ap-southeast-2', reason: 'provider-disabled' }],
};

const unresolvedRegionCoverage: AwsScanRegionCoverage = {
  configuredMode: 'selected',
  scopeStatus: 'unresolved',
  reason: 'enablement-unavailable',
  issues: [],
};

const azProgressWithAwsCoverage: AzureProviderSyncProgress = {
  ...idleAzureSyncProgress,
  // @ts-expect-error This regional coverage projection is defined only for AWS account progress.
  scanRegionCoverage: unresolvedRegionCoverage,
};

void [awsProgressWithRegionalCoverage, unavailableSelectedRegions, unresolvedRegionCoverage, azProgressWithAwsCoverage];
const sharedProgressStatus: SyncProgressStatus = awsSyncProgress.overallStatus;
const subscriptionStepStatus: SubscriptionSyncProgressStepStatus = awsStage.status;

const invalidAwsScopeType: AwsProviderSyncProgress = {
  ...awsSyncProgress,
  // @ts-expect-error AWS progress must identify an account provider scope.
  scopeType: ProviderScopeType.Subscription,
};

const invalidOverallStatus: AwsProviderSyncProgress = {
  ...awsSyncProgress,
  // @ts-expect-error AWS engine statuses must be mapped to the shared public status vocabulary.
  overallStatus: 'in-progress',
};

const invalidStageStatus: ProviderSyncStageProgress = {
  ...awsStage,
  // @ts-expect-error AWS engine stage statuses must be mapped to the shared public status vocabulary.
  status: 'deferred',
};

const invalidStageWithChildRequestIds: ProviderSyncStageProgress = {
  ...awsStage,
  // @ts-expect-error Engine-owned child request IDs are not public progress fields.
  childRequestIds: ['child-request-123'],
};

const invalidProgressWithRequestId: AwsProviderSyncProgress = {
  ...awsSyncProgress,
  // @ts-expect-error Engine request IDs must not cross the public progress boundary.
  requestId: 'engine-request-123',
};

const invalidProgressWithRawFailureReason: AwsProviderSyncProgress = {
  ...awsSyncProgress,
  // @ts-expect-error Raw engine failure reasons must be mapped to sanitized failure details.
  failureReason: 'AccessDenied: internal provider context',
};

const acceptedReceipt = {
  requestId: 'api-command-123',
  requestedAt: '2026-07-30T00:59:00.000Z',
  requestCorrelationId: 'opaque-api-command-correlation',
} satisfies CloudAccountSyncRequestReceipt;

const acceptedResponse = {
  ...acceptedReceipt,
  status: 'Queued',
} satisfies CloudAccountTenantSyncAcceptedResponse;

const receiptWithAdmittedProgress = {
  ...acceptedReceipt,
  progress: awsSyncProgress,
} satisfies CloudAccountSyncRequestReceipt;

const invalidCorrelation: AwsProviderSyncProgress = {
  ...awsSyncProgress,
  // @ts-expect-error Public correlation must be an opaque string, not an internal object.
  requestCorrelationId: { requestId: 'engine-request' },
};

const invalidTruncation: ProviderSyncStageProgress = {
  ...awsStage,
  // @ts-expect-error Activity detail coverage is explicit and must be boolean.
  subStepsTruncated: 'partial',
};

const invalidAcceptedStatus: CloudAccountTenantSyncAcceptedResponse = {
  ...acceptedResponse,
  // @ts-expect-error The accepted queue response retains the existing Queued status.
  status: 'Completed',
};

// @ts-expect-error A successful accepted receipt must retain its observation timestamp and correlation.
const invalidReceipt: CloudAccountSyncRequestReceipt = { requestId: 'api-command-123' };

void [
  acceptedReceipt,
  acceptedResponse,
  receiptWithAdmittedProgress,
  invalidCorrelation,
  invalidTruncation,
  invalidAcceptedStatus,
  invalidReceipt,
  providerSyncProgress,
  sharedProgressStatus,
  subscriptionStepStatus,
  invalidAwsScopeType,
  invalidOverallStatus,
  invalidStageStatus,
  invalidStageWithChildRequestIds,
  invalidProgressWithRequestId,
  invalidProgressWithRawFailureReason,
];
