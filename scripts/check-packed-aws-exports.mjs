import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { packedArtifactFilename } from './packed-artifact.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const currencyConversionFixture = JSON.parse(await readFile(join(packageRoot, 'fixtures/currency-conversion.json'), 'utf8'));
const licensingContentFixture = JSON.parse(await readFile(join(packageRoot, 'tests/fixtures/microsoft365-licensing-content.json'), 'utf8'));
const storageCostFixture = JSON.parse(await readFile(join(packageRoot, 'tests/fixtures/microsoft365-storage-costs.json'), 'utf8'));
const applicationDirectoryFixture = JSON.parse(await readFile(join(packageRoot, 'tests/fixtures/microsoft365-applications.json'), 'utf8'));
const packedOptimizationProbe = `
const optimization = {
  schemaVersion: 'microsoft-365-optimization-summary/v1', companyId: 'company-1',
  tenantId: '55555555-5555-4555-8555-555555555555', generatedAt: '2026-11-05T00:00:00.000Z', tenantSyncRunId: 'run-1',
  pricingRevision: 'price-1', contextRevision: 'context-1', catalogueVersion: 'catalogue-1', projectedAt: '2026-11-05T00:00:00.000Z', currency: 'NZD',
  coverage: {state:'complete',reasonCodes:[]}, groups: [], omittedGroupCount: 0,
  coverageByKind: {combineLicenses:{state:'complete',reasonCodes:[]},addProtection:{state:'complete',reasonCodes:[]},changeTerm:{state:'complete',reasonCodes:[]}},
  portfolioMonthlySaving: 0, protectionMonthlyInvestment: 0
};
if (!root.isMicrosoft365OptimizationSummary(optimization) ||
    root.isMicrosoft365OptimizationSummary({...optimization,accountIds:['private']}) ||
    typeof root.isMicrosoft365OptimizationEvidence !== 'function' ||
    typeof root.isMicrosoft365OptimizationCohortEvidence !== 'function' ||
    typeof root.isMicrosoft365OptimizationAccountDetail !== 'function' ||
    typeof root.isMicrosoft365CommercialSubscription !== 'function')
  throw new Error('Packed Microsoft 365 optimization contracts failed.');
const optimizationInput = {subscriptionTerms:[],termPrices:[],protectionCoverage:[]};
const pricingV2 = {schemaVersion:'microsoft-365-pricing-overrides/v2',companyId:'company-1',tenantId:optimization.tenantId,revision:'revision-1',overrides:[],updatedAt:null,optimization:optimizationInput};
const catalogue = {schemaVersion:'microsoft-365-optimization-catalogue/v1',catalogueVersion:'catalogue-1',coverage:{state:'complete',reasonCodes:[]},products:[],capabilities:[],servicePlans:[],providers:[],referenceOffers:[],omittedProductCount:0,omittedOfferCount:0};
if (!root.isMicrosoft365PricingConfigurationDocument(pricingV2) ||
    root.isMicrosoft365PricingOverridesConfiguration(pricingV2) ||
    !root.isMicrosoft365OptimizationConfigurationWriteRequest({schemaVersion:'microsoft-365-pricing-write/v2',overrides:[],optimization:optimizationInput}) ||
    !root.isMicrosoft365OptimizationSummaryResponse({schemaVersion:'microsoft-365-optimization-summary-response/v1',state:'ready',summary:optimization,catalogue}) ||
    !root.isMicrosoft365OptimizationHistorySnapshot({schemaVersion:'microsoft-365-optimization-history/v1',tenantId:optimization.tenantId,generatedAt:optimization.generatedAt,tenantSyncRunId:optimization.tenantSyncRunId,month:'2026-11',catalogueVersion:'catalogue-1',ruleVersion:'qualification-1',coverage:{state:'complete',reasonCodes:[]},subscriptions:[],omittedSubscriptionCount:0,quantities:[],omittedProductCount:0}))
  throw new Error('Packed Microsoft 365 complete consumer contracts failed.');
const expected = Object.fromEntries(['companyId','tenantId','generatedAt','tenantSyncRunId','currency','pricingRevision','contextRevision','catalogueVersion'].map(key => [key,optimization[key]]));
const write = {schemaVersion:'microsoft-365-pricing-write/v2',overrides:[],optimization:optimizationInput};
const accountId = '44444444-4444-4444-8444-444444444444';
const account = {...expected,schemaVersion:'microsoft-365-optimization-account/v1',projectedAt:optimization.projectedAt,coverage:optimization.coverage,accountId,reviewDisposition:'retained',privilege:'unknown',mfaRegistration:'unknown',findings:[]};
const page = {...expected,schemaVersion:'microsoft-365-optimization-account-list/v1',coverage:optimization.coverage,pageIndex:0,pageCount:1,pageAccountCounts:[0],observedAccountCount:0,exactAccountCount:0,findingId:null,accounts:[]};
if (!root.isMicrosoft365OptimizationConfigurationInput(optimizationInput) || !root.isMicrosoft365OptimizationCatalogue(catalogue) ||
    !root.isMicrosoft365OptimizationProjectionBinding(expected) ||
    !root.isMicrosoft365OptimizationManagementResponse({schemaVersion:'microsoft-365-optimization-management/v1',companyId:optimization.companyId,tenantId:optimization.tenantId,configuration:pricingV2,catalogue,subscriptions:[],coverage:optimization.coverage,omittedSubscriptionCount:0}) ||
    !root.isMicrosoft365OptimizationConfigurationPreview({schemaVersion:'microsoft-365-optimization-preview/v1',companyId:optimization.companyId,tenantId:optimization.tenantId,revision:'revision-1',canSave:true,normalized:write,errors:[],warnings:[],summary:optimization}) ||
    !root.isMicrosoft365OptimizationAccountReadRequest({accountId,expected}) ||
    !root.isMicrosoft365OptimizationAccountListRequest({findingId:null,pageIndex:0,expected}) ||
    !root.isMicrosoft365OptimizationAccountResponse({schemaVersion:'microsoft-365-optimization-account-response/v1',state:'ready',account}) ||
    !root.isMicrosoft365OptimizationAccountListResponse({schemaVersion:'microsoft-365-optimization-account-list-response/v1',state:'ready',page}) ||
    !Number.isSafeInteger(root.MICROSOFT365_OPTIMIZATION_MANAGEMENT_LIMITS.historyBytes))
  throw new Error('Packed Microsoft 365 management/read boundaries failed.');
`;
const packedFeatureRatingsProbe = `
if (root.FEATURE_RATING_AREA_IDS.length !== 12 || root.FEATURE_RATING_RULE_BINDINGS['recommendations.high-priority'] !== 'same-run' ||
    !['isFeatureRatingRuleInput','isFeatureRatingRuleResult','isFeatureRatingDocument','isFeatureRatingHistoryMonth','isFeatureRatingsCompanyGridResponse','isFeatureRatingCategoryCounts'].every(name => typeof root[name] === 'function') ||
    root.isFeatureRatingDocument({}) || !root.isFeatureRatingScoreInBand(80, 'good'))
  throw new Error('Packed feature ratings contracts failed.');
`;
const packedApplicationDirectoryProbe = `
const applications = ${JSON.stringify(applicationDirectoryFixture)};
if (root.MICROSOFT365_APPLICATIONS_SCHEMA_VERSION !== 'microsoft-365-applications/v1' ||
    !root.isMicrosoft365ApplicationDirectory(applications) ||
    root.isMicrosoft365ApplicationDirectory({...applications, accountIds: ['private']}) ||
    root.isMicrosoft365ApplicationDirectory({...applications, applications: [...applications.applications, applications.applications[0]]}))
  throw new Error('Packed Microsoft 365 application-directory contract failed.');
`;
const packedLicensingContentProbe = `
const content = ${JSON.stringify(licensingContentFixture)};
if (!root.isMicrosoft365LicensingContent(content) ||
    root.isMicrosoft365LicensingContent({...content, sources: {users: []}}))
  throw new Error('Packed Microsoft 365 licensing-content contract failed.');
const securityCopilotContent = structuredClone(content);
securityCopilotContent.relatedSpend.currencies[0].products[0].category = 'security-copilot';
if (!root.isMicrosoft365LicensingContent(securityCopilotContent) ||
    !root.isMicrosoft365RelatedSpendProduct(securityCopilotContent.relatedSpend.currencies[0].products[0]))
  throw new Error('Packed Security Copilot licensing-content contract failed.');
const storageCosts = ${JSON.stringify(storageCostFixture)};
storageCosts.generatedAt = content.generatedAt;
if (!root.isMicrosoft365StorageCostView(storageCosts) ||
    !root.isMicrosoft365LicensingContent({...content, storageCosts}) ||
    !root.isMicrosoft365StorageRate(storageCosts.currencies[0].rates[0]) ||
    !root.isMicrosoft365StorageCostEstimate(storageCosts.currencies[0].estimates[0]))
  throw new Error('Packed storage cost contract failed.');
for (const category of ['sharepoint-storage-payg', 'sharepoint-archive', 'onedrive-archive', 'dataverse-database', 'dataverse-file', 'dataverse-log']) {
  if (!root.isMicrosoft365RelatedSpendProduct({...content.relatedSpend.currencies[0].products[0], category}))
    throw new Error('Packed storage billing category failed.');
}
`;
const awsFixturePath = join(packageRoot, 'tests', 'fixtures', 'aws-public-root.consumer.ts.fixture');
const resourceOptimizationFixturePath = join(packageRoot, 'tests', 'fixtures', 'resource-optimization.consumer.ts.fixture');
const recommendationTracksFixturePath = join(packageRoot, 'tests', 'fixtures', 'recommendation-tracks.consumer.ts.fixture');
const recommendationWorkflowApiFixturePath = join(packageRoot, 'tests', 'fixtures', 'recommendation-workflow-api.consumer.ts.fixture');
const recommendationWorkflowUiFixturePath = join(packageRoot, 'tests', 'fixtures', 'recommendation-workflow-ui.consumer.ts.fixture');
const azureSpSetupApiFixturePath = join(packageRoot, 'tests', 'fixtures', 'azure-sp-setup-api.consumer.ts.fixture');
const azureSpSetupCloudEngineFixturePath = join(packageRoot, 'tests', 'fixtures', 'azure-sp-setup-cloud-engine.consumer.ts.fixture');
const azureSpSetupUiFixturePath = join(packageRoot, 'tests', 'fixtures', 'azure-sp-setup-ui.consumer.ts.fixture');
const commitmentsPlanningFixturePath = join(packageRoot, 'tests', 'fixtures', 'commitments-planning.consumer.ts.fixture');
const narrowAwsRuntimeFixturePath = join(packageRoot, 'tests', 'fixtures', 'narrow-aws-runtime.consumer.ts.fixture');
const resourceStrategySchedulerFixturePath = join(packageRoot, 'tests', 'fixtures', 'resource-strategy-scheduler.consumer.ts.fixture');
const reportingJobsFixturePath = join(packageRoot, 'tests', 'fixtures', 'reporting-jobs.consumer.ts.fixture');
const serviceRetirementFixturePath = join(packageRoot, 'tests', 'fixtures', 'service-retirement.consumer.ts.fixture');
const publicIpAddressesFixturePath = join(packageRoot, 'tests', 'fixtures', 'public-ip-addresses.consumer.ts.fixture');
const resourceHealthFixturePath = join(packageRoot, 'tests', 'fixtures', 'resource-health.consumer.ts.fixture');
const artifactEvidenceCorpusPath = join(packageRoot, 'fixtures', 'artifact-evidence-contract-corpus.json');
const artifactEvidenceCorpus = JSON.parse(await readFile(artifactEvidenceCorpusPath, 'utf8'));
const legacyBillingMetadataLiteral = JSON.stringify(artifactEvidenceCorpus.fixtures.legacyBillingCostAnalysisMetadataV1, null, 2);
const legacyBillingFallbackDocument = {
  ...artifactEvidenceCorpus.fixtures.legacyBillingCostAnalysisMetadataV1,
  artifactState: 'fallback',
  artifactSource: 'legacy-transition',
};
const packedBillingV7DocumentsLiteral = JSON.stringify({
  limits: artifactEvidenceCorpus.objectLimitsV1,
  diagnosticDiscovery: artifactEvidenceCorpus.diagnosticDiscoveryV1,
  observation: artifactEvidenceCorpus.fixtures.billingAnalyzerInputObservationPointerV1,
  inputManifest: artifactEvidenceCorpus.fixtures.billingAnalyzerInputManifestV2,
  outputManifest: artifactEvidenceCorpus.fixtures.billingAnalyzerOutputManifestV2,
  legacyBusiness: artifactEvidenceCorpus.fixtures.legacyBillingCostAnalysisMetadataV1,
  legacyFallback: legacyBillingFallbackDocument,
  current: artifactEvidenceCorpus.fixtures.billingCostAnalysisMetadataV2,
  partial: artifactEvidenceCorpus.fixtures.billingCostAnalysisMetadataPartialV2,
  completeEmpty: artifactEvidenceCorpus.fixtures.billingCostAnalysisMetadataCompleteEmptyV2,
});
const packedBillingV7ProbeSource = `
const billingV7 = ${packedBillingV7DocumentsLiteral};
const prototypeBearingBusiness = { ...billingV7.legacyBusiness, future: JSON.parse('{"__proto__":{"polluted":true}}') };
if (JSON.stringify(root.BILLING_ARTIFACT_OBJECT_LIMITS_V1) !== JSON.stringify(billingV7.limits) ||
    !Object.isFrozen(root.BILLING_ARTIFACT_OBJECT_LIMITS_V1) ||
    root.BILLING_ANALYZER_INPUT_OBSERVATION_POINTER_RELATIVE_PATH !== billingV7.diagnosticDiscovery.relativeSuffix ||
    root.buildBillingAnalyzerInputObservationPointerPath(billingV7.diagnosticDiscovery.subscriptionId) !== billingV7.diagnosticDiscovery.absolutePath ||
    !root.isBillingAnalyzerInputObservationPointerPath(billingV7.diagnosticDiscovery.absolutePath) ||
    root.isBillingAnalyzerInputObservationPointerPath('subscriptions/../history/billing/analyzer-inputs/latest-enqueued.json') ||
    !root.isBillingCostAnalysisBusinessPayloadV1(billingV7.legacyBusiness) ||
    root.isBillingCostAnalysisBusinessPayloadV1({ ...billingV7.legacyBusiness, artifactState: 'current' }) ||
    root.isBillingCostAnalysisBusinessPayloadV1(prototypeBearingBusiness) ||
    !root.isBillingCostAnalysisLegacyFallbackResponse(billingV7.legacyFallback) ||
    !root.isBillingCostAnalysisVerifiedReadResponse(billingV7.current) ||
    !root.isBillingCostAnalysisVerifiedReadResponse(billingV7.completeEmpty) ||
    root.isBillingCostAnalysisVerifiedReadResponse(billingV7.partial) ||
    !root.isBillingCostAnalysisReadResponse(billingV7.current) ||
    !root.isBillingCostAnalysisReadResponse(billingV7.legacyFallback) ||
    root.isBillingCostAnalysisReadResponse(billingV7.partial) ||
    root.isBillingCostAnalysisMetadataV2({ ...billingV7.current, artifactState: 'fallback' }) ||
    root.isBillingCostAnalysisMetadataV2({ ...billingV7.current, artifactSource: 'legacy-transition' }) ||
    root.isBillingAnalyzerInputCurrentPointerV1(billingV7.observation) ||
    root.isBillingAnalysisCurrentPointerV1(billingV7.observation)) {
  throw new Error('Packed billing v7 export/response/discovery probe failed');
}
const awsResourceDriver = {
  name: 'recorded-resource', resourceId: '', cost: 0, baseline: 6,
  delta: -6, percentChange: -100, isNew: false,
  summary: 'Recorded spend decreased against the assessed baseline.'
};
const awsDriverPayload = {
  ...billingV7.legacyBusiness,
  subscriptionId: '111122223333',
  anomalies: [{
    date: 1789257600000, summary: 'Recorded spend decreased.', confidence: 'High', notes: [],
    impact: {
      cost: 0, delta: -6, baseline7Day: 6, baseline30Day: null,
      percentChange: -100, previousDayCost: null, previousDayDelta: null,
      monthToDateCost: 0, monthToDateBaseline: null, monthToDateDelta: null,
      monthToDatePercentChange: null
    },
    drivers: [{
      type: 'service', name: 'recorded-service', summary: 'Assessed resource decrease.',
      cost: 0, baseline: 6, delta: -6, percentChange: -100,
      shareOfImpactPercent: 100, isNew: false, resources: [awsResourceDriver]
    }]
  }]
};
for (const resourceId of [
  'arn:aws:future-service:us-east-1::/resource/example',
  'arn:aws:future-service:::resource/example',
  'arn:aws:apigateway:us-east-1::/restapis/a1b2c3',
  'arn:aws:route53:::hostedzone/Z123EXAMPLE'
]) {
  awsResourceDriver.resourceId = resourceId;
  if (!root.isSafeAwsBillingDriverResourceId(resourceId, awsDriverPayload.subscriptionId) ||
      !root.isBillingCostAnalysisBusinessPayloadV1(awsDriverPayload)) {
    throw new Error('Packed AWS driver rejects a valid accountless ARN or assessed decrease');
  }
}
for (const resourceId of [
  'arn:aws:apigateway:us-east-1:123456789012:/restapis/a1b2c3',
  'arn:aws:future-service:us-east-1:123456789012:resource/example',
  'arn:aws:apigateway:us-east-1::/apis/../secret',
  'https://storage.example.invalid/private'
]) {
  awsResourceDriver.resourceId = resourceId;
  if (root.isSafeAwsBillingDriverResourceId(resourceId, awsDriverPayload.subscriptionId) ||
      root.isBillingCostAnalysisBusinessPayloadV1(awsDriverPayload)) {
    throw new Error('Packed AWS driver accepts a foreign, malformed or unsafe identity');
  }
}
const exactInput = structuredClone(billingV7.inputManifest);
exactInput.inputs[0].byteCount = billingV7.limits.inputObjectStoredBytes;
const oversizedInput = structuredClone(exactInput);
oversizedInput.inputs[0].byteCount += 1;
const exactOutput = structuredClone(billingV7.outputManifest);
exactOutput.artifacts[0].byteLength = billingV7.limits.metadataStoredBytes;
exactOutput.artifacts.push({
  path: 'subscriptions/sub-123/billing/generations/billing-input-generation-42/plots/daily.json.gz',
  name: 'daily.json.gz',
  mediaType: 'application/json',
  contentEncoding: 'gzip',
  byteLength: billingV7.limits.plotStoredBytes,
  sha256: 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'
});
const oversizedOutput = structuredClone(exactOutput);
oversizedOutput.artifacts[1].byteLength += 1;
if (!root.isBillingAnalyzerInputManifestV2(exactInput) ||
    root.isBillingAnalyzerInputManifestV2(oversizedInput) ||
    !root.isBillingAnalyzerOutputManifestV2(exactOutput) ||
    root.isBillingAnalyzerOutputManifestV2(oversizedOutput)) {
  throw new Error('Packed billing v7 stored-object boundary probe failed');
}
`;
const promotionObservationLiteral = JSON.stringify(artifactEvidenceCorpus.fixtures.billingAnalysisPromotionObservationV1, null, 2);
const digestRelationPromotionObservationLiteral = JSON.stringify(
  artifactEvidenceCorpus.observationDigestVectors.find(vector => vector.name === 'equal revision and different output digest').observation,
  null,
  2
);
const packedObservationRuntimeVectors = ['equal revision and same output digest', 'equal revision and different output digest'].map(name => {
  const vector = artifactEvidenceCorpus.observationDigestVectors.find(candidate => candidate.name === name);
  if (vector === undefined) throw new Error(`Missing packed observation runtime vector: ${name}`);
  return vector;
});
const packedObservationRuntimeVectorsLiteral = JSON.stringify(packedObservationRuntimeVectors);
const digestRepairRuntimeDocuments =
  '{"outputManifest":{"schemaVersion":2,"status":"completed","subscriptionId":"sub-123","generationId":"billing-input-generation-42","ownership":{"provider":"azure","tenantId":"tenant-1","companyId":"company-1","cloudAccountId":"cloud-account-1","accountId":"sub-123","ownershipEpochRevision":3},"revision":{"ownershipEpochRevision":3,"sourceRevision":42,"policyRevision":7},"inputManifestPath":"subscriptions/sub-123/history/billing/analyzer-inputs/generations/billing-input-generation-42/manifest.json","inputManifestDigest":"91dd12d5e391e3b6825669db62af9b38755f37d9a6d97c2e127d6957b96c412a","artifacts":[{"path":"subscriptions/sub-123/billing/generations/billing-input-generation-42/metadata.json","name":"metadata.json","mediaType":"application/json","contentEncoding":"identity","byteLength":1924,"sha256":"77e5c414e955b33a68e0131874eb95fc6e6f4cf81cd1cc318d3563712479fd5e"}],"publicationDecision":{"processing":"succeeded","evidence":"partial","publication":"partial","dependencies":[{"name":"billing-history","required":true,"support":"supported","applicability":"applicable","attempt":"succeeded","coverage":"complete","emptyEvidence":"populated","freshness":"current","evidence":"complete","publication":"completed","generationId":"billing-input-generation-42","digest":"91dd12d5e391e3b6825669db62af9b38755f37d9a6d97c2e127d6957b96c412a","sourceRevision":42,"policyRevision":7},{"name":"exchange-rates","required":false,"support":"supported","applicability":"applicable","attempt":"failed","coverage":"none","emptyEvidence":"not-observed","freshness":"unknown","evidence":"insufficient","publication":"suppressed","reasonCode":"exchange-rates-unavailable"}],"claims":[{"claimId":"cost-analysis","sectionPaths":["chartData","anomalies"],"requiredDependencies":["billing-history"],"evidence":"partial","publication":"partial","issues":[{"code":"exchange-rates-unavailable","blocking":false,"dependency":"exchange-rates"}]}],"issues":[{"code":"exchange-rates-unavailable","blocking":false,"dependency":"exchange-rates"}]},"manifestDigest":"eba62c30e4081c047d6ef10a62b72992905abed1350149b0e0b953328166ac06","completedAt":"2026-08-13T00:05:00.000Z","outputBindingDigest":"82073ad7769e4b90d979617dcebcadb6d25c54d7c0c287a561caa72df764ec63"},"metadata":{"schemaVersion":2,"subscriptionId":"sub-123","billingGenerationId":"billing-input-generation-42","ownership":{"provider":"azure","tenantId":"tenant-1","companyId":"company-1","cloudAccountId":"cloud-account-1","accountId":"sub-123","ownershipEpochRevision":3},"revision":{"ownershipEpochRevision":3,"sourceRevision":42,"policyRevision":7},"artifactState":"partial","artifactEvidence":{"processing":"succeeded","evidence":"partial","publication":"partial","dependencies":[{"name":"billing-history","required":true,"support":"supported","applicability":"applicable","attempt":"succeeded","coverage":"complete","emptyEvidence":"populated","freshness":"current","evidence":"complete","publication":"completed","generationId":"billing-input-generation-42","digest":"91dd12d5e391e3b6825669db62af9b38755f37d9a6d97c2e127d6957b96c412a","sourceRevision":42,"policyRevision":7},{"name":"exchange-rates","required":false,"support":"supported","applicability":"applicable","attempt":"failed","coverage":"none","emptyEvidence":"not-observed","freshness":"unknown","evidence":"insufficient","publication":"suppressed","reasonCode":"exchange-rates-unavailable"}],"claims":[{"claimId":"cost-analysis","sectionPaths":["chartData","anomalies"],"requiredDependencies":["billing-history"],"evidence":"partial","publication":"partial","issues":[{"code":"exchange-rates-unavailable","blocking":false,"dependency":"exchange-rates"}]}],"issues":[{"code":"exchange-rates-unavailable","blocking":false,"dependency":"exchange-rates"}]},"inputManifestDigest":"91dd12d5e391e3b6825669db62af9b38755f37d9a6d97c2e127d6957b96c412a","outputBindingDigest":"82073ad7769e4b90d979617dcebcadb6d25c54d7c0c287a561caa72df764ec63","chartData":{"schemaVersion":1,"source":"aggregated","dataWindow":{"startDate":1754006400,"endDate":1756684800,"pointCount":0},"views":{},"detectors":{"threshold":2,"methods":[]}},"anomalies":[],"currencyCode":"NZD","currencySymbol":"$"},"inputManifest":{"schemaVersion":2,"status":"completed","subscriptionId":"sub-123","generationId":"billing-input-generation-42","publicationKey":"billing-input:sub-123:source-run-42","ownership":{"provider":"azure","tenantId":"tenant-1","companyId":"company-1","cloudAccountId":"cloud-account-1","accountId":"sub-123","ownershipEpochRevision":3},"revision":{"ownershipEpochRevision":3,"sourceRevision":42,"policyRevision":7},"coveragePlanDigest":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","asOfUtc":"2026-08-13T00:00:00.000Z","stableCutoffUtc":"2026-08-12T00:00:00.000Z","requestedPeriods":[{"fromInclusive":"2026-07-01T00:00:00.000Z","throughExclusive":"2026-08-01T00:00:00.000Z","dateBasis":"utc","basis":"amortized"}],"inputs":[{"path":"subscriptions/sub-123/history/billing/analyzer-inputs/generations/billing-input-generation-42/months/month_2026-07.json.gz","versionId":"version-1","etag":"etag-1","sha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","byteCount":512,"rowCount":31,"basis":"amortized","currencyCode":"NZD","coverage":"complete"}],"manifestDigest":"91dd12d5e391e3b6825669db62af9b38755f37d9a6d97c2e127d6957b96c412a","completedAt":"2026-08-13T00:05:00.000Z"}}';
const artifactEvidenceConsumerSource = `
import {
  PUBLISHED_VIEW_OBJECT_LIMITS_V1,
  BILLING_ANALYZER_INPUT_OBSERVATION_POINTER_RELATIVE_PATH,
  BILLING_ARTIFACT_OBJECT_LIMITS_V1,
  buildBillingAnalyzerInputObservationPointerPath,
  canonicalizeBillingAnalyzerInputManifestV2ForDigest,
  canonicalizeBillingAnalysisPromotionObservationV1ForDigest,
  canonicalizeBillingAnalyzerOutputManifestV2ForDigest,
  canonicalizeBillingOutputBindingV1,
  compareArtifactRevisionVector,
  isArtifactOwnershipBinding,
  isArtifactPublicationDecision,
  isBillingAnalysisCurrentPointerV1,
  isBillingAnalysisPromotionObservationV1,
  isBillingAnalyzerInputCurrentPointerV1,
  isBillingAnalyzerInputObservationPointerV1,
  isBillingAnalyzerInputObservationPointerPath,
  isBillingAnalyzerInputManifestV2,
  isBillingAnalyzerOutputManifestV2,
  isBillingAnalyzerRequestV2,
  isBillingCostAnalysisBusinessPayloadV1,
  isBillingCostAnalysisLegacyFallbackResponse,
  isBillingCostAnalysisMetadataV2,
  isBillingCostAnalysisReadResponse,
  isBillingCostAnalysisVerifiedReadResponse,
  isCompletedAzureViewSetV2,
  isCompletedViewManifestV3,
  isPublishedAzureViewSetV3,
  isPublishedViewManifestV4,
  isEnforceableArtifactOwnershipBinding,
  projectBillingOutputBindingV1FromManifest,
  projectBillingOutputBindingV1FromMetadata,
  type ArtifactApplicabilityVerdict,
  type ArtifactAttemptOutcome,
  type ArtifactClaimDependencyDecision,
  type ArtifactCoverageVerdict,
  type ArtifactDependencyDescriptor,
  type ArtifactEmptyEvidenceVerdict,
  type ArtifactEvidenceVerdict,
  type ArtifactFreshnessVerdict,
  type ArtifactObservedRange,
  type ArtifactOwnershipBinding,
  type ArtifactProcessingLifecycle,
  type ArtifactPublicationDecision,
  type ArtifactPublicationVerdict,
  type ArtifactRevisionComparison,
  type ArtifactRevisionVector,
  type ArtifactSupportVerdict,
  type BillingAnalysisCurrentPointerV1,
  type BillingAnalysisPromotionObservationV1,
  type BillingAnalyzerInputCurrentPointerV1,
  type BillingAnalyzerInputObservationPointerV1,
  type BillingAnalyzerInputManifestV2,
  type BillingAnalyzerOutputManifestV2,
  type BillingAnalyzerRequestV2,
  type BillingArtifactReadState,
  type BillingCostAnalysisMetadata,
  type BillingCostAnalysisLegacyFallbackResponse,
  type BillingCostAnalysisMetadataV2,
  type BillingCostAnalysisReadResponse,
  type BillingCostAnalysisVerifiedReadResponse,
  type BillingOutputBindingV1,
  type CompletedAzureViewSetV2,
  type CompletedViewManifestV3,
  type PublishedAzureViewSetV3,
  type PublishedViewCoverage,
  type PublishedViewManifestV4,
} from '@spottoai/types-package';

const runtimeExports = [
  PUBLISHED_VIEW_OBJECT_LIMITS_V1,
  BILLING_ANALYZER_INPUT_OBSERVATION_POINTER_RELATIVE_PATH,
  BILLING_ARTIFACT_OBJECT_LIMITS_V1,
  buildBillingAnalyzerInputObservationPointerPath,
  canonicalizeBillingAnalyzerInputManifestV2ForDigest,
  canonicalizeBillingAnalysisPromotionObservationV1ForDigest,
  canonicalizeBillingAnalyzerOutputManifestV2ForDigest,
  canonicalizeBillingOutputBindingV1,
  compareArtifactRevisionVector,
  isArtifactOwnershipBinding,
  isArtifactPublicationDecision,
  isBillingAnalysisCurrentPointerV1,
  isBillingAnalysisPromotionObservationV1,
  isBillingAnalyzerInputCurrentPointerV1,
  isBillingAnalyzerInputObservationPointerV1,
  isBillingAnalyzerInputObservationPointerPath,
  isBillingAnalyzerInputManifestV2,
  isBillingAnalyzerOutputManifestV2,
  isBillingAnalyzerRequestV2,
  isBillingCostAnalysisBusinessPayloadV1,
  isBillingCostAnalysisLegacyFallbackResponse,
  isBillingCostAnalysisMetadataV2,
  isBillingCostAnalysisReadResponse,
  isBillingCostAnalysisVerifiedReadResponse,
  isCompletedAzureViewSetV2,
  isCompletedViewManifestV3,
  isPublishedAzureViewSetV3,
  isPublishedViewManifestV4,
  isEnforceableArtifactOwnershipBinding,
  projectBillingOutputBindingV1FromManifest,
  projectBillingOutputBindingV1FromMetadata,
];

type PublishedArtifactEvidenceTypes = [
  ArtifactApplicabilityVerdict,
  ArtifactAttemptOutcome,
  ArtifactClaimDependencyDecision,
  ArtifactCoverageVerdict,
  ArtifactDependencyDescriptor,
  ArtifactEmptyEvidenceVerdict,
  ArtifactEvidenceVerdict,
  ArtifactFreshnessVerdict,
  ArtifactObservedRange,
  ArtifactOwnershipBinding,
  ArtifactProcessingLifecycle,
  ArtifactPublicationDecision,
  ArtifactPublicationVerdict,
  ArtifactRevisionComparison,
  ArtifactRevisionVector,
  ArtifactSupportVerdict,
  BillingAnalysisCurrentPointerV1,
  BillingAnalysisPromotionObservationV1,
  BillingAnalyzerInputCurrentPointerV1,
  BillingAnalyzerInputObservationPointerV1,
  BillingAnalyzerInputManifestV2,
  BillingAnalyzerOutputManifestV2,
  BillingAnalyzerRequestV2,
  BillingArtifactReadState,
  BillingCostAnalysisMetadata,
  BillingCostAnalysisLegacyFallbackResponse,
  BillingCostAnalysisMetadataV2,
  BillingCostAnalysisReadResponse,
  BillingCostAnalysisVerifiedReadResponse,
  BillingOutputBindingV1,
  CompletedAzureViewSetV2,
  CompletedViewManifestV3,
  PublishedAzureViewSetV3,
  PublishedViewCoverage,
  PublishedViewManifestV4,
];

const legacyBillingMetadata = ${legacyBillingMetadataLiteral} satisfies BillingCostAnalysisMetadata;
const legacyBillingFallback = ${JSON.stringify(legacyBillingFallbackDocument, null, 2)} satisfies BillingCostAnalysisLegacyFallbackResponse;
const verifiedBillingRead = ${JSON.stringify(artifactEvidenceCorpus.fixtures.billingCostAnalysisMetadataV2, null, 2)} satisfies BillingCostAnalysisVerifiedReadResponse;
const billingReadResponses: BillingCostAnalysisReadResponse[] = [legacyBillingFallback, verifiedBillingRead];
const promotionObservation = ${promotionObservationLiteral} satisfies BillingAnalysisPromotionObservationV1;
const digestRelationPromotionObservation = ${digestRelationPromotionObservationLiteral} satisfies BillingAnalysisPromotionObservationV1;
const digestRepairDocuments = ${digestRepairRuntimeDocuments} as unknown as {
  outputManifest: BillingAnalyzerOutputManifestV2;
  metadata: BillingCostAnalysisMetadataV2;
  inputManifest: BillingAnalyzerInputManifestV2;
};
const manifestBinding: BillingOutputBindingV1 = projectBillingOutputBindingV1FromManifest(digestRepairDocuments.outputManifest);
const metadataBinding: BillingOutputBindingV1 = projectBillingOutputBindingV1FromMetadata(digestRepairDocuments.metadata);
const packedCanonicalPreimages: string[] = [
  canonicalizeBillingOutputBindingV1(manifestBinding),
  canonicalizeBillingOutputBindingV1(metadataBinding),
  canonicalizeBillingAnalyzerInputManifestV2ForDigest(digestRepairDocuments.inputManifest),
  canonicalizeBillingAnalyzerOutputManifestV2ForDigest(digestRepairDocuments.outputManifest),
  canonicalizeBillingAnalysisPromotionObservationV1ForDigest(promotionObservation),
  canonicalizeBillingAnalysisPromotionObservationV1ForDigest(digestRelationPromotionObservation),
];
const observationRuntimeChecks: boolean[] = [
  isBillingAnalysisPromotionObservationV1(promotionObservation),
  isBillingAnalysisPromotionObservationV1(digestRelationPromotionObservation),
  canonicalizeBillingAnalysisPromotionObservationV1ForDigest(digestRelationPromotionObservation).includes(
    '"outputDigestRelation":"different"'
  ),
  !isBillingAnalysisCurrentPointerV1(promotionObservation),
  !isBillingAnalyzerInputCurrentPointerV1(promotionObservation),
  isBillingAnalyzerInputObservationPointerV1(${JSON.stringify(artifactEvidenceCorpus.fixtures.billingAnalyzerInputObservationPointerV1)}),
];

void runtimeExports;
void legacyBillingMetadata;
void billingReadResponses;
void packedCanonicalPreimages;
void observationRuntimeChecks;
void (null as unknown as PublishedArtifactEvidenceTypes);
`;
const dev1036RuntimeExportNames = [
  'buildBillingAnalyzerInputObservationPointerPath',
  'compareArtifactRevisionVector',
  'isArtifactOwnershipBinding',
  'isArtifactPublicationDecision',
  'isBillingAnalysisCurrentPointerV1',
  'isBillingAnalysisPromotionObservationV1',
  'isBillingAnalyzerInputCurrentPointerV1',
  'isBillingAnalyzerInputObservationPointerV1',
  'isBillingAnalyzerInputObservationPointerPath',
  'isBillingAnalyzerInputManifestV2',
  'isBillingAnalyzerOutputManifestV2',
  'isBillingAnalyzerRequestV2',
  'isBillingCostAnalysisBusinessPayloadV1',
  'isBillingCostAnalysisLegacyFallbackResponse',
  'isBillingCostAnalysisMetadataV2',
  'isBillingCostAnalysisReadResponse',
  'isBillingCostAnalysisVerifiedReadResponse',
  'isCompletedAzureViewSetV2',
  'isCompletedViewManifestV3',
  'isPublishedAzureViewSetV3',
  'isPublishedViewManifestV4',
  'isEnforceableArtifactOwnershipBinding',
  'projectBillingOutputBindingV1FromManifest',
  'projectBillingOutputBindingV1FromMetadata',
  'canonicalizeBillingOutputBindingV1',
  'canonicalizeBillingAnalyzerInputManifestV2ForDigest',
  'canonicalizeBillingAnalyzerOutputManifestV2ForDigest',
  'canonicalizeBillingAnalysisPromotionObservationV1ForDigest',
];
const requiredDigestRepairRuntimeExports = [
  'projectBillingOutputBindingV1FromManifest',
  'projectBillingOutputBindingV1FromMetadata',
  'canonicalizeBillingOutputBindingV1',
  'canonicalizeBillingAnalyzerInputManifestV2ForDigest',
  'canonicalizeBillingAnalyzerOutputManifestV2ForDigest',
  'canonicalizeBillingAnalysisPromotionObservationV1ForDigest',
];
for (const exportName of requiredDigestRepairRuntimeExports) {
  if (!dev1036RuntimeExportNames.includes(exportName)) {
    throw new Error(`packed DEV-1036 gate must execute digest-repair root export: ${exportName}`);
  }
}
const portfolioFixturePath = join(packageRoot, 'tests', 'fixtures', 'portfolio.consumer.ts.fixture');
const governanceFixturePath = join(packageRoot, 'tests', 'fixtures', 'cloud-governance.consumer.ts.fixture');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const nodeModulesBin = join(packageRoot, 'node_modules', '.bin');
const tscCommand = join(nodeModulesBin, process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
const subprocessEnvironment = { ...process.env };
delete subprocessEnvironment.npm_config_dry_run;
delete subprocessEnvironment.NPM_CONFIG_DRY_RUN;

const run = (command, args, cwd, captureOutput = false) => {
  const invocation =
    process.platform === 'win32' && command.toLowerCase().endsWith('.cmd')
      ? {
          command: process.env.ComSpec || 'cmd.exe',
          args: ['/d', '/s', '/c', command, ...args],
        }
      : { command, args };

  const result = spawnSync(invocation.command, invocation.args, {
    cwd,
    encoding: 'utf8',
    env: subprocessEnvironment,
    stdio: captureOutput ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`${command} exited with status ${result.status}.`);
  }

  return result.stdout ?? '';
};

const tempRoot = await mkdtemp(join(tmpdir(), 'spotto-types-package-'));

try {
  run(npmCommand, ['run', 'build'], packageRoot);
  const packOutput = run(npmCommand, ['pack', '--ignore-scripts', '--json', '--pack-destination', tempRoot], packageRoot, true);
  const archive = join(tempRoot, packedArtifactFilename(packOutput));

  const consumerRoot = join(tempRoot, 'consumer');
  await mkdir(consumerRoot, { recursive: true });
  await writeFile(join(consumerRoot, 'package.json'), JSON.stringify({ private: true, type: 'module' }, null, 2));
  await copyFile(awsFixturePath, join(consumerRoot, 'aws-public-root.consumer.ts'));
  await copyFile(
    join(packageRoot, 'tests/fixtures/savings-unavailable-claims.consumer.ts.fixture'),
    join(consumerRoot, 'savings-unavailable-claims.consumer.ts')
  );
  await copyFile(join(packageRoot, 'tests/fixtures/resource-state.consumer.ts.fixture'), join(consumerRoot, 'resource-state.consumer.ts'));
  await copyFile(resourceOptimizationFixturePath, join(consumerRoot, 'resource-optimization.consumer.ts'));
  await copyFile(recommendationTracksFixturePath, join(consumerRoot, 'recommendation-tracks.consumer.ts'));
  await copyFile(recommendationWorkflowApiFixturePath, join(consumerRoot, 'recommendation-workflow-api.consumer.ts'));
  await copyFile(recommendationWorkflowUiFixturePath, join(consumerRoot, 'recommendation-workflow-ui.consumer.ts'));
  await copyFile(azureSpSetupApiFixturePath, join(consumerRoot, 'azure-sp-setup-api.consumer.ts'));
  await copyFile(azureSpSetupCloudEngineFixturePath, join(consumerRoot, 'azure-sp-setup-cloud-engine.consumer.ts'));
  await copyFile(azureSpSetupUiFixturePath, join(consumerRoot, 'azure-sp-setup-ui.consumer.ts'));
  await copyFile(commitmentsPlanningFixturePath, join(consumerRoot, 'commitments-planning.consumer.ts'));
  for (const extension of ['ts', 'cts'])
    await copyFile(
      join(packageRoot, 'tests/fixtures/currency-conversion.consumer.ts.fixture'),
      join(consumerRoot, `currency-conversion.consumer.${extension}`)
    );
  await writeFile(join(consumerRoot, 'artifact-evidence.consumer.ts'), artifactEvidenceConsumerSource);
  await copyFile(narrowAwsRuntimeFixturePath, join(consumerRoot, 'narrow-aws-runtime.consumer.ts'));
  await copyFile(join(packageRoot, 'tests/fixtures/aws-environment.consumer.ts.fixture'), join(consumerRoot, 'aws-environment.consumer.ts'));
  await copyFile(join(packageRoot, 'scripts/check-aws-environment-contracts.mjs'), join(consumerRoot, 'aws-environment.check.mjs'));
  await copyFile(join(packageRoot, 'scripts/check-environment-provider-contracts.mjs'), join(consumerRoot, 'environment-provider.check.mjs'));
  await copyFile(portfolioFixturePath, join(consumerRoot, 'portfolio.consumer.ts'));
  await writeFile(
    join(consumerRoot, 'feature-ratings.consumer.ts'),
    [
      "import { isFeatureRatingDocument, type EnvironmentCompiledGenerationPointerV1, type FeatureRatingActionTarget, type FeatureRatingsCompanyGridResponse } from '@spottoai/types-package';",
      "const target: FeatureRatingActionTarget = { page: 'commitments', subscriptionId: 's', label: 'Renewals', query: { commitmentsView: 'renewals' } };",
      "// @ts-expect-error pages without supported route parameters take no query",
      "const invalid: FeatureRatingActionTarget = { page: 'cost-tree', subscriptionId: 's', label: 'Cost', query: { period: '7d' } };",
      "const stage: EnvironmentCompiledGenerationPointerV1['generationStage'] = 'complete';",
      "const grid: Pick<FeatureRatingsCompanyGridResponse, 'shownCount' | 'totalCount'> = { shownCount: 0, totalCount: 0 };",
      'export const featureRatingsConsumer = [target, invalid, stage, grid, isFeatureRatingDocument];',
    ].join('\n')
  );
  await copyFile(governanceFixturePath, join(consumerRoot, 'cloud-governance.consumer.ts'));
  await copyFile(resourceStrategySchedulerFixturePath, join(consumerRoot, 'resource-strategy-scheduler.consumer.ts'));
  await copyFile(reportingJobsFixturePath, join(consumerRoot, 'reporting-jobs.consumer.ts'));
  await copyFile(serviceRetirementFixturePath, join(consumerRoot, 'service-retirement.consumer.ts'));
  await copyFile(publicIpAddressesFixturePath, join(consumerRoot, 'public-ip-addresses.consumer.ts'));
  await copyFile(resourceHealthFixturePath, join(consumerRoot, 'resource-health.consumer.ts'));
  const licensingCalculationContracts = await readFile(join(packageRoot, 'src/azure/licensingChargeCalculation.contracts.spec.ts'), 'utf8');
  await writeFile(
    join(consumerRoot, 'licensing-charge-calculation.consumer.ts'),
    licensingCalculationContracts.replace("from '../index'", "from '@spottoai/types-package'")
  );
  const licensingRunningContracts = await readFile(join(packageRoot, 'src/azure/licensingRunningProfile.contracts.spec.ts'), 'utf8');
  for (const extension of ['ts', 'cts'])
    await writeFile(
      join(consumerRoot, `licensing-running-profile.consumer.${extension}`),
      licensingRunningContracts.replace("from '../index'", "from '@spottoai/types-package'")
    );
  const licensingFamilySeparationContracts = await readFile(join(packageRoot, 'src/azure/licensingFamilySeparation.contracts.spec.ts'), 'utf8');
  for (const extension of ['ts', 'cts'])
    await writeFile(
      join(consumerRoot, `licensing-family-separation.consumer.${extension}`),
      licensingFamilySeparationContracts.replace("from '../index'", "from '@spottoai/types-package'")
    );
  await copyFile(
    join(packageRoot, 'tests/fixtures/microsoft365-license-context.consumer.ts.fixture'),
    join(consumerRoot, 'microsoft365-license-context.consumer.ts')
  );
  await copyFile(join(packageRoot, 'tests/fixtures/company-context.consumer.ts.fixture'), join(consumerRoot, 'company-context.consumer.ts'));
  for (const extension of ['ts', 'cts'])
    await copyFile(join(packageRoot, 'tests/fixtures/recommendation-investigation.consumer.ts.fixture'), join(consumerRoot, `recommendation-investigation.consumer.${extension}`));
  await copyFile(join(packageRoot, 'scripts/check-recommendation-investigation-contracts.mjs'), join(consumerRoot, 'recommendation-investigation.check.mjs'));
  await copyFile(join(packageRoot, 'tests/fixtures/promotion-templates.consumer.ts.fixture'), join(consumerRoot, 'promotion-templates.consumer.ts'));
  await copyFile(join(packageRoot, 'tests/fixtures/promotion-templates.consumer.ts.fixture'), join(consumerRoot, 'promotion-templates.consumer.cts'));
  await copyFile(
    join(packageRoot, 'tests/fixtures/microsoft365-license-usage.consumer.ts.fixture'),
    join(consumerRoot, 'microsoft365-license-usage.consumer.ts')
  );
  await copyFile(
    join(packageRoot, 'tests/fixtures/microsoft365-licensing-content.consumer.ts.fixture'),
    join(consumerRoot, 'microsoft365-licensing-content.consumer.ts')
  );
  for (const extension of ['ts', 'cts'])
    await copyFile(
      join(packageRoot, 'tests/fixtures/microsoft365-applications.consumer.ts.fixture'),
      join(consumerRoot, `microsoft365-applications.consumer.${extension}`)
    );
  for (const extension of ['ts', 'cts'])
    await copyFile(
      join(packageRoot, 'tests/fixtures/microsoft365-optimization.consumer.ts.fixture'),
      join(consumerRoot, `microsoft365-optimization.consumer.${extension}`)
    );
  await copyFile(
    join(packageRoot, 'tests/fixtures/resource-artifact-usage.consumer.ts.fixture'),
    join(consumerRoot, 'resource-artifact-usage.consumer.ts')
  );
  await copyFile(join(packageRoot, 'fixtures/resource-artifact-usage.json'), join(consumerRoot, 'resource-artifact-usage.json'));
  await copyFile(join(packageRoot, 'fixtures/resource-artifact-usage-graph.json'), join(consumerRoot, 'resource-artifact-usage-graph.json'));
  await copyFile(join(packageRoot, 'tests/fixtures/activity-analysis.consumer.ts.fixture'), join(consumerRoot, 'activity-analysis.consumer.ts'));
  await copyFile(
    join(packageRoot, 'tests/fixtures/framework-assessments.consumer.ts.fixture'),
    join(consumerRoot, 'framework-assessments.consumer.ts')
  );

  run(
    npmCommand,
    ['install', '--ignore-scripts', '--no-save', '--package-lock=false', '--legacy-peer-deps', archive],
    consumerRoot
  );
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2022',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      'aws-public-root.consumer.ts',
      'licensing-charge-calculation.consumer.ts',
      'licensing-running-profile.consumer.ts',
      'licensing-running-profile.consumer.cts',
      'licensing-family-separation.consumer.ts',
      'licensing-family-separation.consumer.cts',
      'microsoft365-license-context.consumer.ts',
      'savings-unavailable-claims.consumer.ts',
      'resource-state.consumer.ts',
      'resource-optimization.consumer.ts',
      'recommendation-tracks.consumer.ts',
      'recommendation-workflow-api.consumer.ts',
      'recommendation-workflow-ui.consumer.ts',
      'azure-sp-setup-api.consumer.ts',
      'azure-sp-setup-cloud-engine.consumer.ts',
      'azure-sp-setup-ui.consumer.ts',
      'commitments-planning.consumer.ts',
      'feature-ratings.consumer.ts',
      'currency-conversion.consumer.ts',
      'currency-conversion.consumer.cts',
      'artifact-evidence.consumer.ts',
      'narrow-aws-runtime.consumer.ts',
      'portfolio.consumer.ts',
      'cloud-governance.consumer.ts',
      'aws-environment.consumer.ts',
      'resource-strategy-scheduler.consumer.ts',
      'reporting-jobs.consumer.ts',
      'service-retirement.consumer.ts',
      'public-ip-addresses.consumer.ts',
      'resource-health.consumer.ts',
      'microsoft365-license-usage.consumer.ts',
      'microsoft365-licensing-content.consumer.ts',
      'microsoft365-applications.consumer.ts',
      'licensing-charge-calculation.consumer.ts',
      'microsoft365-applications.consumer.cts',
      'microsoft365-optimization.consumer.ts',
      'microsoft365-optimization.consumer.cts',
      'resource-artifact-usage.consumer.ts',
      'activity-analysis.consumer.ts',
      'company-context.consumer.ts',
      'recommendation-investigation.consumer.ts',
      'recommendation-investigation.consumer.cts',
      'promotion-templates.consumer.ts',
      'promotion-templates.consumer.cts',
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { createHash } from 'node:crypto'; import root from '@spottoai/types-package'; const vectors = ${packedObservationRuntimeVectorsLiteral}; const sha256 = value => createHash('sha256').update(value).digest('hex'); for (const vector of vectors) { const canonical = root.canonicalizeBillingAnalysisPromotionObservationV1ForDigest(vector.observation); if (!root.isBillingAnalysisPromotionObservationV1(vector.observation) || canonical !== vector.expectedCanonical || sha256(canonical) !== vector.expectedDigest || vector.observation.observationDigest !== vector.expectedDigest) throw new Error('Packed ESM observation probe failed: ' + vector.name); }`,
    ],
    consumerRoot
  );
  run(process.execPath, ['--input-type=module', '-e', `import root from '@spottoai/types-package'; ${packedBillingV7ProbeSource}`], consumerRoot);
  run(process.execPath, ['-e', `const root = require('@spottoai/types-package'); ${packedLicensingContentProbe}`], consumerRoot);
  const scanRegionChecks = `
    assert.equal(aws.AWS_SCAN_REGION_NAMES, root.AWS_SCAN_REGION_NAMES);
    assert.equal(aws.normalizeAwsScanRegionSelection, root.normalizeAwsScanRegionSelection);
    assert.equal(aws.AWS_SCAN_REGION_NAMES['ap-southeast-2'], 'Asia Pacific (Sydney)');
    assert.equal(aws.isAwsScanRegionId('ap-southeast-2'), true);
    const requested = ['us-east-1', 'ap-southeast-2'];
    assert.deepEqual(aws.normalizeAwsScanRegionSelection(requested), ['ap-southeast-2', 'us-east-1']);
    assert.deepEqual(requested, ['us-east-1', 'ap-southeast-2']);
    for (const invalid of [undefined, null, 'ap-southeast-2', [], ['ap-southeast-2', 'ap-southeast-2'],
      ['us-gov-west-1'], ['cn-north-1'], ['us-fake-1'], [' ap-southeast-2'], ['AP-SOUTHEAST-2'], ['constructor'],
      [0], Array(1)]) {
      assert.equal(aws.normalizeAwsScanRegionSelection(invalid), undefined);
    }
  `;
  for (const mode of ['commonjs', 'esm']) {
    const scanRegionImports =
      mode === 'esm'
        ? "import assert from 'node:assert/strict'; import * as root from '@spottoai/types-package'; import * as aws from '@spottoai/types-package/aws';"
        : "const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); const aws = require('@spottoai/types-package/aws');";
    run(process.execPath, [...(mode === 'esm' ? ['--input-type=module'] : []), '-e', scanRegionImports + scanRegionChecks], consumerRoot);
    const currencyImports =
      mode === 'esm'
        ? "import * as root from '@spottoai/types-package'; import * as currency from '@spottoai/types-package/currency-conversion';"
        : "const root = require('@spottoai/types-package'); const currency = require('@spottoai/types-package/currency-conversion');";
    const currencyChecks = `
      const fixture = ${JSON.stringify(currencyConversionFixture)};
      for (const contracts of [root, currency]) {
        if (contracts.CURRENCY_CONVERSION_CONTRACT_VERSION !== 1 ||
            contracts.CURRENCY_CONVERSION_HEADER !== 'X-Spotto-Currency-Conversion' ||
            !contracts.isCurrencyConversionContextV1(fixture.context) ||
            !contracts.isCurrencyConversionRateV1(fixture.converted.rates[0]) ||
            !contracts.isCurrencyConversionV1(fixture.converted) ||
            !contracts.isCurrencyConversionV1(fixture.mixed) ||
            !contracts.isCurrencyConversionDiscoveryV1(fixture.discovery) ||
            !contracts.isCurrencyConversionUnavailableV1({targetCurrency: 'USD', code: 'currency-source-unknown'}) ||
            contracts.isCurrencyConversionUnavailableV1({targetCurrency: 'USD', code: 'currency-source-unknown', companyId: 'private'}) ||
            contracts.isCurrencyConversionV1({...fixture.converted, status: 'unchanged'}) ||
            contracts.isCurrencyConversionV1({...fixture.converted, companyId: 'private'}))
          throw new Error('Packed currency conversion contracts failed.');
      }
    `;
    run(process.execPath, [...(mode === 'esm' ? ['--input-type=module'] : []), '-e', currencyImports + currencyChecks], consumerRoot);
    const imports = mode === 'esm' ? "import * as root from '@spottoai/types-package';" : "const root = require('@spottoai/types-package');";
    run(process.execPath, [...(mode === 'esm' ? ['--input-type=module'] : []), '-e', imports + packedApplicationDirectoryProbe], consumerRoot);
    run(process.execPath, [...(mode === 'esm' ? ['--input-type=module'] : []), '-e', imports + packedOptimizationProbe], consumerRoot);
    run(process.execPath, [...(mode === 'esm' ? ['--input-type=module'] : []), '-e', imports + packedFeatureRatingsProbe], consumerRoot);
  }
  run(
    process.execPath,
    ['--input-type=module', '-e', `import * as root from '@spottoai/types-package'; ${packedLicensingContentProbe}`],
    consumerRoot
  );
  run(process.execPath, ['aws-environment.check.mjs'], consumerRoot);
  run(process.execPath, ['--test', 'recommendation-investigation.check.mjs'], consumerRoot);
  run(process.execPath, ['environment-provider.check.mjs'], consumerRoot);
  // The narrow public governance contract must work in both module formats and legacy TS resolution.
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      'cloud-governance.consumer.ts',
      'aws-environment.consumer.ts',
      'currency-conversion.consumer.ts',
      'microsoft365-license-context.consumer.ts',
    ],
    consumerRoot
  );
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      'public-ip-addresses.consumer.ts',
    ],
    consumerRoot
  );
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      'resource-health.consumer.ts',
      'savings-unavailable-claims.consumer.ts',
      'resource-state.consumer.ts',
    ],
    consumerRoot
  );
  const licenseContextChecks = `
    assert.equal(root.MICROSOFT365_LICENSE_CONTEXT_VERSION, undefined);
    assert.equal(root.isMicrosoft365AccountContextInput({ notes: 'Context only' }), true);
    assert.equal(root.isMicrosoft365ProductContextCollectionResponse({ tenantId: 'tenant-one', products: [] }), true);
    assert.equal(root.isMicrosoft365ProductContextResponse({ tenantId: 'tenant-one', context: null }), true);
    assert.equal(root.isMicrosoft365ProductContextSummary({ notes: 'Must not leak' }), false);
  `;
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import assert from 'node:assert/strict'; import * as root from '@spottoai/types-package'; ${licenseContextChecks}`,
    ],
    consumerRoot
  );
  run(
    process.execPath,
    ['-e', `const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); ${licenseContextChecks}`],
    consumerRoot
  );
  const healthExportChecks =
    "assert.equal(root.RESOURCE_HEALTH_EVENTS_PORTAL_FILE_NAME, 'health-events.json'); assert.equal(root.RESOURCE_HEALTH_AVAILABILITY_STATUSES_PORTAL_FILE_NAME, 'health-availability-statuses.json'); assert.equal(root.AZURE_RESOURCE_HEALTH_EVENTS_SOURCE, 'Microsoft.ResourceHealth/events');";
  run(
    process.execPath,
    ['--input-type=module', '-e', `import assert from 'node:assert/strict'; import * as root from '@spottoai/types-package'; ${healthExportChecks}`],
    consumerRoot
  );
  run(
    process.execPath,
    ['-e', `const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); ${healthExportChecks}`],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import assert from 'node:assert/strict'; import { PUBLIC_IP_ADDRESSES_SCHEMA_VERSION, PUBLIC_IP_ADDRESSES_PORTAL_FILE } from '@spottoai/types-package'; assert.equal(PUBLIC_IP_ADDRESSES_SCHEMA_VERSION, '2026-05-02.public-ip-addresses-v1'); assert.equal(PUBLIC_IP_ADDRESSES_PORTAL_FILE, 'public-ip-addresses.json');",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      "const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); assert.equal(root.PUBLIC_IP_ADDRESSES_SCHEMA_VERSION, '2026-05-02.public-ip-addresses-v1'); assert.equal(root.PUBLIC_IP_ADDRESSES_PORTAL_FILE, 'public-ip-addresses.json');",
    ],
    consumerRoot
  );
  const perimeterExportChecks = `
    assert.equal(typeof root.isPublicIpAddressesGatewayRouteEvaluation, 'function');
    assert.equal(typeof root.isPublicIpAddressesWafAssessment, 'function');
    assert.equal(root.PUBLIC_IP_ADDRESSES_GATEWAY_ROUTE_LIMITS.associations, 3);
    const waf = { state: 'unverified', associations: [], selectedAssociationId: null, sourceIds: [], incompleteReasons: ['not_collected'], omitted: { associations: 0 } };
    assert.equal(root.isPublicIpAddressesWafAssessment(waf), true);
    assert.equal(root.isPublicIpAddressesGatewayRouteEvaluation({
      assessedAt: '2026-10-19T00:00:00.000Z', freshness: 'unknown',
      coverage: { status: 'unavailable', sources: [], issues: [] },
      gateway: { id: '/fictional/gateway', name: null, type: null },
      listener: { resource: null, frontendIPConfiguration: null, protocol: 'unknown', port: null, hostNames: [] },
      route: { kind: 'unknown', routingRule: null, priority: null, urlPathMap: null, pathRule: null, pathRuleOrder: null, pathPatterns: [], rewriteRuleSet: null, pathReevaluation: 'unknown' },
      forwarding: { kind: 'unresolved', reason: 'not_collected', pool: null, settings: null, target: null, sourceIds: [] },
      waf, incompleteReasons: ['not_collected'], omitted: { hostNames: 0, pathPatterns: 0, sources: 0 }
    }), true);
    assert.equal(root.isPublicIpAddressesGatewayRouteEvaluation({ forwarding: { kind: 'redirect' } }), false);
    assert.equal(typeof root.isPerimeterServiceClassification, 'function');
    assert.equal(typeof root.isPublicIpAddressesNetworkAccessEvaluation, 'function');
    assert.equal(root.PUBLIC_IP_ADDRESSES_NETWORK_ACCESS_LIMITS.partitions, 64);
    assert.equal(root.isPublicIpAddressesNetworkAccessEvaluation({
      verdict: 'unverified', assessedAt: '2026-10-19T00:00:00.000Z', freshness: 'unknown', exhaustive: false,
      coverage: { status: 'unavailable', sources: [], issues: [] }, partitions: [],
      incompleteReasons: ['not_collected'], omitted: { partitions: 0, sources: 0 }
    }), true);
    assert.equal(root.isPerimeterServiceClassification({
      id: 'https', label: 'HTTPS', category: 'web', basis: 'port', protocol: 'tcp',
      frontendPortRanges: [{ value: '443', from: 443, to: 443 }], backendPortRanges: null
    }), true);
    assert.equal(root.isPublicIpAddressesNetworkAccessEvaluation({ verdict: 'blocked' }), false);
  `;
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import assert from 'node:assert/strict'; import * as root from '@spottoai/types-package'; ${perimeterExportChecks}`,
    ],
    consumerRoot
  );
  run(
    process.execPath,
    ['-e', `const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); ${perimeterExportChecks}`],
    consumerRoot
  );
  const historyExportChecks =
    "assert.deepEqual(root.PORTAL_VIEW_HISTORY_CADENCES, ['daily', 'weekly', 'monthly']); assert.deepEqual(root.PORTAL_VIEW_HISTORY_ARTIFACTS, ['summary', 'resources', 'recommendations']); assert.equal(root.PORTAL_VIEW_HISTORY_MAX_ARTIFACT_JSON_BYTES, 33554432); assert.equal(root.PORTAL_VIEW_HISTORY_MAX_MANIFEST_JSON_BYTES, 262144);";
  run(
    process.execPath,
    ['--input-type=module', '-e', "import assert from 'node:assert/strict'; import * as root from '@spottoai/types-package'; " + historyExportChecks],
    consumerRoot
  );
  run(
    process.execPath,
    ['-e', "const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); " + historyExportChecks],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import assert from 'node:assert/strict'; import { CLOUD_GOVERNANCE_SCHEMA_VERSION as rootVersion } from '@spottoai/types-package'; import { CLOUD_GOVERNANCE_SCHEMA_VERSION as narrowVersion } from '@spottoai/types-package/governance'; assert.equal(rootVersion, 1); assert.equal(narrowVersion, rootVersion);`,
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      `const assert = require('node:assert/strict'); const root = require('@spottoai/types-package'); const narrow = require('@spottoai/types-package/governance'); assert.equal(root.CLOUD_GOVERNANCE_SCHEMA_VERSION, 1); assert.equal(narrow.CLOUD_GOVERNANCE_SCHEMA_VERSION, root.CLOUD_GOVERNANCE_SCHEMA_VERSION);`,
    ],
    consumerRoot
  );
  run(process.execPath, ['-e', `const root = require('@spottoai/types-package'); ${packedBillingV7ProbeSource}`], consumerRoot);
  run(
    process.execPath,
    [
      '-e',
      `const { createHash } = require('node:crypto'); const root = require('@spottoai/types-package'); const vectors = ${packedObservationRuntimeVectorsLiteral}; const sha256 = value => createHash('sha256').update(value).digest('hex'); for (const vector of vectors) { const canonical = root.canonicalizeBillingAnalysisPromotionObservationV1ForDigest(vector.observation); if (!root.isBillingAnalysisPromotionObservationV1(vector.observation) || canonical !== vector.expectedCanonical || sha256(canonical) !== vector.expectedDigest || vector.observation.observationDigest !== vector.expectedDigest) throw new Error('Packed CommonJS observation probe failed: ' + vector.name); }`,
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import root from '@spottoai/types-package'; import aws from '@spottoai/types-package/aws'; import recommendations from '@spottoai/types-package/azure/recommendations'; import provider from '@spottoai/types-package/common/provider'; const dev1036RuntimeExportNames = ${JSON.stringify(dev1036RuntimeExportNames)}; const documents = ${digestRepairRuntimeDocuments}; const manifestBinding = root.projectBillingOutputBindingV1FromManifest(documents.outputManifest); const metadataBinding = root.projectBillingOutputBindingV1FromMetadata(documents.metadata); const bindingCanonical = root.canonicalizeBillingOutputBindingV1(manifestBinding); const metadataBindingCanonical = root.canonicalizeBillingOutputBindingV1(metadataBinding); const inputPreimage = root.canonicalizeBillingAnalyzerInputManifestV2ForDigest(documents.inputManifest); const outputPreimage = root.canonicalizeBillingAnalyzerOutputManifestV2ForDigest(documents.outputManifest); if (JSON.stringify(manifestBinding) !== JSON.stringify(metadataBinding) || bindingCanonical !== metadataBindingCanonical || !bindingCanonical.includes('"kind":"billing-analysis-output"') || inputPreimage.includes('"manifestDigest"') || outputPreimage.includes('"manifestDigest"') || !outputPreimage.includes('"outputBindingDigest"') || root.PUBLISHED_VIEW_OBJECT_LIMITS_V1?.maxArtifacts !== 512 || root.AWS_COMMAND_PROVIDER !== 'aws' || root.AWS_COMMAND_SCHEMA_VERSION !== 1 || root.ARTIFACT_GENERATION_SCHEMA_VERSION !== 1 || root.SystemTrackIds.resourceHygiene !== 'resource-hygiene' || root.RecommendationFocusModes.finops !== 'finops' || !root.AWS_COMMAND_ACTIONS.includes('tick') || !root.AWS_COMMAND_ENTITIES.includes('scheduler') || JSON.stringify(root.AWS_SCHEDULED_REFRESH_SCAN_KINDS) !== '["full","components","billing-reconciliation"]' || !Array.isArray(root.AWS_FORBIDDEN_CREDENTIAL_FIELDS) || aws.AWS_SCHEDULED_REFRESH_SCAN_KINDS !== root.AWS_SCHEDULED_REFRESH_SCAN_KINDS || aws.AWS_ESTATES_MANIFEST_SCHEMA_VERSION !== 1 || aws.AWS_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || aws.AWS_PORTAL_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || root.RESOURCE_GRAPH_SCHEMA_VERSION !== 1 || root.RESOURCE_GRAPH_LOGICAL_NAME !== 'relationships.json.gz' || typeof root.validateResourceGraphArtifact !== 'function' || typeof aws.validateAwsResourceGraphArtifact !== 'function' || 'validateAwsPortalRelationshipArtifact' in aws || 'validateAwsPluginGenerationManifest' in aws || 'AWS_PORTAL_RESOURCE_COLLECTION_LOGICAL_NAME' in aws || typeof aws.validateAwsCommitmentsPlanningViewIdentity !== 'function' || !dev1036RuntimeExportNames.every(name => typeof root[name] === 'function') || recommendations.RecommendationCategory.Cost !== 'Cost' || provider.ProviderName.Azure !== 'azure') process.exit(1);`,
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import root from '@spottoai/types-package'; import aws from '@spottoai/types-package/aws'; import relationships from '@spottoai/types-package/aws/relationships'; import commitments from '@spottoai/types-package/aws/commitments-planning'; import recommendations from '@spottoai/types-package/azure/recommendations'; import provider from '@spottoai/types-package/common/provider'; if (root.AWS_COMMAND_PROVIDER !== 'aws' || root.AWS_COMMAND_SCHEMA_VERSION !== 1 || root.ARTIFACT_GENERATION_SCHEMA_VERSION !== 1 || root.SystemTrackIds.resourceHygiene !== 'resource-hygiene' || root.RecommendationFocusModes.finops !== 'finops' || !root.AWS_COMMAND_ACTIONS.includes('tick') || !root.AWS_COMMAND_ENTITIES.includes('scheduler') || JSON.stringify(root.AWS_SCHEDULED_REFRESH_SCAN_KINDS) !== '[\"full\",\"components\",\"billing-reconciliation\"]' || !root.AWS_COMMAND_ENTITIES.includes('organization-commitments') || !Array.isArray(root.AWS_FORBIDDEN_CREDENTIAL_FIELDS) || aws.AWS_SCHEDULED_REFRESH_SCAN_KINDS !== root.AWS_SCHEDULED_REFRESH_SCAN_KINDS || root.AWS_ORGANIZATION_COMMITMENTS_PLANNING_LOGICAL_NAME !== 'organization-commitments-planning.json.gz' || 'validateAwsPortalCommitmentsPlanningArtifact' in root || typeof root.validateAwsPortalOrganizationCommitmentsPlanningArtifact !== 'function' || typeof root.validateAwsOrganizationCommitmentsRefreshStatusResponse !== 'function' || typeof root.validateAwsOrganizationCommitmentsScopeListResponse !== 'function' || typeof root.validateAwsOrganizationCommitmentsRefreshAcceptedResponse !== 'function' || typeof root.buildAwsOrganizationCommitmentsSessionId !== 'function' || aws.AWS_ESTATES_MANIFEST_SCHEMA_VERSION !== 1 || aws.AWS_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || aws.AWS_PORTAL_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || !aws.AWS_PUBLIC_ARTIFACT_TYPES.includes('commitments-planning') || typeof aws.validateAwsCommitmentsPlanningViewIdentity !== 'function' || typeof aws.validateAwsResourceGraphArtifact !== 'function' || typeof aws.validateAwsPortalOrganizationCommitmentsPlanningArtifact !== 'function' || typeof relationships.validateAwsResourceGraphArtifact !== 'function' || relationships.RESOURCE_GRAPH_LOGICAL_NAME !== 'relationships.json.gz' || relationships.RESOURCE_GRAPH_SCHEMA_VERSION !== 1 || !relationships.AWS_RESOURCE_TYPE_PATTERN.test('AWS::Bedrock::Agent') || typeof commitments.validateAwsCommitmentsPlanningViewIdentity !== 'function' || typeof commitments.validateAwsPortalOrganizationCommitmentsPlanningArtifact !== 'function' || typeof commitments.validateAwsOrganizationCommitmentsRefreshStatusResponse !== 'function' || recommendations.RecommendationCategory.Cost !== 'Cost' || provider.ProviderName.Azure !== 'azure') process.exit(1);",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      `const root = require('@spottoai/types-package'); const aws = require('@spottoai/types-package/aws'); const recommendations = require('@spottoai/types-package/azure/recommendations'); const provider = require('@spottoai/types-package/common/provider'); const dev1036RuntimeExportNames = ${JSON.stringify(dev1036RuntimeExportNames)}; const documents = ${digestRepairRuntimeDocuments}; const manifestBinding = root.projectBillingOutputBindingV1FromManifest(documents.outputManifest); const metadataBinding = root.projectBillingOutputBindingV1FromMetadata(documents.metadata); const bindingCanonical = root.canonicalizeBillingOutputBindingV1(manifestBinding); const metadataBindingCanonical = root.canonicalizeBillingOutputBindingV1(metadataBinding); const inputPreimage = root.canonicalizeBillingAnalyzerInputManifestV2ForDigest(documents.inputManifest); const outputPreimage = root.canonicalizeBillingAnalyzerOutputManifestV2ForDigest(documents.outputManifest); if (JSON.stringify(manifestBinding) !== JSON.stringify(metadataBinding) || bindingCanonical !== metadataBindingCanonical || !bindingCanonical.includes('"kind":"billing-analysis-output"') || inputPreimage.includes('"manifestDigest"') || outputPreimage.includes('"manifestDigest"') || !outputPreimage.includes('"outputBindingDigest"') || root.ARTIFACT_GENERATION_SCHEMA_VERSION !== 1 || root.SystemTrackIds.resourceHygiene !== 'resource-hygiene' || root.RecommendationFocusModes.finops !== 'finops' || aws.AWS_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || aws.AWS_PORTAL_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || typeof root.validateResourceGraphArtifact !== 'function' || typeof root.validateAwsResourceGraphArtifact !== 'function' || 'validateAwsPluginSubscriptionDetailArtifact' in root || 'validateAwsPortalResourceCollectionDetailArtifact' in root || typeof root.validateAwsCommitmentsPlanningViewIdentity !== 'function' || !dev1036RuntimeExportNames.every(name => typeof root[name] === 'function') || recommendations.RecommendationCategory.Cost !== 'Cost' || provider.ProviderName.Azure !== 'azure') process.exit(1);`,
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      "const root = require('@spottoai/types-package'); const aws = require('@spottoai/types-package/aws'); const relationships = require('@spottoai/types-package/aws/relationships'); const commitments = require('@spottoai/types-package/aws/commitments-planning'); const recommendations = require('@spottoai/types-package/azure/recommendations'); const provider = require('@spottoai/types-package/common/provider'); if (root.ARTIFACT_GENERATION_SCHEMA_VERSION !== 1 || root.SystemTrackIds.resourceHygiene !== 'resource-hygiene' || root.RecommendationFocusModes.finops !== 'finops' || aws.AWS_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || aws.AWS_PORTAL_PUBLIC_ARTIFACT_SCHEMA_VERSION !== 1 || typeof root.validateAwsResourceGraphArtifact !== 'function' || typeof root.validateResourceGraphArtifact !== 'function' || typeof root.validateAwsCommitmentsPlanningViewIdentity !== 'function' || typeof root.validateAwsPortalOrganizationCommitmentsPlanningArtifact !== 'function' || typeof root.validateAwsOrganizationCommitmentsRefreshStatusResponse !== 'function' || typeof root.validateAwsOrganizationCommitmentsScopeListResponse !== 'function' || typeof root.validateAwsOrganizationCommitmentsRefreshAcceptedResponse !== 'function' || typeof root.buildAwsOrganizationCommitmentsSessionId !== 'function' || typeof relationships.validateAwsResourceGraphArtifact !== 'function' || relationships.RESOURCE_GRAPH_LOGICAL_NAME !== 'relationships.json.gz' || typeof commitments.validateAwsCommitmentsPlanningViewIdentity !== 'function' || typeof commitments.validateAwsPortalOrganizationCommitmentsPlanningArtifact !== 'function' || typeof commitments.validateAwsOrganizationCommitmentsRefreshStatusResponse !== 'function' || recommendations.RecommendationCategory.Cost !== 'Cost' || provider.ProviderName.Azure !== 'azure') process.exit(1);",
    ],
    consumerRoot
  );

  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import root from '@spottoai/types-package'; if (root.PORTFOLIO_PROJECTION_SCHEMA_VERSION !== '2026-08-02' || !root.PORTFOLIO_PROJECTION_COMPATIBLE_SCHEMA_VERSIONS.includes(root.PORTFOLIO_PROJECTION_SCHEMA_VERSION) || root.PORTFOLIO_PROJECTION_DETAIL_TARGET_DECODED_BYTES !== 2 * 1024 * 1024 || root.PORTFOLIO_PROJECTION_MAX_COMPRESSED_BYTES !== 8 * 1024 * 1024 || root.PORTFOLIO_PROJECTION_MAX_DECODED_BYTES !== 32 * 1024 * 1024) process.exit(1);",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      "const root = require('@spottoai/types-package'); if (root.PORTFOLIO_CLOUD_ACCOUNT_SUMMARY_SCHEMA_VERSION !== '2026-08-13' || root.PORTFOLIO_PROJECTION_DETAIL_TARGET_COMPRESSED_BYTES !== 1024 * 1024 || root.PORTFOLIO_PROJECTION_MAX_REQUEST_DECODED_BYTES !== 24 * 1024 * 1024) process.exit(1);",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import root from '@spottoai/types-package'; import * as scheduler from '@spottoai/types-package/scheduler'; const tick = root.createSchedulerTickRequestMessageV1('2026-09-16T00:00:00.000Z'); if (typeof root.isSchedulerTickRequestMessageV1 !== 'function' || !root.isSchedulerTickRequestMessageV1(tick) || typeof root.isScheduleWriteRequest !== 'function' || typeof scheduler.isScheduleProjection !== 'function' || typeof root.isResourceScheduleDryRunProjection !== 'function' || typeof scheduler.isResourceScheduleDryRunProjection !== 'function' || typeof root.isResourceStrategyWeeklyScheduleWriteRequest !== 'function' || typeof root.isResourceStrategyWeeklyScheduleSuggestion !== 'function' || typeof scheduler.isResourceStrategyWeeklyScheduleWriteRequest !== 'function' || typeof scheduler.isResourceStrategyWeeklyScheduleSuggestion !== 'function' || !Array.isArray(scheduler.WEEKLY_AVAILABILITY_FIXTURES_V1) || 'isBastionAvailabilityWeeklyScheduleDefinition' in scheduler || 'isResourceSchedulerTickRequestMessageV1' in root || 'SchedulerBatchQueueMessage' in scheduler) process.exit(1);",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      "const root = require('@spottoai/types-package'); const scheduler = require('@spottoai/types-package/scheduler'); const tick = root.createSchedulerTickRequestMessageV1('2026-09-16T00:00:00.000Z'); if (typeof root.isSchedulerTickRequestMessageV1 !== 'function' || !root.isSchedulerTickRequestMessageV1(tick) || typeof root.isScheduleWriteRequest !== 'function' || typeof scheduler.isScheduleProjection !== 'function' || typeof root.isResourceScheduleDryRunProjection !== 'function' || typeof scheduler.isResourceScheduleDryRunProjection !== 'function' || typeof root.isResourceStrategyWeeklyScheduleWriteRequest !== 'function' || typeof root.isResourceStrategyWeeklyScheduleSuggestion !== 'function' || typeof scheduler.isResourceStrategyWeeklyScheduleWriteRequest !== 'function' || typeof scheduler.isResourceStrategyWeeklyScheduleSuggestion !== 'function' || !Array.isArray(scheduler.WEEKLY_AVAILABILITY_FIXTURES_V1) || 'isBastionAvailabilityWeeklyScheduleDefinition' in scheduler || 'isResourceSchedulerTickRequestMessageV1' in root || 'SchedulerBatchQueueMessage' in scheduler) process.exit(1);",
    ],
    consumerRoot
  );

  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import * as jobs from '@spottoai/types-package/reporting-jobs'; import root from '@spottoai/types-package'; const id = await jobs.deriveReportJobIdentity({ instant: '2026-09-28T03:15:42.123Z', reportType: 'sdm', subscriptionIds: ['6B1C1F0E-3F2A-4E5B-9C8D-0A1B2C3D4E5F'] }); if (id.jobId !== '9999998209434657876-sdm-7cc9a991cbd7375c' || typeof jobs.parseReportJobRowV1 !== 'function' || 'buildReportJobRowV1' in root || 'REPORTS_QUEUE_NAME' in jobs || 'REPORT_JOBS_TABLE' in jobs) process.exit(1);",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '-e',
      "const jobs = require('@spottoai/types-package/reporting-jobs'); let storageResolved = true; try { require.resolve('@spottoai/types-package/reporting-storage'); } catch { storageResolved = false; } jobs.deriveReportJobIdentity({ instant: '2026-09-28T03:15:42.123Z', reportType: 'sdm', subscriptionIds: ['6B1C1F0E-3F2A-4E5B-9C8D-0A1B2C3D4E5F'] }).then(id => { if (id.jobId !== '9999998209434657876-sdm-7cc9a991cbd7375c' || storageResolved) process.exit(1); });",
    ],
    consumerRoot
  );

  for (const moduleMode of ['esm', 'cjs']) {
    const imports =
      moduleMode === 'esm'
        ? "import * as jobs from '@spottoai/types-package/reporting-jobs'; import * as scheduler from '@spottoai/types-package/scheduler'; import root from '@spottoai/types-package';"
        : "const jobs = require('@spottoai/types-package/reporting-jobs'); const scheduler = require('@spottoai/types-package/scheduler'); const root = require('@spottoai/types-package');";
    const checks =
      "const spec = {schemaVersion:1,reportType:'sdm',scope:{cloudAccountIds:['ca-1'],subscriptionIds:['6b1c1f0e-3f2a-4e5b-9c8d-0a1b2c3d4e5f']},period:{kind:'previous-calendar-month'},configuration:{layout:'spotto-layout',cloudIqServiceProfile:{selectedServiceIds:[]}}}; const definition = {definitionType:'report-generation',name:'Report',timezone:'UTC',timing:{triggerType:'recurring',cadence:'monthly',dayOfMonth:'last',localTime:'09:00'},report:spec,initialMode:'active'}; if (!scheduler.isScheduleWriteRequest(definition) || !root.isReportGenerationScheduleWriteRequest(definition) || typeof jobs.validateReportJobUpdateV1 !== 'function' || typeof jobs.buildReportJobProjectionV1 !== 'function' || 'validateReportJobUpdateV1' in root) process.exit(1); jobs.buildReportJobAdmissionFingerprintV1({schemaVersion:1,report:spec}).then(hash => { if (!/^[0-9a-f]{64}$/.test(hash)) process.exit(1); });";
    run(process.execPath, [...(moduleMode === 'esm' ? ['--input-type=module'] : []), '-e', imports + checks], consumerRoot);
    const companyContextExports = `
for (const name of ['COMPANY_CONTEXT_SCHEMA_VERSION', 'COMPANY_MEMORY_SCHEMA_VERSION', 'COMPANY_MEETING_SCHEMA_VERSION', 'COMPANY_MEMORY_FEATURE_KEY', 'COMPANY_MEMORY_PERMISSION_KEYS']) {
  if (!Object.prototype.hasOwnProperty.call(root, name)) throw new Error('Packed company context export missing: ' + name);
}
`;
    run(process.execPath, [...(moduleMode === 'esm' ? ['--input-type=module'] : []), '-e', imports + companyContextExports], consumerRoot);
    const coverageChecks = `
const coverage = {state:'complete',timeWindow:{start:'2026-10-01T00:00:00.000Z',end:'2026-10-17T23:59:59.999Z'},expectedRegions:['ap-southeast-2'],gaps:[],gapCount:0,gapsTruncated:false};
if (typeof root.isActivityLogCollectionCoverage !== 'function') throw new Error('Packed public activity coverage validator export is missing');
if (!root.isActivityLogCollectionCoverage(coverage) || root.isActivityLogCollectionCoverage({...coverage,gapCount:1})) throw new Error('Packed public activity coverage validator accepts inconsistent source proof');
`;
    run(process.execPath, [...(moduleMode === 'esm' ? ['--input-type=module'] : []), '-e', imports + coverageChecks], consumerRoot);
  }
  run(
    process.execPath,
    [
      '-e',
      "const assert = require('node:assert/strict'); const fixture = require('./resource-artifact-usage.json'); const checks = (root, narrow) => { assert.equal(root.RESOURCE_ARTIFACT_USAGE_SCHEMA_VERSION, 1); assert.equal(narrow.RESOURCE_ARTIFACT_USAGE_SCHEMA_VERSION, 1); assert.deepEqual(narrow.validateResourceArtifactUsageManifest(fixture.manifest, fixture.binding), []); assert.deepEqual(root.validateResourceArtifactUsageIndex(fixture.index, fixture.binding), []); assert.deepEqual(narrow.validateResourceArtifactDetailPage(fixture.page, {...fixture.binding, artifactId:fixture.summary.id, section:'findings',page:0}), []); assert.ok(narrow.validateResourceArtifactUsageManifest({...fixture.manifest,companyId:'other'},fixture.binding).length); }; checks(require('@spottoai/types-package'),require('@spottoai/types-package/common/resource-artifact-usage')); const graph=require('./resource-artifact-usage-graph.json'); assert.equal(require('@spottoai/types-package').validateResourceGraphArtifact(graph,{provider:'azure'}),graph);",
    ],
    consumerRoot
  );
  run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      "import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import * as root from '@spottoai/types-package'; import * as narrow from '@spottoai/types-package/common/resource-artifact-usage'; const fixture=JSON.parse(readFileSync('./resource-artifact-usage.json','utf8')); assert.equal(root.RESOURCE_ARTIFACT_USAGE_SCHEMA_VERSION,1); assert.equal(narrow.RESOURCE_ARTIFACT_USAGE_SCHEMA_VERSION,1); assert.deepEqual(narrow.validateResourceArtifactUsageManifest(fixture.manifest,fixture.binding),[]); assert.deepEqual(root.validateResourceArtifactUsageIndex(fixture.index,fixture.binding),[]); assert.deepEqual(narrow.validateResourceArtifactDetailPage(fixture.page,{...fixture.binding,artifactId:fixture.summary.id,section:'findings',page:0}),[]); assert.ok(narrow.validateResourceArtifactUsageManifest({...fixture.manifest,companyId:'other'},fixture.binding).length); const graph=JSON.parse(readFileSync('./resource-artifact-usage-graph.json','utf8')); assert.equal(root.validateResourceGraphArtifact(graph,{provider:'azure'}),graph);",
    ],
    consumerRoot
  );
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      'resource-artifact-usage.consumer.ts',
    ],
    consumerRoot
  );
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      'microsoft365-license-usage.consumer.ts',
      'microsoft365-licensing-content.consumer.ts',
      'microsoft365-applications.consumer.ts',
    ],
    consumerRoot
  );
  for (const moduleMode of ['esm', 'cjs']) {
    const imports = moduleMode === 'esm' ? "import * as root from '@spottoai/types-package';" : "const root = require('@spottoai/types-package');";
    const checks =
      "const usage = {status:'unknown',lastActivityDate:null,platforms:null,mailbox:null,oneDrive:null,copilotLastActivityDate:null}; if (typeof root.isMicrosoft365LicenseSummaryView !== 'function' || typeof root.isMicrosoft365LicenseAccountsView !== 'function' || root.MICROSOFT_365_LICENSE_ACCOUNT_ROW_LIMIT !== 5000 || !root.isMicrosoft365AccountUsage(usage) || root.isMicrosoft365AccountUsage({...usage,status:['active']}) || !root.MICROSOFT_365_LICENSE_SOURCES.includes('officeActiveUserCounts') || !root.isMicrosoft365UsageDate('2026-10-13') || root.isMicrosoft365UsageDate('2026-02-30')) process.exit(1);";
    run(process.execPath, [...(moduleMode === 'esm' ? ['--input-type=module'] : []), '-e', imports + checks], consumerRoot);
  }
  for (const moduleMode of ['esm', 'cjs']) {
    const imports =
      moduleMode === 'esm'
        ? "import * as assessments from '@spottoai/types-package/framework-assessments';"
        : "const assessments = require('@spottoai/types-package/framework-assessments');";
    const checks =
      "const scope = assessments.parseAssessmentNativeScope({providerName:'azure',scopeType:'subscription',scopeId:'sub-1'}); if(scope.scopeId!=='sub-1'||typeof assessments.parseScopeScanManifest!=='function'||typeof assessments.parseScopeScanRawFinding!=='function'||typeof assessments.parseAssessmentAccess!=='function'||assessments.parseLegacyFrameworkCatalogue!==undefined||assessments.FRAMEWORK_ASSESSMENT_LIMITS.pageDecodedBytes!==1048576) process.exit(1); let rejected=false; try { assessments.parseAssessmentNativeScope({...scope,companyId:'foreign'}); } catch { rejected=true; } if(!rejected) process.exit(1);";
    run(process.execPath, [...(moduleMode === 'esm' ? ['--input-type=module'] : []), '-e', imports + checks], consumerRoot);
  }
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      'framework-assessments.consumer.ts',
      'company-context.consumer.ts',
    ],
    consumerRoot
  );
  run(
    tscCommand,
    [
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'ES2020',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      'framework-assessments.consumer.ts',
    ],
    consumerRoot
  );
  process.stdout.write(
    'Packed Node 24 ESM/CommonJS root/AWS/Portfolio/narrow scheduler/reporting jobs/framework assessments/company context consumer fixtures verified.\n'
  );
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}
