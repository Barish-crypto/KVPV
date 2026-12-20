/* Lane 20 safety round 34 (2026-12-20): only left click arms exempt.
 * Right/middle pointerdown also refreshed trusted-exempt.
 * Rename senders: none beyond setNameSex already blocked.
 * Self-click marker audited: read-only in this base, synthetic
 * clicks are isTrusted=false anyway.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('manual exempt only from primary button pointerdown', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/01-parallel-actions.mjs'), 'utf8');
  assert.match(s, /e\.type === 'pointerdown' && \(e\.button === 0 \|\| e\.button === undefined\)/);
});
