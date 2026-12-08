import type { MonitoringReportRule, MonitoringReportScopeData, MonitoringReportTopologyNode } from './contracts';

/**
 * Withholds the details of map nodes resolved in other subscriptions that the reader may not see. Each hidden node
 * becomes an opaque reference (an action group becomes `referenced` with a generic label), and findings whose rule
 * notifies a hidden action group lose the channels read from it while keeping their route state, so condition counts
 * still reconcile. Affected rule assessments become unverified. Withhold the readiness aggregate because its full
 * rule population cannot be redacted by visible row.
 * The API passes the nodes whose scope the caller cannot view; unattended reports pass every
 * external node.
 */
export function withholdMonitoringReportNodes(report: MonitoringReportScopeData, hiddenNodeIds: ReadonlySet<string>): MonitoringReportScopeData {
  if (!hiddenNodeIds.size || !report.topology) return report;
  const nodes = report.topology.nodes.rows.map((node): MonitoringReportTopologyNode => {
    if (!hiddenNodeIds.has(node.id)) return node;
    switch (node.kind) {
      case 'action-group':
        return {
          id: node.id,
          kind: 'action-group',
          label: 'Action group in another subscription',
          routing: { state: 'referenced', reason: 'outside-authorized-scope' },
        };
      case 'resource':
        return { id: node.id, kind: 'resource', label: 'Resource in another subscription', pathState: 'unknown' };
      case 'diagnostic-destination':
        return { id: node.id, kind: 'diagnostic-destination', label: 'Destination in another subscription', destinationKind: node.destinationKind };
      case 'alert-rule':
        return { id: node.id, kind: 'alert-rule', label: 'Rule in another subscription' };
      case 'telemetry-component':
      case 'workspace':
      case 'data-collection-rule':
        return { id: node.id, kind: node.kind, label: 'Resource in another subscription' };
      default:
        return node;
    }
  });
  const hiddenRuleIds = new Set(
    (report.rules?.rows ?? []).filter(rule => rule.actionGroupIds.some(id => hiddenNodeIds.has(id))).map(rule => rule.id)
  );
  const rules = report.rules && {
    ...report.rules,
    rows: report.rules.rows.map(
      (rule): MonitoringReportRule =>
        rule.effectiveRouting && hiddenRuleIds.has(rule.id)
          ? { ...rule, effectiveRouting: { state: 'unverified', reason: 'outside-authorized-scope' } }
          : rule
    ),
  };
  const findings = report.findings.rows.map(finding => {
    if (finding.rule.state !== 'configured-match' || !hiddenRuleIds.has(finding.rule.ruleId) || !finding.routing.channels) return finding;
    const routing = { ...finding.routing };
    delete routing.channels;
    return { ...finding, routing };
  });
  const scopedReport = {
    ...report,
    ...(rules && { rules }),
    findings: { ...report.findings, rows: findings },
    topology: { ...report.topology, nodes: { ...report.topology.nodes, rows: nodes } },
  };
  delete scopedReport.responseReadiness;
  return scopedReport;
}
