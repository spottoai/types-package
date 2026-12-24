import { SESSION_REVOKED_CODE } from '../index';
import type { CompanyUser, RevokeSessionsResponse, SessionRevocationReason, SessionRevokedErrorBody, UserCompany } from '../index';

const response: RevokeSessionsResponse = { revokedAt: '2026-12-24T00:00:00.000Z', cognitoSignOut: 'ok' };

const refusal: SessionRevokedErrorBody = { error: 'Your session was ended. Sign in again.', properties: { code: SESSION_REVOKED_CODE } };

const reason: SessionRevocationReason = 'reported';

// Table rows return the marker as text; both membership types are optional so existing rows stay valid.
const companyUserMarker: Pick<CompanyUser, 'sessionsRevokedAt'> = { sessionsRevokedAt: response.revokedAt };
const userCompanyMarker: Pick<UserCompany, 'sessionsRevokedAt'> = { sessionsRevokedAt: new Date(response.revokedAt) };
const neverRevoked: Pick<CompanyUser, 'sessionsRevokedAt'> & Pick<UserCompany, 'sessionsRevokedAt'> = {};

// @ts-expect-error unknown reason
const badReason: SessionRevocationReason = 'other';

// @ts-expect-error another 401 is not an ended session
const badRefusal: SessionRevokedErrorBody = { error: 'Unauthorized', properties: { code: 'tokenExpired' } };

// @ts-expect-error unknown Cognito outcome
const badResponse: RevokeSessionsResponse = { revokedAt: response.revokedAt, cognitoSignOut: 'skipped' };

void [response, refusal, reason, companyUserMarker, userCompanyMarker, neverRevoked, badReason, badRefusal, badResponse];
