import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/73-frame-click.mjs';

function fixture() {
  const events = [];
  class MouseEvent {
    constructor(type, init = {}) {
      this.type = type;
      Object.assign(this, init);
      events.push(this);
    }
  }
  class Point {
    constructor(x, y) { this.x = x; this.y = y; }
  }
  class Ev {
    constructor(type) { this.type = type; }
  }
  const posted = [];
  const canvas = {
    isConnected: true,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
  };
  canvas.dispatchEvent = ev => { ev.target = canvas; return true; };
  const avatar = {
    height: 100,
    localToGlobal: p => ({ x: p.x + 400, y: p.y + 300 })
  };
  const boss = {
    id: 'boss-1',
    property: {
      get: key => key === 'type' ? 1 : key === 'hp' ? [1000, 1000] : key === 'avatar' ? avatar : undefined
    }
  };
  const combat = { target: boss };
  const role = { getComponent: key => key === 'combat' ? combat : null };
  const intervals = [];
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    innerWidth: 800,
    innerHeight: 600,
    MouseEvent,
    Event: Ev,
    postMessage(message) { posted.push(message); },
    setInterval(_fn, ms) { const timer = { ms }; intervals.push(timer); return timer; },
    clearInterval() {},
    setTimeout,
    clearTimeout,
    document: {
      hidden: false,
      hasFocus: () => true,
      querySelector: () => canvas,
      elementFromPoint: () => canvas
    },
    Laya: { Point, stage: { canvas, width: 800, height: 600, _isFocused: true, _isVisibility: true } },
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Het: 'combat' } },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  return { w, canvas, boss, events, intervals, avatar, posted };
}

test('opt-in boss anchor click sends a canvas click then a boss-feet click', () => {
  const f = fixture();
  initialize();
  const control = f.w.KVPV_FRAME_CLICK;
  assert.equal(control.status().enabled, false, 'must stay opt-in');
  control.sync();
  assert.equal(f.events.length, 0);

  control.configure({ enabled: true });
  control.sync();
  assert.equal(control.status().reason, 'clicks_sent');
  assert.equal(control.status().clicks, 2);
  assert.equal(control.status().sequences, 1);
  assert.equal(f.events.length, 8, 'four events per left click: move/down/up/click');
  assert.deepEqual(f.events.map(e => e.type), ['mousemove', 'mousedown', 'mouseup', 'click',
    'mousemove', 'mousedown', 'mouseup', 'click']);
  assert.deepEqual({ x: f.events[0].clientX, y: f.events[0].clientY }, { x: 400, y: 300 });
  assert.deepEqual({ x: f.events[4].clientX, y: f.events[4].clientY }, { x: 400, y: 348 });
  assert.equal(control.status().lastBoss, 'boss-1');
});

test('first click can be switched to right button and interval blocks spam', () => {
  const f = fixture();
  initialize();
  const control = f.w.KVPV_FRAME_CLICK;
  control.configure({ enabled: true, firstButton: 'right', intervalMs: 1000 });
  control.sync();
  assert.ok(f.events.some(e => e.type === 'contextmenu'), 'right-click must emit contextmenu');
  assert.equal(f.events.find(e => e.type === 'contextmenu').button, 2);
  const before = f.events.length;
  control.sync();
  assert.equal(f.events.length, before, 'second sync inside the interval must not click');
  assert.equal(control.status().reason, 'interval_wait');
});

test('manual, event-priority, UI, target and canvas gates block every click', () => {
  const f = fixture();
  initialize();
  const control = f.w.KVPV_FRAME_CLICK;
  control.configure({ enabled: true });

  f.w.KVPV_ENTRY_POLICY.manual = true;
  control.sync();
  assert.equal(control.status().reason, 'manual_policy');
  f.w.KVPV_ENTRY_POLICY.manual = false;

  f.w.KVPV_EVENT_PRIORITY.hold = () => true;
  control.sync();
  assert.equal(control.status().reason, 'event_priority');
  f.w.KVPV_EVENT_PRIORITY.hold = () => false;

  f.w.__KVPV_USER_UI_UNTIL = Date.now() + 1000;
  control.sync();
  assert.equal(control.status().reason, 'user_ui');
  delete f.w.__KVPV_USER_UI_UNTIL;

  f.w._C._Ba.instance.getRole = () => ({ getComponent: () => ({ target: { property: { get: () => 3 } } }) });
  control.sync();
  assert.equal(control.status().reason, 'waiting_boss_target');

  control.stop('manual_stop');
  assert.equal(control.status().enabled, false);
  assert.equal(control.status().reason, 'manual_stop');
});

test('boss feet use native avatar hitArea/pivot instead of the guessed offset', () => {
  const f = fixture();
  initialize();
  const control = f.w.KVPV_FRAME_CLICK;
  Object.assign(f.avatar, {
    height: 300, pivotX: 100, pivotY: 300,
    hitArea: { x: 0, y: 0, width: 200, height: 300 }
  });
  f.avatar.localToGlobal = p => ({ x: p.x - f.avatar.pivotX + 400, y: p.y - f.avatar.pivotY + 300 });
  control.configure({ enabled: true });
  control.sync();
  assert.equal(control.status().detection.layer, 'avatar_hit_area');
  assert.deepEqual(control.status().detection.stage, { x: 400, y: 300 });
  assert.deepEqual(control.status().detection.local, { x: 100, y: 300 });

  delete f.avatar.hitArea;
  control.stop('retest');
  control.configure({ enabled: true });
  control.sync();
  assert.equal(control.status().detection.layer, 'avatar_pivot');
  assert.deepEqual(control.status().detection.stage, { x: 400, y: 300 });
});

test('blurred stage is primed with the same focus signals Laya listens to', () => {
  const f = fixture();
  initialize();
  const control = f.w.KVPV_FRAME_CLICK;
  f.w.Laya.stage._isFocused = false;
  f.w.document.hasFocus = () => false;
  control.configure({ enabled: true });
  control.sync();
  assert.equal(control.status().stageFocused, true);
  assert.ok(f.posted.some(m => m && m.type === 'focus'), 'postMessage focus must be sent');
  assert.equal(control.status().focusPrimed, 1);
  assert.match(control.status().lastFocusAction, /focus/);
  assert.equal(control.status().clicks, 2);
});

test('hidden document blocks all auto clicks', () => {
  const f = fixture();
  initialize();
  const control = f.w.KVPV_FRAME_CLICK;
  control.configure({ enabled: true });
  f.w.document.hidden = true;
  control.sync();
  assert.equal(control.status().reason, 'document_hidden');
  assert.equal(control.status().clicks, 0);
  assert.equal(f.events.length, 0);
});

test('click module stays synthetic, scoped and wired into api', () => {
  const source = readFileSync(new URL('../esm/modules/73-frame-click.mjs', import.meta.url), 'utf8');
  assert.match(source, /elementFromPoint\(\{\}|elementFromPoint/);
  assert.match(source, /new w\.MouseEvent/);
  assert.match(source, /avatar_hit_area/);
  assert.match(source, /avatar_pivot/);
  assert.match(source, /feet_dy_fallback/);
  assert.match(source, /postMessage\(\{type:'focus'\}/);
  assert.match(source, /document\?\.hidden===true/);
  assert.match(source, /w\.KVPV_ENTRY_POLICY\?\.manual/);
  assert.match(source, /w\.KVPV_EVENT_PRIORITY\?\.hold/);
  assert.doesNotMatch(source, /GMcommand|buy|KNB|attr_buff/i);
  assert.match(readFileSync(new URL('../esm/api.mjs', import.meta.url), 'utf8'), /getKVPV_FRAME_CLICK\(\)/);
});
