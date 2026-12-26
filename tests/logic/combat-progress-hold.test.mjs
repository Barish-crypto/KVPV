import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
globalThis.window = globalThis;
const sceneMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?progress-hold=1');
const decide = sceneMod.combatProgressHoldDecision;

// Live 2026-12-26 10:26 Abigail: "dang danh sao no tu thoat vay" --
// Linh Lung train 305, Ly Hoa Yeu Long HP 88%->54% falling, scene
// flipped to a sea farm map mid-fight.
const fighting = { currentSceneId: 2991, farRing: true, targetLive: true, progressIdleMs: 2000, trustedAgeMs: -1 };

test('exit and foreign entry held while far-ring HP falling', () => {
  assert.equal(decide([0, 1], fighting).hold, true);
  assert.equal(decide([0, 1], fighting).reason, 'combat_progress_hold');
  assert.equal(decide([1006, 1], fighting).hold, true); // farm scene-steal
});

test('event rank1 / manual TQ force / dead / trusted click pass', () => {
  assert.equal(decide([0, 1], { ...fighting, eventHold: true }).hold, false);
  assert.equal(decide([2162, 1], { ...fighting, bigEvent: true }).hold, false);
  assert.equal(decide([0, 1], { ...fighting, manualTqForce: true }).hold, false);
  assert.equal(decide([0, 1], { ...fighting, dead: true }).hold, false);
  assert.equal(decide([0, 1], { ...fighting, trustedAgeMs: 1000 }).hold, false);
});

test('stall, dead target, same-map and stage entry pass', () => {
  // HP flat 15s+: farm-stall exit path (30s) not blocked
  assert.equal(decide([0, 1], { ...fighting, progressIdleMs: 30000 }).hold, false);
  // boss killed: next-floor / floor-complete exit passes immediately
  assert.equal(decide([0, 1], { ...fighting, targetLive: false }).hold, false);
  assert.equal(decide([2992, 1], { ...fighting, targetLive: false }).hold, false);
  assert.equal(decide([2991, 1], fighting).hold, false); // same-map reenter
  assert.equal(decide([2011, 1], fighting).hold, false); // TQ direct
  assert.equal(decide([0, 1], { ...fighting, farRing: false }).hold, false);
});

test('wrapper + freeze status wiring pinned, guard v11', () => {
  const s02 = read('esm/modules/02-scene.mjs');
  assert.match(s02, /GUARD_VERSION=11/);
  assert.match(s02, /combatProgressHoldDecision\(args,\{/);
  assert.match(s02, /deferred_combat_progress/);
  const s93 = read('esm/modules/93-freeze-heal.mjs');
  assert.match(s93, /S\.targetLive = targetLive; S\.targetHp = scene\.hp;/);
  assert.match(s93, /targetLive: S\.targetLive, targetHp: S\.targetHp,/);
});
