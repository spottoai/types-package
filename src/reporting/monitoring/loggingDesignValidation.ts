import { isBoundedRows, isFiniteNumber } from '../../common/validationHelpers';
import { hasExactlyKeys, isBoundedPlainText, isCalendarDate, isIsoUtcTimestamp, isPlainRecord, isReportEntityId } from '../shared/reportingIds';
import { MONITORING_REPORT_WORKSPACE_TABLE_PLANS, type MonitoringReportWindow } from './contracts';
import {
  MONITORING_LOGGING_DESIGN_CHECK_STATES,
  MONITORING_LOGGING_DESIGN_CHECKS,
  MONITORING_LOGGING_DESIGN_GROUPS,
  MONITORING_LOGGING_EVIDENCE_SOURCES,
  MONITORING_LOGGING_SAVING_KINDS,
  MONITORING_LOGGING_SAVING_RULES,
  MONITORING_LOGGING_SAVINGS_GATES,
  MONITORING_LOGGING_WAVE_KINDS,
  type MonitoringLoggingDesignPolicy,
  type MonitoringLoggingSpendMateriality,
} from './loggingDesign';

const oneOf = <T>(value: unknown, options: readonly T[]): value is T => options.includes(value as T);
const nonNegative = (value: unknown): value is number => isFiniteNumber(value) && value >= 0;
const count = (value: unknown): value is number => nonNegative(value) && Number.isSafeInteger(value);
const percent = (value: unknown): value is number => nonNegative(value) && value <= 100;
const text = (value: unknown): value is string => isBoundedPlainText(value, 200);
const explanation = (value: unknown): value is string => isBoundedPlainText(value, 600);
const currency = (value: unknown): value is string => typeof value === 'string' && /^[A-Z]{3}$/.test(value);
const scale = (value: unknown): boolean => oneOf(value, [0, 1, 2, 3, 4]);
const optional = (value: unknown, validate: (value: unknown) => boolean): boolean => value === undefined || validate(value);
const boolean = (value: unknown): value is boolean => typeof value === 'boolean';
const region = (value: unknown): value is string => isBoundedPlainText(value, 80);
const plan = (value: unknown): boolean => oneOf(value, MONITORING_REPORT_WORKSPACE_TABLE_PLANS);

function shape(value: unknown, required: readonly string[], optionalKeys: readonly string[] = []): value is Record<string, unknown> {
  return isPlainRecord(value) && Object.getPrototypeOf(value) === Object.prototype && hasExactlyKeys(value, required, optionalKeys);
}

function uniqueList<T>(value: unknown, limit: number, valid: (value: unknown) => value is T): value is T[] {
  return Array.isArray(value) && value.length <= limit && new Set(value).size === value.length && value.every(valid);
}

const ids = (value: unknown): value is string[] => uniqueList(value, 25, isReportEntityId);
const window = (value: unknown): value is MonitoringReportWindow =>
  shape(value, ['fromInclusive', 'throughExclusive']) &&
  isIsoUtcTimestamp(value.fromInclusive) &&
  isIsoUtcTimestamp(value.throughExclusive) &&
  value.fromInclusive < value.throughExclusive;

function isMaterialityBand(value: unknown): value is MonitoringLoggingSpendMateriality['high'] {
  return shape(value, ['monthlyAmountMinor', 'sharePercent']) && count(value.monthlyAmountMinor) && percent(value.sharePercent);
}

function isMateriality(value: unknown): value is MonitoringLoggingSpendMateriality {
  return (
    shape(value, ['currencyCode', 'minorUnitScale', 'medium', 'high']) &&
    currency(value.currencyCode) &&
    scale(value.minorUnitScale) &&
    isMaterialityBand(value.medium) &&
    isMaterialityBand(value.high) &&
    value.high.monthlyAmountMinor >= value.medium.monthlyAmountMinor &&
    value.high.sharePercent >= value.medium.sharePercent
  );
}

const policyFields = [
  'allowedGeographies',
  'requireRegionalColocation',
  'separateProduction',
  'securityDestination',
  'accessMode',
  'namingConvention',
  'productionRetention',
  'spendMateriality',
] as const satisfies readonly (keyof MonitoringLoggingDesignPolicy)[];

export const isMonitoringLoggingDesignRevision = (value: unknown): value is string => isBoundedPlainText(value, 160);

export function isMonitoringLoggingDesignPolicy(value: unknown): value is MonitoringLoggingDesignPolicy {
  if (!shape(value, [], policyFields)) return false;
  const { namingConvention, productionRetention } = value;
  return (
    (value.allowedGeographies === undefined || (uniqueList(value.allowedGeographies, 40, region) && value.allowedGeographies.length > 0)) &&
    optional(value.requireRegionalColocation, boolean) &&
    optional(value.separateProduction, boolean) &&
    optional(value.securityDestination, choice => oneOf(choice, ['separate', 'shared', 'evaluate-commitment'])) &&
    optional(value.accessMode, choice => oneOf(choice, ['resource-context', 'workspace'])) &&
    (namingConvention === undefined ||
      (shape(namingConvention, ['kind']) && oneOf(namingConvention.kind, ['caf', 'law'])) ||
      (shape(namingConvention, ['kind', 'pattern']) && namingConvention.kind === 'custom' && isBoundedPlainText(namingConvention.pattern, 160))) &&
    (productionRetention === undefined ||
      (shape(productionRetention, [], ['auditMinimumDays', 'securityMinimumDays']) &&
        Object.values(productionRetention).every(days => count(days) && days > 0))) &&
    optional(value.spendMateriality, isMateriality)
  );
}

type Row = Record<string, unknown>;
const uniqueRowIds = (items: Row[]): boolean => new Set(items.map(item => item.id)).size === items.length;
const rows = (value: unknown, limit: number, valid: (value: unknown) => value is Row): boolean =>
  shape(value, ['totalCount', 'rows', 'omittedCount']) && count(value.totalCount) && count(value.omittedCount) && isBoundedRows(value, limit, valid);

function evidence(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length <= 12 &&
    value.every(item => shape(item, ['source', 'id']) && oneOf(item.source, MONITORING_LOGGING_EVIDENCE_SOURCES) && isReportEntityId(item.id)) &&
    new Set(value.map(item => `${item.source}:${item.id}`)).size === value.length
  );
}

const knownCheckGroups: ReadonlyMap<string, string> = new Map(MONITORING_LOGGING_DESIGN_CHECKS.map(check => [check.id, check.group]));

function isCheck(value: unknown): value is Row {
  return (
    shape(value, ['id', 'group', 'state', 'title', 'explanation', 'evidence', 'affectedNodeIds'], ['affectedNodeCount', 'guidanceUrl', 'fix']) &&
    isReportEntityId(value.id) &&
    oneOf(value.group, MONITORING_LOGGING_DESIGN_GROUPS) &&
    (knownCheckGroups.get(value.id) ?? value.group) === value.group &&
    oneOf(value.state, MONITORING_LOGGING_DESIGN_CHECK_STATES) &&
    text(value.title) &&
    explanation(value.explanation) &&
    evidence(value.evidence) &&
    ids(value.affectedNodeIds) &&
    optional(value.affectedNodeCount, total => count(total) && total >= (value.affectedNodeIds as string[]).length) &&
    optional(value.guidanceUrl, url => isBoundedPlainText(url, 512) && /^https:\/\/learn\.microsoft\.com\//i.test(url)) &&
    optional(
      value.fix,
      fix => shape(fix, ['kind', 'description']) && oneOf(fix.kind, ['review', 'configuration', 'retire-reminder']) && explanation(fix.description)
    )
  );
}

type CheckCounts = Record<(typeof MONITORING_LOGGING_DESIGN_CHECK_STATES)[number], number>;
function isCheckCounts(value: unknown): value is CheckCounts {
  return shape(value, MONITORING_LOGGING_DESIGN_CHECK_STATES) && MONITORING_LOGGING_DESIGN_CHECK_STATES.every(state => count(value[state]));
}

function isScore(value: unknown): boolean {
  if (!shape(value, ['counts', 'groups', 'provisional'], ['bounds', 'topCheckId'])) return false;
  const { counts, groups, bounds } = value;
  if (!isCheckCounts(counts) || !Array.isArray(groups) || groups.length > MONITORING_LOGGING_DESIGN_GROUPS.length || !boolean(value.provisional))
    return false;
  const validGroup = (group: unknown): group is { group: string; weight: number; counts: CheckCounts } =>
    shape(group, ['group', 'weight', 'counts']) &&
    oneOf(group.group, MONITORING_LOGGING_DESIGN_GROUPS) &&
    percent(group.weight) &&
    isCheckCounts(group.counts);
  if (!groups.every(validGroup) || new Set(groups.map(group => group.group)).size !== groups.length) return false;
  if (!MONITORING_LOGGING_DESIGN_CHECK_STATES.every(state => counts[state] === groups.reduce((sum, group) => sum + group.counts[state], 0)))
    return false;
  if ((counts.unknown > 0 && !value.provisional) || !optional(value.topCheckId, isReportEntityId)) return false;
  return (
    bounds === undefined ||
    (shape(bounds, ['minimum', 'maximum']) &&
      percent(bounds.minimum) &&
      percent(bounds.maximum) &&
      bounds.minimum <= bounds.maximum &&
      (value.provisional || bounds.minimum === bounds.maximum) &&
      groups.some(group => group.weight > 0 && Object.values(group.counts).some(total => total > 0)))
  );
}

function isRegion(value: unknown): value is Row {
  return (
    shape(value, ['region', 'resourceCount'], ['geography', 'monitoringOnly']) &&
    region(value.region) &&
    count(value.resourceCount) &&
    optional(value.geography, region) &&
    optional(value.monitoringOnly, boolean)
  );
}

const mechanism = (value: unknown): boolean =>
  oneOf(value, ['application-insights', 'diagnostic-settings', 'data-collection-rule', 'machine-agent', 'container-apps']);
const environment = (value: unknown): boolean => oneOf(value, ['production', 'non-production', 'unknown']);

function isRoute(value: unknown): value is Row {
  if (!isPlainRecord(value) || !isReportEntityId(value.id) || !isReportEntityId(value.sourceNodeId) || !mechanism(value.mechanism)) return false;
  if (!optional(value.sourceRegion, region) || !optional(value.sourceGeography, region)) return false;
  const required = ['id', 'sourceNodeId', 'mechanism', 'state'];
  const optionalKeys = ['sourceRegion', 'sourceGeography'];
  if (oneOf(value.state, ['no-storage', 'unresolved', 'unread'])) return shape(value, required, optionalKeys);
  return (
    oneOf(value.state, ['configured', 'observed']) &&
    shape(value, [...required, 'destinationNodeId', 'placement'], [...optionalKeys, 'destinationRegion', 'destinationGeography']) &&
    isReportEntityId(value.destinationNodeId) &&
    optional(value.destinationRegion, region) &&
    optional(value.destinationGeography, region) &&
    oneOf(value.placement, ['allowed', 'in-geography-cross-region', 'crossing-to-review', 'outside-policy', 'unknown'])
  );
}

function isBlueprint(value: unknown): boolean {
  if (!shape(value, ['answers', 'workspaces', 'applicationInsights', 'routes'], ['policyRevision']) || !optional(value.policyRevision, text))
    return false;
  const { answers } = value;
  if (
    !Array.isArray(answers) ||
    answers.length > policyFields.length ||
    !answers.every(
      answer =>
        shape(answer, ['key', 'source']) &&
        oneOf(answer.key, policyFields) &&
        oneOf(answer.source, ['company-policy', 'provider-guidance', 'inventory-default'])
    ) ||
    new Set(answers.map(answer => answer.key)).size !== answers.length ||
    (answers.some(answer => answer.source === 'company-policy') && value.policyRevision === undefined)
  )
    return false;
  return (
    rows(
      value.workspaces,
      100,
      (item): item is Row =>
        shape(item, ['id', 'geography', 'environment', 'purpose', 'checkIds'], ['region']) &&
        isReportEntityId(item.id) &&
        region(item.geography) &&
        optional(item.region, region) &&
        (environment(item.environment) || item.environment === 'shared') &&
        oneOf(item.purpose, ['operations', 'security', 'combined']) &&
        ids(item.checkIds)
    ) &&
    rows(
      value.applicationInsights,
      200,
      (item): item is Row =>
        shape(item, ['id', 'workloadId', 'workspaceId', 'environment']) &&
        isReportEntityId(item.id) &&
        isReportEntityId(item.workloadId) &&
        isReportEntityId(item.workspaceId) &&
        environment(item.environment)
    ) &&
    rows(
      value.routes,
      500,
      (item): item is Row =>
        shape(item, ['fromNodeId', 'workspaceId', 'mechanism', 'checkIds']) &&
        isReportEntityId(item.fromNodeId) &&
        isReportEntityId(item.workspaceId) &&
        mechanism(item.mechanism) &&
        ids(item.checkIds)
    )
  );
}

function isDuplicate(value: unknown): value is Row {
  if (
    !isPlainRecord(value) ||
    !isReportEntityId(value.id) ||
    !isReportEntityId(value.sourceNodeId) ||
    !ids(value.destinationNodeIds) ||
    value.destinationNodeIds.length < 2 ||
    !text(value.category) ||
    !evidence(value.evidence)
  )
    return false;
  const base = ['id', 'sourceNodeId', 'destinationNodeIds', 'category', 'evidence', 'state'];
  if (
    !optional(
      value.exception,
      exception =>
        shape(exception, ['approvedByUserId', 'approvedAtUtc', 'reason']) &&
        text(exception.approvedByUserId) &&
        isIsoUtcTimestamp(exception.approvedAtUtc) &&
        explanation(exception.reason)
    )
  )
    return false;
  if (oneOf(value.state, ['configured-overlap', 'observed-overlap'])) return shape(value, base, ['exception']);
  return (
    value.state === 'confirmed-copy' &&
    shape(value, [...base, 'confirmation'], ['exception', 'billableDuplicateGB']) &&
    oneOf(value.confirmation, ['confirmed-routes', 'matching-records']) &&
    optional(value.billableDuplicateGB, nonNegative)
  );
}

function isRate(value: unknown): value is Row {
  return (
    shape(value, ['provenance', 'region', 'currencyCode', 'unitRate', 'asOfUtc'], ['meterId']) &&
    oneOf(value.provenance, ['billing-effective', 'retail']) &&
    region(value.region) &&
    currency(value.currencyCode) &&
    typeof value.unitRate === 'string' &&
    /^(?:0|[1-9]\d{0,11})(?:\.\d{1,12})?$/.test(value.unitRate) &&
    isIsoUtcTimestamp(value.asOfUtc) &&
    optional(value.meterId, isReportEntityId) &&
    (value.provenance !== 'retail' || value.meterId !== undefined)
  );
}

function isSpendRow(value: unknown): value is Row {
  return (
    shape(value, ['id', 'label', 'workspaceId', 'billableGB'], ['plan', 'sourceNodeId', 'allocatedEstimate']) &&
    isReportEntityId(value.id) &&
    text(value.label) &&
    isReportEntityId(value.workspaceId) &&
    nonNegative(value.billableGB) &&
    optional(value.plan, plan) &&
    optional(value.sourceNodeId, isReportEntityId) &&
    optional(
      value.allocatedEstimate,
      amount =>
        shape(amount, ['amountMinor', 'minorUnitScale', 'rate']) && count(amount.amountMinor) && scale(amount.minorUnitScale) && isRate(amount.rate)
    )
  );
}

function isSpend(value: unknown): boolean {
  if (
    !shape(value, ['evidenceLevel', 'queryCoverage'], ['breakdown', 'dailyUsage']) ||
    !oneOf(value.queryCoverage, ['complete', 'partial', 'permission-denied', 'not-collected', 'unavailable'])
  )
    return false;
  if (oneOf(value.evidenceLevel, ['billing-only', 'configuration'])) {
    return value.breakdown === undefined && value.dailyUsage === undefined && !oneOf(value.queryCoverage, ['complete', 'partial']);
  }
  const breakdowns = ['byTable', 'byResource', 'byVerbosity'] as const;
  return (
    value.evidenceLevel === 'log-query' &&
    oneOf(value.queryCoverage, ['complete', 'partial']) &&
    optional(
      value.breakdown,
      breakdown =>
        shape(breakdown, ['window'], breakdowns) &&
        window(breakdown.window) &&
        breakdowns.every(key => optional(breakdown[key], collection => rows(collection, 500, isSpendRow)))
    ) &&
    optional(value.dailyUsage, collection =>
      rows(
        collection,
        2000,
        (item): item is Row =>
          shape(item, ['date', 'workspaceId', 'table', 'billableGB'], ['plan']) &&
          isCalendarDate(item.date) &&
          isReportEntityId(item.workspaceId) &&
          text(item.table) &&
          nonNegative(item.billableGB) &&
          optional(item.plan, plan)
      )
    )
  );
}

function isSaving(value: unknown): value is Row {
  if (
    !isPlainRecord(value) ||
    !isReportEntityId(value.id) ||
    !isReportEntityId(value.workspaceId) ||
    !text(value.title) ||
    !optional(value.preferredChangeId, isReportEntityId) ||
    !optional(value.kind, kind => oneOf(kind, MONITORING_LOGGING_SAVING_KINDS))
  )
    return false;
  const { gates } = value;
  const kindGates: readonly string[] | undefined =
    value.kind === undefined ? undefined : MONITORING_LOGGING_SAVING_RULES[value.kind as keyof typeof MONITORING_LOGGING_SAVING_RULES].gates;
  if (
    !Array.isArray(gates) ||
    (gates.length === 0 && kindGates?.length !== 0) ||
    gates.length > MONITORING_LOGGING_SAVINGS_GATES.length ||
    !gates.every(
      gate =>
        shape(gate, ['kind', 'state'], ['explanation']) &&
        oneOf(gate.kind, MONITORING_LOGGING_SAVINGS_GATES) &&
        oneOf(gate.state, ['passed', 'blocked', 'unverified']) &&
        optional(gate.explanation, explanation)
    ) ||
    new Set(gates.map(gate => gate.kind)).size !== gates.length ||
    (kindGates !== undefined && (gates.length !== kindGates.length || !gates.every(gate => kindGates.includes(gate.kind))))
  )
    return false;
  const base = ['id', 'workspaceId', 'title', 'gates', 'state'];
  if (oneOf(value.state, ['needs-review', 'blocked'])) return shape(value, base, ['kind', 'preferredChangeId']);
  if (
    value.state !== 'estimated' ||
    !shape(value, [...base, 'impact', 'materiality', 'observationWindow', 'inputs', 'monthlyAmount'], ['kind', 'preferredChangeId']) ||
    !gates.every(gate => gate.state === 'passed') ||
    !oneOf(value.impact, ['low', 'medium', 'high']) ||
    !isMateriality(value.materiality) ||
    !window(value.observationWindow)
  )
    return false;
  const { inputs, monthlyAmount, materiality } = value;
  if (
    !shape(monthlyAmount, ['minimumMinor', 'maximumMinor', 'currencyCode', 'minorUnitScale']) ||
    !count(monthlyAmount.minimumMinor) ||
    !count(monthlyAmount.maximumMinor) ||
    monthlyAmount.minimumMinor > monthlyAmount.maximumMinor ||
    monthlyAmount.currencyCode !== materiality.currencyCode ||
    monthlyAmount.minorUnitScale !== materiality.minorUnitScale
  )
    return false;
  return (
    shape(inputs, ['billableGB', 'rates'], ['currentPlan', 'targetPlan']) &&
    nonNegative(inputs.billableGB) &&
    optional(inputs.currentPlan, plan) &&
    optional(inputs.targetPlan, plan) &&
    Array.isArray(inputs.rates) &&
    inputs.rates.length > 0 &&
    inputs.rates.length <= 12 &&
    inputs.rates.every(rate => isRate(rate) && rate.currencyCode === monthlyAmount.currencyCode) &&
    (inputs.targetPlan === undefined || MONITORING_LOGGING_SAVINGS_GATES.every(kind => gates.some(gate => gate.kind === kind))) &&
    (value.kind === undefined || (value.kind === 'table-plan') === (inputs.targetPlan !== undefined))
  );
}

function isWave(value: unknown): value is Row {
  if (
    !shape(
      value,
      ['kind', 'title', 'findingIds', 'risk', 'verifyOnNewerScan'],
      ['effortHours', 'costScenarios', 'rollback', 'ruleDefinitionIds', 'retirementReviewAtUtc']
    ) ||
    !oneOf(value.kind, MONITORING_LOGGING_WAVE_KINDS) ||
    !text(value.title) ||
    !ids(value.findingIds) ||
    !oneOf(value.risk, ['low', 'medium', 'high']) ||
    !boolean(value.verifyOnNewerScan) ||
    !optional(value.effortHours, nonNegative) ||
    !optional(value.rollback, explanation) ||
    !optional(
      value.costScenarios,
      costs =>
        shape(costs, [], ['beforeCostId', 'afterCostId']) &&
        optional(costs.beforeCostId, isReportEntityId) &&
        optional(costs.afterCostId, isReportEntityId)
    )
  )
    return false;
  return value.kind === 'retirement-review'
    ? value.ruleDefinitionIds === undefined && isIsoUtcTimestamp(value.retirementReviewAtUtc)
    : value.retirementReviewAtUtc === undefined && optional(value.ruleDefinitionIds, ids);
}

export const MONITORING_LOGGING_DESIGN_SECTIONS = [
  'designChecks',
  'designScore',
  'regions',
  'routes',
  'blueprint',
  'duplicateCollection',
  'spend',
  'savings',
  'waves',
] as const;

export function hasValidMonitoringLoggingDesignSections(value: Row): boolean {
  return (
    optional(
      value.designChecks,
      collection => rows(collection, 200, isCheck) && uniqueRowIds((collection as { rows: Row[] }).rows)
    ) &&
    optional(value.designScore, isScore) &&
    optional(value.regions, collection => rows(collection, 100, isRegion)) &&
    optional(value.routes, collection => rows(collection, 1200, isRoute)) &&
    optional(value.blueprint, isBlueprint) &&
    optional(value.duplicateCollection, collection => rows(collection, 100, isDuplicate)) &&
    optional(value.spend, isSpend) &&
    optional(value.savings, collection => rows(collection, 100, isSaving)) &&
    (value.waves === undefined ||
      (Array.isArray(value.waves) &&
        value.waves.length <= 5 &&
        value.waves.every(isWave) &&
        new Set(value.waves.map(wave => wave.kind)).size === value.waves.length))
  );
}
