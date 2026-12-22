/* Làn 9 vòng 124 (tình huống): skips/hits/recentDamage tràn.
 *   node --test tests/logic/infra-lane9-round124.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('skips hits recent bounded', () => {
  const pacing = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  assert.doesNotMatch(pacing, /skips\[key\]\+\+|entry\.hits\+\+/);
  const metrics = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(metrics, /recentDamage\+=e\.damage;/);
});
