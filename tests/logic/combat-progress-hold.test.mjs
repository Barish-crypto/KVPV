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

test('guard disabled: exit and foreign entry are never held', () => {
  for (const target of [[0, 1], [1006, 1], [2162, 1]]) {
    const r = decide(target, fighting);
    assert.equal(r.hold, false);
    assert.equal(r.reason, 'guard_disabled');
  }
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

test('guard disabled: verified inside TQ is never held for any exit', () => {
  const inside = { ...fighting, verifiedTqInside: true, targetLive: false,
    progressIdleMs: 99999 };
  for (const [target, sig] of [[[0, 1], inside], [[1006, 1], inside],
    [[0, 1], { ...inside, manualTqForce: true }], [[0, 1], { ...inside, trustedAgeMs: 100 }],
    [[0, 1], { ...inside, dead: true }], [[0, 1], { ...inside, stageComplete: true }],
    [[0, 1], { ...inside, eventHold: true }], [[2011, 1], inside]]) {
    const r = decide(target, sig);
    assert.equal(r.hold, false);
    assert.equal(r.reason, 'guard_disabled');
  }
});
