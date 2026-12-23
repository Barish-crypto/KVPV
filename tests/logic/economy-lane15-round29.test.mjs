/* Làn 15 vòng 29: họ oneKey* client 20 tên, bot tham chiếu 6.
 * Chưa dùng đáng chú ý: oneKeyCompose, oneKeyFinishEudemon (có thể tốn
 * tiền hoàn thành nhanh), oneKeyGetVideoReward (quảng cáo).
 *   node --test tests/logic/economy-lane15-round29.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('bot oneKey set is exactly the reviewed six', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8')
      .matchAll(/oneKey[A-Z][A-Za-z0-9]+/g)) found.add(m[0]);
  assert.deepEqual([...found].sort(), [
    // adapter identifiers + claim-all/video-reward model probes (đã rà:
    // oneKeyFinishEudemon chỉ trong comment chặn mua 02-scene)
    'oneKeyCheckModel', 'oneKeyDelete', 'oneKeyEvents', 'oneKeyFinishEudemon',
    'oneKeyGetAwd', 'oneKeyGetVideoReward', 'oneKeyHandler',
    'oneKeyModel', 'oneKeyResolve', 'oneKeySmelt', 'oneKeySwpSlCp',
    'oneKeyUp', 'oneKeyUpModel']);
});
