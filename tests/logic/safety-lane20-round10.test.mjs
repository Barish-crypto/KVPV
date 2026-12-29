/* Lane 20 safety round 10 (2026-12-20): one-key/quick family.
 * 32 one-key/quick senders: 1 blocked, 13 bot-referenced, 18
 * neither. Real holes: oneKeySwpSlCp TBhw is a KNB paid sweep
 * (caller checks getMoneyById(90140001) >= cost before sending;
 * paid sweeps are off by policy), onEnterTeamByQuickInvite TrkT
 * joins a team from a chat invite link, ChangeOneKeyFeedSetting
 * T0zr enabling one-key bulk feed [type,1]. Wear/compose/refine
 * one-keys stay open for owner lanes (material progression).
 * One-key coverage blocked 1/32 -> 4/32.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['TBhw', 'TrkT', 'T0zr'];

test('round10 ops in central block, unused elsewhere', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of OPS) assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of OPS)
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
});

test('verdicts: guard disabled, round10 ops pass through, coverage sets keep ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round10=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  assert.ok(api.purchaseRpc.includes('TBhw'));
  assert.ok(api.destructiveRpc.includes('TrkT'));
  assert.deepEqual(check('rpc', 'TBhw', [[1]]), { blocked: false, reason: 'guard_disabled' });
  assert.deepEqual(check('rpc', 'TrkT', [[1]]), { blocked: false, reason: 'guard_disabled' });
  assert.deepEqual(check('rpc', 'T0zr', [[[0, 1]]]), { blocked: false, reason: 'guard_disabled' });
  assert.equal(check('rpc', 'T0zr', [[[0, 0]]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TBhw', [[1]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});
