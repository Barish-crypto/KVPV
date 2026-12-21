/* Làn 15 vòng 55: đổi thưởng/đổi tiền mặt — bot không chạm.
 * c2sChangeAward (Tmec), exchangeCashRedPacket (T0zT).
 *   node --test tests/logic/economy-lane15-round55.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
test('bot has no award-exchange/cash-exchange RPC', () => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
      .matchAll(/c2sChangeAward|exchangeCash[A-Za-z]*/g)) found.add(m[0]);
  assert.deepEqual([...found], []);
});
