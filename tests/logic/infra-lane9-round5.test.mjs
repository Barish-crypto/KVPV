/* Làn 9 vòng 5: expedition target thiếu position, statusLite thật nhẹ,
 * scenarios hot-reload cập nhật + deep-freeze.
 *   node --test tests/logic/infra-lane9-round5.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;

test('expedition final target: missing position is not distance zero', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '123';
  const role = (id, pos) => ({ id, isValid: true,
    property: { get: k => k === 'position' ? pos : k === 'hp' ? [100, 100] : id } });
  const roles = new Map([[123, role(123, { x: 0, y: 0 })],
    [201, role(201, null)], [202, role(202, { x: 300, y: 0 })]]);
  globalThis._C = { _Mn: { _Cn: { currentID: 7400 } },
    _Ba: { instance: { getRole: id => roles.get(Number(id)) ?? null } } };
  globalThis._Ba = {
    _$a: { _yo: { ins: { intoSce: [7400], isInMission: false } },
      SceneUtil: { curScene: 74, isCommonScene: false } },
    _rJ: { _O$: { ins: { actorId: 123 } } },
    _n1: { _k7: { _eet: { ins: { stage: 3, checkIsB: () => true,
      enemyInfo: [[201], [202]] } } } },
  };
  globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 74] } } };
  const mod = await load('00-far-scope.mjs', '?lane9r5=1');
  mod.initialize();
  const target = globalThis.KVPV_FAR_SCOPE.expeditionFinalTarget();
  assert.equal(target?.id, 202, 'role without position must not win as nearest');
});

test('observer statusLite carries only what pollers read', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '123';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 123 } } } };
  const mod = await load('00-skill-async-observer.mjs', '?lane9r5=1');
  mod.initialize();
  const lite = globalThis.KVPV_SKILL_ASYNC_OBSERVER.statusLite();
  assert.equal(typeof lite.castVerification.confirmed, 'number');
  assert.equal(typeof lite.rotation.casts, 'number');
  assert.equal(lite.companionLanes.enabled, true);
  assert.ok(lite.companionLanes.damagePerSec);
  assert.ok(lite.companionLanes.skills);
  assert.equal(lite.companionLanes.recent, undefined, 'no recent copy in lite');
  assert.equal(lite.companionLanes.events, undefined, 'no events copy in lite');
  assert.equal(lite.companionLanes.damage, undefined, 'no damage copy in lite');
  globalThis.KVPV_SKILL_ASYNC_OBSERVER.stop();
  globalThis.KVPV_COMBAT_VISUAL?.stop?.();
});

test('module scenarios hot-reload replaces contract and deep-freezes', async () => {
  globalThis.KVPV_MODULE_SCENARIOS = { version: 0, modules: [], scenarios: [] };
  const mod = await load('00-module-scenarios.mjs', '?lane9r5=1');
  mod.initialize();
  const sc = globalThis.KVPV_MODULE_SCENARIOS;
  assert.equal(sc.version, 1, 'new bundle contract replaces stale one');
  assert.ok(Object.isFrozen(sc));
  assert.ok(Object.isFrozen(sc.modules), 'modules array frozen');
  assert.ok(Object.isFrozen(sc.modules[0]), 'module entries frozen');
  assert.ok(Object.isFrozen(sc.defaults), 'defaults frozen');
});
