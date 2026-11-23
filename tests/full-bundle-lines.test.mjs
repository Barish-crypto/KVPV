import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('runtime bundler joins safe statement boundaries instead of full minification', () => {
  const bundler = read('live/runtime-bundles.cjs');
  assert.match(bundler, /COMPACT_MAX_LINE = 95/);
  assert.match(bundler, /code: compactRuntime\(output\.outputFiles\[0\]\.text\)/);
  assert.match(bundler, /SAFE_JOIN_END = \/\[;\{\}:\,\]\$\//);
});

test('generated bundles stay around 40k readable lines', () => {
  const files = [
    'KVPV_V1_FULL.js',
    'KVPV_V1_ESM.js',
    'KVPV_FULL_THIEN_QUAN.js',
    'KVPV_PB_BOSS_DAILY.js',
    'KVPV_SCAN_LIVE_PATCH.js'
  ];
  for (const file of files) {
    const lines = read(file).split('\n').length;
    assert.ok(lines >= 35000 && lines <= 45000, `${file} has ${lines} lines, expected ~40k`);
  }
});
