/* Làn 9 vòng 40: waiterStatus một lượt, không spread+filter+map.
 *   node --test tests/logic/infra-lane9-round40.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('waiterStatus single pass', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.equal((src.match(/\[\.\.\.waiters\.entries\(\)\]/g) ?? []).length, 1,
    'only waiter eviction sort remains (round 41)');
  assert.match(src, /for \(const \[key, w\] of waiters\) \{/);
});
