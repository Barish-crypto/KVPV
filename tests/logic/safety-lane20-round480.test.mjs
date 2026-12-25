/* Lane 20 safety round 480 (2026-12-23): 480-round summary + trace yugawaralite11Balance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
test('480-round summary: central block sizes hold', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp('const ' + name + '=new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    assert.ok(m, name);
    return (m[1].match(/'/g) || []).length / 2;
  };
  assert.equal(count('PURCHASE_RPC'), 54);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops yugawaralite11Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ yugawaralite11Balance: 'yugawaralite11-secret', barrerite11Balance: 'barrerite11-secret', note: 'ok' }));
  assert.ok(!s.includes('yugawaralite11-secret'), s);
  assert.ok(!s.includes('barrerite11-secret'), s);
});
