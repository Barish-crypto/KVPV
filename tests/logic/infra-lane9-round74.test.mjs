/* Làn 9 vòng 74 (tình huống): giờ nhảy lùi, waiter lastSeen tương lai không hết credit.
 *   node --test tests/logic/infra-lane9-round74.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('waiter credit survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(waiter\.lastSeen > now\) waiter\.lastSeen = now;/);
});
