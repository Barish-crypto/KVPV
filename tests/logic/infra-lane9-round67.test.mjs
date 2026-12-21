/* Làn 9 vòng 67 (tình huống): đồng hồ nhảy lùi, lease mồ côi giữ scene quá TTL tối đa.
 *   node --test tests/logic/infra-lane9-round67.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('liveLease drops lease beyond max TTL', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /if \(lease\.until <= now \|\| lease\.until - now > 300000\)/);
});
