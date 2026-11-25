import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/22-confirm-popups.mjs';

const keys = ['window', 'KVPV_V1', 'KVPV_CONFIRM_POPUPS'];
function restore(previous) {
  for (const [key, descriptor] of previous) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
}
function fixture({ include675InTable = true } = {}) {
  const clicks = [];
  const panel = {
    title: 'Nhắc nhở',
    contentTxt: { text: 'Ngắt kết nối với server! ' },
    okBtn: { label: 'Đồng ý', visible: true, event: type => clicks.push(type) },
    parent: {}, visible: true, destroyed: false
  };
  const manager = {
    openTable: include675InTable ? { 675: {} } : {},
    open() {}, close() {},
    isOpened: id => id === 675,
    getPanelById: id => id === 675 ? panel : null
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _ft: { _Y4n: { ins: manager } },
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345' } } } }
  };
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { timers: {
      setInterval: () => null, clearInterval: () => {},
      setTimeout: fn => setTimeout(fn, 0), clearTimeout: id => clearTimeout(id)
    } } },
    KVPV_CONFIRM_POPUPS: { configurable: true, writable: true, value: null }
  });
  return { clicks, panel, previous };
}

test('disconnect notice id 675 is confirmed through the native OK button', async () => {
  const source = readFileSync(new URL('../esm/modules/22-confirm-popups.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('id===675'), 'dialog 675 must be identified explicitly');
  assert.ok(source.includes('/^ngat ket noi voi server\\s*!?\\s*$/'), 'only the exact disconnect message may auto-confirm');
  assert.ok(source.includes('disconnectAuto:S.disconnectAuto'), 'auto-confirm state must be visible');

  const { clicks, previous } = fixture();
  try {
    initialize();
    const popups = globalThis.window.KVPV_CONFIRM_POPUPS;
    popups.sync();
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(clicks, ['click'], 'native OK button must receive one click');
    assert.ok(popups.status().history.some(item => item.kind === 'disconnect_relogin'), 'click must be recorded as a disconnect relogin');
    assert.equal(popups.status().history.at(-1).kind, 'disconnect_relogin');
    popups.stop();
  } finally {
    restore(previous);
  }
});

test('disconnect 675 is confirmed with a matching actor even when absent from openTable', async () => {
  const source = readFileSync(new URL('../esm/modules/22-confirm-popups.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('const ids=new Set([12,1293,675,'), '675 must be an explicit id in the main loop');

  // actorId matches __KVPV_OWN_ACTOR_ID, so owned() is TRUE and the !owned()
  // shortcut cannot handle 675. openTable omits 675, so only the explicit id
  // added to `ids` can reach disconnectNotice()/confirmDisconnect().
  const { clicks, previous } = fixture({ include675InTable: false });
  try {
    initialize();
    const popups = globalThis.window.KVPV_CONFIRM_POPUPS;
    popups.sync();
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(clicks, ['click'], 'matching actor must still auto-confirm 675');
    assert.equal(popups.status().history.at(-1).kind, 'disconnect_relogin');
    popups.stop();
  } finally {
    restore(previous);
  }
});

test('disconnect auto-confirm can be opted out and other 675 notices stay manual', async () => {
  const { clicks, panel, previous } = fixture();
  try {
    initialize();
    const popups = globalThis.window.KVPV_CONFIRM_POPUPS;
    popups.configure({ disconnectAuto: false });
    assert.equal(popups.status().disconnectAuto, false);
    popups.sync();
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(clicks, [], 'opt-out must not click the OK button');

    popups.configure({ disconnectAuto: true });
    panel.contentTxt.text = 'Nâng cấp thành công!';
    popups.sync();
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(clicks, [], 'unrelated dialog 675 notices must stay manual');
    popups.stop();
  } finally {
    restore(previous);
  }
});
