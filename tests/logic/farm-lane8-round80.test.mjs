/* Lane 8 round 80 (2026-12-22): tower diagnosis mentions scope
 * changes when the session handed off between towers.
 *   node --test tests/logic/farm-lane8-round80.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');

test('diagnosis mentions scopeChanges', () => {
  assert.match(tq, /đã đổi tháp '\+autoVuot\.loop\.scopeChanges\+' lần/);
});
