/* Live 2026-12-14 22:06: inside Thien Quan (Thien Kiep type-35 stage,
 * reads as common scene, isInMission flickers off between waves) the
 * Pho Ban EXP panel opened and stayed >2 min at 0/2, blocking automation.
 * Far-ring inside must never read as idle/safe, and a panel adventure
 * opened for an objective must timeout-close. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('red-dot safe context and adventure idle exclude far ring', () => {
  const s = read('esm/modules/01-red-dot-module.mjs');
  assert.ok(s.includes('function inFarRing()'));
  assert.ok(s.includes('if (inFarRing()) return false;'));
  assert.ok(s.includes('const idleNow = () => !inFarRing()'));
});

test('adventure objective panel timeout-closes only own panel', () => {
  const s = read('esm/modules/01-red-dot-module.mjs');
  assert.ok(s.includes('T.openedPanel = { id, at: Date.now(), key }'));
  assert.ok(s.includes('T.openedPanel.at > 20000'));
  assert.ok(s.includes('close?.(T.openedPanel.id)'));
  assert.ok(s.includes("objective_panel_timeout_closed"));
});

test('team coordinator never starts EXP room inside far ring', () => {
  const s = read('esm/modules/46-team-coordinator.mjs');
  assert.ok(s.includes("inside===true)return 'in_far_ring'"));
  // EXP quota gate unchanged: no room at 0 attempts
  assert.ok(s.includes("reason:'no_main_exp_attempts'"));
});

test('daily defers other dungeons inside Thien Quan (no switch banner)', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.ok(s.includes('isCommonScene === true && !inFarRing()'));
  // Untimed daily still defers in far ring; only the timed big-event
  // switch runs there (Abigail 2026-12-20: Dao Tri never entered from TQ).
  assert.ok(s.includes('if (inFarRing()) { dispatchFixedWindowV102(t,c); return; }'));
  assert.ok(!s.includes('function dispatchFixedWindowV102(t,c){\n    if (inFarRing()) return false;'));
  // 04-engine was deleted; daily dispatch/far-ring deferral must stay
  // single-source in 03 (no duplicate copy in any remaining module).
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!read('esm/manifest.json').includes('04-engine'),
    '04-engine is not in esm/manifest.json');
  const dispatchOwners = fs.readdirSync(path.join(ROOT, 'esm/modules'))
    .filter(n => n.endsWith('.mjs'))
    .filter(f => read('esm/modules/' + f).includes('function dispatchFixedWindowV102('));
  assert.deepEqual(dispatchOwners, ['03-daily-core.mjs']);
});
