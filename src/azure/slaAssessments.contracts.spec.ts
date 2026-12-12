import {
  SLA_ASSESSMENTS_PORTAL_FILE,
  SLA_ASSESSMENTS_SCHEMA_VERSION,
  SLA_ASSESSMENTS_SOURCE,
  toSlaAvailabilitySummary,
  type SlaAssessmentsProjection,
  type SlaAvailabilitySummary,
} from './slaAssessments';
import { isSlaAssessmentsProjection } from './slaAssessmentsValidation';
import type { RelationshipSnapshotEdge, RelationshipSnapshotNode } from './relationships';
import type { AvailabilityModelInput, AvailabilityModelWithComposites } from '../company/availabilityModels';
import { validateAvailabilityModelInput } from '../company/availabilityModelsValidation';
import { ProviderName } from '../common/provider';

const subscriptionId = '11111111-2222-4333-8444-555555555555';
const rg = `/subscriptions/${subscriptionId}/resourcegroups/rg-fixture`;
const vmA = `${rg}/providers/microsoft.compute/virtualmachines/vm-a`;
const vmB = `${rg}/providers/microsoft.compute/virtualmachines/vm-b`;

const projection: SlaAssessmentsProjection = {
  schemaVersion: SLA_ASSESSMENTS_SCHEMA_VERSION,
  source: SLA_ASSESSMENTS_SOURCE,
  subscriptionId,
  generatedAt: '2026-12-12T01:00:00.000Z',
  catalogue: { edition: 'December 2026', documentSha256: 'a'.repeat(64) },
  summary: {
    assessed: 2,
    byStatus: { qualified: 0, 'group-dependent': 2, 'no-financial-sla': 0, unknown: 0, unmapped: 0 },
    unassessedTypes: [{ resourceType: 'microsoft.network/networkinterfaces', count: 2 }],
  },
  assessments: [vmA, vmB].map(resourceId => ({
    resourceId,
    resourceType: 'microsoft.compute/virtualmachines',
    serviceId: 'virtual-machines',
    status: 'group-dependent' as const,
    percent: 99.9,
    offerKey: 'virtual-machines/single/premium',
    measures: 'Virtual machine connectivity',
    facts: [{ key: 'diskType', value: 'Premium SSD', source: { resourceId, path: 'properties.storageProfile.osDisk' } }],
    ownOffer: { offerKey: 'virtual-machines/single/premium', percent: 99.9 },
    redundancySetId: 'zones:rg-fixture/vm',
    upgradePath: {
      offerKey: 'virtual-machines/zones',
      percent: 99.99,
      unmet: [{ key: 'zoneCount', operator: 'gte' as const, value: 2, actual: [1] }],
    },
  })),
  redundancySets: [{ id: 'zones:rg-fixture/vm', kind: 'zones', memberIds: [vmA, vmB] }],
  issues: [],
};

const summary: SlaAvailabilitySummary = toSlaAvailabilitySummary(projection.assessments[0], projection.redundancySets);
const node: RelationshipSnapshotNode = { id: vmA, kind: 'resource', data: { name: 'vm-a' }, availability: summary };
const edge: RelationshipSnapshotEdge = {
  id: 'e1',
  from: vmA,
  to: vmB,
  kind: 'depends_on',
  relationshipTypes: ['network'],
  confidence: 1,
  evidence: [],
  availabilityImpact: { type: 'runtime' },
};

const model: AvailabilityModelInput = {
  name: 'Customer portal',
  paths: [
    {
      pathId: 'p1',
      name: 'Sign in',
      steps: [
        { kind: 'resource', stepId: 's1', member: { providerName: ProviderName.Azure, scopeId: subscriptionId, resourceId: vmA } },
        {
          kind: 'redundancyGroup',
          stepId: 's2',
          name: 'Web tier',
          basis: 'stated',
          members: [vmA, vmB].map(resourceId => ({ providerName: ProviderName.Azure, scopeId: subscriptionId, resourceId })),
        },
        { kind: 'external', stepId: 's3', name: 'Payment gateway', percent: 99.95, sourceNote: 'Contract schedule 2' },
      ],
    },
  ],
};

const read: Pick<AvailabilityModelWithComposites, 'composites'> = {
  composites: [
    {
      pathId: 'p1',
      percent: 99.8,
      complete: true,
      allowedDowntimeMinutesPerMonth: 87.6,
      steps: [{ stepId: 's3', kind: 'external', percent: 99.95 }],
      gapStepIds: [],
      assessmentGenerations: [{ providerName: ProviderName.Azure, scopeId: subscriptionId, generatedAt: projection.generatedAt }],
    },
  ],
};

const portalFile: string = SLA_ASSESSMENTS_PORTAL_FILE;
const valid: boolean = isSlaAssessmentsProjection(projection) && validateAvailabilityModelInput(model).length === 0;
void [portalFile, valid, node, edge, read];
