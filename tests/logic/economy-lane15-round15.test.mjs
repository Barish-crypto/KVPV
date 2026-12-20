/* Làn 15 vòng 15: khóa tập RPC dạng tiêu tiền toàn bot.
 * Chỉ được phép c2sGetDirectBuyReward (nhận gói ĐÃ mua) dạng nhãn ở 01;
 * bất kỳ RPC buy/shop/auction/pay/recharge mới nào làm test đỏ.
 *   node --test tests/logic/economy-lane15-round15.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // opcode names in blocklist comments (02-scene lane20) are not senders

test('spend-shaped RPC set is exactly the reviewed claim label', () => {
  const found = new Map();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs'))) {
    const src = stripComments(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const m of src.matchAll(/c2s[A-Za-z]*(?:Buy|Shop|Auction|Pay|Recharge|Charge)[A-Za-z]*/g))
      found.set(m[0], [...(found.get(m[0]) ?? []), f]);
  }
  assert.deepEqual([...found.keys()].sort(), ['c2sGetBuyInvestAward', 'c2sGetDirectBuyReward']); // BuyInvestAward: adapter typeof fingerprint only, never sent
  assert.deepEqual([...new Set(found.get('c2sGetBuyInvestAward'))], ['00-native-adapter.mjs']);
  assert.deepEqual(found.get('c2sGetDirectBuyReward'), ['01-red-dot-module.mjs']);
});
