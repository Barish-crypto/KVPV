/* Làn 15 vòng 14: invariant sender kinh tế toàn repo.
 * Mọi c2sOneKeyFusion phải qua SMELT_GUARD; tập c2sUseBagItem đúng các
 * file đã rà kèm cổng của chúng — sender mới làm test đỏ để buộc rà soát.
 *   node --test tests/logic/economy-lane15-round14.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const dir = path.join(ROOT, 'esm/modules');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.mjs'));
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); // opcode names in blocklist comments (02-scene lane20) are not senders
const read = f => stripComments(fs.readFileSync(path.join(dir, f), 'utf8'));
test('every one-key fusion sender references the smelt guard', () => {
  const senders = files.filter(f => /c2sOneKeyFusion\(/.test(read(f)));
  // Exactly the reviewed set (the 04-engine fusion sender was removed);
  // a new sender must be reviewed for the smelt guard before landing here.
  assert.deepEqual(senders, ['03-daily-core.mjs', '22-confirm-popups.mjs'],
    'fusion sender set is exactly the reviewed set: ' + senders.join(','));
  for (const f of senders)
    assert.match(read(f), /KVPV_SMELT_GUARD/, f + ' must gate via SMELT_GUARD');
});
test('use-bag-item sender set is exactly the reviewed set', () => {
  const senders = files.filter(f => /c2sUseBagItem\(/.test(read(f))) // call sites only; adapter typeof fingerprint is not a sender.sort();
  assert.deepEqual(senders, [
    '01-red-dot-module.mjs',   // REWARD_GUARD no-touch
    '38-reborn-executors.mjs', // named reborn items, owner lane
    '72-bag-open-session.mjs', // ITEM_USE_GUARD (lane 15)
  ]);
  assert.match(read('72-bag-open-session.mjs'), /KVPV_ITEM_USE_GUARD/);
  assert.match(read('01-red-dot-module.mjs'), /KVPV_REWARD_GUARD/);
});
test('no module in the whole bot calls the buy RPC', () => {
  const buyers = files.filter(f => /c2sBuy/.test(read(f)));
  assert.deepEqual(buyers, [], 'c2sBuy sender appeared: ' + buyers.join(','));
});
