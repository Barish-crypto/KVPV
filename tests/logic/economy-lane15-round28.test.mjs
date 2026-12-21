/* Làn 15 vòng 28: họ req*Award/Rew* client 8 tên, bot dùng 3.
 * Chưa dùng: reqEntityAwd (hồng bao tiền mặt), reqTargetTaskAwd,
 * reqGetRebuildReward, reqGetReturnTaskReward (người chơi quay lại).
 *   node --test tests/logic/economy-lane15-round28.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('bot req-award set is exactly the reviewed three', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8')
      .matchAll(/req[A-Z][A-Za-z]*(?:Award|Reward|Awd)[A-Za-z]*/g))
      found.add(m[0]);
  assert.deepEqual([...found].sort(), [
    'reqGetDemonTowerLevelReward', 'reqHurtReward', 'reqSignAwd',
    // chỉ xuất hiện trong comment danh sách CHẶN mua (02-scene PURCHASE_RPC)
    'reqSoulmateBuyMarryRewardCard']);
});
