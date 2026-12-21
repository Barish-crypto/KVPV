import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
test('activeTransformSkillIds loops', () => {
  assert.match(src, /const modelIds=new Set\(\);\n  for\(const skill of/);
  assert.match(src, /rows:\(skill\._rtt\?\?\[\]\)\.concat\(skill\._wet\?\?\[\]\)/);
});
