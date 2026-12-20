/* Lane 17 round 3: incident/human-touch adapters + shadow learning. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeEvents, eventsFromFreezeHeal, eventsFromOpsState,
  eventsFromSpendHalt, regressionByBuild, shadowLearningFeed,
} from '../../prototype/lane17-data/event-adapters.mjs';
import { demoInput, summarizeProgress } from '../../prototype/lane17-data/progress-ledger.mjs';

const NOW = Date.parse('2026-12-20T12:00:00+07:00');

test('freeze-heal history: owner-accepted heals are auto, refused are unresolved', () => {
  const events = eventsFromFreezeHeal({
    history: [
      { at: NOW - 3000, state: 'cast_frozen', idleMs: 45000, action: 'soft', actions: [{ api: 'cast-stall', ok: true }] },
      { at: NOW - 2000, state: 'map_frozen', idleMs: 90000, action: 'scene', result: { ok: false, reason: 'refused' } },
      { at: NOW - 1000, state: 'map_frozen', idleMs: 60000, action: 'skip', reason: 'far_ring_scene_owner' },
      { at: 'bad', state: 'cast_frozen', action: 'soft', actions: [{ ok: true }] },
    ],
  });
  assert.equal(events.length, 3);
  assert.equal(events[0].recoveredBy, 'auto');
  assert.equal(events[0].durationMs, 45000);
  assert.equal(events[1].recoveredBy, 'unresolved');
  assert.equal(events[2].reason, 'skip:far_ring_scene_owner');
});

test('manual freeze-heal trigger counts as human touch + human recovery', () => {
  const events = eventsFromFreezeHeal({
    history: [{ at: NOW, state: 'manual', reason: 'abigail_bam', idleMs: 5000, actions: [{ api: 'cast-stall', ok: true }] }],
  });
  assert.equal(events.filter((e) => e.kind === 'human_touch').length, 1);
  assert.equal(events.find((e) => e.kind === 'incident').recoveredBy, 'human');
});

test('spend halt is an unresolved incident, not yet a human touch', () => {
  const events = eventsFromSpendHalt({ currency: 'ingot', before: 1200, after: 1100, drop: 100, at: NOW });
  assert.equal(events.length, 1);
  assert.equal(events[0].reason, 'spend_halt_ingot');
  assert.equal(events[0].recoveredBy, 'unresolved');
  assert.deepEqual(eventsFromSpendHalt(null), []);
});

test('ops pending update is a human touch, quarantine an incident', () => {
  const events = eventsFromOpsState({ pendingUpdate: { at: NOW }, quarantine: { at: NOW }, at: NOW });
  assert.equal(events.find((e) => e.kind === 'human_touch').reason, 'approve_update_pending');
  assert.equal(events.find((e) => e.kind === 'incident').reason, 'update_quarantined');
  assert.deepEqual(eventsFromOpsState({}), []);
});

test('dedupe removes repeated history reads and sorts by time', () => {
  const status = { history: [{ at: NOW, state: 'cast_frozen', idleMs: 1, action: 'soft', actions: [{ ok: true }] }] };
  const twice = [...eventsFromFreezeHeal(status), ...eventsFromFreezeHeal(status)];
  assert.equal(dedupeEvents(twice).length, 1);
});

test('shadow learning feed applies the lane-14 gate without touching runtime', () => {
  const seen = [];
  const { wouldObserve, skipped } = shadowLearningFeed([
    { at: NOW, kind: 'decision', domain: 'skill', context: 'boss', arm: '1001', outcome: { confirmed: true, reward: 500 } },
    { at: NOW, kind: 'decision', domain: 'skill', arm: '1002', outcome: { confirmed: false, reward: 9 } },
    { at: NOW, kind: 'decision', domain: 'spend', arm: 'bid', outcome: { confirmed: true, reward: 1 } },
    { at: NOW, kind: 'decision', domain: 'event', outcome: { confirmed: true, reward: 1 } },
    { at: NOW, kind: 'incident', reason: 'x' },
  ], (row) => seen.push(row));
  assert.equal(wouldObserve.length, 1);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].confirmed, true);
  assert.deepEqual(skipped, { unconfirmed: 1, outOfDomain: 1, missingArmOrReward: 1 });
});

test('regressionByBuild labels alerts with the build pair', () => {
  const prev = summarizeProgress(demoInput(NOW - 86400000), { now: NOW - 86400000 });
  const worse = JSON.parse(JSON.stringify(prev));
  worse.human.perDay = 5;
  const out = regressionByBuild([
    { build: 'aaa', summary: prev },
    { build: 'bbb', summary: worse },
    { build: 'ccc', summary: worse },
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].fromBuild, 'aaa');
  assert.equal(out[0].toBuild, 'bbb');
  assert.ok(out[0].alerts.some((a) => /chạm tay/.test(a)));
  assert.equal(out[1].alerts.length, 0);
});

test('adapter events feed the ledger end to end', () => {
  const events = dedupeEvents([
    ...eventsFromFreezeHeal({ history: [
      { at: NOW - 3600000, state: 'cast_frozen', idleMs: 30000, action: 'soft', actions: [{ ok: true }] },
      { at: NOW - 1800000, state: 'manual', reason: 'reload', idleMs: 1000, actions: [{ ok: true }] },
    ] }),
    ...eventsFromSpendHalt({ currency: 'xj', at: NOW - 900000 }),
  ]);
  const s = summarizeProgress({
    snapshots: [
      { at: NOW - 86400000, level: 967, exp: 0 },
      { at: NOW, level: 967, exp: 100 },
    ],
    events,
  }, { now: NOW });
  assert.equal(s.recovery.incidents, 3);
  assert.equal(s.recovery.recoveredAuto, 1);
  assert.equal(s.recovery.recoveredHuman, 1);
  assert.equal(s.recovery.unresolved, 1);
  assert.equal(s.human.touches, 1);
});

import {
  buildDigestReport, eventsFromConnectivity, eventsFromLifeSignals, eventsFromReloads,
} from '../../prototype/lane17-data/event-adapters.mjs';

test('life signals: death closed by revive, still-dead stays unresolved', () => {
  const events = eventsFromLifeSignals([
    { at: NOW, isDead: false },
    { at: NOW + 1000, isDead: true },
    { at: NOW + 31000, isDead: false },
    { at: NOW + 40000, isDead: true },
    { at: NOW + 50000, isDead: false, reviveBy: 'human' },
    { at: NOW + 60000, isDead: true },
  ]);
  const incidents = events.filter((e) => e.kind === 'incident');
  assert.equal(incidents.length, 3);
  assert.equal(incidents[0].recoveredBy, 'auto');
  assert.equal(incidents[0].durationMs, 30000);
  assert.equal(incidents[1].recoveredBy, 'human');
  assert.equal(incidents[2].recoveredBy, 'unresolved');
  assert.equal(events.filter((e) => e.kind === 'human_touch').length, 1);
});

test('connectivity: only OPEN->CLOSED counts, reconnect closes it', () => {
  const events = eventsFromConnectivity([
    { at: NOW, readyState: 3 },
    { at: NOW + 1000, readyState: 1 },
    { at: NOW + 2000, readyState: 3 },
    { at: NOW + 22000, readyState: 1 },
    { at: NOW + 30000, readyState: 3 },
  ]);
  assert.equal(events.length, 2);
  assert.equal(events[0].recoveredBy, 'auto');
  assert.equal(events[0].durationMs, 20000);
  assert.equal(events[1].recoveredBy, 'unresolved');
});

test('reloads: human is a touch, bot is self-recovery, unknown is unresolved', () => {
  const events = eventsFromReloads([
    { at: NOW, by: 'human', reason: 'f5_tab' },
    { at: NOW + 1, by: 'bot', reason: 'stall_reload', durationMs: 5000 },
    { at: NOW + 2, reason: 'mystery_reload' },
  ]);
  assert.equal(events[0].kind, 'human_touch');
  assert.equal(events[1].recoveredBy, 'auto');
  assert.equal(events[2].recoveredBy, 'unresolved');
});

test('digest report: notable regressions listed, stable period says so', () => {
  const prev = summarizeProgress(demoInput(NOW - 86400000), { now: NOW - 86400000 });
  const stable = buildDigestReport({ current: prev, previous: prev, label: 'Hôm nay' });
  assert.match(stable, /ổn định/);
  const worse = JSON.parse(JSON.stringify(prev));
  worse.human.perDay = 4;
  worse.warnings = ['Snapshot cuối đã cũ.'];
  const digest = buildDigestReport({ current: worse, previous: prev, label: 'Hôm nay' });
  assert.match(digest, /chạm tay tăng/);
  assert.match(digest, /Snapshot cuối đã cũ/);
  assert.equal(buildDigestReport({}), 'Kỳ này: chưa có dữ liệu.');
});

import { bucketByGameDay, buildTrendDigest, gameDayStart } from '../../prototype/lane17-data/event-adapters.mjs';

test('gameDayStart cuts at 05:00 server time (UTC+7)', () => {
  const beforeReset = Date.parse('2026-12-20T04:59:00+07:00');
  const afterReset = Date.parse('2026-12-20T05:01:00+07:00');
  assert.equal(new Date(gameDayStart(beforeReset)).toISOString(), '2026-12-18T22:00:00.000Z');
  assert.equal(new Date(gameDayStart(afterReset)).toISOString(), '2026-12-19T22:00:00.000Z');
});

test('bucketByGameDay carries opening snapshot across reset, events stay in their day', () => {
  const input = {
    snapshots: [
      { at: Date.parse('2026-12-19T20:00:00+07:00'), level: 967, exp: 0, power: 100 },
      { at: Date.parse('2026-12-20T04:00:00+07:00'), level: 967, exp: 500, power: 110 },
      { at: Date.parse('2026-12-20T20:00:00+07:00'), level: 968, exp: 100, expNeed: 1000, power: 130 },
    ],
    events: [
      { at: Date.parse('2026-12-20T04:30:00+07:00'), kind: 'human_touch', reason: 'f5' },
      { at: Date.parse('2026-12-20T21:00:00+07:00'), kind: 'incident', reason: 'x', recoveredBy: 'auto', durationMs: 1000 },
    ],
  };
  const buckets = bucketByGameDay(input, { now: Date.parse('2026-12-21T00:00:00+07:00') });
  assert.equal(buckets.length, 2);
  assert.equal(buckets[0].day, '2026-12-19');
  assert.equal(buckets[0].summary.human.touches, 1);
  assert.equal(buckets[1].day, '2026-12-20');
  // opening snapshot 04:00 (power 110) carried in: delta 130-110=20
  assert.equal(buckets[1].summary.progress.power.delta, 20);
  assert.equal(buckets[1].summary.recovery.autoRatePct, 100);
  const trend = buildTrendDigest(input, { now: Date.parse('2026-12-21T00:00:00+07:00') });
  assert.match(trend, /2026-12-19/);
  assert.match(trend, /2026-12-20/);
  assert.equal(buildTrendDigest({}), 'Chưa có dữ liệu theo ngày game.');
});

import { reportFromRaw } from '../../prototype/lane17-data/event-adapters.mjs';

test('reportFromRaw: one call = audit + game days + trend + digest + learning gate', () => {
  const input = {
    snapshots: [
      { at: Date.parse('2026-12-19T20:00:00+07:00'), level: 967, exp: 0, power: 100, actorId: '123456789' },
      { at: Date.parse('2026-12-20T20:00:00+07:00'), level: 968, exp: 100, expNeed: 1000, power: 130 },
    ],
    events: [
      { at: Date.parse('2026-12-20T21:00:00+07:00'), kind: 'decision', domain: 'skill', context: 'boss', arm: '1001', outcome: { confirmed: true, reward: 500 }, token: 'secret-value' },
      { at: Date.parse('2026-12-20T21:05:00+07:00'), kind: 'decision', domain: 'spend', arm: 'bid', outcome: { confirmed: true, reward: 1 } },
    ],
  };
  const out = reportFromRaw(input, { now: Date.parse('2026-12-21T00:00:00+07:00'), maxGapHours: 48 });
  assert.equal(out.ok, true);
  assert.equal(out.buckets.length, 2);
  assert.match(out.trend, /2026-12-20/);
  assert.match(out.digest, /Ngày game 2026-12-20/);
  assert.equal(out.learning.wouldObserve.length, 1);
  assert.equal(out.learning.skipped.outOfDomain, 1);
  assert.equal(out.report.includes('123456789'), false);
  assert.equal(out.report.includes('secret-value'), false);
});

test('reportFromRaw surfaces dirty data at the top instead of hiding it', () => {
  const out = reportFromRaw({
    snapshots: [
      { at: Date.parse('2026-12-19T20:00:00+07:00'), level: 968, exp: 0, power: 100, build: 'aaa' },
      { at: Date.parse('2026-12-20T20:00:00+07:00'), level: 967, exp: 0, power: 50, build: 'bbb' },
    ],
    events: [],
  }, { now: Date.parse('2026-12-21T00:00:00+07:00') });
  assert.equal(out.ok, false);
  assert.match(out.report, /Chất lượng dữ liệu/);
  assert.match(out.report, /Build đổi/);
  assert.equal(reportFromRaw({}).buckets.length, 0);
});

test('bucketByGameDay accepts ISO-string timestamps (demo/JSON shape)', () => {
  const buckets = bucketByGameDay({
    snapshots: [
      { at: '2026-12-19T13:00:00.000Z', level: 967, exp: 0, power: 100 },
      { at: '2026-12-20T13:00:00.000Z', level: 968, exp: 10, power: 120 },
    ],
    events: [{ at: '2026-12-20T14:00:00.000Z', kind: 'human_touch', reason: 'f5' }],
  }, { now: Date.parse('2026-12-21T00:00:00+07:00') });
  assert.equal(buckets.length, 2);
  assert.equal(buckets[1].summary.human.touches, 1);
});

import { collectAndReport } from '../../prototype/lane17-data/event-adapters.mjs';
import { redactDeep } from '../../prototype/lane17-data/progress-ledger.mjs';

test('collectAndReport gathers all sources in one call, dedupes, survives a broken source', () => {
  const t = Date.parse('2026-12-20T20:00:00+07:00');
  const out = collectAndReport({
    snapshots: [
      { at: t - 86400000, level: 967, exp: 0, power: 100 },
      { at: t, level: 968, exp: 10, expNeed: 100, power: 120 },
    ],
    freezeHeal: { history: [{ at: t - 3600000, state: 'cast_frozen', idleMs: 30000, action: 'soft', actions: [{ ok: true }] }] },
    spendHalt: { currency: 'ingot', at: t - 1800000 },
    ops: { pendingUpdate: { at: t - 900000 } },
    lifeSamples: [{ at: t - 7200000, isDead: true }, { at: t - 7140000, isDead: false }],
    netSamples: [{ at: t - 5400000, readyState: 1 }, { at: t - 5340000, readyState: 3 }, { at: t - 5280000, readyState: 1 }],
    reloads: [{ at: t - 600000, by: 'human', reason: 'f5' }],
    decisions: [{ at: t - 300000, kind: 'decision', domain: 'skill', arm: '1001', outcome: { confirmed: true, reward: 10 } }],
  }, { now: t + 3600000, maxGapHours: 48 });
  assert.equal(out.collected.freezeHeal, 1);
  assert.equal(out.collected.life, 1);
  assert.equal(out.collected.net, 1);
  assert.equal(out.events.filter((e) => e.kind === 'incident').length, 4);
  assert.equal(out.events.filter((e) => e.kind === 'human_touch').length, 2);
  assert.equal(out.learning.wouldObserve.length, 1);
  assert.match(out.report, /Nguồn đã gom/);
  const broken = collectAndReport({
    snapshots: [],
    get freezeHeal() { throw new Error('module chủ hỏng'); },
  });
  assert.equal(broken.sourceErrors.length, 1);
  assert.match(broken.report, /Nguồn lỗi/);
});

test('redactDeep truncates beyond depth cap instead of leaking raw secrets', () => {
  let deep = { token: 'deep-secret' };
  for (let i = 0; i < 12; i += 1) deep = { wrap: deep };
  const out = JSON.stringify(redactDeep(deep));
  assert.equal(out.includes('deep-secret'), false);
  assert.match(out, /truncated/);
});

import { buildIntegrationPack, INTEGRATION_VERSION } from '../../prototype/lane17-data/event-adapters.mjs';
import { readFileSync } from 'node:fs';

test('integration pack: schema covers every source, example reruns to same counts', () => {
  const pack = buildIntegrationPack();
  assert.equal(pack.version, INTEGRATION_VERSION);
  for (const key of ['snapshots', 'events', 'decisions', 'freezeHeal', 'spendHalt', 'ops', 'lifeSamples', 'netSamples', 'reloads']) {
    assert.ok(pack.sources[key], `missing schema for ${key}`);
  }
  for (const key of ['ok', 'audit', 'buckets', 'trend', 'digest', 'learning', 'collected', 'sourceErrors', 'events', 'report']) {
    assert.ok(pack.output[key], `missing output doc for ${key}`);
  }
  const rerun = collectAndReport(pack.example.input, {
    now: Date.parse('2026-12-20T21:00:00+07:00'), maxGapHours: 48,
  });
  assert.deepEqual(rerun.collected, pack.example.collected);
  assert.equal(rerun.events.length, pack.example.eventCount);
  assert.equal(rerun.learning.wouldObserve.length, pack.example.learningExported);
  // File bàn giao trong repo phải khớp pack sinh từ code hiện tại.
  const onDisk = JSON.parse(readFileSync(new URL('../../docs/lane17-integration.json', import.meta.url), 'utf8'));
  assert.equal(onDisk.version, pack.version);
  assert.deepEqual(onDisk.example.collected, pack.example.collected);
  assert.equal(onDisk.example.report, pack.example.report);
});
