/* Làn 9 vòng 72 (tình huống): giờ nhảy lùi, lastBeatAt/backoffUntil tương lai mù watchdog.
 *   node --test tests/logic/infra-lane9-round72.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('health entry survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(entry\.lastBeatAt > now\) entry\.lastBeatAt = now;/);
  assert.match(src, /if \(entry\.backoffUntil - now > 600000\) entry\.backoffUntil = now;/);
});
