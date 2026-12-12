import type { PortalEntitlementState, PortalFeatureSetOverrideAppliesTo, PortalFeatureSetOverrideDecision, PortalRestrictionSource } from './access';

/**
 * Query for `GET /companies/{companyId}/features/hierarchy`.
 * The API owns the accepted number of keys and rejects keys that are not customer managed.
 */
export interface PortalFeatureSetHierarchyQuery {
  featureSetKeys: string[];
}

/** One audience's evaluated feature-set result at one company. */
export interface PortalFeatureSetHierarchyResult {
  entitlementState: PortalEntitlementState;
  /**
   * Company whose override decided this result. Absent when the catalog default applies.
   * Equal to the row's company when the decision is set there. It may name an ancestor above
   * the requested company that is not listed in `companies`.
   */
  sourceCompanyId?: string;
  restrictionSource?: PortalRestrictionSource;
}

/** Results for one selected feature set at one company. */
export interface PortalFeatureSetHierarchyCell {
  featureSetKey: string;
  /** Users and API keys acting directly as members of the company. */
  localCompanyUsers: PortalFeatureSetHierarchyResult;
  /** Present only when administrators acting from an ancestor company get a different result. */
  delegatedAdmins?: PortalFeatureSetHierarchyResult;
}

/** One company in the requested branch, listed depth first from the requested company. */
export interface PortalFeatureSetHierarchyCompany {
  companyId: string;
  companyName: string;
  /** Absent for the requested company. */
  parentCompanyId?: string;
  /** 0 for the requested company. */
  depth: number;
  /**
   * False when the caller cannot view feature sets at this company. The row keeps the tree
   * readable and carries no results.
   */
  featureSetsVisible: boolean;
  /** One cell per selected feature set, in `featureSetKeys` order. Absent when not visible. */
  results?: PortalFeatureSetHierarchyCell[];
}

/** An ancestor restriction that stops an override from taking effect. */
export interface PortalFeatureSetHierarchyOverrideBlock {
  companyId: string;
  /** The audience for which the override is ignored. */
  appliesTo: PortalFeatureSetOverrideAppliesTo;
}

/** A stored override for a selected feature set at a visible company in the branch. */
export interface PortalFeatureSetHierarchyOverride {
  companyId: string;
  featureSetKey: string;
  decision: PortalFeatureSetOverrideDecision;
  appliesTo: PortalFeatureSetOverrideAppliesTo;
  /** Present when an ancestor restriction makes this override ineffective. */
  blockedBy?: PortalFeatureSetHierarchyOverrideBlock;
}

/** Override count for one customer-managed feature set across the visible branch. */
export interface PortalFeatureSetHierarchyOverrideCount {
  featureSetKey: string;
  overrideCount: number;
}

export interface PortalFeatureSetHierarchyResponse {
  /** The requested company, which is the first entry in `companies`. */
  customerId: string;
  catalogVersion: string;
  /** Selected feature sets, in the order each company's results are listed. */
  featureSetKeys: string[];
  companies: PortalFeatureSetHierarchyCompany[];
  /** Overrides for the selected feature sets only. */
  overrides: PortalFeatureSetHierarchyOverride[];
  /** One entry for every customer-managed feature set, selected or not. */
  overrideCounts: PortalFeatureSetHierarchyOverrideCount[];
}
