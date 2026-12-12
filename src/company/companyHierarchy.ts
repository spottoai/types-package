import type { ProviderName } from '../common/provider';
import type { Company } from './company';

export type CompanyClassification = 'customer' | 'container';

export type CompanyHierarchyMoveReasonCode =
  | 'self'
  | 'descendant_cycle'
  | 'outside_root_tree'
  | 'outside_admin_scope'
  | 'max_depth_exceeded'
  | 'subtree_too_large'
  | 'sibling_name_conflict'
  | 'not_found'
  | 'global_admin_required'
  | 'invalid_parent';

export type CompanyHierarchyRebuildViolationCode =
  | 'orphan_parent'
  | 'cycle'
  | 'max_depth_exceeded'
  | 'sibling_name_conflict'
  | 'missing_metadata'
  | 'tree_stale';

export interface CompanyHierarchyMetadata {
  rootCompanyId?: string;
}

export type CompanyWithHierarchy = Company & CompanyHierarchyMetadata;

export interface CompanyHierarchyMoveRequest {
  newParentCompanyId: string;
}

export interface CompanyHierarchyMoveResponse {
  companyId: string;
  companyName: string;
  oldParentCompanyId?: string;
  newParentCompanyId: string;
  rootCompanyId: string;
  affectedCompanyCount: number;
}

export interface CompanyHierarchyClassificationUpdateRequest {
  classification: CompanyClassification;
}

export interface CompanyHierarchyClassificationUpdateResponse {
  companyId: string;
  rootCompanyId: string;
  classification: CompanyClassification;
}

export interface CompanyHierarchyTreeDocument {
  builtAt: string;
  root: CompanyHierarchyTreeNode;
}

export type CompanyHierarchyResponse = CompanyHierarchyTreeDocument;

export interface CompanyHierarchyTreeNode {
  companyId: string;
  companyName: string;
  classification: CompanyClassification;
  children: CompanyHierarchyTreeNode[];
}

export interface CompanyHierarchyRebuildReport {
  dryRun: boolean;
  repaired: boolean;
  companiesScanned: number;
  companiesUpdated: number;
  treesWritten: number;
  violations: CompanyHierarchyRebuildViolation[];
}

export interface CompanyHierarchyRebuildViolation {
  code: CompanyHierarchyRebuildViolationCode;
  companyId?: string;
  relatedCompanyId?: string;
  message: string;
}

/** Most companies one cloud summary request may name. */
export const COMPANY_HIERARCHY_CLOUD_SUMMARY_MAX_COMPANY_IDS = 500;

/** A cloud provider a company has at least one cloud account for. */
export type CompanyHierarchyCloudProvider = `${ProviderName}`;

/**
 * Body of `POST /companies/{companyId}/hierarchy/cloud-summary`: which providers each named company has cloud accounts
 * for. Every company must be in the caller's visible hierarchy for the path company; one outside it rejects the request.
 * One to {@link COMPANY_HIERARCHY_CLOUD_SUMMARY_MAX_COMPANY_IDS} unique ids.
 */
export interface CompanyHierarchyCloudSummaryRequest {
  companyIds: string[];
}

/**
 * One company's answer. `fulfilled` lists the providers it has cloud accounts for, once each, Azure before AWS; an empty
 * list means none. Accounts for other providers are not reported. `forbidden` means the caller may see the company in the
 * hierarchy but not its cloud accounts, and says nothing else about it. `failed` means its accounts could not be read.
 */
export type CompanyHierarchyCloudSummaryItem =
  | { companyId: string; status: 'fulfilled'; providers: CompanyHierarchyCloudProvider[] }
  | { companyId: string; status: 'forbidden' }
  | { companyId: string; status: 'failed' };

/** One item per requested company, in request order. */
export interface CompanyHierarchyCloudSummaryResponse {
  items: CompanyHierarchyCloudSummaryItem[];
}
