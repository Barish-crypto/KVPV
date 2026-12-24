/* Arena statusLite lacked weakestOpponentPower.
 *   node --test tests/logic/marry-arena-status-lite-weakest.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite weakestOpponentPower', () => {
  assert.match(src, /powerMarginPct:\(\(\)=>\{[\s\S]*?\}\)\(\),weakestOpponentPower:\(\(\)=>\{const l=model\(\)\?\.getFightInfo\?\.\(\);if\(!Array\.isArray\(l\)\)return null;const ps=l\.filter\(x=>Array\.isArray\(x\)&&Number\(x\[3\]\)===0\)\.map\(x=>Number\(x\[1\]\)\)\.filter\(Number\.isFinite\);return ps\.length\?Math\.min\(\.\.\.ps\):null;\}\)\(\)[,}]/);
});
