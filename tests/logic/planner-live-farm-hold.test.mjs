/* Planner live + bo-bai fix (Abigail 2026-12-21): progressing farm target
 * holds the bai against weak signals and mandatory rest; only higher-rank
 * real work or 30s stall/no target yields. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?plannerlive=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;
const prog = {hasTarget: true, progressAgeMs: 5000};

test('live planner holds bai vs weak signals and mandatory rest', () => {
  for (const signal of ['farm_rest', 'beast_eta', 'team_eta', 'ui_lease'])
    assert.equal(bm.arbitrateWork({signal, ...prog}).action, 'hold', signal);
});
test('higher-rank real work still preempts progressing farm', () => {
  for (const signal of ['event', 'quest', 'daily', 'scene_lease', 'beast_reward', 'red_dot'])
    assert.equal(bm.arbitrateWork({signal, ...prog}).action, 'yield', signal);
});
test('30s stall or no target yields to rest/weak signals', () => {
  assert.equal(bm.arbitrateWork({signal: 'farm_rest', hasTarget: true, progressAgeMs: 30000}).action, 'yield');
  assert.equal(bm.arbitrateWork({signal: 'farm_rest', hasTarget: false, progressAgeMs: 0}).action, 'yield');
  assert.equal(bm.arbitrateWork({signal: 'beast_eta', hasTarget: true, progressAgeMs: 45000}).reason, 'stall_30s_no_progress');
});
test('livePlanRemainingWork is live mode, planner status counts holds', () => {
  const r = bm.livePlanRemainingWork({blocking: [{source: 'daily', id: 'x'}], deferred: [], excluded: []}, {now: 0});
  assert.equal(r.mode, 'live');
  assert.ok(bm.plannerLiveStatus().holds >= 4);
});
test('farmGate consumes arbitrateWork for signal and rest', () => {
  const farm = fs.readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
  assert.match(farm, /KVPV_BOT_MANAGER\?\.arbitrateWork/);
  assert.match(farm, /farmArbitrate\('farm_rest',now\)\.action==='hold'/);
  assert.match(farm, /farmArbitrate\(F\.signal,now\)\.action==='hold'/);
  assert.match(farm, /progressLowestHp/);
});
