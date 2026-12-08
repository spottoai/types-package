// Contract checks for the health-check report type and the AI Assistant job block
// (core/specs/reporting/generation/background-report-generation/background-report-generation-ai-assistant.md).
// Runs against the built CommonJS and ESM outputs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const builds = {
  cjs: {
    jobs: require(join(packageRoot, 'dist', 'reporting', 'jobs', 'index.js')),
    scheduler: require(join(packageRoot, 'dist', 'scheduler', 'reportGenerationValidation.js')),
  },
  esm: {
    jobs: await import(pathToFileURL(join(packageRoot, 'dist', 'esm', 'reporting', 'jobs', 'index.js')).href),
    scheduler: await import(pathToFileURL(join(packageRoot, 'dist', 'esm', 'scheduler', 'reportGenerationValidation.js')).href),
  },
};

const SUB = '6b1c1f0e-3f2a-4e5b-9c8d-0a1b2c3d4e5f';
const ACCOUNT = 'gdap-9f8e7d6c-5b4a-4938-8271-605f4e3d2c1b';
const scope = { cloudAccountIds: [ACCOUNT], subscriptionIds: [SUB.toUpperCase()] };
const healthCheck = (extra = {}) => ({ schemaVersion: 1, reportType: 'health-check', scope, configuration: { scopeCurrencyCode: 'nzd' }, ...extra });
const sdm = (extra = {}) => ({
  schemaVersion: 1,
  reportType: 'sdm',
  scope,
  period: { kind: 'previous-calendar-month' },
  configuration: { layout: 'spotto-layout', cloudIqServiceProfile: { selectedServiceIds: [] } },
  ...extra,
});

for (const [label, { jobs, scheduler }] of Object.entries(builds)) {
  // Health check: normalised, canonical and a .pptx artifact.
  const plain = jobs.parseReportJobSpecV1(healthCheck());
  assert.equal(plain.ok, true, `${label}: health check rejected`);
  assert.equal(plain.value.configuration.scopeCurrencyCode, 'NZD');
  assert.deepEqual(plain.value.scope.subscriptionIds, [SUB]);
  const json = jobs.serializeReportJobSpecV1(healthCheck({ configuration: { preparedBy: ' Example MSP ', scopeCurrencyCode: 'NZD' } }));
  assert.equal(json, `{"schemaVersion":1,"reportType":"health-check","scope":{"cloudAccountIds":["${ACCOUNT}"],"subscriptionIds":["${SUB}"]},"configuration":{"scopeCurrencyCode":"NZD","preparedBy":"Example MSP"}}`);
  assert.equal(jobs.parseReportJobRequestJson(json).ok, true);
  assert.equal(jobs.reportJobFileExtension('health-check'), '.pptx');
  assert.equal(jobs.reportJobContentType('health-check'), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  assert.equal(jobs.reportJobFileExtension('sdm'), '.docx');
  assert.equal(jobs.isReportJobId(`${jobs.buildReverseTime19('2026-11-28T00:00:00.000Z')}-health-check-3f9a2c1d7e5b8a40`), true);
  assert.equal(jobs.parseReportJobSpecV1(healthCheck({ configuration: { scopeCurrencyCode: 'NZD', audience: 'customer' } })).ok, false, `${label}: unknown config key`);
  assert.equal(jobs.parseReportJobSpecV1(healthCheck({ period: { kind: 'previous-calendar-month' } })).ok, false, `${label}: health check has no period`);

  // AI block: frozen briefing, canonical key order, part of the request identity.
  const ai = { research: true, briefing: 'CFO briefing.\nOpen with verified savings.', briefingSource: 'run' };
  const withAi = jobs.serializeReportJobSpecV1(healthCheck({ ai }));
  assert.match(withAi, /"ai":\{"briefing":"CFO briefing\.\\nOpen with verified savings\.","briefingSource":"run","research":true\}\}$/);
  assert.notEqual(withAi, jobs.serializeReportJobSpecV1(healthCheck({ ai: { ...ai, briefing: 'Another focus' } })), `${label}: briefing must change identity`);
  assert.equal(jobs.parseReportJobRequestJson(withAi).ok, true);
  assert.equal(jobs.parseReportJobSpecV1(sdm({ ai: { briefingSource: 'spotto-default', research: false } })).ok, true, `${label}: sdm AI default`);
  assert.equal(
    jobs.parseReportJobSpecV1(healthCheck({ ai: { briefingSource: 'saved', savedBriefingId: 'brief_01', briefing: 'Saved text', research: false } })).ok,
    true,
    `${label}: saved briefing`,
  );

  // Storyline: health check only, optional, and absent leaves the request identity unchanged.
  const led = jobs.parseReportJobSpecV1(healthCheck({ ai: { storyline: 'risk', ...ai } }));
  assert.equal(led.ok, true, `${label}: storyline rejected`);
  assert.equal(led.value.ai.storyline, 'risk');
  assert.equal(jobs.serializeReportJobSpecV1(led.value), `${withAi.slice(0, -2)},"storyline":"risk"}}`, `${label}: storyline is canonical and last`);
  assert.deepEqual([...jobs.REPORT_JOB_AI_STORYLINES], ['cost', 'risk', 'deadline', 'well-run']);
  for (const storyline of jobs.REPORT_JOB_AI_STORYLINES)
    assert.equal(jobs.parseReportJobCreateRequestV1({ schemaVersion: 1, report: healthCheck(), ai: { storyline } }).value?.ai.storyline, storyline, `${label}: create with ${storyline}`);
  assert.equal(jobs.parseReportJobCreateRequestV1({ schemaVersion: 1, report: healthCheck(), ai: { storyline: 'auto' } }).ok, false, `${label}: unknown request storyline`);
  assert.equal(jobs.parseReportJobCreateRequestV1({ schemaVersion: 1, report: sdm(), ai: { storyline: 'cost' } }).ok, false, `${label}: storyline on an sdm request`);

  const investigation = { resultRevision: 'revision-01', runId: 'run-01' };
  const selected = { schemaVersion: 1, report: healthCheck(), ai: { investigation } };
  const investigationEnabled = { allowInvestigationSelection: true };
  assert.equal(jobs.parseReportJobCreateRequestV1(selected).ok, false, `${label}: existing admission rejects an unsupported investigation selection`);
  assert.equal(jobs.parseReportJobCreateRequestV1(selected, investigationEnabled).ok, true, `${label}: investigation selected for health check`);
  assert.equal(jobs.parseReportJobCreateRequestV1({ ...selected, report: sdm() }, investigationEnabled).ok, false, `${label}: investigation selected for SDM`);
  assert.equal(jobs.parseReportJobCreateRequestV1({ ...selected, ai: { investigation: { runId: 'run-01' } } }, investigationEnabled).ok, false, `${label}: missing result revision`);
  assert.equal(jobs.parseReportJobSpecV1(sdm({ ai: { ...ai, investigation } })).ok, false, `${label}: investigation persisted on SDM`);
  const bound = jobs.serializeReportJobSpecV1(healthCheck({ ai: { ...ai, investigation } }));
  assert.equal(bound, `${withAi.slice(0, -2)},"investigation":{"runId":"run-01","resultRevision":"revision-01"}}}`);
  assert.deepEqual(jobs.parseReportJobRequestJson(bound).value.ai.investigation, investigation);
  const fingerprint = await jobs.buildReportJobAdmissionFingerprintV1(selected, investigationEnabled);
  assert.equal(fingerprint, await jobs.buildReportJobAdmissionFingerprintV1({ ...selected, ai: { investigation: { runId: 'run-01', resultRevision: 'revision-01' } } }, investigationEnabled));
  assert.notEqual(fingerprint, await jobs.buildReportJobAdmissionFingerprintV1({ ...selected, ai: { investigation: { ...investigation, resultRevision: 'revision-02' } } }, investigationEnabled));

  const rejected = [
    ['unknown storyline', healthCheck({ ai: { briefingSource: 'spotto-default', research: false, storyline: 'auto' } })],
    ['storyline on sdm', sdm({ ai: { briefingSource: 'spotto-default', research: false, storyline: 'cost' } })],
    ['architecture-assessment does not take AI', { ...healthCheck(), reportType: 'report-pack', configuration: { reportIds: ['security'], scopeCurrencyCode: 'NZD' }, ai: { briefingSource: 'spotto-default', research: false } }],
    ['default with text', healthCheck({ ai: { briefingSource: 'spotto-default', briefing: 'x', research: false } })],
    ['run without text', healthCheck({ ai: { briefingSource: 'run', research: false } })],
    ['saved without id', healthCheck({ ai: { briefingSource: 'saved', briefing: 'x', research: false } })],
    ['id on a run briefing', healthCheck({ ai: { briefingSource: 'run', briefing: 'x', savedBriefingId: 'b1', research: false } })],
    ['untrimmed text', healthCheck({ ai: { briefingSource: 'run', briefing: ' x', research: false } })],
    ['control character', healthCheck({ ai: { briefingSource: 'run', briefing: 'a\u0007b', research: false } })],
    ['too long', healthCheck({ ai: { briefingSource: 'run', briefing: 'x'.repeat(jobs.REPORT_JOB_AI_BRIEFING_MAX_CHARS + 1), research: false } })],
    ['research not boolean', healthCheck({ ai: { briefingSource: 'spotto-default', research: 'yes' } })],
    ['unknown key', healthCheck({ ai: { briefingSource: 'spotto-default', research: false, model: 'gpt' } })],
  ];
  for (const [name, spec] of rejected) assert.equal(jobs.parseReportJobSpecV1(spec).ok, false, `${label}: accepted ${name}`);

  // Scheduled AI runs require separate qualification.
  assert.equal(scheduler.isScheduledReportJobSpecV1(healthCheck()), false, `${label}: scheduled health check`);
  assert.equal(scheduler.isScheduledReportJobSpecV1(healthCheck({ ai: { briefingSource: 'spotto-default', research: false } })), false, `${label}: scheduled AI`);
  const rowIdentity = { companyId: 'company-1', requestedAtUtc: '2026-11-28T00:00:00.000Z', requestedByUserId: 'user-1' };
  const scheduleIdentity = { ...rowIdentity, trigger: 'schedule', scheduleId: 'schedule-1', definitionRevision: 1, scheduledForUtc: rowIdentity.requestedAtUtc };
  await assert.rejects(jobs.buildReportJobRowV1({ ...scheduleIdentity, spec: healthCheck(), fileName: 'health-check.pptx' }), /on-demand generation/);
  await assert.rejects(jobs.buildReportJobRowV1({ ...scheduleIdentity, spec: sdm({ ai }), fileName: 'report.docx' }), /on-demand generation/);
  const standardRow = await jobs.buildReportJobRowV1({ ...rowIdentity, trigger: 'api', spec: healthCheck(), fileName: 'health-check.pptx' });
  const enhancedRow = await jobs.buildReportJobRowV1({ ...rowIdentity, trigger: 'api', spec: healthCheck({ ai }), fileName: 'health-check.pptx' });
  assert.equal((await jobs.parseReportJobRowV1({ ...standardRow, aiOutcome: 'enhanced' })).ok, false, `${label}: standard row carries an AI outcome`);
  assert.equal((await jobs.parseReportJobRowV1({ ...enhancedRow, aiOutcome: 'enhanced' })).ok, false, `${label}: ungenerated row carries an AI outcome`);

  // AI usage: accumulated per attempt, stage counts sum to the totals, only on AI rows, bounded and append-only.
  const t0 = '2026-11-28T00:05:00.000Z';
  const first = jobs.addReportJobAiUsageV1(null, [
    { stage: 'research', model: 'gpt-5.5', inputTokens: 1200, outputTokens: 300 },
    { stage: 'specialist', model: 'gpt-5.5', inputTokens: 4000, outputTokens: 900 },
    { stage: 'specialist', model: 'gpt-5.5', inputTokens: 3500, outputTokens: 800 },
    { stage: 'Bad Stage!', model: 'not a model name', inputTokens: 10, outputTokens: 5 },
  ], t0);
  assert.deepEqual(
    { calls: first.calls, inputTokens: first.inputTokens, outputTokens: first.outputTokens, totalTokens: first.totalTokens, attempts: first.attempts, models: first.models },
    { calls: 4, inputTokens: 8710, outputTokens: 2005, totalTokens: 10715, attempts: 1, models: ['gpt-5.5'] },
    `${label}: first attempt summary`,
  );
  assert.deepEqual(first.byStage.specialist, { calls: 2, inputTokens: 7500, outputTokens: 1700 }, `${label}: stage counts`);
  assert.deepEqual(first.byStage.other, { calls: 1, inputTokens: 10, outputTokens: 5 }, `${label}: invalid stage folded into other`);
  assert.equal(jobs.addReportJobAiUsageV1(first, [], t0), first, `${label}: an attempt with no calls changes nothing`);
  const second = jobs.addReportJobAiUsageV1(first, [{ stage: 'story', model: 'gpt-5.5-mini', inputTokens: 100, outputTokens: 50 }], t0);
  assert.equal(second.attempts, 2);
  assert.equal(second.totalTokens, first.totalTokens + 150);
  assert.deepEqual(second.models, ['gpt-5.5', 'gpt-5.5-mini']);
  const usageJson = jobs.serializeReportJobAiUsageV1(second);
  assert.deepEqual(jobs.parseReportJobAiUsageV1(usageJson), second, `${label}: usage round-trips`);
  for (const [name, bad] of [
    ['totals that do not match the stages', { ...second, calls: second.calls + 1 }],
    ['totalTokens mismatch', { ...second, totalTokens: 1 }],
    ['unknown key', { ...second, costUsd: 1 }],
    ['negative count', { ...second, byStage: { ...second.byStage, story: { calls: 1, inputTokens: -1, outputTokens: 0 } } }],
    ['bad stage name', { ...second, byStage: { 'Story Stage': second.byStage.story } }],
    ['schema version', { ...second, schemaVersion: 2 }],
  ])
    assert.equal(jobs.parseReportJobAiUsageV1(JSON.stringify(bad)), null, `${label}: accepted ${name}`);
  assert.equal(jobs.parseReportJobAiUsageV1('x'.repeat(jobs.REPORT_JOB_AI_USAGE_MAX_BYTES + 1)), null, `${label}: oversized usage`);
  // A failed attempt still records what it spent; a standard (non-AI) row cannot carry usage.
  assert.equal((await jobs.parseReportJobRowV1({ ...enhancedRow, aiUsageJson: usageJson })).ok, true, `${label}: AI row with usage`);
  assert.equal((await jobs.parseReportJobRowV1({ ...standardRow, aiUsageJson: usageJson })).ok, false, `${label}: standard row carries AI usage`);
  assert.equal((await jobs.parseReportJobRowV1({ ...enhancedRow, aiUsageJson: '{"schemaVersion":1}' })).ok, false, `${label}: malformed usage`);
  // Workers may add usage but never reduce or remove it.
  const update = (before, after) =>
    jobs.validateReportJobUpdateV1(before, after, { writer: 'worker', workerId: 'worker-1', expectedEtag: 'e1', actualEtag: 'e1', nowUtc: t0 });
  const leased = {
    ...enhancedRow,
    status: 'running',
    attemptCount: 1,
    leaseOwner: 'worker-1',
    leaseExpiresAtUtc: '2026-11-28T00:10:00.000Z',
    startedAtUtc: '2026-11-28T00:01:00.000Z',
    lastAttemptAtUtc: '2026-11-28T00:01:00.000Z',
  };
  const withUsage = { ...leased, aiUsageJson: jobs.serializeReportJobAiUsageV1(first) };
  const recorded = await update(leased, withUsage);
  assert.equal(recorded.ok, true, `${label}: worker records usage ${JSON.stringify(recorded.errors ?? [])}`);
  assert.equal((await update(withUsage, { ...withUsage, aiUsageJson: usageJson })).ok, true, `${label}: worker adds usage`);
  assert.equal((await update({ ...withUsage, aiUsageJson: usageJson }, withUsage)).ok, false, `${label}: worker reduces usage`);
  const { aiUsageJson: _drop, ...withoutUsage } = withUsage;
  assert.equal((await update(withUsage, withoutUsage)).ok, false, `${label}: worker removes usage`);

  // Create requests: clients send `ai`, never a frozen `report.ai`.
  const create = (extra = {}) => ({ schemaVersion: 1, report: healthCheck(), ...extra });
  assert.equal(jobs.parseReportJobCreateRequestV1(create({ ai: { briefing: 'Focus', research: false } })).ok, true, `${label}: create with ai`);
  assert.equal(jobs.parseReportJobCreateRequestV1(create({ ai: {} })).ok, true, `${label}: create with defaults`);
  assert.equal(
    jobs.parseReportJobCreateRequestV1({ schemaVersion: 1, report: healthCheck({ ai: { briefingSource: 'spotto-default', research: false } }) }).ok,
    false,
    `${label}: client-frozen report.ai`,
  );
  assert.equal(jobs.parseReportJobCreateRequestV1(create({ ai: { briefing: 'a', savedBriefingId: 'b1' } })).ok, false, `${label}: text and saved id`);
  assert.equal(
    jobs.parseReportJobCreateRequestV1({ schemaVersion: 1, report: { ...healthCheck(), reportType: 'report-pack', configuration: { reportIds: ['security'], scopeCurrencyCode: 'NZD' } }, ai: {} }).ok,
    false,
    `${label}: ai on report pack`,
  );
  const plainFingerprint = await jobs.buildReportJobAdmissionFingerprintV1(create());
  assert.notEqual(plainFingerprint, await jobs.buildReportJobAdmissionFingerprintV1(create({ ai: {} })), `${label}: ai changes the fingerprint`);

  // Saved briefing writes.
  assert.equal(jobs.isReportAiSavedBriefingWriteV1({ reportType: 'health-check', name: 'CFO', text: 'Open with savings' }), true);
  assert.equal(jobs.isReportAiSavedBriefingWriteV1({ reportType: 'report-pack', name: 'CFO', text: 'x' }), false);
  assert.equal(jobs.isReportAiSavedBriefingWriteV1({ reportType: 'sdm', name: 'x'.repeat(81), text: 'x' }), false);
}
process.stdout.write('Reporting job AI and health-check contracts verified (CommonJS and ESM).\n');
for (const { jobs } of Object.values(builds)) {
  assert.equal(jobs.isReportFileName('Contoso-Health-Check.pptx'), true);
  assert.equal(jobs.isReportFileName('.pptx'), false);
  assert.equal(jobs.isReportFileName('report.docx'), true);
  assert.equal(jobs.isReportFileName('pack.zip'), true);
}
