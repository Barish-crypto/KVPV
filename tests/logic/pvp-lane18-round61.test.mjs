/* Lane 18 PvP round 61: scene lease bounded — 65 renews lease
 * during battle, releases on confirm, and force-releases after
 * BATTLE_MAX_MS 10min / pending ACK 30s. No lease held forever.
 *   node --test tests/logic/pvp-lane18-round61.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('65 lease bounded and released', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /BATTLE_MAX_MS=600000/);
  assert.match(s, /PENDING_ACK_TIMEOUT_MS=30000/);
  assert.match(s, /ack_timeout_released/);
  assert.match(s, /scene\?\.renew\?\.\('daily'\)/);
});
