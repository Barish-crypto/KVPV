/* Dung luyen uu tien (Abigail 2026-12-21): tui gan day/full xu ly ngay
 * truoc train/farm. Rank 2 since 260c76a96 event first (event/boss/
 * thien_quan rank 1, smelt rank 2, truoc trial 6/farm 40),
 * guard gia tri KVPV_SMELT_GUARD giu nguyen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?smeltbag=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('smelt bag full rank 2 preempts progressing farm', () => {
  const d = bm.arbitrateWork({signal: 'smelt_bag_full', hasTarget: true, progressAgeMs: 1000});
  assert.equal(d.rank, 2);
  assert.equal(d.action, 'yield');
});
test('remainingWork plans smelt before quest/red-dot/farm work', () => {
  const r = bm.livePlanRemainingWork({blocking: [
    {source: 'quest', id: 'q'}, {source: 'smelt_bag_full', id: 's'},
    {source: 'red_dot', id: 'r'}], deferred: [], excluded: []}, {now: 0});
  assert.equal(r.plan[0].id, 'smelt_bag_full:s');
  assert.equal(r.plan[0].rank, 2);
});
test('red-dot urgent probe bypasses dispatch hold, guard intact', () => {
  const red = fs.readFileSync(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs'), 'utf8');
  assert.match(red, /smeltBagPressure/);
  assert.match(red, /b\.free <= 5/);
  assert.match(red, /smeltBagFull_/);
  assert.match(red, /KVPV_SMELT_GUARD/);
  assert.match(red, /guard\.filter\(list\)/);
});
test('event-first global: event rank 1 before smelt rank 2 on all paths', () => {
  // arbitrateWork: event signal preempts a progressing smelt spot,
  // smelt signal does not preempt a progressing event spot.
  const ev = bm.arbitrateWork({signal: 'event', currentKind: 'smelt',
    hasTarget: true, progressAgeMs: 1000});
  assert.equal(ev.rank, 1);
  assert.equal(ev.action, 'yield');
  const sm = bm.arbitrateWork({signal: 'smelt_bag_full', currentKind: 'event',
    hasTarget: true, progressAgeMs: 1000});
  assert.equal(sm.rank, 2);
  assert.equal(sm.action, 'hold');
  // shadow/live remainingWork: event planned before smelt even when
  // the owner item carries a stale rank 5.
  const r = bm.livePlanRemainingWork({blocking: [
    {source: 'smelt_bag_full', id: 's'},
    {source: 'event', id: 'e', rank: 5}], deferred: [], excluded: []}, {now: 0});
  assert.deepEqual(r.plannedOrder, ['event:e', 'smelt_bag_full:s']);
  assert.equal(r.plan[0].rank, 1);
  assert.equal(r.plan[1].rank, 2);
  // contextSummary: next is the event, not smelt.
  const ctx = bm.contextSummary({remainingWork: [
    {id: 'smelt', rank: 2, ev: 99}, {id: 'event', rank: 5, ev: 1}]});
  assert.equal(ctx.next.id, 'event');
  assert.equal(ctx.next.rank, 1);
});
