/* Lane 20 safety round 500 (2026-12-23): 500-round summary + trace dachiardite13Balance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
test('500-round summary: central block sizes hold', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp('const ' + name + '=new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    assert.ok(m, name);
    return (m[1].match(/'/g) || []).length / 2;
  };
  assert.equal(count('PURCHASE_RPC'), 56);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops dachiardite13Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite13Balance: 'dachiardite13-secret', maricopaite13Balance: 'maricopaite13-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite13-secret'), s);
  assert.ok(!s.includes('maricopaite13-secret'), s);
});
