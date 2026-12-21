/* Lane 18 PvP round 152: 65 handoff carries retryAfter/awardFails/
 * pending across reload.
 *   node --test tests/logic/pvp-lane18-round152.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('65 handoff complete', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /retryAfter:same\?Number\(c\.retryAfter\)\|\|0:0/);
  assert.match(s, /awardFails:same&&c\.awardFails/);
  assert.match(s, /pending:same\?c\.pending:null/);
});
