'use strict';

// Shared module-control projection for the native host and the extension
// dashboard. Every selectable module stays ON unless the dashboard explicitly
// saved a false value for that actor; this keeps the previous force-all default
// while making a real toggle survive rebuilds and native-host restarts.

const crypto = require('node:crypto');
const { moduleCatalog } = require('./runtime-bundles.cjs');
const controls = require('./desktop-controls.cjs');

const ACTOR_RE = /^[1-9]\d{4,24}$/;

function forceAllModules(profiles, root, catalog = moduleCatalog(root)) {
  const selectableOrder = catalog.selectableOrder;
  return (Array.isArray(profiles) ? profiles : []).map(profile => {
    const modules = Object.fromEntries(selectableOrder.map(file => [
      file, profile?.modules?.[file] !== false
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
    modules: Object.fromEntries(catalog.selectableOrder.map(file => [
      file, profile.modules?.[file] !== false
    ]))
  }));
  return {
    schema: 1,
    default: 'all_on',
    modules: catalog.selectableOrder.map(file => ({
      file,
      label: apiLabel(catalog, file),
      group: file.slice(0, 2)
    })),
    actors
  };
}

function applyModuleToggle(root, actor, file, enabled, catalog = moduleCatalog(root)) {
  if (typeof actor !== 'string' || !ACTOR_RE.test(actor)) throw Error('Invalid character reference');
  if (typeof file !== 'string' || !catalog.selectableOrder.includes(file)) throw Error('Invalid module file');
  if (typeof enabled !== 'boolean') throw Error('Invalid module state');
  const doc = controls.readControlDocument(root);
  const previous = doc.actors[actor];
  if (!previous) throw Error('Character profile not found');
  const modules = Object.fromEntries(catalog.selectableOrder.map(name => [
    name, previous.modules?.[name] !== false
  ]));
  modules[file] = enabled;
  controls.writeModuleControls(root, actor, modules);
  return dashboardState(root, catalog);
}

function applyModuleSetAll(root, actor, enabled, catalog = moduleCatalog(root)) {
  if (typeof actor !== 'string' || !ACTOR_RE.test(actor)) throw Error('Invalid character reference');
  if (typeof enabled !== 'boolean') throw Error('Invalid module state');
  const modules = Object.fromEntries(catalog.selectableOrder.map(file => [file, enabled]));
  controls.writeModuleControls(root, actor, modules);
  return dashboardState(root, catalog);
}

module.exports = { forceAllModules, dashboardState, applyModuleToggle, applyModuleSetAll, ACTOR_RE };
