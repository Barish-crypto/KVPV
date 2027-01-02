'use strict';

// Shared module-control projection for the native host and the extension
// dashboard. Every selectable module stays ON unless the dashboard explicitly
// saved a false value for that actor; this keeps the previous force-all default
// while making a real toggle survive rebuilds and native-host restarts.

const crypto = require('node:crypto');
const { moduleCatalog } = require('./runtime-bundles.cjs');
const controls = require('./desktop-controls.cjs');

const ACTOR_RE = /^[1-9]\d{4,24}$/;
// Skill package cast owner: profile/manual-off never applies (forceAllModules
// + dashboardState already display them ON). Writes must agree, otherwise
// the dashboard switch looks dead: click OFF, state still reads ON.
const ALWAYS_ON_FILES = Object.freeze(['08-range-evidence.js','50-companion-combat.js']);
function isAlwaysOn(file) { return file === '08-range-evidence.js' || file === '50-companion-combat.js'; }

const CATEGORIES = Object.freeze([
  { id: 'combat', name: 'Chiến đấu & kỹ năng' },
  { id: 'far', name: 'Vòng xa & phó bản' },
  { id: 'event', name: 'Sự kiện & PvP' },
  { id: 'quest', name: 'Nhiệm vụ & tiến trình' },
  { id: 'loot', name: 'Đồ & thu thập' },
  { id: 'system', name: 'Hệ thống & hỗ trợ' }
]);

const CATEGORY_OVERRIDES = Object.freeze({
  '31-skill-rewards.js': 'loot',
  '57-free-daily-bag.js': 'loot',
  '64-eight-chest.js': 'loot',
  '74-tien-ton-native-auto.js': 'combat',
  '60-quiz-auto.js': 'event',
  '31-cuu-tieu-lenh.js': 'quest',
});

const PRESETS = Object.freeze({
  tianquan: Object.freeze([
    '11-auto-tianquan.js',
    '09-range-keeper310.js',
    '84-basic310-universal.js',
    '62-resume-stage.js',
    '09-combat-engine.js',
    '50-companion-combat.js',
    '13-transform-skills.js',
    '86-dinh-cao-basic-combo.js',
    '79-mathan-rage.js',
    '62-event-priority.js'
  ]),
  // Empty allowlist → mọi selectable module = false (cùng nghĩa /api/set-all enabled:false).
  all_off: Object.freeze([])
});

const CATEGORY_RULES = Object.freeze([
  ['event', /pvp|event|trutien|tienma|marry|le-hoi|festival|four-worship|crossserver|lilian|dai-chien|tien-duyen|login-streak|free-daily-sign|quiz/i],
  ['far', /tianquan|linh-lung|phu-van|rune|range-keeper|basic310|eight-floor|resume-stage|tq-ma-than|beast-island|summon-boss|guild-boss|boss-unified|strongest-team|honor-targets|boss-team|demon-king|honghoang|world-eye|monster-plate|team-coordinator/i],
  ['combat', /combat|hitrun|skillPackage|skill|basic-outside|transform|dinh-cao|kiem-khieu|experimental-boost|move-visual|movement-observer|mathan-rage|diet-tho-hao|tien-ton/i],
  ['quest', /daily|quest|goal|progress|reborn|map-task|navigator|road|adventure|stage|material-reserve|parallel-actions/i],
  ['loot', /fabao|equipment|treasure|craft|appearance|soul-stone|item-trace|crystal|bag|quick-use|confirm-popups|pet|peak|season|xianfu|rewards|sign|co-bao|free-|chest/i]
]);

function categoryOf(file) {
  const id = CATEGORY_OVERRIDES[file] || CATEGORY_RULES.find(([, pattern]) => pattern.test(file))?.[0] || 'system';
  return CATEGORIES.find(category => category.id === id) || CATEGORIES.at(-1);
}

function forceAllModules(profiles, root, catalog = moduleCatalog(root)) {
  const selectableOrder = catalog.selectableOrder;
  return (Array.isArray(profiles) ? profiles : []).map(profile => {
    const modules = Object.fromEntries(selectableOrder.map(file => [
      // Skill package (08 character + 50 companion) is the default cast
      // owner: an old/manual-off profile must not keep it off.
      file, isAlwaysOn(file)
        ? true
        : profile?.modules?.[file] !== false
    ]));
    return {
      ...profile,
      modules,
      revision: crypto.createHash('sha256')
        .update(JSON.stringify(profile))
        .update('\0')
        .update('force-all-modules')
        .digest('hex')
        .slice(0, 32)
    };
  });
}

function apiLabel(catalog, file) {
  const names = catalog.schema[file];
  if (Array.isArray(names)) return names[0] || file;
  return names || file;
}

function dashboardState(root, catalog = moduleCatalog(root)) {
  const profiles = controls.readDesktopControls(root);
  const actors = profiles.slice(0, 8).map(profile => ({
    actor: profile.actor,
    scopeLock: profile.scopeLock ?? 'ALL',
    modules: Object.fromEntries(catalog.selectableOrder.map(file => [
      file, isAlwaysOn(file) ? true : profile.modules?.[file] !== false
    ]))
  }));
  return {
    schema: 1,
    default: 'all_on',
    categories: CATEGORIES.map(category => ({ ...category })),
    modules: catalog.selectableOrder.map(file => {
      const category = categoryOf(file);
      return {
        file,
        label: apiLabel(catalog, file),
        alwaysOn: isAlwaysOn(file),
        group: file.slice(0, 2),
        category: category.id,
        categoryName: category.name
      };
    }),
    actors
  };
}

function targetActors(root, actor) {
  if (actor === '*') {
    const actors = Object.keys(controls.readControlDocument(root).actors);
    if (!actors.length) throw Error('Character profile not found');
    return actors;
  }
  if (typeof actor !== 'string' || !ACTOR_RE.test(actor)) throw Error('Invalid character reference');
  return [actor];
}

function withAlwaysOn(modules) {
  for (const file of ALWAYS_ON_FILES) if (file in modules) modules[file] = true;
  return modules;
}

function applyModuleToggle(root, actor, file, enabled, catalog = moduleCatalog(root)) {
  const actors = targetActors(root, actor);
  if (typeof file !== 'string' || !catalog.selectableOrder.includes(file)) throw Error('Invalid module file');
  if (isAlwaysOn(file) && enabled === false) throw Error('Module luôn bật (skill package chủ cast), không tắt được');
  if (typeof enabled !== 'boolean') throw Error('Invalid module state');
  for (const id of actors) {
    const doc = controls.readControlDocument(root);
    const previous = doc.actors[id];
    if (!previous) throw Error('Character profile not found');
    const modules = Object.fromEntries(catalog.selectableOrder.map(name => [
      name, previous.modules?.[name] !== false
    ]));
    modules[file] = enabled;
    controls.writeModuleControls(root, id, withAlwaysOn(modules));
  }
  return dashboardState(root, catalog);
}

function applyModuleSetAll(root, actor, enabled, catalog = moduleCatalog(root)) {
  const actors = targetActors(root, actor);
  if (typeof enabled !== 'boolean') throw Error('Invalid module state');
  const modules = withAlwaysOn(Object.fromEntries(catalog.selectableOrder.map(file => [file, enabled])));
  for (const id of actors) controls.writeModuleControls(root, id, modules, undefined, undefined, undefined, 'ALL');
  return dashboardState(root, catalog);
}

function applyModulePreset(root, actor, preset, catalog = moduleCatalog(root)) {
  const actors = targetActors(root, actor);
  const files = PRESETS[String(preset)];
  if (!Array.isArray(files)) throw Error('Invalid module preset');
  if (files.some(file => !catalog.selectableOrder.includes(file))) throw Error('Preset module missing from catalog');
  const enabled = new Set(files);
  const modules = withAlwaysOn(Object.fromEntries(catalog.selectableOrder.map(file => [file, enabled.has(file)])));
  const scopeLock = preset === 'tianquan' ? 'THIEN_QUAN' : 'ALL';
  for (const id of actors) controls.writeModuleControls(root, id, modules, undefined, undefined, undefined, scopeLock);
  return dashboardState(root, catalog);
}

function applyModuleCopy(root, from, to, catalog = moduleCatalog(root)) {
  if (!ACTOR_RE.test(from) || !ACTOR_RE.test(to)) throw Error('Invalid character reference');
  if (from === to) throw Error('Source and target must differ');
  const doc = controls.readControlDocument(root);
  if (!doc.actors[from] || !doc.actors[to]) throw Error('Character profile not found');
  const modules = withAlwaysOn(Object.fromEntries(catalog.selectableOrder.map(file => [
    file, doc.actors[from].modules?.[file] !== false
  ])));
  controls.writeModuleControls(root, to, modules, undefined, undefined, undefined, doc.actors[from].scopeLock || 'ALL');
  return dashboardState(root, catalog);
}

function applyModuleCategory(root, actor, category, enabled, catalog = moduleCatalog(root)) {
  const actors = targetActors(root, actor);
  if (!CATEGORIES.some(item => item.id === category)) throw Error('Invalid module category');
  if (typeof enabled !== 'boolean') throw Error('Invalid module state');
  const targets = new Set(catalog.selectableOrder.filter(file => categoryOf(file).id === category));
  for (const id of actors) {
    const doc = controls.readControlDocument(root);
    const previous = doc.actors[id];
    if (!previous) throw Error('Character profile not found');
    const modules = withAlwaysOn(Object.fromEntries(catalog.selectableOrder.map(file => [
      file, targets.has(file) ? enabled : previous.modules?.[file] !== false
    ])));
    controls.writeModuleControls(root, id, modules);
  }
  return dashboardState(root, catalog);
}

module.exports = { forceAllModules, dashboardState, applyModuleToggle, applyModuleSetAll, applyModulePreset, applyModuleCategory, applyModuleCopy, categoryOf, CATEGORIES, PRESETS, ACTOR_RE, ALWAYS_ON_FILES };
