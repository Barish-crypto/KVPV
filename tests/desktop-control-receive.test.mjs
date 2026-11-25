import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modulePath = path.join(root, 'esm/modules/72-desktop-control.mjs');
const ACTOR = '10228867268946';
const REVISION = 'a'.repeat(32);

// The host rebuilds the live bundle ~150 ms after every source save, so it can
// catch this file mid-edit. A module that references a binding it has not
// declared yet used to throw straight out of receive() into the game page:
//   FRAME ERROR: ReferenceError: rejectedProfile is not defined
//     at Object.receive (KVPV_LIVE_FULL.js:11025:27)
// receive() is now total: it reports a failure instead of breaking the frame.
function makeWindow({ schema = {}, installers = {}, loaded = [], combo = null, actor = ACTOR, daily = null } = {}) {
  const win = {
    __KVPV_OWN_ACTOR_ID: actor,
    __KVPV_CONTROL_SCHEMA: schema,
    __KVPV_RUNTIME_MODULE_SET: loaded,
    __KVPV_CONTROL_INSTALLERS: installers,
    setInterval: () => 0,
    clearInterval: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    console
  };
  if (combo) win.KVPV_COMBO_POLICY = combo;
  if (daily) win.KVPV_DAILY = daily;
  win._Ba = { _rJ: { _O$: { ins: { actorId: actor, isDead: false } } }, _Co: { _Mo: { ins: { auto: false } } }, _s3: {} };
  return win;
}

function comboStub() {
  const calls = { configure: [], tag: [], request: [] };
  return {
    calls,
    configure: value => { calls.configure.push(value); return {}; },
    configureHolyProcTag: value => { calls.tag.push(value); return {}; },
    requestHolyProcTag: () => { calls.request.push(1); return {}; },
    status: () => ({})
  };
}

async function boot(options) {
  const win = makeWindow(options);
  globalThis.window = win;
  const mod = await import(pathToFileURL(modulePath).href);
  mod.initialize();
  const api = win.KVPV_DESKTOP_CONTROL;
  assert.ok(api && typeof api.receive === 'function', 'control API published');
  return { win, api };
}

test('receive accepts a valid profile without throwing', async () => {
  const { api } = await boot();
  const result = api.receive([{ actor: ACTOR, revision: REVISION, modules: {} }]);
  assert.equal(result, true);
  const status = api.status();
  assert.equal(status.reason, 'desktop_applied');
  assert.equal(status.rejectedProfile, '');
  assert.deepEqual(status.pendingModules, []);
});

test('status always exposes rejectedProfile, even before any profile arrives', async () => {
  const { api } = await boot();
  const status = api.status();
  // The ReferenceError happened exactly here: status()/receive() reading a
  // binding the module had not declared.
  assert.equal(typeof status.rejectedProfile, 'string');
  assert.equal(status.rejectedProfile, '');
  assert.equal(typeof status.pendingModules, 'object');
  assert.equal(status.pendingModules.length, 0);
});

test('a rejected profile names the field and never throws', async () => {
  const { api } = await boot();
  const result = api.receive([{ actor: ACTOR, revision: 'not-a-revision', modules: {} }]);
  assert.equal(result, false);
  const status = api.status();
  assert.equal(status.reason, 'invalid_desktop_profile');
  assert.equal(status.rejectedProfile, 'revision');
  assert.match(status.lastError, /Hồ sơ điều khiển bị từ chối ở trường: revision/);
});

test('an unknown profile key is reported by name', async () => {
  const { api } = await boot();
  const result = api.receive([{ actor: ACTOR, revision: REVISION, modules: {}, extraKey: 1 }]);
  assert.equal(result, false);
  assert.equal(api.status().rejectedProfile, 'unknown_key:extraKey');
});

test('receive is total even when the window is only half wired', async () => {
  // A schema entry with no matching installer is the "runtime is older than the
  // profile" case: it must ask for a reload, not throw.
  const { api } = await boot({ schema: { 'ghost-module.js': 'KVPV_GHOST' } });
  const result = api.receive([{ actor: ACTOR, revision: REVISION, modules: { 'ghost-module.js': true } }]);
  assert.equal(typeof result, 'boolean');
  assert.equal(api.status().reason, 'reload_required');
  assert.match(api.status().lastError, /tải lại tab game/);
});

test('a profile carrying comboPolicy.holyProcTag is accepted, not rejected', async () => {
  // validComboPolicy used to call validHolyProcTag(value) with the whole
  // comboPolicy instead of value.holyProcTag, so every profile that carried a
  // holy-proc tag was rejected with `comboPolicy` — even though the server-side
  // validator (live/desktop-controls.cjs) always passed value.holyProcTag.
  const combo = comboStub();
  const { api } = await boot({ combo });
  const result = api.receive([{
    actor: ACTOR,
    revision: REVISION,
    modules: {},
    comboPolicy: { source: 'native', strictChain: true, holyProcTag: { enabled: false, request: false } }
  }]);
  assert.equal(result, true, 'a valid holy-proc tag must not reject the profile');
  assert.equal(api.status().rejectedProfile, '');
  assert.deepEqual(combo.calls.configure, [{ source: 'native', strictChain: true }]);
  assert.deepEqual(combo.calls.tag, [{ enabled: false }], 'request is stripped before configureHolyProcTag');
});

test('a genuinely invalid holy-proc tag is still rejected as comboPolicy', async () => {
  const { api } = await boot({ combo: comboStub() });
  const result = api.receive([{
    actor: ACTOR,
    revision: REVISION,
    modules: {},
    comboPolicy: { source: 'native', holyProcTag: { enabled: 'yes' } }
  }]);
  assert.equal(result, false);
  assert.equal(api.status().rejectedProfile, 'comboPolicy');
});

test('clone actor follows the main module set and inherits its profile when missing', async () => {
  const CLONE = '10228867268941';
  const schema = { 'sync-module.js': 'KVPV_SYNC_MODULE' };
  const installers = { 'sync-module.js': () => {} };
  const mainProfile = {
    actor: ACTOR,
    revision: REVISION,
    modules: { 'sync-module.js': true },
    distance: 310,
    combatProfiles: { THIEN_QUAN: { mode: 'mixed', distance: 310, intervalMs: 10 } }
  };

  const inherited = await boot({ actor: CLONE, schema, installers, daily: { config: { tinhThanMainId: ACTOR, tinhThanCloneId: CLONE } } });
  assert.equal(inherited.api.receive([mainProfile]), true);
  assert.equal(inherited.api.status().profileSource, 'main_fallback');
  assert.equal(inherited.api.status().distance, 310);
  assert.deepEqual(inherited.api.scopeProfile('THIEN_QUAN'), mainProfile.combatProfiles.THIEN_QUAN);

  const explicitRevision = 'b'.repeat(32);
  const cloneProfile = { ...mainProfile, actor: CLONE, revision: explicitRevision, distance: 300, modules: {} };
  const explicit = await boot({ actor: CLONE, schema, installers, daily: { config: { tinhThanMainId: ACTOR, tinhThanCloneId: CLONE } } });
  assert.equal(explicit.api.receive([mainProfile, cloneProfile]), true);
  const synced = explicit.api.status();
  assert.equal(synced.profileSource, 'own_modules_from_main');
  assert.match(synced.requested, /^[a-f0-9]{32}$/);
  assert.notEqual(synced.requested, explicitRevision);
  assert.deepEqual(synced.modules, mainProfile.modules, 'clone must run exactly the main module set');
  assert.equal(synced.distance, 300, 'clone-specific non-module settings stay intact');

  const single = await boot({ actor: CLONE, schema, installers });
  assert.equal(single.api.receive([mainProfile]), true, 'one other actor profile is treated as the main profile');
  assert.equal(single.api.status().profileSource, 'single_main_fallback');

  const unpaired = await boot({ actor: CLONE, schema, installers });
  const thirdActor = '10228867268942';
  assert.equal(unpaired.api.receive([mainProfile, { ...mainProfile, actor: thirdActor, revision: 'c'.repeat(32) }]), false,
    'with several actor profiles, an unconfigured clone must not guess which one is main');
});

test('the shipped receive() cannot leak an exception to the caller', async () => {
  const fs = await import('node:fs');
  const source = fs.readFileSync(modulePath, 'utf8');
  assert.match(source, /function receive\(rows\)\{try\{/, 'receive body wrapped');
  assert.match(source, /reason='receive_error';error='Hồ sơ điều khiển lỗi khi áp: '/);
  assert.match(source, /catch\(e\)\{\s*reason='receive_error'/);
});

test('a selected far-ring module restarts after KVPV_MODE stops itself', async () => {
  const FILE = '11-auto-tianquan.js';
  const API = 'KVPV_TQ_AUTO_CONTROL';
  let starts = 0;
  let modeState = { mode: 'OFF', actorValid: true, history: [] };
  let scope = { kind: 'THIEN' + '_QUAN', inside: true };
  const control = {
    start() { starts++; modeState = { mode: 'BOSS_TH300_SCAN', actorValid: true, history: [] }; },
    stop() { modeState = { ...modeState, mode: 'OFF' }; }
  };
  const win = makeWindow({ schema: { [FILE]: API }, installers: { [FILE]: () => {} }, loaded: [FILE] });
  win.KVPV_TQ_AUTO_CONTROL = control;
  win.KVPV_MODE = { status: () => modeState };
  win.KVPV_FAR_SCOPE = { status: () => scope };
  win.KVPV_EVENT_PRIORITY = { hold: () => null };
  globalThis.window = win;
  const mod = await import(pathToFileURL(modulePath).href);
  mod.initialize();
  const api = win.KVPV_DESKTOP_CONTROL;
  assert.equal(api.receive([{ actor: ACTOR, revision: REVISION, modules: { [FILE]: true } }]), true);
  assert.equal(starts, 1, 'profile apply must start the module once');

  const internalStop = detail => {
    modeState = { mode: 'OFF', actorValid: true, pendingTianQuanMode: null,
      autoMaintain: false, history: [{ event: 'STOP', detail }] };
  };
  internalStop('Người dùng dừng combat mode');
  api.sync();
  assert.equal(starts, 1, 'a manual KVPV_MODE.stop() must stay stopped');

  internalStop('Actor/session changed');
  api.sync();
  assert.equal(starts, 2, 'a relogin session change must restart the caster');

  scope = { kind: 'PHU' + '_VAN', inside: true };
  internalStop('Đổi phạm vi/map/tầng');
  api.sync();
  assert.equal(starts, 2, 'the restart guard must suppress a duplicate call');

  const fs = await import('node:fs');
  const source = fs.readFileSync(modulePath, 'utf8');
  assert.match(source, /modeNeedsRestart\(file,apis\[0\]\)/);
});
