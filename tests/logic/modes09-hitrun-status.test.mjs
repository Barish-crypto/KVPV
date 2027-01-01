import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('modes hitrunStatus helper removed with HitRun', () => {
  // HitRun is deleted architecture (AGENTS.md Singularity); 09-modes must
  // not resurrect its status helper or any hitrun reference.
  assert.equal((src.match(/hitrunStatus\(/g) || []).length, 0);
  assert.doesNotMatch(src, /hitrun/i);
});
