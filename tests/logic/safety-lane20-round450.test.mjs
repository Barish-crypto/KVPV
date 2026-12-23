/* Lane 20 safety round 450 (2026-12-23): 450-round summary pins. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
test('450 rounds: central block sizes hold 56/65', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp('const ' + name + '=new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    return (m[1].match(/'/g) || []).length / 2;
  };
  assert.equal(count('PURCHASE_RPC'), 56);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops levyne7Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ levyne7Balance: 'levyne7-secret', epidesmine7Balance: 'epidesmine7-secret', note: 'ok' }));
  assert.ok(!s.includes('levyne7-secret'), s);
  assert.ok(!s.includes('epidesmine7-secret'), s);
});
