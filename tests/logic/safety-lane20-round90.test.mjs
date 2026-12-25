/* Lane 20 safety round 90 (2026-12-21): 90-round summary pin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('central block sizes hold at 90 rounds', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  const count = (name) => {
    const m = s.match(new RegExp(name + '\\s*=\\s*(?:new Set\\()?\\[([\\s\\S]*?)\\]'));
    assert.ok(m, name);
    return (m[1].match(/'[A-Za-z0-9]{4}'/g) || []).length;
  };
  assert.equal(count('PURCHASE_RPC'), 54);
  assert.equal(count('DESTRUCTIVE_RPC'), 65);
});
