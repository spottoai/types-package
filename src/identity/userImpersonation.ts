/**
 * User impersonation: an administrator acts fully as one user of a company they administer.
 *
 * The portal names the target on every request with {@link USER_IMPERSONATION_HEADER}, beside the
 * administrator's own bearer token. The API evaluates the rules on each request; there is no session
 * or token. Records keep the effective user (the target) in their existing actor fields and add
 * {@link ImpersonationAttribution.impersonatedByUserId} for the administrator who was signed in.
 */

/** Request header carrying the target user ID. It is an identifier, not a credential, and grants nothing on its own. */
export const USER_IMPERSONATION_HEADER = 'X-Spotto-Impersonate-User';

/**
 * Safe reason codes for a refused impersonated request. Every code except `impersonation_header_invalid` (400) is
 * returned with 403. A refusal never falls back to serving the request as the administrator, and no code reveals
 * companies, memberships or roles the administrator cannot see.
 */
export const USER_IMPERSONATION_REFUSAL_CODES = [
  'impersonation_not_allowed',
  'impersonation_self',
  'impersonation_target_unavailable',
  'impersonation_target_protected',
  'impersonation_header_invalid',
] as const;

export type UserImpersonationRefusalCode = (typeof USER_IMPERSONATION_REFUSAL_CODES)[number];

const REFUSAL_CODES: ReadonlySet<string> = new Set(USER_IMPERSONATION_REFUSAL_CODES);

export const isUserImpersonationRefusalCode = (value: unknown): value is UserImpersonationRefusalCode =>
  typeof value === 'string' && REFUSAL_CODES.has(value);

/**
 * Attribution for anything written while impersonating: records, audit rows and provider-engine commands.
 * The existing actor fields keep the effective user; this field names the person who was really signed in.
 */
export interface ImpersonationAttribution {
  /**
   * User ID of the administrator who was signed in while acting as the record's actor. Present exactly when the
   * write came from an impersonated request; never written empty or as a placeholder. A user ID, never an email.
   */
  impersonatedByUserId?: string;
}

/** Returned with the current user (`GET /me`) only while the request is impersonated, for the portal banner. */
export interface UserImpersonationContext {
  /** The administrator who is signed in. */
  impersonatedByUserId: string;
  impersonatedByDisplayName: string;
}

/** Why the signed-in administrator may not impersonate a listed user. Never `impersonation_header_invalid`. */
export type UserImpersonationEligibilityReason = Exclude<UserImpersonationRefusalCode, 'impersonation_header_invalid'>;

/** A company named in a refusal. Only ever one the administrator can already see. */
export interface UserImpersonationEligibilityCompany {
  companyId: string;
  companyName: string;
}

/**
 * Why, for this user in particular, so the portal can say it plainly. It never names a company or role the
 * administrator cannot already see; counts are safe to show.
 */
export interface UserImpersonationRefusalDetail {
  /** `impersonation_not_allowed`: how many of the user's companies the rules looked at. */
  companyCount?: number;
  /** `impersonation_not_allowed`: how many of those do not let this administrator impersonate. */
  blockedCompanyCount?: number;
  /** `impersonation_not_allowed`: the blocking companies the administrator can see (possibly fewer than the count). */
  visibleBlockedCompanies?: UserImpersonationEligibilityCompany[];
  /** `impersonation_target_unavailable`: the access the administrator cannot give, when they can see its company. */
  ungrantableRole?: { roleName: string; company: UserImpersonationEligibilityCompany };
}

/** Whether impersonating one user would be accepted now, decided by the same rules as an impersonated request. */
export type UserImpersonationEligibility =
  | { allowed: true }
  | { allowed: false; reason: UserImpersonationEligibilityReason; detail?: UserImpersonationRefusalDetail };

/** `POST /companies/{companyId}/users/impersonation-eligibility`: the users a Users page shows, in one request. */
export interface UserImpersonationEligibilityRequest {
  users: Array<{ userId: string; email: string }>;
}

export interface UserImpersonationEligibilityResponse {
  /** Keyed by user ID, as sent (trimmed and lowercased). */
  users: Record<string, UserImpersonationEligibility>;
}
