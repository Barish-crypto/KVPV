/* Offline: one cast owner. 92 is opt-in, optimized package is default.
 *   node --test tests/logic/cast-owner.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '12345';
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timers = [];
globalThis.setTimeout = (fn) => { timers.push(fn); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis._Ba = { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } };

test('92 does not auto-arm at init; optimized senders are not suppressed', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/92-recursive-cast.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_RECURSIVE_CAST;
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().singularity, false);
  assert.notEqual(globalThis.KVPV_RECURSIVE_CAST_RUNNING, true,
    'RUNNING flag off => 08/09/50 package senders do not yield');

  // Plain start() (desktop control, profile-on) is fallback standby only:
  // it must not steal cast ownership from the skill package (08/50).
  api.start();
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().singularity, false);
  assert.equal(api.status().reason, 'fallback_standby_package_owner');
  assert.notEqual(globalThis.KVPV_RECURSIVE_CAST_RUNNING, true);

  // Explicit opt-in starts it, and only then do other senders yield.
  api.start({ singularity: true });
  assert.equal(api.status().enabled, true);
  assert.equal(globalThis.KVPV_RECURSIVE_CAST_RUNNING, true);

  // Universal halt stops it within one tick and releases suppression.
  globalThis.__KVPV_UNIVERSAL_HALTED = true;
  const step = timers[timers.length - 1]; step();
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().reason, 'universal_halt');
  assert.equal(globalThis.KVPV_RECURSIVE_CAST_RUNNING, false);

  // Actor change also stops it; it never casts on a foreign actor.
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  api.start({ singularity: true });
  assert.equal(api.status().enabled, true);
  globalThis._Ba._rJ._O$.ins.actorId = '99999';
  timers[timers.length - 1]();
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().reason, 'actor_changed');
  assert.equal(globalThis.KVPV_RECURSIVE_CAST_RUNNING, false);
});

test('optimized senders yield only while 92 is actually running (source pin)', () => {
  for (const f of ['08-range-evidence.mjs', '09-combat-engine.mjs', '50-companion-combat.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.match(src, /KVPV_RECURSIVE_CAST_RUNNING===true/, f);
  }
});

test('skill package always on despite manual-off/old profile (source pin)', () => {
  const ctl = fs.readFileSync(path.join(ROOT, 'esm/modules/72-desktop-control.mjs'), 'utf8');
  assert.match(ctl, /ALWAYS_ON_FILES=new Set\(\['08-range-evidence\.js','50-companion-combat\.js'\]\)/);
  assert.match(ctl, /const moduleOn=file=>ALWAYS_ON_FILES\.has\(file\)\|\|moduleSettings\[file\]===true/);
  const host = fs.readFileSync(path.join(ROOT, 'live/module-dashboard.cjs'), 'utf8');
  assert.match(host, /file === '08-range-evidence\.js' \|\| file === '50-companion-combat\.js'/);
});
