import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
// 04-engine (the LINHLUNG922 provider) was removed from the architecture;
// 17/18 keep only optional statusLite probes, so a missing provider must
// read as undefined, never a hard dependency. Pin the removal (P2-11 style).
test('LINHLUNG922 provider removed with 04; 17/18 statusLite probes optional', () => {
  assert.equal(existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), false,
    '04-engine.mjs is absent');
  assert.ok(!readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
  const dir = new URL('../../esm/modules/', import.meta.url);
  for (const f of readdirSync(dir).filter(n => n.endsWith('.mjs')))
    assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'),
      /KVPV_LINHLUNG922\s*=(?!=)/, f + ' must not republish LINHLUNG922');
  assert.match(read('17-linh-lung-th.mjs'), /statusLite\?\.\(\)/);
  assert.match(read('18-supervisors.mjs'), /__getKVPV3\(\)\?\.statusLite\?\.\(\)/);
  assert.doesNotMatch(read('17-linh-lung-th.mjs'), /throw Error\('Thiếu bộ vượt/,
    'manual start must not throw when the tower provider is gone');
});

test('17 manual start without LINHLUNG922 arms in-map, never throws or auto-enters', async () => {
  globalThis.window = globalThis;
  const timers = [];
  globalThis.KVPV_V1 = { timers: {
    setInterval: (fn) => { timers.push(fn); return timers.length; },
    clearInterval: () => {},
  } };
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  globalThis.__KVPV_OWN_ACTOR_ID = '12345';
  let kinds = ['LINH_LUNG'];
  globalThis.KVPV_CONTEXT_BRAIN = {
    manualFarStatus: () => ({ kinds }),
    farRingGate: () => ({ allow: true, reason: 'manual_overlay_linh_lung' }),
  };
  globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: null, current: 1 }) };
  let armed = 0;
  globalThis.KVPV_MODE = { armTianQuan: () => { armed++; }, syncMap: () => {} };
  delete globalThis.KVPV_LINHLUNG922;
  delete globalThis.KVPV_LINHLUNG_TH;
  const mod = await import('../../esm/modules/17-linh-lung-th.mjs');
  mod.initialize();
  const th = globalThis.KVPV_LINHLUNG_TH;
  const started = th.start({ force: true, manualOverlay: true });
  assert.equal(started.enabled, true, 'manual start arms combat/profile');
  // Successor entry in 17: no native cfg in this mock, fail-closed.
  assert.equal(started.reason, 'linh_lung_max_floor_or_no_cfg');
  assert.equal(started.entry.argVerified, false);
  assert.equal(started.tower, undefined, 'no tower provider is republished');
  assert.ok(armed >= 1, 'armTianQuan still runs on the manual path');
  // Manual-only unchanged: without a manual session start is refused.
  kinds = [];
  const refused = th.start({});
  assert.equal(refused.enabled, false);
  assert.equal(refused.autoArmBlocked, 'manual_overlay_required');
  assert.doesNotThrow(() => th.stop());
});
