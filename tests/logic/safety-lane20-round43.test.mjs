/* Lane 20 safety round 43 (2026-12-20): popup paid words.
 * paidText missed dong/vang/xu currencies. deletePet audited:
 * local model only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('paidText covers dong vang xu', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\d\+\\s\*\(dong\|vang\|xu\)/);
});
