// Runtime checks for domain sign-in rules, domain verification and security contacts.
// Specs: core specs/access/identity/{sign-in-policy,domain-membership}, core specs/alerts/security-notifications.
// Synthetic identifiers only.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPANY_DOMAIN_OWNER_ROW_KEY,
  DOMAIN_SIGN_IN_TENANT_LIMIT,
  SECURITY_CONTACT_LIMIT,
  createDomainVerificationTickMessage,
  isCompanyDomainStatus,
  isDomainVerificationTickMessage,
  isSignInMethod,
  isSignInMethodPolicy,
  isSignInRefusalCode,
  normalizeEntraTenantId,
  normalizeEntraTenantIds,
  normalizeSecurityContactEmail,
  normalizeSecurityContacts,
} from '../dist/index.js';

const tenant = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

test('tenant ids are trimmed, lowercased and must be GUIDs', () => {
  assert.equal(normalizeEntraTenantId(' B8772488-A9B4-4FAE-88D1-ED7B073E9E5A '), 'b8772488-a9b4-4fae-88d1-ed7b073e9e5a');
  for (const value of ['', 'not-a-guid', '{00000000-0000-4000-8000-000000000001}', 42, null, undefined]) {
    assert.equal(normalizeEntraTenantId(value), undefined, String(value));
  }
});

test('tenant lists are de-duplicated, keep order and enforce the limit', () => {
  assert.deepEqual(normalizeEntraTenantIds([tenant(2), tenant(1), tenant(2).toUpperCase()]), [tenant(2), tenant(1)]);
  assert.deepEqual(normalizeEntraTenantIds([]), []);
  assert.equal(normalizeEntraTenantIds([tenant(1), 'bad']), undefined);
  assert.equal(normalizeEntraTenantIds('not-an-array'), undefined);
  const atLimit = Array.from({ length: DOMAIN_SIGN_IN_TENANT_LIMIT }, (_, i) => tenant(i));
  assert.equal(normalizeEntraTenantIds(atLimit)?.length, DOMAIN_SIGN_IN_TENANT_LIMIT);
  assert.equal(normalizeEntraTenantIds([...atLimit, tenant(99)]), undefined);
  assert.equal(normalizeEntraTenantIds([...atLimit, atLimit[0]])?.length, DOMAIN_SIGN_IN_TENANT_LIMIT);
});

test('sign-in enums accept only known values', () => {
  assert.ok(isSignInMethod('password') && isSignInMethod('microsoft'));
  assert.ok(!isSignInMethod('google'));
  assert.ok(isSignInMethodPolicy('any') && isSignInMethodPolicy('microsoftOnly'));
  assert.ok(!isSignInMethodPolicy('MicrosoftOnly'));
  for (const code of ['signInMethodNotAllowed', 'entraTenantNotAllowed', 'signInCheckUnavailable']) {
    assert.ok(isSignInRefusalCode(code), code);
  }
  assert.ok(!isSignInRefusalCode('blocked'));
  assert.ok(isCompanyDomainStatus('unverified') && isCompanyDomainStatus('verified'));
  assert.ok(!isCompanyDomainStatus('pending'));
  assert.equal(COMPANY_DOMAIN_OWNER_ROW_KEY, '~owner');
});

test('domain verification tick round-trips and rejects malformed messages', () => {
  const tick = createDomainVerificationTickMessage(new Date('2026-12-21T01:00:00.000Z'));
  assert.deepEqual(tick, { entity: 'company-domains', action: 'verify-pending', tickAtUtc: '2026-12-21T01:00:00.000Z' });
  assert.ok(isDomainVerificationTickMessage(tick));
  assert.ok(isDomainVerificationTickMessage({ ...tick, tickAtUtc: '2026-12-21T01:00:00Z' }));
  for (const bad of [
    null,
    [],
    'tick',
    { ...tick, entity: 'companies' },
    { ...tick, action: 'verify' },
    { ...tick, tickAtUtc: '2026-12-21' },
    { ...tick, tickAtUtc: '2026-13-45T01:00:00.000Z' },
    { ...tick, tickAtUtc: '2026-02-30T00:00:00.000Z' },
    { ...tick, tickAtUtc: '2026-12-21T24:00:00.000Z' },
    { ...tick, tickAtUtc: 1 },
  ]) {
    assert.ok(!isDomainVerificationTickMessage(bad), JSON.stringify(bad));
  }
});

test('security contact emails are trimmed, lowercased and validated', () => {
  assert.equal(normalizeSecurityContactEmail('  Security@Example.COM '), 'security@example.com');
  assert.equal(normalizeSecurityContactEmail('sec+alerts@sub.example.co.nz'), 'sec+alerts@sub.example.co.nz');
  assert.equal(normalizeSecurityContactEmail(`${'a'.repeat(64)}@example.com`), `${'a'.repeat(64)}@example.com`);
  for (const value of [
    '',
    'security',
    'security@',
    '@example.com',
    'a b@example.com',
    'a@example',
    'a@@example.com',
    'a@-example.com',
    'ops..alerts@example.com',
    '.ops@example.com',
    'ops.@example.com',
    `${'a'.repeat(65)}@example.com`,
    7,
  ]) {
    assert.equal(normalizeSecurityContactEmail(value), undefined, String(value));
  }
  assert.equal(normalizeSecurityContactEmail(`${'a'.repeat(250)}@example.com`), undefined);
});

test('security contact lists are de-duplicated and limited', () => {
  assert.deepEqual(normalizeSecurityContacts(['b@example.com', 'A@example.com', 'a@example.com']), ['b@example.com', 'a@example.com']);
  assert.deepEqual(normalizeSecurityContacts([]), []);
  assert.equal(normalizeSecurityContacts(['ok@example.com', 'bad']), undefined);
  assert.equal(normalizeSecurityContacts({}), undefined);
  const atLimit = Array.from({ length: SECURITY_CONTACT_LIMIT }, (_, i) => `c${i}@example.com`);
  assert.equal(normalizeSecurityContacts(atLimit)?.length, SECURITY_CONTACT_LIMIT);
  assert.equal(normalizeSecurityContacts([...atLimit, 'extra@example.com']), undefined);
});
