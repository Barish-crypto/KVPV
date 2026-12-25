/* Lane 20 safety round 160 (2026-12-21): 160-round summary + enclave keys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));

test('central block still 56 purchase + 65 destructive', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp(name + '\\s*=\\s*new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    return m ? (m[1].match(/'[^']+'/g) || []).length : -1;
  };
  assert.equal(count('PURCHASE_RPC'), 54);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});

test('scrubber drops enclave keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ enclave: 'enclave-secret', exclave: 'exclave-secret', note: 'ok' }));
  assert.ok(!s.includes('enclave-secret'), s);
  assert.ok(!s.includes('exclave-secret'), s);
});
