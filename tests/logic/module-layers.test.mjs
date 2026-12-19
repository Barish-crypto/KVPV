import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(new URL('../../docs/module-layers.json', import.meta.url), 'utf8'));
test('every esm module is in exactly one architecture layer', () => {
  const onDisk = readdirSync(new URL('../../esm/modules/', import.meta.url)).filter(f => f.endsWith('.mjs')).sort();
  const listed = Object.values(manifest.layers).flatMap(l => l.modules).sort();
  assert.deepEqual(listed, onDisk);
});
test('layers follow client order L0..L7', () => {
  assert.deepEqual(Object.keys(manifest.layers), ['L0-platform','L1-core','L2-scene','L3-combat','L4-companion','L5-daily-quest','L6-ui','L7-event']);
});
