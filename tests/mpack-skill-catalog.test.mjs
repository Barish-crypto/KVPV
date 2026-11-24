import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(
  readFileSync(new URL('../docs-tieng-viet/mpack-skill-catalog.json', import.meta.url), 'utf8')
);
const idMap = JSON.parse(
  readFileSync(new URL('../docs-tieng-viet/mpack-skill-ids.json', import.meta.url), 'utf8')
);

test('mpack skill catalog covers every decoded row and config', () => {
  assert.equal(catalog.source.entry, 'res');
  assert.equal(catalog.source.configKeys.skill.md5, '713dd4d0b2e842c08da62ddeec872331');
  assert.equal(catalog.source.configKeys.skill_id.md5, 'd38d4c395846ba5367acc27e08bc248d');
  assert.equal(catalog.source.configKeys.skill_effect.md5, '1df88ce5de6a23abe79eddfd35dbc818');
  assert.equal(catalog.summary.rowCount, 4172);
  assert.equal(catalog.summary.uniqueSkillIdCount, 1278);
  assert.equal(catalog.summary.whitelistCfgIdCount, 35903);
  assert.equal(catalog.rows.length, catalog.summary.rowCount);
});

test('Phúc Oa Tiên Kỹ skills are owned by Phúc Oa, not manual Tuyệt Học', () => {
  const expected = [5611, 5612, 5613, 5614];
  const names = ['Long Chiến Tinh Dã', 'Hủy Thiên Diệt Địa', 'Tịnh Thế Thanh Liên', 'Tài Quyết Vạn Vật'];

  assert.deepEqual(catalog.summary.phucOaImmortalSkillIds, expected);
  assert.deepEqual(idMap.phucOaImmortal, expected);
  assert.equal(catalog.source.configKeys.fuwa_inmmortal_skill.md5, 'bf019fc079e29164c3a222231e6ea8d0');

  for (const [index, id] of expected.entries()) {
    const row = catalog.rows.find((item) => item.skillId === id);
    assert.ok(row, `${id} must be present in the skill catalog`);
    assert.equal(row.name, names[index]);
    assert.equal(row.owner, 'phuc_oa');
    assert.equal(row.manualComboCandidate, false);
    assert.ok(!idMap.manualActive.includes(id));
    assert.ok(!idMap.manualComboCandidates.includes(id));
  }
});

test('Thần Thú 77xx skills are owned by the divine beast system', () => {
  const expected = [7701, 7702, 7703, 7704, 7705, 7706, 7707, 7708, 7709, 7710, 7711, 7712];
  const names = {
    7701: 'Pháo Hồng Võ',
    7702: 'Thần Thú Nộ Hống',
    7703: 'Vô Hạn Hồi Thiên Thuật',
    7708: 'Thí Thần Lực'
  };

  assert.deepEqual(catalog.summary.thanThuSkillIds, expected);
  assert.deepEqual(idMap.thanThu, expected);

  for (const id of expected) {
    const row = catalog.rows.find((item) => item.skillId === id);
    assert.ok(row, `${id} must be present in the skill catalog`);
    assert.equal(row.owner, 'than_thu');
    assert.notEqual(row.owner, 'player');
  }
  for (const [id, name] of Object.entries(names)) {
    assert.equal(catalog.rows.find((item) => item.skillId === Number(id)).name, name);
  }
  for (const id of [7701, 7702, 7703, 7708]) {
    assert.ok(idMap.manualActive.includes(id), `${id} must stay in the active skill set`);
  }
  for (const id of [7704, 7705, 7706, 7707, 7709, 7710, 7711, 7712]) {
    assert.ok(!idMap.manualActive.includes(id), `${id} is passive/support`);
  }
});

test('mpack skill catalog marks proc children separately from manual combos', () => {
  const child = catalog.rows.find((row) => row.cfgId === 30220001);
  const parent = catalog.rows.find((row) => row.cfgId === 30210001);

  assert.equal(child.skillId, 3022);
  assert.equal(child.variety, 2);
  assert.equal(child.isProcChild, true);
  assert.equal(child.procParentCfgId, 30210001);
  assert.equal(child.manualComboCandidate, false);

  assert.equal(parent.skillId, 3021);
  assert.equal(parent.typeClass, 'passive');
  assert.equal(parent.isProcParent, true);
  assert.ok(parent.procChildCfgIds.includes(30220001));

  assert.ok(idMap.procParents.includes(3021));
  assert.ok(idMap.procChildren.includes(3022));
  assert.ok(!idMap.manualComboCandidates.includes(3022));
});

test('mpack skill catalog includes jump skill and known active damage rows', () => {
  const jump = catalog.rows.find((row) => row.cfgId === 80060001);
  assert.equal(jump.name, 'Nhân vật nhảy tấn công');
  assert.equal(jump.typeClass, 'basic');
  assert.ok(idMap.manualComboCandidates.includes(8006));

  const ultimate = catalog.rows.find((row) => row.cfgId === 10080001);
  assert.equal(ultimate.name, 'Hồng Hoang Cuồng Bạo');
  assert.equal(ultimate.damageMultiplier, 3);
  assert.deepEqual(ultimate.levelRange, [1, 3000]);
  assert.equal(ultimate.whitelistLevels.length, 3000);
});
