/* Lane 20 safety round 28 (2026-12-20): countdown money popup.
 * Native timer param auto-calls OK when the label countdown
 * reaches 0. A skipped currency popup with "Dong y (5)" waited
 * out the 20s dwell while the game auto-spent at 5s. Countdown
 * skipped popups now close immediately (declined, never agreed).
 * War-bond onekey/quickUseEquip audited: handler/equip use,
 * left open.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let timeouts = [], intervals = [];
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.__KVPV_USER_UI_UNTIL = 0;
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};
globalThis.setInterval = (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; };
globalThis.clearInterval = () => {};
const runTimeouts = () => { const t = timeouts; timeouts = []; for (const x of t) x.fn(); };

test('countdown currency popup closes immediately, never agrees', async () => {
  timeouts = []; intervals = [];
  globalThis.KVPV_CONFIRM_POPUPS = undefined;
  let clicks = 0, closes = 0;
  const panel = {
    parent: {}, visible: true, destroyed: false, title: 'Xác nhận mua',
    contentTxt: { text: 'Mua vật phẩm? Chi tiêu 100 Nguyên Bảo' },
    okBtn: { label: 'Đồng ý (5)', visible: true, event: () => { clicks++; } },
    _aBn() { clicks++; },
    _oBn: { run() {} },
  };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR } } }, _Ic: { _aQ: { ins: {} } } };
  globalThis._ft = { _Y4n: { ins: {
    open() {}, close() { closes++; },
    isOpened: id => id === 12,
    getPanelById: id => (id === 12 ? panel : null),
    getDialogById: () => null,
    openTable: { 12: {} },
  } } };
  const m = await import(pathToFileURL(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs')).href + '?r28=1');
  m.initialize();
  runTimeouts();
  assert.equal(clicks, 0, 'never agreed');
  assert.equal(closes, 1, 'closed before countdown auto-OK');
  globalThis.KVPV_CONFIRM_POPUPS.stop();
});
