import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
// report() deep-copied batches/hitDiagnostics via JSON round-trip.
test('report uses shallow copies for batches/hitDiagnostics', () => {
  assert.doesNotMatch(src, /batches:JSON\.parse\(JSON\.stringify\(burst\.history\)\)/);
  assert.doesNotMatch(src, /hitDiagnostics:JSON\.parse\(JSON\.stringify\(hitDiagnostics\)\)/);
  assert.match(src, /batches:copyBatches\(burst\.history\)/);
});
