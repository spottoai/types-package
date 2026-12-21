/**
 * Domain sign-in rules and the session claims that carry their outcome.
 * See core specs/access/identity/sign-in-policy/sign-in-policy.md.
 */

/** How the session signed in, as resolved by `/claims` from the Cognito event. */
export const SIGN_IN_METHODS = ['password', 'microsoft'] as const;
export type SignInMethod = (typeof SIGN_IN_METHODS)[number];

/** Which sign-in methods a domain allows. A missing value reads as `any`. */
export const SIGN_IN_METHOD_POLICIES = ['any', 'microsoftOnly'] as const;
export type SignInMethodPolicy = (typeof SIGN_IN_METHOD_POLICIES)[number];

/** Why a session was refused. Carried as the `sir` claim and in the API's `403` body. */
export const SIGN_IN_REFUSAL_CODES = ['signInMethodNotAllowed', 'entraTenantNotAllowed', 'signInCheckUnavailable'] as const;
export type SignInRefusalCode = (typeof SIGN_IN_REFUSAL_CODES)[number];

/** Most Microsoft Entra tenants one domain can allow. */
export const DOMAIN_SIGN_IN_TENANT_LIMIT = 20;

/** The sign-in rules of one claimed domain, as the API returns them. */
export interface DomainSignInPolicy {
  allowedSignInMethods: SignInMethodPolicy;
  /** Lowercased tenant GUIDs. Required (non-empty) when `allowedSignInMethods` is `microsoftOnly`. */
  allowedEntraTenantIds: string[];
  /** ISO time of the last save; absent when no rules were ever saved. */
  updatedAt?: string;
  updatedBy?: string;
}

/** Body of `PUT /companies/{companyId}/domains/{domain}/sign-in-policy`. */
export interface UpdateDomainSignInPolicyRequest {
  allowedSignInMethods: SignInMethodPolicy;
  allowedEntraTenantIds: string[];
  /** The `updatedAt` the editor loaded, or `null` when none was saved. A mismatch returns `409`. */
  expectedUpdatedAt: string | null;
}

/** Sign-in claims `/claims` adds to the tokens. `sir` is set only for a refused session. */
export interface SessionSignInClaims {
  sim?: SignInMethod;
  tid?: string;
  sir?: SignInRefusalCode;
}

/** Body of the API's `403` for a refused session. Detect it by status and `properties.code`, never by `error`. */
export interface SignInRefusedErrorBody {
  error: string;
  properties: { code: SignInRefusalCode };
}

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isSignInMethod(value: unknown): value is SignInMethod {
  return typeof value === 'string' && (SIGN_IN_METHODS as readonly string[]).includes(value);
}

export function isSignInMethodPolicy(value: unknown): value is SignInMethodPolicy {
  return typeof value === 'string' && (SIGN_IN_METHOD_POLICIES as readonly string[]).includes(value);
}

export function isSignInRefusalCode(value: unknown): value is SignInRefusalCode {
  return typeof value === 'string' && (SIGN_IN_REFUSAL_CODES as readonly string[]).includes(value);
}

/** A tenant GUID trimmed and lowercased, or `undefined` when the value is not a GUID. */
export function normalizeEntraTenantId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLowerCase();
  return GUID_PATTERN.test(normalized) ? normalized : undefined;
}

/**
 * A tenant list normalized and de-duplicated in its original order, or `undefined` when it is not an array,
 * holds a value that is not a GUID, or has more than `DOMAIN_SIGN_IN_TENANT_LIMIT` distinct tenants.
 */
export function normalizeEntraTenantIds(values: unknown): string[] | undefined {
  if (!Array.isArray(values)) return undefined;
  const result: string[] = [];
  for (const value of values) {
    const tenantId = normalizeEntraTenantId(value);
    if (!tenantId) return undefined;
    if (!result.includes(tenantId)) result.push(tenantId);
  }
  return result.length <= DOMAIN_SIGN_IN_TENANT_LIMIT ? result : undefined;
}
