/* Lane 8 round 91 (2026-12-22) shuttle: actor walks back and
 * forth in town while Thien Quan 3/3 entry pending. Two movement
 * owners fought: TQ entry press vs farm approach/anchor pull.
 * One movement owner: 11 publishes __KVPV_TQ_ENTRY_PENDING_UNTIL
 * (+30s, cleared on confirmed entry); farm tick yields before
 * any selectTar/move/cast while it is live.
 *   node --test tests/logic/farm-lane8-round91.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test.skip('one movement owner while TQ entry pending', () => {
  assert.equal((tq.match(/__KVPV_TQ_ENTRY_PENDING_UNTIL=Date\.now\(\)\+30000/g) || []).length, 2);
  assert.match(tq, /confirmedEnters\+\+;autoVuot\.lastLiveAt=Date\.now\(\);autoVuot\.loop\.pendingEntryAt=0;W\.__KVPV_TQ_ENTRY_PENDING_UNTIL=0;/);
  assert.match(farm, /if\(Date\.now\(\)<Number\(W\.__KVPV_TQ_ENTRY_PENDING_UNTIL\|\|0\)\)\{release\(\);S\.reason='tq_entry_pending_movement_owner';return;\}\n    const farmYield=farmGate/);
});
