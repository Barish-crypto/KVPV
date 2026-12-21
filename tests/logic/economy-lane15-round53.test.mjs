/* Làn 15 vòng 53: họ Gift client có c2sDicntGiftBuy (mua gói giảm giá,
 * tiền thật) — bot không được chạm; c2sGetInviteGift client tự nhận.
 *   node --test tests/logic/economy-lane15-round53.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('bot has no gift-buy/invite-gift RPC', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
      .matchAll(/c2s(DicntGiftBuy|DrawInviteGift|GetInviteGift)\b/g)) found.add(m[0]);
  assert.deepEqual([...found], []);
});
