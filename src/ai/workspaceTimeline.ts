/** Bounds for a server-built alert and change timeline in chat. */
export const AI_CHAT_WORKSPACE_TIMELINE_LIMITS = { items: 40 } as const;

export const AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS = ['alert', 'change', 'health'] as const;
export type AIChatWorkspaceTimelineItemKind = (typeof AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS)[number];

/** Server-computed emphasis; the client maps it to theme tokens and never reads a color from the wire. */
export const AI_CHAT_WORKSPACE_TIMELINE_TONES = ['neutral', 'info', 'warning', 'critical', 'success'] as const;
export type AIChatWorkspaceTimelineTone = (typeof AI_CHAT_WORKSPACE_TIMELINE_TONES)[number];

export interface AIChatWorkspaceTimelineItem {
  /** Opaque identity local to this artifact; never a storage or resource identifier. */
  id: string;
  kind: AIChatWorkspaceTimelineItemKind;
  /** ISO 8601 UTC instant the item is placed at: alert start, latest change event or Service Health impact start. */
  occurredAt: string;
  /** Alert rule, Activity Log operation or Service Health event title. */
  title: string;
  /** The resource or target the item concerns, when known. */
  subject?: string;
  /** Azure resource type (`provider/type`) parsed from a resource ID, used only to choose an icon. */
  resourceType?: string;
  /** Who made a change, as Azure reported it. */
  actor?: string;
  resourceGroup?: string;
  /** Short status label, for example `Succeeded`, `Failed`, `Fired`, `Active` or `Resolved`. */
  status?: string;
  /** Alert severity label, for example `Sev 2`. */
  severity?: string;
  /** One short supporting line, for example affected services and regions. */
  detail?: string;
  tone: AIChatWorkspaceTimelineTone;
}

export interface AIChatWorkspaceTimelinePayload {
  /** Newest first. */
  items: AIChatWorkspaceTimelineItem[];
  /** Read window across the sources, when every source reported one. */
  windowStart?: string;
  windowEnd?: string;
  /** Items each source returned before the timeline cap; at least the shown items of that kind. */
  counts: Record<AIChatWorkspaceTimelineItemKind, number>;
  omittedItemCount: number;
  /** A source had more data than it read, or a Space kept only part of a capped source list. A scan fallback is `alertsFromScan`. */
  sourceTruncated: boolean;
  /** The alert read used the last scan instead of Azure. */
  alertsFromScan?: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean => Object.keys(value).every(key => allowed.includes(key));
// Wire labels must be single-line plain text.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[<>\u0000-\u001f\u007f]/;
const isText = (value: unknown, maximum: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= maximum && !CONTROL_CHARACTERS.test(value);
const isOptionalText = (value: unknown, maximum: number): boolean => value === undefined || isText(value, maximum);
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const isInstant = (value: unknown): value is string => typeof value === 'string' && ISO_UTC.test(value) && Number.isFinite(Date.parse(value));

const ITEM_KEYS = [
  'id',
  'kind',
  'occurredAt',
  'title',
  'subject',
  'resourceType',
  'actor',
  'resourceGroup',
  'status',
  'severity',
  'detail',
  'tone',
] as const;

const isItem = (value: unknown): value is AIChatWorkspaceTimelineItem =>
  isRecord(value) &&
  hasOnlyKeys(value, ITEM_KEYS) &&
  typeof value.id === 'string' &&
  /^i\d{1,3}$/.test(value.id) &&
  (AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS as readonly unknown[]).includes(value.kind) &&
  isInstant(value.occurredAt) &&
  isText(value.title, 200) &&
  isOptionalText(value.subject, 200) &&
  (value.resourceType === undefined || (typeof value.resourceType === 'string' && /^[A-Za-z0-9.]+\/[A-Za-z0-9/.-]{1,150}$/.test(value.resourceType))) &&
  isOptionalText(value.actor, 256) &&
  isOptionalText(value.resourceGroup, 90) &&
  isOptionalText(value.status, 40) &&
  isOptionalText(value.severity, 20) &&
  isOptionalText(value.detail, 240) &&
  (AI_CHAT_WORKSPACE_TIMELINE_TONES as readonly unknown[]).includes(value.tone);

/**
 * Strict wire validation shared by API and Portal: bounded plain-text items in newest-first order, opaque unique IDs,
 * per-kind totals that cover the shown items, and no links, styles or model-authored configuration.
 */
export const isAIChatWorkspaceTimelinePayload = (value: unknown): value is AIChatWorkspaceTimelinePayload => {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ['items', 'windowStart', 'windowEnd', 'counts', 'omittedItemCount', 'sourceTruncated', 'alertsFromScan']) ||
    !Array.isArray(value.items) ||
    value.items.length < 1 ||
    value.items.length > AI_CHAT_WORKSPACE_TIMELINE_LIMITS.items ||
    !isRecord(value.counts) ||
    !hasOnlyKeys(value.counts, AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS) ||
    !AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS.every(kind => isCount((value.counts as Record<string, unknown>)[kind])) ||
    !isCount(value.omittedItemCount) ||
    typeof value.sourceTruncated !== 'boolean' ||
    (value.alertsFromScan !== undefined && typeof value.alertsFromScan !== 'boolean') ||
    (value.windowStart === undefined) !== (value.windowEnd === undefined) ||
    (value.windowStart !== undefined && (!isInstant(value.windowStart) || !isInstant(value.windowEnd) || Date.parse(value.windowStart) > Date.parse(value.windowEnd as string)))
  )
    return false;
  const counts = value.counts as Record<AIChatWorkspaceTimelineItemKind, number>;
  const shown: Record<AIChatWorkspaceTimelineItemKind, number> = { alert: 0, change: 0, health: 0 };
  const ids = new Set<string>();
  let previous = Number.POSITIVE_INFINITY;
  for (const item of value.items) {
    if (!isItem(item) || ids.has(item.id)) return false;
    const at = Date.parse(item.occurredAt);
    if (at > previous) return false;
    previous = at;
    ids.add(item.id);
    shown[item.kind] += 1;
  }
  const total = AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS.reduce((sum, kind) => sum + counts[kind], 0);
  return (
    AI_CHAT_WORKSPACE_TIMELINE_ITEM_KINDS.every(kind => counts[kind] >= shown[kind]) && total === value.items.length + value.omittedItemCount
  );
};
