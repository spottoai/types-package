/**
 * Company domain claims, their DNS verification and the hourly verification tick.
 * See core specs/access/identity/domain-membership/domain-membership.md.
 */
import type { DomainSignInPolicy, SignInMethodPolicy } from '../identity/signInPolicy';

/** A missing stored status reads as `unverified`. */
export const COMPANY_DOMAIN_STATUSES = ['unverified', 'verified'] as const;
export type CompanyDomainStatus = (typeof COMPANY_DOMAIN_STATUSES)[number];

/** RowKey of the row that names a domain's single verified owner, in the domain's `companydomains` partition. */
export const COMPANY_DOMAIN_OWNER_ROW_KEY = '~owner';

/** `verifiedBy` when the hourly check, not a user, verified the claim. */
export const COMPANY_DOMAIN_AUTOMATIC_VERIFIER = 'automatic';

/** Days after the token is issued during which the hourly check looks at a pending claim. */
export const COMPANY_DOMAIN_AUTOMATIC_CHECK_DAYS = 7;

/** The TXT record a company publishes to prove it owns a domain. */
export interface CompanyDomainVerificationRecord {
  type: 'TXT';
  /** Either name may hold the record: the domain itself or `_spotto.<domain>`. */
  names: string[];
  /** `spotto-verification=<token>` */
  value: string;
}

/** One claimed domain, as `GET /companies/{companyId}/domains` returns it. */
export interface CompanyDomainDetail {
  domain: string;
  status: CompanyDomainStatus;
  /**
   * False when the domain can never be verified, such as a public email provider claimed before verification
   * existed. The Portal then offers only removal.
   */
  verifiable: boolean;
  /** `null` until an authorized user starts verification (domains claimed before verification existed). */
  verificationRecord: CompanyDomainVerificationRecord | null;
  verifiedAt?: string;
  signInPolicy: DomainSignInPolicy;
}

/** Body of `POST /companies/{companyId}/domains`. */
export interface AddCompanyDomainRequest {
  domain: string;
}

/** Response of `POST /companies/{companyId}/domains/{domain}/verify`. */
export interface CompanyDomainVerifyResponse {
  status: CompanyDomainStatus;
  /** The DNS names that were looked up. */
  checkedNames: string[];
  /** The TXT values found at those names, so the Portal can show what was seen. */
  found: string[];
}

/**
 * A claim row in the regional `companydomains` table (PartitionKey `domain`, RowKey `customerId`), shared by the
 * API and the Azure cloud engine. Owner rows (`COMPANY_DOMAIN_OWNER_ROW_KEY`) have only `customerId`.
 */
export interface CompanyDomainRecord {
  domain: string;
  customerId: string;
  status?: CompanyDomainStatus;
  verificationToken?: string;
  /** Must be written as a typed `Edm.DateTime` (a `Date`), never an ISO string, so the hourly check can filter on it. */
  tokenIssuedAt?: Date;
  tokenIssuedBy?: string;
  /** The company's default role when the token was issued. Automatic verification requires it to be unchanged. */
  tokenIssuedDefaultRole?: number;
  createdBy?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  /** Must be written as a typed `Edm.DateTime` (a `Date`), so the notice retry can filter on it. */
  verifiedAt?: Date;
  /** The verifying user's email, or `COMPANY_DOMAIN_AUTOMATIC_VERIFIER`. */
  verifiedBy?: string;
  verificationNoticeSent?: boolean;
  allowedSignInMethods?: SignInMethodPolicy;
  /** JSON array string of lowercased tenant GUIDs. */
  allowedEntraTenantIds?: string;
  signInPolicyUpdatedAt?: Date | string;
  signInPolicyUpdatedBy?: string;
}

export const DOMAIN_VERIFICATION_REQUEST_ENTITY = 'company-domains' as const;
export const DOMAIN_VERIFICATION_REQUEST_ACTION = 'verify-pending' as const;

/** The API's hourly message on `azure-request` that starts the cloud engine's check of pending claims. */
export interface DomainVerificationTickMessage {
  entity: typeof DOMAIN_VERIFICATION_REQUEST_ENTITY;
  action: typeof DOMAIN_VERIFICATION_REQUEST_ACTION;
  /** ISO time of the cron firing. */
  tickAtUtc: string;
}

const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

export function isCompanyDomainStatus(value: unknown): value is CompanyDomainStatus {
  return typeof value === 'string' && (COMPANY_DOMAIN_STATUSES as readonly string[]).includes(value);
}

export function isDomainVerificationTickMessage(value: unknown): value is DomainVerificationTickMessage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const message = value as Record<string, unknown>;
  return (
    message.entity === DOMAIN_VERIFICATION_REQUEST_ENTITY &&
    message.action === DOMAIN_VERIFICATION_REQUEST_ACTION &&
    typeof message.tickAtUtc === 'string' &&
    isValidUtcTimestamp(message.tickAtUtc)
  );
}

/** Rejects calendar overflow such as 30 February, which `Date.parse` would roll into March. */
function isValidUtcTimestamp(value: string): boolean {
  if (!ISO_UTC_PATTERN.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19);
}

export function createDomainVerificationTickMessage(tickAt: Date): DomainVerificationTickMessage {
  return {
    entity: DOMAIN_VERIFICATION_REQUEST_ENTITY,
    action: DOMAIN_VERIFICATION_REQUEST_ACTION,
    tickAtUtc: tickAt.toISOString(),
  };
}
