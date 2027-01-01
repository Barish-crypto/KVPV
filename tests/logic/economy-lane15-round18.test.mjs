/* Làn 15 vòng 18: ma trận toàn bộ tên RPC c2s* trong bot (15 tên = 11 + 4 fingerprint adapter; c2sGetBranchAndBossInfo/c2sWearEquip đã gỡ khỏi bot).
 * Phân loại: nhận thưởng 7, fusion 1 (qua guard), dùng đồ 1 (qua guard),
 * mặc đồ 1, đăng ký tên 1, nhãn gói đã mua 1, info 1. Tên mới = test đỏ.
 *   node --test tests/logic/economy-lane15-round18.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // opcode names in blocklist comments (02-scene lane20) are not senders

const EXPECTED = {
  claim: ['c2sGetAward', 'c2sGetExpPkg', 'c2sGetFirstAward', 'c2sGetPoint',
    'c2sGetStageAward', 'c2sGetTaskAward', 'c2sGetDirectBuyReward'],
  info: ['c2sGetInfo'],
  gated: ['c2sOneKeyFusion', 'c2sUseBagItem'],
  other: ['c2sName'],
  fingerprint: ['c2sGetBuyInvestAward', 'c2sGetDicntGiftInfo', 'c2sGetInvestAward', 'c2sSetHideSvip'], // 00-native-adapter typeof only, never sent
};
test('bot c2s RPC name set equals the classified matrix', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of stripComments(fs.readFileSync(path.join(dir, f), 'utf8'))
      .matchAll(/c2s[A-Za-z0-9]+/g)) found.add(m[0]);
  const expected = Object.values(EXPECTED).flat().sort();
  assert.equal(expected.length, 15);
  assert.deepEqual([...found].sort(), expected);
});
