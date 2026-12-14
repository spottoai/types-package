import { ENVIRONMENT_CONTRACT_LIMITS_V1 } from './contracts.js';

export const SHA256_PATTERN = /^[a-f0-9]{64}$/u;
export const ENVIRONMENT_RUN_ID_PATTERN = /^[A-Za-z0-9._-]+$/u;
export const DECIMAL_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d+)?$/u;
export const CURRENCY_PATTERN = /^[A-Z]{3}$/u;
export const PROTOTYPE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export const hasControlCharacter = (value: string): boolean => {
  for (const character of value) {
    const codePoint = character.codePointAt(0) as number;
    if (codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f)) return true;
  }
  return false;
};

export const isRecord = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

export const hasExactKeys = (value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []): boolean => {
  const allowed = new Set([...required, ...optional]);
  const keys = Object.keys(value);
  return required.every(key => Object.prototype.hasOwnProperty.call(value, key)) && keys.every(key => allowed.has(key) && !PROTOTYPE_KEYS.has(key));
};

const scalarLength = (value: string): number | null => {
  let count = 0;
  for (let index = 0; index < value.length; index += 1) {
    const codeUnit = value.charCodeAt(index);
    if (codeUnit >= 0xd800 && codeUnit <= 0xdbff) {
      const trailing = value.charCodeAt(index + 1);
      if (!(trailing >= 0xdc00 && trailing <= 0xdfff)) return null;
      index += 1;
    } else if (codeUnit >= 0xdc00 && codeUnit <= 0xdfff) {
      return null;
    }
    count += 1;
  }
  return count;
};

export const isBoundedString = (value: unknown, maximumScalars: number, options: { trimmed?: boolean; controls?: boolean } = {}): value is string => {
  if (typeof value !== 'string') return false;
  if (options.trimmed && (value.length === 0 || value.trim() !== value)) return false;
  if (options.controls && hasControlCharacter(value)) return false;
  const length = scalarLength(value);
  return length !== null && length <= maximumScalars;
};

export const isCustomerString = (value: unknown): value is string =>
  isBoundedString(value, ENVIRONMENT_CONTRACT_LIMITS_V1.customerStringScalars, { controls: true });

export const isSafeLabel = (value: unknown): value is string =>
  isBoundedString(value, ENVIRONMENT_CONTRACT_LIMITS_V1.safeLabelScalars, { trimmed: true, controls: true });

export const isScopeIdentifier = (value: unknown): value is string =>
  isBoundedString(value, ENVIRONMENT_CONTRACT_LIMITS_V1.scopeIdentifierScalars, { trimmed: true, controls: true });

export const isSourceIdentity = (value: unknown): value is string =>
  isBoundedString(value, ENVIRONMENT_CONTRACT_LIMITS_V1.sourceIdentityScalars, { trimmed: true, controls: true });

export const isNonNegativeInteger = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

export const isCanonicalUtcTimestamp = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value)) return false;
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString() === value;
};

export const utf8ByteLength = (value: string): number => {
  let bytes = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0) as number;
    if (codePoint <= 0x7f) bytes += 1;
    else if (codePoint <= 0x7ff) bytes += 2;
    else if (codePoint <= 0xffff) bytes += 3;
    else bytes += 4;
  }
  return bytes;
};

/** `maxListItems` lets a contract with its own list limit (capability facts) validate longer lists; every other caller keeps the bounded default. */
export const hasSafeContainerShape = (
  value: unknown,
  depth = 0,
  seen = new Set<object>(),
  requireJsonArrays = false,
  maxListItems: number = ENVIRONMENT_CONTRACT_LIMITS_V1.boundedListItems
): boolean => {
  if (depth > ENVIRONMENT_CONTRACT_LIMITS_V1.validatedContainerDepth) return false;
  if (typeof value !== 'object' || value === null) return true;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    // Sparse/custom arrays change shape during JSON serialization. AWS envelopes
    // require a stable round-trip; existing Azure callers retain their policy.
    const keys = requireJsonArrays ? Object.keys(value) : [];
    const valid =
      value.length <= maxListItems &&
      (!requireJsonArrays ||
        (Object.getPrototypeOf(value) === Array.prototype && keys.length === value.length && keys.every((key, index) => key === String(index)))) &&
      value.every(item => hasSafeContainerShape(item, depth + 1, seen, requireJsonArrays, maxListItems));
    seen.delete(value);
    return valid;
  }
  if (!isRecord(value)) return false;
  const valid = Object.keys(value).every(
    key => !PROTOTYPE_KEYS.has(key) && hasSafeContainerShape(value[key], depth + 1, seen, requireJsonArrays, maxListItems)
  );
  seen.delete(value);
  return valid;
};
