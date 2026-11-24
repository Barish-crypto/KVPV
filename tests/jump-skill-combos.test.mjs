import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {SKILL_CATALOG_ACTIVE_IDS,SKILL_CATALOG_BASIC_IDS,SKILL_CATALOG_PROC_CHILD_IDS,
  SKILL_CATALOG_META,SKILL_CATALOG_PHUCOA_IMMORTAL_IDS,SKILL_CATALOG_THAN_THU_IDS} from '../esm/data/skill-catalog.generated.mjs';
import {SKILL_CATALOG_API} from '../esm/data/skill-catalog-api.mjs';

const read = relative => readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');
const includesAll = (source, values, label) => {
  for (const value of values) {
    assert.ok(source.includes(value), `${label} must include ${value}`);
  }
};

test('every canonical combo roster includes client jump skill 8006', () => {
  const sources = {
    '08-range-evidence': read('esm/modules/08-range-evidence.mjs'),
    '09-combat-engine': read('esm/modules/09-combat-engine.mjs'),
    '12-basic-outside': read('esm/modules/12-basic-outside.mjs'),
    '84-basic310-universal': read('esm/modules/84-basic310-universal.mjs'),
    '86-dinh-cao-basic-combo': read('esm/modules/86-dinh-cao-basic-combo.mjs'),
    '71-kiem-khieu-basic': read('esm/modules/71-kiem-khieu-basic.mjs'),
    '23-beast-island': read('esm/modules/23-beast-island.mjs'),
    '85-le-hoi-khu-thu-boss': read('esm/modules/85-le-hoi-khu-thu-boss.mjs'),
    '00-tq-basic-profile': read('esm/modules/00-tq-basic-profile.mjs'),
    '76-trutien-pvp': read('esm/modules/76-trutien-pvp.mjs'),
    '77-strongest-team-pvp': read('esm/modules/77-strongest-team-pvp.mjs'),
    '78-tula-pvp': read('esm/modules/78-tula-pvp.mjs'),
    '80-tienma-quyetchien-pvp': read('esm/modules/80-tienma-quyetchien-pvp.mjs'),
    '81-tranh-ba-tu-phuong-pvp': read('esm/modules/81-tranh-ba-tu-phuong-pvp.mjs'),
    '59-road-cadence': read('esm/modules/59-road-cadence.mjs'),
    '00-skill-async-observer': read('esm/modules/00-skill-async-observer.mjs'),
    '00-combat-metrics': read('esm/modules/00-combat-metrics.mjs')
  };

  assert.ok(SKILL_CATALOG_BASIC_IDS.includes(8006), 'catalog basic roster must keep client jump skill 8006');
  assert.ok(SKILL_CATALOG_ACTIVE_IDS.length > 8, 'catalog active roster must be expanded beyond the legacy eight');

  for (const [name, source] of Object.entries(sources)) {
    assert.match(source, /8006|KVPV_SKILL_CATALOG|SKILL_CATALOG_API/,
      `${name} combo must reference the jump skill or the catalog that contains it`);
  }

  includesAll(sources['08-range-evidence'], [
    'JUMP_SKILL_IDS=Object.freeze([8006])',
    'JUMP_SKILL_SET.has(n)',
    'SKILL_CATALOG_BASIC_IDS',
    'SKILL_CATALOG_ACTIVE_IDS',
    'basicOrder:SKILL_CATALOG_DEFAULT_BASIC_ORDER.slice()',
    'isBasicSkill:catalogBasicId'
  ], '08-range-evidence');

  assert.match(sources['12-basic-outside'], /pveBasic[^\n]*KVPV_SKILL_CATALOG/);
  assert.match(sources['12-basic-outside'], /const basic=[^\n]*KVPV_SKILL_CATALOG/);
  assert.match(sources['09-combat-engine'], /const basicIds=[^\n]*catalog\?\.basicIds/);
  assert.match(sources['84-basic310-universal'], /BASIC_IDS=Object\.freeze\(W\.KVPV_SKILL_CATALOG/);
  assert.match(sources['76-trutien-pvp'], /catalog\.basicIds\.slice\(\)/);
  assert.match(sources['71-kiem-khieu-basic'], /skills:\[[^\]]*8006/);
  assert.match(sources['78-tula-pvp'], /skills:\(W\.KVPV_SKILL_CATALOG/);
  assert.match(sources['80-tienma-quyetchien-pvp'], /skills:\(W\.KVPV_SKILL_CATALOG/);
});

test('runtime catalog keeps Phúc Oa Tiên Kỹ outside player Tuyệt Học', () => {
  assert.deepEqual([...SKILL_CATALOG_PHUCOA_IMMORTAL_IDS], [5611, 5612, 5613, 5614]);
  for (const id of SKILL_CATALOG_PHUCOA_IMMORTAL_IDS) {
    assert.equal(SKILL_CATALOG_API.isPhucOa(id), true, `${id} must be known as Phúc Oa`);
    assert.equal(SKILL_CATALOG_API.isActive(id), false, `${id} must not be a player Tuyệt Học`);
    assert.equal(SKILL_CATALOG_API.isCombo(id), false, `${id} must not enter manual combos`);
    assert.ok(!SKILL_CATALOG_ACTIVE_IDS.includes(id));
    assert.ok(!SKILL_CATALOG_BASIC_IDS.includes(id));
  }
});

test('Thánh Trang proc children stay outside the manual combo roster', () => {
  const source = read('esm/modules/08-range-evidence.mjs');
  assert.ok(source.includes('parentIds:Object.freeze([3021,3031,3061])'), 'passive parents must be advertised');
  assert.ok(source.includes('childIds:Object.freeze([3022,3032])'), 'type-1 proc children must be advertised');
  assert.ok(source.includes('excludedFromCombo:true'), 'proc children must stay outside manual combos');
  assert.ok(source.includes('nativeMayDisplay:true'), 'native UI may show proc children');
  assert.ok(source.includes('/chủ động\\s*$/i.test'), 'MPACK extras must reject -Chủ Động proc rows');
  assert.ok(source.includes('if(variety===2||variety===3)return false'), 'active rows must reject variety 2/3 panel skills');
  assert.ok(source.includes('normalized.every(catalogBasicId)'), 'basic validation must use the catalog membership');
  assert.ok(source.includes('normalized.every(catalogActiveId)'), 'TH validation must use the catalog membership');
  for (const child of [3022, 3032]) {
    assert.ok(SKILL_CATALOG_PROC_CHILD_IDS.includes(child), `${child} must be catalogued as a proc child`);
    assert.ok(!SKILL_CATALOG_BASIC_IDS.includes(child), `${child} must stay outside manual basic combos`);
    assert.ok(!SKILL_CATALOG_ACTIVE_IDS.includes(child), `${child} must stay outside manual active combos`);
  }
});

test('native combo source applies on every map controller', () => {
  const pve = [
    '08-range-evidence', '09-combat-engine', '12-basic-outside', '23-beast-island',
    '71-kiem-khieu-basic', '84-basic310-universal', '85-le-hoi-khu-thu-boss',
    '86-dinh-cao-basic-combo'
  ];
  for (const name of pve) {
    assert.ok(read(`esm/modules/${name}.mjs`).includes('KVPV_MAP_SKILL_SWEEP'), `${name} must use the shared native-tuned sweep`);
  }

  const trutien = read('esm/modules/76-trutien-pvp.mjs');
  assert.ok(trutien.includes("KVPV_COMBO_POLICY?.fallbackOrder?.('basic'"), 'Tru Tien PvP must use the shared fallback order');
  assert.ok(trutien.includes('KVPV_COMBO_POLICY?.captureRows?.(s)'), 'Tru Tien PvP must feed native telemetry');

  for (const name of ['77-strongest-team-pvp', '78-tula-pvp', '80-tienma-quyetchien-pvp', '81-tranh-ba-tu-phuong-pvp']) {
    const source = read(`esm/modules/${name}.mjs`);
    assert.ok(source.includes('_f7t(pool'), `${name} must keep native selector order`);
    assert.ok(source.includes('KVPV_COMBO_POLICY?.captureRows?.(selector)'), `${name} must feed native telemetry`);
  }
});

test('native combo source is validated in the runtime', () => {
  const source = read('esm/modules/08-range-evidence.mjs');
  assert.ok(source.includes("const COMBO_SOURCES=Object.freeze(['native','custom'])"), 'combo source must be validated');
  assert.ok(source.includes("source:'native'"), 'native must be the tuned default source');
  assert.ok(source.includes('nativeIdsFromRows'), 'runtime rows must feed the native fallback');
  assert.ok(source.includes('resetNativeHoly'), 'native proc observer must be resettable');
});

test('Thánh Trang proc telemetry is captured in the runtime', () => {
  const sweep = read('esm/modules/08-range-evidence.mjs');
  const start = sweep.indexOf('function mapSkillSweep');
  const transformAt = sweep.indexOf('if(formTransformed())', start);
  const captureAt = sweep.indexOf('comboCaptureRows(selector)', start);
  assert.ok(start >= 0 && transformAt > start && captureAt > start && captureAt < transformAt,
    'proc telemetry must be captured before the Ma Than transform early return');
  assert.ok(sweep.includes('configureHolyProcTag'), 'combo policy must own the opt-in proc tag');
  const engine = read('esm/modules/09-combat-engine.mjs');
  const keeper = read('esm/modules/09-range-keeper310.mjs');
  assert.ok(engine.includes('holyProcTagGoal?.(distance)'), 'combat ring must consume the bounded tag goal');
  assert.equal((engine.match(/holyProcTagCast\?\.\(\)/g) || []).length, 2,
    'both real cast sites must end the tag exactly once');
  assert.ok(keeper.includes('holyProcTagGoal?.(currentDistance)'), '310 keeper must share the same tag goal');
  assert.ok(!/combat\.combat\((?:3022|3032)/.test(engine + keeper), 'no controller may directly cast a proc row');
  assert.ok(sweep.includes('function holyProcTagObserve'), 'status polling must be a safe distance heartbeat');
  assert.ok(sweep.includes("holyTagState.reason='waiting_distance_sample'"), 'an active tag must not report a vague approach state before sampling');
});

test('Thần Thú skills stay in the active roster with their own catalog family', () => {
  const expected=[7701,7702,7703,7704,7705,7706,7707,7708,7709,7710,7711,7712];
  assert.deepEqual(SKILL_CATALOG_THAN_THU_IDS, expected);
  assert.equal(SKILL_CATALOG_META.thanThuCount, expected.length);
  assert.deepEqual(SKILL_CATALOG_API.thanThuIds, expected);

  for (const id of expected) {
    assert.equal(SKILL_CATALOG_API.isThanThu(id), true, `${id} must be known as Thần Thú`);
    assert.equal(SKILL_CATALOG_API.isPhucOa(id), false, `${id} must not be tagged Phúc Oa`);
  }
  for (const id of [7701, 7702, 7703, 7708]) {
    assert.equal(SKILL_CATALOG_API.isActive(id), true, `${id} must remain in the active skill roster`);
  }
  for (const id of [7704, 7705, 7706, 7707, 7709, 7710, 7711, 7712]) {
    assert.equal(SKILL_CATALOG_API.isActive(id), false, `${id} is passive/support, not a manual active`);
  }
});
