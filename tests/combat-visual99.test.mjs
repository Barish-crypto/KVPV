import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/00-skill-async-observer.mjs';

function installFixture() {
  const tweenCalls = [];
  const actorId = '123456';
  const originalTween = function getActionTween(name, play, speed) {
    tweenCalls.push({ name, play, speed });
    return { name, speed };
  };
  const avatar = { getActionTween: originalTween };
  const petAvatar = { getActionTween: originalTween };
  const fuwaAvatar = { getActionTween: originalTween };
  const companionContext = target => ({
    getComponent() { return { _Qrt: target }; },
    property: { get(key) { return key === 'avatar' ? target : undefined; } }
  });
  let combatCalls = 0;
  const combat = {
    _Qrt: avatar,
    combat(...args) { combatCalls++; return args; }
  };
  const role = {
    getComponent() { return combat; },
    property: { get(key) {
      if (key === 'avatar') return avatar;
      if (key === 'petContext') return companionContext(petAvatar);
      if (key === 'fuwaContext') return companionContext(fuwaAvatar);
      return undefined;
    } }
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: actorId,
    setInterval() { return { id: 'visual' }; },
    clearInterval() {},
    setTimeout,
    clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    KVPV_ASK_GAP_MS: 10,
    _Ba: {
      _rJ: { _O$: { ins: { actorId, isDead: false } } },
      _s3: { _ZJ: { ins: { curShowId: 0 } } },
      _Co: { _Mo: { ins: { curLv: 1 } } }
    },
    _d: { _Yct: { _Het: 'combat' } },
    _C: { _Ba: { instance: { getRole: () => role } } }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  Object.defineProperty(globalThis, 'KVPV_V1', { configurable: true, writable: true, value: undefined });
  return { w, avatar, petAvatar, fuwaAvatar, originalTween, combat, tweenCalls, get combatCalls() { return combatCalls; } };
}

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

test('combat visual controller defaults to unlimited (finite engine cap) on the owned actor', () => {
  const fixture = installFixture();
  initialize();
  const visual = fixture.w.KVPV_COMBAT_VISUAL;
  assert.ok(visual, 'global visual controller is installed');
  const status = visual.status();
  assert.equal(status.enabled, true);
  assert.equal(status.factor, 1000000000);
  assert.equal(status.requestedFactor, Infinity);
  assert.equal(status.unlimited, true);
  assert.equal(status.cap, 1000000000);
  assert.equal(status.active, true);
  assert.equal(status.hookActive, true);
  assert.equal(status.visualOnly, true);

  fixture.avatar.getActionTween('combat_fx', true, 1);
  assert.equal(fixture.tweenCalls.at(-1).speed, 1000000000);
  assert.equal(status.applied + 1, visual.status().applied);
  assert.equal(fixture.combatCalls, 0, 'visual scaling never casts or sends a skill');
});

test('actor attack and skill animations keep native speed', () => {
  const fixture = installFixture();
  initialize();
  const visual = fixture.w.KVPV_COMBAT_VISUAL;
  const applied = visual.status().applied;
  for (const name of ['attack', 'attack_1_1', 'attack_1_2', 'attack_1_3', 'attack_1_4', 'attack_1_5', 'skill_01', 'skill_08', '技能攻击']) {
    fixture.avatar.getActionTween(name, true, 3);
    assert.equal(fixture.tweenCalls.at(-1).speed, 3, `${name} must stay native`);
  }
  assert.equal(visual.status().applied, applied, 'actor actions must not count as scaled effect tweens');
});

test('movement, idle and death animations are left at native speed', () => {
  const fixture = installFixture();
  initialize();
  for (const name of ['run', 'walk', 'stand', 'idle', 'dead', '骑乘']) {
    fixture.avatar.getActionTween(name, true, 1);
    assert.equal(fixture.tweenCalls.at(-1).speed, 1, `${name} must not be scaled`);
  }
  fixture.avatar.getActionTween('技能攻击', true, 2);
  assert.equal(fixture.tweenCalls.at(-1).speed, 2, 'skill action must stay native');
});

test('companion attack animations use the same unlimited visual cap', () => {
  const fixture = installFixture();
  initialize();
  const visual = fixture.w.KVPV_COMBAT_VISUAL;
  const status = visual.status();
  assert.equal(status.companionHooks, 2);
  assert.deepEqual(status.companionKinds.sort(), ['fuwaContext', 'petContext']);

  fixture.petAvatar.getActionTween('attack', true, 3);
  assert.equal(fixture.tweenCalls.at(-1).speed, 1000000000, 'pet attack must use the finite unlimited cap');
  fixture.fuwaAvatar.getActionTween('skill_01', true, 2);
  assert.equal(fixture.tweenCalls.at(-1).speed, 1000000000, 'fuwa skill must use the finite unlimited cap');
  fixture.petAvatar.getActionTween('run', true, 1);
  assert.equal(fixture.tweenCalls.at(-1).speed, 1, 'companion movement stays native');

  visual.configure({ enabled: false });
  assert.equal(fixture.petAvatar.getActionTween, fixture.originalTween, 'companion hook must be released');
  assert.equal(fixture.fuwaAvatar.getActionTween, fixture.originalTween);
});

test('disable restores the native tween method; invalid factors are rejected', () => {
  const fixture = installFixture();
  initialize();
  const visual = fixture.w.KVPV_COMBAT_VISUAL;
  assert.notEqual(fixture.avatar.getActionTween, fixture.originalTween);
  visual.configure({ enabled: false });
  assert.equal(fixture.avatar.getActionTween, fixture.originalTween, 'original method is restored');
  fixture.avatar.getActionTween('combat_fx', true, 1);
  assert.equal(fixture.tweenCalls.at(-1).speed, 1);
  assert.throws(() => visual.configure({ factor: 0 }), /Visual factor/);
  const reenabled = visual.configure({ enabled: true, factor: 9 });
  assert.equal(reenabled.factor, 9);
  assert.equal(reenabled.unlimited, false);
  fixture.avatar.getActionTween('combat_fx', true, 1);
  assert.equal(fixture.tweenCalls.at(-1).speed, 9);
});

test('unlimited config accepts max aliases and can revert to a finite factor', () => {
  const fixture = installFixture();
  initialize();
  const visual = fixture.w.KVPV_COMBAT_VISUAL;
  for (const value of ['unlimited', 'max', 'infinite', Infinity]) {
    const status = visual.configure({ factor: value });
    assert.equal(status.unlimited, true, `${String(value)} must enable unlimited mode`);
    assert.equal(status.factor, 1000000000);
    fixture.avatar.getActionTween('combat_fx', true, 1);
    assert.equal(fixture.tweenCalls.at(-1).speed, 1000000000);
  }
  const reverted = visual.configure({ unlimited: false });
  assert.equal(reverted.factor, 99);
  assert.equal(reverted.unlimited, false);
  fixture.avatar.getActionTween('combat_fx', true, 1);
  assert.equal(fixture.tweenCalls.at(-1).speed, 99);
  const shorthand = visual.configure({ unlimited: true });
  assert.equal(shorthand.unlimited, true);
  assert.equal(shorthand.factor, 1000000000);
});

test('per-module visual hooks defer to the single global owner', () => {
  for (const file of [
    'esm/modules/08-range-evidence.mjs',
    'esm/modules/12-basic-outside.mjs',
    'esm/modules/71-kiem-khieu-basic.mjs',
    'esm/modules/76-trutien-pvp.mjs',
    'esm/modules/81-tranh-ba-tu-phuong-pvp.mjs'
  ]) {
    assert.match(read(file), /KVPV_COMBAT_VISUAL\?\.enabled/, `${file} must avoid double scaling`);
  }
  assert.match(read('esm/api.mjs'), /getKVPV_COMBAT_VISUAL\(\)/);
  const source = read('esm/modules/00-skill-async-observer.mjs');
  assert.doesNotMatch(source, /GMcommand|attr_buff/i);
  assert.doesNotMatch(source, /timeScale\s*=/, 'only the tween speed argument is changed');
  assert.doesNotMatch(source, /_f7t|mover\.speed\s*=/, 'no cooldown selector or world movement is touched');
  assert.match(source, /W\.KVPV_COMBAT_VISUAL=Object\.freeze/);
  assert.match(source, /VISUAL_MAX_FACTOR=1000000000/);
  assert.match(source, /ACTOR_COMBAT_ANIM=/);
  assert.match(source, /normalizeVisualFactor\(value\)/);
});

test('tween governor stays off by default and only throttles when opted in', () => {
  const fixture = installFixture();
  initialize();
  const visual = fixture.w.KVPV_COMBAT_VISUAL;
  assert.equal(visual.status().governor.enabled, false, 'high tween rate must not slow the default cast cadence');
  assert.equal(visual.status().governor.currentGapMs, 10);
  assert.equal(visual.status().factor, 1000000000, 'unlimited visual speed is untouched');

  for (let i = 0; i < 8; i++) fixture.avatar.getActionTween('combat_fx', true, 1);
  visual.sampleGovernor(Date.now() + 100);
  for (let i = 0; i < 8; i++) fixture.avatar.getActionTween('combat_fx', true, 1);
  visual.sampleGovernor(Date.now() + 200);
  assert.equal(fixture.w.KVPV_ASK_GAP_MS, 10, 'pressure alone must not widen the gap');

  visual.configure({ governor: true });
  for (let i = 0; i < 8; i++) fixture.avatar.getActionTween('combat_fx', true, 1);
  visual.sampleGovernor(Date.now() + 100);
  for (let i = 0; i < 8; i++) fixture.avatar.getActionTween('combat_fx', true, 1);
  visual.sampleGovernor(Date.now() + 200);

  const pressured = visual.status().governor;
  assert.equal(pressured.maxThrottleMs, 40, 'governor ceiling must not slow attack cadence');
  assert.equal(pressured.highRate, 55, 'governor must only trigger on genuine tween bursts');
  assert.ok(pressured.throttleMs >= 10, 'sustained high animation rate must widen the gap');
  assert.equal(fixture.w.KVPV_ASK_GAP_MS, 10 + pressured.throttleMs);
  assert.equal(visual.status().factor, 1000000000, 'unlimited visual speed is untouched');

  visual.configure({ governor: false });
  assert.equal(fixture.w.KVPV_ASK_GAP_MS, 10);
  assert.equal(visual.status().governor.active, false);
});
