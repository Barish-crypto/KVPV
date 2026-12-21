/* Làn 15 vòng 57: census c2s client 104 tên (Get 56); họ tiêu tiền
 * ngoài Get đều vắng trong bot.
 *   node --test tests/logic/economy-lane15-round57.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('spend-shaped non-Get c2s absent in bot', () => {
  const re = /c2s(BuyEgg|BuyLv|DicntGiftBuy|DistributeEraRedPacket|InlayGlovs|OpenEgg|Pay|RechargeByXianCoin|RobMarryRedPkt|RollDice|RollGoldDice|SingleFinishEudemon|TurnCard|ChangeAward)\b/g;
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').matchAll(re))
      found.add(m[0]);
  assert.deepEqual([...found], []);
});
