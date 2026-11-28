import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const { moduleCatalog } = require('../live/runtime-bundles.cjs');
const { forceAllModules, dashboardState, applyModuleToggle, applyModuleSetAll, applyModulePreset, applyModuleCategory, applyModuleCopy, CATEGORIES, PRESETS } = require('../live/module-dashboard.cjs');
const dashboardHistory = require('../live/dashboard-history.cjs');
const { createDashboardServer } = require('../dashboard/server.cjs');
const scenarioDashboard = require('../live/scenario-dashboard.cjs');

const actor = '10228867268946';
const otherActor = '10228867268941';
const target = '09-combat-engine.js';

function fixture(ids = [actor]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-module-dashboard-'));
  fs.mkdirSync(path.join(dir, '.kvpv-live'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.kvpv-live', 'desktop-controls.json'), JSON.stringify({
    schema: 1,
    actors: Object.fromEntries(ids.map(id => [id, { revision: 'a'.repeat(32), distance: 306, modules: {} }]))
  }) + '\n');
  return dir;
}

function fakeNode(tag) {
  return {
    tag, children: [], parent: null, style: {}, value: '', textContent: '',
    className: '', type: '', disabled: false, checked: false,
    append(...nodes) {
      nodes.forEach(node => { node.parent = this; this.children.push(node); });
    },
    replaceChildren(...nodes) {
      this.children = [];
      this.append(...nodes);
    },
    setAttribute(name, value) { this[name] = value; },
    querySelectorAll(selector) {
      const found = [];
      const selectors = String(selector).split(',').map(item => item.trim());
      const matches = node => {
        if (node.tag !== 'button') return false;
        const classes = String(node.className || '').split(/\s+/);
        return selectors.some(item => {
          const wanted = /^button\.([a-z-]+)$/.exec(item);
          if (wanted) return classes.includes(wanted[1]);
          return item === 'button' && classes.some(name => name === 'sw' || name === 'mini');
        });
      };
      const visit = node => {
        if (matches(node)) found.push(node);
        node.children.forEach(visit);
      };
      visit(this);
      return found;
    }
  };
}

function scenarioFixture(dir) {
  const scenarioDir = path.join(dir, 'scenario-repo');
  fs.mkdirSync(path.join(scenarioDir, 'config'), { recursive: true });
  fs.mkdirSync(path.join(scenarioDir, 'esm', 'modules'), { recursive: true });
  fs.copyFileSync(path.join(root, 'config', 'module-scenarios.json'), path.join(scenarioDir, 'config', 'module-scenarios.json'));
  fs.copyFileSync(path.join(root, 'esm', 'modules', '00-module-scenarios.mjs'), path.join(scenarioDir, 'esm', 'modules', '00-module-scenarios.mjs'));
  return scenarioDir;
}

test('force-all defaults every module on but preserves an explicit off value', () => {
  const catalog = moduleCatalog(root);
  const other = catalog.selectableOrder.find(file => file !== target);
  const [profile] = forceAllModules([{ actor, revision: 'a'.repeat(32), modules: { [target]: false } }], root, catalog);
  assert.equal(profile.modules[target], false);
  assert.equal(profile.modules[other], true);
  assert.equal(Object.keys(profile.modules).length, catalog.selectableOrder.length);

  const [again] = forceAllModules([{ actor, revision: 'a'.repeat(32), modules: { [target]: false } }], root, catalog);
  assert.equal(again.revision, profile.revision, 'forced revision stays stable for the same selection');
  const [changed] = forceAllModules([{ actor, revision: 'a'.repeat(32), modules: {} }], root, catalog);
  assert.notEqual(changed.revision, profile.revision, 'a real toggle must change the injected profile revision');
});

test('dashboard state lists the full catalog with per-actor switch state', () => {
  const dir = fixture();
  try {
    const catalog = moduleCatalog(root);
    const state = dashboardState(dir, catalog);
    assert.equal(state.default, 'all_on');
    assert.equal(state.modules.length, catalog.selectableOrder.length);
    assert.equal(state.modules.length, 98);
    assert.ok(state.modules.every(module => module.file && module.label && module.group));
    assert.equal(CATEGORIES.length, 6);
    assert.deepEqual(state.categories.map(category => category.id), CATEGORIES.map(category => category.id));
    assert.ok(state.modules.every(module => module.category && module.categoryName));
    assert.ok(state.categories.every(category => state.modules.some(module => module.category === category.id)));
    assert.deepEqual(state.modules.find(module => module.file === target).categoryName, 'Chiến đấu & kỹ năng');
    assert.deepEqual(state.actors.map(row => row.actor), [actor]);
    assert.equal(state.actors[0].modules[target], true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashboard toggles persist and preserve unrelated profile settings', () => {
  const dir = fixture();
  try {
    const catalog = moduleCatalog(root);
    const off = applyModuleToggle(dir, actor, target, false, catalog);
    assert.equal(off.actors[0].modules[target], false);
    const doc = JSON.parse(fs.readFileSync(path.join(dir, '.kvpv-live', 'desktop-controls.json'), 'utf8'));
    assert.equal(doc.actors[actor].distance, 306, 'unrelated controls must survive a module toggle');
    assert.match(doc.actors[actor].revision, /^[a-f0-9]{32}$/);

    const on = applyModuleToggle(dir, actor, target, true, catalog);
    assert.equal(on.actors[0].modules[target], true);
    assert.throws(() => applyModuleToggle(dir, actor, '99-not-a-module.js', false, catalog), /Invalid module file/);
    assert.throws(() => applyModuleToggle(dir, '1', target, false, catalog), /Invalid character reference/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('bulk off and bulk on write the whole actor module set', () => {
  const dir = fixture();
  try {
    const catalog = moduleCatalog(root);
    const off = applyModuleSetAll(dir, actor, false, catalog);
    assert.ok(Object.values(off.actors[0].modules).every(value => value === false));
    const on = applyModuleSetAll(dir, actor, true, catalog);
    assert.ok(Object.values(on.actors[0].modules).every(value => value === true));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Thien Quan preset enables only the minimal ring module set', () => {
  const dir = fixture();
  try {
    const catalog = moduleCatalog(root);
    const state = applyModulePreset(dir, actor, 'tianquan', catalog);
    const enabled = Object.entries(state.actors[0].modules)
      .filter(([, on]) => on === true)
      .map(([file]) => file)
      .sort();
    assert.deepEqual(enabled, [...PRESETS.tianquan].sort());
    assert.equal(enabled.length, 12);
    assert.equal(state.actors[0].scopeLock, 'THIEN_QUAN');
    assert.ok(enabled.includes('50-companion-combat.js'), 'canonical skill package must stay on');
    assert.ok(enabled.includes('07-th300-hitrun-compat.js'), 'HitRun must stay on');
    assert.equal(state.actors[0].modules['03-daily-core.js'], false);
    assert.throws(() => applyModulePreset(dir, actor, 'missing', catalog), /Invalid module preset/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashboard changes can target every saved actor at once', () => {
  const dir = fixture([actor, otherActor]);
  try {
    const catalog = moduleCatalog(root);
    const preset = applyModulePreset(dir, '*', 'tianquan', catalog);
    assert.deepEqual(preset.actors.map(row => row.actor), [actor, otherActor]);
    for (const row of preset.actors) {
      const on = Object.entries(row.modules).filter(([, value]) => value === true).map(([file]) => file).sort();
      assert.deepEqual(on, [...PRESETS.tianquan].sort());
      assert.equal(row.scopeLock, 'THIEN_QUAN');
    }
    const toggled = applyModuleToggle(dir, '*', target, false, catalog);
    assert.ok(toggled.actors.every(row => row.modules[target] === false&&row.scopeLock === 'THIEN_QUAN'));
    const all = applyModuleSetAll(dir, '*', true, catalog);
    assert.ok(all.actors.every(row => Object.values(row.modules).every(value => value === true)&&row.scopeLock === 'ALL'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('category toggles only affect that category and preserve scope lock', () => {
  const dir = fixture();
  try {
    const catalog = moduleCatalog(root);
    const preset = applyModulePreset(dir, actor, 'tianquan', catalog);
    const before = preset.actors[0].modules;
    const off = applyModuleCategory(dir, actor, 'event', false, catalog);
    for (const module of off.modules) {
      const expected = module.category === 'event' ? false : before[module.file];
      assert.equal(off.actors[0].modules[module.file], expected, module.file);
    }
    assert.equal(off.actors[0].scopeLock, 'THIEN_QUAN');
    const on = applyModuleCategory(dir, actor, 'event', true, catalog);
    assert.ok(on.modules.filter(module => module.category === 'event')
      .every(module => on.actors[0].modules[module.file] === true));
    assert.throws(() => applyModuleCategory(dir, actor, 'missing', false, catalog), /Invalid module category/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('copy profile copies only module switches and scopeLock to another actor', () => {
  const dir = fixture([actor, otherActor]);
  const catalog = moduleCatalog(root);
  try {
    applyModulePreset(dir, actor, 'tianquan', catalog);
    applyModuleToggle(dir, otherActor, target, false, catalog);
    const before = dashboardState(dir, catalog);
    const source = before.actors.find(row => row.actor === actor);
    const destination = before.actors.find(row => row.actor === otherActor);
    assert.notDeepEqual(source.modules, destination.modules);
    assert.equal(source.scopeLock, 'THIEN_QUAN');
    assert.equal(destination.scopeLock, 'ALL');

    const after = applyModuleCopy(dir, actor, otherActor, catalog);
    const copied = after.actors.find(row => row.actor === otherActor);
    assert.deepEqual(copied.modules, source.modules);
    assert.equal(copied.scopeLock, 'THIEN_QUAN');
    assert.deepEqual(after.actors.find(row => row.actor === actor).modules, source.modules);

    const doc = JSON.parse(fs.readFileSync(path.join(dir, '.kvpv-live', 'desktop-controls.json'), 'utf8'));
    assert.equal(doc.actors[otherActor].distance, 306,
      'actor-specific controls must survive the copy');

    assert.throws(() => applyModuleCopy(dir, actor, actor, catalog), /must differ/);
    assert.throws(() => applyModuleCopy(dir, actor, '999', catalog), /Invalid character reference/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashboard history undoes mutations and restores a saved baseline', () => {
  const dir = fixture([actor, otherActor]);
  const catalog = moduleCatalog(root);
  try {
    const baseline = dashboardState(dir, catalog);
    const before = dashboardHistory.capture(dir, catalog);
    applyModuleToggle(dir, actor, target, false, catalog);
    dashboardHistory.push(dir, before, 'toggle ' + target);
    assert.equal(dashboardHistory.status(dir).canUndo, true);
    assert.equal(dashboardState(dir, catalog).actors[0].modules[target], false);
    dashboardHistory.undo(dir, catalog);
    assert.equal(dashboardState(dir, catalog).actors[0].modules[target],
      baseline.actors[0].modules[target]);
    assert.equal(dashboardHistory.status(dir).canUndo, false);

    applyModuleToggle(dir, otherActor, target, false, catalog);
    dashboardHistory.saveGood(dir, catalog, 'good profile');
    applyModuleToggle(dir, otherActor, target, true, catalog);
    assert.equal(dashboardState(dir, catalog).actors[1].modules[target], true);
    dashboardHistory.restoreGood(dir, catalog);
    assert.equal(dashboardState(dir, catalog).actors[1].modules[target], false);
    assert.equal(dashboardHistory.status(dir).good.label, 'good profile');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('standalone dashboard serves its own UI and module API over localhost', async () => {
  const dir = fixture();
  fs.writeFileSync(path.join(dir, 'MANIFEST.json'), JSON.stringify({
    buildId: 'abcdef123456', file: 'KVPV_V1_FULL.js', extension: { buildId: '112233445566' }
  }));
  const catalog = moduleCatalog(root);
  const server = createDashboardServer({ root: dir, catalog });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /KVPV Modules/);
    assert.match(html, /id="build"/);
    assert.match(html, /renderBuild\(\)/);
    assert.match(html, /id="actor"/);
    assert.match(html, /id="all"/);
    assert.match(html, /Tất acc/);
    assert.match(html, /id="cat"/);
    assert.match(html, /id="preset"/);
    assert.match(html, /\/api\/preset/);
    assert.match(html, /grp-act/);
    assert.match(html, /\/api\/category/);
    assert.match(html, /id="scn"/);
    assert.match(html, /id="scnBypass"/);
    assert.match(html, /\/api\/scenario\/auto-hold/);
    assert.match(html, /\/api\/scenario\/check/);
    assert.match(html, /id="scnBuild"/);
    assert.match(html, /\/api\/scenario\/build/);
    assert.match(html, /id="cmp"/);
    assert.match(html, /id="cmpA"/);
    assert.match(html, /id="cmpB"/);
    assert.match(html, /\/api\/copy-profile/);
    assert.match(html, /id="undo"/);
    assert.match(html, /id="saveGood"/);
    assert.match(html, /id="restoreGood"/);
    assert.match(html, /\/api\/history\/undo/);
    assert.doesNotMatch(html, /id="refresh"/);
    assert.match(html, /Tất cả nhóm/);
    assert.match(html, /className="grp"/);
    assert.match(html, /x\.category/);
    assert.match(html, /\/api\/state/);
    assert.match(html, /\/api\/toggle/);

    const initial = await (await fetch(base + '/api/state')).json();
    assert.equal(initial.state.modules.length, 98);
    assert.equal(initial.state.categories.length, 6);
    assert.ok(initial.state.modules.every(module => module.category && module.categoryName));
    assert.equal(initial.state.actors[0].modules[target], true);
    assert.deepEqual(initial.state.build, {
      buildId: 'abcdef123456', extensionBuildId: '112233445566', file: 'KVPV_V1_FULL.js'
    });
    assert.equal(initial.state.history.canUndo, false);
    assert.equal(initial.state.history.good, null);

    const toggled = await (await fetch(base + '/api/toggle', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, file: target, enabled: false })
    })).json();
    assert.equal(toggled.state.actors[0].modules[target], false);
    assert.deepEqual(toggled.state.build, initial.state.build);

    const bulk = await (await fetch(base + '/api/set-all', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, enabled: true })
    })).json();
    assert.ok(Object.values(bulk.state.actors[0].modules).every(value => value === true));

    const preset = await (await fetch(base + '/api/preset', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, preset: 'tianquan' })
    })).json();
    const presetOn = Object.entries(preset.state.actors[0].modules)
      .filter(([, on]) => on === true)
      .map(([file]) => file)
      .sort();
    assert.deepEqual(presetOn, [...PRESETS.tianquan].sort());
    assert.equal(preset.state.actors[0].scopeLock, 'THIEN_QUAN');

    const allActors = await (await fetch(base + '/api/preset', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor: '*', preset: 'tianquan' })
    })).json();
    assert.ok(allActors.state.actors.every(row => {
      const on = Object.entries(row.modules).filter(([, value]) => value === true).map(([file]) => file).sort();
      return row.scopeLock === 'THIEN_QUAN' &&
        JSON.stringify(on) === JSON.stringify([...PRESETS.tianquan].sort());
    }));

    const badPreset = await fetch(base + '/api/preset', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, preset: 'missing' })
    });
    assert.equal(badPreset.status, 400);
    assert.match((await badPreset.json()).error, /Invalid module preset/);

    const category = await (await fetch(base + '/api/category', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, category: 'event', enabled: false })
    })).json();
    assert.ok(category.state.modules.filter(module => module.category === 'event')
      .every(module => category.state.actors[0].modules[module.file] === false));
    assert.equal(category.state.actors[0].scopeLock, 'THIEN_QUAN');

    const badCategory = await fetch(base + '/api/category', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, category: 'missing', enabled: false })
    });
    assert.equal(badCategory.status, 400);
    assert.match((await badCategory.json()).error, /Invalid module category/);

    const invalid = await fetch(base + '/api/toggle', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, file: '99-missing.js', enabled: false })
    });
    assert.equal(invalid.status, 400);
    assert.match((await invalid.json()).error, /Invalid module file/);

    const saved = await (await fetch(base + '/api/history/save-good', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
    })).json();
    assert.ok(saved.state.history.good);
    const changed = await (await fetch(base + '/api/toggle', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, file: target, enabled: false })
    })).json();
    assert.equal(changed.state.history.canUndo, true);
    const undone = await (await fetch(base + '/api/history/undo', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
    })).json();
    assert.equal(undone.state.actors[0].modules[target], true, 'undo must restore the pre-toggle state');
    const changedAgain = await (await fetch(base + '/api/toggle', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, file: target, enabled: false })
    })).json();
    assert.equal(changedAgain.state.actors[0].modules[target], false);
    const restored = await (await fetch(base + '/api/history/restore-good', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
    })).json();
    assert.equal(restored.state.actors[0].modules[target], true);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('module mutations keep scenario state available to the dashboard', async () => {
  const dir = fixture([actor, otherActor]);
  const catalog = moduleCatalog(root);
  const server = createDashboardServer({ root: dir, catalog, scenarioRoot: root, scenarioBuild: false });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const mutations = [
      ['/api/toggle', { actor, file: target, enabled: false }],
      ['/api/set-all', { actor, enabled: true }],
      ['/api/preset', { actor, preset: 'tianquan' }],
      ['/api/category', { actor, category: 'event', enabled: false }]
    ];
    for (const [path, body] of mutations) {
      const result = await (await fetch(base + path, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
      })).json();
      assert.equal(result.ok, true, path);
      assert.ok(result.state.scenarios, 'scenario panel state must survive ' + path);
      assert.equal(result.state.actors.length, 2, path);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('switching actor in the dashboard renders and toggles that actor only', async () => {
  const dir = fixture([actor, otherActor]);
  const catalog = moduleCatalog(root);
  applyModuleToggle(dir, actor, target, false, catalog);
  let state = dashboardState(dir, catalog);
  state.scenarios = scenarioDashboard.scenarioState(root);
  const inline = read('dashboard/server.cjs').match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(inline, 'dashboard script must be embedded in server.cjs');
  const dom = Object.fromEntries(['actor', 'all', 'cat', 'q', 'f', 'sum', 'err', 'list', 'conn', 'preset', 'on', 'off',
    'scn', 'scnSum', 'scnBypass', 'scnKind', 'scnQ', 'scnCheck', 'scnBuild', 'scnList', 'scnNote']
    .map(id => [id, fakeNode(id)]));
  dom.cat.value = 'all';
  dom.f.value = 'all';
  dom.scnKind.value = 'all';
  const doc = { getElementById: id => dom[id], createElement: tag => fakeNode(tag) };
  const respond = next => ({ ok: true, json: async () => ({ ok: true, state: next }) });
  const toggleCalls = [];
  const fakeFetch = async (url, options = {}) => {
    if (url === '/api/state') return respond(state);
    if (url === '/api/toggle') {
      const body = JSON.parse(options.body);
      toggleCalls.push(body);
      const next = applyModuleToggle(dir, body.actor, body.file, body.enabled, catalog);
      next.scenarios = state.scenarios;
      state = next;
      return respond(state);
    }
    throw Error('unexpected request: ' + url);
  };
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  try {
    new Function('document', 'fetch', 'window', inline)(doc, fakeFetch, { confirm: () => true });
    await settle();
    const switches = () => dom.list.querySelectorAll('button.sw');
    const findSwitch = file => switches().find(button => button.parent.children[0].children[0].textContent === file);
    assert.equal(findSwitch(target)['aria-pressed'], 'false', 'first actor starts with the module off');

    dom.actor.value = otherActor;
    dom.actor.onchange({ target: dom.actor });
    await settle();
    assert.equal(dom.actor.value, otherActor);
    assert.equal(findSwitch(target)['aria-pressed'], 'true', 'second actor has its own switch state');
    assert.ok(dom.scnList.children.length > 0, 'scenario panel survives actor switch');

    findSwitch(target).onclick();
    await settle();
    assert.equal(toggleCalls.length, 1);
    assert.equal(toggleCalls[0].actor, otherActor, 'toggle must target the selected actor');
    const persisted = dashboardState(dir, catalog);
    assert.equal(persisted.actors.find(row => row.actor === otherActor).modules[target], false);
    assert.equal(persisted.actors.find(row => row.actor === actor).modules[target], false,
      'the previously selected actor must not change');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('compare panel lists actor differences and copies the profile through the API', async () => {
  const dir = fixture([actor, otherActor]);
  const catalog = moduleCatalog(root);
  applyModulePreset(dir, actor, 'tianquan', catalog);
  applyModuleToggle(dir, otherActor, target, false, catalog);
  let state = dashboardState(dir, catalog);
  state.scenarios = scenarioDashboard.scenarioState(root);
  state.history = dashboardHistory.status(dir);
  const inline = read('dashboard/server.cjs').match(/<script>([\s\S]*?)<\/script>/)?.[1];
  const ids = ['actor', 'all', 'cat', 'q', 'f', 'sum', 'err', 'list', 'conn', 'preset', 'on', 'off',
    'build', 'histSum', 'histNote', 'undo', 'saveGood', 'restoreGood',
    'cmp', 'cmpSum', 'cmpList', 'cmpA', 'cmpB', 'cmpCopy',
    'scn', 'scnSum', 'scnBypass', 'scnKind', 'scnQ', 'scnCheck', 'scnBuild', 'scnList', 'scnNote'];
  const dom = Object.fromEntries(ids.map(id => [id, fakeNode(id)]));
  dom.cat.value = 'all';
  dom.f.value = 'all';
  dom.scnKind.value = 'all';
  dom.cmpA.value = actor;
  dom.cmpB.value = otherActor;
  const doc = { getElementById: id => dom[id], createElement: tag => fakeNode(tag) };
  const respond = next => ({ ok: true, json: async () => ({ ok: true, state: next }) });
  const copyCalls = [];
  const fakeFetch = async (url, options = {}) => {
    if (url === '/api/state') return respond(state);
    if (url === '/api/copy-profile') {
      const body = JSON.parse(options.body);
      copyCalls.push(body);
      const next = applyModuleCopy(dir, body.from, body.to, catalog);
      next.scenarios = state.scenarios;
      next.history = dashboardHistory.status(dir);
      state = next;
      return respond(state);
    }
    throw Error('unexpected request: ' + url);
  };
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  try {
    new Function('document', 'fetch', 'window', inline)(doc, fakeFetch, { confirm: () => true });
    await settle();
    assert.match(dom.cmpSum.textContent, /module khác/);
    assert.ok(dom.cmpList.children.length > 0, 'the difference list must be rendered');
    assert.equal(dom.cmpCopy.disabled, false);

    dom.cmpCopy.onclick();
    await settle();
    assert.deepEqual(copyCalls, [{ from: actor, to: otherActor }]);
    const persisted = dashboardState(dir, catalog);
    assert.deepEqual(persisted.actors.find(row => row.actor === otherActor).modules,
      persisted.actors.find(row => row.actor === actor).modules);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashboard exposes and edits scenario config with its own auto-check', async () => {
  const dir = fixture();
  const scenarioDir = scenarioFixture(dir);
  fs.mkdirSync(path.join(scenarioDir, '.kvpv-live'), { recursive: true });
  fs.writeFileSync(path.join(scenarioDir, '.kvpv-live', 'maintenance.lock'), '1');
  const catalog = moduleCatalog(root);
  const buildCalls = [];
  const scenario = {
    ...scenarioDashboard,
    build: root => { buildCalls.push(root); return scenarioDashboard.scenarioState(root); }
  };
  const server = createDashboardServer({ root: dir, catalog, scenarioRoot: scenarioDir, scenario, scenarioOptions: { bundlePath: path.join(root, 'KVPV_V1_FULL.js') } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (url, data) => fetch(base + url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data)
  });
  try {
    const initial = await (await fetch(base + '/api/state')).json();
    assert.equal(initial.state.scenarios.version, 1);
    assert.equal(initial.state.scenarios.modules.length, 32);
    assert.equal(initial.state.scenarios.scenarios.length, 4);
    assert.equal(initial.state.scenarios.defaults.commonSceneBypass, true);
    assert.equal(initial.state.scenarios.generatedFresh, true);
    assert.equal(initial.state.scenarios.buildHeld, true, 'config edits must stay available while build is held');

    // Pick a module that is still off in the current config so the toggle
    // test stays valid when the dashboard enables auto-hold on other modules.
    const globalName = initial.state.scenarios.modules.find(module => module.autoHold !== true)?.global;
    assert.ok(globalName, 'fixture must contain a module without auto-hold');
    const hold = await (await post('/api/scenario/auto-hold', { global: globalName, enabled: true })).json();
    assert.equal(hold.state.scenarios.autoHoldCount, initial.state.scenarios.autoHoldCount + 1);
    assert.equal(hold.state.scenarios.modules.find(module => module.global === globalName).autoHold, true);
    assert.equal(hold.state.scenarios.generatedFresh, true);
    const onDisk = JSON.parse(fs.readFileSync(path.join(scenarioDir, 'config', 'module-scenarios.json'), 'utf8'));
    assert.equal(onDisk.modules.find(module => module.global === globalName).autoHold, true);

    const bypass = await (await post('/api/scenario/defaults', { commonSceneBypass: false })).json();
    assert.equal(bypass.state.scenarios.defaults.commonSceneBypass, false);
    assert.equal(bypass.state.actors[0].modules[target], true, 'scenario edits must not touch actor modules');

    const checked = await (await post('/api/scenario/check', {})).json();
    assert.equal(checked.ok, true);
    assert.equal(checked.result.ok, true, JSON.stringify(checked.result.failures));
    assert.equal(checked.result.modules, 32);
    assert.equal(checked.result.scenarios, 4);

    assert.deepEqual(buildCalls, [], 'normal scenario edits must not trigger a build');
    const built = await (await post('/api/scenario/build', {})).json();
    assert.equal(built.ok, true);
    assert.deepEqual(buildCalls, [scenarioDir], 'build is now explicit');

    const invalid = await post('/api/scenario/auto-hold', { global: 'KVPV_NOPE', enabled: true });
    assert.equal(invalid.status, 400);
    assert.match((await invalid.json()).error, /Unknown scenario global/);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashboard switches stay clickable after a toggle', async () => {
  const dir = fixture();
  const catalog = moduleCatalog(root);
  const inline = read('dashboard/server.cjs').match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(inline, 'dashboard script must be embedded in server.cjs');
  try {
    let state = dashboardState(dir, catalog);
    state.scenarios = scenarioDashboard.scenarioState(root);
    const dom = Object.fromEntries(['actor', 'all', 'cat', 'q', 'f', 'sum', 'err', 'list', 'conn', 'preset', 'on', 'off',
      'scn', 'scnSum', 'scnBypass', 'scnKind', 'scnQ', 'scnCheck', 'scnBuild', 'scnList', 'scnNote']
      .map(id => [id, fakeNode(id)]));
    dom.cat.value = 'all';
    dom.f.value = 'all';
    dom.scnKind.value = 'all';
    const doc = { getElementById: id => dom[id], createElement: tag => fakeNode(tag) };
    const respond = next => ({ ok: true, json: async () => ({ ok: true, state: next }) });
    const fakeFetch = async (url, options = {}) => {
      if (url === '/api/state') return respond(state);
      if (url === '/api/toggle') {
        const body = JSON.parse(options.body);
        const next = applyModuleToggle(dir, actor, body.file, body.enabled, catalog);
        next.scenarios = state.scenarios;
        state = next;
        return respond(state);
      }
      if (url === '/api/scenario/auto-hold') {
        const body = JSON.parse(options.body);
        const module = state.scenarios.modules.find(item => item.global === body.global);
        module.autoHold = body.enabled;
        state.scenarios.autoHoldCount = state.scenarios.modules.filter(item => item.autoHold === true).length;
        return respond(state);
      }
      throw Error('unexpected request: ' + url);
    };
    const settle = () => new Promise(resolve => setTimeout(resolve, 0));

    new Function('document', 'fetch', 'window', inline)(doc, fakeFetch, { confirm: () => true });
    await settle();

    assert.equal(dom.list.children.length, 6);
    const switches = () => dom.list.querySelectorAll('button.sw');
    assert.ok(switches().length > 0);
    assert.ok(switches().every(button => button.disabled === false), 'initial switches are clickable');
    assert.ok(dom.list.querySelectorAll('button.mini').every(button => button.disabled === false),
      'initial group buttons are clickable');

    const first = switches()[0];
    const file = first.parent.children[0].children[0].textContent;
    const before = state.actors[0].modules[file];
    first.onclick();
    await settle();

    assert.notEqual(state.actors[0].modules[file], before);
    assert.ok(switches().every(button => button.disabled === false), 'switches stay clickable after one toggle');
    assert.ok(dom.list.querySelectorAll('button.mini').every(button => button.disabled === false),
      'group buttons stay clickable after one toggle');

    const scenarioSwitches = () => dom.scnList.querySelectorAll('button.sw');
    assert.equal(scenarioSwitches().length, 32);
    assert.ok(scenarioSwitches().every(button => button.disabled === false), 'scenario switches are clickable');
    const firstScenario = scenarioSwitches()[0];
    const scenarioGlobal = firstScenario.parent.children[0].children[0].textContent;
    const scenarioBefore = state.scenarios.modules.find(module => module.global === scenarioGlobal).autoHold;
    firstScenario.onclick();
    await settle();
    assert.notEqual(state.scenarios.modules.find(module => module.global === scenarioGlobal).autoHold, scenarioBefore);
    assert.ok(scenarioSwitches().every(button => button.disabled === false), 'scenario switches stay clickable after a toggle');
    assert.ok(switches().every(button => button.disabled === false), 'module switches still work after a scenario toggle');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scenario edits roll back when a build is blocked and preserve the running build', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-scenario-rollback-'));
  const scenarioDir = scenarioFixture(dir);
  const configFile = path.join(scenarioDir, 'config', 'module-scenarios.json');
  const generatedFile = path.join(scenarioDir, 'esm', 'modules', '00-module-scenarios.mjs');
  const beforeConfig = fs.readFileSync(configFile, 'utf8');
  const beforeGenerated = fs.readFileSync(generatedFile, 'utf8');
  const unchanged = label => {
    assert.equal(fs.readFileSync(configFile, 'utf8'), beforeConfig, label + ': config must stay unchanged');
    assert.equal(fs.readFileSync(generatedFile, 'utf8'), beforeGenerated, label + ': generated module must stay unchanged');
  };
  try {
    assert.throws(
      () => scenarioDashboard.setAutoHold(scenarioDir, 'KVPV_DEMON_KING_RECOVERY', true),
      /Build failed after scenario change; config đã khôi phục/
    );
    unchanged('failed build');

    const liveDir = path.join(scenarioDir, '.kvpv-live');
    fs.mkdirSync(liveDir, { recursive: true });
    const maintenance = path.join(liveDir, 'maintenance.lock');
    fs.writeFileSync(maintenance, '1');
    assert.throws(() => scenarioDashboard.setCommonSceneBypass(scenarioDir, false), /MAINTENANCE: giữ bản đang chạy/);
    unchanged('maintenance lock');

    fs.unlinkSync(maintenance);
    fs.writeFileSync(path.join(liveDir, 'build.lock'), String(process.pid));
    assert.throws(() => scenarioDashboard.setCommonSceneBypass(scenarioDir, false), /Build đang chạy/);
    unchanged('active build lock');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('dashboard UI lives outside the extension', () => {
  const serverSource = read('dashboard/server.cjs');
  assert.match(serverSource, /id="actor"/);
  assert.match(serverSource, /\/api\/state/);
  assert.match(serverSource, /\/api\/toggle/);
  for (const file of ['index.html', 'app.js', 'styles.css']) {
    assert.ok(!fs.existsSync(path.join(root, 'dashboard', file)), file + ' must be folded into server.cjs');
  }
  assert.match(read('package.json'), /"dashboard": "node dashboard\/server\.cjs"/);
  assert.match(read('OPEN_DASHBOARD.bat'), /http:\/\/127\.0\.0\.1:8765/);

  const background = read('edge-addon/background.js');
  const host = read('edge-addon/native/host.cjs');
  const popup = read('edge-addon/popup.html');
  const build = read('build-edge-addon.cjs');
  for (const [name, source] of Object.entries({ background, host, popup, build })) {
    assert.ok(!source.includes('moduleDashboard'), name + ' must not carry dashboard UI wiring');
    assert.ok(!source.includes('moduleToggle'), name + ' must not carry dashboard toggles');
  }
  assert.ok(!fs.existsSync(path.join(root, 'edge-addon', 'dashboard.html')));
  assert.ok(!fs.existsSync(path.join(root, 'edge-addon', 'dashboard.js')));
  assert.match(host, /forceAllModules\(require\(file\)\.readDesktopControls\(root\),root\)/,
    'the host still honors saved off values, but exposes no dashboard API');
});
