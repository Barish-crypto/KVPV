/* Lane 18 PvP round 43: 30-tienvi claims completed tasks only via
 * native getTaskAward (same path as red dot 21); it never does
 * unfinished tasks and never buys. No PvP task claim is skipped
 * by design — completion state gates the claim.
 *   node --test tests/logic/pvp-lane18-round43.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('30 claims completed tienvi tasks only, never buys', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/30-tienvi-goals.mjs'), 'utf8');
  assert.match(s, /getTaskAward/);
  assert.doesNotMatch(s, /[Bb]uy[A-Z]|resetEnterCD/);
});
