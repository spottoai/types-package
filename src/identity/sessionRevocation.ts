/**
 * Ending a user's sessions before their tokens expire.
 * See core specs/access/identity/session-revocation/session-revocation.md.
 */

/** Why a user's sessions were ended. */
export const SESSION_REVOCATION_REASONS = ['self', 'admin', 'globalRoleRemoved', 'accessRemoved', 'signInPolicy', 'support', 'reported'] as const;
export type SessionRevocationReason = (typeof SESSION_REVOCATION_REASONS)[number];

/** Tells an ended session apart from any other `401`. */
export const SESSION_REVOKED_CODE = 'sessionRevoked';

/** Body of the API's `401` for an ended session. Detect it by status and `properties.code`, never by `error`. */
export interface SessionRevokedErrorBody {
  error: string;
  properties: { code: typeof SESSION_REVOKED_CODE };
}

/**
 * Whether Cognito also signed the user out. After `failed` or `notConfigured`, sessions that signed in before
 * `revokedAt` are still refused wherever company access is checked, but their refresh tokens keep working.
 */
export type CognitoSignOutOutcome = 'ok' | 'failed' | 'notConfigured';

/** Response of `POST /me/revoke-sessions` and `POST /companies/{companyId}/users/{userId}/revoke-sessions`. */
export interface RevokeSessionsResponse {
  /** ISO time. Sessions that signed in before it are refused. */
  revokedAt: string;
  cognitoSignOut: CognitoSignOutOutcome;
}
