/**
 * AI token usage for one report job, stored on the `reportjobs` row as `aiUsageJson`
 * (core/specs/reporting/generation/background-report-generation/background-report-generation-ai-assistant.md).
 * Counts every model call the job made across all attempts, including attempts that failed or fell back to the
 * standard report, so the row records what the job cost even when nothing AI-written was published.
 */

/** UTF-8 byte limit of `aiUsageJson`. */
export const REPORT_JOB_AI_USAGE_MAX_BYTES = 4096;
export const REPORT_JOB_AI_USAGE_MAX_STAGES = 24;
export const REPORT_JOB_AI_USAGE_MAX_MODELS = 8;
/** A pipeline stage name, e.g. `research`, `specialist`, `story`. */
export const REPORT_JOB_AI_USAGE_STAGE_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;
const MODEL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,79}$/;

export interface ReportJobAiUsageCountsV1 {
  calls: number;
  inputTokens: number;
  outputTokens: number;
}

export interface ReportJobAiUsageV1 extends ReportJobAiUsageCountsV1 {
  schemaVersion: 1;
  /** inputTokens + outputTokens. */
  totalTokens: number;
  /** Attempts that made at least one model call. */
  attempts: number;
  /** Distinct model or deployment names the provider reported, in first-use order. */
  models: string[];
  /** Per pipeline stage; the stage counts sum to the totals. */
  byStage: Record<string, ReportJobAiUsageCountsV1>;
  /** When the last model call of the job was recorded. */
  lastRecordedAtUtc: string;
}

/** One model call as the worker records it. */
export interface ReportJobAiUsageCallV1 {
  stage: string;
  model?: string;
  inputTokens: number;
  outputTokens: number;
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const utf8Bytes = (value: string): number => {
  let bytes = 0;
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
};
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

const isCounts = (value: unknown): value is ReportJobAiUsageCountsV1 =>
  isRecord(value) &&
  Object.keys(value).every(k => k === 'calls' || k === 'inputTokens' || k === 'outputTokens') &&
  isCount(value.calls) &&
  isCount(value.inputTokens) &&
  isCount(value.outputTokens);

/** Parses and checks `aiUsageJson`: bounded size, known keys, and stage counts that sum to the totals. Never throws. */
export const parseReportJobAiUsageV1 = (json: unknown): ReportJobAiUsageV1 | null => {
  if (typeof json !== 'string' || utf8Bytes(json) > REPORT_JOB_AI_USAGE_MAX_BYTES) return null;
  let v: unknown;
  try {
    v = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isRecord(v) || v.schemaVersion !== 1) return null;
  const allowed = ['schemaVersion', 'calls', 'inputTokens', 'outputTokens', 'totalTokens', 'attempts', 'models', 'byStage', 'lastRecordedAtUtc'];
  if (!Object.keys(v).every(k => allowed.includes(k))) return null;
  if (![v.calls, v.inputTokens, v.outputTokens, v.totalTokens, v.attempts].every(isCount)) return null;
  if (typeof v.lastRecordedAtUtc !== 'string' || !ISO_UTC.test(v.lastRecordedAtUtc) || Number.isNaN(Date.parse(v.lastRecordedAtUtc))) return null;
  if (!Array.isArray(v.models) || v.models.length > REPORT_JOB_AI_USAGE_MAX_MODELS) return null;
  if (!v.models.every(m => typeof m === 'string' && MODEL_PATTERN.test(m)) || new Set(v.models).size !== v.models.length) return null;
  if (!isRecord(v.byStage)) return null;
  const stages = Object.entries(v.byStage);
  if (stages.length > REPORT_JOB_AI_USAGE_MAX_STAGES || !stages.every(([k, c]) => REPORT_JOB_AI_USAGE_STAGE_PATTERN.test(k) && isCounts(c))) return null;
  const sum = (key: keyof ReportJobAiUsageCountsV1) => stages.reduce((acc, [, c]) => acc + (c as ReportJobAiUsageCountsV1)[key], 0);
  const calls = v.calls as number;
  const input = v.inputTokens as number;
  const output = v.outputTokens as number;
  if (sum('calls') !== calls || sum('inputTokens') !== input || sum('outputTokens') !== output) return null;
  if (v.totalTokens !== input + output) return null;
  if ((calls === 0) !== (v.attempts === 0) || (v.attempts as number) > Math.max(1, calls)) return null;
  return v as unknown as ReportJobAiUsageV1;
};

/**
 * Adds one attempt's model calls to the job's usage so far (none for the first attempt) and returns the new summary.
 * An attempt with no calls (for example one that reused a stored plan) leaves the summary unchanged. Invalid stage or
 * model names are folded into `other` and dropped respectively rather than rejected, so recording never fails a job.
 */
export const addReportJobAiUsageV1 = (
  previous: ReportJobAiUsageV1 | null | undefined,
  calls: readonly ReportJobAiUsageCallV1[],
  recordedAtUtc: string
): ReportJobAiUsageV1 | null => {
  if (!calls.length) return previous ?? null;
  const byStage: Record<string, ReportJobAiUsageCountsV1> = Object.fromEntries(
    Object.entries(previous?.byStage ?? {}).map(([k, c]) => [k, { ...c }])
  );
  const models = [...(previous?.models ?? [])];
  for (const call of calls) {
    const input = isCount(call.inputTokens) ? call.inputTokens : 0;
    const output = isCount(call.outputTokens) ? call.outputTokens : 0;
    let stage = REPORT_JOB_AI_USAGE_STAGE_PATTERN.test(call.stage) ? call.stage : 'other';
    if (!byStage[stage] && Object.keys(byStage).length >= REPORT_JOB_AI_USAGE_MAX_STAGES) stage = 'other';
    const c = (byStage[stage] ??= { calls: 0, inputTokens: 0, outputTokens: 0 });
    c.calls += 1;
    c.inputTokens += input;
    c.outputTokens += output;
    if (call.model && MODEL_PATTERN.test(call.model) && !models.includes(call.model) && models.length < REPORT_JOB_AI_USAGE_MAX_MODELS) models.push(call.model);
  }
  const totals = Object.values(byStage).reduce(
    (acc, c) => ({ calls: acc.calls + c.calls, inputTokens: acc.inputTokens + c.inputTokens, outputTokens: acc.outputTokens + c.outputTokens }),
    { calls: 0, inputTokens: 0, outputTokens: 0 }
  );
  return {
    schemaVersion: 1,
    ...totals,
    totalTokens: totals.inputTokens + totals.outputTokens,
    attempts: (previous?.attempts ?? 0) + 1,
    models,
    byStage,
    lastRecordedAtUtc: recordedAtUtc,
  };
};

/** Serializes a summary for `aiUsageJson`; the bounds above keep it well under the byte limit. */
export const serializeReportJobAiUsageV1 = (usage: ReportJobAiUsageV1): string => JSON.stringify(usage);
