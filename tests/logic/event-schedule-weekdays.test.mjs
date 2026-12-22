import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Pin lich theo anh ingame Abigail 2026-12-22 (day: 0=CN,1=T2..6=T7)
const src = readFileSync(new URL('../../esm/modules/03-daily-core.mjs', import.meta.url), 'utf8');
const row = k => src.match(new RegExp(`\\{key:'${k}'[^}]*\\}`))?.[0] || '';
test('lich event theo thu khop anh ingame', () => {
  assert.match(row('dao_nguyen'), /days:\[0,1,3,5\]/); // T2,4,6,CN
  assert.match(row('tranh_ba_dinh_cao'), /days:\[2,4,6\]/); // T3,5,7
  assert.match(row('tam_tien'), /days:\[2,6\]/);
  assert.match(row('diet_tho_hao'), /days:\[4,5,6\]/);
  assert.match(row('tu_la'), /days:\[0,1,2,3\]/);
  assert.match(row('thien_the'), /days:\[0,1,3,5\]/);
  assert.match(row('tien_ma'), /days:\[5\]/);
  assert.match(row('kiem_khieu_quan_hung'), /days:\[0\]/);
});
