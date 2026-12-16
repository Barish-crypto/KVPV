/* Overlap2 Task B: remaining native hook guards migrated to KVPV_HOOK_CHAIN.
 *   node --test tests/logic/overlap2-hooks.test.mjs
 * Static owner/fallback assertions per module + behavioral splice checks
 * against the real chain from 02-scene using the same guard pattern
 * (handler(next,self,args), remove-by-owner, legacy identity fallback).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
globalThis.window = globalThis;
const scene = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?overlap2=1');

// file -> owners that must appear in both install and remove/status paths
const MIGRATED = {
  '12-basic-outside.mjs': [
    '12-basic-outside', // bind: isCooldown + _f7t + combat
    '12-basic-outside-road-combat',
    '12-basic-outside-road-selector',
  ],
  '07-tuyet-hoc.mjs': ['07-tuyet-hoc'], // _f7t + combat
  '23-beast-island.mjs': ['23-beast-island-model', '23-beast-island'],
  '71-kiem-khieu-basic.mjs': ['71-kiem-khieu-basic'],
  '84-basic310-universal.mjs': ['84-basic310-universal'],
  '85-le-hoi-khu-thu-boss.mjs': ['85-le-hoi-khu-thu-boss'],
  '86-dinh-cao-basic-combo.mjs': ['86-dinh-cao-basic-combo'], // _f7t + combat
  '86-tien-duyen-dai-chien.mjs': ['86-tien-duyen-dai-chien'], // hook() helper
};

test('migrated modules install via chain and remove by owner, with legacy fallback', () => {
  for (const [file, owners] of Object.entries(MIGRATED)) {
    const src = read(file);
    assert.match(src, /KVPV_HOOK_CHAIN\?\.install\?\./, `${file}: chain install`);
    assert.match(src, /KVPV_HOOK_CHAIN\?\.remove\?\./, `${file}: chain remove`);
    // Fallback when chain is unavailable/rejects: legacy wrapper tagged with owner.
    assert.match(src, /__KVPV_HOOK_OWNER/, `${file}: legacy fallback tagged`);
    assert.match(src, /[Cc]hain[:=](true|false)/, `${file}: records chain vs legacy`);
    for (const owner of owners) {
      const uses = src.split(`'${owner}'`).length - 1;
      assert.ok(uses >= 2, `${file}: owner ${owner} used for install+remove (got ${uses})`);
    }
  }
});

test('transient getActionTween wraps use unique chain owners (reentrancy-safe)', () => {
  assert.match(read('12-basic-outside.mjs'), /'12-basic-outside-road-tween-'\+/);
  assert.match(read('71-kiem-khieu-basic.mjs'), /'71-kiem-khieu-basic-tween-'\+/);
});

test('modules without native hooks stay hook-free', () => {
  for (const file of ['07-hitrun-compat.mjs', '71-kiem-khieu.mjs']) {
    const src = read(file);
    assert.doesNotMatch(src, /KVPV_HOOK_CHAIN/, `${file}: no chain hooks`);
    // Only the __captureESMFunction name defineProperty is allowed.
    const defines = src.split('\n').filter(l => l.includes('Object.defineProperty'));
    assert.ok(defines.every(l => l.includes('"name"')), `${file}: no method wrapping`);
  }
});

test('12 isPlaying accessor is documented as not chain-migratable', () => {
  const src = read('12-basic-outside.mjs');
  assert.match(src, /isPlaying is an accessor, not a function: KVPV_HOOK_CHAIN install rejects/);
});

test('guard pattern: buried guard removal splices, filter semantics preserved', () => {
  const chain = scene.createHookChain();
  const calls = [];
  const combat = { combat(skill) { calls.push('native:' + skill); return skill; } };
  const native = combat.combat;
  // Two migrated-style guards stacked on the same native method.
  const guard = blocked => (next, self, args) => {
    if (args[0] === blocked) { calls.push('blocked:' + blocked); return undefined; }
    return next(...args);
  };
  chain.install(combat, 'combat', '84-basic310-universal', guard(9999));
  chain.install(combat, 'combat', '85-le-hoi-khu-thu-boss', guard(8888));
  assert.equal(combat.combat(8001), 8001);
  assert.equal(combat.combat(9999), undefined, 'lower guard still filters under upper');
  assert.equal(combat.combat(8888), undefined, 'upper guard filters');
  // Remove the buried guard: upper must now delegate straight to native.
  assert.equal(chain.remove(combat, 'combat', '84-basic310-universal'), true);
  assert.equal(combat.combat(9999), 9999, 'removed guard never resurrects');
  assert.equal(combat.combat(8888), undefined, 'remaining guard still filters');
  assert.equal(chain.remove(combat, 'combat', '85-le-hoi-khu-thu-boss'), true);
  assert.equal(combat.combat, native, 'original restored by identity');
});

test('guard pattern: this-binding and arguments preserved through chain', () => {
  const chain = scene.createHookChain();
  const selector = {
    tag: 'sel',
    _f7t(active, common, mode) { return [this.tag, active, common, mode]; },
  };
  // Factory-style wrapper as in 07/12/86-tien: wrap(nextFn) recreated per call.
  const factory = nativeFn => function (active, common, mode) {
    if (mode !== 1) return -1;
    return nativeFn.call(this, active, common, mode);
  };
  chain.install(selector, '_f7t', '07-tuyet-hoc',
    (next, self, args) => factory((...a) => next(...a)).apply(self, args));
  assert.deepEqual(selector._f7t([1], [2], 1), ['sel', [1], [2], 1]);
  assert.equal(selector._f7t([1], [2], 2), -1);
  chain.remove(selector, '_f7t', '07-tuyet-hoc');
  assert.deepEqual(selector._f7t([1], [2], 2), ['sel', [1], [2], 2]);
});

test('chain rejects accessor and non-configurable targets so legacy fallback runs', () => {
  const chain = scene.createHookChain();
  const accessor = {};
  Object.defineProperty(accessor, 'isPlaying', { configurable: true, get: () => false });
  assert.equal(chain.install(accessor, 'isPlaying', '12-basic-outside', () => true), null);
  const locked = {};
  Object.defineProperty(locked, 'combat', {
    configurable: false, writable: true, value: () => 'native',
  });
  assert.equal(chain.install(locked, 'combat', '84-basic310-universal', () => 'x'), null,
    'non-configurable: chain refuses, module legacy path decides');
  assert.equal(locked.combat(), 'native', 'target untouched by failed install');
});
