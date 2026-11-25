import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { initialize as initMaThan } from '../esm/modules/09-tq-ma-than.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, 'esm/modules', file), 'utf8');

const maThan = read('09-tq-ma-than.mjs');
const rage = read('79-mathan-rage.mjs');
const transform = read('13-transform-skills.mjs');
const control = read('72-desktop-control.mjs');

// Ma Thần must behave the same on every map. Two independent things used to
// make it Thiên Quan-only: a hard scene check in the transform path, and a
// rage-threshold guard that dead-ended wherever cfg 92001 is absent.
test('start() re-arms the owner after stop without calling Transforming itself', () => {
  const keys = ['window', 'KVPV_TQ_MA_THAN', 'KVPV_V1', 'KVPV_ENTRY_POLICY', 'KVPV_EVENT_PRIORITY'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let started = 0, cleared = 0, notifyOn = 0, notifyOff = 0, transformCalls = 0;
  const model = { sendTrans: false, curStrength: 100, curShowId: 0, isTransforming: () => false };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    __KVPV_USER_UI_UNTIL: 0,
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _s3: { _ZJ: { ins: model }, _Kyt: { ins: { Transforming() { transformCalls++; } } } }
    },
    _C: { _Ba: { instance: { getRole: () => null } } }, // no type-1 boss -> tick never casts
    _d: { _Yct: { _Het: 'combat' } },
    _ft: { _gY: { ins: { getCfgById: () => [0, 0, [100]] } } },
    _Sa: { notify: { on() { notifyOn++; }, off() { notifyOff++; } } },
    setInterval() { started++; return { id: started }; },
    clearInterval() { cleared++; }
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: w },
    KVPV_TQ_MA_THAN: { configurable: true, writable: true, value: null },
    KVPV_V1: { configurable: true, writable: true, value: undefined },
    KVPV_ENTRY_POLICY: { configurable: true, writable: true, value: { manual: false } },
    KVPV_EVENT_PRIORITY: { configurable: true, writable: true, value: { hold: () => false } }
  });

  try {
    initMaThan();
    const api = w.KVPV_TQ_MA_THAN;
    assert.equal(typeof api.start, 'function');
    assert.equal(api.status().enabled, true);
    assert.equal(started, 1, 'boot installed the 100 ms timer');
    assert.equal(notifyOn, 1, 'boot subscribed to the native event');
    assert.equal(transformCalls, 0, 'boot tick must not transform without a type-1 boss');

    api.stop('skill_package_disabled');
    assert.equal(api.status().enabled, false);
    assert.equal(cleared, 1);
    assert.equal(notifyOff, 1);

    const before = transformCalls;
    api.start();
    assert.equal(api.status().enabled, true);
    assert.equal(started, 2, 'timer recreated');
    assert.equal(notifyOn, 2, 'native event re-subscribed');
    assert.equal(transformCalls, before, 'start() must not call Transforming directly');
    api.start();
    assert.equal(started, 2, 'start() is idempotent while enabled');

    assert.match(maThan, /if \(S\.enabled === true\) return status\(\);/);
    assert.match(maThan, /S\.timer = W\.setInterval\(tick, 100\)/);
    assert.match(maThan, /W\._Sa\?\.notify\?\.on\?\.\(5827, S, tick\)/);
    assert.match(maThan, /status, tick, start, stop/);
    api.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('the transform owner carries no map or scene gate', () => {
  const code = maThan.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/THIEN_QUAN/.test(code), 'no Thiên Quan scope check');
  assert.ok(!/FAR_SCOPE/.test(code), 'no far-scope dependency');
  assert.ok(!/intoSce/.test(code), 'no scene index read');
  assert.ok(!/TH300/.test(code), 'no TH300 requirement');
  const scopeBody = code.slice(code.indexOf('function scope()'), code.indexOf('__esmLocal1=scope'));
  assert.ok(scopeBody.length > 0, 'scope() located');
  assert.match(scopeBody, /actorId/);
  assert.match(scopeBody, /__KVPV_UNIVERSAL_HALTED/);
});

test('a missing rage threshold lets the native button decide instead of dead-ending', () => {
  assert.match(maThan, /S\.strengthKnown = Number\.isFinite\(need\) && need > 0 && Number\.isFinite\(energy\)/);
  // The only hard requirement left is the transformation model itself.
  assert.match(maThan, /if \(!m\) \{ say\('native_strength_unavailable'\); return; \}/);
  assert.match(maThan, /if \(S\.strengthKnown && energy < need\) \{/);
  // A known threshold must still hold while charging: this is not a free pass.
  assert.match(maThan, /say\('charging_rage'\); return;/);
  assert.match(maThan, /native_transform_requested_unknown_strength/);
  assert.match(maThan, /strengthKnown: S\.strengthKnown/);
});

test('the summon module never references a map', () => {
  const code = rage.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/THIEN_QUAN|FAR_SCOPE|intoSce|isCommonScene/.test(code));
  assert.match(rage, /if\(W\.KVPV_MATHAN_RAGE!==api\)W\.KVPV_MATHAN_RAGE=api/);
});

test('the secondary transform path is map-agnostic and bounded while moving', () => {
  assert.ok(!/\[14,71\]\.includes\(type\)/.test(transform), 'hard-coded scene clause removed');
  assert.match(transform, /const MOVE_WAIT_MS=1500/);
  assert.match(transform, /if\(Date\.now\(\)-moveSince<MOVE_WAIT_MS\)\{activationReason='waiting_native_movement';return;\}/);
  assert.match(transform, /activationReason='moving_but_attempting'/);
  // Flying is a real state, not a busy mover: it may still block.
  assert.match(transform, /if\(W\._d\?\._Yct\?\._uft\?\.isFlying===true\)\{activationReason='waiting_native_movement';return;\}/);
});

// One module that never publishes its API used to abort the whole profile apply,
// so every module after it in the schema order was silently never installed.
test('a stuck module cannot starve the modules after it', () => {
  // Two loops share this header; the apply loop is the last one.
  const start = control.lastIndexOf('for(const file of Object.keys(schema)){');
  const end = control.indexOf("reason='waiting_local_profile'", start);
  assert.ok(start > 0 && end > start, 'apply loop located');
  const loop = control.slice(start, end);
  assert.ok(loop.length > 1500, 'apply loop captured in full');
  assert.ok(!/reason='waiting_module_api';return;/.test(loop), 'no early return out of the apply loop');
  const deferred = loop.match(/pendingModules\.push\(file\);continue;/g) || [];
  assert.ok(deferred.length >= 4, 'every unready branch defers instead of aborting');
  assert.match(control, /pendingModules:pendingModules\.slice\(-16\)/);
  assert.match(control, /reason=pendingModules\.length\?'waiting_module_api':'desktop_applied'/);
});

// `valid()` is all-or-nothing, so a rejected host profile used to surface as a
// bare "invalid_desktop_profile" with no way to tell which field was wrong.
test('a rejected profile names the failing field', () => {
  assert.match(control, /function invalidReason\(p\)\{/);
  assert.match(control, /return 'unknown_key:'\+extra\.slice\(0,4\)\.join\('\|'\)/);
  assert.match(control, /rejectedProfile=invalidReason\(p\)/);
  assert.match(control, /error='Hồ sơ điều khiển bị từ chối ở trường: '\+rejectedProfile/);
  assert.match(control, /rejectedProfile,'?/);
  // A later accepted profile must clear it, or the warning would be permanent.
  assert.match(control, /rejectedProfile='';/);
});
