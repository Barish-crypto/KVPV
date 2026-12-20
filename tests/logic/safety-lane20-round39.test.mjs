/* Lane 20 safety round 39 (2026-12-20): dragon excuse exact.
 * Any ingot drop <=200 during dragon race was excused; cheer
 * costs exactly 200. Smaller drops now halt. Warehouse senders:
 * none. disconnectAuto audited sound.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('dragon excuse only exact 200 drop', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /if\(key==='ingot'&&drop===200\)\{/);
});
