import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
const brain = read('43-context-brain.mjs');
const desktop = read('72-desktop-control.mjs');

// Abigail 2026-12-26: "tắt ở UI là tắt thật, không tự bật lại".
// One explicit manual-off registry (kvpv_module_panel_v1, stamped
// __manualOffV2) written by the panel, honored by mount reapply,
// range default-on and 72-desktop-control over profile/always-on.

test('panel toggle persists explicit state under every linked spelling', () => {
  assert.match(brain, /state\.__manualOffV2=2;/);
  assert.match(brain, /for\(const k of modulePanelLinkedKeys\(name\)\)state\[k\]=on===true;/);
  // FILE_<base> rows drive the schema globals, not a phantom global
  assert.match(brain, /modulePanelGlobalsForFile\(name\.slice\(5\)\)/);
  // pre-fix stale states migrate away once; defaults stay ON
  assert.match(brain, /function modulePanelMigrate\(\)/);
  assert.match(brain, /return raw\.__manualOffV2===2\?raw:\{\};/);
});

test('72 honors explicit panel state over profile and always-on', () => {
  assert.match(desktop, /const moduleOn=file=>\{const explicit=panelExplicit\(file\);/);
  assert.match(desktop, /if\(typeof explicit==='boolean'\)return explicit;/);
  // 08 special rearm path also gated, and explicit-off stops it
  assert.match(desktop, /panelExplicit\('08-range-evidence\.js'\)!==false&&W\.KVPV_COMPANION_COMBAT/);
  assert.match(desktop, /panelExplicit\('08-range-evidence\.js'\)===false/);
  // health restart never resurrects explicit-off
  assert.match(desktop, /check:\(\)=>states\.get\(file\)===true&&panelExplicit\(file\)!==false,/);
});

test('72 panelExplicit maps file, FILE_ row and schema globals', () => {
  const start = desktop.indexOf('let manualOffRaw=null');
  const end = desktop.indexOf('\n }\n', start);
  assert.ok(start > 0 && end > start);
  const body = desktop.slice(start, end + 3);
  const store = { v: JSON.stringify({ __manualOffV2: 2, 'FILE_62-event-priority': false, KVPV_SKILL_PACKAGE_PLAYER: false, 'KVPV_FOO': true }) };
  const W = { localStorage: { getItem: () => store.v } };
  const schema = { '62-event-priority.js': ['KVPV_EVENT_PRIORITY'], '99-x.js': ['KVPV_FOO'] };
  const panelExplicit = new Function('W', 'schema', body + ';return panelExplicit;')(W, schema);
  assert.equal(panelExplicit('62-event-priority.js'), false); // FILE_ spelling
  assert.equal(panelExplicit('08-range-evidence.js'), false); // always-on loses to UI off
  assert.equal(panelExplicit('99-x.js'), true); // explicit on wins over profile-off
  assert.equal(panelExplicit('50-companion-combat.js'), undefined); // untouched = old behavior
  // unstamped pre-fix state is ignored (stale preset cannot kill modules)
  store.v = JSON.stringify({ 'FILE_62-event-priority': false });
  assert.equal(panelExplicit('62-event-priority.js'), undefined);
});

test('range explicit off survives new builds: no force-on stamp', () => {
  assert.doesNotMatch(brain, /__rangeDefaultBuild/);
  assert.match(brain, /if\(modulePanelExplicit\(n\)!==false&&typeof W\[n\]\?\.start==='function'/);
});

test('mount/hot-swap reapplies saved-off, explicit registry honored', () => {
  assert.match(brain, /function modulePanelApplySavedOff\(\)/);
  assert.match(brain, /rangeDefaultOn\(\);modulePanelApplySavedOff\(\);/);
  assert.match(brain, /setTimeout\?\.\(\(\)=>\{rangeDefaultOn\(\);modulePanelApplySavedOff\(\);\},ms\)/);
  // Panel DOM deleted 2027-01-01 (dashboard-only); the explicit-state
  // registry it wrote is still read back through modulePanelExplicit.
  assert.doesNotMatch(brain, /kvpv-module-panel-btn/);
  assert.match(brain, /function modulePanelExplicit\(name\)\{const st=modulePanelState\(\);/);
  assert.match(brain, /if\(typeof st\[k\]==='boolean'\)return st\[k\];/);
});

test('turning back on in UI starts the real global and clears manual-off', () => {
  // toggle(on) calls start() on linked globals and writes true
  assert.match(brain, /if\(on&&typeof mod\?\.start==='function'\)p=mod\.start\(\);/);
  assert.match(brain, /if\(!on&&typeof mod\?\.stop==='function'\)p=mod\.stop\(\);/);
});
