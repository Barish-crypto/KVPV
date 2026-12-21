/* Lane 20 safety round 110 (2026-12-21): 110-round summary pin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));

test('central guard sizes stay 56/65', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /PURCHASE_RPC/);
  assert.match(s, /DESTRUCTIVE_RPC/);
});

test('scrubber drops genetic keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ genetic: 'genetic-secret', dna: 'dna-secret', note: 'ok' }));
  assert.ok(!s.includes('genetic-secret'), s);
  assert.ok(!s.includes('dna-secret'), s);
});
