/* Lane 20 safety round 411 (2026-12-22): popup truc xuat ky gui ung ung cost. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('paidText catches truc xuat ky gui ung ung cost', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\btruc xuat ky gui ung ung\\s\*\[:\]\?\\s\*\\d/);
});
