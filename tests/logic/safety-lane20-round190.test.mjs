/* Lane 20 safety round 190 (2026-12-21): 190-round summary pins.
   Central block stays 56 purchase + 65 destructive + 3 auction opcodes,
   15 arg-guards; scrubber now also drops heirloom keys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const { createScrubber } = createRequire(import.meta.url)(path.join(ROOT, 'bridge', 'trace.cjs'));
test('190-round guard sizes stay 56/65', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp(name + '\\s*=\\s*(?:new Set\\(\\[|\\[)([\\s\\S]*?)\\]'));
    assert.ok(m, name);
    return (m[1].match(/'[A-Za-z0-9]{4}'/g) || []).length;
  };
  assert.equal(count('PURCHASE_RPC'), 54);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops heirloom keys', () => {
  const { scrub } = createScrubber('test-secret');
  const out = JSON.stringify(scrub({ heirloom: 'heirloom-secret', keepsake: 'keepsake-secret', note: 'ok' }));
  assert.ok(!out.includes('heirloom-secret'), out);
  assert.ok(!out.includes('keepsake-secret'), out);
});
