'use strict';

// Shared scenario-config controller for the standalone dashboard. The JSON file
// stays the source of truth; every edit regenerates the runtime module and
// rebuilds the shipped bundles so the change is live after an extension reload.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { generate } = require('../tools/generate-module-scenarios.cjs');
const scenarioTool = require('../tools/module-scenarios.cjs');

const DEFAULT_ROOT = path.resolve(__dirname, '..');

function configPath(root) {
  return path.join(root, 'config', 'module-scenarios.json');
}

function validate(config) {
  if (!config || config.version !== 1 || !config.defaults || !Array.isArray(config.modules) || !Array.isArray(config.scenarios))
    throw Error('Invalid module scenario config');
  const globals = config.modules.map(module => String(module?.global || ''));
  if (globals.some(name => !/^KVPV_[A-Z0-9_]+$/.test(name)) || new Set(globals).size !== globals.length)
    throw Error('Duplicate or invalid KVPV global in module scenario config');
  return config;
}

function read(root = DEFAULT_ROOT) {
  return validate(JSON.parse(fs.readFileSync(configPath(root), 'utf8')));
}

function scenarioState(root = DEFAULT_ROOT) {
  const config = read(root);
  const generatedPath = path.join(root, 'esm', 'modules', '00-module-scenarios.mjs');
  let generatedFresh = false;
  try {
    generatedFresh = fs.readFileSync(generatedPath, 'utf8').includes(JSON.stringify(config, null, 2));
  } catch (_) {}
  return {
    version: config.version,
    defaults: {
      commonSceneBypass: config.defaults.commonSceneBypass !== false,
      settledReasons: config.defaults.settledReasons || [],
      deadlineKeys: config.defaults.deadlineKeys || [],
      deadlineMsKeys: config.defaults.deadlineMsKeys || []
    },
    alwaysAllowed: config.alwaysAllowed || [],
    modules: config.modules,
    scenarios: config.scenarios,
    autoHoldCount: config.modules.filter(module => module.autoHold === true).length,
    generatedFresh
  };
}

function apply(root, mutate, options = {}) {
  const config = read(root);
  mutate(config);
  validate(config);
  fs.writeFileSync(configPath(root), JSON.stringify(config, null, 2) + '\n');
  generate(root);
  if (options.build !== false) {
    try {
      execFileSync(process.execPath, [path.join(root, 'build.cjs')], { cwd: root, stdio: 'pipe' });
    } catch (error) {
      const text = String(error?.stderr || error?.stdout || error?.message || error).trim();
      throw Error('Build failed after scenario change: ' + text);
    }
  }
  return scenarioState(root);
}

function setCommonSceneBypass(root, enabled, options = {}) {
  if (typeof enabled !== 'boolean') throw Error('commonSceneBypass must be a boolean');
  return apply(root, config => { config.defaults.commonSceneBypass = enabled; }, options);
}

function setAutoHold(root, globalName, enabled, options = {}) {
  if (typeof globalName !== 'string' || !/^KVPV_[A-Z0-9_]+$/.test(globalName)) throw Error('Invalid scenario global');
  if (typeof enabled !== 'boolean') throw Error('autoHold must be a boolean');
  return apply(root, config => {
    const module = config.modules.find(item => item.global === globalName);
    if (!module) throw Error('Unknown scenario global: ' + globalName);
    module.autoHold = enabled;
  }, options);
}

function check(root = DEFAULT_ROOT, options = {}) {
  return scenarioTool.run({ ...options, root });
}

module.exports = { DEFAULT_ROOT, configPath, read, scenarioState, setCommonSceneBypass, setAutoHold, check, validate };
