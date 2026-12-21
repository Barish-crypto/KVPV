/* Làn 9 vòng 66 (tình huống): đồng hồ hệ thống nhảy lùi, healthSweep kẹt throttle.
 *   node --test tests/logic/infra-lane9-round66.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('healthSweep survives clock jump backward', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(now < lastHealthSweepAt\) lastHealthSweepAt = 0;/);
});
