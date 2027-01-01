/* EXP pho ban ngay len tren luon (Abigail 2026-12-26): rank 3, sau
 * big event 1 + dung luyen 2, truoc thi luyen 6/daily 30/red-dot 35/
 * farm 40, tren moi duong xep viec. Pair flow EXP giu nguyen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?expprio=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('arbitrateWork: EXP rank 3 preempts farm/trial spot, yields to event/smelt', () => {
  const d = bm.arbitrateWork({signal: 'exp', hasTarget: true, progressAgeMs: 1000});
  assert.equal(d.rank, 3);
  assert.equal(d.action, 'yield');
  const vsTrial = bm.arbitrateWork({signal: 'exp', currentKind: 'daily_trial',
    hasTarget: true, progressAgeMs: 1000});
  assert.equal(vsTrial.action, 'yield');
  for (const kind of ['event', 'smelt']) {
    const hold = bm.arbitrateWork({signal: 'exp', currentKind: kind,
      hasTarget: true, progressAgeMs: 1000});
    assert.equal(hold.action, 'hold', kind);
  }
});
test('remainingWork: event 1 < smelt 2 < EXP 3 < trial 6 < daily 30 < red-dot 35', () => {
  const r = bm.livePlanRemainingWork({blocking: [
    {source: 'red_dot', id: 'r'}, {source: 'daily', id: 'exp', rank: 30},
    {source: 'daily_trial', id: 't'}, {source: 'daily', id: 'd'},
    {source: 'smelt', id: 's'}, {source: 'event', id: 'e'}],
    deferred: [], excluded: []}, {now: 0});
  assert.deepEqual(r.plannedOrder,
    ['event:e', 'smelt:s', 'daily:exp', 'daily_trial:t', 'daily:d', 'red_dot:r']);
  assert.equal(r.plan[2].rank, 3);
});
test('contextSummary: EXP next after event/smelt, before trial/daily', () => {
  const ctx = bm.contextSummary({remainingWork: [
    {id: 'daily_trial', rank: 6, ev: 99}, {id: 'exp', rank: 30, ev: 1},
    {id: 'quest', rank: 30, ev: 99}]});
  assert.equal(ctx.next.id, 'exp');
  assert.equal(ctx.next.rank, 3);
});
test('daily core: EXP item rank 3, dispatch smelt -> EXP -> red gate', () => {
  const daily = fs.readFileSync(path.join(ROOT, 'esm/modules/03-daily-core.mjs'), 'utf8');
  const smelt = daily.indexOf('const b = smeltData();');
  const exp = daily.indexOf('if (C.enableExp && t >= due.exp');
  const red = daily.indexOf('if (C.redFirst && t >= redGate.retryAfter)');
  assert.ok(smelt > 0 && exp > smelt && red > exp, '03 order smelt -> EXP -> red gate');
  // Pair flow giu nguyen: leader tao phong EXP.
  assert.match(daily, /creSerAreRoom\(\[2,'EXP 4 ACC',2091/);
  assert.match(daily, /rank:id==='exp'\?3:slots\?5:30/);
  // 04-engine removed; EXP room creation lives in 03 only.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  const defs = fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(f => f.endsWith('.mjs'))
    .filter(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8').includes('EXP 4 ACC'));
  assert.deepEqual(defs, ['03-daily-core.mjs'], 'single EXP dispatch owner');
});
