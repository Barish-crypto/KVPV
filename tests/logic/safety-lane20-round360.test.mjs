/* Lane 20 safety round 360 (2026-12-22): 360-round summary + howieiteBalance scrubber. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('guard sizes hold at 360 rounds', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp('const ' + name + '[^=]*=new Set\\(\\[([\\s\\S]*?)\\]\\)'));
    return m ? [...m[1].matchAll(/'[^']+'/g)].length : -1;
  };
  assert.equal(count('PURCHASE_RPC'), 56);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
test('scrubber drops howieiteBalance keys', () => {
  const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ howieiteBalance: 'howieite-secret', deeriteBalance: 'deerite-secret', note: 'ok' }));
  assert.ok(!s.includes('howieite-secret'), s);
  assert.ok(!s.includes('deerite-secret'), s);
});
