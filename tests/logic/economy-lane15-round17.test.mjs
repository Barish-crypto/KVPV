/* Làn 15 vòng 17: họ RPC phá huỷ vật phẩm + tập fusion.
 * Client không có sell/decompose/drop/discard RPC; fusion chỉ
 * c2sGetFusionInfo + c2sOneKeyFusion (đã qua SMELT_GUARD vòng 14).
 *   node --test tests/logic/economy-lane15-round17.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
const scan = re => {
  const found = new Set();
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(re))
      found.add(m[0]);
  return [...found].sort();
};
test('no destructive item RPC names in bot', () => {
  assert.deepEqual(scan(/c2s[A-Za-z]*(?:Sell|Decompose|Recycle|Disassemble|Dismantle|Drop|Discard|Throw|DeleteItem|DelItem|RemoveItem)[A-Za-z]*/g), []);
});
test('fusion RPC set is exactly the reviewed pair', () => {
  assert.deepEqual(scan(/c2s[A-Za-z]*Fusion[A-Za-z]*/g),
    ['c2sOneKeyFusion']);
});
