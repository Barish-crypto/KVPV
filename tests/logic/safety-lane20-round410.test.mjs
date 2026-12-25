/* Lane 20 safety round 410 (2026-12-22): 410-round summary + dachiardite3Balance scrubber. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('guard sizes hold at 410 rounds', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp('const ' + name + '[^=]*=new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    return m ? [...m[1].matchAll(/'[^']+'/g)].length : -1;
  };
  assert.equal(count('PURCHASE_RPC'), 54);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops dachiardite3Balance keys', () => {
  const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ dachiardite3Balance: 'dachiardite3-secret', maricopaite3Balance: 'maricopaite3-secret', note: 'ok' }));
  assert.ok(!s.includes('dachiardite3-secret'), s);
  assert.ok(!s.includes('maricopaite3-secret'), s);
});
