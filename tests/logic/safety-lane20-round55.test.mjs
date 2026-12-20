/* Lane 20 safety round 55 (2026-12-20): popup bare price.
 * "Gia: 100" without unit not in paidText.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('paidText catches bare gia price', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /gia\\s\*\[:\]\?\\s\*\\d/);
});
