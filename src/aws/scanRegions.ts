/**
 * Commercial AWS regions offered by the scan-region setting. Account enablement
 * and access to individual services are determined by AWS at runtime.
 * @see https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions.html
 */
export const AWS_SCAN_REGION_NAMES = Object.freeze({
  'af-south-1': 'Africa (Cape Town)',
  'ap-east-1': 'Asia Pacific (Hong Kong)',
  'ap-east-2': 'Asia Pacific (Taipei)',
  'ap-northeast-1': 'Asia Pacific (Tokyo)',
  'ap-northeast-2': 'Asia Pacific (Seoul)',
  'ap-northeast-3': 'Asia Pacific (Osaka)',
  'ap-south-1': 'Asia Pacific (Mumbai)',
  'ap-south-2': 'Asia Pacific (Hyderabad)',
  'ap-southeast-1': 'Asia Pacific (Singapore)',
  'ap-southeast-2': 'Asia Pacific (Sydney)',
  'ap-southeast-3': 'Asia Pacific (Jakarta)',
  'ap-southeast-4': 'Asia Pacific (Melbourne)',
  'ap-southeast-5': 'Asia Pacific (Malaysia)',
  'ap-southeast-6': 'Asia Pacific (New Zealand)',
  'ap-southeast-7': 'Asia Pacific (Thailand)',
  'ca-central-1': 'Canada (Central)',
  'ca-west-1': 'Canada West (Calgary)',
  'eu-central-1': 'Europe (Frankfurt)',
  'eu-central-2': 'Europe (Zurich)',
  'eu-north-1': 'Europe (Stockholm)',
  'eu-south-1': 'Europe (Milan)',
  'eu-south-2': 'Europe (Spain)',
  'eu-west-1': 'Europe (Ireland)',
  'eu-west-2': 'Europe (London)',
  'eu-west-3': 'Europe (Paris)',
  'il-central-1': 'Israel (Tel Aviv)',
  'me-central-1': 'Middle East (UAE)',
  'me-south-1': 'Middle East (Bahrain)',
  'mx-central-1': 'Mexico (Central)',
  'sa-east-1': 'South America (São Paulo)',
  'us-east-1': 'US East (N. Virginia)',
  'us-east-2': 'US East (Ohio)',
  'us-west-1': 'US West (N. California)',
  'us-west-2': 'US West (Oregon)',
});

export type AwsScanRegionId = keyof typeof AWS_SCAN_REGION_NAMES;
export type AwsScanRegionSelection = readonly [AwsScanRegionId, ...AwsScanRegionId[]];
export type AwsScanRegionMode = 'automatic' | 'selected';

export function isAwsScanRegionId(value: unknown): value is AwsScanRegionId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(AWS_SCAN_REGION_NAMES, value);
}

/** Returns a sorted copy of a valid selection. An invalid selection returns undefined. */
export function normalizeAwsScanRegionSelection(value: unknown): AwsScanRegionSelection | undefined {
  if (!Array.isArray(value)) return undefined;

  const regionIds = new Set<AwsScanRegionId>();
  for (const region of value) {
    if (!isAwsScanRegionId(region) || regionIds.has(region)) return undefined;
    regionIds.add(region);
  }

  const [first, ...remaining] = [...regionIds].sort();
  return first === undefined ? undefined : [first, ...remaining];
}

/** A public regional coverage reason. An access denial can apply to a single check. */
export interface AwsScanRegionCoverageIssue {
  region: string;
  reason: 'configured-exclusion' | 'provider-disabled' | 'access-denied' | 'outside-effective-scope' | 'enablement-unknown' | 'source-unavailable';
  checkId?: string;
}

interface AwsScanRegionCoverageDetails {
  issues: readonly AwsScanRegionCoverageIssue[];
  /** The projection omitted some issue details to bound its size. */
  issuesTruncated?: boolean;
}

/**
 * Scope and observed coverage for one account projection. Provider-reported
 * region IDs remain open strings so Automatic can include newly enabled regions.
 */
export type AwsScanRegionCoverage = AwsScanRegionCoverageDetails &
  (
    | {
        configuredMode: AwsScanRegionMode;
        scopeStatus: 'resolved';
        effectiveRegions: readonly [string, ...string[]];
        /** Effective regions with qualified evidence for this projection. */
        coveredRegions: readonly string[];
      }
    | {
        configuredMode: AwsScanRegionMode;
        scopeStatus: 'no-effective-regions';
        effectiveRegions: readonly [];
        coveredRegions: readonly [];
      }
    | {
        configuredMode?: AwsScanRegionMode;
        scopeStatus: 'unresolved';
        reason: 'enablement-unavailable' | 'policy-unavailable';
        effectiveRegions?: never;
        coveredRegions?: never;
      }
  );
