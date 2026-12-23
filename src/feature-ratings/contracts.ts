import type { EnvironmentSourceBindingV1 } from '../environment/contracts';
import type { RecommendationBaseScores } from '../azure/recommendations';

/**
 * Feature ratings: a 0-100 rating per portal area per cloud scope, with a band, an
 * evidence sentence and a trend. Rules are evaluated by the shared platform
 * evaluator; this module holds only the shared contract values and shapes.
 */
export const FEATURE_RATING_SCHEMA_VERSION = 1 as const;

/** Rated bands, best first. */
export const FEATURE_RATING_BANDS = ['good', 'needs-attention', 'act-now'] as const;
export type FeatureRatingBand = (typeof FEATURE_RATING_BANDS)[number];

/** Inclusive score range of each rated band. */
export const FEATURE_RATING_BAND_RANGES: Readonly<Record<FeatureRatingBand, Readonly<{ min: number; max: number }>>> = {
  good: { min: 80, max: 100 },
  'needs-attention': { min: 50, max: 79 },
  'act-now': { min: 0, max: 49 },
};

/** Score given by a proven-problem outcome. */
export const FEATURE_RATING_PROVEN_PROBLEM_SCORE = 40 as const;

/**
 * Not-rated reasons in precedence order: where one reason must represent several,
 * the earliest wins.
 */
export const FEATURE_RATING_NOT_RATED_REASONS = [
  'failed',
  'unavailable',
  'stale',
  'partial',
  'incomplete',
  'not-collected',
  'unsupported',
  'too-few',
  'not-applicable',
] as const;
export type FeatureRatingNotRatedReason = (typeof FEATURE_RATING_NOT_RATED_REASONS)[number];

export const FEATURE_RATING_COVERAGE_STATES = [
  'complete',
  'complete-empty',
  'partial',
  'unavailable',
  'failed',
  'not-collected',
  'unsupported',
] as const;
export type FeatureRatingCoverageState = (typeof FEATURE_RATING_COVERAGE_STATES)[number];

export const FEATURE_RATING_METRIC_KINDS = ['ratio', 'count', 'age', 'native-score', 'outcome'] as const;
export type FeatureRatingMetricKind = (typeof FEATURE_RATING_METRIC_KINDS)[number];

export const FEATURE_RATING_EVIDENCE_BINDINGS = ['same-run', 'observed', 'read-time'] as const;
export type FeatureRatingEvidenceBinding = (typeof FEATURE_RATING_EVIDENCE_BINDINGS)[number];

export const FEATURE_RATING_ADJUSTMENTS = ['floor', 'cap', 'proven-problem'] as const;
export type FeatureRatingAdjustment = (typeof FEATURE_RATING_ADJUSTMENTS)[number];

export type FeatureRatingTrend = 'better' | 'steady' | 'worse';

export const FEATURE_RATING_SECTIONS = ['cost', 'cost-and-posture', 'security', 'operations'] as const;
export type FeatureRatingSection = (typeof FEATURE_RATING_SECTIONS)[number];

/** Stable area IDs. Areas not listed here are not on the grid. */
export const FEATURE_RATING_AREA_IDS = [
  'spend',
  'commitments',
  'hybrid-benefit',
  'recommendations',
  'security',
  'perimeter',
  'governance',
  'monitoring',
  'backups',
  'retirement',
  'health',
  'tags',
] as const;
export type FeatureRatingAreaId = (typeof FEATURE_RATING_AREA_IDS)[number];

/** Stable rule IDs; each starts with its area ID. */
export const FEATURE_RATING_RULE_IDS = [
  'spend.budget',
  'spend.movement',
  'spend.new-resources',
  'commitments.utilization',
  'commitments.coverage',
  'commitments.expiry',
  'hybrid-benefit.applied',
  'recommendations.high-priority',
  'security.secure-score',
  'security.patching',
  'perimeter.management-exposure',
  'perimeter.ingress-protection',
  'governance.findings',
  'governance.regulatory',
  'monitoring.coverage',
  'monitoring.routing',
  'monitoring.service-health',
  'backups.protection',
  'retirement.deadlines',
  'health.availability',
  'health.service-events',
  'tags.presence',
] as const;
export type FeatureRatingRuleId = (typeof FEATURE_RATING_RULE_IDS)[number];

/**
 * Rules rated over the categories each reader may see. The producer stores per-category
 * counts with the result, and readers recompute the rule from the counts they may see.
 */
export const FEATURE_RATING_CATEGORIZED_RULE_IDS = ['recommendations.high-priority'] as const;
export type FeatureRatingCategorizedRuleId = (typeof FEATURE_RATING_CATEGORIZED_RULE_IDS)[number];

/** Each rule's declared evidence binding. Read-time rules are never stored. */
export const FEATURE_RATING_RULE_BINDINGS: Readonly<Record<FeatureRatingRuleId, FeatureRatingEvidenceBinding>> = {
  'spend.budget': 'same-run',
  'spend.movement': 'same-run',
  'spend.new-resources': 'same-run',
  'commitments.utilization': 'same-run',
  'commitments.coverage': 'same-run',
  'commitments.expiry': 'same-run',
  'hybrid-benefit.applied': 'same-run',
  'recommendations.high-priority': 'same-run',
  'security.secure-score': 'same-run',
  'security.patching': 'same-run',
  'perimeter.management-exposure': 'same-run',
  'perimeter.ingress-protection': 'same-run',
  'governance.findings': 'same-run',
  'governance.regulatory': 'same-run',
  'monitoring.coverage': 'same-run',
  'monitoring.routing': 'same-run',
  'monitoring.service-health': 'same-run',
  'backups.protection': 'same-run',
  'retirement.deadlines': 'same-run',
  'health.availability': 'same-run',
  'health.service-events': 'same-run',
  'tags.presence': 'same-run',
};

/**
 * Rules whose evidence depends on a company policy and on topology in other scopes.
 * Admitted inputs, rated results and rated history entries must carry a policy
 * revision and a dependency-scope set (empty when there are none).
 */
export const FEATURE_RATING_PROVENANCE_RULE_IDS = ['monitoring.coverage', 'monitoring.routing', 'monitoring.service-health'] as const;

/** Objective pillars shared with the Spotto Score. */
export type FeatureRatingObjectivePillar = keyof RecommendationBaseScores;

/** Portal pages a rating action can open. The UI maps each to its route. */
export const FEATURE_RATING_TARGET_PAGES = [
  'dashboard',
  'cost-tree',
  'commitments',
  'hybrid-benefit',
  'recommendations',
  'security',
  'perimeter-insights',
  'governance',
  'monitoring-coverage',
  'backups',
  'retirement-tracker',
  'health',
  'resources',
] as const;
export type FeatureRatingTargetPage = (typeof FEATURE_RATING_TARGET_PAGES)[number];

/** Limits that keep stored documents and collector inputs bounded. */
export const FEATURE_RATING_LIMITS = {
  evidenceSentenceChars: 400,
  factKeys: 12,
  factStringChars: 120,
  categoryChars: 64,
  categoriesPerRule: 32,
  outcomeChars: 64,
  revisionChars: 128,
  remediationChars: 240,
  rulesPerArea: 10,
  gridSubscriptions: 20,
  dependencyScopes: 200,
  resultsPerDocument: 200,
  historyEntriesPerMonth: 31 * 200,
  /** Short "what is missing" label for an access source, e.g. "Reservations access". */
  accessLabelChars: 80,
} as const;

/**
 * Reads a cloud provider can refuse (HTTP 401 or 403) that keep a rule from being rated in full.
 * A producer records each source it was denied, so the grid can say "Needs access" and name the
 * fix. The fixed, product-authored fix text for each source lives in the shared rule catalog.
 */
export const FEATURE_RATING_ACCESS_SOURCES = [
  'cost-data',
  'reservations',
  'savings-plans',
  'security-posture',
  'key-vault-metadata',
  'tenant-root-reader',
  'directory-principals',
] as const;
export type FeatureRatingAccessSourceId = (typeof FEATURE_RATING_ACCESS_SOURCES)[number];

/**
 * Evidence carried over from the last successful collection after the current read failed.
 * The rule's values describe the provider as it was at `observedAt`; the catalog decides how
 * long such values may still be rated.
 */
export interface FeatureRatingRetainedEvidence {
  /** When the retained values were last collected successfully. Canonical UTC. */
  observedAt: string;
}

/**
 * The completed view set authority's ordering inputs, as its publisher compares them:
 * portal completion, portal run, plugin completion, plugin run, then publication.
 * Ratings and history writes are fenced with this order, never `completedAt` alone.
 */
export interface FeatureRatingAuthorityOrder {
  portalCompletedAt: string;
  portalRunId: string;
  pluginCompletedAt: string;
  pluginRunId: string;
  publicationId: string;
}

/** The cloud scope a rating describes. Azure subscriptions first; AWS accounts later. */
export interface FeatureRatingScope {
  kind: 'azure-subscription';
  companyId: string;
  cloudAccountId: string;
  subscriptionId: string;
}

/** Other scopes a rule's evidence relied on, recorded before any output bounding. */
export interface FeatureRatingDependencyScopes {
  subscriptionIds: string[];
  /** False when the producer could not establish the full set; the rule is then withheld. */
  complete: boolean;
}

/** Bounded, template-ready facts for the evidence sentence. No resource payloads. */
export type FeatureRatingEvidenceFacts = Record<string, string | number | boolean>;

/**
 * Metric facts a producer records. Producers record facts, never thresholds or bands.
 *
 * - `proportion`: whole items out of an enumerated population. `unknown` counts
 *   enumerated items whose state is not known; they are evaluated as good and as bad.
 * - `quotient`: a measured ratio or density whose numerator can exceed its denominator,
 *   such as forecast spend over budget or weighted recommendations per resource.
 *   `evaluated` is the population the minimum applies to.
 * - `count`, `age`: whole counts and days.
 * - `native-score`: a provider or shared score. `bounds` carries the lower and upper
 *   values when the score is provisional.
 * - `outcome`: a named discrete state.
 */
export type FeatureRatingMetricFacts =
  | { kind: 'proportion'; matching: number; evaluated: number; unknown: number }
  | { kind: 'quotient'; numerator: number; denominator: number; evaluated: number }
  | { kind: 'count'; count: number; evaluated: number; unknown: number }
  | { kind: 'age'; days: number | null; evaluated: number }
  | { kind: 'native-score'; value: number; evaluated: number; bounds?: { lower: number; upper: number } }
  | { kind: 'outcome'; outcome: string };

/**
 * Proof that an input's evidence may be admitted.
 * - `scan`: the input came from the scan whose view set publication is named.
 * - `observation`: the producing evaluation recorded completion for this scope.
 * Read-time inputs carry no receipt.
 */
export type FeatureRatingEvidenceReceipt =
  | { kind: 'scan'; publicationId: string }
  | { kind: 'observation'; evaluationId: string; subscriptionId: string; completedAt: string };

/** One rule's typed input, recorded once per run by the producer that owns its source. */
export interface FeatureRatingRuleInput {
  ruleId: FeatureRatingRuleId;
  /** Present when the rule's inputs are split by category, such as recommendation categories. */
  category?: string;
  coverage: FeatureRatingCoverageState;
  binding: FeatureRatingEvidenceBinding;
  /** Required for `same-run` (scan) and `observed` (observation) inputs; absent for `read-time`. */
  receipt?: FeatureRatingEvidenceReceipt;
  /** Present for `observed` inputs. */
  observedAt?: string;
  /** Absent when coverage makes the rule not rated. */
  metric?: FeatureRatingMetricFacts;
  /** True when coverage is partial and the missing items were never enumerated. */
  missingNotEnumerated?: boolean;
  /** Named proven-problem conditions the facts establish, as declared by the rule. */
  provenProblems?: string[];
  /** Named conditions that apply a declared floor or cap, as declared by the rule. */
  conditions?: string[];
  facts?: FeatureRatingEvidenceFacts;
  /** Revision of any company setting the rule reads, such as monitoring policy. */
  policyRevision?: string;
  /** Earliest expiry of time-bound facts the input relies on. */
  expiresAt?: string;
  dependencyScopes?: FeatureRatingDependencyScopes;
  /**
   * Sources the provider refused to read for this rule. Present only when the refusal left the
   * rule partial or unrated, or when its values are retained from an earlier collection.
   */
  accessDenied?: FeatureRatingAccessSourceId[];
  /** Present when the values come from the last successful collection, not this run. */
  retained?: FeatureRatingRetainedEvidence;
}

interface FeatureRatingRuleResultBase {
  ruleId: FeatureRatingRuleId;
  ruleVersion: number;
  category?: string;
  coverage: FeatureRatingCoverageState;
  binding: FeatureRatingEvidenceBinding;
  observedAt?: string;
  /** Evidence sentence: facts, threshold and any adjustment or partial coverage. No product name. */
  evidence: string;
  facts?: FeatureRatingEvidenceFacts;
  policyRevision?: string;
  expiresAt?: string;
  dependencyScopes?: FeatureRatingDependencyScopes;
  /** Copied from the input when the result is not rated, partial, or rated from retained values. */
  accessDenied?: FeatureRatingAccessSourceId[];
  /** When the rule was rated (or judged stale) from retained values: their collection time. */
  asOf?: string;
}

export interface FeatureRatingRatedRuleResult extends FeatureRatingRuleResultBase {
  status: 'rated';
  score: number;
  band: FeatureRatingBand;
  /** The metric value compared with the anchors; null for outcome rules. */
  metricValue: number | null;
  adjustments: FeatureRatingAdjustment[];
  /** The proven-problem or outcome name that set the score, when one did. */
  outcome?: string;
  /** True when the rule was rated because both unknown-item bounds agreed. */
  boundsAgreed?: boolean;
}

export interface FeatureRatingNotRatedRuleResult extends FeatureRatingRuleResultBase {
  status: 'not-rated';
  reason: FeatureRatingNotRatedReason;
}

export type FeatureRatingRuleResult = FeatureRatingRatedRuleResult | FeatureRatingNotRatedRuleResult;

/** One canonical category's counts for a categorized rule. */
export interface FeatureRatingCategoryCount {
  /** Canonical category name, as the shared category resolver returns it. */
  category: string;
  /** Active, scored items at or above the rule's high-priority score. */
  highPriority: number;
  /** Of `highPriority`, the items at or above the rule's proven-problem score. */
  highScoring: number;
  /** Active items with no score: reported, never counted. */
  unscored: number;
}

/** Per-category counts over one shared population: enough to rate the rule over any subset of categories. */
export interface FeatureRatingCategoryCountSet {
  /** In-scope resources: the shared denominator, whichever categories are counted. */
  evaluated: number;
  /** One entry per category with at least one counted or unscored item. */
  categories: FeatureRatingCategoryCount[];
}

/**
 * A categorized rule's counts, recorded at scan time with its stored result, so readers can
 * rate the rule over only the categories they may see. Terminal coverage carries no counts:
 * `evaluated` is 0 and `categories` is empty.
 */
export interface FeatureRatingCategoryCounts extends FeatureRatingCategoryCountSet {
  ruleId: FeatureRatingCategorizedRuleId;
  coverage: FeatureRatingCoverageState;
  /** The scan whose view set publication the counts came from: the document's own. */
  receipt: { kind: 'scan'; publicationId: string };
}

/**
 * The private rating document for one scope from one evaluation. Written by the
 * provider engine, read only by the API, never served raw.
 */
export interface FeatureRatingDocument {
  schemaVersion: typeof FEATURE_RATING_SCHEMA_VERSION;
  scope: FeatureRatingScope;
  /** The completed view set this evaluation rated. */
  sourceBinding: EnvironmentSourceBindingV1;
  /** Fences writes; its publication is the source binding's. */
  authorityOrder: FeatureRatingAuthorityOrder;
  catalogVersion: number;
  evaluatedAt: string;
  /** Earliest expiry across results, present exactly when a result has one. */
  expiresAt?: string;
  results: FeatureRatingRuleResult[];
  /**
   * Counts for each categorized rule with a stored result, one entry per rule. Readers
   * recompute those rules from the categories they may see; the stored result covers all.
   */
  categoryCounts?: FeatureRatingCategoryCounts[];
}

/** One rule (and category) result for one UTC day. */
export interface FeatureRatingHistoryEntry {
  /** UTC day, YYYY-MM-DD. */
  date: string;
  ruleId: FeatureRatingRuleId;
  category?: string;
  ruleVersion: number;
  status: 'rated' | 'not-rated';
  score?: number;
  band?: FeatureRatingBand;
  reason?: FeatureRatingNotRatedReason;
  coverage: FeatureRatingCoverageState;
  binding: FeatureRatingEvidenceBinding;
  /** The view set authority the entry was evaluated from; the newest per day wins. */
  authorityOrder: FeatureRatingAuthorityOrder;
  /** Its UTC day equals `date`. */
  evaluatedAt: string;
  policyRevision?: string;
  dependencyScopes?: FeatureRatingDependencyScopes;
  /** The result's `asOf`, when it was rated from retained values. Never after `evaluatedAt`. */
  asOf?: string;
  /**
   * Present exactly for a rated categorized rule: the day's counts, so a reader's trend is
   * rebuilt from only the categories they may see.
   */
  categoryCounts?: FeatureRatingCategoryCountSet;
}

/** Monthly rating history file for one scope. */
export interface FeatureRatingHistoryMonth {
  schemaVersion: typeof FEATURE_RATING_SCHEMA_VERSION;
  scope: FeatureRatingScope;
  /** YYYY-MM. */
  month: string;
  entries: FeatureRatingHistoryEntry[];
}

interface FeatureRatingActionTargetBase {
  subscriptionId: string;
  label: string;
  count?: number;
}

/**
 * Where a rating action goes. A query is allowed only where the destination page
 * supports it as a route parameter today; every other page opens scoped to the
 * subscription with no rating-specific query.
 */
export type FeatureRatingActionTarget =
  | (FeatureRatingActionTargetBase & { page: 'commitments'; query?: { commitmentsView: 'renewals' | 'recommendations' } })
  | (FeatureRatingActionTargetBase & { page: 'backups'; query?: { status: 'failed' | 'notProtected' } })
  | (FeatureRatingActionTargetBase & { page: Exclude<FeatureRatingTargetPage, 'commitments' | 'backups'> });

/** A refused read and its fixed, product-authored fix, as the reader sees it. */
export interface FeatureRatingAccessNeed {
  source: FeatureRatingAccessSourceId;
  /** Short label of what is missing, e.g. "Reservations access". */
  missing: string;
  /** One sentence naming what to grant, e.g. "Grant the connector the Reservations Reader role…". */
  fix: string;
}

/** A visible rule as a reader sees it, with its fixed guidance text. */
export interface FeatureRatingRuleView {
  ruleId: FeatureRatingRuleId;
  status: 'rated' | 'not-rated';
  score?: number;
  band?: FeatureRatingBand;
  reason?: FeatureRatingNotRatedReason;
  trend?: FeatureRatingTrend;
  evidence: string;
  /** What the rule checks. */
  checks: string;
  /** Next step for the current band; absent for Good and not-rated. */
  nextStep?: string;
  target: FeatureRatingActionTarget;
  /** True when the rule was recomputed over only the categories the reader may see. */
  visibleCategoriesOnly?: boolean;
  /** When the rule was rated from retained values: their collection time. */
  asOf?: string;
  /** Refused reads that kept this rule partial or unrated, or its values retained, with their fixes. */
  accessNeeded?: FeatureRatingAccessNeed[];
}

export type FeatureRatingCellNote = 'partial' | 'stale' | 'visible-rules-only' | 'objectives-unavailable';

/** The previous comparable area rating behind a trend. */
export interface FeatureRatingTrendComparison {
  trend: FeatureRatingTrend;
  previousDate: string;
  previousBand: FeatureRatingBand;
  previousScore: number;
}

/** One area for one subscription, as the reader may see it. */
export type FeatureRatingAreaCell =
  | {
      areaId: FeatureRatingAreaId;
      state: 'rated';
      score: number;
      band: FeatureRatingBand;
      trend?: FeatureRatingTrendComparison;
      headlineEvidence: string;
      whyItMatters: string;
      /** Shown as "This matters more for your objectives" when true. */
      mattersMoreForObjectives?: boolean;
      rules: FeatureRatingRuleView[];
      notes: FeatureRatingCellNote[];
      /** Weakest rule's target, or the area page when that target is not viewable. */
      action: FeatureRatingActionTarget;
    }
  | {
      areaId: FeatureRatingAreaId;
      state: 'not-rated';
      reason: FeatureRatingNotRatedReason;
      /** Fixed text for the reason: what would let this area be rated. */
      howToRate: string;
      whyItMatters: string;
      rules: FeatureRatingRuleView[];
      notes: FeatureRatingCellNote[];
      action: FeatureRatingActionTarget;
    }
  | {
      areaId: FeatureRatingAreaId;
      /** Gating feature in teaser or promo state: no band, score or evidence. */
      state: 'not-in-plan';
    };

export type FeatureRatingDistribution = Record<FeatureRatingBand | 'not-rated', number>;

export type FeatureRatingObjectivesState = 'applied' | 'default' | 'unavailable' | 'withheld';

export interface FeatureRatingSubscriptionColumn {
  subscriptionId: string;
  name: string;
  cloudAccountId: string;
  evaluatedAt?: string;
  objectives: {
    state: FeatureRatingObjectivesState;
    /** Survey revision used, when objectives were applied. */
    revision?: string;
  };
  summary: {
    distribution: FeatureRatingDistribution;
    actNowCount: number;
    /** Objective-adjusted weighted mean of rated area scores; absent when no area is rated. */
    weightedMean?: number;
    /** Present when no area is rated: the most common reason, by precedence on ties. */
    notRatedReason?: FeatureRatingNotRatedReason;
  };
  cells: FeatureRatingAreaCell[];
}

export interface FeatureRatingAreaRow {
  areaId: FeatureRatingAreaId;
  name: string;
  section: FeatureRatingSection;
  distribution: FeatureRatingDistribution;
}

/** Response of GET /companies/{companyId}/feature-ratings. */
export interface FeatureRatingsCompanyGridResponse {
  schemaVersion: typeof FEATURE_RATING_SCHEMA_VERSION;
  companyId: string;
  generatedAt: string;
  catalogVersion: number;
  /** Subscriptions shown out of the full authorized selection. */
  shownCount: number;
  totalCount: number;
  areas: FeatureRatingAreaRow[];
  subscriptions: FeatureRatingSubscriptionColumn[];
}
