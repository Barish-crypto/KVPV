/* Làn 9 vòng 69 (tình huống): giờ nhảy lùi, closedSince ở tương lai → reconnect không bao giờ bắn.
 *   node --test tests/logic/infra-lane9-round69.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('net watch survives clock jump backward', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(netWatch\.closedSince > now\) netWatch\.closedSince = now;/);
});
