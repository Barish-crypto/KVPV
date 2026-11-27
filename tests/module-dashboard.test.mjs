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
const { forceAllModules, dashboardState, applyModuleToggle, applyModuleSetAll, applyModulePreset, applyModuleCategory, CATEGORIES, PRESETS } = require('../live/module-dashboard.cjs');
const { createDashboardServer } = require('../dashboard/server.cjs');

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
    assert.equal(state.modules.length, 97);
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

test('standalone dashboard serves its own UI and module API over localhost', async () => {
  const dir = fixture();
  const catalog = moduleCatalog(root);
  const server = createDashboardServer({ root: dir, catalog });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /KVPV Modules/);
    assert.match(html, /id="actor"/);
    assert.match(html, /id="all"/);
    assert.match(html, /Tất acc/);
    assert.match(html, /id="cat"/);
    assert.match(html, /id="preset"/);
    assert.match(html, /\/api\/preset/);
    assert.match(html, /grp-act/);
    assert.match(html, /\/api\/category/);
    assert.doesNotMatch(html, /id="refresh"/);
    assert.match(html, /Tất cả nhóm/);
    assert.match(html, /className="grp"/);
    assert.match(html, /x\.category/);
    assert.match(html, /\/api\/state/);
    assert.match(html, /\/api\/toggle/);

    const initial = await (await fetch(base + '/api/state')).json();
    assert.equal(initial.state.modules.length, 97);
    assert.equal(initial.state.categories.length, 6);
    assert.ok(initial.state.modules.every(module => module.category && module.categoryName));
    assert.equal(initial.state.actors[0].modules[target], true);

    const toggled = await (await fetch(base + '/api/toggle', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actor, file: target, enabled: false })
    })).json();
    assert.equal(toggled.state.actors[0].modules[target], false);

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
        const visit = node => {
          if (selector === 'button' && /^(sw|mini)$/.test(node.className)) found.push(node);
          if (selector === 'button.sw' && node.className === 'sw') found.push(node);
          if (selector === 'button.mini' && node.className === 'mini') found.push(node);
          node.children.forEach(visit);
        };
        visit(this);
        return found;
      }
    };
  }
  try {
    let state = dashboardState(dir, catalog);
    const dom = Object.fromEntries(['actor', 'all', 'cat', 'q', 'f', 'sum', 'err', 'list', 'conn', 'preset', 'on', 'off']
      .map(id => [id, fakeNode(id)]));
    dom.cat.value = 'all';
    dom.f.value = 'all';
    const doc = { getElementById: id => dom[id], createElement: tag => fakeNode(tag) };
    const respond = next => ({ ok: true, json: async () => ({ ok: true, state: next }) });
    const fakeFetch = async (url, options = {}) => {
      if (url === '/api/state') return respond(state);
      if (url === '/api/toggle') {
        const body = JSON.parse(options.body);
        state = applyModuleToggle(dir, actor, body.file, body.enabled, catalog);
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
