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
