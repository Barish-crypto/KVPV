/* Lane 17 data/report: progress ledger pure functions.
 *   node --test tests/logic/data-progress-ledger.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShortReport, demoInput, maskId, redactDeep, summarizeProgress,
} from '../../prototype/lane17-data/progress-ledger.mjs';

const NOW = Date.parse('2026-12-20T12:00:00+07:00');
const at = (hoursAgo) => new Date(NOW - hoursAgo * 3600000).toISOString();

test('level/EXP/power/resource deltas exact, EXP across one level-up uses expNeed', () => {
  const s = summarizeProgress({
    snapshots: [
      { at: at(24), level: 967, exp: 400000, expNeed: 500000, power: 100000000, resources: { copper: 100, ingot: 10 } },
      { at: at(0), level: 968, exp: 50000, expNeed: 520000, power: 110000000, resources: { copper: 340, ingot: 10 } },
    ],
    events: [],
  }, { now: NOW });
  assert.equal(s.progress.level.delta, 1);
  assert.equal(s.progress.exp.gained, 150000); // (500k-400k)+50k
  assert.equal(s.progress.exp.perHour, 6250);
  assert.equal(s.progress.power.delta, 10000000);
  assert.equal(s.progress.power.pct, 10);
  assert.equal(s.progress.resources.copper.delta, 240);
  assert.equal(s.progress.resources.ingot.delta, 0);
});

test('EXP segment without expNeed is unknown, never guessed; total is lower bound', () => {
  const s = summarizeProgress({
    snapshots: [
      { at: at(10), level: 967, exp: 400000, power: 1 },
      { at: at(5), level: 968, exp: 50000, power: 2 },
      { at: at(0), level: 968, exp: 80000, power: 3 },
    ],
  }, { now: NOW });
  assert.equal(s.progress.exp.gained, 30000);
  assert.equal(s.progress.exp.unknownSegments, 1);
  assert.ok(s.warnings.some((w) => /cận dưới/.test(w)));
});

test('resource key missing at an endpoint reports unknown delta, not zero', () => {
  const s = summarizeProgress({
    snapshots: [
      { at: at(2), level: 1, exp: 0, resources: { copper: 5 } },
      { at: at(0), level: 1, exp: 10, resources: { copper: 9, xj: 3 } },
    ],
  }, { now: NOW });
  assert.equal(s.progress.resources.copper.delta, 4);
  assert.equal(s.progress.resources.xj.delta, null);
  assert.equal(s.progress.resources.xj.from, null);
});

test('lag stats: mean/p95/max and share over the 35ms probe threshold', () => {
  const snapshots = [10, 20, 30, 40, 100].map((probe, i) => ({
    at: at(5 - i), level: 1, exp: i, lag: { probeDriftEmaMs: probe, driftEmaMs: probe * 2 },
  }));
  const s = summarizeProgress({ snapshots }, { now: NOW });
  assert.equal(s.lag.probeDrift.samples, 5);
  assert.equal(s.lag.probeDrift.meanMs, 40);
  assert.equal(s.lag.probeDrift.maxMs, 100);
  assert.equal(s.lag.probeDrift.overThresholdPct, 40);
});

test('recovery rate and human touches counted from events only', () => {
  const s = summarizeProgress({
    snapshots: [
      { at: at(24), level: 1, exp: 0 },
      { at: at(0), level: 1, exp: 5 },
    ],
    events: [
      { at: at(20), kind: 'incident', reason: 'cast_frozen', recoveredBy: 'auto', durationMs: 60000 },
      { at: at(10), kind: 'incident', reason: 'map_frozen', recoveredBy: 'auto', durationMs: 120000 },
      { at: at(5), kind: 'incident', reason: 'actor_not_recognized', recoveredBy: 'human' },
      { at: at(5), kind: 'human_touch', reason: 'reload_tab' },
      { at: at(4), kind: 'incident', reason: 'mystery' },
    ],
  }, { now: NOW });
  assert.equal(s.recovery.incidents, 4);
  assert.equal(s.recovery.autoRatePct, 50);
  assert.equal(s.recovery.meanAutoRecoveryMs, 90000);
  assert.equal(s.recovery.unresolved, 1);
  assert.equal(s.human.touches, 1);
  assert.equal(s.human.perDay, 1);
});

test('decision journal exports only server-confirmed, in-domain rows for lane 14', () => {
  const s = summarizeProgress({
    snapshots: [],
    events: [
      { at: at(3), kind: 'decision', domain: 'skill', context: 'boss', arm: '1001', outcome: { confirmed: true, reward: 500 } },
      { at: at(2), kind: 'decision', domain: 'skill', context: 'boss', arm: '1002', outcome: { confirmed: false, reward: 999 } },
      { at: at(1), kind: 'decision', domain: 'spend', context: 'auction', arm: 'bid', outcome: { confirmed: true, reward: 1 } },
      { at: at(1), kind: 'decision', domain: 'event', arm: 'quiz', outcome: { confirmed: true } },
    ],
  }, { now: NOW });
  assert.equal(s.decisions.total, 4);
  assert.equal(s.decisions.exportedForLearning, 1);
  assert.equal(s.decisions.unconfirmed, 2);
  assert.equal(s.decisions.outOfDomain, 1);
  assert.deepEqual(s.learningExport[0].arm, '1001');
  assert.equal(s.learningExport[0].confirmed, true);
});

test('redaction masks ids and secrets at any depth', () => {
  const out = redactDeep({
    actorId: '123456789',
    nested: { token: 'abc', account_id: '999888777', keep: 1 },
    list: [{ session: 'xyz', level: 967 }],
  });
  assert.equal(out.actorId, '***789');
  assert.equal(out.nested.token, '[redacted]');
  assert.equal(out.nested.account_id, '[redacted]');
  assert.equal(out.nested.keep, 1);
  assert.equal(out.list[0].session, '[redacted]');
  assert.equal(maskId('12'), '***');
});

test('empty input reports unknown instead of crashing or inventing zeros', () => {
  const s = summarizeProgress({}, { now: NOW });
  assert.equal(s.period, null);
  assert.equal(s.progress.level.delta, null);
  assert.equal(s.progress.exp.gained, null);
  assert.equal(s.recovery.autoRatePct, null);
  assert.match(buildShortReport(s), /chưa rõ/);
});

test('demo input produces a complete short report', () => {
  const s = summarizeProgress(demoInput(NOW), { now: NOW });
  assert.equal(s.progress.level.delta, 1);
  assert.equal(s.progress.exp.gained, 440000);
  assert.equal(s.recovery.autoRatePct, 66.7);
  assert.equal(s.human.touches, 1);
  assert.equal(s.decisions.exportedForLearning, 1);
  const report = buildShortReport(s);
  assert.match(report, /Lực chiến/);
  assert.match(report, /tự hồi phục 2 \(66\.7%\)/);
  assert.match(report, /Người chạm tay: 1/);
});

import {
  comparePeriods, MONEY_IDS, NOTIFY_TRIGGERS, snapshotFromNative,
} from '../../prototype/lane17-data/progress-ledger.mjs';

test('snapshotFromNative maps native-shaped objects, skips identity fields', () => {
  const user = {
    level: 967, exp: 120000, eraLevel: 9, eraNum: 67,
    actorId: '123456789', roleName: 'secret-name',
    getMoneyById: (id) => ({ 90140001: 1200, 90330001: 8000000, 94150001: 340 })[id] ?? null,
  };
  const snap = snapshotFromNative({
    user,
    fightModel: { fight: 125000000, baseFight: 100000000, pkFight: 25000000 },
    governor: { probeDriftEmaMs: 12, driftEmaMs: 20 },
    at: NOW, build: 'abc123', expNeed: 500000,
  });
  assert.equal(snap.level, 967);
  assert.equal(snap.eraLevel, 9);
  assert.equal(snap.power, 125000000);
  assert.equal(snap.baseFight, 100000000);
  assert.equal(snap.resources.ingot, 1200);
  assert.equal(snap.resources.xj, 340);
  assert.equal(snap.resources.zq, undefined);
  assert.equal(JSON.stringify(snap).includes('123456789'), false);
  assert.equal(JSON.stringify(snap).includes('secret-name'), false);
  assert.equal(MONEY_IDS.ingot, 90140001);
  assert.equal(NOTIFY_TRIGGERS[5054], 'fight');
  assert.equal(NOTIFY_TRIGGERS[5049], 'money');
});

test('power base/pk split and era tracked across the period', () => {
  const s = summarizeProgress({
    snapshots: [
      { at: at(24), level: 967, exp: 0, eraLevel: 9, eraNum: 67, power: 100, baseFight: 80, pkFight: 20 },
      { at: at(0), level: 968, exp: 0, eraLevel: 9, eraNum: 68, power: 130, baseFight: 95, pkFight: 35 },
    ],
  }, { now: NOW });
  assert.equal(s.progress.power.baseDelta, 15);
  assert.equal(s.progress.power.pkDelta, 15);
  assert.equal(s.progress.era.from, '9.67');
  assert.equal(s.progress.era.to, '9.68');
});

test('comparePeriods flags regressions only with numbers on both sides', () => {
  const prev = summarizeProgress(demoInput(NOW - 86400000), { now: NOW - 86400000 });
  const worse = JSON.parse(JSON.stringify(prev));
  worse.recovery.autoRatePct = 40;
  worse.human.perDay = 3;
  worse.progress.exp.perHour = prev.progress.exp.perHour * 0.5;
  worse.lag.probeDrift.p95Ms = prev.lag.probeDrift.p95Ms * 2;
  const { alerts } = comparePeriods(worse, prev);
  assert.equal(alerts.length, 4);
  const same = comparePeriods(prev, prev);
  assert.equal(same.alerts.length, 0);
  const empty = comparePeriods(summarizeProgress({}, { now: NOW }), prev);
  assert.equal(empty.alerts.length, 0);
  assert.ok(empty.notes.length >= 4);
});

import { auditLedgerInput } from '../../prototype/lane17-data/progress-ledger.mjs';

test('auditLedgerInput flags gaps, build change, power drop, bad events', () => {
  const clean = auditLedgerInput(demoInput(NOW), { maxGapHours: 24 });
  assert.equal(clean.ok, true);
  const dirty = auditLedgerInput({
    snapshots: [
      { at: at(48), level: 968, exp: 0, power: 100000000, build: 'aaa' },
      { at: at(48), level: 968, exp: 0, power: 100000000, build: 'aaa' },
      { at: at(0), level: 967, exp: 0, power: 50000000, build: 'bbb' },
    ],
    events: [
      { kind: 'incident', reason: 'x' },
      { at: NOW, kind: 'decision', domain: 'skill', outcome: { confirmed: true, reward: 1 } },
      { at: NOW },
    ],
  });
  assert.equal(dirty.ok, false);
  assert.ok(dirty.issues.some((i) => /trùng thời gian/.test(i)));
  assert.ok(dirty.issues.some((i) => /Đứt mẫu/.test(i)));
  assert.ok(dirty.issues.some((i) => /Build đổi/.test(i)));
  assert.ok(dirty.issues.some((i) => /Lực chiến tụt/.test(i)));
  assert.ok(dirty.issues.some((i) => /Cấp giảm/.test(i)));
  assert.ok(dirty.issues.some((i) => /thiếu recoveredBy/.test(i)));
  assert.ok(dirty.issues.some((i) => /thiếu arm/.test(i)));
  assert.ok(dirty.issues.some((i) => /thiếu kind/.test(i)));
});

test('fightOld gives last power jump, distinct from period delta', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100000000, fightOld: 99000000 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5000, power: 113500000, fightOld: 110000000 },
    ],
    events: [],
  });
  assert.equal(summary.progress.power.delta, 13500000);
  assert.equal(summary.progress.power.lastJump, 3500000);
  const noOld = summarizeProgress({
    snapshots: [{ at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 }],
    events: [],
  });
  assert.equal(noOld.progress.power.lastJump, null);
});

test('short report shows last power jump when fightOld known', () => {
  const report = buildShortReport(summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100000000 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5000, power: 113500000, fightOld: 110000000 },
    ],
    events: [],
  }));
  assert.match(report, /đợt tăng gần nhất \+3\.500\.000|đợt tăng gần nhất \+3500000/);
});

test('snapshotFromNative falls back to item count like client wrapper', () => {
  const snap = snapshotFromNative({
    user: {
      level: 968, exp: 100,
      getMoneyById: (id) => (id === 90140001 ? 500 : null),
      getItemCountById: (id) => (id === 90330001 ? 777000 : 0),
    },
    fightModel: { fight: 1000 },
    at: '2026-12-20T08:00:00+07:00',
  });
  assert.equal(snap.resources.ingot, 500);
  assert.equal(snap.resources.copper, 777000);
  assert.equal(snap.resources.zq, undefined);
});

test('era deltaPoints uses client encoding level*100+num', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, eraLevel: 12, eraNum: 95 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, eraLevel: 13, eraNum: 2 },
    ],
    events: [],
  });
  assert.equal(summary.progress.era.from, '12.95');
  assert.equal(summary.progress.era.to, '13.2');
  assert.equal(summary.progress.era.deltaPoints, 7);
  assert.match(buildShortReport(summary), /Kỷ nguyên: 12\.95 → 13\.2 \(\+7 điểm\)/);
});

test('survival tracks min HP pct and dead snapshots', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, hp: 900, maxHp: 1000, isDead: false },
      { at: '2026-12-20T12:00:00+07:00', level: 968, exp: 5, power: 110, hp: 0, maxHp: 1000, isDead: true },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 9, power: 120, hp: 1000, maxHp: 1000, isDead: false },
    ],
    events: [],
  });
  assert.equal(summary.survival.minHpPct, 0);
  assert.equal(summary.survival.deadSnapshots, 1);
  assert.match(buildShortReport(summary), /Sinh tồn: HP thấp nhất 0%/);
  const noHp = summarizeProgress({
    snapshots: [{ at: '2026-12-20T08:00:00+07:00', level: 1, exp: 0, power: 1 }],
    events: [],
  });
  assert.equal(noHp.survival.minHpPct, null);
  assert.doesNotMatch(buildShortReport(noHp), /Sinh tồn/);
});

import { progressByMap } from '../../prototype/lane17-data/progress-ledger.mjs';

test('progressByMap attributes segments to starting map', () => {
  const byMap = progressByMap([
    { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, map: 3001 },
    { at: '2026-12-20T10:00:00+07:00', level: 968, exp: 2000, power: 130, map: 3002 },
    { at: '2026-12-20T11:00:00+07:00', level: 968, exp: 2600, power: 140, sceneId: 3002 },
    { at: '2026-12-20T12:00:00+07:00', level: 969, exp: 100, power: 150 },
  ]);
  assert.equal(byMap['3001'].expGained, 2000);
  assert.equal(byMap['3001'].expPerHour, 1000);
  assert.equal(byMap['3001'].powerDelta, 30);
  assert.equal(byMap['3002'].segments, 2);
  assert.equal(byMap['3002'].expGained, 600);
  assert.equal(byMap.unknown, undefined);
});

test('report names best and worst EXP maps from byMap', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, map: 3001 },
      { at: '2026-12-20T09:00:00+07:00', level: 968, exp: 2000, power: 110, map: 3002 },
      { at: '2026-12-20T10:00:00+07:00', level: 968, exp: 2500, power: 120, map: 3002 },
    ],
    events: [],
  });
  assert.equal(summary.byMap['3001'].expPerHour, 2000);
  const report = buildShortReport(summary);
  assert.match(report, /Map hiệu quả nhất: 3001/);
  assert.match(report, /kém nhất 3002/);
});

test('human touches normalised by estimated online hours with gap cap', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T09:00:00+07:00', level: 968, exp: 100, power: 110 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 200, power: 120 },
    ],
    events: [
      { at: '2026-12-20T08:30:00+07:00', kind: 'human_touch', reason: 'manual_revive' },
      { at: '2026-12-20T08:45:00+07:00', kind: 'human_touch', reason: 'manual_revive' },
      { at: '2026-12-20T09:15:00+07:00', kind: 'human_touch', reason: 'approve_update' },
    ],
  });
  // 1h + min(2h, 11h) = 3h online ước; 3 chạm / 3h = 1
  assert.equal(summary.human.onlineHours, 3);
  assert.equal(summary.human.perOnlineHour, 1);
  assert.match(buildShortReport(summary), /1\/giờ online/);
});

test('incidents per online hour uses same capped estimate', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T10:00:00+07:00', level: 968, exp: 100, power: 110 },
    ],
    events: [
      { at: '2026-12-20T08:30:00+07:00', kind: 'incident', reason: 'freeze', recoveredBy: 'auto', durationMs: 30000 },
      { at: '2026-12-20T09:00:00+07:00', kind: 'incident', reason: 'dead', recoveredBy: 'auto', durationMs: 60000 },
      { at: '2026-12-20T09:30:00+07:00', kind: 'incident', reason: 'disconnect', recoveredBy: 'human' },
      { at: '2026-12-20T09:45:00+07:00', kind: 'incident', reason: 'freeze', recoveredBy: 'auto', durationMs: 10000 },
    ],
  });
  assert.equal(summary.human.onlineHours, 2);
  assert.equal(summary.recovery.incidentsPerOnlineHour, 2);
  assert.match(buildShortReport(summary), /2 sự cố\/giờ online/);
});

test('vip level measured only, increase warns for spend review', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, vipLevel: 10 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, curSvipLv: 11 },
    ],
    events: [],
  });
  assert.equal(summary.vip.delta, 1);
  assert.ok(summary.warnings.some((w) => /VIP tăng 10 → 11/.test(w)));
  const flat = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, vipLevel: 10 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, vipLevel: 10 },
    ],
    events: [],
  });
  assert.equal(flat.vip.delta, 0);
  assert.ok(!flat.warnings.some((w) => /VIP tăng/.test(w)));
});

test('guild contri delta and per-day rate in summary and report', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, contri: 5000 },
      { at: '2026-12-21T08:00:00+07:00', level: 968, exp: 5, power: 110, contri: 5600 },
    ],
    events: [],
  });
  assert.equal(summary.guild.contriDelta, 600);
  assert.equal(summary.guild.contriPerDay, 600);
  assert.match(buildShortReport(summary), /Cống hiến bang:/);
});

test('premium currency drop warns, ordinary resource drop does not', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, resources: { ingot: 1000, xj: 50, copper: 999999 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, resources: { ingot: 800, xj: 50, copper: 100 } },
    ],
    events: [],
  });
  assert.ok(summary.warnings.some((w) => /KNB\/Nguyên Bảo giảm 200/.test(w)));
  assert.ok(!summary.warnings.some((w) => /Tiên Ngọc giảm/.test(w)));
  assert.ok(!summary.warnings.some((w) => /copper/.test(w)));
});

test('occ context captured and change flagged', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, occ: 3 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, occ: 3 },
    ],
    events: [],
  });
  assert.equal(summary.context.occ, 3);
  assert.equal(summary.context.occChanged, false);
  assert.match(buildShortReport(summary), /Nghề \(occ\): 3/);
});

test('bounded attrs map and deltas, non-numeric dropped', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, attrs: { atk: 1000, critRate: 25, junk: 'x' } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, attrs: { atk: 1250, critRate: 25, newAttr: 7 } },
    ],
    events: [],
  });
  assert.equal(summary.attrDeltas.atk, 250);
  assert.equal(summary.attrDeltas.critRate, 0);
  assert.equal(summary.attrDeltas.newAttr, undefined);
  assert.equal(summary.attrDeltas.junk, undefined);
});

test('item count deltas include appeared and disappeared items', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, items: { potion: 10, scroll: 3 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, items: { potion: 25, gem: 2 } },
    ],
    events: [],
  });
  assert.equal(summary.itemDeltas.potion, 15);
  assert.equal(summary.itemDeltas.scroll, -3);
  assert.equal(summary.itemDeltas.gem, 2);
});

test('report lists top item changes by absolute delta', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, items: { potion: 10, scroll: 30 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, items: { potion: 110, scroll: 5 } },
    ],
    events: [],
  });
  assert.match(buildShortReport(summary), /Vật phẩm đổi nhiều nhất: potion \+100, scroll -25/);
});

test('rank deltas bounded, negative means climbed', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, ranks: { power: 120, arena: 45, bad: 0 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, ranks: { power: 98, arena: 50 } },
    ],
    events: [],
  });
  assert.equal(summary.rankDeltas.power, -22);
  assert.equal(summary.rankDeltas.arena, 5);
  assert.equal(summary.rankDeltas.bad, undefined);
});

test('report shows rank climbs and drops in plain words', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, ranks: { power: 120, arena: 45 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, ranks: { power: 98, arena: 50 } },
    ],
    events: [],
  });
  assert.match(buildShortReport(summary), /Xếp hạng: power leo 22, arena tụt 5/);
});

test('server context captured, merge/change flagged', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, serverId: 12 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, zoneId: 12 },
    ],
    events: [],
  });
  assert.equal(summary.context.serverId, 12);
  assert.equal(summary.context.serverChanged, false);
});

test('mail pending snapshots counted from hasEml', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, hasEml: true },
      { at: '2026-12-20T12:00:00+07:00', level: 968, exp: 3, power: 105, mailPending: true },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, hasEml: false },
    ],
    events: [],
  });
  assert.equal(summary.mail.pendingSnapshots, 2);
  assert.equal(summary.mail.pendingAtEnd, false);
});

test('pending mail at period end warns, claimed mail does not', () => {
  const pending = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, hasEml: false },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, hasEml: true },
    ],
    events: [],
  });
  assert.ok(pending.warnings.some((w) => /thư chưa nhận/.test(w)));
  const claimed = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, hasEml: true },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, hasEml: false },
    ],
    events: [],
  });
  assert.ok(!claimed.warnings.some((w) => /thư chưa nhận/.test(w)));
});

test('system levels bounded map with deltas (mount/pet/etc)', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, systems: { mount: 12, pet: 30, junk: -1 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, systems: { mount: 13, pet: 30 } },
    ],
    events: [],
  });
  assert.equal(summary.systemDeltas.mount, 1);
  assert.equal(summary.systemDeltas.pet, 0);
  assert.equal(summary.systemDeltas.junk, undefined);
});

test('report lists system level gains only', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, systems: { mount: 12, pet: 30 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, systems: { mount: 14, pet: 30 } },
    ],
    events: [],
  });
  assert.match(buildShortReport(summary), /Hệ thống tăng cấp: mount \+2/);
  assert.doesNotMatch(buildShortReport(summary), /pet \+0/);
});

test('scenario two accounts mixed: server/occ change warns', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, serverId: 12, occ: 3 },
      { at: '2026-12-20T20:00:00+07:00', level: 970, exp: 5, power: 500, serverId: 99, occ: 5 },
    ],
    events: [],
  });
  assert.ok(summary.warnings.some((w) => /Server đổi 12 → 99/.test(w)));
  assert.ok(summary.warnings.some((w) => /Nghề đổi 3 → 5/.test(w)));
});

test('scenario bag full at end warns, counted separately', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, bagFull: false },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 5, power: 110, bagFull: true },
    ],
    events: [],
  });
  assert.equal(summary.bag.fullSnapshots, 1);
  assert.equal(summary.bag.fullAtEnd, true);
  assert.ok(summary.warnings.some((w) => /Túi đầy/.test(w)));
});

test('scenario duplicate snapshot same instant across timezones deduped', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T01:00:00Z', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [],
  });
  assert.equal(summary.period.snapshots, 2);
  assert.equal(summary.progress.exp.gained, 60);
  assert.ok(summary.warnings.some((w) => /trùng mốc/.test(w)));
});

test('scenario two tabs diverge at same instant: conflict named', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T01:00:00Z', level: 970, exp: 0, power: 500 },
      { at: '2026-12-20T20:00:00+07:00', level: 970, exp: 60, power: 560 },
    ],
    events: [],
  });
  assert.ok(summary.warnings.some((w) => /Lệch giá trị: level 968≠970, power 100≠500/.test(w)));
});

test('scenario clock skew: future snapshot warns', () => {
  const now = Date.parse('2026-12-20T20:00:00+07:00');
  const summary = summarizeProgress({
    snapshots: [
      { at: now - 3600000, level: 968, exp: 0, power: 100 },
      { at: now + 30 * 60000, level: 968, exp: 60, power: 160 },
    ],
    events: [],
  }, { now });
  assert.ok(summary.warnings.some((w) => /tương lai 30 phút/.test(w)));
});

test('scenario out-of-order snapshots and late event sorted, delta stable', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
    ],
    events: [
      { at: '2026-12-20T18:00:00+07:00', kind: 'incident', reason: 'map_stuck', recoveredBy: 'auto' },
      { at: '2026-12-20T09:00:00+07:00', kind: 'incident', reason: 'popup_block', recoveredBy: 'auto' },
    ],
  });
  assert.equal(summary.progress.exp.gained, 60);
  assert.equal(summary.progress.power.delta, 60);
  assert.ok(summary.warnings.some((w) => /2 mẫu\/event đến không thứ tự/.test(w)));
});

test('scenario partial data still concludes with confidence level', () => {
  const clean = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 120 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(clean.confidence.level, 'cao');
  const messy = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T20:00:00+07:00', level: 970, exp: 60, power: 500, serverId: 99 },
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, serverId: 12 },
      { at: '2026-12-20T08:00:00+07:00', level: 969, exp: 0, power: 300, serverId: 12 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.notEqual(messy.confidence.level, 'cao');
  assert.ok(messy.confidence.dataWarnings >= 2);
  assert.equal(summarizeProgress({ snapshots: [], events: [] }).confidence.level, 'thấp');
});

test('scenario low confidence report states it up front', () => {
  const messy = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T20:00:00+07:00', level: 970, exp: 60, power: 500, serverId: 99 },
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, serverId: 12 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.match(buildShortReport(messy), /Độ tin dữ liệu: (khá|thấp)/);
  const clean = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 120 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.doesNotMatch(buildShortReport(clean), /Độ tin dữ liệu/);
});

test('scenario abnormal power jump in one segment warns', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T09:00:00+07:00', level: 968, exp: 10, power: 400 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 420 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.ok(summary.warnings.some((w) => /Lực chiến nhảy bất thường 100 → 400/.test(w)));
});

test('scenario abnormal level jump in one segment warns', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T09:00:00+07:00', level: 990, exp: 0, power: 110 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T09:05:00+07:00') });
  assert.ok(summary.warnings.some((w) => /Cấp nhảy bất thường 968 → 990/.test(w)));
});

test('scenario EXP drop same level not counted negative', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 100, power: 100 },
      { at: '2026-12-20T09:00:00+07:00', level: 968, exp: 40, power: 110 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 90, power: 160 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.progress.exp.gained, 50);
  assert.equal(summary.progress.exp.unknownSegments, 1);
  assert.ok(summary.warnings.some((w) => /EXP tụt trong cùng cấp 968/.test(w)));
});

test('scenario negative resource value warns as read error', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, resources: { copper: -5, ingot: 10 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160, resources: { copper: 100, ingot: 10 } },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.ok(summary.warnings.some((w) => /Tài nguyên âm \(copper\)/.test(w)));
});

test('scenario HP above maxHp clamped and warned', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, hp: 1500, maxHp: 1000 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160, hp: 500, maxHp: 1000 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.survival.minHpPct, 50);
  assert.ok(summary.warnings.some((w) => /HP vượt maxHp/.test(w)));
});

test('scenario negative lag excluded and warned', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100, lag: { probeDriftEmaMs: -20, driftEmaMs: 10 } },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160, lag: { probeDriftEmaMs: 20, driftEmaMs: 10 } },
    ],
    events: [],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.ok(summary.warnings.some((w) => /Lag âm/.test(w)));
  assert.ok(summary.lag.probeDrift.meanMs >= 0);
});

test('scenario negative incident duration excluded and warned', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [
      { at: '2026-12-20T09:00:00+07:00', kind: 'incident', module: 'm', reason: 'a', recoveredBy: 'auto', durationMs: -5000 },
      { at: '2026-12-20T10:00:00+07:00', kind: 'incident', module: 'm', reason: 'b', recoveredBy: 'auto', durationMs: 60000 },
    ],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.recovery.meanAutoRecoveryMs, 60000);
  assert.ok(summary.warnings.some((w) => /durationMs âm/.test(w)));
});

test('scenario NaN/Infinity reward not exported, negative reward is valid learning', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [
      { at: '2026-12-20T09:00:00+07:00', kind: 'decision', domain: 'skill', context: 'boss', arm: 'a', outcome: { confirmed: true, reward: NaN } },
      { at: '2026-12-20T10:00:00+07:00', kind: 'decision', domain: 'skill', context: 'boss', arm: 'b', outcome: { confirmed: true, reward: Infinity } },
      { at: '2026-12-20T11:00:00+07:00', kind: 'decision', domain: 'skill', context: 'boss', arm: 'c', outcome: { confirmed: true, reward: -50 } },
    ],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.decisions.exportedForLearning, 1);
  assert.ok(summary.warnings.some((w) => /2 decision reward không phải số hữu hạn/.test(w)));
});

test('scenario duplicate decision exported once', () => {
  const decision = { at: '2026-12-20T09:00:00+07:00', kind: 'decision', domain: 'skill', context: 'boss', arm: 'a', outcome: { confirmed: true, reward: 100 } };
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [decision, { ...decision }],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.decisions.exportedForLearning, 1);
  assert.ok(summary.warnings.some((w) => /decision trùng/.test(w)));
});

test('scenario duplicate incident from two sources counted once', () => {
  const incident = { at: '2026-12-20T09:00:00+07:00', kind: 'incident', module: '93-freeze-heal', reason: 'cast_frozen', recoveredBy: 'auto', durationMs: 30000 };
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [incident, { ...incident }],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.recovery.incidents, 1);
  assert.ok(summary.warnings.some((w) => /event trùng hai nguồn/.test(w)));
});

test('scenario duplicate human_touch counted once', () => {
  const touch = { at: '2026-12-20T09:00:00+07:00', kind: 'human_touch', module: 'ops', reason: 'approve_update' };
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [touch, { ...touch }, { ...touch, at: '2026-12-20T10:00:00+07:00' }],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.human.touches, 2);
});

test('scenario events outside snapshot period excluded from rates', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-20T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [
      { at: '2026-12-19T09:00:00+07:00', kind: 'incident', module: 'm', reason: 'old', recoveredBy: 'human' },
      { at: '2026-12-20T09:00:00+07:00', kind: 'incident', module: 'm', reason: 'now', recoveredBy: 'auto', durationMs: 1000 },
      { at: '2026-12-21T09:00:00+07:00', kind: 'human_touch', module: 'm', reason: 'future' },
    ],
  }, { now: Date.parse('2026-12-20T20:05:00+07:00') });
  assert.equal(summary.recovery.incidents, 1);
  assert.equal(summary.human.touches, 0);
  assert.ok(summary.warnings.some((w) => /2 event ngoài kỳ snapshot/.test(w)));
});

test('scenario long snapshot gap warns low rate confidence', () => {
  const summary = summarizeProgress({
    snapshots: [
      { at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 },
      { at: '2026-12-21T20:00:00+07:00', level: 968, exp: 60, power: 160 },
    ],
    events: [],
  }, { now: Date.parse('2026-12-21T20:05:00+07:00') });
  assert.ok(summary.warnings.some((w) => /Đứt mẫu snapshot 36 giờ/.test(w)));
  assert.notEqual(summary.confidence.level, 'cao');
});

test('scenario single snapshot many events: rates known, deltas unknown', () => {
  const summary = summarizeProgress({
    snapshots: [{ at: '2026-12-20T08:00:00+07:00', level: 968, exp: 0, power: 100 }],
    events: [
      { at: '2026-12-20T09:00:00+07:00', kind: 'incident', module: 'm', reason: 'a', recoveredBy: 'auto', durationMs: 1000 },
      { at: '2026-12-20T10:00:00+07:00', kind: 'human_touch', module: 'm', reason: 'b' },
    ],
  }, { now: Date.parse('2026-12-20T10:05:00+07:00') });
  assert.equal(summary.recovery.autoRatePct, 100);
  assert.equal(summary.human.touches, 1);
  assert.equal(summary.progress.exp.gained, null);
  assert.equal(summary.confidence.level, 'thấp');
});

test('scenario zero snapshots with events: rates known, progress unknown', () => {
  const summary = summarizeProgress({
    snapshots: [],
    events: [
      { at: '2026-12-20T09:00:00+07:00', kind: 'incident', module: 'm', reason: 'a', recoveredBy: 'human' },
      { at: '2026-12-20T10:00:00+07:00', kind: 'incident', module: 'm', reason: 'b', recoveredBy: 'auto', durationMs: 2000 },
    ],
  }, { now: Date.parse('2026-12-20T10:05:00+07:00') });
  assert.equal(summary.recovery.incidents, 2);
  assert.equal(summary.recovery.autoRatePct, 50);
  assert.equal(summary.progress.power.delta, null);
  assert.equal(summary.confidence.level, 'thấp');
});
