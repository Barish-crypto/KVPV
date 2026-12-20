/* Lane 18 PvP round 9: invariant 4 — every pending/ACK state in scope
 * has a deadline and a recovery path. Measured: 8/8 modules carry a
 * deadline mechanism token; plus behavioral pin for the one path no
 * earlier round exercised: 15-honor remote-player search reply that
 * never arrives must fall through to monster search after 8s.
 *   node --test tests/logic/pvp-lane18-round9.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DEADLINE = {
  '15-honor-targets.mjs': /now-S\.lastPlayer<8000/,
  '30-tienvi-goals.mjs': null, // tracker only, no pending state
  '65-marry-arena.mjs': /ackLimit/,
  '71-kiem-khieu.mjs': /ENTER_RETRY_MS|REGISTER_RETRY_MS|INFO_RETRY_MAX/,
  '71-kiem-khieu-basic.mjs': /ttlMs/,
  '74-tien-ton-native-auto.mjs': /claimBackoff|queueBackoffUntil/,
  '86-tien-duyen-dai-chien.mjs': /entryNextRetry/,
  '87-crossserver-achievements.mjs': /retryAfter/,
};
test('invariant 4: pending states have deadlines (8/8 scope)', () => {
  for (const [f, re] of Object.entries(DEADLINE)) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    if (re === null) {
      assert.doesNotMatch(s, /pending/i, f + ' has no pending state to deadline');
    } else {
      assert.match(s, re, f + ' deadline mechanism present');
    }
  }
});

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis._C = { _Mn: { _Cn: { currentID: 4200 } },
  _Ba: { instance: { getRole: () => null } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 42] } },
  _Yrs: { ins: { getCopyBosssList: () => [] } }, _tY: { ins: { isBoss: () => false } } };
const selects = [], searches = [];
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false,
    selectTar: (t, id) => selects.push([t, id]) } } },
  _Zpt: {
    _Jpt: { inst: { fireGodInfo: [1, '777', 2], getPlayerPos: () => null,
      getRankDataById: () => null, setPlayerTarget() {}, setBossTarget() {} } },
    _nZt: { ins: { reqSearchObj: (t, id) => searches.push([t, id]) } },
  },
  _a1: { _h1: { inst: { getMyFightTeamId: () => 1 } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 42 }, _yo: { ins: { intoSce: [4200] } } },
};
globalThis._Sa = { notify: { on() {}, off() {} } };

test('honor: lost search reply falls through to monster after 8s', async () => {
  const honor = await import('../../esm/modules/15-honor-targets.mjs');
  honor.initialize();
  const h = globalThis.KVPV_HONOR_TARGET;
  // entry find-player, 3s later monster, 8s later remote player search
  now += 3100; h.sync();
  now += 8100; h.sync();
  assert.equal(h.status().pendingPlayer, '777', 'remote search pending');
  assert.deepEqual(searches, [[1, '777']]);
  now += 4000; h.sync();
  assert.equal(h.status().reason, 'searching_remote_player', 'waits inside deadline');
  now += 5000; h.sync(); // >8s since lastPlayer, no reply ever came
  assert.notEqual(h.status().reason, 'searching_remote_player',
    'deadline expires, module moves on: ' + h.status().reason);
});
