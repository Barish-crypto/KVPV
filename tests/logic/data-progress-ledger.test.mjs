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
