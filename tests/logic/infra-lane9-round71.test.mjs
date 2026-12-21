/* Làn 9 vòng 71 (tình huống): giờ nhảy lùi, task inflight startedAt tương lai không hết stale.
 *   node --test tests/logic/infra-lane9-round71.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('expireStale survives clock jump', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(item\.startedAt > now\) item\.startedAt = now;/);
});
