import type {
  MonitoringReportEvidenceBinding,
  MonitoringReportFinding,
  MonitoringReportObservedCoverage,
  MonitoringReportRouting,
  MonitoringReportSeverity,
  MonitoringReportTarget,
  MonitoringReportUnobservedCoverage,
  MonitoringReportWindow,
} from './contracts';

export const MONITORING_REPORT_DETAIL_SCHEMA_VERSION = 1 as const;
export const MONITORING_REPORT_DETAIL_LIMITS = {
  pagesPerSection: 128,
  rowsPerPage: 500,
  /** Enforced by the artifact reader before parsing an index or page. */
  maxDecodedBytes: 1024 * 1024,
} as const;

export interface MonitoringReportDetailBinding extends MonitoringReportEvidenceBinding {
  window: MonitoringReportWindow;
}

interface MonitoringReportDetailArtifact extends MonitoringReportDetailBinding {
  schemaVersion: typeof MONITORING_REPORT_DETAIL_SCHEMA_VERSION;
}

interface MonitoringReportDetailPageCount {
  rowCount: number;
}

interface MonitoringReportFiringPageCount extends MonitoringReportDetailPageCount {
  firedCount: number;
}

export type MonitoringReportDetailActivityIndex =
  | {
      coverage: MonitoringReportUnobservedCoverage;
      firedCount?: never;
      ungroupedFireCount?: never;
      omittedFireCount?: never;
      shortLivedThresholdSeconds?: never;
      pages?: never;
    }
  | {
      coverage: MonitoringReportObservedCoverage & { observedWindow: MonitoringReportWindow };
      /** All observed firings in the requested window, including ungrouped and omitted firings. */
      firedCount: number;
      /** Firings without a resolved rule or reported target. */
      ungroupedFireCount: number;
      /** Firings with a rule and reported target whose rows exceeded the publication budget. */
      omittedFireCount: number;
      shortLivedThresholdSeconds: number;
      pages: MonitoringReportFiringPageCount[];
    };

/** Index for the optional companion to a single immutable monitoring report generation. */
export interface MonitoringReportDetailIndex extends MonitoringReportDetailArtifact {
  findings: {
    /** All assessed findings represented by the summary, including publication omissions. */
    totalCount: number;
    omittedCount: number;
    /** Array positions identify the zero-based findings pages in this generation. */
    pages: MonitoringReportDetailPageCount[];
  };
  /** Array positions in observed activity identify the zero-based activity pages. */
  activity: MonitoringReportDetailActivityIndex;
}

export type MonitoringReportDetailTarget = Pick<MonitoringReportTarget, 'kind' | 'id'>;

/** One assessed condition and target, with the states required for coverage and routing counts. */
export interface MonitoringReportDetailFindingRow extends Pick<MonitoringReportFinding, 'conditionId' | 'criticality' | 'environment' | 'rule'> {
  target: MonitoringReportDetailTarget;
  routing: Pick<MonitoringReportRouting, 'state' | 'delivery'>;
}

export type MonitoringReportDetailCaller =
  | {
      kind: 'user' | 'service-principal' | 'managed-identity';
      /** Legacy keyed pseudonym. Caller kind is independently publishable. */
      actorId?: string;
    }
  | { kind: 'unknown' | 'unclassified' | 'not-applicable'; actorId?: never };

export const MONITORING_REPORT_MAX_CALLERS = 100;

/** Authorized caller lookup for one Administrative rule and target in a report run. */
export interface MonitoringReportCallersResponse {
  firedCount: number;
  unresolvedFireCount: number;
  omittedCallerCount: number;
  callers: {
    caller: string;
    label: string;
    kind: Exclude<MonitoringReportDetailCaller['kind'], 'unknown' | 'not-applicable'>;
    firedCount: number;
  }[];
}

/** One mutually exclusive count bucket across the supported firing filters. */
export interface MonitoringReportDetailFiringRow {
  ruleId: string;
  /** Target reported by the alert instance. For workspace log alerts this can be the workspace. */
  target: MonitoringReportDetailTarget & {
    /** Display-safe target label. The target ID remains the filter and grouping key. */
    label?: string;
  };
  /** Report target ID for the affected resource when independently established from alert context. */
  affectedResourceId?: string;
  /** Environment of the evidenced workload. A workspace environment alone cannot classify a firing. */
  environment: MonitoringReportFinding['environment'];
  caller: MonitoringReportDetailCaller;
  utcDate: string;
  severity: MonitoringReportSeverity;
  firstFiredAtUtc: string;
  lastFiredAtUtc: string;
  firedCount: number;
  knownDurationCount: number;
  shortLivedCount: number;
}

export type MonitoringReportDetailPage = MonitoringReportDetailArtifact & {
  pageIndex: number;
} & ({ section: 'findings'; rows: MonitoringReportDetailFindingRow[] } | { section: 'activity'; rows: MonitoringReportDetailFiringRow[] });
