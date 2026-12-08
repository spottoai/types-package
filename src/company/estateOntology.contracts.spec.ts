import {
  ESTATE_ONTOLOGY_SCHEMA_VERSION,
  ProviderName,
  type EstateOntologyDocumentV1,
  type EstateOntologyMembershipResultV1,
  type EstateOntologyWorkloadRevisionV1,
  type SpaceDetail,
  type SpaceSelectionUpdateRequest,
} from '../index';

const subscription = { providerName: ProviderName.Azure, providerScopeId: 'sub-1' } as const;
const proposal = {
  areaId: 'scanners',
  revisionId: 'workload-proposal-1',
  type: 'Workload',
  membershipRule: { kind: 'azure-tag', subscriptions: [subscription], tags: [{ key: 'app', value: 'scanners' }] },
  createdAt: '2026-12-01T00:00:00Z',
  createdBy: { kind: 'user', userId: 'manager' },
  review: { state: 'proposed' },
} satisfies EstateOntologyWorkloadRevisionV1;

const revision = {
  ...proposal,
  revisionId: 'workload-1',
  review: { state: 'active', reviewedAt: '2026-12-01T01:00:00Z', reviewedBy: { kind: 'user', userId: 'reviewer' } },
} satisfies EstateOntologyWorkloadRevisionV1;

const document = {
  schemaVersion: ESTATE_ONTOLOGY_SCHEMA_VERSION,
  coreVersion: '1',
  companyId: 'company-1',
  revisionId: 'ontology-1',
  workloadRevisions: [revision],
} satisfies EstateOntologyDocumentV1;

const resource = { ...subscription, resourceId: '/subscriptions/sub-1/resourceGroups/rg-1/providers/Microsoft.Sql/servers/sql-1' };
const workload = {
  companyId: document.companyId,
  areaId: revision.areaId,
  areaRevisionId: 'area-2',
  ontologyRevisionId: document.revisionId,
  workloadRevisionId: revision.revisionId,
};
const binding = {
  ...workload,
  selectorRevision: 'selector-3',
  sourceGenerations: [{ ...subscription, generationId: 'inventory-1' }],
} as const;

const resolved = { status: 'resolved', binding, coverage: { status: 'complete' }, members: [resource] } satisfies EstateOntologyMembershipResultV1;
const partialCoverage = { status: 'partial', reasonCodes: ['ontology.inventory_partial'] } as const;
const resolvedPartial = { ...resolved, coverage: partialCoverage } satisfies EstateOntologyMembershipResultV1;
const resolvedEmpty = { ...resolved, status: 'resolvedEmpty', members: [] } satisfies EstateOntologyMembershipResultV1;
const noSelection = { status: 'noSelection', binding: workload } satisfies EstateOntologyMembershipResultV1;
const unavailable = { status: 'unavailable', reasonCode: 'ontology.inventory_unavailable' } satisfies EstateOntologyMembershipResultV1;

const legacySpace = {
  id: 'space-1',
  name: 'Scanners',
  areaId: revision.areaId,
  updatedAt: '2026-12-01T00:00:00Z',
  status: 'active',
  revision: 1,
  references: [],
  cloudEvidence: 'referencesOnly',
} satisfies SpaceDetail;
const selectWorkload = {
  revision: legacySpace.revision,
  resourceSource: { kind: 'workload', areaId: revision.areaId },
} satisfies SpaceSelectionUpdateRequest;
const selectIndependently = { revision: legacySpace.revision, resourceSource: { kind: 'independent' } } satisfies SpaceSelectionUpdateRequest;

// @ts-expect-error an active workload revision requires reviewer attribution.
const unreviewedWorkload: EstateOntologyWorkloadRevisionV1 = { ...revision, review: { state: 'active' } };
// @ts-expect-error an empty tag predicate cannot broaden a workload to a whole subscription.
const unboundedWorkload: EstateOntologyWorkloadRevisionV1 = { ...revision, membershipRule: { ...revision.membershipRule, tags: [] } };
// @ts-expect-error a resolved result has at least one member.
const falseResolved: EstateOntologyMembershipResultV1 = { ...resolved, members: [] };
// @ts-expect-error a resolved result needs at least one exact inventory generation.
const unboundResolved: EstateOntologyMembershipResultV1 = { ...resolved, binding: { ...binding, sourceGenerations: [] } };
// @ts-expect-error unavailable results cannot return a resource identity.
const unavailableLeak: EstateOntologyMembershipResultV1 = { ...unavailable, members: [resource] };
// @ts-expect-error an unavailable read cannot disclose a workload or scope through a binding.
const unavailableBinding: EstateOntologyMembershipResultV1 = { ...unavailable, binding };
// @ts-expect-error incomplete coverage cannot establish an empty workload.
const partialEmpty: EstateOntologyMembershipResultV1 = { ...resolvedEmpty, coverage: partialCoverage };

void [resolvedPartial, noSelection, selectWorkload, selectIndependently];
void [unreviewedWorkload, unboundedWorkload, falseResolved, unboundResolved, unavailableLeak, unavailableBinding, partialEmpty];
