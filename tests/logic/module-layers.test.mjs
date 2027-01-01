import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(new URL('../../docs/module-layers.json', import.meta.url), 'utf8'));
// docs/module-layers.json still lists five modules deleted from the
// architecture (incl. 04-engine). Pin that exact deleted set: every module
// on disk is in exactly one layer, and no other listed module is missing.
const DELETED = ['04-engine.mjs', '07-hitrun-compat.mjs', '07-tuyet-hoc.mjs',
  '09-tq-ma-than.mjs', '91-free-tq-rewards.mjs'];
test('every esm module is in exactly one architecture layer', () => {
  const onDisk = readdirSync(new URL('../../esm/modules/', import.meta.url)).filter(f => f.endsWith('.mjs')).sort();
  const listed = Object.values(manifest.layers).flatMap(l => l.modules).sort();
  assert.equal(new Set(listed).size, listed.length, 'layer duplicates');
  assert.deepEqual(listed.filter(f => !onDisk.includes(f)), DELETED,
    'only the pinned deleted modules may be listed-but-absent');
  assert.deepEqual(listed.filter(f => !DELETED.includes(f)), onDisk);
  const esmManifest = readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8');
  for (const f of DELETED) {
    assert.equal(existsSync(new URL('../../esm/modules/' + f, import.meta.url)), false, f + ' absent');
    assert.ok(!esmManifest.includes(f.replace('.mjs', '')), f + ' not in esm/manifest.json');
  }
});
test('layers follow client order L0..L7', () => {
  assert.deepEqual(Object.keys(manifest.layers), ['L0-platform','L1-core','L2-scene','L3-combat','L4-companion','L5-daily-quest','L6-ui','L7-event']);
});
