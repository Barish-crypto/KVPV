import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/08-range-evidence.mjs';
import { SKILL_CATALOG_API } from '../esm/data/skill-catalog-api.mjs';
import {
  SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS,
  SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS,
  SKILL_CATALOG_NONZERO_BASIC_IDS,
  SKILL_CATALOG_BOSS_ACTIVE_IDS,
  SKILL_CATALOG_DEFAULT_BASIC_ORDER,
  SKILL_CATALOG_ALL_IDS
} from '../esm/data/skill-catalog.generated.mjs';

function read(relative) {
  return readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
}

function installGlobals() {
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    setInterval() { return {}; },
    clearInterval() {},
    setTimeout,
    clearTimeout,
    console: { info() {}, warn() {}, error() {} },
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', level: 100, isDead: false } } },
      _$a: { SceneUtil: { curScene: 1 }, _yo: { ins: { intoSce: null } } },
      _s3: { _ZJ: { ins: { curShowId: 0 } } },
      _Co: { _Mo: { ins: { curLv: 1 } } },
      _Ic: { _aQ: { ins: { getItemCountById: () => 0 } } },
      _ke: { _Le: { instance: { curSvipLv: 0 } } }
    },
    _vX: { ins: { skills: [] } },
    _ft: {
      _nY: { ins: { getSkillVariety: () => 0, getCfgBySkillIdAndLv: () => [] } },
      _po: { ins: { getCfgById: () => [] } },
      _gY: { ins: { getCfgById: () => [] } }
    },
    _et: { getSvipLimit: () => 0 },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _C: { _Mn: { _Cn: { currentID: 1 } }, _Ba: { instance: { getRole: () => null } } },
    KVPV: { core: { scene: { combat: { claim: () => true, withdraw() {} } } } },
    KVPV_PLAYER_ASK_AT: -Infinity,
    KVPV_COMBAT_METRICS: { create() { return { report: () => ({ current: null, completed: [] }) }; } }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  Object.defineProperty(globalThis, 'KVPV_COMBAT_METRICS', { configurable: true, writable: true, value: w.KVPV_COMBAT_METRICS });
  return w;
}

test('catalog separates player 0ms basics from boss and cooldown rows', () => {
  assert.deepEqual([...SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS], [8001, 8002, 8003, 8004, 8005, 8007, 8008, 8009]);
  assert.deepEqual([...SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS], [8016, 8017, 8018, 8019, 8020]);
  assert.deepEqual([...SKILL_CATALOG_NONZERO_BASIC_IDS], [8006, 8010, 8011, 8012, 8013, 8014, 8015]);
  assert.deepEqual([...SKILL_CATALOG_BOSS_ACTIVE_IDS], [8021, 8022, 8023, 8024, 8025, 8026, 8027, 8028]);
  for (const id of [8029, 8030, 8031, 8032]) assert.equal(SKILL_CATALOG_ALL_IDS.includes(id), false, `${id} is not in the client config`);
  assert.deepEqual(SKILL_CATALOG_API.playerZeroMsBasicIds, SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS);
  assert.deepEqual(SKILL_CATALOG_API.bossZeroMsBasicIds, SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS);
});

test('default rotation spams all player 0ms basics before the jump', () => {
  assert.deepEqual([...SKILL_CATALOG_DEFAULT_BASIC_ORDER], [8005, 8007, 8008, 8009, 8004, 8002, 8003, 8001, 8006]);
  const jump = SKILL_CATALOG_DEFAULT_BASIC_ORDER.indexOf(8006);
  for (const id of SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS) {
    assert.ok(SKILL_CATALOG_DEFAULT_BASIC_ORDER.includes(id), `${id} must be in the basic rotation`);
    assert.ok(SKILL_CATALOG_DEFAULT_BASIC_ORDER.indexOf(id) < jump, `${id} must come before jump 8006`);
  }
  for (const id of SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS) {
    assert.equal(SKILL_CATALOG_DEFAULT_BASIC_ORDER.includes(id), false, `${id} is boss-only`);
  }
});

test('runtime combo policy exposes the expanded roster', () => {
  const w = installGlobals();
  initialize();
  const status = w.KVPV_COMBO_POLICY.status();
  assert.deepEqual(status.basicOrder, [...SKILL_CATALOG_DEFAULT_BASIC_ORDER]);
  assert.deepEqual(status.catalog.playerZeroMsBasicIds, [...SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS]);
  assert.deepEqual(status.catalog.bossZeroMsBasicIds, [...SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS]);
  for (const id of SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS) assert.ok(status.basicOrder.includes(id));
  assert.deepEqual(status.jumpSkillIds, [8006]);
});

test('all canonical rosters use the verified player basic set', () => {
  const files = {
    'esm/modules/00-tq-basic-profile.mjs': 'SKILL_CATALOG_BASIC_ORDER',
    'esm/modules/71-kiem-khieu-basic.mjs': '8007,8008,8009',
    'esm/modules/12-basic-outside.mjs': '8007,8008,8009',
    'esm/modules/78-tula-pvp.mjs': '8007,8008,8009',
    'esm/modules/80-tienma-quyetchien-pvp.mjs': '8007,8008,8009',
    'esm/modules/84-basic310-universal.mjs': '8007,8008,8009',
    'esm/modules/86-dinh-cao-basic-combo.mjs': '8007,8008,8009'
  };
  for (const [file, marker] of Object.entries(files)) {
    assert.match(read(file), new RegExp(marker.replace(/,/g, ',')), `${file} must include 8007-8009`);
  }
  const source = read('esm/modules/08-range-evidence.mjs');
  assert.match(source, /PLAYER_BASIC_SET\.has\(n\)/, 'Tower basic gate uses verified player IDs');
  assert.match(source, /const ids=\(towerScope\?SKILL_CATALOG_BASIC_ORDER:SKILL_CATALOG_DEFAULT_BASIC_ORDER\)\.slice\(\),p=tqFive\.report\(\)/, 'tower maps use the full basic catalog while Tian Quan keeps its verified roster');
  assert.doesNotMatch(source, /n<8001\|\|n>8006/, 'old six-ID gate must be gone');
  const profile = read('esm/modules/00-tq-basic-profile.mjs');
  assert.match(profile, /const allIds=SKILL_CATALOG_BASIC_ORDER\.slice\(\)/, 'five-basics profile must accept the full catalog');
  assert.match(profile, /Basic profile requires a catalog basic skill ID/, 'old 8001-8009 error must be gone');
  assert.match(source, /W\._Ba\?\._JJ\?\._QJ\?\.inst\?\.skillLst/, 'cloak illusion combat skills must be discovered from the Phi Phong native model');
  assert.match(source, /catalogActiveId\(skillId\)\|\|cloakIllusionId\(skillId\)/, 'variety-safe cloak illusion rows must enter the active rotation');
  assert.match(source, /const nativeCooldown=\{scale:1\}/, 'native client cooldown must stay exact after the cooldown watchdog');
  assert.match(source, /copy\[1\]=now\+\(due-now\)\*scale/, 'only copied rows get the compressed timestamp');
  assert.match(source, /const damageFirst=\{enabled:true,fairEvery:8\}/, 'damage-first must apply on every map');
  assert.match(source, /damageFirst\.enabled\|\|skillPriority==='tuyet_hoc_first'/, 'map roster must use verified damage ranking');
  assert.match(read('esm/data/skill-catalog-api.mjs'), /playerZeroMsBasicIds/);
});
