/* Làn 15 vòng 16: khóa RPC mở hộp/gacha của client khỏi bot.
 * Client có c2sOpenBox/c2sStartLottery/c2sDrawGlovs/c2sSaveOrDraw/
 * c2sDrawInviteGift; bot dùng 0 — sender mới làm test đỏ buộc rà kinh tế.
 *   node --test tests/logic/economy-lane15-round16.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // opcode names in blocklist comments (02-scene lane20) are not senders

const GACHA = ['c2sOpenBox', 'c2sStartLottery', 'c2sDrawGlovs',
  'c2sSaveOrDraw', 'c2sDrawInviteGift'];
test('no module references client gacha/box RPCs', () => {
  const hits = [];
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs'))) {
    const src = stripComments(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const name of GACHA) if (src.includes(name)) hits.push(f + ':' + name);
  }
  assert.deepEqual(hits, []);
});
