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
  for (const key of ['ok', 'audit', 'buckets', 'trend', 'digest', 'learning', 'validation', 'coverage', 'csv', 'collected', 'sourceErrors', 'events', 'report']) {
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

import { validateIntegrationInput } from '../../prototype/lane17-data/event-adapters.mjs';

test('validateIntegrationInput catches wrong types before the pipeline', () => {
  const good = validateIntegrationInput(buildIntegrationPack().example.input);
  assert.equal(good.ok, true);
  assert.deepEqual(good.errors, []);
  const bad = validateIntegrationInput({
    snapshots: [{ level: '967' }, { at: Date.now(), power: 'manh' }],
    events: [{ at: Date.now(), kind: 'incident', recoveredBy: 'tu-khoi' }],
    freezeHeal: { state: 'idle' },
    spendHalt: { before: 1 },
    lifeSamples: [{ at: Date.now(), isDead: 'yes' }],
    netSamples: [{ at: Date.now(), readyState: 9 }],
    snapshost: [],
    decisions: [{ at: Date.now(), domain: 'spend', outcome: { confirmed: true } }],
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => /snapshots\[0\]\.at/.test(e)));
  assert.ok(bad.errors.some((e) => /power phải là số/.test(e)));
  assert.ok(bad.errors.some((e) => /recoveredBy/.test(e)));
  assert.ok(bad.errors.some((e) => /history/.test(e)));
  assert.ok(bad.errors.some((e) => /spendHalt/.test(e)));
  assert.ok(bad.errors.some((e) => /lifeSamples/.test(e)));
  assert.ok(bad.errors.some((e) => /netSamples/.test(e)));
  assert.ok(bad.warnings.some((w) => /snapshost/.test(w)));
  assert.ok(bad.warnings.some((w) => /ngoài allowlist/.test(w)));
  assert.equal(validateIntegrationInput(null).ok, false);
  assert.equal(validateIntegrationInput({}).ok, true);
});

test('collectAndReport surfaces validation errors at the top', () => {
  const out = collectAndReport({ snapshots: 'khong-phai-mang' });
  assert.equal(out.validation.ok, false);
  assert.match(out.report, /Đầu vào sai schema/);
});

import { coverageScore } from '../../prototype/lane17-data/event-adapters.mjs';

test('coverageScore grades data completeness and names what is missing', () => {
  const now = Date.now();
  const full = coverageScore({
    snapshots: [
      { at: now - 3600000, level: 967, exp: 0, power: 100, resources: { copper: 1 }, lag: { driftEmaMs: 1 } },
      { at: now - 60000, level: 968, exp: 5, power: 110, resources: { copper: 2 }, lag: { driftEmaMs: 2 } },
    ],
    events: [
      { kind: 'incident', recoveredBy: 'auto' },
      { kind: 'decision', domain: 'skill', arm: '1', outcome: { confirmed: true } },
    ],
    collected: { freezeHeal: 1, spendHalt: 0, ops: 0, life: 0, net: 0, reloads: 0 },
    now,
  });
  assert.equal(full.score, 100);
  assert.equal(full.grade, 'cao');
  assert.deepEqual(full.missing, []);
  const empty = coverageScore({ now });
  assert.equal(empty.score, 0);
  assert.equal(empty.grade, 'rất thấp');
  assert.ok(empty.missing.length >= 5);
  const partial = coverageScore({
    snapshots: [{ at: now - 86400000, level: 967 }],
    events: [{ kind: 'incident', recoveredBy: 'unresolved' }],
    collected: { freezeHeal: 1 },
    sourceErrors: ['net: hong'],
    now,
  });
  assert.ok(partial.score > 0 && partial.score < 35);
  assert.ok(partial.missing.some((m) => /chỉ 1 snapshot/.test(m)));
  assert.ok(partial.missing.some((m) => /chưa rõ kết quả/.test(m)));
  assert.ok(partial.missing.some((m) => /thiếu nguồn/.test(m)));
  const out = collectAndReport({ snapshots: [] });
  assert.match(out.report, /Độ phủ dữ liệu: \d+\/100/);
  assert.equal(typeof out.coverage.score, 'number');
});

import { buildDailyCsv, DAILY_CSV_COLUMNS } from '../../prototype/lane17-data/event-adapters.mjs';

test('buildDailyCsv: one row per game day, unknown stays empty, TSV paste works', () => {
  const pack = buildIntegrationPack();
  const out = collectAndReport(pack.example.input, {
    now: Date.parse('2026-12-20T21:00:00+07:00'), maxGapHours: 48,
  });
  const lines = out.csv.split('\n');
  assert.equal(lines[0], DAILY_CSV_COLUMNS.join(','));
  assert.equal(lines.length, 1 + out.buckets.length);
  const last = lines[lines.length - 1].split(',');
  assert.equal(last[0], '2026-12-20');
  assert.equal(last[2], '968');
  assert.equal(last[5], '13500000');
  assert.equal(last[9], '100');
  assert.equal(last[14], String(out.coverage.score));
  // Ngày không đủ mẫu: ô số chưa rõ để trống, không điền 0 giả.
  const first = lines[1].split(',');
  assert.equal(first[6], '');
  assert.equal(first[9], '');
  const tsv = buildDailyCsv(out.buckets, { delimiter: '\t' });
  assert.equal(tsv.split('\n')[0].split('\t').length, DAILY_CSV_COLUMNS.length);
  assert.equal(buildDailyCsv([]), DAILY_CSV_COLUMNS.join(','));
  assert.equal(buildDailyCsv(null).split('\n').length, 1);
});

import { mergeDailyCsv } from '../../prototype/lane17-data/event-adapters.mjs';

test('mergeDailyCsv dedupes by day, new row wins, maps reordered/subset columns', () => {
  const oldCsv = [
    'day,level_to,power_to,coverage,legacy_col',
    '2026-12-18,966,120000000,80,x',
    '2026-12-19,967,125000000,85,y',
    'not-a-day,1,2,3,z',
  ].join('\n');
  const pack = buildIntegrationPack();
  const out = collectAndReport(pack.example.input, {
    now: Date.parse('2026-12-20T21:00:00+07:00'), maxGapHours: 48,
  });
  const merged = mergeDailyCsv(oldCsv, out.csv);
  assert.equal(merged.days, 3);
  assert.equal(merged.added, 1);
  assert.equal(merged.replaced, 1);
  assert.equal(merged.kept, 1);
  assert.equal(merged.dropped, 1);
  const lines = merged.csv.split('\n');
  assert.equal(lines[0], DAILY_CSV_COLUMNS.join(','));
  assert.ok(lines[1].startsWith('2026-12-18,'));
  assert.ok(lines[1].includes(',966,'));
  assert.ok(lines[2].startsWith('2026-12-19,967,967,125000000,125000000,0'));
  assert.ok(lines[3].startsWith('2026-12-20,'));
  // Hợp nhất lại chính nó: không đổi, không trùng.
  const again = mergeDailyCsv(merged.csv, out.csv);
  assert.equal(again.csv, merged.csv);
  assert.equal(mergeDailyCsv('', '').days, 0);
});

import { summarizeDailyCsv } from '../../prototype/lane17-data/event-adapters.mjs';

test('summarizeDailyCsv: 7-day medians ignore blanks, latest drop warns', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, power, auto, touches, coverage) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, {
      day, exp_per_hour: expH, power_delta: power,
      auto_rate_pct: auto, human_touches: touches, coverage,
    });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    row('2026-12-14', 1000, 100000, 100, 0, 90),
    row('2026-12-15', 1100, 110000, 100, 1, 92),
    row('2026-12-16', '', 90000, '', 0, ''),
    row('2026-12-17', 900, 95000, 90, 1, 88),
    row('2026-12-18', 1050, 105000, 100, 0, 91),
    row('2026-12-19', 950, 100000, 95, 1, 90),
    row('2026-12-20', 500, 40000, 70, 4, 45),
  ].join('\n');
  const out = summarizeDailyCsv(csv);
  assert.equal(out.days, 7);
  assert.equal(out.medians.expPerHour, 975);
  assert.equal(out.medians.humanTouchesPerDay, 1);
  assert.equal(out.latest.day, '2026-12-20');
  assert.ok(out.warnings.some((w) => /EXP\/giờ/.test(w)));
  assert.ok(out.warnings.some((w) => /Lực chiến/.test(w)));
  assert.ok(out.warnings.some((w) => /Tự hồi phục/.test(w)));
  assert.ok(out.warnings.some((w) => /Chạm tay/.test(w)));
  assert.ok(out.warnings.some((w) => /Coverage/.test(w)));
  assert.match(out.text, /Trung vị EXP\/giờ 975/);
  const empty = summarizeDailyCsv('');
  assert.equal(empty.days, 0);
  const stable = summarizeDailyCsv([header,
    row('2026-12-19', 1000, 100000, 100, 0, 95),
    row('2026-12-20', 1020, 101000, 100, 0, 96),
  ].join('\n'));
  assert.deepEqual(stable.warnings, []);
});
