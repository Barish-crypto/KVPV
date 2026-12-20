/* Lane 20 safety round 56 (2026-12-20): halt restore age clamp.
 * Future saved.at made age negative, latching past 1h window.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('halt restore clamps age', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /const age=Date\.now\(\)-Number\(saved\?\.at\|\|0\);/);
  assert.match(s, /age>=0&&age<3600000/);
});
