/* Làn 9 vòng 126 (tình huống): rolling/dwell tràn.
 *   node --test tests/logic/infra-lane9-round126.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('rolling dwell bounded', () => {
  const metrics = fs.readFileSync(path.join(ROOT, 'esm/modules/00-combat-metrics.mjs'), 'utf8');
  assert.doesNotMatch(metrics, /rollingGroup\[group\(e\.id\)\]\+=e\.damage;/);
  const pacing = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  assert.doesNotMatch(pacing, /entry\.dwellMs\+=Math\.min\(600,now-orbit\.dwellAt\);/);
});
