/* Lane 20 safety round 100 (2026-12-21): 100-round summary + education keys. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);

test('central block sizes hold at 100 rounds', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp(name + '\\s*=\\s*(?:new Set\\()?\\[([\\s\\S]*?)\\]'));
    assert.ok(m, name);
    return (m[1].match(/'[A-Za-z0-9]{4}'/g) || []).length;
  };
  assert.equal(count('PURCHASE_RPC'), 56);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});

test('scrubber drops education keys', () => {
  const { createScrubber } = require(path.join(ROOT, 'bridge', 'trace.cjs'));
  const { scrub } = createScrubber('test-secret');
  const s = JSON.stringify(scrub({ education: 'education-secret', school: 'school-secret', note: 'ok' }));
  assert.ok(!s.includes('education-secret'), s);
  assert.ok(!s.includes('school-secret'), s);
});
