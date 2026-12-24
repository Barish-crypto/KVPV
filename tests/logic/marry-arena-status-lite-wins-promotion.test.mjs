/* Arena statusLite lacked winsToPromotion.
 *   node --test tests/logic/marry-arena-status-lite-wins-promotion.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite winsToPromotion', () => {
  assert.match(src, /award:S\.award\?\{kind:S\.award\.kind,seg:S\.award\.seg,at:S\.award\.at\}:null,winsToPromotion:\(\(\)=>\{const need=Number\(model\(\)\?\.getUpNeedScore\?\.\(\)\),pro=Number\(model\(\)\?\.getCurProScore\?\.\(\)\);const avg=S\.outcomes\.wins>0\?S\.outcomes\.scoreGain\/S\.outcomes\.wins:0;return Number\.isFinite\(need\)&&need>pro&&avg>0\?Math\.ceil\(\(need-pro\)\/avg\):null;\}\)\(\)\}\),status:/);
});
