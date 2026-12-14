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

  // Explicit opt-in starts it, and only then do other senders yield.
  api.start();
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
  api.start();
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
