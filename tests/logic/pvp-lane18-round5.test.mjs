/* Lane 18 PvP round 5 pin: 86-tien-duyen-dai-chien entry.
 * A locally rejected rqEtScene counted as an attempt with no backoff,
 * so six transient rejects burned the batch in seconds and latched the
 * 25-minute window. Now rejects back off, and a spent batch cools down
 * 5 minutes then retries while the window is open.
 *   node --test tests/logic/pvp-lane18-round5.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 21, 13, 5, 0); // Monday 20:05 VN
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV = {};
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {} } };
globalThis.KVPV_DAILY = { config: {}, lichData: () => ({ active: [] }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };

let sends = 0, accept = false;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456' } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1, isCommonSceneByType: () => true }, _yo: { ins: { intoSce: [100] } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _Yo: { _tdt: { instance: { isMarry: () => true } } },
  _sst: { _Cht: { inst: { rqEtScene: () => { sends++; return accept; } } } },
  _B_: { _I_t: { ins: { getIsCrossGlobal: () => false } } },
};
globalThis._rka = { inst: { getFcIsOpen: id => id === 859 } };

const mod = await import('../../esm/modules/86-tien-duyen-dai-chien.mjs');
mod.initialize();
const td = globalThis.KVPV_TIEN_DUYEN_DAI_CHIEN;

test('local rejects back off instead of burning the batch in seconds', () => {
  assert.equal(sends, 1, 'first entry attempt at window');
  td.tick(); td.tick();
  assert.equal(sends, 1, 'no immediate re-send after local reject');
  assert.equal(td.status().reason, 'event_entry_backoff');
  for (let i = 0; i < 5; i++) { now += 31000; td.tick(); }
  assert.equal(sends, 6, 'bounded batch of six');
  now += 31000; td.tick();
  assert.equal(sends, 6, 'spent batch cools down, not latched sending');
  assert.equal(td.status().reason, 'event_entry_retry_limit');
  accept = true;
  now += 5 * 60000; td.tick();
  assert.equal(sends, 7, 'fresh batch after 5min cooldown, window still open');
  assert.equal(td.status().entry.pending, true);
});
