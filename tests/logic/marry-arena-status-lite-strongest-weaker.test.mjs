/* Arena statusLite lacked strongestWeakerPower.
 *   node --test tests/logic/marry-arena-status-lite-strongest-weaker.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite strongestWeakerPower', () => {
  assert.match(src, /weakestOpponentPower:\(\(\)=>\{[\s\S]*?\}\)\(\),strongestWeakerPower:\(\(\)=>\{const l=model\(\)\?\.getFightInfo\?\.\(\),tp=Number\(model\(\)\?\.getTotalFightVal\?\.\(\)\);if\(!Array\.isArray\(l\)\|\|!\(tp>0\)\)return null;const ps=l\.filter\(x=>Array\.isArray\(x\)&&Number\(x\[3\]\)===0&&Number\(x\[1\]\)<tp\)\.map\(x=>Number\(x\[1\]\)\);return ps\.length\?Math\.max\(\.\.\.ps\):null;\}\)\(\)[,}]/);
});
