/* Lane 18 PvP round 81: *Challenge client sweep — Pvn is Kiếm
 * Khiếu guess/support + challenge-list display; guess support is
 * a wager-like action, never auto-sent. Arena/marry mapped.
 *   node --test tests/logic/pvp-lane18-round81.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no guess wager in PvP scope', () => {
  for (const f of ['65-marry-arena.mjs', '71-kiem-khieu.mjs',
    '71-kiem-khieu-basic.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /reqGuessSupport/, f);
  }
});
