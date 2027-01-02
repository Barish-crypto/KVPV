import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(new URL('../../docs/native-hooks.json', import.meta.url), 'utf8'));
// docs/native-hooks.json predates the deletion of 04-engine/07-*/09-tq-ma-than
// (its counts and file lists still include them). Pin the exact current
// static scan here instead: distinct paths, total refs, and the ref count
// of every manifest topHook path. Any drift turns red until the docs
// manifest is regenerated and this pin is updated with it.
const CURRENT = {
  distinctNativePaths: 334,
  totalRefs: 2441,
  topHookRefs: {
    "_Ba._rJ._O$": 260,
    "_Ba._$a._yo": 147,
    "_Ba._$a": 105,
    "_C._Mn._Cn": 101,
    "_Ba._Ic._aQ": 64,
    "_Ba._Co._Mo": 64,
    "_C._Ba": 62,
    "_Ba._sst._Cht": 51,
    "_ft._po": 42,
    "_ft._Y4n": 35,
    "_ft._h$": 26,
    "_Ba._Yo": 27,
    "_Ba._cm._q3t": 22,
    "_Ba._MT": 18,
    "_Ba._zIt._FIt": 14,
    "_ft._gY": 22,
    "_ft.__Z": 10,
    "_Ba._Xo._Ko": 10,
    "_Ba._sst._ist": 19,
    "_Ba.__1": 17,
    "_Ba._ke._Le": 15,
    "_Ba._s3._ZJ": 13,
    "_ft._tY": 13,
    "_Ba._K_t._Z7t": 14,
    "_Ba._Ic._oJ": 9,
    "_Ba._cm._vJ": 10,
    "_Ba._$a._Gr": 14,
    "_Ba._Co._Dit": 10,
    "_Ba._cm._u3t": 11,
    "_Ba._tjt._vjt": 9,
    "_Ba._Jtt._ant": 7,
    "_Ba._YJ._WJ": 10,
    "_Ba._ZE._Jgt": 7,
    "_Ba._ZE._Qgt": 7,
    "_Ba._M4._j6t": 9,
    "_Ba._cm": 8,
    "_Ba._eW._dEt": 5,
    "_Ba._qo._Ro": 8,
    "_Ba._Do._Ho": 9,
    "_Ba._JJ._QJ": 10,
  },
};
const DELETED = ['04-engine.mjs', '07-hitrun-compat.mjs', '07-tuyet-hoc.mjs',
  '09-tq-ma-than.mjs'];
test('native-hooks scan matches pinned current inventory (120 modules)', () => {
  const dir = new URL('../../esm/modules/', import.meta.url);
  const counts = new Map();
  for (const name of readdirSync(dir).filter(n => n.endsWith('.mjs'))) {
    const src = readFileSync(new URL(name, dir), 'utf8');
    for (const m of src.matchAll(/\b(_Ba|_C|_ft|_v|_j)((?:\??\._[A-Za-z0-9_$]+)+)/g)) {
      const path = m[1] + m[2].replaceAll('?.', '.');
      counts.set(path, (counts.get(path) ?? 0) + 1);
    }
  }
  assert.equal(counts.size, CURRENT.distinctNativePaths);
  assert.equal([...counts.values()].reduce((a, b) => a + b, 0), CURRENT.totalRefs);
  assert.deepEqual(manifest.topHooks.map(h => h.path).sort(),
    Object.keys(CURRENT.topHookRefs).sort(), 'topHook path set changed');
  for (const [path, refs] of Object.entries(CURRENT.topHookRefs))
    assert.equal(counts.get(path), refs, path);
});

test('vòng 108: topHooks files tồn tại và chứa segment lá', () => {
  const dir = new URL('../../esm/modules/', import.meta.url);
  const names = new Set(readdirSync(dir));
  const missing = [...new Set(manifest.topHooks.flatMap(h => h.files))]
    .filter(f => !names.has(f)).sort();
  assert.deepEqual(missing, DELETED,
    'only the pinned deleted modules may be listed-but-absent');
  for (const hook of manifest.topHooks) {
    const leaf = hook.path.split('.').pop();
    for (const f of hook.files.filter(f => names.has(f)))
      assert.ok(readFileSync(new URL(f, dir), 'utf8').includes(leaf), `${f} ${leaf}`);
  }
});
