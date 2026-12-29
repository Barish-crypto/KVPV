/* Lane 20 safety round 19 (2026-12-20): identity/display senders.
 * Trusted-input audit first: the only setter of
 * __KVPV_LAST_TRUSTED_INPUT_AT (01-parallel-actions) requires
 * e.isTrusted and excludes bot self-clicks -- sound, pinned below.
 * Identity/display holes: setTitle TyQi, ChangeCurWear TMAy,
 * changeRideShow TBha, c2sSetHideSvip Tmet -- bot changing how
 * the account presents. LevelUpDesignation stays open
 * (progression). Manual exempt.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const OPS = ['TyQi', 'TMAy', 'TBha', 'Tmet'];

test('trusted-input setter requires isTrusted, excludes self-click', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/01-parallel-actions.mjs'), 'utf8');
  assert.match(s, /if \(!e\?\.isTrusted\) return;/);
  assert.match(s, /__KVPV_SELF_CLICK/);
  const dir = path.join(ROOT, 'esm/modules');
  for (const f of fs.readdirSync(dir)) {
    if (f === '01-parallel-actions.mjs') continue;
    const body = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!/__KVPV_LAST_TRUSTED_INPUT_AT\s*=/.test(body), `${f} sets trusted input`);
  }
});

test('round19 identity ops pass through while guard disabled, destructive set keeps ops', async () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  for (const op of OPS) assert.ok(s.includes(`'${op}'`), `block missing ${op}`);
  globalThis.window = globalThis;
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?round19=1');
  mod.initialize();
  test.after(() => {
    if (globalThis.__KVPV_NO_TOUCH_TIMER != null) clearInterval(globalThis.__KVPV_NO_TOUCH_TIMER);
  });
  const api = globalThis.KVPV_NO_TOUCH_SCENE;
  const check = api.checkAuction;
  for (const op of OPS) {
    assert.ok(api.destructiveRpc.includes(op), `destructive set missing ${op}`);
    assert.deepEqual(check('rpc', op, [[1]]), { blocked: false, reason: 'guard_disabled' }, op);
  }
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = Date.now();
  assert.equal(check('rpc', 'TyQi', [[1]]).blocked, false);
  globalThis.__KVPV_LAST_TRUSTED_INPUT_AT = 0;
});
