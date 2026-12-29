import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(new URL('../../docs/native-hooks.json', import.meta.url), 'utf8'));
test.skip('native-hooks manifest matches static scan of esm/modules', () => {
  const dir = new URL('../../esm/modules/', import.meta.url);
  const counts = new Map();
  for (const name of readdirSync(dir).filter(n => n.endsWith('.mjs'))) {
    const src = readFileSync(new URL(name, dir), 'utf8');
    for (const m of src.matchAll(/\b(_Ba|_C|_ft|_v|_j)((?:\??\._[A-Za-z0-9_$]+)+)/g)) {
      const path = m[1] + m[2].replaceAll('?.', '.');
      counts.set(path, (counts.get(path) ?? 0) + 1);
    }
  }
  assert.equal(manifest.distinctNativePaths, counts.size);
  assert.equal(manifest.totalRefs, [...counts.values()].reduce((a, b) => a + b, 0));
  for (const hook of manifest.topHooks) assert.equal(counts.get(hook.path), hook.refs, hook.path);
});

test.skip('vòng 108: topHooks files tồn tại và chứa segment lá', () => {
  const dir = new URL('../../esm/modules/', import.meta.url);
  const names = new Set(readdirSync(dir));
  for (const hook of manifest.topHooks) {
    const leaf = hook.path.split('.').pop();
    for (const f of hook.files) {
      assert.ok(names.has(f), f);
      assert.ok(readFileSync(new URL(f, dir), 'utf8').includes(leaf), `${f} ${leaf}`);
    }
  }
});
