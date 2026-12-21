/* Làn 9 vòng 41: waiter eviction xoá hết hạn trước khi sort.
 *   node --test tests/logic/infra-lane9-round41.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('waiter eviction expires before sorting', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /for \(const \[k, w\] of waiters\) if \(now - w\.lastSeen > WAITER_CREDIT_MS\) waiters\.delete\(k\);/);
  assert.match(src, /if \(waiters\.size > 512\) \{/);
});
