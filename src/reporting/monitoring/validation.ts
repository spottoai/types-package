import { AWS_ACCOUNT_ID_PATTERN } from '../../aws/validationHelpers';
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
  MONITORING_REPORT_MAX_CALLERS,
  MONITORING_REPORT_DETAIL_LIMITS as DETAIL_LIMITS,
  MONITORING_REPORT_DETAIL_SCHEMA_VERSION,
  type MonitoringReportDetailActivityIndex,
  type MonitoringReportDetailBinding,
  type MonitoringReportDetailCaller,
  type MonitoringReportDetailFindingRow,
  type MonitoringReportDetailFiringRow,
  type MonitoringReportDetailIndex,
  type MonitoringReportDetailPage,
  type MonitoringReportDetailTarget,
  type MonitoringReportCallersResponse,
} from './detailContracts';
import { deriveMonitoringReportPosture, monitoringReportPostureBurden } from './posture';
import { isMonitoringScanPolicyRevision } from './policy';
import { hasValidMonitoringLoggingDesignSections, MONITORING_LOGGING_DESIGN_SECTIONS } from './loggingDesignValidation';
import {
  AWS_MONITORING_REPORT_CONFIGURATION_SOURCES,
  AWS_MONITORING_REPORT_POSTURE_POLICY,
  AWS_MONITORING_REPORT_RULE_FAMILIES,
  MONITORING_REPORT_POSTURE_POLICY,
  MONITORING_REPORT_PRIORITY_PROOF_SOURCES,
  MONITORING_REPORT_VERIFICATION_BLOCKERS,
  MONITORING_REPORT_ACTION_GROUP_UNREAD_REASONS,
  MONITORING_REPORT_ACTION_REASON_CODES,
  MONITORING_REPORT_CHANNELS,
  MONITORING_REPORT_COMPARED_SETTINGS,
  MONITORING_REPORT_COMPARISON_OPERATORS,
  MONITORING_REPORT_CONFIGURATION_SOURCES,
  MONITORING_REPORT_COST_COMPONENTS,
  MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS,
  MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS,
  MONITORING_REPORT_EXTERNAL_SERVICES,
  MONITORING_REPORT_EFFECTIVE_ROUTING_GAP_REASONS,
  MONITORING_REPORT_EFFECTIVE_ROUTING_UNVERIFIED_REASONS,
  MONITORING_REPORT_GOLDEN_SIGNALS,
  MONITORING_REPORT_GOLDEN_SIGNAL_STATES,
  MONITORING_REPORT_GOLDEN_SIGNAL_UNKNOWN_REASONS,
  MONITORING_REPORT_LOG_AGGREGATIONS,
  MONITORING_REPORT_LOG_QUERY_REVIEW_KINDS,
  MONITORING_REPORT_LIMITS,
  MONITORING_REPORT_MACHINE_AGENTS,
  MONITORING_REPORT_OPTIONAL_RULE_FAMILIES,
  MONITORING_REPORT_RULE_FAMILIES,
  MONITORING_REPORT_RESOURCE_COVERAGE_REASONS,
  MONITORING_REPORT_RESOURCE_COVERAGE_UNAVAILABLE_REASONS,
  MONITORING_REPORT_RESOURCE_STATES,
  MONITORING_REPORT_RESOURCE_TIERS,
  MONITORING_REPORT_SCHEMA_VERSION,
  MONITORING_REPORT_PATH_STATES,
  MONITORING_REPORT_PROCESSING_WEEKDAYS,
  MONITORING_REPORT_RECEIVER_CHANNELS,
  MONITORING_REPORT_SEVERITIES,
  MONITORING_REPORT_TOPOLOGY_EDGE_KINDS,
  MONITORING_REPORT_TOPOLOGY_NODE_KINDS,
  MONITORING_REPORT_UNOBSERVED_STATES,
  MONITORING_REPORT_TRACE_SEVERITIES,
  MONITORING_REPORT_SYSLOG_LEVELS,
  MONITORING_REPORT_WINDOWS_EVENT_LEVELS,
  MONITORING_REPORT_WORKSPACE_INGESTION_STATUSES,
  MONITORING_REPORT_WORKSPACE_TABLE_PLANS,
  type MonitoringReportAction,
  type MonitoringReportActionGroupReceiver,
  type MonitoringReportAlertActivity,
  type MonitoringReportAlertGroup,
  type MonitoringReportChangeAssociation,
  type MonitoringReportCondition,
  type MonitoringReportCost,
  type MonitoringReportLogCriterion,
  type MonitoringReportDailyCap,
  type MonitoringReportDataCollectionInput,
  type MonitoringReportEvidenceBinding,
  type MonitoringReportEvidenceRef,
  type MonitoringReportEvidence,
  type MonitoringReportEffectiveRouting,
  type MonitoringReportFinding,
  type MonitoringReportGoldenSignalCounts,
  type MonitoringReportResourceCoverage,
  type MonitoringReportResourceCoverageCounts,
  type MonitoringReportResourceCoverageRow,
  type MonitoringReportExternalMonitoring,
  type MonitoringReportUnknownCause,
  type MonitoringReportUnknownCauses,
  type MonitoringReportMetricCriterion,
  type MonitoringReportMetricDimension,
  type MonitoringLiveOpenAlertsResponse,
  type MonitoringReportOpenAlert,
  type MonitoringReportOpenAlerts,
  type MonitoringReportPriorityProof,
  type MonitoringReportProcessingRecurrence,
  type MonitoringReportProcessingRule,
  type MonitoringReportProcessingTarget,
  type MonitoringReportRuleFamily,
  type MonitoringReportRuleScope,
  type MonitoringReportRuleSignal,
  type MonitoringReportRule,
  type MonitoringReportRuleQualityFinding,
  type MonitoringReportSettingComparison,
  type MonitoringReportTopologyEdgeKind,
  type MonitoringReportTopologyEdge,
  type MonitoringReportTopologyNodeKind,
  type MonitoringReportTopologyNode,
  type MonitoringReportTopologyRouting,
  type MonitoringReportTopology,
  type MonitoringReportWorkspaceArchitecture,
  type MonitoringReportWorkspaceArchitectureRow,
  type MonitoringReportWorkspaceSourceGroup,
  type MonitoringReportObservedCoverage,
  type MonitoringReportResponse,
  type MonitoringReportRuleInventory,
  type MonitoringReportRouting,
  type MonitoringReportSnsSubscriptions,
  type MonitoringReportStoredEvidenceBinding,
  type MonitoringReportScopeData,
  type MonitoringReportConditionCounts,
  type MonitoringReportScope,
  type MonitoringReportSourceCoverage,
  type MonitoringReportTarget,
  type MonitoringReportTraceSeverity,
  type MonitoringReportWindow,
  type MonitoringReportWorkspaceTable,
  type MonitoringReportWorkspaceTableIngestion,
  type MonitoringReportWorkspaceConfiguration,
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
const TARGET_KINDS = ['subscription', 'account', 'workload', 'resource'] as const;
const ROUTING_STATES = ['configured', 'referenced', 'missing', 'disabled', 'unverified'] as const;
/** Azure families a report may carry: the required ones and any optional family the scan collected. */
const AZURE_RULE_FAMILIES = [...MONITORING_REPORT_RULE_FAMILIES, ...MONITORING_REPORT_OPTIONAL_RULE_FAMILIES] as const;
const RULE_FAMILIES = [...AZURE_RULE_FAMILIES, 'composite-alarms'] as const;
const isConfigurationSource = (value: unknown): value is MonitoringReportSourceCoverage['source'] =>
  isOneOf(value, MONITORING_REPORT_CONFIGURATION_SOURCES) || isOneOf(value, AWS_MONITORING_REPORT_CONFIGURATION_SOURCES);

const isWindow = (value: unknown): value is MonitoringReportWindow =>
  hasShape(value, ['fromInclusive', 'throughExclusive']) &&
  isIsoUtcTimestamp(value.fromInclusive) &&
  isIsoUtcTimestamp(value.throughExclusive) &&
  value.fromInclusive < value.throughExclusive;

const isHistoryWindow = (value: unknown): value is MonitoringReportWindow =>
  isWindow(value) && Date.parse(value.throughExclusive) - Date.parse(value.fromInclusive) <= MAX_HISTORY_MS;

const isScope = (value: unknown): value is MonitoringReportScope =>
  hasShape(value, ['providerName', 'providerScopeId']) &&
  (value.providerName === ProviderName.Azure
    ? isReportGuid(value.providerScopeId)
    : value.providerName === ProviderName.Aws && typeof value.providerScopeId === 'string' && AWS_ACCOUNT_ID_PATTERN.test(value.providerScopeId));

const isGeneration = (value: unknown): value is MonitoringReportEvidenceBinding['artifactGeneration'] =>
  hasShape(value, ['runId', 'generatedAt']) && isId(value.runId) && isIsoUtcTimestamp(value.generatedAt);

function isObservedCoverage(value: JsonRecord): value is JsonRecord & MonitoringReportObservedCoverage {
  if (!isId(value.generationId) || !isIsoUtcTimestamp(value.observedAtUtc) || !isOptional(value.observedWindow, isWindow)) return false;
  if (value.observedWindow && value.observedWindow.throughExclusive > value.observedAtUtc) return false;
  if (value.state === 'complete') return !Object.prototype.hasOwnProperty.call(value, 'reason');
  if (value.state === 'partial') return isOneOf(value.reason, ['incomplete', 'truncated', 'scope-mismatch']);
  return value.state === 'stale' && value.reason === 'previous-observation';
}

function isSourceCoverage(value: unknown): value is MonitoringReportSourceCoverage {
  if (
    !hasShape(value, ['source', 'coverage'], ['requestedWindow', 'collection']) ||
    !isConfigurationSource(value.source) ||
    !isOptional(value.requestedWindow, isWindow)
  )
    return false;

  const { coverage, requestedWindow, collection } = value;
  if (collection !== undefined) {
    const readCounts = ['kind', 'skippedAtCap', 'skippedAtDeadline', 'timedOut'];
    if (value.source === 'diagnostic-settings') {
      const readStates = ['sendsLogsCount', 'noLogsCount', 'notReadCount', 'carriedForwardCount'];
      if (
        !hasShape(collection, [...readCounts, 'inventoryResourceCount', 'eligibleResourceCount'], [...readStates, 'oldestReadAtUtc']) ||
        collection.kind !== 'diagnostic-settings' ||
        !isCount(collection.inventoryResourceCount) ||
        !isCount(collection.eligibleResourceCount) ||
        collection.eligibleResourceCount > collection.inventoryResourceCount
      )
        return false;
      const present = readStates.filter((key) => collection[key] !== undefined);
      if (present.length) {
        const { sendsLogsCount, noLogsCount, notReadCount, carriedForwardCount, oldestReadAtUtc } = collection;
        if (
          present.length !== readStates.length ||
          !isCount(sendsLogsCount) ||
          !isCount(noLogsCount) ||
          !isCount(notReadCount) ||
          !isCount(carriedForwardCount) ||
          sendsLogsCount + noLogsCount + notReadCount !== collection.eligibleResourceCount ||
          carriedForwardCount > sendsLogsCount + noLogsCount ||
          !isOptional(oldestReadAtUtc, isIsoUtcTimestamp) ||
          (oldestReadAtUtc === undefined) !== (sendsLogsCount + noLogsCount === 0)
        )
          return false;
      } else if (collection.oldestReadAtUtc !== undefined) return false;
    } else if (value.source !== 'telemetry' || !hasShape(collection, readCounts) || collection.kind !== 'heartbeat-workspaces') {
      return false;
    }
    if (!isCount(collection.skippedAtCap) || !isCount(collection.skippedAtDeadline) || !isCount(collection.timedOut)) return false;
  }
  return (
    (hasShape(coverage, ['state']) && isOneOf(coverage.state, MONITORING_REPORT_UNOBSERVED_STATES)) ||
    (hasShape(coverage, ['state', 'observedAtUtc', 'generationId'], ['observedWindow', 'reason']) &&
      isObservedCoverage(coverage) &&
      (coverage.state !== 'complete' || !requestedWindow || coversWindow(coverage.observedWindow, requestedWindow)))
  );
}

function coversWindow(observed: MonitoringReportWindow | undefined, requested: MonitoringReportWindow): boolean {
  return !!observed && observed.fromInclusive <= requested.fromInclusive && observed.throughExclusive >= requested.throughExclusive;
}

function matchesEvidenceBinding(value: MonitoringReportEvidenceBinding, expected: MonitoringReportEvidenceBinding): boolean {
  return (
    value.companyId === expected.companyId &&
    value.scope.providerName === expected.scope.providerName &&
    value.scope.providerScopeId.toLowerCase() === expected.scope.providerScopeId.toLowerCase() &&
    value.artifactGeneration.runId === expected.artifactGeneration.runId &&
    value.artifactGeneration.generatedAt === expected.artifactGeneration.generatedAt
  );
}

function isRuleInventory(value: unknown): value is MonitoringReportRuleInventory {
  if (
    !hasShape(value, ['family'], ['inventoryCount', 'definitions']) ||
    !isOneOf(value.family, RULE_FAMILIES) ||
    !isOptional(value.inventoryCount, isCount)
  )
    return false;
  const definitions = value.definitions;
  return (
    (definitions === undefined && value.inventoryCount !== undefined) ||
    (hasShape(definitions, ['enabled', 'disabled', 'stateUnknown'], ['enabledWithoutActionGroup', 'enabledWithUnknownActionGroups']) &&
      isCount(definitions.enabled) &&
      isCount(definitions.disabled) &&
      isCount(definitions.stateUnknown) &&
      Number.isSafeInteger(definitions.enabled + definitions.disabled + definitions.stateUnknown) &&
      ((definitions.enabledWithoutActionGroup === undefined && definitions.enabledWithUnknownActionGroups === undefined) ||
        (isCount(definitions.enabledWithoutActionGroup) &&
          isCount(definitions.enabledWithUnknownActionGroups) &&
          definitions.enabledWithoutActionGroup + definitions.enabledWithUnknownActionGroups <= definitions.enabled)))
  );
}

function isResponseReadiness(
  value: unknown,
  inventory: readonly MonitoringReportRuleInventory[],
  retainedRules: readonly MonitoringReportRule[]
): boolean {
  if (!hasShape(value, ['enabledRules'])) return false;
  const rules = value.enabledRules;
  if (!hasShape(rules, ['totalCount', 'configured', 'verifiedGaps', 'suppressed', 'unverified'], ['deliveryVerified'])) return false;
  const { totalCount, configured, verifiedGaps, suppressed, unverified, deliveryVerified } = rules;
  const retained = { configured: 0, 'verified-gap': 0, suppressed: 0, unverified: 0 };
  for (const { effectiveRouting } of retainedRules) {
    if (effectiveRouting) retained[effectiveRouting.state]++;
  }
  return (
    isCount(totalCount) &&
    isCount(configured) &&
    isCount(verifiedGaps) &&
    isCount(suppressed) &&
    isCount(unverified) &&
    configured + verifiedGaps + suppressed + unverified === totalCount &&
    retained.configured <= configured &&
    retained['verified-gap'] <= verifiedGaps &&
    retained.suppressed <= suppressed &&
    retained.unverified <= unverified &&
    (deliveryVerified === undefined || (isCount(deliveryVerified) && deliveryVerified <= configured)) &&
    inventory.some(row => row.definitions !== undefined) &&
    totalCount === inventory.reduce((sum, row) => sum + (row.definitions?.enabled ?? 0), 0)
  );
}

const isEvidenceRef = (value: unknown): value is MonitoringReportEvidenceRef =>
  hasShape(value, ['source', 'evidenceId']) &&
  (value.source === 'alert-instances' || value.source === 'alarm-history' || isConfigurationSource(value.source)) &&
  isId(value.evidenceId);

function isEvidence(value: unknown, minimum = 1): value is MonitoringReportEvidenceRef[] {
  return (
    Array.isArray(value) &&
    value.length >= minimum &&
    value.length <= LIMITS.evidenceReferences &&
    !value.includes(undefined) &&
    value.every(isEvidenceRef) &&
    isUnique(value, item => `${item.source}:${item.evidenceId}`)
  );
}

const isTarget = (value: unknown): value is MonitoringReportTarget =>
  hasShape(value, ['kind', 'id', 'label']) && isOneOf(value.kind, TARGET_KINDS) && isId(value.id) && isLabel(value.label);

function isFindingEnvironment(value: unknown): value is MonitoringReportFinding['environment'] {
  return (
    (hasShape(value, ['value', 'source']) &&
      isOneOf(value.value, ['production', 'non-production', 'mixed']) &&
      isOneOf(value.source, [
        'approved-tag',
        'estate-ontology',
        'inherited-resource',
        'inherited-resource-group',
        'subscription',
        'spotto-tag-rule',
      ])) ||
    (hasShape(value, ['value']) && value.value === 'unknown')
  );
}

function isFindingRule(value: unknown): value is MonitoringReportFinding['rule'] {
  return (
    (hasShape(value, ['state', 'ruleId']) && value.state === 'configured-match' && isId(value.ruleId)) ||
    (hasShape(value, ['state', 'reason']) && value.state === 'verified-gap' && isOneOf(value.reason, ['missing-rule', 'disabled-only'])) ||
    (hasShape(value, ['state', 'reason'], ['blockers']) &&
      value.state === 'unverified' &&
      isOneOf(value.reason, ['incomplete-configuration', 'scope-unresolved', 'eligibility-unresolved', 'access-unavailable']) &&
      (value.blockers === undefined ||
        (isList(
          value.blockers,
          MONITORING_REPORT_VERIFICATION_BLOCKERS.length,
          (item): item is string => isOneOf(item, MONITORING_REPORT_VERIFICATION_BLOCKERS),
          1
        ) &&
          isUnique(value.blockers, item => item))))
  );
}

function isFinding(value: unknown): value is MonitoringReportFinding {
  const keys = ['id', 'conditionId', 'title', 'target', 'criticality', 'environment', 'rule', 'telemetry', 'routing', 'evidence'];
  if (!hasShape(value, keys, ['responseContext']) || !isId(value.id) || !isId(value.conditionId) || !isLabel(value.title) || !isTarget(value.target))
    return false;
  const { environment, rule, telemetry, routing } = value;
  return (
    isOneOf(value.criticality, ['critical', 'non-critical', 'unknown']) &&
    isFindingEnvironment(environment) &&
    isFindingRule(rule) &&
    isTelemetry(telemetry) &&
    isRouting(routing) &&
    (value.responseContext === undefined || isResponseContext(value.responseContext)) &&
    isEvidence(value.evidence, rule.state === 'unverified' ? 0 : 1)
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
    !hasShape(value, ['state', 'suppression', 'delivery'], ['channels', 'processingRuleIds']) ||
    !isOneOf(value.state, ROUTING_STATES) ||
    !isOneOf(value.suppression, ['suppressed', 'not-suppressed', 'unknown'])
  )
    return false;
  const { channels, delivery } = value;
  if (value.processingRuleIds !== undefined && !isIdRows(value.processingRuleIds, LIMITS.processingRules)) return false;
  if (
    channels !== undefined &&
    (!Array.isArray(channels) ||
      channels.length > MONITORING_REPORT_CHANNELS.length ||
      channels.includes(undefined) ||
      !channels.every(channel => isOneOf(channel, MONITORING_REPORT_CHANNELS)) ||
      new Set(channels).size !== channels.length)
  )
    return false;
  return isDelivery(delivery);
}

function isDelivery(delivery: unknown): delivery is MonitoringReportRouting['delivery'] {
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

function isAction(value: unknown): value is MonitoringReportAction {
  return (
    hasShape(
      value,
      ['id', 'target', 'kind', 'priority', 'title', 'reason', 'verification', 'evidence'],
      ['suggestedOwner', 'findingId', 'reasonCode', 'previousIds', 'recommendedConditionId']
    ) &&
    isId(value.id) &&
    isTarget(value.target) &&
    isOneOf(value.kind, ['verify', 'add-monitoring', 'fix-routing', 'review-alert', 'tune-alert', 'remove-alert', 'optimize-cost']) &&
    isOneOf(value.priority, [1, 2, 3, 4, 5]) &&
    isLabel(value.title) &&
    isExplanation(value.reason) &&
    isExplanation(value.verification) &&
    isOptional(value.suggestedOwner, isLabel) &&
    isOptional(value.findingId, isId) &&
    (value.recommendedConditionId === undefined ||
      (value.kind === 'add-monitoring' && value.priority === 5 && value.target.kind === 'resource' && isId(value.recommendedConditionId))) &&
    (value.previousIds === undefined ||
      (isList(value.previousIds, LIMITS.previousActionIds, isId, 1) &&
        !value.previousIds.includes(value.id) &&
        isUnique(value.previousIds, id => id))) &&
    isEvidence(value.evidence, value.kind === 'verify' && value.reasonCode === undefined ? 0 : 1) &&
    (value.reasonCode === undefined || isOneOf(value.reasonCode, MONITORING_REPORT_ACTION_REASON_CODES)) &&
    ((value.reasonCode !== 'workspace-cap-reached' && value.reasonCode !== 'workspace-cap-recurrence') ||
      (value.target.kind === 'resource' && value.evidence.some(ref => ref.source === 'telemetry')))
  );
}

function isConditionCounts(value: unknown): value is MonitoringReportConditionCounts {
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

function isActivity(value: unknown, requestedWindow: MonitoringReportWindow): value is MonitoringReportAlertActivity {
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
  const optional = [
    'reason',
    'activeConditionCount',
    'openResponseCount',
    'knownSuppressedCount',
    'suppressionObservedCount',
    'firedRuleCount',
    'resolution',
    'changeAssociations',
  ];
  if (!hasShape(value, required, optional) || !isObservedCoverage(value) || !isWindow(value.observedWindow)) return false;

  const { firedCount, unmatchedRuleCount, ungroupedFireCount, knownSuppressedCount, firedRuleCount, suppressionObservedCount, observedWindow } =
    value;
  if (
    !isCount(firedCount) ||
    !isCount(unmatchedRuleCount) ||
    !isCount(ungroupedFireCount) ||
    unmatchedRuleCount > ungroupedFireCount ||
    ungroupedFireCount > firedCount
  )
    return false;
  if (!isOptional(knownSuppressedCount, isCount) || (knownSuppressedCount !== undefined && knownSuppressedCount > firedCount)) return false;
  if (
    suppressionObservedCount !== undefined &&
    (!isCount(suppressionObservedCount) ||
      knownSuppressedCount === undefined ||
      knownSuppressedCount > suppressionObservedCount ||
      suppressionObservedCount > firedCount)
  )
    return false;
  if (
    !isOptional(firedRuleCount, isCount) ||
    (firedRuleCount !== undefined && (firedRuleCount > firedCount - unmatchedRuleCount || (firedRuleCount === 0 && firedCount > unmatchedRuleCount)))
  )
    return false;
  if (!isOptional(value.activeConditionCount, isCount) || !isOptional(value.openResponseCount, isCount)) return false;
  if (value.state === 'complete' && !coversWindow(observedWindow, requestedWindow)) return false;

  return (
    (value.resolution === undefined || isResolution(value.resolution, firedCount)) &&
    isActivityBreakdowns(value, requestedWindow, observedWindow, firedCount) &&
    isActivityGroups(value.ruleTargetGroups, firedCount - ungroupedFireCount, firedRuleCount) &&
    (value.changeAssociations === undefined || isChangeAssociations(value.changeAssociations, requestedWindow, observedWindow))
  );
}

function isChangeAssociations(value: unknown, requested: MonitoringReportWindow, observed: MonitoringReportWindow): boolean {
  const isAssociation = (row: unknown): row is MonitoringReportChangeAssociation => {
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

function isActivityBreakdowns(value: JsonRecord, requested: MonitoringReportWindow, observed: MonitoringReportWindow, firedCount: number): boolean {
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

function isActivityGroups(value: unknown, groupedFireCount: number, firedRuleCount?: number): boolean {
  const isGroup = (row: unknown): row is MonitoringReportAlertGroup =>
    hasShape(row, ['ruleId', 'target', 'firedCount']) && isId(row.ruleId) && isTarget(row.target) && isCount(row.firedCount) && row.firedCount > 0;
  if (!isRows(value, LIMITS.ruleTargetGroups, isGroup)) return false;
  const shownFires = value.rows.reduce((total, row) => total + row.firedCount, 0);
  const reconciles = value.omittedCount === 0 ? shownFires === groupedFireCount : shownFires + value.omittedCount <= groupedFireCount;
  return (
    reconciles &&
    (firedRuleCount === undefined || new Set(value.rows.map(row => row.ruleId)).size <= firedRuleCount) &&
    isUnique(value.rows, row => `${row.ruleId}:${row.target.kind}:${row.target.id}`) &&
    value.rows.every((row, index) => index === 0 || value.rows[index - 1].firedCount >= row.firedCount)
  );
}

function isCost(value: unknown): value is MonitoringReportCost {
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

const RESOURCE_TYPE = /^[a-z0-9][a-z0-9.-]*(?:\/[a-z0-9][a-z0-9.-]*)+$/;
const LOG_TABLE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const isResourceType = (value: unknown): value is string => typeof value === 'string' && value.length <= 160 && RESOURCE_TYPE.test(value);
const isSeconds = (value: unknown): value is number => isCount(value) && value > 0;

function isList<T>(value: unknown, limit: number, validate: (item: unknown) => item is T, minimum = 0): value is T[] {
  return (
    isDenseList(value, limit, validate, minimum) &&
    new Set(value.map(item => (typeof item === 'object' ? JSON.stringify(item) : item))).size === value.length
  );
}

function isDenseList<T>(value: unknown, limit: number, validate: (item: unknown) => item is T, minimum = 0): value is T[] {
  return (
    Array.isArray(value) && value.length >= minimum && value.length <= limit && !value.includes(undefined) && value.every(item => validate(item))
  );
}

const isFailingPeriods = (value: unknown): boolean =>
  hasShape(value, ['violations', 'periods']) && isSeconds(value.violations) && isSeconds(value.periods) && value.violations <= value.periods;

const isThreshold = (value: unknown): boolean =>
  (hasShape(value, ['type', 'value']) && value.type === 'static' && isFiniteNumber(value.value)) ||
  (hasShape(value, ['type', 'sensitivity']) && value.type === 'dynamic' && isOneOf(value.sensitivity, ['low', 'medium', 'high']));

const SIGNAL_KIND_BY_FAMILY: Record<MonitoringReportRuleFamily, MonitoringReportRuleSignal['kind'] | undefined> = {
  'metric-rules': 'metric',
  'log-search-rules': 'log-search',
  'activity-log-rules': 'activity-log',
  'smart-detectors': 'smart-detector',
  'prometheus-rule-groups': 'prometheus',
  'composite-alarms': undefined,
};

function isMetricDimension(value: unknown): value is MonitoringReportMetricDimension {
  return (
    hasShape(value, ['name', 'operator', 'values']) &&
    isLabel(value.name) &&
    isOneOf(value.operator, ['include', 'exclude']) &&
    isRows(value.values, LIMITS.metricDimensionValues, isLabel) &&
    value.values.totalCount > 0 &&
    isUnique(value.values.rows, entry => entry)
  );
}

function isMetricCriterion(value: unknown): value is MonitoringReportMetricCriterion {
  return (
    hasShape(value, ['metricName'], ['metricNamespace', 'aggregation', 'operator', 'threshold', 'failingPeriods', 'dimensions']) &&
    isLabel(value.metricName) &&
    isOptional(value.metricNamespace, isLabel) &&
    isOptional(value.aggregation, isLabel) &&
    (value.operator === undefined || isOneOf(value.operator, MONITORING_REPORT_COMPARISON_OPERATORS)) &&
    (value.threshold === undefined || isThreshold(value.threshold)) &&
    (value.failingPeriods === undefined || isFailingPeriods(value.failingPeriods)) &&
    (value.dimensions === undefined ||
      (isRows(value.dimensions, LIMITS.metricDimensions, isMetricDimension) && isUnique(value.dimensions.rows, dimension => dimension.name)))
  );
}

export function isMonitoringReportLogColumn(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z_%][A-Za-z0-9_ .%-]{0,127}$/.test(value) && value === value.trim();
}

function isLogCriterion(value: unknown): value is MonitoringReportLogCriterion {
  const isDimension = (dimension: unknown): dimension is { name: string; operator: 'include' | 'exclude'; valueCount: number } =>
    hasShape(dimension, ['name', 'operator', 'valueCount']) &&
    isMonitoringReportLogColumn(dimension.name) &&
    isOneOf(dimension.operator, ['include', 'exclude']) &&
    isCount(dimension.valueCount) &&
    dimension.valueCount > 0;
  return (
    hasShape(value, [], ['aggregation', 'measureColumn', 'operator', 'threshold', 'failingPeriods', 'dimensions']) &&
    Object.values(value).some(field => field !== undefined) &&
    (value.aggregation === undefined || isOneOf(value.aggregation, MONITORING_REPORT_LOG_AGGREGATIONS)) &&
    isOptional(value.measureColumn, isMonitoringReportLogColumn) &&
    (value.operator === undefined || isOneOf(value.operator, MONITORING_REPORT_COMPARISON_OPERATORS)) &&
    isOptional(value.threshold, isFiniteNumber) &&
    (value.failingPeriods === undefined || isFailingPeriods(value.failingPeriods)) &&
    (value.dimensions === undefined || (isRows(value.dimensions, LIMITS.metricDimensions, isDimension) && value.dimensions.totalCount > 0))
  );
}

function isRuleSignal(value: unknown): value is MonitoringReportRuleSignal {
  if (!isPlainRecord(value)) return false;
  const timing = ['windowSeconds', 'frequencySeconds', 'failingPeriods'];
  const validTiming =
    isOptional(value.windowSeconds, isSeconds) &&
    isOptional(value.frequencySeconds, isSeconds) &&
    (value.failingPeriods === undefined || isFailingPeriods(value.failingPeriods));
  if (value.kind === 'metric')
    return (
      hasShape(value, ['kind', 'criteria'], ['windowSeconds', 'frequencySeconds']) &&
      isRows(value.criteria, LIMITS.metricCriteria, isMetricCriterion) &&
      value.criteria.totalCount > 0 &&
      validTiming
    );
  if (value.kind === 'log-search')
    return (
      hasShape(value, ['kind', 'tables'], [...timing, 'criteria']) &&
      isList(value.tables, LIMITS.logTables, (table): table is string => typeof table === 'string' && LOG_TABLE.test(table)) &&
      (value.criteria === undefined || (isRows(value.criteria, LIMITS.logCriteria, isLogCriterion) && value.criteria.totalCount > 0)) &&
      validTiming
    );
  if (value.kind === 'activity-log') {
    return hasShape(value, ['kind', 'category'], ['incidentType']) && isLabel(value.category) && isOptional(value.incidentType, isLabel);
  }
  if (value.kind === 'prometheus')
    return (
      hasShape(value, ['kind', 'alertRuleCount', 'clusterScoped'], ['recordingRuleCount', 'intervalSeconds']) &&
      isCount(value.alertRuleCount) &&
      isOptional(value.recordingRuleCount, isCount) &&
      typeof value.clusterScoped === 'boolean' &&
      isOptional(value.intervalSeconds, isSeconds)
    );
  return value.kind === 'smart-detector' && hasShape(value, ['kind', 'detector']) && isLabel(value.detector);
}

function isRuleScope(value: unknown): value is MonitoringReportRuleScope {
  if (hasShape(value, ['kind']) && value.kind === 'unknown') return true;
  if (hasShape(value, ['kind', 'target']))
    return isOneOf(value.kind, ['resource-group', 'subscription', 'account', 'workspace']) && isTarget(value.target);
  return (
    hasShape(value, ['kind', 'targets', 'omittedTargetCount']) &&
    value.kind === 'resources' &&
    isList(value.targets, LIMITS.ruleTargets, isTarget, 1) &&
    isUnique(value.targets, target => `${target.kind}:${target.id}`) &&
    isCount(value.omittedTargetCount)
  );
}

function isSettingComparison(value: unknown): value is MonitoringReportSettingComparison {
  const isRow = (row: unknown): row is MonitoringReportSettingComparison['rows'][number] =>
    hasShape(row, ['setting', 'current', 'reference']) &&
    isOneOf(row.setting, MONITORING_REPORT_COMPARED_SETTINGS) &&
    isLabel(row.current) &&
    isLabel(row.reference);
  return (
    hasShape(value, ['conditionId', 'managedBy', 'rows']) &&
    isId(value.conditionId) &&
    isOneOf(value.managedBy, ['customer', 'amba']) &&
    isList(value.rows, LIMITS.ruleSettingComparisons, isRow, 1) &&
    isUnique(value.rows, row => row.setting)
  );
}

function isRuleActivity(value: unknown, aws: boolean): value is NonNullable<MonitoringReportRule['activity']> {
  if (aws) {
    return (
      hasShape(value, ['firedCount'], ['knownSuppressedCount']) &&
      isCount(value.firedCount) &&
      (value.knownSuppressedCount === undefined || (isCount(value.knownSuppressedCount) && value.knownSuppressedCount <= value.firedCount))
    );
  }
  const extra = ['newCount', 'acknowledgedCount', 'activeConditionCount', 'resolvedCount', 'knownSuppressedCount'] as const;
  if (!hasShape(value, ['firedCount', 'openCount'], extra) || !isCount(value.firedCount) || !isCount(value.openCount)) return false;
  if (value.openCount > value.firedCount || extra.some(key => !isOptional(value[key], isCount))) return false;
  const { newCount, acknowledgedCount, activeConditionCount, resolvedCount, knownSuppressedCount } = value;
  const count = (item: unknown) => (isCount(item) ? item : 0);
  return (
    count(newCount) + count(acknowledgedCount) <= value.openCount &&
    count(activeConditionCount) <= value.openCount &&
    count(activeConditionCount) + count(resolvedCount) <= value.firedCount &&
    count(knownSuppressedCount) <= value.firedCount
  );
}

function isRuleQualityFinding(value: unknown): value is MonitoringReportRuleQualityFinding {
  if (!isPlainRecord(value) || !isExplanation(value.reason)) return false;
  const keys = ['kind', 'reason'];
  if (isOneOf(value.kind, MONITORING_REPORT_LOG_QUERY_REVIEW_KINDS)) {
    return (
      hasShape(value, [...keys, 'affectedCriteriaCount']) &&
      isCount(value.affectedCriteriaCount) &&
      value.affectedCriteriaCount > 0 &&
      value.affectedCriteriaCount <= LIMITS.logCriteria
    );
  }
  switch (value.kind) {
    case 'static-threshold-review':
      return hasShape(value, [...keys, 'conditionId']) && isId(value.conditionId);
    case 'baseline-timing-review':
      return (
        hasShape(value, [...keys, 'conditionId', 'settings']) &&
        isId(value.conditionId) &&
        isList(value.settings, 2, (setting): setting is 'window' | 'frequency' => isOneOf(setting, ['window', 'frequency']), 1) &&
        isUnique(value.settings, setting => setting)
      );
    case 'frequency-exceeds-window':
      return (
        hasShape(value, [...keys, 'frequencySeconds', 'windowSeconds']) &&
        isSeconds(value.frequencySeconds) &&
        isSeconds(value.windowSeconds) &&
        value.frequencySeconds > value.windowSeconds
      );
    case 'automatic-resolution-disabled':
      return hasShape(value, keys);
    case 'duplicate-detection':
      return (
        hasShape(value, [...keys, 'relatedRuleIds']) &&
        isBoundedRows(value.relatedRuleIds, LIMITS.relatedQualityRules, isId) &&
        value.relatedRuleIds.rows.length > 0 &&
        isUnique(value.relatedRuleIds.rows, id => id)
      );
    case 'low-severity-interruptive-route':
      return (
        hasShape(value, [...keys, 'severity', 'channels']) &&
        isOneOf(value.severity, ['sev3', 'sev4']) &&
        isList(value.channels, 2, (channel): channel is 'sms' | 'voice' => isOneOf(channel, ['sms', 'voice']), 1) &&
        isUnique(value.channels, channel => channel)
      );
    case 'mostly-short-lived':
      return (
        hasShape(value, [...keys, 'firedCount', 'knownDurationCount', 'shortLivedCount', 'thresholdSeconds']) &&
        isCount(value.firedCount) &&
        isCount(value.knownDurationCount) &&
        isCount(value.shortLivedCount) &&
        isSeconds(value.thresholdSeconds) &&
        value.shortLivedCount > value.knownDurationCount / 2 &&
        value.shortLivedCount <= value.knownDurationCount &&
        value.knownDurationCount <= value.firedCount
      );
    case 'administrative-alert-recurrence':
      return (
        hasShape(value, [...keys, 'targetId', 'firedCount', 'windowDays']) &&
        isId(value.targetId) &&
        isCount(value.firedCount) &&
        value.firedCount >= MONITORING_REPORT_POSTURE_POLICY.reviewFireCount &&
        value.windowDays === MONITORING_REPORT_POSTURE_POLICY.windowDays
      );
    default:
      return false;
  }
}

function isCloudWatchAlarm(value: unknown, generatedAt: string): boolean {
  if (
    !hasShape(value, [], ['currentState', 'actionsEnabled', 'notificationTargetIds', 'treatMissingData']) ||
    !Object.keys(value).length ||
    (value.actionsEnabled !== undefined && typeof value.actionsEnabled !== 'boolean') ||
    (value.notificationTargetIds !== undefined && !isList(value.notificationTargetIds, LIMITS.ruleActionGroups, isId)) ||
    (value.treatMissingData !== undefined && !isOneOf(value.treatMissingData, ['breaching', 'notBreaching', 'ignore', 'missing']))
  )
    return false;
  const state = value.currentState;
  return (
    state === undefined ||
    (hasShape(state, ['state', 'observedAtUtc'], ['transitionedAtUtc']) &&
      isOneOf(state.state, ['alarm', 'ok', 'insufficient-data']) &&
      isIsoUtcTimestamp(state.observedAtUtc) &&
      state.observedAtUtc <= generatedAt &&
      (state.transitionedAtUtc === undefined || (isIsoUtcTimestamp(state.transitionedAtUtc) && state.transitionedAtUtc <= state.observedAtUtc)))
  );
}

function isEffectiveRouting(value: unknown): value is MonitoringReportEffectiveRouting {
  if (hasShape(value, ['state']) && isOneOf(value.state, ['configured', 'suppressed'])) return true;
  if (!hasShape(value, ['state', 'reason'])) return false;
  return (
    (value.state === 'verified-gap' && isOneOf(value.reason, MONITORING_REPORT_EFFECTIVE_ROUTING_GAP_REASONS)) ||
    (value.state === 'unverified' && isOneOf(value.reason, MONITORING_REPORT_EFFECTIVE_ROUTING_UNVERIFIED_REASONS))
  );
}

function isRule(value: unknown, generatedAt: string, aws: boolean): value is MonitoringReportRule {
  const required = ['id', 'name', 'family', 'state', 'detail', 'scope', 'actionGroupIds', 'matchedConditionIds', 'evidence'];
  if (
    !hasShape(value, required, [
      'severity',
      'signal',
      'resolution',
      'muteActionsDurationSeconds',
      'settingComparisons',
      'qualityFindings',
      'activity',
      'cloudWatch',
      'effectiveRouting',
    ]) ||
    !isId(value.id) ||
    !isLabel(value.name) ||
    !isOneOf(value.family, RULE_FAMILIES) ||
    !isOneOf(value.state, ['enabled', 'disabled', 'unknown']) ||
    !isOneOf(value.detail, ['definition', 'inventory-only']) ||
    !isRuleScope(value.scope) ||
    !isList(value.actionGroupIds, LIMITS.ruleActionGroups, isId) ||
    !isList(value.matchedConditionIds, LIMITS.ruleConditions, isId) ||
    !isEvidence(value.evidence) ||
    (value.severity !== undefined && !isOneOf(value.severity, MONITORING_REPORT_SEVERITIES)) ||
    (value.signal !== undefined && (!isRuleSignal(value.signal) || value.signal.kind !== SIGNAL_KIND_BY_FAMILY[value.family])) ||
    (value.resolution !== undefined &&
      (!isOneOf(value.resolution, ['automatic', 'manual']) || !isOneOf(value.family, ['metric-rules', 'log-search-rules']))) ||
    (value.muteActionsDurationSeconds !== undefined && (value.family !== 'log-search-rules' || !isSeconds(value.muteActionsDurationSeconds))) ||
    (value.activity !== undefined && !isRuleActivity(value.activity, aws)) ||
    (value.cloudWatch !== undefined && (value.detail !== 'definition' || !isCloudWatchAlarm(value.cloudWatch, generatedAt))) ||
    (value.effectiveRouting !== undefined &&
      (aws || value.detail !== 'definition' || value.state !== 'enabled' || !isEffectiveRouting(value.effectiveRouting)))
  )
    return false;
  const { settingComparisons, matchedConditionIds, qualityFindings } = value;
  if (matchedConditionIds.length > 0 && value.state !== 'enabled') return false;
  if (
    settingComparisons !== undefined &&
    (!isList(settingComparisons, LIMITS.ruleConditions, isSettingComparison, 1) ||
      !isUnique(settingComparisons, comparison => comparison.conditionId) ||
      !settingComparisons.every(comparison => matchedConditionIds.includes(comparison.conditionId)))
  )
    return false;
  if (
    qualityFindings !== undefined &&
    (value.state !== 'enabled' ||
      value.detail !== 'definition' ||
      !isList(qualityFindings, LIMITS.ruleQualityFindings, isRuleQualityFinding, 1) ||
      !isUnique(qualityFindings, finding => finding.kind) ||
      !qualityFindings.every(finding => {
        if ('conditionId' in finding) return matchedConditionIds.includes(finding.conditionId);
        if (finding.kind === 'duplicate-detection') return !finding.relatedRuleIds.rows.includes(value.id as string);
        if (finding.kind === 'low-severity-interruptive-route') return value.severity === finding.severity;
        if (finding.kind === 'automatic-resolution-disabled') return value.resolution === 'manual';
        if (finding.kind === 'mostly-short-lived') return isRuleActivity(value.activity, aws) && value.activity.firedCount === finding.firedCount;
        if (finding.kind === 'administrative-alert-recurrence')
          return value.family === 'activity-log-rules' && isRuleActivity(value.activity, aws) && value.activity.firedCount >= finding.firedCount;
        return !('affectedCriteriaCount' in finding) || value.family === 'log-search-rules';
      }))
  )
    return false;
  // An inventory record proves only that a rule exists.
  return (
    value.detail === 'definition' ||
    (value.state === 'unknown' &&
      value.actionGroupIds.length === 0 &&
      value.signal === undefined &&
      value.resolution === undefined &&
      value.muteActionsDurationSeconds === undefined &&
      value.severity === undefined &&
      value.scope.kind === 'unknown' &&
      settingComparisons === undefined &&
      matchedConditionIds.length === 0)
  );
}

function isCondition(value: unknown): value is MonitoringReportCondition {
  if (
    !hasShape(
      value,
      ['id', 'title', 'family', 'appliesTo', 'detects', 'importance', 'defaultCriticality', 'defaultSeverity', 'reference'],
      ['recommended']
    ) ||
    !isId(value.id) ||
    !isLabel(value.title) ||
    !isOneOf(value.family, RULE_FAMILIES) ||
    !isExplanation(value.detects) ||
    !isExplanation(value.importance) ||
    !isOneOf(value.defaultCriticality, ['critical', 'non-critical']) ||
    !isOneOf(value.defaultSeverity, MONITORING_REPORT_SEVERITIES) ||
    value.defaultSeverity === 'unknown' ||
    !(hasShape(value.reference, ['catalog', 'id']) && isOneOf(value.reference.catalog, ['amba', 'spotto']) && isId(value.reference.id))
  )
    return false;
  const { appliesTo, recommended, family } = value;
  const validScope =
    (hasShape(appliesTo, ['kind']) && isOneOf(appliesTo.kind, ['subscription', 'account'])) ||
    (hasShape(appliesTo, ['kind', 'resourceTypes']) &&
      appliesTo.kind === 'resource-types' &&
      isList(appliesTo.resourceTypes, LIMITS.conditionResourceTypes, isResourceType, 1));
  return validScope && (recommended === undefined || (isRuleSignal(recommended) && recommended.kind === SIGNAL_KIND_BY_FAMILY[family]));
}

export function isMonitoringReportAlertInstance(value: unknown): value is MonitoringReportOpenAlert {
  return (
    hasShape(
      value,
      ['id', 'ruleName', 'target', 'severity', 'startedAtUtc', 'condition', 'response', 'statefulness'],
      ['ruleId', 'lastChangedAtUtc']
    ) &&
    isId(value.id) &&
    isOptional(value.ruleId, isId) &&
    isLabel(value.ruleName) &&
    isTarget(value.target) &&
    isOneOf(value.severity, MONITORING_REPORT_SEVERITIES) &&
    isIsoUtcTimestamp(value.startedAtUtc) &&
    isOptional(value.lastChangedAtUtc, isIsoUtcTimestamp) &&
    (value.lastChangedAtUtc === undefined || value.lastChangedAtUtc >= value.startedAtUtc) &&
    isOneOf(value.condition, ['fired', 'resolved', 'unknown']) &&
    isOneOf(value.response, ['new', 'acknowledged', 'closed', 'unknown']) &&
    isOneOf(value.statefulness, ['stateful', 'stateless', 'unknown'])
  );
}

function isOpenAlert(value: unknown): value is MonitoringReportOpenAlert {
  return isMonitoringReportAlertInstance(value) && (value.condition === 'fired' || value.response === 'new' || value.response === 'acknowledged');
}

function isOpenAlerts(value: unknown, requestedWindow: MonitoringReportWindow, scanFallback = false): value is MonitoringReportOpenAlerts {
  if (hasShape(value, ['state']) && isOneOf(value.state, MONITORING_REPORT_UNOBSERVED_STATES)) return true;
  if (
    !hasShape(value, ['state', 'observedAtUtc', 'generationId', 'observedWindow', 'alerts'], ['reason']) ||
    !isObservedCoverage(value) ||
    !isWindow(value.observedWindow) ||
    !isRows(value.alerts, LIMITS.openAlerts, isOpenAlert)
  )
    return false;
  const { observedAtUtc, observedWindow, alerts } = value;
  // A scan fallback can retain rows from its own earlier observation.
  const rowWindow = scanFallback ? observedWindow : requestedWindow;
  return (
    (value.state !== 'complete' || coversWindow(observedWindow, requestedWindow)) &&
    isUnique(alerts.rows, row => row.id) &&
    alerts.rows.every(
      row =>
        row.startedAtUtc >= observedWindow.fromInclusive &&
        row.startedAtUtc < observedWindow.throughExclusive &&
        row.startedAtUtc >= rowWindow.fromInclusive &&
        row.startedAtUtc < rowWindow.throughExclusive &&
        (row.lastChangedAtUtc === undefined || row.lastChangedAtUtc <= observedAtUtc)
    )
  );
}

function sharesAlertObservation(openAlerts: MonitoringReportOpenAlerts, activity: MonitoringReportAlertActivity): boolean {
  return (
    openAlerts.state === activity.state &&
    openAlerts.reason === activity.reason &&
    openAlerts.observedAtUtc === activity.observedAtUtc &&
    openAlerts.generationId === activity.generationId &&
    openAlerts.observedWindow?.fromInclusive === activity.observedWindow?.fromInclusive &&
    openAlerts.observedWindow?.throughExclusive === activity.observedWindow?.throughExclusive &&
    (openAlerts.observedAtUtc === undefined || (activity.observedAtUtc !== undefined && openAlerts.alerts.totalCount <= activity.firedCount))
  );
}

const NODE_FIELDS: Record<MonitoringReportTopologyNodeKind, { required: string[]; optional: string[] }> = {
  subscription: { required: [], optional: [] },
  account: { required: [], optional: [] },
  resource: { required: ['pathState'], optional: ['resourceType', 'monitoringAgent'] },
  'resource-group': { required: ['pathState', 'resourceType', 'members'], optional: ['monitoringAgent'] },
  'telemetry-component': { required: [], optional: ['resourceType', 'applicationInsightsSettings'] },
  workspace: { required: [], optional: ['resourceType', 'workspaceSettings'] },
  'data-collection-rule': { required: [], optional: ['resourceType', 'collectionSettings'] },
  'diagnostic-destination': { required: ['destinationKind'], optional: ['resourceType'] },
  'alert-rule': { required: [], optional: ['ruleId'] },
  'action-group': { required: ['routing'], optional: ['receivers'] },
  'sns-topic': { required: ['routing'], optional: ['subscriptions'] },
  'external-service': { required: ['service'], optional: [] },
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DNS_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const SAFE_RECEIVER_LABEL = /^[\p{L}\p{N}][\p{L}\p{N} ._()-]*$/u;
const PHONE_LIKE = /\p{Nd}[\p{Nd} .()-]{6,}\p{Nd}/u;
const isSafeReceiverLabel = (value: unknown): value is string => isLabel(value) && SAFE_RECEIVER_LABEL.test(value) && !PHONE_LIKE.test(value);
const isTableName = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9_-]{1,128}$/i.test(value);
const isRetentionDays = (value: unknown): value is number => isCount(value) && value > 0;
const isVolume = (value: unknown): value is number => isFiniteNumber(value) && value >= 0;

function isHostName(value: unknown): boolean {
  if (typeof value !== 'string' || value.length > 253) return false;
  const labels = value.split('.');
  return labels.length >= 2 && labels.every(label => DNS_LABEL.test(label)) && /[a-z]/i.test(labels[labels.length - 1]);
}

function hasDetail(
  value: unknown,
  generatedAt: string,
  validateData: (data: unknown, window?: MonitoringReportWindow) => boolean,
  windowDays?: number
): boolean {
  if (hasShape(value, ['coverage']) && hasShape(value.coverage, ['state'])) {
    return isOneOf(value.coverage.state, MONITORING_REPORT_UNOBSERVED_STATES);
  }
  if (
    !hasShape(value, ['coverage', 'data']) ||
    !hasShape(value.coverage, ['state', 'observedAtUtc', 'generationId'], ['observedWindow', 'reason']) ||
    !isObservedCoverage(value.coverage) ||
    value.coverage.observedAtUtc > generatedAt
  )
    return false;
  const { observedWindow } = value.coverage;
  if (
    windowDays !== undefined &&
    (!observedWindow || Date.parse(observedWindow.throughExclusive) - Date.parse(observedWindow.fromInclusive) > windowDays * MS_PER_DAY)
  )
    return false;
  return validateData(value.data, observedWindow);
}

function isActionGroupReceiver(value: unknown): value is MonitoringReportActionGroupReceiver {
  if (
    !hasShape(value, ['type'], ['label', 'state', 'destination', 'useCommonAlertSchema']) ||
    typeof value.type !== 'string' ||
    !Object.prototype.hasOwnProperty.call(MONITORING_REPORT_RECEIVER_CHANNELS, value.type) ||
    !isOptional(value.label, isSafeReceiverLabel) ||
    (value.state !== undefined && !isOneOf(value.state, ['enabled', 'disabled', 'unknown'])) ||
    (value.useCommonAlertSchema !== undefined && typeof value.useCommonAlertSchema !== 'boolean')
  )
    return false;
  const { type, destination } = value;
  if (destination === undefined) return true;
  if (type === 'email') {
    return hasShape(destination, ['kind', 'domain']) && destination.kind === 'email-domain' && isHostName(destination.domain);
  }
  if (type === 'webhook' || type === 'secure-webhook') {
    return hasShape(destination, ['kind', 'host']) && destination.kind === 'webhook-host' && isHostName(destination.host);
  }
  return (
    isOneOf(type, ['event-hub', 'automation-runbook', 'azure-function', 'logic-app']) &&
    hasShape(destination, ['kind', 'name']) &&
    destination.kind === 'azure-resource' &&
    isSafeReceiverLabel(destination.name)
  );
}

function isChannelCounts(value: unknown): value is MonitoringReportSnsSubscriptions['channels'] {
  return (
    isList(
      value,
      MONITORING_REPORT_CHANNELS.length,
      (row): row is MonitoringReportSnsSubscriptions['channels'][number] =>
        hasShape(row, ['channel', 'count']) && isOneOf(row.channel, MONITORING_REPORT_CHANNELS) && isCount(row.count) && row.count > 0
    ) && isUnique(value, row => row.channel)
  );
}

function isSnsSubscriptions(value: unknown): boolean {
  return (
    hasShape(value, ['confirmedCount', 'channels']) &&
    isCount(value.confirmedCount) &&
    isChannelCounts(value.channels) &&
    value.channels.reduce((sum, { count }) => sum + count, 0) === value.confirmedCount
  );
}

function isReceiverData(value: unknown): boolean {
  if (!hasShape(value, ['counts'], ['details'])) return false;
  const { counts, details } = value;
  if (!isChannelCounts(counts)) return false;
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  if (!isCount(total)) return false;
  if (details === undefined) return true;
  if (!isRows(details, LIMITS.actionGroupReceivers, isActionGroupReceiver) || details.totalCount !== total) return false;
  const remaining = new Map(counts.map(({ channel, count }) => [channel, count]));
  for (const receiver of details.rows) {
    const channel = MONITORING_REPORT_RECEIVER_CHANNELS[receiver.type];
    const count = remaining.get(channel) ?? 0;
    if (count === 0) return false;
    remaining.set(channel, count - 1);
  }
  return true;
}

function isDailyCap(value: unknown): value is MonitoringReportDailyCap {
  return (
    (hasShape(value, ['state']) && value.state === 'uncapped') ||
    (hasShape(value, ['state', 'dailyQuotaGB']) && value.state === 'configured' && isVolume(value.dailyQuotaGB))
  );
}

function isWorkspaceConfiguration(value: unknown): value is MonitoringReportWorkspaceConfiguration {
  return (
    hasShape(value, [], ['pricingTier', 'defaultRetentionDays', 'dailyCap', 'ingestionStatus', 'quotaNextResetAtUtc']) &&
    Object.values(value).some(field => field !== undefined) &&
    (value.pricingTier === undefined || (typeof value.pricingTier === 'string' && /^[a-z0-9][a-z0-9 ._-]{0,79}$/i.test(value.pricingTier))) &&
    isOptional(value.defaultRetentionDays, isRetentionDays) &&
    isOptional(value.dailyCap, isDailyCap) &&
    (value.quotaNextResetAtUtc === undefined || (value.dailyCap?.state === 'configured' && isIsoUtcTimestamp(value.quotaNextResetAtUtc))) &&
    (value.ingestionStatus === undefined || isOneOf(value.ingestionStatus, MONITORING_REPORT_WORKSPACE_INGESTION_STATUSES))
  );
}

function isWorkspaceTable(value: unknown): value is MonitoringReportWorkspaceTable {
  if (!hasShape(value, ['name'], ['plan', 'retentionDays', 'totalRetentionDays']) || !isTableName(value.name)) return false;
  const { plan, retentionDays, totalRetentionDays } = value;
  return (
    (plan !== undefined || retentionDays !== undefined || totalRetentionDays !== undefined) &&
    (plan === undefined || isOneOf(plan, MONITORING_REPORT_WORKSPACE_TABLE_PLANS)) &&
    isOptional(retentionDays, isRetentionDays) &&
    isOptional(totalRetentionDays, isRetentionDays) &&
    (retentionDays === undefined || totalRetentionDays === undefined || totalRetentionDays >= retentionDays)
  );
}

function isTableIngestion(value: unknown): value is MonitoringReportWorkspaceTableIngestion {
  return hasShape(value, ['name', 'billableIngestionGB']) && isTableName(value.name) && isVolume(value.billableIngestionGB);
}

function isWorkspaceSettings(value: unknown, generatedAt: string): boolean {
  if (!hasShape(value, [], ['configuration', 'tables', 'billableIngestion', 'capHistory', 'capIncrease'])) return false;
  const { configuration, tables, billableIngestion, capHistory, capIncrease } = value;
  return (
    (configuration !== undefined || tables !== undefined || billableIngestion !== undefined || capHistory !== undefined) &&
    (configuration === undefined || hasDetail(configuration, generatedAt, isWorkspaceConfiguration)) &&
    (tables === undefined ||
      hasDetail(
        tables,
        generatedAt,
        data => isRows(data, LIMITS.workspaceTables, isWorkspaceTable) && isUnique(data.rows, row => row.name.toLowerCase())
      )) &&
    (billableIngestion === undefined ||
      hasDetail(
        billableIngestion,
        generatedAt,
        data => isRows(data, LIMITS.workspaceTables, isTableIngestion) && isUnique(data.rows, row => row.name.toLowerCase()),
        LIMITS.workspaceIngestionDays
      )) &&
    (capHistory === undefined || hasDetail(capHistory, generatedAt, isCapHistory, LIMITS.historyDays)) &&
    (capIncrease === undefined || isCapIncrease(capIncrease, isPlainRecord(configuration) ? configuration.data : undefined))
  );
}

function isCapHistory(value: unknown, window?: MonitoringReportWindow): boolean {
  if (!window || !hasShape(value, ['daysWithCapEvents']) || !isCount(value.daysWithCapEvents)) return false;
  const firstDay = Math.floor(Date.parse(window.fromInclusive) / MS_PER_DAY);
  const lastDay = Math.floor((Date.parse(window.throughExclusive) - 1) / MS_PER_DAY);
  return value.daysWithCapEvents <= lastDay - firstDay + 1;
}

function isCapIncrease(value: unknown, configuration: unknown): boolean {
  if (
    !isWorkspaceConfiguration(configuration) ||
    configuration.dailyCap?.state !== 'configured' ||
    !hasShape(value, ['proposedDailyQuotaGB', 'assumedAdditionalIngestionGBPerDay', 'costId']) ||
    !isVolume(value.proposedDailyQuotaGB) ||
    !isVolume(value.assumedAdditionalIngestionGBPerDay) ||
    !isId(value.costId)
  )
    return false;
  const { proposedDailyQuotaGB, assumedAdditionalIngestionGBPerDay } = value;
  const quota = configuration.dailyCap.dailyQuotaGB;
  return (
    proposedDailyQuotaGB > quota &&
    assumedAdditionalIngestionGBPerDay > 0 &&
    quota + assumedAdditionalIngestionGBPerDay <= proposedDailyQuotaGB + Number.EPSILON * proposedDailyQuotaGB
  );
}

function isApplicationInsightsConfiguration(value: unknown): boolean {
  return (
    hasShape(value, [], ['ingestionSamplingPercentage', 'componentRetentionDays']) &&
    Object.values(value).some(field => field !== undefined) &&
    (value.ingestionSamplingPercentage === undefined || (isVolume(value.ingestionSamplingPercentage) && value.ingestionSamplingPercentage <= 100)) &&
    isOptional(value.componentRetentionDays, isRetentionDays)
  );
}

function isTraceSeverity(value: unknown): value is MonitoringReportTraceSeverity {
  return (
    hasShape(value, ['severity', 'recordCount', 'billableBytes']) &&
    isOneOf(value.severity, MONITORING_REPORT_TRACE_SEVERITIES) &&
    isCount(value.recordCount) &&
    isVolume(value.billableBytes) &&
    (value.recordCount > 0 || value.billableBytes === 0)
  );
}

function isApplicationInsightsSettings(value: unknown, generatedAt: string): boolean {
  if (!hasShape(value, [], ['configuration', 'dailyCap', 'traceSeverity'])) return false;
  const { configuration, dailyCap, traceSeverity } = value;
  return (
    (configuration !== undefined || dailyCap !== undefined || traceSeverity !== undefined) &&
    (configuration === undefined || hasDetail(configuration, generatedAt, isApplicationInsightsConfiguration)) &&
    (dailyCap === undefined || hasDetail(dailyCap, generatedAt, isDailyCap)) &&
    (traceSeverity === undefined ||
      hasDetail(
        traceSeverity,
        generatedAt,
        data =>
          isRows(data, MONITORING_REPORT_TRACE_SEVERITIES.length, isTraceSeverity) &&
          data.totalCount <= MONITORING_REPORT_TRACE_SEVERITIES.length &&
          isUnique(data.rows, row => row.severity),
        LIMITS.traceSeverityDays
      ))
  );
}

const isIdRows = (value: unknown, limit: number): value is ReportBoundedRows<string> => isRows(value, limit, isId) && isUnique(value.rows, id => id);

function isUniqueChoices<T>(value: unknown, choices: readonly T[]): boolean {
  return isList(value, choices.length, (item): item is T => isOneOf(item, choices), 1) && isUnique(value, item => item);
}

const isClockTime = (value: unknown): boolean => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);

function isProcessingRecurrence(value: unknown): value is MonitoringReportProcessingRecurrence {
  if (!isPlainRecord(value)) return false;
  const timeKeys = ['startTime', 'endTime'];
  if ((value.startTime !== undefined && !isClockTime(value.startTime)) || (value.endTime !== undefined && !isClockTime(value.endTime))) return false;
  if (value.kind === 'daily') return hasShape(value, ['kind'], timeKeys);
  if (value.kind === 'weekly') {
    return hasShape(value, ['kind', 'daysOfWeek'], timeKeys) && isUniqueChoices(value.daysOfWeek, MONITORING_REPORT_PROCESSING_WEEKDAYS);
  }
  return (
    value.kind === 'monthly' &&
    hasShape(value, ['kind', 'daysOfMonth'], timeKeys) &&
    isList(value.daysOfMonth, 31, (day): day is number => isCount(day) && day >= 1 && day <= 31, 1) &&
    isUnique(value.daysOfMonth, day => day)
  );
}

function isProcessingSchedule(value: unknown): boolean {
  if (!isPlainRecord(value)) return false;
  if (value.kind === 'always' || value.kind === 'unverified') return hasShape(value, ['kind']);
  const timing = ['effectiveFromUtc', 'effectiveUntilUtc'];
  const { effectiveFromUtc, effectiveUntilUtc } = value;
  if (
    !isOptional(effectiveFromUtc, isIsoUtcTimestamp) ||
    !isOptional(effectiveUntilUtc, isIsoUtcTimestamp) ||
    (effectiveFromUtc !== undefined && effectiveUntilUtc !== undefined && effectiveFromUtc >= effectiveUntilUtc)
  )
    return false;
  if (value.kind === 'one-time') {
    return hasShape(value, ['kind'], timing) && (effectiveFromUtc !== undefined || effectiveUntilUtc !== undefined);
  }
  return (
    value.kind === 'recurring' &&
    hasShape(value, ['kind', 'timeZone', 'recurrences'], timing) &&
    typeof value.timeZone === 'string' &&
    /^[a-z][a-z0-9_ .+()/-]{0,99}$/i.test(value.timeZone) &&
    isRows(value.recurrences, LIMITS.processingRuleRecurrences, isProcessingRecurrence) &&
    value.recurrences.totalCount > 0
  );
}

function isProcessingAction(value: unknown): boolean {
  return (
    (hasShape(value, ['kind']) && value.kind === 'suppress-notifications') ||
    (hasShape(value, ['kind', 'actionGroupIds']) &&
      value.kind === 'add-action-groups' &&
      isIdRows(value.actionGroupIds, LIMITS.ruleActionGroups) &&
      value.actionGroupIds.totalCount > 0)
  );
}

function isProcessingScope(value: unknown): boolean {
  if (hasShape(value, ['kind']) && value.kind === 'unknown') return true;
  const isProcessingTarget = (target: unknown): target is MonitoringReportProcessingTarget =>
    hasShape(target, ['kind', 'id', 'label']) &&
    isOneOf(target.kind, ['subscription', 'resource-group', 'resource']) &&
    isId(target.id) &&
    isLabel(target.label);
  return (
    hasShape(value, ['kind', 'targets']) &&
    value.kind === 'targets' &&
    isRows(value.targets, LIMITS.ruleTargets, isProcessingTarget) &&
    value.targets.totalCount > 0 &&
    isUnique(value.targets.rows, target => `${target.kind}:${target.id}`)
  );
}

function isProcessingRule(value: unknown): value is MonitoringReportProcessingRule {
  return (
    hasShape(value, ['id', 'name', 'state', 'scope', 'schedule'], ['action', 'filterCount']) &&
    isId(value.id) &&
    isLabel(value.name) &&
    isOneOf(value.state, ['enabled', 'disabled', 'unknown']) &&
    isProcessingScope(value.scope) &&
    isOptional(value.filterCount, isCount) &&
    (value.action === undefined || isProcessingAction(value.action)) &&
    isProcessingSchedule(value.schedule)
  );
}

function isProcessingRuleDetails(value: unknown, generatedAt: string): value is NonNullable<MonitoringReportScopeData['processingRules']> {
  return hasDetail(value, generatedAt, data => isRows(data, LIMITS.processingRules, isProcessingRule) && isUnique(data.rows, rule => rule.id));
}

const isStreamName = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9_-]{0,127}$/i.test(value);
const isEventChannelName = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9][a-z0-9 ._/-]{0,127}$/i.test(value) && !value.includes('//') && !value.includes('..');

function isEventChannel(value: unknown): value is { name: string } {
  return (
    hasShape(value, ['name'], ['levels']) &&
    isEventChannelName(value.name) &&
    (value.levels === undefined || isUniqueChoices(value.levels, MONITORING_REPORT_WINDOWS_EVENT_LEVELS))
  );
}

function isDataCollectionInput(value: unknown): value is MonitoringReportDataCollectionInput {
  if (!isPlainRecord(value) || !isOptional(value.label, isSafeReceiverLabel)) return false;
  if (value.streams !== undefined && (!isList(value.streams, LIMITS.dataStreams, isStreamName, 1) || !isUnique(value.streams, stream => stream))) {
    return false;
  }
  const fields = ['label', 'streams'];
  if (value.kind === 'performance-counters') {
    return (
      hasShape(value, ['kind', 'samplingIntervalSeconds', 'counterSpecifierCount'], fields) &&
      isCount(value.samplingIntervalSeconds) &&
      value.samplingIntervalSeconds > 0 &&
      isCount(value.counterSpecifierCount)
    );
  }
  if (value.kind === 'windows-event-logs') {
    return (
      hasShape(value, ['kind', 'queryCount'], [...fields, 'channels']) &&
      isCount(value.queryCount) &&
      (value.channels === undefined ||
        (isRows(value.channels, LIMITS.eventChannels, isEventChannel) && isUnique(value.channels.rows, channel => channel.name.toLowerCase())))
    );
  }
  return (
    value.kind === 'syslog' &&
    hasShape(value, ['kind'], [...fields, 'facilities', 'levels']) &&
    (value.facilities === undefined || (isList(value.facilities, 32, isStreamName, 1) && isUnique(value.facilities, facility => facility))) &&
    (value.levels === undefined || isUniqueChoices(value.levels, MONITORING_REPORT_SYSLOG_LEVELS))
  );
}

function isTopologyRouting(value: unknown): value is MonitoringReportTopologyRouting {
  if (!hasShape(value, ['state'], ['channels', 'reason']) || !isOneOf(value.state, ['configured', 'referenced', 'disabled', 'unverified']))
    return false;
  const { state, channels, reason } = value;
  if (reason !== undefined && ((state !== 'referenced' && state !== 'unverified') || !isOneOf(reason, MONITORING_REPORT_ACTION_GROUP_UNREAD_REASONS)))
    return false;
  if (channels === undefined) return state !== 'configured';
  return (
    (state === 'configured' || state === 'disabled') &&
    isList(
      channels,
      MONITORING_REPORT_CHANNELS.length,
      (channel): channel is string => isOneOf(channel, MONITORING_REPORT_CHANNELS),
      state === 'configured' ? 1 : 0
    ) &&
    isUnique(channels, channel => channel)
  );
}

function isTopologyNode(value: unknown, generatedAt: string): value is MonitoringReportTopologyNode {
  if (!isPlainRecord(value) || !isOneOf(value.kind, MONITORING_REPORT_TOPOLOGY_NODE_KINDS)) return false;
  const fields = NODE_FIELDS[value.kind];
  if (!hasShape(value, ['id', 'kind', 'label', ...fields.required], fields.optional) || !isId(value.id) || !isLabel(value.label)) return false;
  if (!isOptional(value.resourceType, isResourceType)) return false;
  if (value.monitoringAgent !== undefined && !isOneOf(value.monitoringAgent, MONITORING_REPORT_MACHINE_AGENTS)) return false;
  switch (value.kind) {
    case 'resource':
      return isOneOf(value.pathState, MONITORING_REPORT_PATH_STATES);
    case 'resource-group':
      return (
        isResourceType(value.resourceType) &&
        isOneOf(value.pathState, MONITORING_REPORT_PATH_STATES) &&
        isRows(
          value.members,
          LIMITS.groupMembers,
          (row): row is MonitoringReportTarget & { kind: 'resource' } => isTarget(row) && row.kind === 'resource'
        ) &&
        value.members.totalCount >= 2
      );
    case 'action-group':
      return isTopologyRouting(value.routing) && (value.receivers === undefined || hasDetail(value.receivers, generatedAt, isReceiverData));
    case 'sns-topic': {
      if (!isTopologyRouting(value.routing)) return false;
      if (value.routing.state === 'referenced' || value.routing.reason === 'outside-authorized-scope')
        return value.label === 'SNS topic' && value.subscriptions === undefined;
      return value.subscriptions === undefined || hasDetail(value.subscriptions, generatedAt, isSnsSubscriptions);
    }
    case 'workspace':
      return value.workspaceSettings === undefined || isWorkspaceSettings(value.workspaceSettings, generatedAt);
    case 'telemetry-component':
      return value.applicationInsightsSettings === undefined || isApplicationInsightsSettings(value.applicationInsightsSettings, generatedAt);
    case 'data-collection-rule':
      return (
        value.collectionSettings === undefined ||
        hasDetail(value.collectionSettings, generatedAt, data => isRows(data, LIMITS.dataCollectionInputs, isDataCollectionInput))
      );
    case 'alert-rule':
      return isOptional(value.ruleId, isId);
    case 'diagnostic-destination':
      return isOneOf(value.destinationKind, ['storage', 'event-hub', 'partner']);
    case 'external-service':
      return isOneOf(value.service, MONITORING_REPORT_EXTERNAL_SERVICES);
    default:
      return true;
  }
}

const EDGE_ENDPOINTS: Record<MonitoringReportTopologyEdgeKind, [MonitoringReportTopologyNodeKind[], MonitoringReportTopologyNodeKind[]]> = {
  'sends-telemetry': [
    ['resource', 'resource-group'],
    ['telemetry-component', 'external-service'],
  ],
  'sends-logs': [
    ['subscription', 'resource', 'resource-group'],
    ['workspace', 'diagnostic-destination'],
  ],
  'collected-by': [['resource', 'resource-group'], ['data-collection-rule']],
  'stores-in': [['telemetry-component', 'data-collection-rule'], ['workspace']],
  watches: [['alert-rule'], ['subscription', 'account', 'resource', 'resource-group', 'telemetry-component', 'workspace']],
  queries: [['alert-rule'], ['workspace', 'telemetry-component']],
  notifies: [['alert-rule'], ['action-group', 'sns-topic']],
  'depends-on': [['alert-rule'], ['alert-rule']],
};

const EDGE_SOURCES: Record<MonitoringReportTopologyEdgeKind, readonly MonitoringReportSourceCoverage['source'][]> = {
  'sends-telemetry': ['telemetry', 'external-monitoring'],
  'sends-logs': ['diagnostic-settings'],
  'collected-by': ['data-collection-associations'],
  'stores-in': ['telemetry', 'data-collection-associations'],
  watches: AZURE_RULE_FAMILIES,
  queries: ['log-search-rules', 'prometheus-rule-groups'],
  notifies: RULE_FAMILIES,
  'depends-on': ['composite-alarms'],
};

function isTopologyEdge(value: unknown): value is MonitoringReportTopologyEdge {
  if (
    !hasShape(value, ['id', 'kind', 'from', 'to', 'evidence', 'source'], ['logCategoryCount', 'metrics', 'streams']) ||
    !isId(value.id) ||
    !isId(value.from) ||
    !isId(value.to) ||
    value.from === value.to ||
    !isOneOf(value.kind, MONITORING_REPORT_TOPOLOGY_EDGE_KINDS) ||
    !isOneOf(value.evidence, ['configured', 'observed', 'inferred']) ||
    !isConfigurationSource(value.source)
  )
    return false;
  const { kind, evidence, source } = value;
  // Rule, route and storage links come from definitions; only telemetry and log flow can be observed or inferred.
  if (evidence === 'inferred' && kind !== 'sends-telemetry') return false;
  if (evidence === 'observed' && kind !== 'sends-telemetry' && kind !== 'sends-logs') return false;
  // Observed log flow requires telemetry. Diagnostic settings establish the configured export.
  if (kind === 'sends-logs' && evidence === 'observed' ? source !== 'telemetry' : !EDGE_SOURCES[kind].includes(source)) return false;
  if ((value.logCategoryCount !== undefined || value.metrics !== undefined) && (kind !== 'sends-logs' || evidence !== 'configured')) return false;
  if (value.streams !== undefined && kind !== 'collected-by' && kind !== 'stores-in') return false;
  return (
    isOptional(value.logCategoryCount, isCount) &&
    (value.metrics === undefined || typeof value.metrics === 'boolean') &&
    (value.streams === undefined || isList(value.streams, LIMITS.dataStreams, isLabel, 1))
  );
}

function isTopology(value: unknown, generatedAt: string): value is MonitoringReportTopology {
  if (
    !hasShape(value, ['nodes', 'edges']) ||
    !isRows(value.nodes, LIMITS.topologyNodes, (node): node is MonitoringReportTopologyNode => isTopologyNode(node, generatedAt)) ||
    !isRows(value.edges, LIMITS.topologyEdges, isTopologyEdge) ||
    !isUnique(value.nodes.rows, node => node.id) ||
    !isUnique(value.edges.rows, edge => edge.id) ||
    !isUnique(value.edges.rows, edge => JSON.stringify([edge.kind, edge.from, edge.to, edge.evidence, edge.source]))
  )
    return false;
  const kinds = new Map(value.nodes.rows.map(node => [node.id, node.kind]));
  let detailRows = 0;
  for (const node of value.nodes.rows) {
    if (node.kind === 'workspace') {
      detailRows += (node.workspaceSettings?.tables?.data?.rows.length ?? 0) + (node.workspaceSettings?.billableIngestion?.data?.rows.length ?? 0);
    } else if (node.kind === 'telemetry-component') {
      detailRows += node.applicationInsightsSettings?.traceSeverity?.data?.rows.length ?? 0;
    } else if (node.kind === 'action-group') {
      detailRows += (node.receivers?.data?.counts.length ?? 0) + (node.receivers?.data?.details?.rows.length ?? 0);
    } else if (node.kind === 'data-collection-rule') {
      for (const input of node.collectionSettings?.data?.rows ?? []) {
        detailRows += 1 + (input.kind === 'windows-event-logs' ? (input.channels?.rows.length ?? 0) : 0);
      }
    }
    if (detailRows > LIMITS.topologyDetailRows) return false;
  }
  const members = value.nodes.rows.flatMap(node => (node.kind === 'resource-group' ? node.members.rows : []));
  if (members.length > LIMITS.topologyMembers || !isUnique(members, member => member.id) || members.some(member => kinds.has(member.id)))
    return false;
  const externalServices = value.nodes.rows.flatMap(node => (node.kind === 'external-service' ? [node.service] : []));
  if (externalServices.length > LIMITS.externalServices || !isUnique(externalServices, service => service)) return false;
  return value.edges.rows.every(edge => {
    const [fromKinds, toKinds] = EDGE_ENDPOINTS[edge.kind];
    const from = kinds.get(edge.from);
    const to = kinds.get(edge.to);
    // External telemetry edges come only from external monitoring evidence, and that evidence creates no other edge.
    if ((to === 'external-service') !== (edge.source === 'external-monitoring')) return false;
    return from !== undefined && to !== undefined && fromKinds.includes(from) && toKinds.includes(to);
  });
}

const isWorkspaceRegion = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9]{1,39}$/.test(value) && value !== 'global';

function isWorkspaceSourceGroup(value: unknown): value is MonitoringReportWorkspaceSourceGroup {
  return (
    hasShape(value, ['path', 'environment', 'evidence', 'count'], ['region']) &&
    isOneOf(value.path, ['application-insights', 'diagnostic-settings', 'machine-agent']) &&
    isOneOf(value.environment, ['production', 'non-production', 'unknown']) &&
    isOneOf(value.evidence, ['configured', 'observed']) &&
    (value.evidence === 'configured' || value.path === 'machine-agent') &&
    isOptional(value.region, isWorkspaceRegion) &&
    isCount(value.count) &&
    value.count > 0
  );
}

function isWorkspaceArchitectureRow(value: unknown): value is MonitoringReportWorkspaceArchitectureRow {
  const isReview = (row: unknown): row is MonitoringReportWorkspaceArchitectureRow['reviews'][number] =>
    hasShape(row, ['kind', 'actionId']) &&
    isOneOf(row.kind, ['cross-region-routing', 'shared-environments', 'application-insights-consolidation']) &&
    isId(row.actionId);
  const isWorkspaceSpend = (spend: unknown): spend is NonNullable<MonitoringReportWorkspaceArchitectureRow['billedSpend']> =>
    hasShape(spend, ['basis', 'provenance', 'window', 'amountMinor', 'minorUnitScale', 'currencyCode'], ['coverageDays']) &&
    spend.basis === 'billed' &&
    spend.provenance === 'billing-backed' &&
    isWindow(spend.window) &&
    Number.isSafeInteger(spend.amountMinor) &&
    isOneOf(spend.minorUnitScale, [0, 1, 2, 3, 4]) &&
    typeof spend.currencyCode === 'string' &&
    CURRENCY_CODE.test(spend.currencyCode) &&
    (spend.coverageDays === undefined || (isCount(spend.coverageDays) && spend.coverageDays > 0 && spend.coverageDays <= 30));
  return (
    hasShape(
      value,
      ['workspace', 'sources', 'applicationInsights', 'ruleIds', 'reviews', 'sentinel'],
      ['region', 'sentinelRecommendationId', 'billedSpend']
    ) &&
    isTarget(value.workspace) &&
    value.workspace.kind === 'resource' &&
    isOptional(value.region, isWorkspaceRegion) &&
    isRows(value.sources, LIMITS.workspaceSourceGroups, isWorkspaceSourceGroup) &&
    isUnique(value.sources.rows, row => `${row.path}:${row.region ?? ''}:${row.environment}:${row.evidence}`) &&
    isRows(value.applicationInsights, LIMITS.workspaceArchitectureLinks, isTarget) &&
    isUnique(value.applicationInsights.rows, row => row.id) &&
    value.applicationInsights.rows.every(row => row.kind === 'resource') &&
    isRows(value.ruleIds, LIMITS.workspaceArchitectureLinks, isId) &&
    isUnique(value.ruleIds.rows, id => id) &&
    isList(value.reviews, 3, isReview) &&
    isUnique(value.reviews, row => row.kind) &&
    isUnique(value.reviews, row => row.actionId) &&
    isOptional(value.billedSpend, isWorkspaceSpend) &&
    isOneOf(value.sentinel, ['confirmed', 'unverified']) &&
    (value.sentinel === 'confirmed'
      ? typeof value.sentinelRecommendationId === 'string' &&
        /^[a-z0-9](?:[a-z0-9._-]{0,198}[a-z0-9])?$/i.test(value.sentinelRecommendationId) &&
        !value.sentinelRecommendationId.includes('..')
      : value.sentinelRecommendationId === undefined)
  );
}

function isWorkspaceArchitecture(value: unknown): value is MonitoringReportWorkspaceArchitecture {
  const keys = ['applicationInsights', 'diagnosticSettings', 'machineAssociations', 'heartbeat'] as const;
  return (
    hasShape(value, ['coverage', 'unresolvedRouteCount', 'workspaces', 'actions'], MONITORING_LOGGING_DESIGN_SECTIONS) &&
    hasShape(value.coverage, keys) &&
    keys.every(key => isOneOf((value.coverage as JsonRecord)[key], ['complete', 'partial', 'stale', ...MONITORING_REPORT_UNOBSERVED_STATES])) &&
    isCount(value.unresolvedRouteCount) &&
    isRows(value.actions, LIMITS.workspaceArchitectureActions, isAction) &&
    isUnique(value.actions.rows, row => row.id) &&
    value.actions.rows.every(row => row.kind === 'verify' && row.findingId === undefined) &&
    isRows(value.workspaces, LIMITS.architectureWorkspaces, isWorkspaceArchitectureRow) &&
    isUnique(value.workspaces.rows, row => row.workspace.id) &&
    hasValidMonitoringLoggingDesignSections(value)
  );
}

function isCoverageSummary(value: unknown): value is NonNullable<MonitoringReportScopeData['coverageSummary']> {
  return (
    hasShape(value, ['configuredMatches', 'verifiedGaps', 'unverified']) &&
    isCount(value.configuredMatches) &&
    isCount(value.verifiedGaps) &&
    isCount(value.unverified)
  );
}

const RESOURCE_COVERAGE_COUNTS = ['confirmedRoute', 'unconfirmedRoute', 'noAlert', 'unknown', 'excluded'] as const;
const RESOURCE_COVERAGE_ENVIRONMENTS = ['production', 'non-production', 'mixed', 'unknown'] as const;
const RESOURCE_CRITICALITIES = ['critical', 'non-critical', 'unknown'] as const;

function isResourceCoverageCounts(value: unknown): value is MonitoringReportResourceCoverageCounts {
  return hasShape(value, RESOURCE_COVERAGE_COUNTS) && RESOURCE_COVERAGE_COUNTS.every(key => isCount(value[key]));
}

function isResourceCoverageEnvironment(value: unknown): value is MonitoringReportResourceCoverage['byEnvironment'][number] {
  return (
    hasShape(value, ['environment', 'counts']) && isOneOf(value.environment, RESOURCE_COVERAGE_ENVIRONMENTS) && isResourceCoverageCounts(value.counts)
  );
}

const isRuleIdList = (value: unknown): value is string[] => isList(value, LIMITS.rowRuleIds, isId) && isUnique(value, id => id);

function isUnknownCause(value: unknown): value is MonitoringReportUnknownCause {
  if (!isPlainRecord(value)) return false;
  switch (value.kind) {
    case 'eligibility':
    case 'configuration':
      return hasShape(value, ['kind']);
    case 'rule':
      return hasShape(value, ['kind', 'ruleId']) && isId(value.ruleId);
    case 'external-service':
      return hasShape(value, ['kind', 'service']) && isOneOf(value.service, MONITORING_REPORT_EXTERNAL_SERVICES);
    default:
      return false;
  }
}

const unknownCauseKey = (cause: MonitoringReportUnknownCause): string => `${cause.kind}:${cause.ruleId ?? cause.service ?? ''}`;

/** External evidence, credit provenance and causes on one coverage row. */
function hasValidExternalRowFields(value: JsonRecord, serviceLimit: number): boolean {
  const { state, external, externalExclusions, creditPath, primaryCause, uncertaintyRuleIds, platformHealthRuleIds, coverageReason } = value;
  if (
    external !== undefined &&
    !(
      isList(
        external,
        serviceLimit,
        (entry): entry is NonNullable<MonitoringReportResourceCoverageRow['external']>[number] =>
          hasShape(entry, ['service', 'kinds', 'path']) &&
          isOneOf(entry.service, MONITORING_REPORT_EXTERNAL_SERVICES) &&
          isList(
            entry.kinds,
            MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS.length,
            (kind): kind is string => isOneOf(kind, MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS),
            1
          ) &&
          isUnique(entry.kinds, kind => kind) &&
          isOneOf(entry.path, ['declared', 'configured', 'observed']) &&
          // A tag alone is declared, a partner list showing data flow is observed, and anything else is configured.
          entry.path ===
            (entry.kinds.includes('partner-integration')
              ? 'observed'
              : entry.kinds.every(kind => kind === 'monitoring-tag')
                ? 'declared'
                : 'configured')
      ) && isUnique(external, entry => entry.service)
    )
  )
    return false;
  const evidence = new Map((external ?? []).map(entry => [entry.service, entry.kinds]));
  if (
    externalExclusions !== undefined &&
    !(
      // Owner tags can exclude every supported service, so exclusions are bounded by that list, not the evidence cap.
      (
        isList(
          externalExclusions,
          MONITORING_REPORT_EXTERNAL_SERVICES.length,
          (service): service is (typeof MONITORING_REPORT_EXTERNAL_SERVICES)[number] => isOneOf(service, MONITORING_REPORT_EXTERNAL_SERVICES)
        ) &&
        isUnique(externalExclusions, service => service) &&
        // An exclusion removes only the tag evidence for that service.
        externalExclusions.every(service => !evidence.get(service)?.includes('monitoring-tag'))
      )
    )
  )
    return false;
  if (uncertaintyRuleIds !== undefined && (!isRuleIdList(uncertaintyRuleIds) || (uncertaintyRuleIds.length > 0 && state !== 'unknown'))) return false;
  if (platformHealthRuleIds !== undefined && (!isRuleIdList(platformHealthRuleIds) || (platformHealthRuleIds.length > 0 && state === 'excluded')))
    return false;
  const covered = state === 'confirmed-route' || state === 'unconfirmed-route';
  if (creditPath !== undefined) {
    if (!covered || !isPlainRecord(creditPath)) return false;
    if (creditPath.kind === 'native') {
      if (!hasShape(creditPath, ['kind'])) return false;
    } else if (
      creditPath.kind !== 'external' ||
      !hasShape(creditPath, ['kind', 'service']) ||
      !isOneOf(creditPath.service, MONITORING_REPORT_EXTERNAL_SERVICES) ||
      !evidence.has(creditPath.service)
    )
      return false;
  }
  if (primaryCause !== undefined) {
    if (state !== 'unknown' || !isUnknownCause(primaryCause)) return false;
    const secondary = (uncertaintyRuleIds as string[] | undefined) ?? [];
    // Secondary rules exclude the primary one, and a rule that could reach the resource outranks an external service.
    if (primaryCause.kind === 'rule' && secondary.includes(primaryCause.ruleId)) return false;
    if (primaryCause.kind === 'external-service' && (!evidence.has(primaryCause.service) || secondary.length > 0)) return false;
  }
  // Tier uncertainty comes from eligibility: the resource may not be in scope for alerting.
  if (coverageReason === 'monitoring-tier-unverified' && isPlainRecord(primaryCause) && primaryCause.kind !== 'eligibility') return false;
  // The external reason and an external primary cause always appear together.
  const externalCause = isPlainRecord(primaryCause) && primaryCause.kind === 'external-service';
  return (coverageReason === 'external-monitoring-unverified') === externalCause;
}

/** A published row. Used as an array callback, so it takes no second parameter. */
function isResourceCoverageRow(value: unknown): value is MonitoringReportResourceCoverageRow {
  return isResourceCoverageRowWithLimit(value, LIMITS.rowExternalServices);
}

function isResourceCoverageRowWithLimit(value: unknown, serviceLimit: number): value is MonitoringReportResourceCoverageRow {
  return (
    hasShape(
      value,
      ['target', 'resourceType', 'environment', 'state', 'signals'],
      [
        'exclusionReason',
        'availabilityActionId',
        'monitoringTier',
        'customAlert',
        'criticality',
        'coverageReason',
        'external',
        'externalExclusions',
        'creditPath',
        'primaryCause',
        'uncertaintyRuleIds',
        'platformHealthRuleIds',
      ]
    ) &&
    hasValidExternalRowFields(value, serviceLimit) &&
    isTarget(value.target) &&
    value.target.kind === 'resource' &&
    isLabel(value.resourceType) &&
    isFindingEnvironment(value.environment) &&
    isOneOf(value.state, MONITORING_REPORT_RESOURCE_STATES) &&
    (value.state === 'excluded'
      ? isOneOf(value.exclusionReason, ['resource-type', 'monitor-disable', 'monitoring-tier'])
      : value.exclusionReason === undefined) &&
    (value.coverageReason === undefined ||
      (isOneOf(value.coverageReason, MONITORING_REPORT_RESOURCE_COVERAGE_REASONS) &&
        (value.coverageReason === 'web-test-disabled'
          ? value.resourceType === 'microsoft.insights/webtests' && isOneOf(value.state, ['no-alert', 'unknown'])
          : value.state === 'unknown' &&
            (value.coverageReason !== 'web-test-unverified' || value.resourceType === 'microsoft.insights/webtests')))) &&
    (value.monitoringTier === undefined || isOneOf(value.monitoringTier, MONITORING_REPORT_RESOURCE_TIERS)) &&
    (value.criticality === undefined || isOneOf(value.criticality, RESOURCE_CRITICALITIES)) &&
    (value.exclusionReason !== 'monitoring-tier' || value.monitoringTier === 'non-monitored') &&
    (value.monitoringTier !== 'non-monitored' || value.state === 'excluded') &&
    (value.customAlert === undefined || (value.customAlert === true && isOneOf(value.state, ['confirmed-route', 'unconfirmed-route']))) &&
    (value.availabilityActionId === undefined ||
      (value.state === 'confirmed-route' &&
        value.resourceType === 'microsoft.insights/webtests' &&
        typeof value.availabilityActionId === 'string' &&
        /^[a-f0-9]{64}$/.test(value.availabilityActionId))) &&
    isList(
      value.signals,
      MONITORING_REPORT_GOLDEN_SIGNALS.length,
      (signal): signal is MonitoringReportResourceCoverageRow['signals'][number] =>
        hasShape(signal, ['signal', 'state'], ['recommendedConditionId', 'unknownReason']) &&
        isOneOf(signal.signal, MONITORING_REPORT_GOLDEN_SIGNALS) &&
        isOneOf(signal.state, MONITORING_REPORT_GOLDEN_SIGNAL_STATES) &&
        (signal.unknownReason === undefined ||
          (signal.state === 'unknown' && isOneOf(signal.unknownReason, MONITORING_REPORT_GOLDEN_SIGNAL_UNKNOWN_REASONS))) &&
        (signal.recommendedConditionId === undefined || (signal.state === 'missing' && isId(signal.recommendedConditionId)))
    ) &&
    value.signals.length === (value.state === 'excluded' ? 0 : MONITORING_REPORT_GOLDEN_SIGNALS.length) &&
    isUnique(value.signals, signal => signal.signal)
  );
}

function isGoldenSignalCounts(value: unknown): value is MonitoringReportGoldenSignalCounts {
  return (
    hasShape(value, ['signal', 'configured', 'missing', 'unknown', 'notApplicable']) &&
    isOneOf(value.signal, MONITORING_REPORT_GOLDEN_SIGNALS) &&
    isCount(value.configured) &&
    isCount(value.missing) &&
    isCount(value.unknown) &&
    isCount(value.notApplicable)
  );
}

function isResourceCoverage(value: unknown): value is MonitoringReportResourceCoverage {
  if (
    !hasShape(
      value,
      ['version', 'counts', 'byEnvironment', 'resources', 'signals'],
      ['policyRevision', 'scanPolicyRevision', 'byTier', 'byCriticality', 'unknownCauses', 'external', 'evaluation']
    ) ||
    value.version !== 'azure-resource-coverage-v1' ||
    !isOptional(value.policyRevision, (revision): revision is string => isBoundedPlainText(revision, 160)) ||
    !isOptional(value.scanPolicyRevision, isMonitoringScanPolicyRevision) ||
    (value.evaluation !== undefined &&
      (!hasShape(value.evaluation, ['basis', 'evaluatedAtUtc']) ||
        !isOneOf(value.evaluation.basis, ['current-policy', 'scan']) ||
        !isIsoUtcTimestamp(value.evaluation.evaluatedAtUtc) ||
        // Current policy is always a stored, revisioned policy.
        (value.evaluation.basis === 'current-policy' && value.policyRevision === undefined))) ||
    !isResourceCoverageCounts(value.counts) ||
    !isList(value.byEnvironment, RESOURCE_COVERAGE_ENVIRONMENTS.length, isResourceCoverageEnvironment) ||
    !isUnique(value.byEnvironment, row => row.environment) ||
    (value.byTier !== undefined &&
      (!isList(
        value.byTier,
        MONITORING_REPORT_RESOURCE_TIERS.length,
        (row): row is NonNullable<MonitoringReportResourceCoverage['byTier']>[number] =>
          hasShape(row, ['tier', 'counts']) && isOneOf(row.tier, MONITORING_REPORT_RESOURCE_TIERS) && isResourceCoverageCounts(row.counts)
      ) ||
        !isUnique(value.byTier, row => row.tier) ||
        value.byTier.some(
          row => row.tier === 'non-monitored' && RESOURCE_COVERAGE_COUNTS.some(key => key !== 'excluded' && row.counts[key] !== 0)
        ))) ||
    (value.byCriticality !== undefined &&
      (!isList(
        value.byCriticality,
        RESOURCE_CRITICALITIES.length,
        (row): row is NonNullable<MonitoringReportResourceCoverage['byCriticality']>[number] =>
          hasShape(row, ['criticality', 'counts']) && isOneOf(row.criticality, RESOURCE_CRITICALITIES) && isResourceCoverageCounts(row.counts)
      ) ||
        !isUnique(value.byCriticality, row => row.criticality))) ||
    !isRows(value.resources, LIMITS.coverageResources, isResourceCoverageRow) ||
    !isUnique(value.resources.rows, row => row.target.id) ||
    !isList(value.signals, MONITORING_REPORT_GOLDEN_SIGNALS.length, isGoldenSignalCounts, MONITORING_REPORT_GOLDEN_SIGNALS.length) ||
    !isUnique(value.signals, signal => signal.signal)
  )
    return false;
  const { counts, byEnvironment, byTier, byCriticality, resources, signals, policyRevision } = value;
  const total = RESOURCE_COVERAGE_COUNTS.reduce((sum, key) => sum + counts[key], 0);
  return (
    Number.isSafeInteger(total) &&
    resources.totalCount === total &&
    (policyRevision !== undefined ||
      (byTier === undefined &&
        byCriticality === undefined &&
        resources.rows.every(row => row.monitoringTier === undefined && row.customAlert === undefined && row.criticality === undefined))) &&
    [byEnvironment, byTier, byCriticality].every(
      breakdown =>
        breakdown === undefined || RESOURCE_COVERAGE_COUNTS.every(key => breakdown.reduce((sum, row) => sum + row.counts[key], 0) === counts[key])
    ) &&
    signals.every(signal => signal.configured + signal.missing + signal.unknown + signal.notApplicable === total - counts.excluded) &&
    // The new sections are validated inside, before their totals are compared.
    hasConsistentCausesAndExternal(value as unknown as MonitoringReportResourceCoverage)
  );
}

/** One coverage row, as published in the report or stored in the private coverage input. */
export const isMonitoringReportResourceCoverageRow = (value: unknown): value is MonitoringReportResourceCoverageRow => isResourceCoverageRow(value);

/**
 * A private coverage-input row. It keeps every detected service, because policy can credit any of them; the published
 * row's four-service cap applies after projection.
 */
export const isMonitoringCoverageInputRowCoverage = (value: unknown): value is MonitoringReportResourceCoverageRow =>
  isResourceCoverageRowWithLimit(value, MONITORING_REPORT_EXTERNAL_SERVICES.length);

/** Collection status for one kind of external monitoring evidence. */
export function isMonitoringReportExternalSource(value: unknown): value is MonitoringReportExternalMonitoring['sources'][number] {
  return (
    hasShape(value, ['kind', 'coverage']) &&
    isOneOf(value.kind, MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS) &&
    ((hasShape(value.coverage, ['state']) && isOneOf(value.coverage.state, MONITORING_REPORT_UNOBSERVED_STATES)) ||
      (hasShape(value.coverage, ['state', 'observedAtUtc', 'generationId'], ['observedWindow', 'reason']) && isObservedCoverage(value.coverage)))
  );
}

function isUnknownCauses(value: unknown): value is MonitoringReportUnknownCauses {
  return (
    hasShape(value, ['causes', 'omittedResourceCount']) &&
    isCount(value.omittedResourceCount) &&
    isList(
      value.causes,
      LIMITS.unknownCauses,
      (row): row is MonitoringReportUnknownCauses['causes'][number] =>
        hasShape(row, ['cause', 'resourceCount']) && isUnknownCause(row.cause) && isCount(row.resourceCount) && row.resourceCount > 0
    ) &&
    isUnique(value.causes, row => unknownCauseKey(row.cause))
  );
}

function isExternalMonitoring(value: unknown): value is MonitoringReportExternalMonitoring {
  return (
    hasShape(value, ['services', 'exclusionCount', 'sources', 'credit']) &&
    isCount(value.exclusionCount) &&
    hasShape(value.credit, ['nativeCount', 'externalCount']) &&
    isCount(value.credit.nativeCount) &&
    isCount(value.credit.externalCount) &&
    isList(value.sources, MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS.length, isMonitoringReportExternalSource) &&
    isUnique(value.sources, row => row.kind) &&
    isList(
      value.services,
      LIMITS.externalServices,
      (row): row is MonitoringReportExternalMonitoring['services'][number] =>
        hasShape(row, ['service', 'role', 'confidence', 'evidence', 'unconfirmedCount', 'creditedCount']) &&
        isOneOf(row.service, MONITORING_REPORT_EXTERNAL_SERVICES) &&
        isOneOf(row.role, ['monitoring', 'logging']) &&
        isOneOf(row.confidence, ['resource', 'possible']) &&
        isCount(row.unconfirmedCount) &&
        isCount(row.creditedCount) &&
        isList(
          row.evidence,
          LIMITS.externalEvidenceKinds,
          (entry): entry is MonitoringReportExternalMonitoring['services'][number]['evidence'][number] =>
            hasShape(entry, ['kind', 'resourceCount', 'failedCount']) &&
            isOneOf(entry.kind, MONITORING_REPORT_EXTERNAL_EVIDENCE_KINDS) &&
            isCount(entry.resourceCount) &&
            isCount(entry.failedCount),
          1
        ) &&
        isUnique(row.evidence, entry => entry.kind) &&
        // Resource confidence needs resource-level evidence; possible presence cannot earn or explain coverage.
        (row.confidence === 'resource') ===
          row.evidence.some(entry => isOneOf(entry.kind, MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS) && entry.resourceCount > 0) &&
        (row.confidence === 'resource' || (row.unconfirmedCount === 0 && row.creditedCount === 0))
    ) &&
    isUnique(value.services, row => row.service)
  );
}

type Tally = Map<string, number>;
const bump = (tally: Tally, key: string) => tally.set(key, (tally.get(key) ?? 0) + 1);

/**
 * Causes and external totals reconcile with the full-inventory counts and with the bounded rows. Visible rows give
 * lower bounds; when no row is omitted they must match exactly. A row lists at most `rowExternalServices` services, so a
 * full list may omit some, and evidence totals are then lower bounds too.
 */
function hasConsistentCausesAndExternal(coverage: MonitoringReportResourceCoverage): boolean {
  const { counts, resources, unknownCauses, external } = coverage;
  const complete = resources.omittedCount === 0;
  const saturated = resources.rows.filter(row => (row.external?.length ?? 0) === LIMITS.rowExternalServices);
  const evidenceComplete = complete && saturated.length === 0;
  // With every row visible, a service's evidence can exceed its visible rows only on full rows that do not list it.
  const hiddenCapacity = (service: string) => saturated.filter(row => !row.external?.some(entry => entry.service === service)).length;
  const atLeast = (total: number, visible: number, exact = complete) => (exact ? total === visible : total >= visible);
  const causeRows: Tally = new Map();
  const creditRows: Tally = new Map();
  const evidenceRows: Tally = new Map();
  let nativeRows = 0;
  let exclusionRows = 0;
  let uncausedRows = 0;
  for (const row of resources.rows) {
    if (row.primaryCause) bump(causeRows, unknownCauseKey(row.primaryCause));
    else if (row.state === 'unknown') uncausedRows += 1;
    if (row.state === 'confirmed-route' || row.state === 'unconfirmed-route') {
      if (row.creditPath?.kind === 'external') bump(creditRows, row.creditPath.service);
      else nativeRows += 1;
    }
    if (row.externalExclusions?.length) exclusionRows += 1;
    for (const entry of row.external ?? []) for (const kind of entry.kinds) bump(evidenceRows, `${entry.service}:${kind}`);
  }

  if (unknownCauses !== undefined && !isUnknownCauses(unknownCauses)) return false;
  const listed = new Map(unknownCauses?.causes.map(row => [unknownCauseKey(row.cause), row.resourceCount]));
  // Visible resources that belong to the omitted bucket, apart from unlisted external services counted below.
  let omittedVisible = uncausedRows;
  if (unknownCauses === undefined) {
    if (causeRows.size > 0) return false;
  } else {
    // Reported unknowns are the visible unknown rows plus at most the omitted rows.
    const visibleUnknown = resources.rows.filter(row => row.state === 'unknown').length;
    if (counts.unknown < visibleUnknown || counts.unknown - visibleUnknown > resources.omittedCount) return false;
    const listedTotal = unknownCauses.causes.reduce((sum, row) => sum + row.resourceCount, 0);
    if (listedTotal + unknownCauses.omittedResourceCount !== counts.unknown) return false;
    for (const [key, visible] of causeRows) {
      const total = listed.get(key);
      if (total === undefined) {
        if (!key.startsWith('external-service:')) omittedVisible += visible;
      } else if (!atLeast(total, visible)) return false;
    }
    if (complete) {
      for (const [key, total] of listed) if ((causeRows.get(key) ?? 0) !== total) return false;
      // With every row visible and room in the list, every cause is listed; only rows without a cause stay omitted.
      if (unknownCauses.causes.length < LIMITS.unknownCauses && unknownCauses.omittedResourceCount !== uncausedRows) return false;
    }
  }

  const usesExternal = resources.rows.some(row => !!row.external?.length || !!row.externalExclusions?.length || row.creditPath?.kind === 'external');
  const listedExternal = unknownCauses?.causes.some(row => row.cause.kind === 'external-service') ?? false;
  if (external === undefined)
    return !usesExternal && !listedExternal && (unknownCauses === undefined || omittedVisible <= unknownCauses.omittedResourceCount);
  if (!isExternalMonitoring(external)) return false;
  const total = RESOURCE_COVERAGE_COUNTS.reduce((sum, key) => sum + counts[key], 0);
  const services = new Map(external.services.map(row => [row.service, row]));
  const credited = external.services.reduce((sum, row) => sum + row.creditedCount, 0);
  if (
    external.exclusionCount > total ||
    !atLeast(external.exclusionCount, exclusionRows) ||
    external.credit.nativeCount + external.credit.externalCount !== counts.confirmedRoute + counts.unconfirmedRoute ||
    credited !== external.credit.externalCount ||
    !atLeast(external.credit.nativeCount, nativeRows) ||
    // A not-monitored tag records an exclusion without establishing the service, so it needs no summary.
    !resources.rows.every(row => (row.external ?? []).every(entry => services.get(entry.service)?.confidence === 'resource'))
  )
    return false;
  for (const row of external.services) {
    if (!atLeast(row.creditedCount, creditRows.get(row.service) ?? 0)) return false;
    for (const evidence of row.evidence) {
      if (!isOneOf(evidence.kind, MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS)) continue;
      const visible = evidenceRows.get(`${row.service}:${evidence.kind}`) ?? 0;
      if (!atLeast(evidence.resourceCount, visible, evidenceComplete)) return false;
      // Beyond its visible rows, a service can only be on full rows that do not list it and on omitted rows.
      if (evidence.resourceCount > visible + hiddenCapacity(row.service) + resources.omittedCount) return false;
    }
  }
  for (const key of evidenceRows.keys()) {
    const [service, kind] = key.split(':');
    if (!services.get(service as MonitoringReportExternalMonitoring['services'][number]['service'])?.evidence.some(entry => entry.kind === kind))
      return false;
  }
  // Each resource a service leaves unconfirmed or earns credit on carries that service's resource-level evidence.
  for (const row of external.services) {
    const resourceEvidence = row.evidence
      .filter(entry => isOneOf(entry.kind, MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS))
      .reduce((sum, entry) => sum + entry.resourceCount, 0);
    if (row.unconfirmedCount + row.creditedCount > resourceEvidence) return false;
  }
  // Each service's unconfirmed total is its primary-cause total. Unlisted services share the omitted budget.
  for (const row of external.services) {
    const key = unknownCauseKey({ kind: 'external-service', service: row.service });
    const listedCount = listed.get(key);
    if (listedCount !== undefined) {
      if (row.unconfirmedCount !== listedCount || row.confidence !== 'resource') return false;
    } else {
      if (!atLeast(row.unconfirmedCount, causeRows.get(key) ?? 0)) return false;
      omittedVisible += row.unconfirmedCount;
    }
  }
  if (unknownCauses?.causes.some(({ cause }) => cause.kind === 'external-service' && !services.has(cause.service))) return false;
  return unknownCauses === undefined
    ? external.services.every(row => row.unconfirmedCount === 0)
    : omittedVisible <= unknownCauses.omittedResourceCount;
}

const isPriorityActionId = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

function isPriorityProof(value: unknown): value is MonitoringReportPriorityProof {
  if (
    !hasShape(value, ['actionId', 'kind', 'sources'], ['previousIds']) ||
    !isPriorityActionId(value.actionId) ||
    typeof value.kind !== 'string' ||
    !Object.prototype.hasOwnProperty.call(MONITORING_REPORT_PRIORITY_PROOF_SOURCES, value.kind) ||
    !isList(value.sources, MONITORING_REPORT_CONFIGURATION_SOURCES.length, isConfigurationSource, 1)
  )
    return false;
  const expected = MONITORING_REPORT_PRIORITY_PROOF_SOURCES[value.kind as MonitoringReportPriorityProof['kind']];
  const sources = value.sources;
  return (
    expected.length === sources.length &&
    expected.every(source => sources.includes(source)) &&
    (value.previousIds === undefined ||
      (isList(value.previousIds, LIMITS.previousActionIds, isPriorityActionId, 1) && !value.previousIds.includes(value.actionId)))
  );
}

function isPreviousScan(
  value: unknown,
  current: MonitoringReportEvidenceBinding['artifactGeneration'],
  activity: MonitoringReportAlertActivity
): boolean {
  if (
    !hasShape(value, ['artifactGeneration'], ['coverageSummary', 'alertActivity']) ||
    !isGeneration(value.artifactGeneration) ||
    value.artifactGeneration.runId === current.runId ||
    Date.parse(value.artifactGeneration.generatedAt) >= Date.parse(current.generatedAt) ||
    (value.coverageSummary === undefined && value.alertActivity === undefined) ||
    !isOptional(value.coverageSummary, isCoverageSummary)
  )
    return false;
  const prior = value.alertActivity;
  return (
    prior === undefined ||
    (activity.state === 'complete' &&
      hasShape(prior, ['window', 'firedCount']) &&
      isCount(prior.firedCount) &&
      isHistoryWindow(prior.window) &&
      Date.parse(prior.window.throughExclusive) <= Date.parse(value.artifactGeneration.generatedAt) &&
      Date.parse(prior.window.throughExclusive) < Date.parse(activity.observedWindow.throughExclusive) &&
      Date.parse(prior.window.throughExclusive) - Date.parse(prior.window.fromInclusive) ===
        Date.parse(activity.observedWindow.throughExclusive) - Date.parse(activity.observedWindow.fromInclusive))
  );
}

function isScopePosture(
  value: unknown,
  data: Pick<MonitoringReportScopeData, 'activity' | 'criticalConditions'>,
  window: MonitoringReportWindow,
  provider: ProviderName
): boolean {
  if (!hasShape(value, ['policy', 'coverage', 'burden', 'coverageAxis', 'burdenAxis', 'position'])) return false;
  const { policy, coverage, burden } = value;
  const expectedPolicy = provider === ProviderName.Aws ? AWS_MONITORING_REPORT_POSTURE_POLICY : MONITORING_REPORT_POSTURE_POLICY;
  if (
    !hasShape(policy, ['version', 'windowDays', 'reviewFireCount']) ||
    policy.version !== expectedPolicy.version ||
    policy.windowDays !== expectedPolicy.windowDays ||
    policy.reviewFireCount !== expectedPolicy.reviewFireCount ||
    !hasShape(coverage, ['assessedCritical', 'covered', 'gaps', 'unverified', 'unknownCriticality', 'deliveryTested']) ||
    !isCount(coverage.assessedCritical) ||
    !isCount(coverage.covered) ||
    !isCount(coverage.gaps) ||
    !isCount(coverage.unverified) ||
    !isCount(coverage.unknownCriticality) ||
    !isCount(coverage.deliveryTested) ||
    coverage.assessedCritical !== coverage.covered + coverage.gaps + coverage.unverified
  )
    return false;
  const critical = data.criticalConditions;
  if (
    coverage.assessedCritical !== critical.assessedCritical ||
    coverage.unknownCriticality !== critical.unknownCriticality ||
    coverage.deliveryTested !== critical.deliveryTested ||
    coverage.covered > Math.min(critical.configuredMatches, critical.configuredRoutes) ||
    coverage.gaps < Math.max(critical.verifiedGaps, critical.verifiedRouteGaps) ||
    coverage.gaps > critical.verifiedGaps + critical.verifiedRouteGaps
  )
    return false;
  const expectedBurden = monitoringReportPostureBurden(data.activity, window);
  const keys = Object.keys(expectedBurden) as (keyof typeof expectedBurden)[];
  if (!hasShape(burden, keys) || keys.some(key => burden[key] !== expectedBurden[key])) return false;
  const { assessedCritical, covered, gaps, unverified, unknownCriticality, deliveryTested } = coverage;
  const axes = deriveMonitoringReportPosture(
    {
      coverage: { assessedCritical, covered, gaps, unverified, unknownCriticality, deliveryTested },
      burden: expectedBurden,
    },
    expectedPolicy
  );
  return axes.coverageAxis === value.coverageAxis && axes.burdenAxis === value.burdenAxis && axes.position === value.position;
}

function isScopeData(
  value: unknown,
  window: MonitoringReportWindow,
  generation: MonitoringReportEvidenceBinding['artifactGeneration'],
  provider: ProviderName,
  /** A served response. Only a reader records how it evaluated the coverage; stored evidence never does. */
  served: boolean
): value is MonitoringReportScopeData {
  const { generatedAt } = generation;
  const aws = provider === ProviderName.Aws;
  const allowedSources = aws ? AWS_MONITORING_REPORT_CONFIGURATION_SOURCES : MONITORING_REPORT_CONFIGURATION_SOURCES;
  const allowedFamilies = aws ? AWS_MONITORING_REPORT_RULE_FAMILIES : AZURE_RULE_FAMILIES;
  const historySource = aws ? 'alarm-history' : 'alert-instances';
  if (
    !hasShape(
      value,
      ['baselineVersion', 'sources', 'ruleInventory', 'criticalConditions', 'findings', 'actions', 'activity', 'costs'],
      [
        'conditions',
        'rules',
        'openAlerts',
        'topology',
        'processingRules',
        'workspaceArchitecture',
        'coverageSummary',
        'previousScan',
        'responseReadiness',
        'posture',
        'resourceCoverage',
        'resourceCoverageUnavailableReason',
        'priorityProofs',
      ]
    ) ||
    !isId(value.baselineVersion)
  )
    return false;
  const {
    sources,
    ruleInventory,
    criticalConditions,
    findings,
    actions,
    activity,
    costs,
    priorityProofs,
    resourceCoverage,
    conditions,
    rules,
    openAlerts,
    topology,
    processingRules,
    workspaceArchitecture,
  } = value;
  if (
    (conditions !== undefined && (!isRows(conditions, LIMITS.conditions, isCondition) || !isUnique(conditions.rows, row => row.id))) ||
    (rules !== undefined &&
      (!isRows(rules, LIMITS.rules, (row): row is MonitoringReportRule => isRule(row, generatedAt, aws)) || !isUnique(rules.rows, row => row.id))) ||
    (openAlerts !== undefined && !isOpenAlerts(openAlerts, window)) ||
    (topology !== undefined && !isTopology(topology, generatedAt)) ||
    (workspaceArchitecture !== undefined && !isWorkspaceArchitecture(workspaceArchitecture)) ||
    (resourceCoverage !== undefined && (aws || !isResourceCoverage(resourceCoverage))) ||
    (value.resourceCoverageUnavailableReason !== undefined &&
      (aws ||
        resourceCoverage !== undefined ||
        !isOneOf(value.resourceCoverageUnavailableReason, MONITORING_REPORT_RESOURCE_COVERAGE_UNAVAILABLE_REASONS))) ||
    (processingRules !== undefined && !isProcessingRuleDetails(processingRules, generatedAt))
  )
    return false;
  if (
    !Array.isArray(sources) ||
    sources.length > allowedSources.length ||
    sources.includes(undefined) ||
    !sources.every(isSourceCoverage) ||
    !sources.every(row => isOneOf(row.source, allowedSources) && (!aws || row.collection === undefined)) ||
    !isUnique(sources, row => row.source) ||
    !Array.isArray(ruleInventory) ||
    ruleInventory.length > allowedFamilies.length ||
    ruleInventory.includes(undefined) ||
    !ruleInventory.every(isRuleInventory) ||
    !ruleInventory.every(row => isOneOf(row.family, allowedFamilies)) ||
    !isUnique(ruleInventory, row => row.family) ||
    (value.responseReadiness !== undefined && !isResponseReadiness(value.responseReadiness, ruleInventory, rules?.rows ?? [])) ||
    !isConditionCounts(criticalConditions) ||
    !isRows(findings, LIMITS.findings, isFinding) ||
    !isRows(actions, LIMITS.actions, isAction) ||
    (priorityProofs !== undefined && (aws || !isRows(priorityProofs, LIMITS.priorityProofs, isPriorityProof))) ||
    !isRows(costs, LIMITS.costs, isCost) ||
    !isActivity(activity, window) ||
    (value.posture !== undefined && !isScopePosture(value.posture, { activity, criticalConditions }, window, provider)) ||
    (value.previousScan !== undefined &&
      (!isPlainRecord(value.previousScan) ||
        (value.previousScan.coverageSummary !== undefined && value.coverageSummary === undefined) ||
        !isPreviousScan(value.previousScan, generation, activity)))
  )
    return false;
  const matchesTarget = (target: MonitoringReportTarget) => target.kind !== (aws ? 'subscription' : 'account');
  if (
    (aws && (openAlerts !== undefined || workspaceArchitecture !== undefined || processingRules !== undefined)) ||
    (aws && activity.observedAtUtc !== undefined && (activity.openResponseCount !== undefined || activity.activeConditionCount !== undefined)) ||
    (aws &&
      ruleInventory.some(
        row => row.definitions?.enabledWithoutActionGroup !== undefined || row.definitions?.enabledWithUnknownActionGroups !== undefined
      )) ||
    conditions?.rows.some(
      condition =>
        !isOneOf(condition.family, allowedFamilies) ||
        condition.appliesTo.kind === (aws ? 'subscription' : 'account') ||
        (aws && condition.reference.catalog === 'amba')
    ) ||
    rules?.rows.some(rule => {
      if (!isOneOf(rule.family, allowedFamilies)) return true;
      const { scope, cloudWatch } = rule;
      if (scope.kind === 'resources' && !scope.targets.every(matchesTarget)) return true;
      if ('target' in scope && !matchesTarget(scope.target)) return true;
      if (!aws) return cloudWatch !== undefined || scope.kind === 'account';
      return (
        rule.actionGroupIds.length > 0 ||
        rule.resolution !== undefined ||
        scope.kind === 'subscription' ||
        scope.kind === 'resource-group' ||
        scope.kind === 'workspace' ||
        (scope.kind === 'account' && scope.target.kind !== 'account') ||
        (cloudWatch?.treatMissingData !== undefined && rule.family === 'composite-alarms')
      );
    }) ||
    !findings.rows.every(({ target, routing }) => matchesTarget(target) && (!aws || routing.processingRuleIds === undefined)) ||
    !actions.rows.every(({ target }) => matchesTarget(target)) ||
    (activity.observedAtUtc !== undefined &&
      (!activity.ruleTargetGroups.rows.every(({ target }) => matchesTarget(target)) ||
        activity.changeAssociations?.rows.some(({ target }) => !matchesTarget(target)))) ||
    (openAlerts?.observedAtUtc !== undefined && !openAlerts.alerts.rows.every(({ target }) => matchesTarget(target))) ||
    topology?.nodes.rows.some(node =>
      aws
        ? !isOneOf(node.kind, ['account', 'resource', 'resource-group', 'alert-rule', 'sns-topic'])
        : node.kind === 'account' || node.kind === 'sns-topic'
    )
  )
    return false;
  if (value.coverageSummary !== undefined) {
    const summary = value.coverageSummary;
    if (
      !isCoverageSummary(summary) ||
      summary.configuredMatches + summary.verifiedGaps + summary.unverified !== findings.totalCount ||
      findings.rows.filter(row => row.rule.state === 'configured-match').length > summary.configuredMatches ||
      findings.rows.filter(row => row.rule.state === 'verified-gap').length > summary.verifiedGaps ||
      findings.rows.filter(row => row.rule.state === 'unverified').length > summary.unverified
    )
      return false;
  }
  const sourceCoverage = new Map(sources.map(row => [row.source, row.coverage]));
  const actionIds = actions.rows.flatMap(row => [row.id, ...(row.previousIds ?? [])]);
  const proofIds = priorityProofs?.rows.flatMap(row => [row.actionId, ...(row.previousIds ?? [])]) ?? [];
  const knownEvidenceSources = (row: { evidence: MonitoringReportEvidenceRef[] }) =>
    row.evidence.every(ref => {
      if (ref.source === 'alert-instances') return !aws;
      if (ref.source === 'alarm-history') return aws && activity.observedAtUtc !== undefined;
      return sourceCoverage.has(ref.source);
    });
  const hasObservation = (source: MonitoringReportSourceCoverage['source']) => sourceCoverage.get(source)?.observedAtUtc !== undefined;
  const workspaceActionIds = new Set(workspaceArchitecture?.actions.rows.map(({ id }) => id));
  const pricedIngestionScenarios = new Set(
    costs.rows.filter(cost => cost.kind === 'scenario-cost' && cost.component === 'ingestion' && cost.status === 'available').map(cost => cost.id)
  );
  const logRuleIds = new Set(rules?.rows.filter(row => row.family === 'log-search-rules').map(({ id }) => id));
  return (
    ruleInventory.every(
      row => (row.inventoryCount === undefined || hasObservation('inventory')) && (row.definitions === undefined || hasObservation(row.family))
    ) &&
    isUnique(findings.rows, row => row.id) &&
    isUnique([...actionIds, ...proofIds], id => id) &&
    (priorityProofs?.rows.every(proof =>
      proof.sources.every(source => {
        const observation = source === 'alert-instances' || source === 'alarm-history' ? undefined : sourceCoverage.get(source);
        return observation?.state === 'complete' && Date.parse(observation.observedAtUtc) <= Date.parse(generatedAt);
      })
    ) ??
      true) &&
    isUnique(costs.rows, row => row.id) &&
    (topology === undefined ||
      topology.nodes.rows.every(
        node =>
          node.kind !== 'workspace' ||
          node.workspaceSettings?.capIncrease === undefined ||
          pricedIngestionScenarios.has(node.workspaceSettings.capIncrease.costId)
      )) &&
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
      return activity.state === 'complete' && action.evidence.some(ref => ref.source === historySource);
    }) &&
    (openAlerts === undefined || sharesAlertObservation(openAlerts, activity)) &&
    (processingRules?.data === undefined || hasObservation('processing-rules')) &&
    resolvesProcessingRules(processingRules?.data, findings.rows) &&
    (!workspaceArchitecture ||
      (workspaceArchitecture.actions.rows.every(knownEvidenceSources) &&
        workspaceArchitecture.workspaces.rows.every(
          row => row.reviews.every(({ actionId }) => workspaceActionIds.has(actionId)) && row.ruleIds.rows.every(id => logRuleIds.has(id))
        ))) &&
    isConsistentMapAndRules(rules, topology, findings.rows, activity, openAlerts, knownEvidenceSources, hasObservation) &&
    resolvesConditions(conditions, findings.rows, rules, resourceCoverage) &&
    // External monitoring is published only with its declared source.
    (resourceCoverage?.external === undefined || sourceCoverage.has('external-monitoring')) &&
    isConsistentMapEvidence(topology, resourceCoverage, rules) &&
    (resourceCoverage?.evaluation === undefined || (served && Date.parse(resourceCoverage.evaluation.evaluatedAtUtc) >= Date.parse(generatedAt)))
  );
}

/**
 * Map edges agree with the rows and rules the report publishes. External edges need resource-level evidence for every
 * visible resource they leave, and never claim stronger evidence than the row. Query edges match their rule's family,
 * and Prometheus rule groups query only a workspace.
 */
const PROMETHEUS_WORKSPACE_TYPE = 'microsoft.monitor/accounts';

function isConsistentMapEvidence(
  topology: MonitoringReportTopology | undefined,
  coverage: MonitoringReportResourceCoverage | undefined,
  rules: ReportBoundedRows<MonitoringReportRule> | undefined
): boolean {
  if (!topology) return true;
  const nodes = new Map(topology.nodes.rows.map(node => [node.id, node]));
  const summaries = new Map(coverage?.external?.services.map(row => [row.service, row]));
  const rowsById = new Map(coverage?.resources.rows.map(row => [row.target.id, row]));
  const rulesById = new Map(rules?.rows.map(rule => [rule.id, rule]));
  // Distinct resources each service's edges claim, by strength, alongside the visible rows with that evidence.
  /**
   * Resources each service's rows and edges claim, by strength. Omitted group members have no IDs: they are distinct
   * from every retained edge source but may be visible rows, so they raise only the edge-side lower bound.
   */
  type Claims = { rows: Set<string>; edges: Set<string>; omitted: Map<string, number> };
  const newClaims = (): Claims => ({ rows: new Set(), edges: new Set(), omitted: new Map() });
  const claimed = new Map<string, { observed: Claims; configured: Claims; any: Claims }>();
  const claim = (service: string) => {
    let entry = claimed.get(service);
    if (!entry) claimed.set(service, (entry = { observed: newClaims(), configured: newClaims(), any: newClaims() }));
    return entry;
  };
  for (const row of coverage?.resources.rows ?? [])
    for (const entry of row.external ?? []) {
      const claims = claim(entry.service);
      claims.any.rows.add(row.target.id);
      if (entry.kinds.includes('partner-integration')) claims.observed.rows.add(row.target.id);
      if (entry.kinds.some(kind => kind !== 'monitoring-tag')) claims.configured.rows.add(row.target.id);
    }
  const retainedSources = (id: string): string[] => {
    const node = nodes.get(id);
    return node?.kind === 'resource' ? [node.id] : node?.kind === 'resource-group' ? node.members.rows.map(member => member.id) : [];
  };
  const omittedMembers = (id: string): number | undefined => {
    const node = nodes.get(id);
    return node?.kind === 'resource-group' && node.members.omittedCount > 0 ? node.members.omittedCount : undefined;
  };
  for (const edge of topology.edges.rows) {
    const to = nodes.get(edge.to);
    if (to?.kind !== 'external-service') continue;
    const claims = claim(to.service);
    const levels =
      edge.evidence === 'observed'
        ? [claims.any, claims.configured, claims.observed]
        : edge.evidence === 'configured'
          ? [claims.any, claims.configured]
          : [claims.any];
    for (const level of levels) {
      for (const id of retainedSources(edge.from)) level.edges.add(id);
      // Keyed by group, so several edges from one group count its omitted members once.
      const omitted = omittedMembers(edge.from);
      if (omitted !== undefined) level.omitted.set(edge.from, omitted);
    }
  }
  const lowerBound = ({ rows, edges, omitted }: Claims) => {
    let hidden = 0;
    for (const count of omitted.values()) hidden += count;
    return Math.max(new Set([...rows, ...edges]).size, edges.size + hidden);
  };
  // A summary supports at most as many resources as its counts: partner lists for observed flow, any kind other than a
  // tag for configured paths, and any resource-level kind for inferred ones.
  for (const [service, { observed, configured, any }] of claimed) {
    const evidence = (summaries.get(service as MonitoringReportExternalMonitoring['services'][number]['service'])?.evidence ?? []).filter(entry =>
      isOneOf(entry.kind, MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS)
    );
    const sum = (rows: typeof evidence) => rows.reduce((total, entry) => total + entry.resourceCount, 0);
    const partner = sum(evidence.filter(entry => entry.kind === 'partner-integration'));
    const nonTag = sum(evidence.filter(entry => entry.kind !== 'monitoring-tag'));
    if (lowerBound(observed) > partner || lowerBound(configured) > nonTag || lowerBound(any) > sum(evidence)) return false;
  }
  const hasPrometheusRule = rules === undefined || rules.omittedCount > 0 || rules.rows.some(rule => rule.family === 'prometheus-rule-groups');
  return topology.edges.rows.every(edge => {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (edge.kind === 'queries') {
      // Prometheus rule groups query an Azure Monitor workspace, never a Log Analytics workspace.
      if (edge.source === 'prometheus-rule-groups' && (to?.kind !== 'workspace' || to.resourceType !== PROMETHEUS_WORKSPACE_TYPE)) return false;
      // Prometheus queries come only from rule groups, and rule groups only make Prometheus queries.
      const rule = from?.kind === 'alert-rule' && from.ruleId !== undefined ? rulesById.get(from.ruleId) : undefined;
      // A complete rule list without a rule group leaves no source for a Prometheus query.
      if (rule === undefined) return edge.source !== 'prometheus-rule-groups' || hasPrometheusRule;
      return (rule.family === 'prometheus-rule-groups') === (edge.source === 'prometheus-rule-groups');
    }
    if (to?.kind !== 'external-service') return true;
    const { service } = to;
    // An external edge needs resource-level evidence in the published summary, and observed flow needs a partner list.
    const summary = summaries.get(service);
    if (summary?.confidence !== 'resource') return false;
    if (edge.evidence === 'observed' && !summary.evidence.some(entry => entry.kind === 'partner-integration' && entry.resourceCount > 0))
      return false;
    return retainedSources(edge.from).every(id => {
      const row = rowsById.get(id);
      if (row === undefined) return true;
      const entry = row.external?.find(item => item.service === service);
      // A full service list may omit this service.
      if (entry === undefined) return (row.external?.length ?? 0) === LIMITS.rowExternalServices;
      // A declared tag draws an inferred edge, and configured evidence never claims observed flow.
      if (entry.path === 'declared') return edge.evidence === 'inferred';
      return entry.path === 'observed' || edge.evidence !== 'observed';
    });
  });
}

function resolvesProcessingRules(
  rules: ReportBoundedRows<MonitoringReportProcessingRule> | undefined,
  findings: readonly MonitoringReportFinding[]
): boolean {
  const byId = new Map(rules?.rows.map(rule => [rule.id, rule]));
  return findings.every(({ routing }) => {
    if (!routing.processingRuleIds) return true;
    return (
      Boolean(rules) &&
      routing.processingRuleIds.rows.every(id => {
        const rule = byId.get(id);
        return rule
          ? rule.state === 'enabled' && rule.action !== undefined && rule.scope.kind !== 'unknown' && rule.schedule.kind !== 'unverified'
          : (rules?.omittedCount ?? 0) > 0;
      })
    );
  });
}

/** A complete condition list explains every condition that findings, rule matches and setting comparisons reference. */
function resolvesConditions(
  conditions: ReportBoundedRows<MonitoringReportCondition> | undefined,
  findings: readonly MonitoringReportFinding[],
  rules: ReportBoundedRows<MonitoringReportRule> | undefined,
  resourceCoverage: MonitoringReportResourceCoverage | undefined
): boolean {
  const byId = new Map(conditions?.rows.map(condition => [condition.id, condition]));
  const signalReferencesResolve = resourceCoverage?.resources.rows.every(row =>
    row.signals.every(({ recommendedConditionId }) => {
      if (!recommendedConditionId) return true;
      const condition = byId.get(recommendedConditionId);
      return condition
        ? condition.appliesTo.kind === 'resource-types' &&
            condition.appliesTo.resourceTypes.some(type => type.toLowerCase() === row.resourceType.toLowerCase()) &&
            condition.recommended?.kind === 'metric'
        : (conditions?.omittedCount ?? 0) > 0;
    })
  );
  if (signalReferencesResolve === false) return false;
  if (!conditions || conditions.omittedCount > 0) return true;
  return (
    findings.every(finding => byId.has(finding.conditionId)) &&
    (rules?.rows ?? []).every(
      rule =>
        rule.matchedConditionIds.every(id => byId.has(id)) && (rule.settingComparisons ?? []).every(comparison => byId.has(comparison.conditionId))
    )
  );
}

/** Rule counts need observed history, map edges need an observed source, and complete rule lists resolve every reference. */
function isConsistentMapAndRules(
  rules: ReportBoundedRows<MonitoringReportRule> | undefined,
  topology: MonitoringReportTopology | undefined,
  findings: readonly MonitoringReportFinding[],
  activity: MonitoringReportAlertActivity,
  openAlerts: MonitoringReportOpenAlerts | undefined,
  knownEvidenceSources: (row: { evidence: MonitoringReportEvidenceRef[] }) => boolean,
  hasObservation: (source: MonitoringReportSourceCoverage['source']) => boolean
): boolean {
  const firedCount = activity.observedAtUtc === undefined ? undefined : activity.firedCount;
  if (
    rules &&
    !rules.rows.every(rule => {
      const ruleSource = rule.detail === 'definition' ? rule.family : 'inventory';
      return (
        knownEvidenceSources(rule) &&
        hasObservation(ruleSource) &&
        rule.evidence.some(ref => ref.source === ruleSource) &&
        (rule.activity === undefined || (firedCount !== undefined && rule.activity.firedCount <= firedCount))
      );
    })
  )
    return false;
  if (
    topology &&
    (!topology.edges.rows.every(edge => hasObservation(edge.source)) ||
      !topology.nodes.rows.every(node => {
        if (node.kind === 'sns-topic') {
          const { subscriptions, routing } = node;
          if (subscriptions?.data !== undefined && !hasObservation('sns-topics')) return false;
          if (routing.state !== 'configured') return true;
          const channels = subscriptions?.data?.channels;
          return (
            subscriptions?.coverage.state !== 'stale' &&
            channels !== undefined &&
            routing.channels.every(channel => channels.some(row => row.channel === channel))
          );
        }
        if (node.kind !== 'action-group') return true;
        const { receivers, routing } = node;
        const counts = receivers?.data?.counts;
        if (counts === undefined) return isOneOf(routing.state, ['referenced', 'unverified']) || hasObservation('action-groups');
        if (routing.state === 'referenced' || !hasObservation('action-groups')) return false;
        return (
          routing.state !== 'configured' ||
          receivers?.coverage.state !== 'complete' ||
          routing.channels.every(channel => counts.some(count => count.channel === channel))
        );
      }) ||
      // Machine agents are read with the data collection rule associations.
      !topology.nodes.rows.every(
        node =>
          !(node.kind === 'resource' || node.kind === 'resource-group') ||
          node.monitoringAgent === undefined ||
          hasObservation('data-collection-associations')
      ))
  )
    return false;
  if (!rules) return true;
  const rulesById = new Map(rules.rows.map(rule => [rule.id, rule]));
  const ruleOmitted = rules.omittedCount > 0;
  const resolvesRule = (ruleId: string | undefined) => ruleId === undefined || rulesById.has(ruleId) || ruleOmitted;
  const nodesById = new Map(topology?.nodes.rows.map(node => [node.id, node.kind]));
  return (
    findings.every(finding => {
      if (finding.rule.state !== 'configured-match') return true;
      const rule = rulesById.get(finding.rule.ruleId);
      if (rule === undefined) return ruleOmitted;
      return (
        rule.detail === 'definition' &&
        rule.state === 'enabled' &&
        (rule.matchedConditionIds.length === LIMITS.ruleConditions || rule.matchedConditionIds.includes(finding.conditionId))
      );
    }) &&
    (topology === undefined ||
      rules.rows.every(rule =>
        (rule.cloudWatch?.notificationTargetIds ?? []).every(id => {
          const kind = nodesById.get(id);
          return kind === 'sns-topic' || (kind === undefined && topology.nodes.omittedCount > 0);
        })
      )) &&
    (!topology || topology.nodes.rows.every(node => node.kind !== 'alert-rule' || resolvesRule(node.ruleId))) &&
    (openAlerts?.observedAtUtc === undefined || openAlerts.alerts.rows.every(alert => resolvesRule(alert.ruleId)))
  );
}

const DETAIL_BINDING_KEYS = ['schemaVersion', 'companyId', 'scope', 'artifactGeneration', 'window'] as const;

function isDetailArtifact(
  value: unknown,
  keys: readonly string[],
  expected: MonitoringReportDetailBinding
): value is JsonRecord & MonitoringReportDetailBinding {
  return (
    hasShape(value, [...DETAIL_BINDING_KEYS, ...keys]) &&
    value.schemaVersion === MONITORING_REPORT_DETAIL_SCHEMA_VERSION &&
    isId(value.companyId) &&
    isScope(value.scope) &&
    value.scope.providerName === ProviderName.Azure &&
    isGeneration(value.artifactGeneration) &&
    isHistoryWindow(value.window) &&
    matchesEvidenceBinding({ companyId: value.companyId, scope: value.scope, artifactGeneration: value.artifactGeneration }, expected) &&
    value.window.fromInclusive === expected.window.fromInclusive &&
    value.window.throughExclusive === expected.window.throughExclusive
  );
}

const isDetailPageRowCount = (value: unknown): value is number => isCount(value) && value > 0 && value <= DETAIL_LIMITS.rowsPerPage;

function isDetailFindingsIndex(value: unknown): value is MonitoringReportDetailIndex['findings'] {
  return (
    hasShape(value, ['totalCount', 'omittedCount', 'pages']) &&
    isCount(value.totalCount) &&
    isCount(value.omittedCount) &&
    isDenseList(
      value.pages,
      DETAIL_LIMITS.pagesPerSection,
      (page): page is MonitoringReportDetailIndex['findings']['pages'][number] => hasShape(page, ['rowCount']) && isDetailPageRowCount(page.rowCount)
    ) &&
    value.pages.reduce((count, page) => count + page.rowCount, value.omittedCount) === value.totalCount
  );
}

type ObservedDetailActivity = Extract<MonitoringReportDetailActivityIndex, { firedCount: number }>;

function isObservedDetailActivity(value: unknown, window: MonitoringReportWindow): value is ObservedDetailActivity {
  const keys = ['coverage', 'firedCount', 'ungroupedFireCount', 'omittedFireCount', 'shortLivedThresholdSeconds', 'pages'];
  if (!hasShape(value, keys)) return false;
  const { coverage, firedCount, ungroupedFireCount, omittedFireCount } = value;
  return (
    hasShape(coverage, ['state', 'observedAtUtc', 'generationId', 'observedWindow'], ['reason']) &&
    isObservedCoverage(coverage) &&
    isWindow(coverage.observedWindow) &&
    (coverage.state !== 'complete' || coversWindow(coverage.observedWindow, window)) &&
    isCount(firedCount) &&
    isCount(ungroupedFireCount) &&
    isCount(omittedFireCount) &&
    isSeconds(value.shortLivedThresholdSeconds) &&
    isDenseList(
      value.pages,
      DETAIL_LIMITS.pagesPerSection,
      (page): page is ObservedDetailActivity['pages'][number] =>
        hasShape(page, ['rowCount', 'firedCount']) &&
        isDetailPageRowCount(page.rowCount) &&
        isCount(page.firedCount) &&
        page.firedCount >= page.rowCount
    ) &&
    value.pages.reduce((count, page) => count + page.firedCount, ungroupedFireCount + omittedFireCount) === firedCount
  );
}

/** Validates the index against the independently verified summary binding. */
export function isMonitoringReportDetailIndex(value: unknown, expected: MonitoringReportDetailBinding): value is MonitoringReportDetailIndex {
  if (!isDetailArtifact(value, ['findings', 'activity'], expected) || !isDetailFindingsIndex(value.findings)) return false;
  const { activity, window } = value;
  return (
    (hasShape(activity, ['coverage']) &&
      hasShape(activity.coverage, ['state']) &&
      isOneOf(activity.coverage.state, MONITORING_REPORT_UNOBSERVED_STATES)) ||
    isObservedDetailActivity(activity, window)
  );
}

const isDetailTarget = (value: unknown, allowLabel = false): value is MonitoringReportDetailTarget =>
  hasShape(value, ['kind', 'id'], allowLabel ? ['label'] : []) &&
  isOneOf(value.kind, TARGET_KINDS) &&
  isId(value.id) &&
  isOptional(value.label, isLabel);

function isDetailFindingRow(value: unknown): value is MonitoringReportDetailFindingRow {
  return (
    hasShape(value, ['conditionId', 'target', 'criticality', 'environment', 'rule', 'routing']) &&
    isId(value.conditionId) &&
    isDetailTarget(value.target) &&
    isOneOf(value.criticality, ['critical', 'non-critical', 'unknown']) &&
    isFindingEnvironment(value.environment) &&
    isFindingRule(value.rule) &&
    hasShape(value.routing, ['state', 'delivery']) &&
    isOneOf(value.routing.state, ROUTING_STATES) &&
    isDelivery(value.routing.delivery)
  );
}

function isDetailCaller(value: unknown): value is MonitoringReportDetailCaller {
  return (
    (hasShape(value, ['kind']) && isOneOf(value.kind, ['unknown', 'unclassified', 'not-applicable'])) ||
    (hasShape(value, ['kind'], ['actorId']) &&
      isOneOf(value.kind, ['user', 'service-principal', 'managed-identity']) &&
      (value.actorId === undefined || (typeof value.actorId === 'string' && /^[a-f0-9]{64}$/.test(value.actorId))))
  );
}

export function isMonitoringReportCallersResponse(value: unknown): value is MonitoringReportCallersResponse {
  if (!hasShape(value, ['firedCount', 'unresolvedFireCount', 'omittedCallerCount', 'callers'])) return false;
  const { firedCount, unresolvedFireCount, omittedCallerCount, callers } = value;
  if (
    !isCount(firedCount) ||
    !isCount(unresolvedFireCount) ||
    !isCount(omittedCallerCount) ||
    !isList(
      callers,
      MONITORING_REPORT_MAX_CALLERS,
      (row): row is MonitoringReportCallersResponse['callers'][number] =>
        hasShape(row, ['caller', 'label', 'kind', 'firedCount']) &&
        isBoundedPlainText(row.caller, 320) &&
        isBoundedPlainText(row.label, 320) &&
        isOneOf(row.kind, ['user', 'service-principal', 'managed-identity', 'unclassified']) &&
        isCount(row.firedCount) &&
        row.firedCount > 0
    ) ||
    !isUnique(callers, row => `${row.kind}:${row.caller.toLowerCase()}`)
  )
    return false;
  const unlistedFires = firedCount - unresolvedFireCount - callers.reduce((sum, row) => sum + row.firedCount, 0);
  return omittedCallerCount === 0 ? unlistedFires === 0 : callers.length === MONITORING_REPORT_MAX_CALLERS && unlistedFires >= omittedCallerCount;
}

function isDetailFiringRow(
  value: unknown,
  window: MonitoringReportWindow,
  observedWindow: MonitoringReportWindow
): value is MonitoringReportDetailFiringRow {
  const keys = [
    'ruleId',
    'target',
    'environment',
    'caller',
    'utcDate',
    'severity',
    'firstFiredAtUtc',
    'lastFiredAtUtc',
    'firedCount',
    'knownDurationCount',
    'shortLivedCount',
  ];
  if (!hasShape(value, keys, ['affectedResourceId'])) return false;
  const { utcDate, firstFiredAtUtc, lastFiredAtUtc, firedCount, knownDurationCount, shortLivedCount } = value;
  return (
    isId(value.ruleId) &&
    isDetailTarget(value.target, true) &&
    isOptional(value.affectedResourceId, isId) &&
    isFindingEnvironment(value.environment) &&
    isDetailCaller(value.caller) &&
    isOneOf(value.severity, MONITORING_REPORT_SEVERITIES) &&
    isIsoUtcTimestamp(firstFiredAtUtc) &&
    isIsoUtcTimestamp(lastFiredAtUtc) &&
    firstFiredAtUtc.slice(0, 10) === utcDate &&
    lastFiredAtUtc.slice(0, 10) === utcDate &&
    firstFiredAtUtc >= window.fromInclusive &&
    firstFiredAtUtc >= observedWindow.fromInclusive &&
    firstFiredAtUtc <= lastFiredAtUtc &&
    lastFiredAtUtc < window.throughExclusive &&
    lastFiredAtUtc < observedWindow.throughExclusive &&
    isCount(firedCount) &&
    firedCount > 0 &&
    (firedCount !== 1 || firstFiredAtUtc === lastFiredAtUtc) &&
    isCount(knownDurationCount) &&
    knownDurationCount <= firedCount &&
    isCount(shortLivedCount) &&
    shortLivedCount <= knownDurationCount
  );
}

function firingDetailKey(row: MonitoringReportDetailFiringRow): string {
  return JSON.stringify([
    row.ruleId,
    row.target.kind,
    row.target.id,
    row.affectedResourceId,
    row.utcDate,
    row.severity,
    row.caller.kind,
    row.caller.actorId,
  ]);
}

/** Validates a page against its previously validated index and per-page counts. */
export function isMonitoringReportDetailPage(value: unknown, index: MonitoringReportDetailIndex): value is MonitoringReportDetailPage {
  if (!isDetailArtifact(value, ['section', 'pageIndex', 'rows'], index) || !isCount(value.pageIndex)) return false;
  const { pageIndex, rows, window } = value;
  if (value.section === 'findings') {
    const descriptor = index.findings.pages[pageIndex];
    return (
      descriptor !== undefined &&
      isDenseList(rows, descriptor.rowCount, isDetailFindingRow, descriptor.rowCount) &&
      isUnique(rows, row => `${row.conditionId}:${row.target.kind}:${row.target.id}`)
    );
  }

  const { activity } = index;
  if (value.section !== 'activity' || activity.pages === undefined) return false;
  const descriptor = activity.pages[pageIndex];
  const { observedWindow } = activity.coverage;
  return (
    descriptor !== undefined &&
    isDenseList(
      rows,
      descriptor.rowCount,
      (row): row is MonitoringReportDetailFiringRow => isDetailFiringRow(row, window, observedWindow),
      descriptor.rowCount
    ) &&
    isUnique(rows, firingDetailKey) &&
    rows.reduce((count, row) => count + row.firedCount, 0) === descriptor.firedCount
  );
}

/** Validates the live or fallback open-alert list for one authorized subscription. */
export function isMonitoringLiveOpenAlertsResponse(value: unknown): value is MonitoringLiveOpenAlertsResponse {
  if (
    !hasShape(value, ['schemaVersion', 'companyId', 'scope', 'window', 'origin', 'openAlerts'], ['fallbackReason']) ||
    value.schemaVersion !== MONITORING_REPORT_SCHEMA_VERSION ||
    !isId(value.companyId) ||
    !isScope(value.scope) ||
    value.scope.providerName !== ProviderName.Azure ||
    !isHistoryWindow(value.window) ||
    !isOpenAlerts(value.openAlerts, value.window, value.origin === 'scan')
  )
    return false;
  const { origin, openAlerts } = value;
  if (origin === 'live') {
    return !Object.prototype.hasOwnProperty.call(value, 'fallbackReason') && isOneOf(openAlerts.state, ['complete', 'partial']);
  }
  if (!isOneOf(value.fallbackReason, ['permission-denied', 'unavailable', 'throttled'])) return false;
  return origin === 'scan' ? openAlerts.observedAtUtc !== undefined : origin === 'unavailable' && openAlerts.observedAtUtc === undefined;
}

/** Validates stored evidence. Pass the trusted read binding to verify identity as well as shape. */
export function isMonitoringReportEvidence(value: unknown, expected?: MonitoringReportStoredEvidenceBinding): value is MonitoringReportEvidence {
  if (
    !hasShape(value, ['schemaVersion', 'companyId', 'scope', 'artifactGeneration', 'window', 'report'], ['externalTopologyScopes', 'awsBinding']) ||
    value.schemaVersion !== MONITORING_REPORT_SCHEMA_VERSION ||
    !isId(value.companyId) ||
    !isScope(value.scope) ||
    !isGeneration(value.artifactGeneration) ||
    !isHistoryWindow(value.window)
  )
    return false;

  if (expected && !matchesEvidenceBinding({ companyId: value.companyId, scope: value.scope, artifactGeneration: value.artifactGeneration }, expected))
    return false;

  if (!isScopeData(value.report, value.window, value.artifactGeneration, value.scope.providerName, false)) return false;
  if (value.scope.providerName === ProviderName.Aws) {
    return (
      !Object.prototype.hasOwnProperty.call(value, 'externalTopologyScopes') &&
      hasShape(value.awsBinding, ['cloudAccountId', 'incarnationId']) &&
      isId(value.awsBinding.cloudAccountId) &&
      isId(value.awsBinding.incarnationId) &&
      (expected === undefined ||
        (value.awsBinding.cloudAccountId === expected.awsBinding?.cloudAccountId &&
          value.awsBinding.incarnationId === expected.awsBinding.incarnationId))
    );
  }
  if (Object.prototype.hasOwnProperty.call(value, 'awsBinding')) return false;
  if (value.externalTopologyScopes === undefined) return true;
  const topology = value.report.topology;
  if (!topology) return false;
  // Group nodes and external services are local to the report scope.
  const nodeIds = new Set(
    topology.nodes.rows.filter(node => node.kind !== 'resource-group' && node.kind !== 'external-service').map(node => node.id)
  );
  const workspaceArchitectureIds = new Set(
    value.report.workspaceArchitecture?.workspaces.rows.flatMap(row => [row.workspace.id, ...row.applicationInsights.rows.map(app => app.id)])
  );
  const reportScopeId = value.scope.providerScopeId.toLowerCase();
  return (
    isList(
      value.externalTopologyScopes,
      LIMITS.topologyNodes,
      (entry): entry is NonNullable<MonitoringReportEvidence['externalTopologyScopes']>[number] =>
        hasShape(entry, ['nodeId', 'scope']) &&
        isId(entry.nodeId) &&
        nodeIds.has(entry.nodeId) &&
        !workspaceArchitectureIds.has(entry.nodeId) &&
        isScope(entry.scope) &&
        entry.scope.providerName === ProviderName.Azure &&
        entry.scope.providerScopeId.toLowerCase() !== reportScopeId
    ) && isUnique(value.externalTopologyScopes, entry => entry.nodeId)
  );
}

/** Validates the authorized report projection. Authorization still happens in the serving application. */
export function isMonitoringReportResponse(value: unknown): value is MonitoringReportResponse {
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
        isScopeData(result.report, window, result.artifactGeneration, result.scope.providerName, true)
      );
    }) && isUnique(value.results, result => `${result.scope.providerName}:${result.scope.providerScopeId.toLowerCase()}`)
  );
}
