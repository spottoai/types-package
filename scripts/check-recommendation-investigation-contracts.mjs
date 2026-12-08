import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import * as esm from '@spottoai/types-package/recommendation-investigation';

const require = createRequire(import.meta.url);
const cjs = require('@spottoai/types-package/recommendation-investigation');
const subscriptionId = '0be8cf16-5b28-4797-9ae8-c3a6ca415880';
const otherSubscription = '1be8cf16-5b28-4797-9ae8-c3a6ca415880';
const scope = { companyId: 'comp-fixture', providerName: 'azure', providerScopeIds: [subscriptionId] };
const sourceScope = { kind: 'provider-scope', providerScopeId: subscriptionId };
const admittedAt = '2026-12-01T00:00:00.000Z';
const expiresAt = '2026-12-01T00:20:00.000Z';
const restricted = category => ({ kind: 'restricted', recommendationCategories: [category], accessRequirementIds: [] });
const execution = {
  schemaVersion: 1,
  runId: 'run-01',
  scope,
  authorityRevision: 'authority-01',
  admittedAt,
  expiresAt,
  evidenceGrants: [{ scope: sourceScope, capabilityId: 'recommendations', access: restricted('Cost') }],
};
const evidence = (id, category) => ({
  id,
  scope: sourceScope,
  capabilityId: 'recommendations',
  sourceId: 'source-a',
  version: { kind: 'generation', id: 'scan-a' },
  locator: 'row-a',
  observation: { kind: 'instant', observedAt: admittedAt },
  access: restricted(category),
});
const occurrence = (occurrenceId, category) => ({ occurrenceId, category, providerScopeId: subscriptionId, recommendationId: 'recommendation-a' });
const decisionCase = {
  caseId: 'case-a',
  title: 'Review the VM',
  rationale: 'A security prerequisite affects the cost decision.',
  whyNow: 'Review before the next change.',
  rank: 1,
  readiness: 'needs-a-decision',
  nextSteps: ['Confirm the prerequisite'],
  prerequisites: [],
  counterevidence: [],
  recommendations: [occurrence('cost-a', 'Cost')],
  resources: [],
  evidenceIds: ['cost-evidence'],
  rankingFactors: [{ factor: 'readiness', value: 'blocked', evidenceIds: ['security-evidence'] }],
  questions: [],
  contributingEvidenceIds: ['cost-evidence', 'security-evidence'],
  savings: { status: 'unavailable', reason: 'not-estimated' },
};
const result = {
  schemaVersion: 1,
  runId: 'run-01',
  resultRevision: 'result-01',
  scope,
  generatedAt: expiresAt,
  evidenceAsOf: admittedAt,
  policyVersion: 'policy-v1',
  engineVersion: 'analysis-engine-v3',
  cases: [decisionCase],
  evidence: [evidence('cost-evidence', 'Cost'), evidence('security-evidence', 'Security')],
  setAside: [
    {
      recommendation: occurrence('security-a', 'Security'),
      reason: 'represented-by-case',
      representedByCaseId: 'case-a',
      investigated: true,
      contributingEvidenceIds: ['security-evidence'],
    },
  ],
  specialistCoverage: [{ specialist: 'cost', status: 'complete' }],
  coverage: { status: 'complete', occurrences: { enumerated: 2, investigated: 2, represented: 1, setAside: 1 } },
};

for (const [format, contracts] of Object.entries({ esm, cjs })) {
  test(`${format} recognizes exact scope, grant, queue and revision shapes`, () => {
    const {
      isRecommendationInvestigationStartRequestV1: start,
      isRecommendationInvestigationExecutionV1: accepts,
      isRecommendationInvestigationJobRequestedV1: job,
      isRecommendationInvestigationResultRefV1: reference,
    } = contracts;
    assert.equal(
      start({ schemaVersion: 1, providerName: 'azure', providerScopeIds: [subscriptionId], brief: 'Review cost.\nCheck peak usage.' }),
      true
    );
    assert.equal(start({ schemaVersion: 1, providerName: 'azure', providerScopeIds: [subscriptionId, subscriptionId.toUpperCase()] }), false);
    assert.equal(start({ schemaVersion: 1, providerName: 'aws', providerScopeIds: ['001234567890'] }), true);
    assert.equal(start({ schemaVersion: 1, providerName: 'azure', providerScopeIds: ['001234567890'] }), false);
    const { maxBriefChars } = contracts.RECOMMENDATION_INVESTIGATION_PILOT_LIMITS;
    assert.equal(start({ schemaVersion: 1, providerName: 'azure', providerScopeIds: [subscriptionId], brief: 'A'.repeat(maxBriefChars + 1) }), true);
    assert.equal(accepts(execution), true);
    assert.equal(accepts({ ...execution, requesterId: 'user-a' }), false);
    assert.equal(accepts({ ...execution, expiresAt: admittedAt }), false);
    const [grant] = execution.evidenceGrants;
    assert.equal(accepts({ ...execution, evidenceGrants: [{ ...grant, scope: { ...sourceScope, providerScopeId: otherSubscription } }] }), false);
    assert.equal(accepts({ ...execution, evidenceGrants: [{ ...grant, access: restricted('Unrecognized') }] }), false);
    assert.equal(accepts({ ...execution, evidenceGrants: [{ ...grant, access: restricted(undefined) }] }), false);
    assert.equal(accepts({ ...execution, evidenceGrants: Array(1) }), false);
    assert.equal(accepts({ ...execution, evidenceGrants: [{ ...grant, access: { ...grant.access, recommendationCategories: Array(1) } }] }), false);
    assert.equal(job({ schemaVersion: 1, companyId: scope.companyId, runId: 'run-01' }), true);
    assert.equal(job({ schemaVersion: 1, companyId: scope.companyId, runId: 'run-01', scope }), false);
    assert.equal(reference({ runId: 'run-01', resultRevision: 'result-01' }), true);
    assert.equal(reference({ runId: 'run-01', resultRevision: '../private' }), false);
  });

  test(`${format} accepts standalone savings with case-bound estimate evidence`, () => {
    const accepts = contracts.isRecommendationInvestigationResultV1;
    const savings = {
      status: 'available',
      basis: 'billed',
      estimateAuthority: 'billed-resource-spend',
      baselineWindow: { fromInclusive: '2026-11-01', throughExclusive: '2026-12-01', dateBasis: 'billing-calendar' },
      scenario: {
        semantics: 'standalone-scenario',
        combinationPolicy: 'conditional',
        range: { currency: 'NZD', minorUnitScale: 2, currentMonthlyMinorUnits: 10000, minSavingsMinorUnits: 0, maxSavingsMinorUnits: 4000 },
      },
      evidenceIds: ['cost-evidence'],
    };
    assert.equal(accepts({ ...result, cases: [{ ...decisionCase, savings }] }), true);
    assert.equal(
      accepts({
        ...result,
        evidence: [...result.evidence, evidence('unrelated-evidence', 'Cost')],
        cases: [{ ...decisionCase, savings: { ...savings, evidenceIds: ['unrelated-evidence'] } }],
      }),
      false
    );
  });

  test(`${format} rejects missing or out-of-scope provenance and unreconciled coverage`, () => {
    const accepts = contracts.isRecommendationInvestigationResultV1;
    assert.equal(accepts(result), true);
    assert.equal(accepts({ ...result, brief: 'Private' }), false);
    assert.equal(accepts({ ...result, evidence: [result.evidence[0]] }), false);
    assert.equal(accepts({ ...result, cases: [{ ...decisionCase, contributingEvidenceIds: ['cost-evidence'] }] }), false);
    assert.equal(
      accepts({ ...result, cases: [{ ...decisionCase, rankingFactors: [{ factor: 'readiness', value: 'ready', evidenceIds: [] }] }] }),
      false
    );
    assert.equal(accepts({ ...result, cases: [{ ...decisionCase, savings: { status: 'unavailable' } }] }), false);
    assert.equal(
      accepts({
        ...result,
        evidence: [
          result.evidence[0],
          { ...result.evidence[1], access: { kind: 'restricted', recommendationCategories: [], accessRequirementIds: [] } },
        ],
      }),
      false
    );
    assert.equal(accepts({ ...result, setAside: [{ ...result.setAside[0], representedByCaseId: undefined }] }), false);
    assert.equal(
      accepts({
        ...result,
        evidence: [result.evidence[0], { ...result.evidence[1], scope: { ...sourceScope, providerScopeId: otherSubscription } }],
      }),
      false
    );
    assert.equal(accepts({ ...result, setAside: [{ ...result.setAside[0], recommendation: occurrence('cost-a', 'Cost') }] }), false);
    assert.equal(accepts({ ...result, coverage: { ...result.coverage, occurrences: { ...result.coverage.occurrences, investigated: 1 } } }), false);
    assert.equal(
      accepts({
        ...result,
        cases: [],
        evidence: [],
        setAside: [],
        coverage: { status: 'complete', occurrences: { enumerated: 0, investigated: 0, represented: 0, setAside: 0 } },
      }),
      true
    );
  });

  test(`${format} recognizes discovery checks bound to the selected publication and scope`, () => {
    const accepts = contracts.isRecommendationInvestigationDiscoveryArtifactV1;
    const check = {
      checkId: 'disk-use',
      ruleVersion: 'v1',
      category: 'Cost',
      resourceIds: ['disk-a'],
      evidence: [result.evidence[0]],
      outcome: 'qualified',
      missingEvidence: [],
    };
    const artifact = {
      schemaVersion: 1,
      companyId: scope.companyId,
      providerName: 'azure',
      providerScopeId: subscriptionId,
      sourceGenerationId: 'scan-a',
      records: [check],
    };
    assert.equal(accepts(artifact), true);
    assert.equal(accepts({ ...artifact, sourceGenerationId: '' }), false);
    assert.equal(accepts({ ...artifact, providerScopeId: otherSubscription }), false);
    assert.equal(accepts({ ...artifact, records: [{ ...check, evidence: [] }] }), false);
  });
}
