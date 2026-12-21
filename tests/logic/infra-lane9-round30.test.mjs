/* Làn 9 vòng 30: orbit interval-guard return lite cho timer tick.
 *   node --test tests/logic/infra-lane9-round30.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('no full maStatus on timer tick paths', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  const guards = src.match(/if\(now-orbit\.lastAt<ma\.intervalMs\)return [^;]+;/g) ?? [];
  assert.equal(guards.length, 2);
  for (const g of guards) assert.match(g, /forTimer\?maLite\(\):maStatus\(scope\)/, g);
});
