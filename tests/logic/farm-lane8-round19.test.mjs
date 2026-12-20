/* Lane 8 round 19 (2026-12-20): moveFails decays on success; moveSuccess
 * in lane8; diagnosis names train ratio.
 *   node --test tests/logic/farm-lane8-round19.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('successful spot move forgives one move fail', () => {
  assert.match(farm, /A\.expMoves=\(A\.expMoves\|\|0\)\+1;if\(A\.moveFails>0\)A\.moveFails--;/);
});

test('moveSuccessPct joins the lane8 view', () => {
  assert.match(farm, /moveSuccessPct:\(\(S\.area\.expMoves\|\|0\)\+\(S\.area\.moveFails\|\|0\)\)>0\?Math\.round\(\(S\.area\.expMoves\|\|0\)\/\(\(S\.area\.expMoves\|\|0\)\+\(S\.area\.moveFails\|\|0\)\)\*100\):null,topYield:/);
});

test('train diagnosis names the measured train ratio', () => {
  assert.match(farm, /tỉ lệ train '\+ratio\+'%\)/);
});
