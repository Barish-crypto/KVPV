/* Lane 20 safety round 51 (2026-12-20): popup k-price.
 * "100k" price text not in paidText. Pet buy senders: none.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('paidText catches k-prices', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\d\+\\s\*k\\b/);
});
