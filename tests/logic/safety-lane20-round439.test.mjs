/* Lane 20 safety round 439 (2026-12-23): popup gui coc ky gui ung ung cost. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('paidText catches gui coc ky gui ung ung cost', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\bgui coc ky gui ung ung\\s\*\[:\]\?\\s\*\\d/);
});
