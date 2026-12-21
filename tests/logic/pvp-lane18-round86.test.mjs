/* Lane 18 PvP round 86: *Peak client sweep — PeakDuel/PeakArena
 * are Tiên Tôn peak UI views only; 74 never opens peak view.
 *   node --test tests/logic/pvp-lane18-round86.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('peak sweep UI only', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.doesNotMatch(s, /openPeakView|PeakDuel/);
});
