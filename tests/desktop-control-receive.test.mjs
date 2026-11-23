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
function makeWindow({ schema = {}, installers = {}, loaded = [], combo = null } = {}) {
  const win = {
    __KVPV_OWN_ACTOR_ID: ACTOR,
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
  win._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } }, _Co: { _Mo: { ins: { auto: false } } }, _s3: {} };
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

test('the shipped receive() cannot leak an exception to the caller', async () => {
  const fs = await import('node:fs');
  const source = fs.readFileSync(modulePath, 'utf8');
  assert.match(source, /function receive\(rows\)\{try\{/, 'receive body wrapped');
  assert.match(source, /reason='receive_error';error='Hồ sơ điều khiển lỗi khi áp: '/);
  assert.match(source, /catch\(e\)\{\s*reason='receive_error'/);
});
