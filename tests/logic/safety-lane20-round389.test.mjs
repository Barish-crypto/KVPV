/* Lane 20 safety round 389 (2026-12-22): popup phuc hoi ky gui ung ung cost. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('paidText catches phuc hoi ky gui ung ung cost', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\bphuc hoi ky gui ung ung\\s\*\[:\]\?\\s\*\\d/);
});
