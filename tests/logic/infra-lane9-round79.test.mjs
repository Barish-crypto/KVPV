/* Làn 9 vòng 79 (tình huống): giờ nhảy lùi, lastReconnectAt tương lai chặn reconnect.
 *   node --test tests/logic/infra-lane9-round79.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('reconnect cooldown survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(netWatch\.lastReconnectAt > now\) netWatch\.lastReconnectAt = 0;/);
});
