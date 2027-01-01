/* Làn 15 vòng 20: tập c2sGet* bot dùng = 11/55 (8 sender + 3 fingerprint adapter-only: GetInvestAward/GetBuyInvestAward/GetDicntGiftInfo chỉ typeof trong 00-native-adapter, không gửi) của client. c2sGetBranchAndBossInfo đã gỡ.
 * Candidate thưởng miễn phí chưa dùng tên c2s (có thể đã qua wrapper
 * minified, vd reqSignAwd): GetSignAwd/GetDayAwd/GetContinueAwd/
 * GetGrowAwd/GetAllAward/GetReward/GetPointAward/GetInviteGift.
 *   node --test tests/logic/economy-lane15-round20.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('bot c2sGet set is exactly the reviewed eleven', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8')
      .matchAll(/c2sGet[A-Za-z0-9]+/g)) found.add(m[0]);
  assert.deepEqual([...found].sort(), [
    'c2sGetAward', 'c2sGetBuyInvestAward',
    'c2sGetDicntGiftInfo', 'c2sGetDirectBuyReward',
    'c2sGetExpPkg', 'c2sGetFirstAward', 'c2sGetInfo', 'c2sGetInvestAward', 'c2sGetPoint',
    'c2sGetStageAward', 'c2sGetTaskAward']);
});
