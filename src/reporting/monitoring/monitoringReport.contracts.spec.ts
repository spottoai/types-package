import {
  isMonitoringReportEvidenceV1,
  isMonitoringReportResponseV1,
  isMonitoringLiveOpenAlertsResponseV1,
  type MonitoringLiveOpenAlertsResponseV1,
  type MonitoringReportObservedOpenAlertsV1,
  type MonitoringReportRuleSignalV1,
  type MonitoringReportTopologyEdgeV1,
  type MonitoringReportTopologyNodeV1,
  type MonitoringReportAlertActivityV1,
  type MonitoringReportCostV1,
  type MonitoringReportEvidenceV1,
  type MonitoringReportResponseV1,
  type MonitoringReportRoutingV1,
} from '../../index';

declare const received: unknown;

if (isMonitoringReportEvidenceV1(received)) {
  const report: MonitoringReportEvidenceV1 = received;
  void report;
}

if (isMonitoringReportResponseV1(received)) {
  const report: MonitoringReportResponseV1 = received;
  void report;
}

// @ts-expect-error A disabled collection does not establish a fire count.
const disabled: MonitoringReportAlertActivityV1 = { state: 'disabled', firedCount: 0 };

// @ts-expect-error A destination reference is not proof of delivery.
const routing: MonitoringReportRoutingV1 = { state: 'referenced', suppression: 'unknown', delivery: { state: 'verified' } };

const unknownPrice: MonitoringReportCostV1 = {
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

const signal: MonitoringReportRuleSignalV1 = {
  kind: 'log-search',
  tables: ['Heartbeat'],
  // @ts-expect-error Query text has no field in the contract.
  query: 'Heartbeat | take 1',
};

// @ts-expect-error An inferred edge needs a supported edge kind.
const edge: MonitoringReportTopologyEdgeV1 = { id: 'e', kind: 'pages', from: 'a', to: 'b', evidence: 'inferred', source: 'telemetry' };

// @ts-expect-error A resource node must state the coverage of its path.
const resourceWithoutPath: MonitoringReportTopologyNodeV1 = { id: 'r', kind: 'resource', label: 'VM' };

// @ts-expect-error A route node must state whether the destination was resolved.
const groupWithoutRouting: MonitoringReportTopologyNodeV1 = { id: 'g', kind: 'action-group', label: 'Action group' };

declare const live: unknown;
if (isMonitoringLiveOpenAlertsResponseV1(live)) {
  const response: MonitoringLiveOpenAlertsResponseV1 = live;
  void response;
}

declare const alertObservation: MonitoringReportObservedOpenAlertsV1;
declare const alertRead: Pick<MonitoringLiveOpenAlertsResponseV1, 'schemaVersion' | 'companyId' | 'scope' | 'window'>;

// @ts-expect-error Scan fallback requires a reason for the failed live read.
const fallbackWithoutReason: MonitoringLiveOpenAlertsResponseV1 = { ...alertRead, origin: 'scan', openAlerts: alertObservation };

// @ts-expect-error An unavailable response cannot carry observed counts.
const unavailableWithObservation: MonitoringLiveOpenAlertsResponseV1 = {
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
