import {
  MONITORING_REPORT_POSTURE_POLICY,
  type MonitoringReportAlertActivity,
  type MonitoringReportPosture,
  type MonitoringReportPostureInputs,
  type MonitoringReportPosturePolicy,
  type MonitoringReportWindow,
} from './contracts';

/** Reconciles the posture inputs with the alert activity published for one subscription. */
export function monitoringReportPostureBurden(
  activity: MonitoringReportAlertActivity,
  window: MonitoringReportWindow
): MonitoringReportPostureInputs['burden'] {
  const observed = 'firedCount' in activity;
  const complete =
    observed &&
    activity.state === 'complete' &&
    activity.observedWindow.fromInclusive <= window.fromInclusive &&
    activity.observedWindow.throughExclusive >= window.throughExclusive &&
    Date.parse(window.throughExclusive) - Date.parse(window.fromInclusive) === MONITORING_REPORT_POSTURE_POLICY.windowDays * 86_400_000;
  return {
    scopeCount: 1,
    observedScopeCount: Number(observed),
    completeWindowScopeCount: Number(complete),
    groupableWindowScopeCount: Number(complete && activity.ungroupedFireCount === 0),
    observedFireCount: observed ? activity.firedCount : 0,
    busiestCompleteWindowGroupFireCount: complete ? (activity.ruleTargetGroups.rows[0]?.firedCount ?? 0) : 0,
    ungroupedFireCount: observed ? activity.ungroupedFireCount : 0,
  };
}

/** Uses the approved critical coverage and observed firing burden axes. */
export function deriveMonitoringReportPosture(
  { coverage, burden }: MonitoringReportPostureInputs,
  policy: MonitoringReportPosturePolicy = MONITORING_REPORT_POSTURE_POLICY
): MonitoringReportPosture {
  const hasAdequateCoverage = coverage.assessedCritical > 0 && coverage.covered === coverage.assessedCritical && coverage.unknownCriticality === 0;
  const coverageAxis = coverage.gaps > 0 ? 'limited' : hasAdequateCoverage ? 'adequate' : 'unplaced';
  const burdenAxis =
    burden.busiestCompleteWindowGroupFireCount >= policy.reviewFireCount
      ? 'high'
      : burden.groupableWindowScopeCount === burden.scopeCount
        ? 'below-review-threshold'
        : 'unplaced';
  let position: MonitoringReportPosture['position'] = 'unplaced';
  if (coverageAxis !== 'unplaced' && burdenAxis !== 'unplaced') {
    const highBurden = burdenAxis === 'high';
    position = coverageAxis === 'limited' ? (highBurden ? 'firefighting' : 'dark') : highBurden ? 'noisy' : 'healthy';
  }
  return { policy, coverage, burden, coverageAxis, burdenAxis, position };
}

/** A company view combines scopes assessed under the same policy and takes the largest individual rule/target group. */
export function mergeMonitoringReportPostures(parts: readonly MonitoringReportPosture[]): MonitoringReportPosture | undefined {
  const policy = parts[0]?.policy;
  if (!policy || parts.some(part => part.policy.version !== policy.version)) return undefined;
  const sumCoverage = (key: keyof MonitoringReportPostureInputs['coverage']) => parts.reduce((sum, part) => sum + part.coverage[key], 0);
  const sumBurden = (key: keyof MonitoringReportPostureInputs['burden']) => parts.reduce((sum, part) => sum + part.burden[key], 0);
  return deriveMonitoringReportPosture(
    {
      coverage: {
        assessedCritical: sumCoverage('assessedCritical'),
        covered: sumCoverage('covered'),
        gaps: sumCoverage('gaps'),
        unverified: sumCoverage('unverified'),
        unknownCriticality: sumCoverage('unknownCriticality'),
        deliveryTested: sumCoverage('deliveryTested'),
      },
      burden: {
        scopeCount: sumBurden('scopeCount'),
        observedScopeCount: sumBurden('observedScopeCount'),
        completeWindowScopeCount: sumBurden('completeWindowScopeCount'),
        groupableWindowScopeCount: sumBurden('groupableWindowScopeCount'),
        observedFireCount: sumBurden('observedFireCount'),
        busiestCompleteWindowGroupFireCount: parts.reduce((peak, part) => Math.max(peak, part.burden.busiestCompleteWindowGroupFireCount), 0),
        ungroupedFireCount: sumBurden('ungroupedFireCount'),
      },
    },
    policy
  );
}
