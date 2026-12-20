/* Lane 8 round 25 (2026-12-20): health up-streak and range in the
 * rest diagnosis.
 *   node --test tests/logic/farm-lane8-round25.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('consecutive health gains form an up streak', () => {
  assert.match(farm, /F\.upStreak=F\.healthTrend==='up'\?\(F\.upStreak\|\|0\)\+1:0;/);
  assert.match(farm, /upStreak:S\.farm\.upStreak\|\|0,/);
});

test('rest diagnosis names the health range', () => {
  assert.match(farm, /khoảng sức khoẻ '\+F\.healthMin\+'–'\+F\.healthMax/);
});
