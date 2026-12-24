/* Lane 20 safety round 585 (2026-12-24): popup duy tri ung ung ky gui ung ung cost. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('paidText catches duy tri ung ung ky gui ung ung cost', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /\\bduy tri ung ung ky gui ung ung\\s\*\[:\]\?\\s\*\\d/);
});
