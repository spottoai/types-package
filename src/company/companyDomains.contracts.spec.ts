import type {
  Company,
  CompanyDomainDetail,
  CompanyDomainRecord,
  CompanyDomainVerifyResponse,
  DomainVerificationTickMessage,
  UpdateSecurityContactsRequest,
} from '../index';

const pending: CompanyDomainDetail = {
  domain: 'example.com',
  status: 'unverified',
  verifiable: true,
  verificationRecord: null,
  signInPolicy: { allowedSignInMethods: 'any', allowedEntraTenantIds: [] },
};

const verified: CompanyDomainDetail = {
  domain: 'example.com',
  status: 'verified',
  verifiable: true,
  verificationRecord: {
    type: 'TXT',
    names: ['example.com', '_spotto.example.com'],
    value: 'spotto-verification=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  },
  verifiedAt: '2026-12-21T00:00:00.000Z',
  signInPolicy: { allowedSignInMethods: 'any', allowedEntraTenantIds: [] },
};

const verify: CompanyDomainVerifyResponse = { status: 'unverified', checkedNames: ['example.com'], found: [] };

const row: CompanyDomainRecord = {
  domain: 'example.com',
  customerId: 'company-1',
  status: 'verified',
  tokenIssuedAt: new Date('2026-12-20T00:00:00.000Z'),
  verifiedAt: new Date('2026-12-21T00:00:00.000Z'),
  verifiedBy: 'automatic',
  verificationNoticeSent: false,
  tokenIssuedDefaultRole: 2,
  allowedSignInMethods: 'microsoftOnly',
  allowedEntraTenantIds: '["00000000-0000-4000-8000-000000000001"]',
};

const tick: DomainVerificationTickMessage = {
  entity: 'company-domains',
  action: 'verify-pending',
  tickAtUtc: '2026-12-21T01:00:00.000Z',
};

const contacts: UpdateSecurityContactsRequest = { securityContacts: ['security@example.com'] };
const company: Pick<Company, 'securityContacts'> = { securityContacts: contacts.securityContacts };

// @ts-expect-error unknown domain status
const badStatus: CompanyDomainDetail = { ...pending, status: 'pending' };

// @ts-expect-error timestamps the hourly check filters on must be typed dates, not strings
const stringTimestamp: CompanyDomainRecord = { domain: 'example.com', customerId: 'company-1', tokenIssuedAt: '2026-12-20T00:00:00.000Z' };

// @ts-expect-error wrong tick action
const badTick: DomainVerificationTickMessage = { ...tick, action: 'verify' };

void [pending, verified, verify, row, tick, company, badStatus, stringTimestamp, badTick];
