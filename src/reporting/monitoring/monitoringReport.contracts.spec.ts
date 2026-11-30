import {
  isMonitoringReportEvidenceV1,
  isMonitoringReportResponseV1,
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
