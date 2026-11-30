import type { CompanyContextActor } from './companyContext';
import type { CompanyMemoryProposal, CompanyMemoryReview } from './companyMemory';
import type { SpaceAzureSubscription, SpaceTagSelection } from './spaces';

export const ESTATE_ONTOLOGY_SCHEMA_VERSION = 1 as const;

/** Matches any listed Azure tag or Spotto tag-rule value inside the selected subscriptions. */
export interface EstateOntologyAzureTagMembershipRuleV1 {
  kind: 'azure-tag';
  subscriptions: readonly [SpaceAzureSubscription, ...SpaceAzureSubscription[]];
  tags: readonly [SpaceTagSelection, ...SpaceTagSelection[]];
}

/** An immutable revision of the ontology fields attached to a Company Memory Area. */
export interface EstateOntologyWorkloadRevisionV1 {
  areaId: string;
  revisionId: string;
  type: 'Workload';
  /** An omitted rule leaves the workload available as documentation. */
  membershipRule?: EstateOntologyAzureTagMembershipRuleV1;
  createdAt: string;
  createdBy: CompanyContextActor;
  review: CompanyMemoryProposal['review'] | CompanyMemoryReview;
}

/** Company-scoped persisted definition. Area names, aliases and assertions are read from Company Memory. */
export interface EstateOntologyDocumentV1 {
  schemaVersion: typeof ESTATE_ONTOLOGY_SCHEMA_VERSION;
  /** Version of the Spotto-owned vocabulary used by this document. */
  coreVersion: string;
  companyId: string;
  revisionId: string;
  workloadRevisions: readonly EstateOntologyWorkloadRevisionV1[];
}

/** The eligible workload definition and Area revision used by a read. */
export interface EstateOntologyWorkloadBindingV1 {
  companyId: string;
  areaId: string;
  areaRevisionId: string;
  ontologyRevisionId: string;
  workloadRevisionId: string;
}

export interface EstateOntologyInventoryGenerationV1 extends SpaceAzureSubscription {
  generationId: string;
  /** Present when tag evidence comes from a separate generation. */
  tagEvidenceGenerationId?: string;
}

export interface EstateOntologyMembershipBindingV1 extends EstateOntologyWorkloadBindingV1 {
  /** Opaque fingerprint of the effective selectors and their definition revisions, including tag rules and named scopes. */
  selectorRevision: string;
  /** Exact generations used within the authorized view. */
  sourceGenerations: readonly [EstateOntologyInventoryGenerationV1, ...EstateOntologyInventoryGenerationV1[]];
}

export interface EstateOntologyAzureMemberV1 extends SpaceAzureSubscription {
  /** Canonical Azure resource identity within the subscription. */
  resourceId: string;
}

/** Coverage of the requested authorized view. Partial reason codes are safe to disclose. */
export type EstateOntologyMembershipCoverageV1 = { status: 'complete' } | { status: 'partial'; reasonCodes: readonly [string, ...string[]] };

/** Caller-authorized membership. Only a resolved result can supply members to cloud reads. */
export type EstateOntologyMembershipResultV1 =
  | { status: 'noSelection'; binding: EstateOntologyWorkloadBindingV1; members?: never; coverage?: never }
  | { status: 'unavailable'; reasonCode: string; binding?: never; members?: never; coverage?: never }
  | { status: 'resolvedEmpty'; binding: EstateOntologyMembershipBindingV1; coverage: { status: 'complete' }; members: readonly [] }
  | {
      status: 'resolved';
      binding: EstateOntologyMembershipBindingV1;
      coverage: EstateOntologyMembershipCoverageV1;
      members: readonly [EstateOntologyAzureMemberV1, ...EstateOntologyAzureMemberV1[]];
    };
