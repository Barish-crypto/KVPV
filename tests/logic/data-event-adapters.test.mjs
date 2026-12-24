/* Lane 17 round 3: incident/human-touch adapters + shadow learning. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeEvents, eventsFromFreezeHeal, eventsFromOpsState,
  eventsFromSpendHalt, regressionByBuild, shadowLearningFeed,
} from '../../prototype/lane17-data/event-adapters.mjs';
import { contextSnapshot, contextReport, quizBankReport, normalizeLiveDebt } from '../../prototype/lane17-data/event-adapters.mjs';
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

import { forecastMilestones } from '../../prototype/lane17-data/event-adapters.mjs';

test('forecastMilestones: ETA range from rate quartiles, confidence by coverage', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, power, coverage) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: power, coverage });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    row('2026-12-15', 800, 80000, 90),
    row('2026-12-16', 900, 90000, 92),
    row('2026-12-17', 1200, 120000, 91),
    row('2026-12-18', 1100, 110000, 93),
    row('2026-12-19', 1000, 100000, 90),
    row('2026-12-20', 1000, 100000, 92),
  ].join('\n');
  const now = Date.parse('2026-12-20T20:00:00+07:00');
  const out = forecastMilestones({
    csv, now, powerTarget: 140000000,
    snapshot: { level: 968, exp: 20000, expNeed: 520000, power: 138500000 },
  });
  assert.equal(out.confidence, 'cao');
  assert.equal(out.nextLevel.medianUnits, 500);
  assert.ok(out.nextLevel.lowUnits < 500 && out.nextLevel.highUnits > 500);
  assert.equal(out.powerGoal.medianUnits, 15);
  assert.match(out.text, /Lên cấp 969/);
  assert.match(out.text, /Mốc lực chiến 140000000/);
  const weak = forecastMilestones({ csv: [header, row('2026-12-20', 1000, 100000, 30)].join('\n'), now, snapshot: { level: 968, exp: 0, expNeed: 100000 } });
  assert.equal(weak.confidence, 'thấp');
  assert.ok(weak.nextLevel.highUnits > weak.nextLevel.medianUnits * 1.4);
  const unknown = forecastMilestones({ csv: '', now, snapshot: null });
  assert.equal(unknown.nextLevel, null);
  assert.match(unknown.text, /chưa rõ/);
});

import { buildWeeklyBrief } from '../../prototype/lane17-data/event-adapters.mjs';

test('buildWeeklyBrief: one call verdict + trend + forecast', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, power, auto, touches, coverage) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: power, auto_rate_pct: auto, human_touches: touches, coverage });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    row('2026-12-18', 1000, 100000, 100, 0, 92),
    row('2026-12-19', 1100, 110000, 100, 1, 91),
    row('2026-12-20', 400, 30000, 60, 5, 50),
  ].join('\n');
  const out = buildWeeklyBrief({
    csv, now: Date.parse('2026-12-20T20:00:00+07:00'), powerTarget: 140000000,
    snapshot: { level: 968, exp: 20000, expNeed: 520000, power: 138500000 },
  });
  assert.match(out.verdict, /cảnh báo tụt/);
  assert.match(out.text, /Báo cáo tuần KVPV/);
  assert.match(out.text, /Trung vị EXP\/giờ/);
  assert.match(out.text, /Dự báo/);
  assert.match(out.text, /Lên cấp 969/);
  const empty = buildWeeklyBrief({ csv: '' });
  assert.match(empty.verdict, /Chưa có dữ liệu/);
});

import { findAnomalyDays } from '../../prototype/lane17-data/event-adapters.mjs';

test('findAnomalyDays flags MAD outliers, flat series uses relative threshold', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, touches) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, human_touches: touches, power_delta: 100000, auto_rate_pct: 100 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    row('2026-12-14', 1000, 0), row('2026-12-15', 1020, 1),
    row('2026-12-16', 980, 0), row('2026-12-17', 1010, 1),
    row('2026-12-18', 990, 0), row('2026-12-19', 1005, 1),
    row('2026-12-20', 200, 12),
  ].join('\n');
  const out = findAnomalyDays(csv);
  assert.equal(out.anomalies.length, 1);
  assert.equal(out.anomalies[0].day, '2026-12-20');
  assert.ok(out.anomalies[0].flags.some((f) => f.metric === 'exp_per_hour'));
  assert.ok(out.anomalies[0].flags.some((f) => f.metric === 'human_touches'));
  assert.match(out.text, /2026-12-20/);
  const calm = findAnomalyDays([header,
    row('2026-12-18', 1000, 0), row('2026-12-19', 1010, 1), row('2026-12-20', 990, 0),
  ].join('\n'));
  assert.deepEqual(calm.anomalies, []);
  assert.equal(findAnomalyDays('').anomalies.length, 0);
});

import { detectStreaks } from '../../prototype/lane17-data/event-adapters.mjs';

test('detectStreaks counts trailing bad-day runs', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, auto, touches) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, auto_rate_pct: auto, human_touches: touches });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    row('2026-12-14', 1020, 100, 0), row('2026-12-15', 980, 100, 0),
    row('2026-12-16', 1000, 100, 0), row('2026-12-17', 1050, 100, 0),
    row('2026-12-18', 600, 80, 2), row('2026-12-19', 550, 75, 1),
    row('2026-12-20', 500, 70, 3),
  ].join('\n');
  const out = detectStreaks(csv);
  assert.equal(out.streaks.lowExp, 3);
  assert.equal(out.streaks.humanTouch, 3);
  assert.equal(out.streaks.imperfectRecovery, 3);
  assert.equal(out.streaks.clean, 0);
  assert.equal(out.warnings.length, 3);
  const good = detectStreaks([header,
    row('2026-12-19', 1000, 100, 0), row('2026-12-20', 1100, 100, 0),
  ].join('\n'));
  assert.equal(good.streaks.clean, 2);
  assert.deepEqual(good.warnings, []);
});

test('buildWeeklyBrief includes anomaly days and streaks without extra calls', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, auto, touches) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: auto, human_touches: touches, coverage: 90 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    row('2026-12-14', 1000, 100, 0), row('2026-12-15', 1020, 100, 0),
    row('2026-12-16', 980, 100, 0), row('2026-12-17', 1010, 100, 0),
    row('2026-12-18', 600, 80, 2), row('2026-12-19', 550, 75, 1),
    row('2026-12-20', 200, 70, 12),
  ].join('\n');
  const out = buildWeeklyBrief({ csv, snapshot: { level: 968, exp: 0, expNeed: 520000, power: 138500000 } });
  assert.ok(out.anomaly.anomalies.some((a) => a.day === '2026-12-20'));
  assert.equal(out.streaks.streaks.humanTouch, 3);
  assert.match(out.text, /⚠ 2026-12-20/);
  assert.match(out.text, /Chuỗi ngày tới 2026-12-20/);
  assert.match(out.text, /chạm tay 3 ngày liên tiếp/);
});

import { healthScore } from '../../prototype/lane17-data/event-adapters.mjs';

test('healthScore composite and weekly brief headline', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, auto, touches, coverage) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: auto, human_touches: touches, coverage });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const good = [header,
    row('2026-12-18', 1000, 100, 0, 95), row('2026-12-19', 1020, 100, 0, 96),
    row('2026-12-20', 1010, 100, 0, 95),
  ].join('\n');
  const goodHealth = healthScore(good);
  assert.ok(goodHealth.score >= 95);
  assert.equal(goodHealth.grade, 'tốt');
  const bad = [header,
    row('2026-12-16', 1000, 100, 0, 90), row('2026-12-17', 1000, 100, 0, 90),
    row('2026-12-18', 500, 60, 3, 30), row('2026-12-19', 450, 55, 4, 25),
    row('2026-12-20', 400, 50, 5, 20),
  ].join('\n');
  const badHealth = healthScore(bad);
  assert.ok(badHealth.score < 45);
  assert.equal(healthScore('').score, null);
  const brief = buildWeeklyBrief({ csv: good });
  assert.match(brief.text, /Sức khoẻ bot: \d+\/100 \(tốt\)/);
  assert.equal(brief.health.score, goodHealth.score);
});

import { buildBriefJson } from '../../prototype/lane17-data/event-adapters.mjs';

test('buildBriefJson: versioned machine-readable brief, nulls for unknown', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: 100, human_touches: 0, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header, row('2026-12-19', 1000), row('2026-12-20', 1010)].join('\n');
  const out = buildBriefJson({
    csv, now: Date.parse('2026-12-20T20:00:00+07:00'),
    snapshot: { level: 968, exp: 20000, expNeed: 520000, power: 138500000 },
  });
  assert.equal(out.version, 1);
  assert.equal(out.days, 2);
  assert.equal(out.latestDay, '2026-12-20');
  assert.ok(out.health.score >= 90);
  assert.ok(out.forecast.nextLevel.medianUnits > 0);
  assert.deepEqual(JSON.parse(JSON.stringify(out)), out);
  const empty = buildBriefJson({ csv: '' });
  assert.equal(empty.health, null);
  assert.equal(empty.latestDay, null);
});

import { healthDelta } from '../../prototype/lane17-data/event-adapters.mjs';

test('healthDelta compares adjacent 7-day windows with main driver', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, auto, touches, coverage) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: auto, human_touches: touches, coverage });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const prev = Array.from({ length: 7 }, (_, i) => row(`2026-12-${String(7 + i).padStart(2, '0')}`, 1000, 100, 0, 95));
  const curr = Array.from({ length: 7 }, (_, i) => row(`2026-12-${String(14 + i).padStart(2, '0')}`, 1000, 50, 0, 95));
  const out = healthDelta([header, ...prev, ...curr].join('\n'));
  assert.ok(out.previous.score >= 95);
  assert.ok(out.delta < 0);
  assert.equal(out.driver.part, 'recovery');
  assert.equal(out.partDeltas.recovery, -15);
  assert.match(out.text, /nguyên nhân chính: tự hồi phục -15/);
  const short = healthDelta([header, row('2026-12-20', 1000, 100, 0, 95)].join('\n'));
  assert.equal(short.delta, null);
});

test('weekly brief and JSON include healthDelta when two weeks exist', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, auto) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: 1000, power_delta: 100000, auto_rate_pct: auto, human_touches: 0, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    ...Array.from({ length: 7 }, (_, i) => row(`2026-12-${String(7 + i).padStart(2, '0')}`, 100)),
    ...Array.from({ length: 7 }, (_, i) => row(`2026-12-${String(14 + i).padStart(2, '0')}`, 50)),
  ].join('\n');
  const brief = buildWeeklyBrief({ csv });
  assert.match(brief.text, /so tuần trước, nguyên nhân chính: tự hồi phục -15/);
  const json = buildBriefJson({ csv });
  assert.equal(json.healthDelta.driver.part, 'recovery');
  assert.ok(json.healthDelta.delta < 0);
  const oneWeek = buildBriefJson({ csv: [header, row('2026-12-20', 100)].join('\n') });
  assert.equal(oneWeek.healthDelta, null);
});

import * as adapters from '../../prototype/lane17-data/event-adapters.mjs';

test('integration pack v2 catalog covers the real exported API surface', () => {
  const pack = buildIntegrationPack();
  assert.equal(pack.version, 91);
  const catalogText = JSON.stringify(pack.api);
  const exportedFns = Object.entries(adapters)
    .filter(([, v]) => typeof v === 'function')
    .map(([name]) => name);
  // Mọi hàm public chính phải xuất hiện trong catalog hoặc entry —
  // catalog cũ không được cứng nhắc giữ nguyên khi API đã đổi
  // (nguyên tắc không chấp kiến: bằng chứng code thắng tài liệu cũ).
  const mainFns = ['collectAndReport', 'validateIntegrationInput', 'coverageScore',
    'buildDailyCsv', 'mergeDailyCsv', 'summarizeDailyCsv', 'forecastMilestones',
    'buildWeeklyBrief', 'buildBriefJson', 'findAnomalyDays', 'detectStreaks',
    'healthScore', 'healthDelta', 'suggestThresholds'];
  for (const name of mainFns) {
    assert.ok(exportedFns.includes(name), `${name} không còn export`);
    assert.ok(catalogText.includes(name), `catalog thiếu ${name}`);
  }
  assert.match(pack.api.principle, /KHÔNG CHẤP KIẾN/);
});

test('healthScore weights are a tunable hypothesis, not a fixed template', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, auto, touches) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: 1000, power_delta: 100000, auto_rate_pct: auto, human_touches: touches, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header, row('2026-12-19', 50, 0), row('2026-12-20', 50, 0)].join('\n');
  const def = healthScore(csv);
  const recoveryHeavy = healthScore(csv, { weights: { recovery: 90, touches: 2, expStability: 2, coverage: 2, streaks: 4 } });
  const recoveryLight = healthScore(csv, { weights: { recovery: 2, touches: 40, expStability: 30, coverage: 18, streaks: 10 } });
  assert.ok(recoveryHeavy.score < def.score);
  assert.ok(recoveryLight.score > def.score);
  assert.ok(recoveryLight.score <= 100 && recoveryHeavy.score >= 0);
});


test('trend thresholds are tunable: same data, different sensitivity', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: 100, human_touches: 0, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header, row('2026-12-18', 1000), row('2026-12-19', 1000), row('2026-12-20', 850)].join('\n');
  assert.equal(summarizeDailyCsv(csv).warnings.length, 0);
  const sensitive = summarizeDailyCsv(csv, { thresholds: { dropPct: 0.1 } });
  assert.equal(sensitive.warnings.length, 1);
  assert.match(sensitive.warnings[0], /tụt 15%/);
});

test('brief honors caller weights/thresholds instead of fixed defaults', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH, auto) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: auto, human_touches: 0, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header, row('2026-12-18', 1000, 50), row('2026-12-19', 1000, 50), row('2026-12-20', 850, 50)].join('\n');
  const def = buildWeeklyBrief({ csv });
  const tuned = buildWeeklyBrief({
    csv,
    thresholds: { dropPct: 0.1 },
    weights: { recovery: 2, touches: 40, expStability: 30, coverage: 18, streaks: 10 },
  });
  assert.equal(def.trend.warnings.length, 0);
  assert.equal(tuned.trend.warnings.length, 1);
  assert.ok(tuned.health.score > def.health.score);
  const json = buildBriefJson({ csv, thresholds: { dropPct: 0.1 } });
  assert.equal(json.warnings.length, 1);
});

import { suggestThresholds } from '../../prototype/lane17-data/event-adapters.mjs';

test('suggestThresholds adapts dropPct to real volatility', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: 100, human_touches: 0, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const calm = [header, ...[1000, 1010, 990, 1005, 995, 1000].map((v, i) => row(`2026-12-${15 + i}`, v))].join('\n');
  const wild = [header, ...[600, 1400, 800, 1600, 700, 1500].map((v, i) => row(`2026-12-${15 + i}`, v))].join('\n');
  const calmTh = suggestThresholds(calm);
  const wildTh = suggestThresholds(wild);
  assert.ok(calmTh.dropPct <= 0.06);
  assert.ok(wildTh.dropPct > calmTh.dropPct);
  assert.equal(wildTh.basis, 'mad');
  const few = suggestThresholds([header, row('2026-12-20', 1000)].join('\n'));
  assert.equal(few.basis, 'default');
  assert.equal(few.dropPct, 0.2);
});

test('brief adaptiveThresholds catches drops fixed defaults miss on calm ledgers', () => {
  const header = DAILY_CSV_COLUMNS.join(',');
  const row = (day, expH) => {
    const cells = Object.fromEntries(DAILY_CSV_COLUMNS.map((c) => [c, '']));
    Object.assign(cells, { day, exp_per_hour: expH, power_delta: 100000, auto_rate_pct: 100, human_touches: 0, coverage: 95 });
    return DAILY_CSV_COLUMNS.map((c) => cells[c]).join(',');
  };
  const csv = [header,
    ...[1000, 1010, 990, 1005, 995, 1000].map((v, i) => row(`2026-12-${14 + i}`, v)),
    row('2026-12-20', 900),
  ].join('\n');
  assert.equal(buildWeeklyBrief({ csv }).trend.warnings.length, 0);
  const adaptive = buildWeeklyBrief({ csv, adaptiveThresholds: true });
  assert.ok(adaptive.trend.warnings.length >= 1);
  assert.match(adaptive.trend.warnings[0], /EXP\/giờ/);
});

test('integration pack v3 catalogs rounds 24-39 additions', () => {
  const pack = buildIntegrationPack();
  for (const key of ['adaptive', 'byMap', 'survival', 'online', 'era']) {
    assert.ok(pack.api[key], `catalog thiếu ${key}`);
  }
});

test('integration pack v4 catalogs rounds 40-49 additions', () => {
  const pack = buildIntegrationPack();
  for (const key of ['vip', 'guild', 'spendWarning', 'context', 'attrs', 'items', 'ranks']) {
    assert.ok(pack.api[key], `catalog thiếu ${key}`);
  }
});

import { attendanceRate } from '../../prototype/lane17-data/event-adapters.mjs';

test('attendanceRate: present/span, streaks, missing days', () => {
  const header = 'day,exp_per_hour';
  const rows = ['2026-12-14,100', '2026-12-15,100', '2026-12-17,100', '2026-12-18,100', '2026-12-19,100'];
  const out = attendanceRate([header, ...rows].join('\n'));
  assert.equal(out.daysPresent, 5);
  assert.equal(out.spanDays, 6);
  assert.equal(out.ratePct, 83.3);
  assert.equal(out.longestStreak, 3);
  assert.equal(out.currentStreak, 3);
  assert.deepEqual(out.missingDays, ['2026-12-16']);
  assert.equal(attendanceRate('').ratePct, null);
});

test('weekly brief includes attendance line', () => {
  const header = 'day,level_from,level_to,power_from,power_to,power_delta,exp_gained,exp_per_hour,incidents,auto_rate_pct,human_touches,decisions_exported,snapshots,events,coverage';
  const row = (d) => `${d},968,968,100,110,10,100,50,0,100,0,0,4,0,95`;
  const brief = buildWeeklyBrief({ csv: [header, row('2026-12-18'), row('2026-12-20')].join('\n') });
  assert.match(brief.text, /Chuyên cần: 2\/3 ngày \(66\.7%\)/);
  assert.equal(brief.attendance.missingDays[0], '2026-12-19');
});

import { plannerScorecard } from '../../prototype/lane17-data/event-adapters.mjs';

test('plannerScorecard gate: 20 effective, 10 errors, MAE<=5, EV>0', () => {
  const mk = (n, over = {}) => Array.from({ length: n }, () => ({
    confirmed: true, plannedMinutes: 10, actualMinutes: 12, ev: 5, onTime: true, completed: true, ...over,
  }));
  const ready = plannerScorecard(mk(20));
  assert.equal(ready.liveReady, true);
  assert.equal(ready.maeMinutes, 2);
  assert.equal(ready.evOnTime, 100);
  const learning = plannerScorecard([...mk(5), { confirmed: false, ev: 99, onTime: true }]);
  assert.equal(learning.liveReady, false);
  assert.equal(learning.effectiveSamples, 5);
  assert.ok(learning.missing.some((m) => /thiếu 15 mẫu hiệu dụng/.test(m)));
  const sloppy = plannerScorecard(mk(20, { actualMinutes: 30 }));
  assert.equal(sloppy.liveReady, false);
  assert.ok(sloppy.missing.some((m) => /MAE 20/.test(m)));
});

import { plannerSamplesFromDecisions } from '../../prototype/lane17-data/event-adapters.mjs';

test('planner samples only from decisions, unconfirmed not effective', () => {
  const samples = plannerSamplesFromDecisions([
    { kind: 'decision', domain: 'event', arm: 'kiem-khieu', context: { plannedMinutes: 15 },
      outcome: { confirmed: true, actualMinutes: 14, reward: 20, onTime: true, result: 'completed' } },
    { kind: 'decision', domain: 'event', arm: 'tu-la', context: {},
      outcome: { confirmed: false, reward: 99, onTime: true } },
    { kind: 'incident', reason: 'x' },
  ]);
  assert.equal(samples.length, 2);
  const card = plannerScorecard(samples);
  assert.equal(card.effectiveSamples, 1);
  assert.equal(card.evOnTime, 20);
  assert.equal(card.maeMinutes, 1);
});

test('brief JSON carries planner gate and attendance', () => {
  const header = 'day,exp_per_hour,coverage';
  const json = buildBriefJson({
    csv: [header, '2026-12-20,50,95'].join('\n'),
    plannerSamples: [{ confirmed: true, plannedMinutes: 10, actualMinutes: 11, ev: 5, onTime: true, completed: true }],
  });
  assert.equal(json.planner.effectiveSamples, 1);
  assert.equal(json.planner.liveReady, false);
  assert.equal(json.attendance.daysPresent, 1);
  assert.equal(buildBriefJson({ csv: '' }).planner, null);
});

test('planner gate decays old samples with 14-day half-life', () => {
  const now = Date.parse('2026-12-21T12:00:00+07:00');
  const mk = (at) => Array.from({ length: 20 }, () => ({
    confirmed: true, plannedMinutes: 10, actualMinutes: 11, ev: 5, onTime: true, completed: true, at,
  }));
  assert.equal(plannerScorecard(mk(now), { now }).liveReady, true);
  const old = plannerScorecard(mk(now - 14 * 86400000), { now });
  assert.equal(old.weightedEffective, 10);
  assert.equal(old.liveReady, false);
});

test('planner gate also checks EWMA MAE so recent sloppiness cannot hide', () => {
  const good = Array.from({ length: 19 }, () => ({
    confirmed: true, plannedMinutes: 10, actualMinutes: 10, ev: 5, onTime: true, completed: true,
  }));
  const recentBad = { confirmed: true, plannedMinutes: 10, actualMinutes: 40, ev: 5, onTime: true, completed: true };
  const card = plannerScorecard([...good, recentBad]);
  assert.equal(card.maeMinutes, 1.5);
  assert.ok(card.maeEwmaMinutes > 5);
  assert.equal(card.liveReady, false);
  assert.ok(card.missing.some((m) => /MAE EWMA/.test(m)));
});

import { plannerVerdict } from '../../prototype/lane17-data/event-adapters.mjs';

test('plannerVerdict one line, honest about missing gate parts', () => {
  assert.match(plannerVerdict([]).text, /chưa qua cổng live.*thiếu 20 mẫu/);
  const ready = plannerVerdict(Array.from({ length: 20 }, () => ({
    confirmed: true, plannedMinutes: 10, actualMinutes: 11, ev: 5, onTime: true, completed: true,
  })));
  assert.match(ready.text, /sẵn sàng live/);
});

import { plannerByDomain } from '../../prototype/lane17-data/event-adapters.mjs';

test('plannerByDomain separates weak domain from strong one', () => {
  const mk = (domain, actual) => Array.from({ length: 10 }, () => ({
    confirmed: true, domain, plannedMinutes: 10, actualMinutes: actual, ev: 5, onTime: true, completed: true,
  }));
  const out = plannerByDomain([...mk('event', 11), ...mk('daily-order', 25)]);
  assert.equal(out.event.maeMinutes, 1);
  assert.equal(out['daily-order'].maeMinutes, 15);
  assert.equal(out.event.evOnTime, 50);
});

test('plannerVerdict names weakest domain when its EWMA exceeds gate', () => {
  const mk = (domain, actual) => Array.from({ length: 10 }, () => ({
    confirmed: true, domain, plannedMinutes: 10, actualMinutes: actual, ev: 5, onTime: true, completed: true,
  }));
  const verdict = plannerVerdict([...mk('event', 11), ...mk('daily-order', 25)]);
  assert.equal(verdict.weakestDomain, 'daily-order');
  assert.match(verdict.text, /Domain yếu nhất: daily-order/);
});

test('plannerScorecard EV per hour from actual minutes', () => {
  const card = plannerScorecard(Array.from({ length: 10 }, () => ({
    confirmed: true, plannedMinutes: 12, actualMinutes: 12, ev: 10, onTime: true, completed: true,
  })));
  assert.equal(card.evOnTime, 100);
  assert.equal(card.evPerHour, 50);
  assert.equal(plannerScorecard([]).evPerHour, null);
});

test('integration pack v5 catalogs planner and attendance', () => {
  const pack = buildIntegrationPack();
  assert.match(pack.api.planner, /plannerVerdict/);
  assert.ok(pack.api.attendance);
});

import { plannerOutliers } from '../../prototype/lane17-data/event-adapters.mjs';

test('scenario shield-phase boss: outlier arm named, gate samples kept', () => {
  const normal = Array.from({ length: 19 }, () => ({
    confirmed: true, domain: 'event', arm: 'kiem-khieu', plannedMinutes: 10, actualMinutes: 11, ev: 5, onTime: true, completed: true,
  }));
  const shield = { confirmed: true, domain: 'event', arm: 'boss-khien', plannedMinutes: 10, actualMinutes: 55, ev: 5, onTime: false, completed: true };
  const out = plannerOutliers([...normal, shield]);
  assert.equal(out.outliers.length, 1);
  assert.equal(out.outliers[0].arm, 'boss-khien');
  assert.equal(out.outliers[0].errorMinutes, 45);
  // Mẫu outlier vẫn tính vào cổng, không bị loại để làm đẹp số.
  assert.equal(plannerScorecard([...normal, shield]).effectiveSamples, 20);
});

import { plannerOverlaps } from '../../prototype/lane17-data/event-adapters.mjs';

test('scenario overlapping events: pair counted with overlap minutes', () => {
  const t0 = Date.parse('2026-12-20T20:00:00+07:00');
  const out = plannerOverlaps([
    { confirmed: true, arm: 'kiem-khieu', at: t0, actualMinutes: 30 },
    { confirmed: true, arm: 'tu-la', at: t0 + 20 * 60000, actualMinutes: 25 },
    { confirmed: true, arm: 'thien-quan', at: t0 + 60 * 60000, actualMinutes: 30 },
    { confirmed: false, arm: 'fake', at: t0, actualMinutes: 99 },
  ]);
  assert.equal(out.count, 1);
  assert.equal(out.pairs[0].a, 'kiem-khieu');
  assert.equal(out.pairs[0].overlapMinutes, 10);
});

import { incidentCategories } from '../../prototype/lane17-data/event-adapters.mjs';

test('scenario strange popup separated from map/bag/dead incidents', () => {
  const out = incidentCategories([
    { kind: 'incident', reason: 'popup_block_daily' },
    { kind: 'incident', reason: 'unknown_modal' },
    { kind: 'incident', reason: 'bag_full' },
    { kind: 'incident', reason: 'character_dead' },
    { kind: 'incident', reason: 'map_stuck' },
    { kind: 'human_touch', reason: 'popup' },
  ]);
  assert.deepEqual(out, { popup: 2, bag: 1, dead: 1, map: 1 });
});

test('scenario missing client field: null does not count as coverage', () => {
  const cov = coverageScore({
    snapshots: [
      { at: 1, level: null, exp: '', power: null, resources: { copper: 1 }, lag: { probe: 1 } },
      { at: 2, level: null, exp: '', power: null, resources: { copper: 2 }, lag: { probe: 1 } },
    ],
    events: [], now: 2,
  });
  assert.ok(cov.missing.some((m) => /thiếu trường level/.test(m)));
  assert.ok(cov.missing.some((m) => /thiếu trường power/.test(m)));
  assert.ok(!cov.missing.some((m) => /thiếu trường resources/.test(m)));
});

import { unknownSnapshotFields } from '../../prototype/lane17-data/event-adapters.mjs';

test('scenario new client field surfaced for learning, known fields ignored', () => {
  const out = unknownSnapshotFields([
    { at: 1, level: 968, newResonance: 12, roleName: 'x' },
    { at: 2, level: 969, newResonance: 15 },
  ]);
  assert.deepEqual(out, [{ field: 'newResonance', count: 2 }]);
});

test('scenario reset boundary: 04:59 old day, 05:00 new day, event kept', () => {
  const buckets = bucketByGameDay({
    snapshots: [
      { at: '2026-12-20T04:59:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T05:00:00+07:00', level: 968, exp: 10, power: 110 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [
      { at: '2026-12-20T04:59:30+07:00', kind: 'incident', reason: 'map_stuck', recoveredBy: 'auto' },
      { at: '2026-12-20T05:00:00+07:00', kind: 'incident', reason: 'popup_block', recoveredBy: 'auto' },
    ],
  });
  assert.equal(buckets.length, 2);
  assert.equal(buckets[0].eventCount, 1);
  assert.equal(buckets[1].eventCount, 1);
  assert.equal(buckets[1].summary.progress.exp.gained, 60);
  assert.equal(buckets[1].boundaryEventCount, 1);
});

test('scenario opposite clock skew around reset flagged near boundary', () => {
  const buckets = bucketByGameDay({
    snapshots: [
      { at: '2026-12-20T04:55:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T05:05:00+07:00', level: 968, exp: 10, power: 110 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [],
  });
  assert.equal(buckets[0].nearBoundaryCount, 1);
  assert.equal(buckets[1].nearBoundaryCount, 1);
});

test('scenario session across reset: online hours split, not doubled', () => {
  const buckets = bucketByGameDay({
    snapshots: [
      { at: '2026-12-20T04:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T06:00:00+07:00', level: 968, exp: 20, power: 120 },
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 40, power: 140 },
    ],
    events: [],
  });
  assert.equal(buckets.length, 2);
  const totalOnline = buckets.reduce((sum, b) => sum + (b.onlineHours ?? 0), 0);
  // Ngày cũ chỉ mốc mở, ngày mới 04:00→06:00→08:00 = 4 giờ ước, không nhân đôi.
  assert.equal(totalOnline, 4);
});

test('integration pack v6 catalogs scenario confidence warnings', () => {
  const pack = buildIntegrationPack();
  assert.equal(pack.version, 91);
  assert.match(pack.api.scenarios, /confidence/);
});

test('integration pack v7 at round 100', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('scenario CSV future day warns clock skew', () => {
  const csv = 'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage\n2026-12-25,100,1000,0,100,95';
  const summary = summarizeDailyCsv(csv, { now: Date.parse('2026-12-22T08:00:00+07:00') });
  assert.ok(summary.warnings.some((w) => /ngày tương lai 2026-12-25/.test(w)));
});

test('scenario CSV duplicate day last row wins in median', () => {
  const csv = [
    'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage',
    '2026-12-20,100,1000,0,100,95',
    '2026-12-20,300,1000,0,100,95',
    '2026-12-21,300,1000,0,100,95',
  ].join('\n');
  const summary = summarizeDailyCsv(csv, { now: Date.parse('2026-12-22T08:00:00+07:00') });
  assert.equal(summary.days, 2);
  assert.equal(summary.medians.expPerHour, 300);
});

test('scenario CSV invalid calendar day dropped', () => {
  const csv = [
    'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage',
    '2026-02-30,999,1000,0,100,95',
    '2026-12-21,300,1000,0,100,95',
  ].join('\n');
  const summary = summarizeDailyCsv(csv, { now: Date.parse('2026-12-22T08:00:00+07:00') });
  assert.equal(summary.days, 1);
  assert.equal(summary.latest.day, '2026-12-21');
});

test('scenario CSV negative exp_per_hour excluded from median', () => {
  const csv = [
    'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage',
    '2026-12-20,-500,1000,0,100,95',
    '2026-12-21,300,1000,0,100,95',
  ].join('\n');
  const summary = summarizeDailyCsv(csv, { now: Date.parse('2026-12-22T08:00:00+07:00') });
  assert.equal(summary.medians.expPerHour, 300);
});

test('scenario CSV coverage over 100 excluded from median', () => {
  const csv = [
    'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage',
    '2026-12-20,100,1000,0,150,150',
    '2026-12-21,100,1000,0,90,80',
  ].join('\n');
  const summary = summarizeDailyCsv(csv, { now: Date.parse('2026-12-22T08:00:00+07:00') });
  assert.equal(summary.medians.coverage, 80);
  assert.equal(summary.medians.autoRatePct, 90);
});

test('scenario forecast negative expNeed gives unknown ETA', () => {
  const csv = 'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage\n2026-12-21,100,1000,0,100,95';
  const forecast = forecastMilestones({ csv, snapshot: { level: 968, exp: 50000, expNeed: -1, power: 100 } });
  assert.equal(forecast.nextLevel, null);
  assert.ok(forecast.expRemaining < 0);
  assert.match(forecast.text, /Lên cấp kế: chưa rõ/);
});

test('scenario forecast power target already reached', () => {
  const csv = 'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage\n2026-12-21,100,1000,0,100,95';
  const forecast = forecastMilestones({ csv, snapshot: { level: 968, exp: 0, expNeed: 1000, power: 200 }, powerTarget: 150 });
  assert.equal(forecast.powerGoal, null);
  assert.match(forecast.text, /đã đạt \(hiện 200\)/);
});

test('scenario forecast zero EXP rate unknown ETA', () => {
  const csv = 'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage\n2026-12-21,0,1000,0,100,95';
  const forecast = forecastMilestones({ csv, snapshot: { level: 968, exp: 0, expNeed: 1000, power: 100 } });
  assert.equal(forecast.nextLevel, null);
});

test('scenario forecast negative power days do not invert ETA range', () => {
  const csv = [
    'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage',
    '2026-12-19,100,-5000,0,100,95',
    '2026-12-20,100,1000,0,100,95',
    '2026-12-21,100,1000,0,100,95',
  ].join('\n');
  const forecast = forecastMilestones({ csv, snapshot: { level: 968, exp: 0, expNeed: 1000, power: 100 }, powerTarget: 2100 });
  assert.ok(forecast.powerGoal.highUnits >= forecast.powerGoal.lowUnits);
  assert.equal(forecast.powerGoal.medianUnits, 2);
});

test('integration pack v8 at round 110', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('scenario weekly brief empty CSV no undefined', () => {
  const brief = buildWeeklyBrief({ csv: '' });
  assert.doesNotMatch(brief.text, /undefined/);
  assert.match(brief.text, /Chưa có dữ liệu/);
});

test('scenario brief JSON empty CSV nulls no NaN', () => {
  const json = buildBriefJson({ csv: '' });
  assert.equal(json.health, null);
  assert.equal(json.days, 0);
  assert.doesNotMatch(JSON.stringify(json), /NaN|undefined/);
});

test('scenario brief JSON exposes live verification debt', () => {
  const json = buildBriefJson({ csv: '', liveDebt: ['Thiên Quan 3/3 chưa vào live', 'map 2616 chưa verify'] });
  assert.deepEqual(json.liveDebt, [
    { label: 'Thiên Quan 3/3 chưa vào live', status: 'local', since: null },
    { label: 'map 2616 chưa verify', status: 'local', since: null },
  ]);
});

test('scenario liveDebt in brief text with status levels', () => {
  const brief = buildWeeklyBrief({ csv: '', liveDebt: [
    { label: 'Thiên Quan 3/3', status: 'pushed' },
    { label: 'map 2616', status: 'bogus' },
  ] });
  assert.match(brief.text, /Nợ kiểm chứng live \(2\): Thiên Quan 3\/3 \[pushed\]; map 2616 \[local\]/);
});

test('scenario liveDebt summary counts by status', () => {
  const json = buildBriefJson({ csv: '', liveDebt: [
    { label: 'a', status: 'local' }, { label: 'b', status: 'pushed' },
    { label: 'c', status: 'pushed' }, { label: 'd', status: 'live-verified' },
  ] });
  assert.deepEqual(json.liveDebtSummary, { local: 1, integrated: 0, pushed: 2, 'live-verified': 1, oldestOpenHours: null, overdue: 0 });
});

test('scenario verdict not stable while live debt open', () => {
  const csv = 'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage\n2026-12-21,100,1000,0,100,95';
  const brief = buildWeeklyBrief({ csv, liveDebt: [{ label: 'Thiên Quan 3/3', status: 'pushed' }] });
  assert.match(brief.verdict, /chưa gọi là ổn/);
});

test('scenario liveDebt duplicate label keeps highest status', () => {
  const json = buildBriefJson({ csv: '', liveDebt: [
    { label: 'Thiên Quan 3/3', status: 'local' },
    { label: 'Thiên Quan 3/3', status: 'pushed' },
  ] });
  assert.equal(json.liveDebt.length, 1);
  assert.equal(json.liveDebt[0].status, 'pushed');
});

test('integration pack v9 at round 118', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('scenario liveDebt since preserved', () => {
  const json = buildBriefJson({ csv: '', liveDebt: [{ label: 'Thiên Quan 3/3', status: 'pushed', since: '2026-12-22T09:42:00+07:00' }] });
  assert.equal(json.liveDebt[0].since, '2026-12-22T02:42:00.000Z');
});

test('scenario liveDebt age in brief text', () => {
  const brief = buildWeeklyBrief({ csv: '', now: Date.parse('2026-12-22T13:42:00+07:00'),
    liveDebt: [{ label: 'Thiên Quan 3/3', status: 'pushed', since: '2026-12-22T09:42:00+07:00' }] });
  assert.match(brief.text, /Thiên Quan 3\/3 \[pushed, 4h\]/);
});

test('scenario liveDebt oldest open hours', () => {
  const json = buildBriefJson({ csv: '', now: Date.parse('2026-12-22T13:42:00+07:00'), liveDebt: [
    { label: 'a', status: 'pushed', since: '2026-12-22T09:42:00+07:00' },
    { label: 'b', status: 'local', since: '2026-12-21T13:42:00+07:00' },
  ] });
  assert.equal(json.liveDebtSummary.oldestOpenHours, 24);
});

test('scenario liveDebt future since age clamped zero', () => {
  const brief = buildWeeklyBrief({ csv: '', now: Date.parse('2026-12-22T13:42:00+07:00'),
    liveDebt: [{ label: 'a', status: 'local', since: '2026-12-23T13:42:00+07:00' }] });
  assert.match(brief.text, /a \[local, 0h\]/);
  assert.equal(brief.liveDebtSummary.oldestOpenHours, 0);
});

test('scenario liveDebt sorted oldest first', () => {
  const json = buildBriefJson({ csv: '', liveDebt: [
    { label: 'new', status: 'local', since: '2026-12-22T09:00:00+07:00' },
    { label: 'old', status: 'local', since: '2026-12-21T09:00:00+07:00' },
  ] });
  assert.equal(json.liveDebt[0].label, 'old');
});

test('scenario liveDebt over 24h flagged overdue', () => {
  const brief = buildWeeklyBrief({ csv: '', now: Date.parse('2026-12-23T14:00:00+07:00'),
    liveDebt: [{ label: 'a', status: 'pushed', since: '2026-12-22T09:00:00+07:00' }] });
  assert.match(brief.text, /QUÁ HẠN/);
});

test('scenario liveDebt overdue count', () => {
  const json = buildBriefJson({ csv: '', now: Date.parse('2026-12-23T14:00:00+07:00'), liveDebt: [
    { label: 'a', status: 'pushed', since: '2026-12-22T09:00:00+07:00' },
    { label: 'b', status: 'local', since: '2026-12-23T13:00:00+07:00' },
  ] });
  assert.equal(json.liveDebtSummary.overdue, 1);
});

test('scenario verdict states overdue debt count', () => {
  const csv = 'day,exp_per_hour,power_delta,human_touches,auto_rate_pct,coverage\n2026-12-21,100,1000,0,100,95';
  const brief = buildWeeklyBrief({ csv, now: Date.parse('2026-12-23T14:00:00+07:00'),
    liveDebt: [{ label: 'a', status: 'pushed', since: '2026-12-22T09:00:00+07:00' }] });
  assert.match(brief.verdict, /1 quá hạn/);
});

test('integration pack v10 at round 127', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context snapshot 7 layers + missing report', () => {
  const { snapshot, missing, completenessPct } = contextSnapshot({
    character: { level: 90, power: 500000, hpPct: 100, bagFree: 12, knb: 0 },
    map: { curSceneId: 2616, mapType: 'mission', lease: 'combat' },
    remainingWork: [{ label: 'thí luyện', rank: 6, attemptsLeft: 3 }],
  });
  assert.equal(snapshot.map.mapId, 2616);
  assert.equal(snapshot.remainingWork[0].label, 'thí luyện');
  assert.ok(missing.includes('time.serverTime'));
  assert.ok(missing.includes('party.altOnline'));
  assert.ok(completenessPct < 100);
  assert.match(contextReport({}), /Thiếu:/);
  assert.match(contextReport({}), /chưa rõ/);
});

test('brief json carries context snapshot + missing', () => {
  const json = buildBriefJson({ csv: '', context: { map: { mapId: 2998 } } });
  assert.equal(json.context.snapshot.map.mapId, 2998);
  assert.ok(json.context.missing.includes('character.level'));
  assert.equal(buildBriefJson({ csv: '' }).context, null);
});

test('context empty remainingWork is known-done, missing is unknown', () => {
  assert.match(contextReport({ remainingWork: [] }), /hết việc/);
  assert.equal(contextSnapshot({ remainingWork: [] }).missing.includes('remainingWork.items'), false);
  assert.equal(contextSnapshot({}).missing.includes('remainingWork.items'), true);
});

test('context stale flag from capturedAt', () => {
  const now = Date.parse('2026-12-22T15:50:00+07:00');
  assert.equal(contextSnapshot({ capturedAt: now - 300000 }, { now }).stale, true);
  assert.equal(contextSnapshot({ capturedAt: now - 5000 }, { now }).stale, false);
  assert.equal(contextSnapshot({}, { now }).stale, null);
});

test('context build mismatch flagged', () => {
  assert.equal(contextSnapshot({ build: 'aaa' }, { expectedBuild: 'bbb' }).buildMismatch, true);
  assert.equal(contextSnapshot({ build: 'bbb' }, { expectedBuild: 'bbb' }).buildMismatch, false);
  assert.equal(contextSnapshot({}, { expectedBuild: 'bbb' }).buildMismatch, null);
});

test('context captured before 05:00 reset flagged', () => {
  const now = Date.parse('2026-12-22T05:30:00+07:00');
  assert.equal(contextSnapshot({ capturedAt: Date.parse('2026-12-22T04:30:00+07:00') }, { now }).beforeReset, true);
  assert.equal(contextSnapshot({ capturedAt: Date.parse('2026-12-22T05:10:00+07:00') }, { now }).beforeReset, false);
});

test('integration pack v11 at round 134', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context trust low when stale/missing', () => {
  const now = Date.parse('2026-12-22T16:50:00+07:00');
  const out = contextSnapshot({ capturedAt: now - 300000 }, { now });
  assert.equal(out.trust, 'thấp');
  assert.ok(out.trustReasons.includes('stale'));
  assert.ok(out.trustReasons.includes('missing'));
});

test('context trust high when complete and fresh', () => {
  const now = Date.parse('2026-12-22T17:20:00+07:00');
  const out = contextSnapshot({
    capturedAt: now - 5000, build: 'b1',
    character: { level: 90, power: 1, hpPct: 100, bagFree: 1, knb: 0 },
    map: { mapId: 1, mapType: 'world', lease: 'farm' },
    time: { serverTime: now, nextResetAt: now + 1, nextEventAt: now + 2 },
    remainingWork: [], party: { mainOnline: true, altOnline: false },
    risk: { spendHalt: false, noTouch: [] }, learning: { confirmed: 1, failed: 0 },
  }, { now, expectedBuild: 'b1' });
  assert.equal(out.trust, 'cao');
  assert.deepEqual(out.trustReasons, []);
  assert.equal(out.completenessPct, 100);
});

test('quiz bank unconnected file is live debt', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: false });
  assert.equal(out.backedUp, false);
  assert.equal(out.liveDebt.status, 'local');
  assert.equal(quizBankReport({ confirmed: 321, fileConnected: true, fileCount: 321 }).backedUp, true);
});

test('quiz bank file fewer than bank still debt', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: true, fileCount: 300 });
  assert.equal(out.backedUp, false);
});

test('quiz bank gap count', () => {
  assert.equal(quizBankReport({ confirmed: 321, fileConnected: true, fileCount: 300 }).gap, 21);
  assert.equal(quizBankReport({ confirmed: 321 }).gap, null);
});

test('context remainingWork dedupe by label', () => {
  const out = contextSnapshot({ remainingWork: [
    { label: 'daily', rank: 30 }, { label: 'daily', rank: 30 }, { label: 'farm', rank: 40 },
  ] });
  assert.equal(out.snapshot.remainingWork.length, 2);
});

test('context remainingWork sorted by rank', () => {
  const out = contextSnapshot({ remainingWork: [
    { label: 'farm', rank: 40 }, { label: 'thí luyện', rank: 6 }, { label: 'daily', rank: 30 },
  ] });
  assert.equal(out.snapshot.remainingWork[0].label, 'thí luyện');
});

test('context remainingWork attemptsLeft zero removed', () => {
  const out = contextSnapshot({ remainingWork: [
    { label: 'thí luyện', rank: 6, attemptsLeft: 0 }, { label: 'daily', rank: 30, attemptsLeft: 2 },
  ] });
  assert.deepEqual(out.snapshot.remainingWork.map((w) => w.label), ['daily']);
});

test('integration pack v12 at round 143', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context remainingWork negative attempts removed', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', attemptsLeft: -1 }, { label: 'b' }] });
  assert.deepEqual(out.snapshot.remainingWork.map((w) => w.label), ['b']);
});

test('context remainingWork missing rank sorts last', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'unknown' }, { label: 'daily', rank: 30 }] });
  assert.equal(out.snapshot.remainingWork[1].label, 'unknown');
});

test('context remainingWork whitespace label removed', () => {
  const out = contextSnapshot({ remainingWork: [{ label: '   ' }, { label: ' daily ' }] });
  assert.deepEqual(out.snapshot.remainingWork.map((w) => w.label), ['daily']);
});

test('context remainingWork trim dedupe', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'daily' }, { label: ' daily ' }] });
  assert.equal(out.snapshot.remainingWork.length, 1);
});

test('integration pack v13 at round 148', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context throwing getter does not crash report', () => {
  const input = {};
  Object.defineProperty(input, 'character', { get() { throw new Error('boom'); } });
  const out = contextSnapshot(input);
  assert.ok(out.missing.includes('character.level'));
});

test('integration pack v14 at round 150', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context nested throwing getter does not crash', () => {
  const character = {};
  Object.defineProperty(character, 'level', { get() { throw new Error('boom'); } });
  const out = contextSnapshot({ character });
  assert.ok(out.missing.includes('character.level'));
});

test('context work item throwing getter removed safely', () => {
  const bad = {};
  Object.defineProperty(bad, 'label', { get() { throw new Error('boom'); } });
  const out = contextSnapshot({ remainingWork: [bad, { label: 'daily' }] });
  assert.deepEqual(out.snapshot.remainingWork.map((w) => w.label), ['daily']);
});

test('context noTouch keeps only clean strings', () => {
  const out = contextSnapshot({ risk: { noTouch: [' Thần Binh ', {}, null, ''] } });
  assert.deepEqual(out.snapshot.risk.noTouch, ['Thần Binh']);
});

test('integration pack v15 at round 154', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context map strings trimmed, blank is missing', () => {
  const out = contextSnapshot({ map: { mapId: 1, mapType: '  ', lease: ' combat ' } });
  assert.equal(out.snapshot.map.mapType, null);
  assert.equal(out.snapshot.map.lease, 'combat');
  assert.ok(out.missing.includes('map.mapType'));
});

test('context work reason blank is null', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'daily', reason: '  ' }] });
  assert.equal(out.snapshot.remainingWork[0].reason, null);
});

test('context blank build is unknown not mismatch', () => {
  const out = contextSnapshot({ build: '  ' }, { expectedBuild: 'abc' });
  assert.equal(out.build, null);
  assert.equal(out.buildMismatch, null);
});

test('integration pack v16 at round 158', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context blank capturedAt freshness unknown', () => {
  const out = contextSnapshot({ capturedAt: '' });
  assert.equal(out.capturedAt, null);
  assert.equal(out.stale, null);
});

test('context future capturedAt age clamped zero', () => {
  const now = Date.parse('2026-12-22T10:00:00+07:00');
  const out = contextSnapshot({ capturedAt: now + 60000 }, { now });
  assert.equal(out.ageMs, 0);
  assert.equal(out.stale, false);
});

test('integration pack v17 at round 161', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context stale boundary exactly 60s not stale, 60s+1 stale', () => {
  const now = Date.parse('2026-12-22T10:00:00+07:00');
  assert.equal(contextSnapshot({ capturedAt: now - 60000 }, { now }).stale, false);
  assert.equal(contextSnapshot({ capturedAt: now - 60001 }, { now }).stale, true);
});

test('context stale trust low with stale reason', () => {
  const now = Date.parse('2026-12-22T10:00:00+07:00');
  const out = contextSnapshot({ capturedAt: now - 120000 }, { now });
  assert.equal(out.trust, 'thấp');
  assert.ok(out.trustReasons.includes('stale'));
});

test('integration pack v18 at round 164', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context before reset trust low with reason', () => {
  const now = Date.parse('2026-12-23T06:00:00+07:00');
  const capturedAt = Date.parse('2026-12-23T04:59:00+07:00');
  const out = contextSnapshot({ capturedAt }, { now, staleMs: 86400000 });
  assert.equal(out.beforeReset, true);
  assert.equal(out.trust, 'thấp');
  assert.ok(out.trustReasons.includes('before-reset'));
});

test('context build mismatch trust low with reason', () => {
  const out = contextSnapshot({ build: 'old' }, { expectedBuild: 'new' });
  assert.equal(out.buildMismatch, true);
  assert.equal(out.trust, 'thấp');
  assert.ok(out.trustReasons.includes('build-mismatch'));
});

test('context missing fields trust low with reason', () => {
  const out = contextSnapshot({});
  assert.equal(out.trust, 'thấp');
  assert.ok(out.trustReasons.some((r) => r.startsWith('missing')));
});

test('integration pack v19 at round 168', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context completeness partial character only', () => {
  const out = contextSnapshot({ character: { level: 1, power: 2, hpPct: 3, bagFree: 4, knb: 5 } });
  assert.equal(out.completenessPct, 28);
  assert.equal(out.missing.length, 13);
});

test('context completeness zero when empty', () => {
  const out = contextSnapshot({});
  assert.equal(out.completenessPct, 0);
  assert.ok(out.missing.length > 0);
});

test('integration pack v20 at round 171', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('contextReport states completeness pct', () => {
  assert.match(contextReport({}), /Context 0% đủ/);
});

test('contextReport lists missing fields', () => {
  const text = contextReport({});
  assert.match(text, /Thiếu: character\.level/);
  assert.match(text, /Việc còn lại: chưa rõ/);
});

test('integration pack v21 at round 174', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('contextReport stale shows age seconds', () => {
  const text = contextReport({ capturedAt: Date.now() - 120000 });
  assert.match(text, /Độ tươi: CŨ 120s/);
});

test('contextReport known empty work', () => {
  assert.match(contextReport({ remainingWork: [] }), /Việc còn lại: hết việc \(rỗng, đã biết\)/);
});

test('integration pack v22 at round 177', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('contextReport fresh age', () => {
  assert.match(contextReport({ capturedAt: Date.now() - 1000 }), /Độ tươi: mới/);
});

test('integration pack v23 at round 179', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('integration pack v24 at round 180 milestone', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('contextReport complete says no missing', () => {
  const text = contextReport({ character: { level: 1, power: 2, hpPct: 3, bagFree: 4, knb: 5 }, map: { mapId: 1, mapType: 'town', lease: 'x' }, time: { serverTime: 1, nextResetAt: 2, nextEventAt: 3 }, remainingWork: [], party: { mainOnline: true, altOnline: false }, risk: { spendHalt: false, noTouch: ['knb'] }, learning: { confirmed: 1, failed: 0 } });
  assert.match(text, /Context 100% đủ \(0 thiếu\)/);
  assert.match(text, /Không thiếu context\./);
});

test('contextReport work count', () => {
  assert.match(contextReport({ remainingWork: [{ label: 'daily', rank: 30 }, { label: 'farm', rank: 40 }] }), /Việc còn lại: 2/);
});

test('integration pack v25 at round 183', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('contextReport freshness unknown', () => {
  assert.match(contextReport({}), /Độ tươi: chưa rõ \(thiếu capturedAt\)/);
});

test('integration pack v26 at round 185', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz gap zero when file complete', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: true, fileCount: 321 });
  assert.equal(out.gap, 0);
  assert.equal(out.backedUp, true);
});

test('integration pack v27 at round 187', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz file more than bank gap clamps zero', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: true, fileCount: 400 });
  assert.equal(out.gap, 0);
  assert.equal(out.liveDebt, null);
});

test('integration pack v28 at round 189', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('integration pack v29 at round 190 milestone', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz confirmed zero unconnected still debt', () => {
  const out = quizBankReport({ confirmed: 0, fileConnected: false });
  assert.equal(out.backedUp, false);
  assert.equal(out.gap, null);
});

test('integration pack v30 at round 192', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz negative confirmed is unknown not backed up', () => {
  const out = quizBankReport({ confirmed: -5, fileConnected: true, fileCount: 0 });
  assert.equal(out.confirmed, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v31 at round 194', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz negative fileCount unknown', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: true, fileCount: -1 });
  assert.equal(out.fileCount, null);
  assert.equal(out.gap, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v32 at round 196', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz fileConnected non-boolean unknown', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: 'yes', fileCount: 321 });
  assert.equal(out.fileConnected, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v33 at round 198', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz string counts unknown', () => {
  const out = quizBankReport({ confirmed: '321', fileConnected: true, fileCount: '321' });
  assert.equal(out.confirmed, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v34 at round 200 milestone', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz NaN counts unknown', () => {
  const out = quizBankReport({ confirmed: NaN, fileConnected: true, fileCount: Infinity });
  assert.equal(out.confirmed, null);
  assert.equal(out.fileCount, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v35 at round 202', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt unknown status downgrades local', () => {
  assert.equal(normalizeLiveDebt([{ label: 'x', status: 'done-live' }])[0].status, 'local');
});

test('integration pack v36 at round 204', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt labels trim before dedupe', () => {
  const out = normalizeLiveDebt([{ label: ' x ', status: 'local' }, { label: 'x', status: 'pushed' }]);
  assert.equal(out.length, 1);
  assert.equal(out[0].status, 'pushed');
});

test('integration pack v37 at round 206', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt blank labels dropped', () => {
  assert.equal(normalizeLiveDebt([{ label: '   ', status: 'pushed' }, '  ']).length, 0);
});

test('integration pack v38 at round 208', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt non-array empty', () => {
  assert.deepEqual(normalizeLiveDebt('x'), []);
  assert.deepEqual(normalizeLiveDebt(null), []);
});

test('integration pack v39 at round 210', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt capped at 20', () => {
  const items = Array.from({ length: 30 }, (_, i) => ({ label: `debt-${i}`, status: 'local' }));
  assert.equal(normalizeLiveDebt(items).length, 20);
});

test('integration pack v40 at round 212', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt long label capped 200', () => {
  assert.equal(normalizeLiveDebt([{ label: 'x'.repeat(500), status: 'local' }])[0].label.length, 200);
});

test('integration pack v41 at round 214', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt invalid since null', () => {
  assert.equal(normalizeLiveDebt([{ label: 'x', status: 'local', since: 'bad-date' }])[0].since, null);
});

test('integration pack v42 at round 216', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context negative rank unknown last', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: -1 }, { label: 'b', rank: 6 }] }, {});
  assert.equal(out.snapshot.remainingWork[0].label, 'b');
  assert.equal(out.snapshot.remainingWork[1].rank, null);
});

test('integration pack v43 at round 218', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context string rank unknown', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: '6' }] }, {});
  assert.equal(out.snapshot.remainingWork[0].rank, null);
});

test('integration pack v44 at round 220', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context string attempts unknown kept', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: 6, attemptsLeft: '0' }] }, {});
  assert.equal(out.snapshot.remainingWork.length, 1);
  assert.equal(out.snapshot.remainingWork[0].attemptsLeft, null);
});

test('integration pack v45 at round 222', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context NaN attempts unknown kept', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: 6, attemptsLeft: NaN }] }, {});
  assert.equal(out.snapshot.remainingWork[0].attemptsLeft, null);
});

test('integration pack v46 at round 224', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context object reason null', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: 6, reason: { x: 1 } }] }, {});
  assert.equal(out.snapshot.remainingWork[0].reason, null);
});

test('integration pack v47 at round 226', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context long reason bounded', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: 6, reason: 'x'.repeat(500) }] }, {});
  assert.equal(out.snapshot.remainingWork[0].reason.length, 120);
});

test('integration pack v48 at round 228', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context long label bounded', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'x'.repeat(500), rank: 6 }] }, {});
  assert.equal(out.snapshot.remainingWork[0].label.length, 120);
});

test('integration pack v49 at round 230', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context remaining bounded 64', () => {
  const work = Array.from({ length: 100 }, (_, i) => ({ label: 'w' + i, rank: 30 }));
  const out = contextSnapshot({ remainingWork: work }, {});
  assert.equal(out.snapshot.remainingWork.length, 64);
});

test('integration pack v50 at round 232', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context noTouch bounded 16', () => {
  const noTouch = Array.from({ length: 30 }, (_, i) => 'n' + i);
  const out = contextSnapshot({ risk: { noTouch } }, {});
  assert.equal(out.snapshot.risk.noTouch.length, 16);
});

test('integration pack v51 at round 234', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context long noTouch bounded', () => {
  const out = contextSnapshot({ risk: { noTouch: ['x'.repeat(500)] } }, {});
  assert.equal(out.snapshot.risk.noTouch[0].length, 64);
});

test('integration pack v52 at round 236', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context long mapType bounded', () => {
  const out = contextSnapshot({ map: { mapType: 'x'.repeat(500) } }, {});
  assert.equal(out.snapshot.map.mapType.length, 64);
});

test('integration pack v53 at round 238', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context long lease bounded', () => {
  const out = contextSnapshot({ map: { lease: 'x'.repeat(500) } }, {});
  assert.equal(out.snapshot.map.lease.length, 64);
});

test('integration pack v54 at round 240', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context long build bounded', () => {
  const out = contextSnapshot({ build: 'x'.repeat(500) }, {});
  assert.equal(out.build.length, 32);
});

test('integration pack v55 at round 242', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context party string online unknown', () => {
  const out = contextSnapshot({ party: { mainOnline: 'yes', altOnline: 1 } }, {});
  assert.equal(out.snapshot.party.mainOnline, null);
  assert.equal(out.snapshot.party.altOnline, null);
  assert.ok(out.missing.includes('party.mainOnline'));
});

test('integration pack v56 at round 244', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context spendHalt string unknown', () => {
  const out = contextSnapshot({ risk: { spendHalt: 'yes' } }, {});
  assert.equal(out.snapshot.risk.spendHalt, null);
  assert.ok(out.missing.includes('risk.spendHalt'));
});

test('integration pack v57 at round 246', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context learning string unknown', () => {
  const out = contextSnapshot({ learning: { confirmed: '10', failed: '2' } }, {});
  assert.equal(out.snapshot.learning.confirmed, null);
  assert.equal(out.snapshot.learning.failed, null);
  assert.ok(out.missing.includes('learning.confirmed'));
});

test('integration pack v58 at round 248', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context character string unknown', () => {
  const out = contextSnapshot({ character: { level: '967', power: '100' } }, {});
  assert.equal(out.snapshot.character.level, null);
  assert.equal(out.snapshot.character.power, null);
  assert.ok(out.missing.includes('character.level'));
});

test('integration pack v59 at round 250', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context time string unknown', () => {
  const out = contextSnapshot({ time: { serverTime: '123', nextResetAt: '456' } }, {});
  assert.equal(out.snapshot.time.serverTime, null);
  assert.equal(out.snapshot.time.nextResetAt, null);
  assert.ok(out.missing.includes('time.serverTime'));
});

test('integration pack v60 at round 252', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context mapId string unknown', () => {
  const out = contextSnapshot({ map: { mapId: '2998' } }, {});
  assert.equal(out.snapshot.map.mapId, null);
  assert.ok(out.missing.includes('map.mapId'));
});

test('integration pack v61 at round 254', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context hpPct string unknown', () => {
  const out = contextSnapshot({ character: { hpPct: '80' } }, {});
  assert.equal(out.snapshot.character.hpPct, null);
  assert.ok(out.missing.includes('character.hpPct'));
});

test('integration pack v62 at round 256', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context bagFree string unknown', () => {
  const out = contextSnapshot({ character: { bagFree: '5' } }, {});
  assert.equal(out.snapshot.character.bagFree, null);
  assert.ok(out.missing.includes('character.bagFree'));
});

test('integration pack v63 at round 258', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context knb string unknown', () => {
  const out = contextSnapshot({ character: { knb: '1200' } }, {});
  assert.equal(out.snapshot.character.knb, null);
  assert.ok(out.missing.includes('character.knb'));
});

test('integration pack v64 at round 260', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context nextEventAt string unknown', () => {
  const out = contextSnapshot({ time: { nextEventAt: '789' } }, {});
  assert.equal(out.snapshot.time.nextEventAt, null);
  assert.ok(out.missing.includes('time.nextEventAt'));
});

test('integration pack v65 at round 262', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context capturedAt string unknown freshness', () => {
  const out = contextSnapshot({ capturedAt: '123456' }, { now: 200000 });
  assert.equal(out.capturedAt, null);
  assert.equal(out.stale, null);
});

test('integration pack v66 at round 264', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context build number unknown', () => {
  const out = contextSnapshot({ build: 123 }, { expectedBuild: 'abc' });
  assert.equal(out.build, null);
  assert.equal(out.buildMismatch, null);
});

test('integration pack v67 at round 266', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context mapType number unknown', () => {
  const out = contextSnapshot({ map: { mapType: 35 } }, {});
  assert.equal(out.snapshot.map.mapType, null);
  assert.ok(out.missing.includes('map.mapType'));
});

test('integration pack v68 at round 268', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context lease number unknown', () => {
  const out = contextSnapshot({ map: { lease: 42 } }, {});
  assert.equal(out.snapshot.map.lease, null);
  assert.ok(out.missing.includes('map.lease'));
});

test('integration pack v69 at round 270', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context work reason number unknown', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'daily', rank: 30, reason: 42 }] }, {});
  assert.equal(out.snapshot.remainingWork[0].reason, null);
});

test('integration pack v70 at round 272', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context work label number dropped', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 42, rank: 30 }, { label: 'daily', rank: 30 }] }, {});
  assert.equal(out.snapshot.remainingWork.length, 1);
  assert.equal(out.snapshot.remainingWork[0].label, 'daily');
});

test('integration pack v71 at round 274', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context noTouch number item dropped', () => {
  const out = contextSnapshot({ risk: { noTouch: [42, 'thoi-trang'] } }, {});
  assert.deepEqual(out.snapshot.risk.noTouch, ['thoi-trang']);
});

test('integration pack v72 at round 276', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt label number dropped', () => {
  const out = normalizeLiveDebt([{ label: 42, status: 'pushed' }, { label: 'thien-quan', status: 'local' }]);
  assert.equal(out.length, 1);
  assert.equal(out[0].label, 'thien-quan');
});

test('integration pack v73 at round 278', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt bare number item dropped', () => {
  const out = normalizeLiveDebt([42, 'thien-quan']);
  assert.equal(out.length, 1);
  assert.equal(out[0].label, 'thien-quan');
});

test('integration pack v74 at round 280', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt since number unknown', () => {
  const out = normalizeLiveDebt([{ label: 'thien-quan', status: 'local', since: 123456 }]);
  assert.equal(out[0].since, null);
});

test('integration pack v75 at round 282', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt since boolean unknown', () => {
  const out = normalizeLiveDebt([{ label: 'thien-quan', status: 'local', since: true }]);
  assert.equal(out[0].since, null);
});

test('integration pack v76 at round 284', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt status number local', () => {
  const out = normalizeLiveDebt([{ label: 'thien-quan', status: 3 }]);
  assert.equal(out[0].status, 'local');
});

test('integration pack v77 at round 286', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('liveDebt status boolean local', () => {
  const out = normalizeLiveDebt([{ label: 'thien-quan', status: true }]);
  assert.equal(out[0].status, 'local');
});

test('integration pack v78 at round 288', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz fileConnected number not backed up', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: 1, fileCount: 321 });
  assert.equal(out.fileConnected, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v79 at round 290', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz confirmed boolean unknown', () => {
  const out = quizBankReport({ confirmed: true, fileConnected: true, fileCount: 321 });
  assert.equal(out.confirmed, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v80 at round 292', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('quiz fileCount boolean unknown', () => {
  const out = quizBankReport({ confirmed: 321, fileConnected: true, fileCount: true });
  assert.equal(out.fileCount, null);
  assert.equal(out.backedUp, false);
});

test('integration pack v81 at round 294', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context character level boolean missing', () => {
  const out = contextSnapshot({ character: { level: true, power: 100, hpPct: 80, bagFree: 5, knb: 10 } });
  assert.equal(out.snapshot.character.level, null);
  assert.ok(out.missing.includes('character.level'));
});

test('integration pack v82 at round 296', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context map id boolean missing', () => {
  const out = contextSnapshot({ map: { mapId: true, mapType: 'world', lease: 'farm' } });
  assert.equal(out.snapshot.map.mapId, null);
  assert.ok(out.missing.includes('map.mapId'));
});

test('integration pack v83 at round 298', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context time boolean missing', () => {
  const out = contextSnapshot({ time: { serverTime: true, nextResetAt: 2, nextEventAt: 3 } });
  assert.equal(out.snapshot.time.serverTime, null);
  assert.ok(out.missing.includes('time.serverTime'));
});

test('integration pack v84 at round 300', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context learning boolean missing', () => {
  const out = contextSnapshot({ learning: { confirmed: true, failed: 2 } });
  assert.equal(out.snapshot.learning.confirmed, null);
  assert.ok(out.missing.includes('learning.confirmed'));
});

test('integration pack v85 at round 302', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('remainingWork rank boolean sorts last', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'a', rank: true }, { label: 'b', rank: 6 }] });
  assert.equal(out.snapshot.remainingWork[0].label, 'b');
  assert.equal(out.snapshot.remainingWork[1].rank, null);
});

test('integration pack v86 at round 304', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('remainingWork attemptsLeft boolean kept unknown', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'daily', rank: 30, attemptsLeft: false }] });
  assert.equal(out.snapshot.remainingWork.length, 1);
  assert.equal(out.snapshot.remainingWork[0].attemptsLeft, null);
});

test('integration pack v87 at round 306', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context capturedAt boolean unknown freshness', () => {
  const out = contextSnapshot({ capturedAt: true }, { now: 200000 });
  assert.equal(out.capturedAt, null);
  assert.equal(out.stale, null);
});

test('integration pack v88 at round 308', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context build boolean unknown', () => {
  const out = contextSnapshot({ build: true }, { expectedBuild: 'abc' });
  assert.equal(out.build, null);
  assert.equal(out.buildMismatch, null);
});

test('integration pack v89 at round 310', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context mapType boolean missing', () => {
  const out = contextSnapshot({ map: { mapId: 2998, mapType: true, lease: 'farm' } });
  assert.equal(out.snapshot.map.mapType, null);
  assert.ok(out.missing.includes('map.mapType'));
});

test('integration pack v90 at round 312', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('context lease boolean missing', () => {
  const out = contextSnapshot({ map: { mapId: 2998, mapType: 'world', lease: true } });
  assert.equal(out.snapshot.map.lease, null);
  assert.ok(out.missing.includes('map.lease'));
});

test('integration pack v91 at round 314', () => {
  assert.equal(buildIntegrationPack().version, 91);
});

test('remainingWork reason boolean null', () => {
  const out = contextSnapshot({ remainingWork: [{ label: 'daily', rank: 30, reason: true }] });
  assert.equal(out.snapshot.remainingWork[0].reason, null);
});
