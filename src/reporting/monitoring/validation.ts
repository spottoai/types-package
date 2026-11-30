import type { ReportBoundedRows } from '../../common/boundedRows';
import { ProviderName } from '../../common/provider';
import { isBoundedRows, isFiniteNumber, type JsonRecord } from '../../common/validationHelpers';
import {
  hasExactlyKeys,
  isBoundedPlainText,
  isCalendarDate,
  isIanaTimeZone,
  isIsoUtcTimestamp,
  isPlainRecord,
  isReportEntityId,
  isReportGuid,
} from '../shared/reportingIds';
import {
  MONITORING_REPORT_CHANNELS,
  MONITORING_REPORT_CONFIGURATION_SOURCES,
  MONITORING_REPORT_COST_COMPONENTS,
  MONITORING_REPORT_LIMITS,
  MONITORING_REPORT_RULE_FAMILIES,
  MONITORING_REPORT_SCHEMA_VERSION,
  MONITORING_REPORT_SEVERITIES,
  MONITORING_REPORT_UNOBSERVED_STATES,
  type MonitoringReportActionV1,
  type MonitoringReportAlertActivityV1,
  type MonitoringReportAlertGroupV1,
  type MonitoringReportChangeAssociationV1,
  type MonitoringReportCostV1,
  type MonitoringReportEvidenceBindingV1,
  type MonitoringReportEvidenceRefV1,
  type MonitoringReportEvidenceV1,
  type MonitoringReportFindingV1,
  type MonitoringReportObservedCoverageV1,
  type MonitoringReportResponseV1,
  type MonitoringReportRuleInventoryV1,
  type MonitoringReportScopeV1,
  type MonitoringReportSourceCoverageV1,
  type MonitoringReportTargetV1,
  type MonitoringReportWindowV1,
} from './contracts';

const LIMITS = MONITORING_REPORT_LIMITS;
const MAX_HISTORY_MS = LIMITS.historyDays * 24 * 60 * 60 * 1000;
const CURRENCY_CODE = /^[A-Z]{3}$/;
const UNIT_RATE = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,12})?$/;

function hasShape(value: unknown, required: readonly string[], optional: readonly string[] = []): value is JsonRecord {
  return isPlainRecord(value) && Object.getPrototypeOf(value) === Object.prototype && hasExactlyKeys(value, required, optional);
}

const isOneOf = <T>(value: unknown, options: readonly T[]): value is T => options.includes(value as T);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const isId = (value: unknown): value is string => isReportEntityId(value) && !value.includes('..');
const isLabel = (value: unknown): value is string => isBoundedPlainText(value, 200);
const isExplanation = (value: unknown): value is string => isBoundedPlainText(value, 600);
const isOptional = <T>(value: unknown, validate: (value: unknown) => value is T): value is T | undefined => value === undefined || validate(value);
const isUnique = <T, K>(values: readonly T[], key: (value: T) => K): boolean => new Set(values.map(key)).size === values.length;

const isWindow = (value: unknown): value is MonitoringReportWindowV1 =>
  hasShape(value, ['fromInclusive', 'throughExclusive']) &&
  isIsoUtcTimestamp(value.fromInclusive) &&
  isIsoUtcTimestamp(value.throughExclusive) &&
  value.fromInclusive < value.throughExclusive;

const isHistoryWindow = (value: unknown): value is MonitoringReportWindowV1 =>
  isWindow(value) && Date.parse(value.throughExclusive) - Date.parse(value.fromInclusive) <= MAX_HISTORY_MS;

const isScope = (value: unknown): value is MonitoringReportScopeV1 =>
  hasShape(value, ['providerName', 'providerScopeId']) && value.providerName === ProviderName.Azure && isReportGuid(value.providerScopeId);

const isGeneration = (value: unknown): value is MonitoringReportEvidenceBindingV1['artifactGeneration'] =>
  hasShape(value, ['runId', 'generatedAt']) && isId(value.runId) && isIsoUtcTimestamp(value.generatedAt);

function isObservedCoverage(value: JsonRecord): value is JsonRecord & MonitoringReportObservedCoverageV1 {
  if (!isId(value.generationId) || !isIsoUtcTimestamp(value.observedAtUtc) || !isOptional(value.observedWindow, isWindow)) return false;
  if (value.observedWindow && value.observedWindow.throughExclusive > value.observedAtUtc) return false;
  if (value.state === 'complete') return !Object.prototype.hasOwnProperty.call(value, 'reason');
  if (value.state === 'partial') return isOneOf(value.reason, ['incomplete', 'truncated', 'scope-mismatch']);
  return value.state === 'stale' && value.reason === 'previous-observation';
}

function isSourceCoverage(value: unknown): value is MonitoringReportSourceCoverageV1 {
  if (
    !hasShape(value, ['source', 'coverage'], ['requestedWindow']) ||
    !isOneOf(value.source, MONITORING_REPORT_CONFIGURATION_SOURCES) ||
    !isOptional(value.requestedWindow, isWindow)
  )
    return false;

  const { coverage, requestedWindow } = value;
  return (
    (hasShape(coverage, ['state']) && isOneOf(coverage.state, MONITORING_REPORT_UNOBSERVED_STATES)) ||
    (hasShape(coverage, ['state', 'observedAtUtc', 'generationId'], ['observedWindow', 'reason']) &&
      isObservedCoverage(coverage) &&
      (coverage.state !== 'complete' || !requestedWindow || coversWindow(coverage.observedWindow, requestedWindow)))
  );
}

function coversWindow(observed: MonitoringReportWindowV1 | undefined, requested: MonitoringReportWindowV1): boolean {
  return !!observed && observed.fromInclusive <= requested.fromInclusive && observed.throughExclusive >= requested.throughExclusive;
}

function isRuleInventory(value: unknown): value is MonitoringReportRuleInventoryV1 {
  if (
    !hasShape(value, ['family'], ['inventoryCount', 'definitions']) ||
    !isOneOf(value.family, MONITORING_REPORT_RULE_FAMILIES) ||
    !isOptional(value.inventoryCount, isCount)
  )
    return false;
  const definitions = value.definitions;
  return (
    (definitions === undefined && value.inventoryCount !== undefined) ||
    (hasShape(definitions, ['enabled', 'disabled', 'stateUnknown']) &&
      isCount(definitions.enabled) &&
      isCount(definitions.disabled) &&
      isCount(definitions.stateUnknown) &&
      Number.isSafeInteger(definitions.enabled + definitions.disabled + definitions.stateUnknown))
  );
}

const isEvidenceRef = (value: unknown): value is MonitoringReportEvidenceRefV1 =>
  hasShape(value, ['source', 'evidenceId']) &&
  (value.source === 'alert-instances' || isOneOf(value.source, MONITORING_REPORT_CONFIGURATION_SOURCES)) &&
  isId(value.evidenceId);

function isEvidence(value: unknown, minimum = 1): value is MonitoringReportEvidenceRefV1[] {
  return (
    Array.isArray(value) &&
    value.length >= minimum &&
    value.length <= LIMITS.evidenceReferences &&
    !value.includes(undefined) &&
    value.every(isEvidenceRef) &&
    isUnique(value, item => `${item.source}:${item.evidenceId}`)
  );
}

const isTarget = (value: unknown): value is MonitoringReportTargetV1 =>
  hasShape(value, ['kind', 'id', 'label']) && isOneOf(value.kind, ['subscription', 'workload', 'resource']) && isId(value.id) && isLabel(value.label);

function isFinding(value: unknown): value is MonitoringReportFindingV1 {
  const keys = ['id', 'conditionId', 'title', 'target', 'criticality', 'environment', 'rule', 'telemetry', 'routing', 'evidence'];
  if (!hasShape(value, keys, ['responseContext']) || !isId(value.id) || !isId(value.conditionId) || !isLabel(value.title) || !isTarget(value.target))
    return false;
  const { environment, rule, telemetry, routing } = value;
  const knownEnvironment =
    hasShape(environment, ['value', 'source']) &&
    isOneOf(environment.value, ['production', 'non-production', 'mixed']) &&
    isOneOf(environment.source, ['approved-tag', 'estate-ontology']);
  const unknownEnvironment = hasShape(environment, ['value']) && environment.value === 'unknown';
  const matchedRule = hasShape(rule, ['state', 'ruleId']) && rule.state === 'configured-match' && isId(rule.ruleId);
  const missingRule = hasShape(rule, ['state', 'reason']) && rule.state === 'verified-gap' && isOneOf(rule.reason, ['missing-rule', 'disabled-only']);
  const unknownRule =
    hasShape(rule, ['state', 'reason']) &&
    rule.state === 'unverified' &&
    isOneOf(rule.reason, ['incomplete-configuration', 'scope-unresolved', 'eligibility-unresolved', 'access-unavailable']);
  return (
    isOneOf(value.criticality, ['critical', 'non-critical', 'unknown']) &&
    (knownEnvironment || unknownEnvironment) &&
    (matchedRule || missingRule || unknownRule) &&
    isTelemetry(telemetry) &&
    isRouting(routing) &&
    (value.responseContext === undefined || isResponseContext(value.responseContext)) &&
    isEvidence(value.evidence, unknownRule ? 0 : 1)
  );
}

function isTelemetry(value: unknown): boolean {
  if (!hasShape(value, ['path', 'flow']) || !isOneOf(value.path, ['configured', 'missing', 'unverified', 'not-required'])) return false;
  const flow = value.flow;
  return (
    (hasShape(flow, ['state']) && isOneOf(flow.state, ['unverified', 'not-required'])) ||
    (hasShape(flow, ['state', 'observedAtUtc']) && isOneOf(flow.state, ['observed', 'not-observed']) && isIsoUtcTimestamp(flow.observedAtUtc))
  );
}

function isRouting(value: unknown): boolean {
  if (
    !hasShape(value, ['state', 'suppression', 'delivery'], ['channels']) ||
    !isOneOf(value.state, ['configured', 'referenced', 'missing', 'disabled', 'unverified']) ||
    !isOneOf(value.suppression, ['suppressed', 'not-suppressed', 'unknown'])
  )
    return false;
  const { channels, delivery } = value;
  if (
    channels !== undefined &&
    (!Array.isArray(channels) ||
      channels.length > MONITORING_REPORT_CHANNELS.length ||
      channels.includes(undefined) ||
      !channels.every(channel => isOneOf(channel, MONITORING_REPORT_CHANNELS)) ||
      new Set(channels).size !== channels.length)
  )
    return false;
  return (
    (hasShape(delivery, ['state']) && delivery.state === 'unverified') ||
    (hasShape(delivery, ['state', 'method', 'verifiedAtUtc']) &&
      delivery.state === 'verified' &&
      isOneOf(delivery.method, ['route-test', 'condition-to-response-test', 'receipt']) &&
      isIsoUtcTimestamp(delivery.verifiedAtUtc))
  );
}

function isResponseContext(value: unknown): boolean {
  if (
    !hasShape(value, [], ['owner', 'detectionObjectiveSeconds', 'supportHours', 'runbookRef']) ||
    !isOptional(value.owner, isLabel) ||
    !isOptional(value.runbookRef, isId)
  )
    return false;
  if (value.detectionObjectiveSeconds !== undefined && (!isCount(value.detectionObjectiveSeconds) || value.detectionObjectiveSeconds === 0))
    return false;
  const { supportHours } = value;
  return (
    supportHours === undefined ||
    (hasShape(supportHours, ['summary', 'timeZone']) && isLabel(supportHours.summary) && isIanaTimeZone(supportHours.timeZone))
  );
}

function isAction(value: unknown): value is MonitoringReportActionV1 {
  return (
    hasShape(value, ['id', 'target', 'kind', 'priority', 'title', 'reason', 'verification', 'evidence'], ['suggestedOwner', 'findingId']) &&
    isId(value.id) &&
    isTarget(value.target) &&
    isOneOf(value.kind, ['verify', 'add-monitoring', 'fix-routing', 'review-alert', 'tune-alert', 'remove-alert', 'optimize-cost']) &&
    isOneOf(value.priority, [1, 2, 3, 4, 5]) &&
    isLabel(value.title) &&
    isExplanation(value.reason) &&
    isExplanation(value.verification) &&
    isOptional(value.suggestedOwner, isLabel) &&
    isOptional(value.findingId, isId) &&
    isEvidence(value.evidence, value.kind === 'verify' ? 0 : 1)
  );
}

function isConditionCounts(value: unknown): boolean {
  const keys = [
    'assessedCritical',
    'configuredMatches',
    'verifiedGaps',
    'unverified',
    'configuredRoutes',
    'verifiedRouteGaps',
    'deliveryVerified',
    'deliveryTested',
    'unknownCriticality',
  ];
  if (!hasShape(value, keys)) return false;
  const { assessedCritical, configuredMatches, verifiedGaps, unverified, configuredRoutes, verifiedRouteGaps, deliveryVerified } = value;
  return (
    isCount(assessedCritical) &&
    isCount(configuredMatches) &&
    isCount(verifiedGaps) &&
    isCount(unverified) &&
    configuredMatches + verifiedGaps + unverified === assessedCritical &&
    isCount(configuredRoutes) &&
    isCount(verifiedRouteGaps) &&
    configuredRoutes + verifiedRouteGaps <= assessedCritical &&
    isCount(deliveryVerified) &&
    deliveryVerified <= assessedCritical &&
    isCount(value.deliveryTested) &&
    value.deliveryTested <= deliveryVerified &&
    isCount(value.unknownCriticality)
  );
}

function isActivity(value: unknown, requestedWindow: MonitoringReportWindowV1): value is MonitoringReportAlertActivityV1 {
  if (hasShape(value, ['state']) && isOneOf(value.state, MONITORING_REPORT_UNOBSERVED_STATES)) return true;
  const required = [
    'state',
    'observedAtUtc',
    'generationId',
    'observedWindow',
    'firedCount',
    'unmatchedRuleCount',
    'ungroupedFireCount',
    'byDay',
    'bySeverity',
    'ruleTargetGroups',
  ];
  const optional = ['reason', 'activeConditionCount', 'openResponseCount', 'knownSuppressedCount', 'resolution', 'changeAssociations'];
  if (!hasShape(value, required, optional) || !isObservedCoverage(value) || !isWindow(value.observedWindow)) return false;

  const { firedCount, unmatchedRuleCount, ungroupedFireCount, knownSuppressedCount, observedWindow } = value;
  if (
    !isCount(firedCount) ||
    !isCount(unmatchedRuleCount) ||
    !isCount(ungroupedFireCount) ||
    unmatchedRuleCount > ungroupedFireCount ||
    ungroupedFireCount > firedCount
  )
    return false;
  if (!isOptional(knownSuppressedCount, isCount) || (knownSuppressedCount !== undefined && knownSuppressedCount > firedCount)) return false;
  if (!isOptional(value.activeConditionCount, isCount) || !isOptional(value.openResponseCount, isCount)) return false;
  if (value.state === 'complete' && !coversWindow(observedWindow, requestedWindow)) return false;

  return (
    (value.resolution === undefined || isResolution(value.resolution, firedCount)) &&
    isActivityBreakdowns(value, requestedWindow, observedWindow, firedCount) &&
    isActivityGroups(value.ruleTargetGroups, firedCount - ungroupedFireCount) &&
    (value.changeAssociations === undefined || isChangeAssociations(value.changeAssociations, requestedWindow, observedWindow))
  );
}

function isChangeAssociations(value: unknown, requested: MonitoringReportWindowV1, observed: MonitoringReportWindowV1): boolean {
  const isAssociation = (row: unknown): row is MonitoringReportChangeAssociationV1 => {
    if (
      !hasShape(row, ['id', 'target', 'firedAtUtc', 'classification', 'evidence'], ['changeAtUtc']) ||
      !isId(row.id) ||
      !isTarget(row.target) ||
      !isIsoUtcTimestamp(row.firedAtUtc) ||
      row.firedAtUtc < requested.fromInclusive ||
      row.firedAtUtc >= requested.throughExclusive ||
      row.firedAtUtc < observed.fromInclusive ||
      row.firedAtUtc >= observed.throughExclusive ||
      !isEvidence(row.evidence)
    )
      return false;

    if (row.classification === 'correlated') return isIsoUtcTimestamp(row.changeAtUtc) && row.evidence.some(ref => ref.source === 'change-history');
    return (
      row.classification === 'confirmed-expected' &&
      isOptional(row.changeAtUtc, isIsoUtcTimestamp) &&
      row.evidence.some(ref => ref.source === 'workload-context')
    );
  };

  return isRows(value, LIMITS.changeAssociations, isAssociation) && isUnique(value.rows, row => row.id);
}

function isResolution(value: unknown, firedCount: number): boolean {
  return (
    hasShape(value, ['knownDurationCount', 'shortLivedCount', 'shortLivedThresholdSeconds']) &&
    isCount(value.knownDurationCount) &&
    value.knownDurationCount <= firedCount &&
    isCount(value.shortLivedCount) &&
    value.shortLivedCount <= value.knownDurationCount &&
    isCount(value.shortLivedThresholdSeconds) &&
    value.shortLivedThresholdSeconds > 0
  );
}

function isActivityBreakdowns(
  value: JsonRecord,
  requested: MonitoringReportWindowV1,
  observed: MonitoringReportWindowV1,
  firedCount: number
): boolean {
  const start = requested.fromInclusive < observed.fromInclusive ? observed.fromInclusive : requested.fromInclusive;
  const end = requested.throughExclusive > observed.throughExclusive ? observed.throughExclusive : requested.throughExclusive;
  const { byDay, bySeverity } = value;
  if (
    !Array.isArray(byDay) ||
    byDay.length > LIMITS.utcDays ||
    byDay.includes(undefined) ||
    !Array.isArray(bySeverity) ||
    bySeverity.length > MONITORING_REPORT_SEVERITIES.length ||
    bySeverity.includes(undefined)
  )
    return false;

  return (
    byDay.every(
      row =>
        hasShape(row, ['utcDate', 'firedCount']) &&
        isCalendarDate(row.utcDate) &&
        start < end &&
        row.utcDate >= start.slice(0, 10) &&
        `${row.utcDate}T00:00:00.000Z` < end &&
        isCount(row.firedCount)
    ) &&
    isUnique(byDay, row => row.utcDate) &&
    byDay.reduce((total, row) => total + row.firedCount, 0) === firedCount &&
    bySeverity.every(
      row => hasShape(row, ['severity', 'firedCount']) && isOneOf(row.severity, MONITORING_REPORT_SEVERITIES) && isCount(row.firedCount)
    ) &&
    isUnique(bySeverity, row => row.severity) &&
    bySeverity.reduce((total, row) => total + row.firedCount, 0) === firedCount
  );
}

function isActivityGroups(value: unknown, groupedFireCount: number): boolean {
  const isGroup = (row: unknown): row is MonitoringReportAlertGroupV1 =>
    hasShape(row, ['ruleId', 'target', 'firedCount']) && isId(row.ruleId) && isTarget(row.target) && isCount(row.firedCount) && row.firedCount > 0;
  if (!isRows(value, LIMITS.ruleTargetGroups, isGroup)) return false;
  const shownFires = value.rows.reduce((total, row) => total + row.firedCount, 0);
  const reconciles = value.omittedCount === 0 ? shownFires === groupedFireCount : shownFires + value.omittedCount <= groupedFireCount;
  return (
    reconciles &&
    isUnique(value.rows, row => `${row.ruleId}:${row.target.kind}:${row.target.id}`) &&
    value.rows.every((row, index) => index === 0 || value.rows[index - 1].firedCount >= row.firedCount)
  );
}

function isCost(value: unknown): value is MonitoringReportCostV1 {
  if (!isPlainRecord(value) || Object.getPrototypeOf(value) !== Object.prototype) return false;
  const base = ['id', 'component', 'window', 'kind', 'status'];
  if (
    !isId(value.id) ||
    !isOptional(value.actionId, isId) ||
    !isOneOf(value.component, MONITORING_REPORT_COST_COMPONENTS) ||
    !isOneOf(value.kind, ['billed-spend', 'scenario-cost', 'scenario-savings']) ||
    !isWindow(value.window)
  )
    return false;
  if (value.status === 'unavailable') {
    return (
      hasShape(value, [...base, 'reason'], ['actionId']) &&
      isOneOf(value.reason, ['missing-billing', 'missing-rate', 'missing-quantity', 'unknown-currency'])
    );
  }
  if (
    value.status !== 'available' ||
    value.basis !== 'billed' ||
    typeof value.currencyCode !== 'string' ||
    !CURRENCY_CODE.test(value.currencyCode) ||
    !isOneOf(value.minorUnitScale, [0, 1, 2, 3, 4]) ||
    !isEvidence(value.evidence)
  )
    return false;

  const money = [...base, 'basis', 'currencyCode', 'minorUnitScale', 'evidence', 'provenance'];
  if (value.kind === 'billed-spend') {
    return (
      hasShape(value, [...money, 'amountMinor', 'attribution'], ['actionId']) &&
      value.provenance === 'billing-backed' &&
      value.evidence.some(ref => ref.source === 'billing') &&
      Number.isSafeInteger(value.amountMinor) &&
      isOneOf(value.attribution, ['direct', 'shared', 'unallocated'])
    );
  }
  return (
    hasShape(value, [...money, 'aggregation', 'minimumAmountMinor', 'maximumAmountMinor', 'region', 'rates'], ['actionId', 'assumptions']) &&
    isOneOf(value.provenance, ['retail-derived', 'estimated']) &&
    value.evidence.some(ref => ref.source === 'pricing' || (value.provenance === 'estimated' && ref.source === 'billing')) &&
    value.aggregation === 'standalone' &&
    isCount(value.minimumAmountMinor) &&
    isCount(value.maximumAmountMinor) &&
    value.minimumAmountMinor <= value.maximumAmountMinor &&
    isId(value.region) &&
    isRateInputs(value.rates) &&
    isOptional(value.assumptions, isExplanation)
  );
}

function isRateInputs(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= LIMITS.rateInputs &&
    !value.includes(undefined) &&
    value.every(
      rate =>
        hasShape(rate, ['meterId', 'unit', 'minimumQuantity', 'maximumQuantity', 'unitRate', 'rateAsOfUtc']) &&
        isId(rate.meterId) &&
        isLabel(rate.unit) &&
        isFiniteNumber(rate.minimumQuantity) &&
        isFiniteNumber(rate.maximumQuantity) &&
        rate.minimumQuantity >= 0 &&
        rate.minimumQuantity <= rate.maximumQuantity &&
        typeof rate.unitRate === 'string' &&
        UNIT_RATE.test(rate.unitRate) &&
        isIsoUtcTimestamp(rate.rateAsOfUtc)
    )
  );
}

function isRows<T>(value: unknown, limit: number, validate: (row: unknown) => row is T): value is ReportBoundedRows<T> {
  return (
    hasShape(value, ['totalCount', 'omittedCount', 'rows']) &&
    isCount(value.totalCount) &&
    isCount(value.omittedCount) &&
    isBoundedRows(value, limit, validate) &&
    !(value.rows as readonly unknown[]).includes(undefined)
  );
}

function isScopeData(value: unknown, window: MonitoringReportWindowV1): boolean {
  if (
    !hasShape(value, ['baselineVersion', 'sources', 'ruleInventory', 'criticalConditions', 'findings', 'actions', 'activity', 'costs']) ||
    !isId(value.baselineVersion)
  )
    return false;
  const { sources, ruleInventory, criticalConditions, findings, actions, activity, costs } = value;
  if (
    !Array.isArray(sources) ||
    sources.length > MONITORING_REPORT_CONFIGURATION_SOURCES.length ||
    sources.includes(undefined) ||
    !sources.every(isSourceCoverage) ||
    !isUnique(sources, row => row.source) ||
    !Array.isArray(ruleInventory) ||
    ruleInventory.length > MONITORING_REPORT_RULE_FAMILIES.length ||
    ruleInventory.includes(undefined) ||
    !ruleInventory.every(isRuleInventory) ||
    !isUnique(ruleInventory, row => row.family) ||
    !isConditionCounts(criticalConditions) ||
    !isRows(findings, LIMITS.findings, isFinding) ||
    !isRows(actions, LIMITS.actions, isAction) ||
    !isRows(costs, LIMITS.costs, isCost) ||
    !isActivity(activity, window)
  )
    return false;
  const sourceCoverage = new Map(sources.map(row => [row.source, row.coverage]));
  const knownEvidenceSources = (row: { evidence: MonitoringReportEvidenceRefV1[] }) =>
    row.evidence.every(ref => ref.source === 'alert-instances' || sourceCoverage.has(ref.source));
  const hasObservation = (source: MonitoringReportSourceCoverageV1['source']) => sourceCoverage.get(source)?.observedAtUtc !== undefined;
  return (
    ruleInventory.every(
      row => (row.inventoryCount === undefined || hasObservation('inventory')) && (row.definitions === undefined || hasObservation(row.family))
    ) &&
    isUnique(findings.rows, row => row.id) &&
    isUnique(actions.rows, row => row.id) &&
    isUnique(costs.rows, row => row.id) &&
    findings.rows.every(knownEvidenceSources) &&
    (!('changeAssociations' in activity) || !activity.changeAssociations || activity.changeAssociations.rows.every(knownEvidenceSources)) &&
    costs.rows.every(cost => {
      if (cost.status === 'unavailable') return true;
      if (!knownEvidenceSources(cost)) return false;
      const billing = cost.evidence.some(ref => ref.source === 'billing') && hasObservation('billing');
      const pricing = cost.evidence.some(ref => ref.source === 'pricing') && hasObservation('pricing');
      if (cost.provenance === 'billing-backed') return billing;
      return pricing || (cost.provenance === 'estimated' && billing);
    }) &&
    actions.rows.every(action => {
      if (!knownEvidenceSources(action)) return false;
      if (action.kind !== 'tune-alert' && action.kind !== 'remove-alert') return true;
      return activity.state === 'complete' && action.evidence.some(ref => ref.source === 'alert-instances');
    })
  );
}

/** Validates stored evidence. Pass the trusted read binding to verify identity as well as shape. */
export function isMonitoringReportEvidenceV1(value: unknown, expected?: MonitoringReportEvidenceBindingV1): value is MonitoringReportEvidenceV1 {
  if (
    !hasShape(value, ['schemaVersion', 'companyId', 'scope', 'artifactGeneration', 'window', 'report']) ||
    value.schemaVersion !== MONITORING_REPORT_SCHEMA_VERSION ||
    !isId(value.companyId) ||
    !isScope(value.scope) ||
    !isGeneration(value.artifactGeneration) ||
    !isHistoryWindow(value.window)
  )
    return false;

  if (
    expected &&
    (value.companyId !== expected.companyId ||
      value.scope.providerName !== expected.scope.providerName ||
      value.scope.providerScopeId.toLowerCase() !== expected.scope.providerScopeId.toLowerCase() ||
      value.artifactGeneration.runId !== expected.artifactGeneration.runId ||
      value.artifactGeneration.generatedAt !== expected.artifactGeneration.generatedAt)
  )
    return false;

  return isScopeData(value.report, value.window);
}

/** Validates the authorized report projection. Authorization still happens in the serving application. */
export function isMonitoringReportResponseV1(value: unknown): value is MonitoringReportResponseV1 {
  if (
    !hasShape(value, ['schemaVersion', 'companyId', 'window', 'results']) ||
    value.schemaVersion !== MONITORING_REPORT_SCHEMA_VERSION ||
    !isId(value.companyId) ||
    !isHistoryWindow(value.window) ||
    !Array.isArray(value.results) ||
    value.results.length > LIMITS.scopes ||
    value.results.includes(undefined)
  )
    return false;

  const window = value.window;
  return (
    value.results.every(result => {
      if (hasShape(result, ['state', 'scope', 'reason']) && result.state === 'unavailable')
        return isScope(result.scope) && isOneOf(result.reason, ['not-collected', 'permission-denied', 'unavailable', 'unsupported']);
      return (
        hasShape(result, ['state', 'scope', 'artifactGeneration', 'report']) &&
        result.state === 'available' &&
        isScope(result.scope) &&
        isGeneration(result.artifactGeneration) &&
        isScopeData(result.report, window)
      );
    }) && isUnique(value.results, result => result.scope.providerScopeId.toLowerCase())
  );
}
