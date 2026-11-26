import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { initialize, selfInvincibilityCandidate, SELF_INVINCIBILITY_SKILLS, SELF_INVINCIBILITY_DURATION_MS, PASSIVE_INVINCIBILITY_IDS } from '../esm/modules/90-self-invincibility.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

function cfgFor(id, level, targetKind, scenes, cooldownMs = 3000) {
  const cfg = new Array(18).fill(0);
  cfg[0] = id * 10000 + level;
  cfg[1] = id;
  cfg[2] = 'test';
  cfg[3] = level;
  cfg[4] = 1;
  cfg[6] = cooldownMs;
  cfg[15] = targetKind;
  cfg[17] = scenes;
  return cfg;
}

function installFixture({ scene = 2163, skills = [[9152, 1]], hp = [30, 100], ready = [9152], farScope = null, mode = 'OFF', eventHold = null } = {}) {
  const casts = [];
  const selections = [];
  const readyIds = new Set(ready);
  const actor = {
    actorId: '123456',
    isDead: false,
    property: { get: key => key === 'hp' ? hp : null }
  };
  const combat = {
    target: null,
    setTarget(target, kind) { this.target = target; this.calls = (this.calls ?? []).concat([['setTarget', kind]]); },
    isValidTarget() { return true; },
    combat(id, arg, kind) { casts.push({ id, arg, kind, target: this.target }); }
  };
  const selector = {
    _f7t(rows, common, mode) {
      const snapshot = rows.map(row => [...row]);
      selections.push({ snapshot, mode });
      const id = Number(snapshot[0]?.[0]);
      return readyIds.has(id) ? id : -1;
    }
  };
  actor.getComponent = key => key === 'combat' ? combat : key === 'skill' ? selector : null;
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    document: { hidden: false },
    _Ba: {
      _rJ: { _O$: { ins: actor } },
      _$a: { _yo: { ins: { intoSce: [scene] } } }
    },
    _C: { _Mn: { _Cn: { currentID: scene } } },
    _vX: { ins: { skills } },
    _ft: {
      _nY: {
        ins: {
          getCfgBySkillIdAndLv(id, level) {
            if (id === 9152) return cfgFor(9152, level, 1, [2163, 2165], level === 1 ? 0 : 3000);
            if (id === 7708) return cfgFor(7708, level, 0, [2691, 2692]);
            if (id === 7703) return cfgFor(7703, level, 2, [2631]);
            return null;
          },
          getSkillVariety() { return 0; }
        }
      }
    },
    _d: { _Yct: { combat: 'combat', skill: 'skill' } },
    setInterval() { return { interval: true }; },
    clearInterval() {}
  };
  const previous = new Map(['window', 'KVPV_V1', 'KVPV_ENTRY_POLICY', 'KVPV_EVENT_PRIORITY', 'KVPV_FAR_SCOPE', 'KVPV_MODE']
    .map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries({
    window: w,
    KVPV_V1: undefined,
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => eventHold },
    KVPV_FAR_SCOPE: { status: () => farScope },
    KVPV_MODE: { status: () => ({ mode }) }
  })) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  const restore = () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
  return { w, actor, combat, selector, casts, selections, restore };
}

test('self-invincibility module is disabled by default and only allows known native skills', () => {
  assert.deepEqual(SELF_INVINCIBILITY_SKILLS.map(skill => skill.id), [9152, 7708, 7703]);
  assert.deepEqual([...PASSIVE_INVINCIBILITY_IDS], [3008, 3529, 3536]);
  assert.deepEqual(SELF_INVINCIBILITY_DURATION_MS, { 9152: 3000, 7708: 8000, 7703: 5000 });
  const fixture = installFixture();
  try {
    initialize();
    const api = fixture.w.KVPV_SELF_INVINCIBILITY;
    assert.equal(api.status().enabled, false, 'watchdog must not act until explicitly enabled');
    assert.equal(api.status().cooldownMs, 1000, 'default watchdog cooldown must not exceed the 3s skill protection');
    assert.throws(() => api.configure({ skills: [3022] }), /allowed native/);
    assert.throws(() => api.configure({ mode: 'always' }), /mode must be/);
    assert.equal(api.sync().casts, 0);
    assert.equal(fixture.casts.length, 0);
  } finally {
    fixture.restore();
  }
});

test('low-HP trigger casts a learned self-target skill through the native selector only', () => {
  const fixture = installFixture();
  try {
    initialize();
    const api = fixture.w.KVPV_SELF_INVINCIBILITY;
    api.configure({ enabled: true, mode: 'low_hp', hpPct: 50, skills: [9152], pollMs: 1000, cooldownMs: 1000 });
    const result = api.sync();
    assert.equal(result.reason, 'native_cast_requested');
    assert.equal(result.lastSkill, 9152);
    assert.deepEqual(fixture.casts, [{ id: 9152, arg: 0, kind: 1, target: fixture.actor }]);
    assert.equal(fixture.selections.length, 1);
    assert.deepEqual(fixture.selections[0].snapshot, [[9152, 0, 0]]);
    assert.equal(fixture.selections[0].mode, 1);
    const status = api.status();
    assert.equal(status.casts, 1);
    assert.equal(status.lastDurationMs, 3000);
    assert.equal(status.effectiveCooldownMs, 1000);
    assert.equal(status.protectionGapMs, 0, '1s watchdog cooldown must not create a gap under a 3s protection');
    assert.equal(status.estimatedUptimePct, 100);
  } finally {
    fixture.restore();
  }
});

test('far-ring boss combat blocks high-HP self-target casts but keeps the real low-HP trigger', () => {
  const fixture = installFixture({
    hp: [99, 100],
    farScope: { inside: true, kind: 'LINH' + '_LUNG' },
    mode: 'BOSS_TH300_SCAN'
  });
  try {
    initialize();
    const api = fixture.w.KVPV_SELF_INVINCIBILITY;
    api.configure({ enabled: true, mode: 'low_hp', hpPct: 99, skills: [9152] });

    globalThis.KVPV_EVENT_PRIORITY.hold = () => ({ key: 'timed_event' });
    assert.equal(api.sync().reason, 'paused', 'event hold returns an object, not true');
    globalThis.KVPV_EVENT_PRIORITY.hold = () => null;

    assert.equal(api.sync().reason, 'far_ring_boss_priority');
    assert.equal(fixture.casts.length, 0, 'self-target cast must not steal the boss target');
    assert.equal(fixture.selections.length, 0);

    fixture.actor.property.get = key => key === 'hp' ? [20, 100] : null;
    assert.equal(api.sync().reason, 'native_cast_requested');
    assert.equal(fixture.casts.length, 1);
  } finally {
    fixture.restore();
  }
});

test('scene whitelist, missing skill, and unsupported target kinds block a cast', () => {
  const mismatch = installFixture({ scene: 9999 });
  try {
    initialize();
    const api = mismatch.w.KVPV_SELF_INVINCIBILITY;
    api.configure({ enabled: true, skills: [9152] });
    const result = api.sync();
    assert.equal(result.reason, 'no_eligible_skill');
    assert.equal(result.eligible[0].reason, 'scene_mismatch');
    assert.equal(mismatch.casts.length, 0);
  } finally {
    mismatch.restore();
  }

  const unlearned = installFixture({ skills: [] });
  try {
    initialize();
    const api = unlearned.w.KVPV_SELF_INVINCIBILITY;
    api.configure({ enabled: true, skills: [9152] });
    assert.equal(api.sync().eligible[0].reason, 'not_learned');
    assert.equal(unlearned.casts.length, 0);
  } finally {
    unlearned.restore();
  }

  const unsupported = installFixture({ scene: 2631, skills: [[7703, 1]], ready: [7703] });
  try {
    initialize();
    const api = unsupported.w.KVPV_SELF_INVINCIBILITY;
    api.configure({ enabled: true, skills: [7703] });
    assert.equal(api.sync().eligible[0].reason, 'target_kind_unsupported');
    assert.equal(unsupported.casts.length, 0);
  } finally {
    unsupported.restore();
  }
});

test('manual mode waits for an explicit request and reports passive ownership', () => {
  const fixture = installFixture({ hp: [100, 100], skills: [[9152, 1], [3529, 3]] });
  try {
    initialize();
    const api = fixture.w.KVPV_SELF_INVINCIBILITY;
    api.configure({ enabled: true, mode: 'manual', skills: [9152] });
    assert.equal(api.sync().reason, 'waiting_low_hp');
    assert.equal(fixture.casts.length, 0);
    api.request('boss_burst');
    assert.equal(fixture.casts.length, 1);
    const passive = api.status().passives.find(item => item.id === 3529);
    assert.deepEqual(passive, { id: 3529, level: 3, owned: true });
  } finally {
    fixture.restore();
  }
});

test('candidate helper rejects proc/variety rows and non-self target kinds', () => {
  const fixture = installFixture({ skills: [[9152, 1]], ready: [9152] });
  try {
    const candidate = selfInvincibilityCandidate(fixture.w, 9152, 2163);
    assert.equal(candidate.ok, true);
    assert.equal(candidate.targetKind, 1);
    fixture.w._ft._nY.ins.getSkillVariety = () => 2;
    assert.equal(selfInvincibilityCandidate(fixture.w, 9152, 2163).reason, 'not_self_cast_variety');
    fixture.w._ft._nY.ins.getSkillVariety = () => 0;
    assert.equal(selfInvincibilityCandidate(fixture.w, 9999, 2163).reason, 'skill_not_allowed');
  } finally {
    fixture.restore();
  }
});

test('module stays within native skill safety boundaries and is wired into the runtime', () => {
  const source = read('esm/modules/90-self-invincibility.mjs');
  const manifest = JSON.parse(read('esm/manifest.json'));
  const index = read('esm/index.mjs');
  const api = read('esm/api.mjs');
  assert.doesNotMatch(source, /GMcommand/i);
  assert.doesNotMatch(source, /attr_buff/i);
  assert.doesNotMatch(source, /3022|3032/);
  assert.doesNotMatch(source, /buy(Strength|Rage|Energy|Times|Ticket|Item)/i);
  assert.match(source, /variety !== 0/);
  assert.match(source, /targetKind !== 0 && targetKind !== 1/);
  assert.ok(manifest.modules.some(item => item.name === '90-self-invincibility.js'));
  assert.ok(manifest.initializedModules.includes('90-self-invincibility.js'));
  assert.match(index, /from "\.\/modules\/90-self-invincibility\.mjs"/);
  assert.match(index, /"90-self-invincibility\.js":__initialize133/);
  assert.match(api, /getKVPV_SELF_INVINCIBILITY\(\)/);
});
