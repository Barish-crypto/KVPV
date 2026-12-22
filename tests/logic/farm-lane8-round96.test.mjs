/* Lane 8 round 96 URGENT live 12:00: Thien Quan entered, ring
 * held, casting, then self-exited after a bit. Cause in lane 8:
 * quest-first gate closes once stacks are consumed; inside, a
 * wave gap reads empty for seconds and quest_first_defer exit
 * fired. Hold: exit only after 20s sustained empty since last
 * live wave / confirmed entry.
 *   node --test tests/logic/farm-lane8-round96.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('TQ casting/progressing does not self-exit in wave gap', () => {
  assert.match(tq, /if\(insideTQ&&liveMonsters\(\)>0\)autoVuot\.lastLiveAt=Date\.now\(\);/);
  assert.match(tq, /confirmedEnters\+\+;autoVuot\.lastLiveAt=Date\.now\(\);/);
  assert.match(tq, /if\(insideTQ&&Date\.now\(\)-Number\(autoVuot\.lastLiveAt\|\|0\)<20000\)\{autoVuot\.lastReason='tq_hold_recent_live_wave';W\.__KVPV_TQ_HOLD_UNTIL=.*return;\}/);
});
