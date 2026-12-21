/* Lane 20 safety round 229 (2026-12-21): popup chap thuan ung cost. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('paidText catches chap thuan ung cost', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\bchap thuan ung\\s\*\[:\]\?\\s\*\\d/);
});
