/* Làn 9 vòng 4: configure atomic + config người dùng sống qua hot-reload
 * (baseline tự động hoá: reload không tự bật lại thứ đã tắt, config sai
 * không mutate một phần).
 *   node --test tests/logic/infra-lane9-round4.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('far-scope configure is atomic and reload preserves user config', async () => {
  const mod = await load('00-far-scope.mjs', '?lane9r4=1');
  mod.initialize();
  assert.throws(() => globalThis.KVPV_FAR_STANDOFF.configure({ enabled: false, goal: 305 }));
  assert.equal(globalThis.KVPV_FAR_STANDOFF.enabled, true, 'failed configure did not disable standoff');
  assert.equal(globalThis.KVPV_FAR_STANDOFF.goal, 310, 'goal stays fixed at 310');
  assert.throws(() => globalThis.KVPV_TQ_FOCUS.configure({ enabled: true, nightAuto: 'yes' }));
  assert.equal(globalThis.KVPV_TQ_FOCUS.enabled, false, 'failed TQ focus configure did not apply enabled');
  globalThis.KVPV_FAR_STANDOFF.configure({ enabled: false, goal: 310 });
  assert.equal(globalThis.KVPV_FAR_STANDOFF.enabled, false, 'repeating 310 is a harmless no-op');
  globalThis.KVPV_TQ_FOCUS.configure({ nightAuto: true });
  globalThis.KVPV_FAR_SCOPE.setAnyMap(false);
  mod.initialize();
  assert.equal(globalThis.KVPV_FAR_STANDOFF.enabled, false, 'melee opt-in survives reload');
  assert.equal(globalThis.KVPV_TQ_FOCUS.nightAuto, true, 'nightAuto survives reload');
  assert.equal(globalThis.KVPV_FAR_SCOPE.anyMap, false, 'anyMap off survives reload');
  globalThis.KVPV_FAR_STANDOFF.configure({ enabled: true });
  globalThis.KVPV_TQ_FOCUS.configure({ nightAuto: false });
  globalThis.KVPV_FAR_SCOPE.setAnyMap(true);
});

test('skill-pacing configure is atomic and reload preserves user config', async () => {
  const mod = await load('00-skill-pacing.mjs', '?lane9r4=1');
  mod.initialize();
  const th = globalThis.KVPV_TH_POLICY;
  assert.throws(() => th.configure({ enabled: false, tower: { minGapMs: -1 } }));
  assert.equal(th.status().enabled, true, 'failed TH configure did not disable TH policy');
  const ma = globalThis.KVPV_MOVE_ATTACK;
  const before = ma.status().smartForScope;
  assert.throws(() => ma.configure({ smart: { enabled: false }, farArcOnEntry: { ms: -5 } }));
  assert.equal(ma.status().smartForScope, before, 'failed move-attack configure did not apply smart');
  ma.configure({ enabled: false });
  th.configure({ enabled: false, minGapMs: 123 });
  globalThis.KVPV_TQ_OUTSIDE_RANGE_GOAL = 177;
  mod.initialize();
  assert.equal(globalThis.KVPV_MOVE_ATTACK.enabled(), false, 'move-attack off survives reload');
  assert.equal(globalThis.KVPV_MOVE_ATTACK.status().active, false, 'orbit not restarted after reload');
  assert.equal(globalThis.KVPV_TH_POLICY.status().enabled, false, 'TH off survives reload');
  assert.equal(globalThis.KVPV_TH_POLICY.status().baseMinGapMs, 123, 'TH tuning survives reload');
  assert.equal(globalThis.KVPV_TQ_OUTSIDE_RANGE_GOAL, 177, 'console tuning survives reload');
  globalThis.KVPV_MOVE_ATTACK.stop('test');
  globalThis.KVPV_COMBAT_VISUAL?.stop?.();
});
