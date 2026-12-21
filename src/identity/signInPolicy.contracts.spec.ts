import type { DomainSignInPolicy, SessionSignInClaims, SignInRefusedErrorBody, UpdateDomainSignInPolicyRequest } from '../index';

const policy: DomainSignInPolicy = {
  allowedSignInMethods: 'microsoftOnly',
  allowedEntraTenantIds: ['00000000-0000-4000-8000-000000000001'],
  updatedAt: '2026-12-21T00:00:00.000Z',
};

const update: UpdateDomainSignInPolicyRequest = {
  allowedSignInMethods: 'any',
  allowedEntraTenantIds: [],
  expectedUpdatedAt: null,
};

const claims: SessionSignInClaims = { sim: 'microsoft', tid: policy.allowedEntraTenantIds[0], sir: 'entraTenantNotAllowed' };

const refusal: SignInRefusedErrorBody = { error: 'Sign-in refused', properties: { code: 'signInCheckUnavailable' } };

// @ts-expect-error unknown sign-in method policy
const badPolicy: DomainSignInPolicy = { allowedSignInMethods: 'passwordOnly', allowedEntraTenantIds: [] };

// @ts-expect-error unknown refusal code
const badClaims: SessionSignInClaims = { sir: 'blocked' };

void [policy, update, claims, refusal, badPolicy, badClaims];
