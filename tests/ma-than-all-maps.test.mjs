import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, 'esm/modules', file), 'utf8');

const maThan = read('09-tq-ma-than.mjs');
const rage = read('79-mathan-rage.mjs');
const transform = read('13-transform-skills.mjs');
const control = read('72-desktop-control.mjs');

// Ma Thần must behave the same on every map. Two independent things used to
// make it Thiên Quan-only: a hard scene check in the transform path, and a
// rage-threshold guard that dead-ended wherever cfg 92001 is absent.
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
