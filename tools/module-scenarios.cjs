'use strict';
// Scenario auto-check for config/module-scenarios.json.
// Boots the generated FULL bundle and walks every configured module through
// idle -> settled -> ready, plus explicit common-map / dungeon entry cases.

const fs = require('node:fs');
const path = require('node:path');
const { makeHarness } = require('./runtime-console.cjs');

const root = path.resolve(__dirname, '..');

function loadConfig(rootDir = root) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'module-scenarios.json'), 'utf8'));
}

function resolveDeadlines(value, now = Date.now()) {
  if (typeof value === 'string') {
    const match = /^\+(\d+)$/.exec(value);
    return match ? now + Number(match[1]) : value;
  }
  if (Array.isArray(value)) return value.map(item => resolveDeadlines(item, now));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = resolveDeadlines(item, now);
    return out;
  }
  return value;
}

function run(options = {}) {
  const rootDir = options.root || root;
  const config = options.config || loadConfig(rootDir);
  const failures = [];
  const checks = [];
  const generatedPath = options.generatedPath || path.join(rootDir, 'esm', 'modules', '00-module-scenarios.mjs');
  const bundlePath = options.bundlePath || path.join(rootDir, 'KVPV_V1_FULL.js');
  const generated = fs.readFileSync(generatedPath, 'utf8');
  const bundle = fs.readFileSync(bundlePath, 'utf8');

  if (!generated.includes(JSON.stringify(config, null, 2)))
    failures.push('generated esm/modules/00-module-scenarios.mjs is stale');
  if (!bundle.includes('KVPV_MODULE_SCENARIOS'))
    failures.push('generated bundle does not expose KVPV_MODULE_SCENARIOS');

  for (const module of config.modules) {
    if (typeof module.global !== 'string' || !/^KVPV_[A-Z0-9_]+$/.test(module.global))
      failures.push('invalid global in module scenario: ' + JSON.stringify(module));
    else if (!bundle.includes(module.global))
      failures.push('bundle missing global: ' + module.global);
  }

  for (const scenario of config.scenarios) {
    const harness = makeHarness({ sceneRpc: true, inMission: scenario.scene === 'dungeon' });
    harness.boot();
    const sandbox = harness.sandbox;
    const guard = sandbox.KVPV_SCENE_ENTRY_GUARD;
    sandbox[scenario.global] = { status: () => resolveDeadlines(scenario.state) };
    const status = guard.status();
    const decision = guard.decision([2616, 1]);
    const denied = decision.allow === false;
    if (denied !== Boolean(scenario.expectDenied))
      failures.push(`${scenario.name}: expected denied=${Boolean(scenario.expectDenied)}, got ${denied} (${decision.reason})`);
    if (scenario.holdOwner && !status.holds.some(hold => hold.owner === scenario.holdOwner))
      failures.push(`${scenario.name}: missing hold owner ${scenario.holdOwner}`);
    const harnessErrors = harness.report().errors;
    if (harnessErrors.length) failures.push(`${scenario.name}: console errors ${harnessErrors.length}`);
    checks.push({
      name: scenario.name,
      scene: scenario.scene,
      allow: decision.allow,
      reason: decision.reason,
      holds: status.holds.map(hold => hold.owner)
    });
  }

  for (const module of config.modules.filter(item => item.autoHold === true)) {
    const harness = makeHarness({ sceneRpc: true, inMission: true });
    harness.boot();
    const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;
    const owner = 'check:' + module.global;
    const until = Date.now() + 60000;
    guard.sync(owner, { reason: 'done_waiting_cooldown', cooldownUntil: until });
    const held = guard.status().holds.some(hold => hold.owner === owner);
    if (!held) failures.push(`${module.global}: settled state did not create a hold`);
    guard.sync(owner, { reason: 'idle', cooldownUntil: 0 });
    const cleared = !guard.status().holds.some(hold => hold.owner === owner);
    if (!cleared) failures.push(`${module.global}: ready state did not clear the hold`);
    checks.push({ name: 'lifecycle:' + module.global, held, cleared });
  }

  return {
    ok: failures.length === 0,
    configVersion: config.version,
    modules: config.modules.length,
    scenarios: config.scenarios.length,
    checks,
    failures
  };
}

module.exports = { run, loadConfig, resolveDeadlines };

if (require.main === module) {
  const result = run();
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}
