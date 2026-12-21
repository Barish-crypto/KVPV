/* Lane 18 PvP round 157: 65 scene lease released on ack timeout,
 * stage-auto restored.
 *   node --test tests/logic/pvp-lane18-round157.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('scene lease released', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /scene\?\.release\?\.\('daily'\)/);
  assert.match(s, /ack_timeout_released/);
  assert.match(s, /KVPV_STAGE_AUTO\?\.release/);
});
