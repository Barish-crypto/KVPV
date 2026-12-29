/* Lane 20 safety round 9 (2026-12-20): speech/report senders +
 * captcha/session audit. Chat-family senders in client: 30, of
 * which speech/report are sendChatMsg TyQW (main chat, payload
 * [actorId, msg]), informChat ToKx (report player, "To cao thanh
 * cong"), ReqByGMAccount TmcU. None bot-referenced; bot must
 * never chat/report/contact GM as Abigail (lane-19 boundary).
 * Blocked 0/3 -> 3/3. Captcha/session audit (no code change):
 * captcha is login-layer only (js.bin), bot never solves it;
 * disconnect panel 675 auto-confirm requires exact normalized
 * text + agree label + retry cap in 22-confirm-popups; actor
 * mismatch halts in 04-engine and only actor_changed heals.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['TyQW', 'ToKx', 'TmcU'];

test('round9 speech/report ops blocked, unused elsewhere', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of OPS) assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '02-scene.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const op of OPS)
      assert.ok(!body.includes(`'${op}'`) && !body.includes(`"${op}"`), `${f} references blocked ${op}`);
  }
  // Session safe-stop pins stay: exact disconnect text gate.
  const pop = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(pop, /ngat ket noi voi server/);
  assert.match(pop, /id===675&&S\.disconnectAuto!==true/);
});

test('verdicts: guard disabled, round9 ops pass through, destructive set keeps ops', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round9=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of OPS) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op, [[1, 'hi']]), { blocked: false, reason: 'guard_disabled' }, op);
  }
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TyQW', [[1, 'hi']]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});
