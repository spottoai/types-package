/**
 * A company's security contacts, emailed about its domains, sign-in rules and refused sign-ins.
 * See core specs/alerts/security-notifications/security-notifications.md.
 */

/** Most security contacts one company can list. */
export const SECURITY_CONTACT_LIMIT = 5;

/** Longest address and local part accepted (RFC 5321 limits). */
const MAX_EMAIL_LENGTH = 254;
const MAX_LOCAL_PART_LENGTH = 64;

// A dot-atom local part (no leading, trailing or repeated dots) and a dotted domain of letters, digits and hyphens.
const LOCAL_PART_PATTERN = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const DOMAIN_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** Body of `PUT /companies/{companyId}/security-contacts`. */
export interface UpdateSecurityContactsRequest {
  securityContacts: string[];
}

/** An address trimmed and lowercased, or `undefined` when it is not a valid email. */
export function normalizeSecurityContactEmail(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized.length === 0 || normalized.length > MAX_EMAIL_LENGTH) return undefined;
  const at = normalized.lastIndexOf('@');
  if (at <= 0) return undefined;
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  if (local.length > MAX_LOCAL_PART_LENGTH || !LOCAL_PART_PATTERN.test(local)) return undefined;
  return DOMAIN_PATTERN.test(domain) ? normalized : undefined;
}

/**
 * A contact list normalized and de-duplicated in its original order, or `undefined` when it is not an array,
 * holds an invalid address, or has more than `SECURITY_CONTACT_LIMIT` distinct addresses. An empty list is valid.
 */
export function normalizeSecurityContacts(values: unknown): string[] | undefined {
  if (!Array.isArray(values)) return undefined;
  const result: string[] = [];
  for (const value of values) {
    const email = normalizeSecurityContactEmail(value);
    if (!email) return undefined;
    if (!result.includes(email)) result.push(email);
  }
  return result.length <= SECURITY_CONTACT_LIMIT ? result : undefined;
}
