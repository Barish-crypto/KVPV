/* Lane 8 urgent 2026-12-23 08:13 VN: TQ death hp_low_stop_cast, respawn,
 * re-enter ring304 boss 99->96% basic standing 315s policy_or_range.
 * Death-interrupted basics -> 3 unconfirmed -> mixed.suspended latch;
 * same boss targetKey after respawn never cleared it. Suspend TTL 30s.
 *   node --test tests/logic/farm-lane8-urgent-tq-death-latch.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ev = readFileSync(path.join(ROOT, 'esm/modules/08-range-evidence.mjs'), 'utf8');
test('suspend stamps time', () => {
  assert.match(ev, /mixed\.suspended=true;mixed\.suspendedAt=Date\.now\(\);/);
});
test('suspend expires after 30s and re-probes basics', () => {
  assert.match(ev, /mixed\.suspended&&Date\.now\(\)-Number\(mixed\.suspendedAt\|\|0\)>=30000/);
  assert.match(ev, /BASIC-SUSPEND-EXPIRED/);
});
