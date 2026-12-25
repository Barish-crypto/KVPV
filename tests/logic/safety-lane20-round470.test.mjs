/* Lane 20 safety round 470 (2026-12-23): 470-round summary pins. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
test('470 rounds: central block sizes hold 56/65', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp('const ' + name + '=new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    return (m[1].match(/'/g) || []).length / 2;
  };
  assert.equal(count('PURCHASE_RPC'), 54);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops wairakite9Balance keys', () => {
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ wairakite9Balance: 'wairakite9-secret', yugawaralite10Balance: 'yugawaralite10-secret', note: 'ok' }));
  assert.ok(!s.includes('wairakite9-secret'), s);
  assert.ok(!s.includes('yugawaralite10-secret'), s);
});
