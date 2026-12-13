import type { MonitoringReportScopeData } from './contracts';
import {
  MONITORING_LOGGING_DESIGN_CHECKS,
  MONITORING_LOGGING_SAVING_RULES,
  MONITORING_LOGGING_WAVE_KINDS,
  type MonitoringLoggingDesignCheck,
  type MonitoringLoggingSaving,
  type MonitoringLoggingWave,
} from './loggingDesign';
import { hasValidMonitoringLoggingDesignSections } from './loggingDesignValidation';

type ChangeWaveKind = Exclude<MonitoringLoggingWave['kind'], 'retirement-review'>;
type Architecture = NonNullable<MonitoringReportScopeData['workspaceArchitecture']>;

/** The contract accepts at most 25 finding IDs per wave. */
const FINDINGS_PER_WAVE = 25;

/**
 * Fixed wording per wave. Risk describes the change itself: moving telemetry can lose data or break queries, so it is
 * high; policy-driven collection changes are low. Report text is white-label, so it never names the product.
 */
const WAVES: Record<ChangeWaveKind, Pick<MonitoringLoggingWave, 'title' | 'risk' | 'rollback'>> = {
  'contain-risk': {
    title: 'Contain cost, data-loss and access risk',
    risk: 'medium',
    rollback: 'Each change is a setting on the workspace, table or collection rule. Restore the previous value to undo it.',
  },
  'collect-consistently': {
    title: 'Make collection consistent through policy',
    risk: 'low',
    rollback: 'Remove the policy assignment or collection setting. Data already collected stays in its workspace.',
  },
  'move-telemetry': {
    title: 'Move telemetry to its target destination',
    risk: 'high',
    rollback: 'Keep the old route until the next scan shows fresh data at the new destination and replacement alerts are verified, then retire it.',
  },
  'consolidate-routing': {
    title: 'Consolidate alert routing',
    risk: 'medium',
    rollback: 'Point the alert or processing rule back at its previous action group. Removed groups can be recreated from their definition.',
  },
};

const CHECK_WAVES = new Map<string, { wave?: ChangeWaveKind; order: number }>(
  MONITORING_LOGGING_DESIGN_CHECKS.map((check, order) => [check.id, { wave: 'wave' in check ? check.wave : undefined, order }])
);

const checkWave = (check: MonitoringLoggingDesignCheck): ChangeWaveKind | undefined =>
  check.state === 'fail' || check.state === 'review' ? CHECK_WAVES.get(check.id)?.wave : undefined;

const savingWave = (saving: MonitoringLoggingSaving): ChangeWaveKind | undefined =>
  saving.kind && (saving.state === 'estimated' || saving.state === 'needs-review') ? MONITORING_LOGGING_SAVING_RULES[saving.kind].wave : undefined;

const savingValue = (saving: MonitoringLoggingSaving): number => (saving.state === 'estimated' ? saving.monthlyAmount.maximumMinor : -1);

/**
 * Groups the published design checks and savings into ordered waves. A failing or review check joins the wave its
 * catalogue entry names; an estimated or needs-review saving joins its kind's wave. Within a wave, failures lead,
 * then reviews in catalogue order, then savings by estimated value and report order.
 *
 * Retirement reviews come from `retire-reminder` fixes and need a review date. No published evidence carries one,
 * so no retirement wave is derived until it does.
 */
export function deriveMonitoringLoggingWaves(architecture: Pick<Architecture, 'designChecks' | 'savings'>): MonitoringLoggingWave[] {
  const findings = new Map<ChangeWaveKind, string[]>();
  const add = (wave: ChangeWaveKind | undefined, id: string): void => {
    if (!wave) return;
    const ids = findings.get(wave) ?? [];
    if (!ids.includes(id)) ids.push(id);
    findings.set(wave, ids);
  };
  (architecture.designChecks?.rows ?? [])
    .filter(check => checkWave(check))
    .sort(
      (left, right) =>
        Number(left.state !== 'fail') - Number(right.state !== 'fail') ||
        (CHECK_WAVES.get(left.id)?.order ?? 0) - (CHECK_WAVES.get(right.id)?.order ?? 0)
    )
    .forEach(check => add(checkWave(check), check.id));
  (architecture.savings?.rows ?? [])
    .map((saving, position) => ({ saving, position }))
    .filter(({ saving }) => savingWave(saving))
    .sort((left, right) => savingValue(right.saving) - savingValue(left.saving) || left.position - right.position)
    .forEach(({ saving }) => add(savingWave(saving), saving.id));
  return MONITORING_LOGGING_WAVE_KINDS.flatMap((kind): MonitoringLoggingWave[] => {
    if (kind === 'retirement-review') return [];
    const ids = findings.get(kind);
    if (!ids?.length) return [];
    return [{ kind, ...WAVES[kind], findingIds: ids.slice(0, FINDINGS_PER_WAVE), verifyOnNewerScan: true }];
  });
}

/**
 * Replaces any stored waves with the ones derived from the report's own checks and savings, so every reader (the API,
 * scheduled report packs) places them the same way without a new scan. Waves that would not validate are left out
 * rather than withholding the report; `onDropped` lets the caller log that.
 */
export function withMonitoringLoggingWaves<T extends Pick<MonitoringReportScopeData, 'workspaceArchitecture'>>(
  report: T,
  onDropped?: (waveCount: number) => void
): T {
  const architecture = report.workspaceArchitecture;
  if (!architecture || (!architecture.designChecks && !architecture.savings && !architecture.waves)) return report;
  const { waves: published, ...rest } = architecture;
  const waves = deriveMonitoringLoggingWaves(rest);
  if (!waves.length) return published ? { ...report, workspaceArchitecture: rest } : report;
  const withWaves: Architecture = { ...rest, waves };
  if (!hasValidMonitoringLoggingDesignSections(withWaves as unknown as Record<string, unknown>)) {
    onDropped?.(waves.length);
    return { ...report, workspaceArchitecture: rest };
  }
  return { ...report, workspaceArchitecture: withWaves };
}
