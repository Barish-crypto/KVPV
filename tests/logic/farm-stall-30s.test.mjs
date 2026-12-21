import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

// Abigail 2026-12-21: "không nên để treo farm quá lâu 30s" — farm/train with
// no real progress for 30s must escape the hang; a boss whose HP is really
// dropping must never be interrupted; casting alone is not progress.
test('farm stall 30s: progressing boss untouched, far-ring hang soft-heals without exit', async () => {
  const soft = [], exits = [], reenters = [];
  let hp = 100000, casts = 0;
  const target = { id: 555, property: { get: k =>
    k === 'type' ? 1 : k === 'occ' ? 999 : k === 'id' ? 555 :
    k === 'hp' ? [hp, 100000] : null } };
  const role = {
    property: { get: k => k === 'position' ? { x: 100, y: 200 } : null },
    getComponent: kind => kind === 'combat' ? { target } : { running: () => false }
  };
  const W = {
    __KVPV_OWN_ACTOR_ID: '123',
    document: { hidden: false },
    setInterval: () => 1, clearInterval: () => {},
    KVPV_V1: { timers: { setInterval: () => 2, clearInterval: () => {} } },
    _Ba: { _rJ: { _O$: { ins: { actorId: 123, isDead: false } } },
      _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { intoSce: [2991] } } },
      _Co: { _Mo: { ins: { auto: true } } } },
    _C: { _Mn: { _Cn: { currentID: 2991 } },
      _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
    KVPV_SKILL_PACKAGE_PLAYER_RUNNING: true,
    KVPV_SKILL_PACKAGE_PLAYER: { status: () => ({ running: true, fastCasts: casts }) },
    KVPV_FAR_SCOPE: { status: () => ({ inside: true, kind: 'THIEN_QUAN' }) },
    KVPV_CAST_STALL_BOT: { trigger: r => { soft.push(r); return { ok: true }; } },
    KVPV_SCENE_ENTRY_GUARD: {
      exit: r => { exits.push(r); return { ok: true }; },
      reenter: r => { reenters.push(r); return { ok: true }; }
    },
    KVPV_DAILY: { quickState: () => ({ job: 'rảnh' }) }
  };
  globalThis.window = W;
  const realNow = Date.now;
  let now = 1797820000000;
  Date.now = () => now;
  try {
    const mod = await import('../../esm/modules/93-freeze-heal.mjs');
    mod.initialize();
    const api = W.KVPV_FREEZE_HEAL;
    assert.equal(api.status().thresholds.farmStallMs, 30000);
    api.scan();
    // Boss HP really dropping every 20s: never interrupted, even past 60s.
    for (let i = 0; i < 4; i++) { now += 20000; hp -= 5000; casts += 50; api.scan(); }
    assert.deepEqual(exits, []);
    assert.deepEqual(reenters, []);
    // HP stops dropping; casts keep firing (immune/out-of-range hang).
    now += 29000; casts += 100; api.scan();
    assert.deepEqual(exits, [], 'no escape before the 30s threshold');
    now += 1000; casts += 10; api.scan();
    // Far ring: soft-heal ONLY at 30s. guard.exit() there set
    // stage.auto=false + 60s suppress and bypassed the 09 exit ladder,
    // re-creating the cast freeze (live 2026-12-21); 09 owns far exit.
    assert.deepEqual(exits, [], 'far-ring farm-stall must not exit');
    assert.ok(soft.some(r => /farm_stall_30s/.test(r)), 'soft-heal runs at 30s');
    assert.equal(api.status().farm.heals, 1);
    // Still hung: next 30s window soft-heals again, no spam inside it.
    now += 10000; api.scan();
    assert.equal(api.status().farm.heals, 1);
    now += 20000; api.scan();
    assert.equal(api.status().farm.heals, 2);
    assert.deepEqual(exits, []);
    api.stop('test');
  } finally {
    Date.now = realNow;
    delete globalThis.window;
  }
});

test('farm stall 30s thresholds pinned in far-ring watchdog + stall diagnosis', () => {
  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /const FAR_FROZEN_EXIT_MS=30000;/);
  assert.match(modes, /KVPV_FAR_FROZEN_EXIT_MS===60000/); // migrate pinned old default
  const stall = read('esm/modules/32-combat-stall.mjs');
  assert.match(stall, /unchangedMs>=30000/);
  const heal = read('esm/modules/93-freeze-heal.mjs');
  assert.match(heal, /farmStallMs: 30000/);
  assert.match(heal, /\['farmStallMs', 5000, 30000\]/); // configure cannot raise past 30s
});
