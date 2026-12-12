import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const contracts = require('../dist/index.js');
const { isAIChatWorkspaceTimelinePayload: valid, AI_CHAT_WORKSPACE_TIMELINE_LIMITS: limits } = contracts;

const timeline = () => ({
  items: [
    {
      id: 'i0',
      kind: 'alert',
      occurredAt: '2026-12-12T09:50:00Z',
      title: 'CPU above 90%',
      subject: 'vm-app-01',
      resourceType: 'Microsoft.Compute/virtualMachines',
      status: 'Fired',
      severity: 'Sev 2',
      tone: 'warning',
    },
    {
      id: 'i1',
      kind: 'change',
      occurredAt: '2026-12-12T09:42:00Z',
      title: 'Create or Update Network Security Group',
      subject: 'nsg-payments',
      resourceType: 'Microsoft.Network/networkSecurityGroups',
      actor: 'alex@contoso.com',
      resourceGroup: 'rg-payments',
      status: 'Succeeded',
      tone: 'neutral',
    },
    {
      id: 'i2',
      kind: 'health',
      occurredAt: '2026-12-12T08:00:00Z',
      title: 'App Service - Australia East - Mitigated',
      status: 'Resolved',
      detail: 'Service issue · App Service · Australia East',
      tone: 'success',
    },
  ],
  windowStart: '2026-12-12T04:00:00Z',
  windowEnd: '2026-12-12T10:00:00Z',
  counts: { alert: 1, change: 3, health: 1 },
  omittedItemCount: 2,
  sourceTruncated: false,
});

test('timeline capability is snapshot-only and excluded from live recipes', () => {
  assert.deepEqual(
    contracts.AI_CHAT_WORKSPACE_CAPABILITIES.find(c => c.viewId === 'cloud.activity.timeline'),
    { viewId: 'cloud.activity.timeline', version: 1, artifactKind: 'timeline', presentations: ['timeline'], dataModes: ['snapshot'] }
  );
  assert.ok(contracts.AI_CHAT_WORKSPACE_GENERIC_VIEW_IDS.includes('cloud.activity.timeline'));
  assert.deepEqual(limits, { items: 40 });
});
test('a bounded newest-first timeline validates', () => assert.equal(valid(timeline()), true));
test('ESM and CommonJS package exports validate the same timeline', async () => {
  const esm = await import('../dist/esm/entries/root.js');
  assert.equal(esm.isAIChatWorkspaceTimelinePayload(timeline()), true);
});
test('rejects out-of-order, duplicate, unbounded or inconsistent timelines', () => {
  const cases = [
    t => t.items.reverse(),
    t => (t.items[1].id = 'i0'),
    t => (t.items[0].href = 'https://example.com'),
    t => (t.items[0].title = '<b>x</b>'),
    t => (t.items[0].kind = 'deployment'),
    t => (t.items[0].tone = 'red'),
    t => (t.items[0].occurredAt = '12 Dec 2026'),
    t => (t.items[0].resourceType = 'not a type'),
    t => (t.omittedItemCount = 3),
    t => (t.counts.change = 0),
    t => delete t.windowEnd,
    t => (t.items = []),
    t => (t.items = Array.from({ length: 41 }, (_, i) => ({ ...t.items[1], id: `i${i}` }))),
  ];
  for (const mutate of cases) {
    const candidate = timeline();
    mutate(candidate);
    assert.equal(valid(candidate), false, mutate.toString());
  }
});
