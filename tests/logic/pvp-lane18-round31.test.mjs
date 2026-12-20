/* Lane 18 PvP round 31: client mine Tien Ton — _hst RPCs are getTti,
 * getTtiJoinAward, getTtiRank (display), rqBeginMatch, rqcelMatch
 * (cancel queue, client close path). No milestone claim exists.
 * Fix: stuck-match restart now cancels the stale queue via
 * rqcelMatch before re-begin; re-begin alone can be ignored queued.
 *   node --test tests/logic/pvp-lane18-round31.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('74 stuck restart cancels before re-begin', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  const restart = s.slice(s.indexOf('matchStuckRetries++'));
  const cancel = restart.indexOf('rqcelMatch()');
  const begin = restart.indexOf('rqBeginMatch()');
  assert.ok(cancel > 0 && begin > cancel,
    'rqcelMatch precedes rqBeginMatch in restart path');
  assert.doesNotMatch(s, /getTtiRank\(\)/,
    'rank display RPC not called as a claim');
});
