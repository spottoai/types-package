import {
  ProviderName,
  isMonitoringReportEvidence,
  isMonitoringReportDetailIndex,
  isMonitoringReportDetailPage,
  isMonitoringReportResponse,
  isMonitoringLiveOpenAlertsResponse,
  type MonitoringLiveOpenAlertsResponse,
  type MonitoringReportActionGroupReceiver,
  type MonitoringReportDataCollectionInput,
  type MonitoringReportDetail,
  type MonitoringReportDetailBinding,
  type MonitoringReportDetailCaller,
  type MonitoringReportDetailIndex,
  type MonitoringReportDetailPage,
  type MonitoringReportObservedOpenAlerts,
  type MonitoringReportRuleSignal,
  type MonitoringReportTopologyEdge,
  type MonitoringReportTopologyNode,
  type MonitoringReportAlertActivity,
  type MonitoringReportCost,
  type MonitoringReportEvidence,
  type MonitoringReportStoredEvidenceBinding,
  type MonitoringReportResponse,
  type MonitoringReportRouting,
  type MonitoringReportResourceExternalEvidence,
  type MonitoringReportCreditPath,
  type MonitoringReportUnknownCause,
  type MonitoringExternalConfirmationInput,
  type MonitoringCoverageInput,
} from '../../index';

declare const received: unknown;

const awsStoredBinding: MonitoringReportStoredEvidenceBinding = {
  companyId: 'comp-example',
  scope: { providerName: ProviderName.Aws, providerScopeId: '012345678901' },
  artifactGeneration: { runId: 'aws-monitoring-run', generatedAt: '2026-12-08T00:05:00.000Z' },
  awsBinding: { cloudAccountId: 'connection-example', incarnationId: 'incarnation-example' },
};

// @ts-expect-error Stored AWS evidence binds to the active connection and incarnation.
const missingAwsBinding: MonitoringReportStoredEvidenceBinding = {
  companyId: awsStoredBinding.companyId,
  scope: awsStoredBinding.scope,
  artifactGeneration: awsStoredBinding.artifactGeneration,
};

void missingAwsBinding;

if (isMonitoringReportEvidence(received)) {
  const report: MonitoringReportEvidence = received;
  void report;
}

if (isMonitoringReportResponse(received)) {
  const report: MonitoringReportResponse = received;
  void report;
}

// @ts-expect-error A disabled collection does not establish a fire count.
const disabled: MonitoringReportAlertActivity = { state: 'disabled', firedCount: 0 };

// @ts-expect-error A destination reference is not proof of delivery.
const routing: MonitoringReportRouting = { state: 'referenced', suppression: 'unknown', delivery: { state: 'verified' } };

const unknownPrice: MonitoringReportCost = {
  id: 'unknown-ingestion',
  window: { fromInclusive: '2026-11-01T00:00:00.000Z', throughExclusive: '2026-12-01T00:00:00.000Z' },
  component: 'ingestion',
  kind: 'scenario-cost',
  status: 'unavailable',
  reason: 'unknown-currency',
  // @ts-expect-error An unknown currency cannot be expressed as a zero amount.
  amountMinor: 0,
};

void disabled;
void routing;
void unknownPrice;

const signal: MonitoringReportRuleSignal = {
  kind: 'log-search',
  tables: ['Heartbeat'],
  // @ts-expect-error Query text has no field in the contract.
  query: 'Heartbeat | take 1',
};

// @ts-expect-error An inferred edge needs a supported edge kind.
const edge: MonitoringReportTopologyEdge = { id: 'e', kind: 'pages', from: 'a', to: 'b', evidence: 'inferred', source: 'telemetry' };

// @ts-expect-error A resource node must state the coverage of its path.
const resourceWithoutPath: MonitoringReportTopologyNode = { id: 'r', kind: 'resource', label: 'VM' };

// @ts-expect-error A route node must state whether the destination was resolved.
const groupWithoutRouting: MonitoringReportTopologyNode = { id: 'g', kind: 'action-group', label: 'Action group' };

declare const live: unknown;
if (isMonitoringLiveOpenAlertsResponse(live)) {
  const response: MonitoringLiveOpenAlertsResponse = live;
  void response;
}

declare const alertObservation: MonitoringReportObservedOpenAlerts;
declare const alertRead: Pick<MonitoringLiveOpenAlertsResponse, 'schemaVersion' | 'companyId' | 'scope' | 'window'>;

// @ts-expect-error Scan fallback requires a reason for the failed live read.
const fallbackWithoutReason: MonitoringLiveOpenAlertsResponse = { ...alertRead, origin: 'scan', openAlerts: alertObservation };

// @ts-expect-error An unavailable response cannot carry observed counts.
const unavailableWithObservation: MonitoringLiveOpenAlertsResponse = {
  ...alertRead,
  origin: 'unavailable',
  fallbackReason: 'unavailable',
  openAlerts: alertObservation,
};

void signal;
void edge;
void resourceWithoutPath;
void groupWithoutRouting;
void fallbackWithoutReason;
void unavailableWithObservation;

const emailReceiver: MonitoringReportActionGroupReceiver = {
  type: 'email',
  destination: { kind: 'email-domain', domain: 'example.invalid' },
  useCommonAlertSchema: true,
};

// @ts-expect-error Telephone receiver destinations have no display field.
const phoneReceiver: MonitoringReportActionGroupReceiver = { type: 'sms', destination: { kind: 'email-domain', domain: 'example.invalid' } };

const deniedIngestion: NonNullable<Extract<MonitoringReportTopologyNode, { kind: 'workspace' }>['workspaceSettings']> = {
  billableIngestion: { coverage: { state: 'permission-denied' } },
};

// @ts-expect-error A denied read cannot carry observed data, even an empty list.
const deniedData: MonitoringReportDetail<string[]> = { coverage: { state: 'permission-denied' }, data: [] };

const performanceInput: MonitoringReportDataCollectionInput = {
  kind: 'performance-counters',
  samplingIntervalSeconds: 10,
  counterSpecifierCount: 40,
};

void emailReceiver;
void phoneReceiver;
void deniedIngestion;
void deniedData;
void performanceInput;

declare const summaryBinding: MonitoringReportDetailBinding;

if (isMonitoringReportDetailIndex(received, summaryBinding)) {
  const index: MonitoringReportDetailIndex = received;
  if (isMonitoringReportDetailPage(received, index)) {
    const page: MonitoringReportDetailPage = received;
    if (page.section === 'activity') {
      const first: number | undefined = page.rows[0]?.knownDurationCount;
      void first;
    }
  }
}

// @ts-expect-error Unattributed callers cannot carry actor identifiers.
const unknownCaller: MonitoringReportDetailCaller = { kind: 'unknown', actorId: 'a'.repeat(64) };
// @ts-expect-error An unobserved alert history cannot carry page counts.
const unobservedDetail: MonitoringReportDetailIndex['activity'] = { coverage: { state: 'permission-denied' }, pages: [] };

void unknownCaller;
void unobservedDetail;

// External monitoring: presence-only evidence never marks a resource, and stored input never carries external credit.
const externalEvidence: MonitoringReportResourceExternalEvidence = {
  service: 'datadog',
  kinds: ['agent-extension', 'monitoring-tag'],
  path: 'configured',
};
// @ts-expect-error An alert relay shows possible presence only.
const relayOnRow: MonitoringReportResourceExternalEvidence = { service: 'grafana', kinds: ['alert-relay'], path: 'configured' };
// @ts-expect-error An external credit path names the service that earned it.
const anonymousCredit: MonitoringReportCreditPath = { kind: 'external' };
// @ts-expect-error A rule cause names its rule.
const ruleCause: MonitoringReportUnknownCause = { kind: 'rule' };
const answer: MonitoringExternalConfirmationInput = { service: 'datadog', scope: { kind: 'company' }, answer: 'notifies' };
// @ts-expect-error Version 2 input always carries its external evidence.
const versionTwo: MonitoringCoverageInput = {
  schemaVersion: 2,
  artifactGeneration: { runId: 'run-one', generatedAt: '2026-12-19T00:00:00.000Z' },
  scope: { providerName: ProviderName.Azure, providerScopeId: '11111111-1111-4111-8111-111111111111' },
  companyId: 'comp-example',
  rows: [],
  tagResources: [],
};
void externalEvidence;
void relayOnRow;
void anonymousCredit;
void ruleCause;
void answer;
void versionTwo;

// @ts-expect-error A Prometheus rule group summary carries counts, never its expressions.
const promExpression: MonitoringReportRuleSignal = { kind: 'prometheus', alertRuleCount: 1, clusterScoped: false, expression: 'up == 0' };
void promExpression;
