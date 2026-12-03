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
    if (decision.allow !== true)
      failures.push(`${scenario.name}: scene changes must stay allowed (${decision.reason})`);
    if (status.locked || status.holds.length)
      failures.push(`${scenario.name}: scene guard must not hold the map`);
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
    if (held) failures.push(`${module.global}: settled state must not create a scene hold`);
    guard.sync(owner, { reason: 'idle', cooldownUntil: 0 });
    const cleared = !guard.status().holds.some(hold => hold.owner === owner);
    if (!cleared) failures.push(`${module.global}: ready state left a scene hold`);
    checks.push({ name: 'lifecycle:' + module.global, held, cleared });
  }

  // The event window table lives in 03-daily-core and is the single source every
  // scheduler reads. It used to be copied into 04-engine and 01-red-dot as well,
  // and #47 only reached one of the three copies: the front-line job kept running
  // to 12:30 and the red-dot exit never fired in the 12:25-12:30 gap that exists
  // so the Lanh Dia team can be built. Pin every boundary here. The harness stubs
  // Date, so vnTime() is deterministic for a given startMs (VN = UTC+7).
  const vnAt = (hour, minute) => Date.UTC(2026, 11, 3, hour - 7, minute, 0);
  const open = { frontline: '12:00', ldTeam: false, territory: false };
  const evening = { frontline: '21:30', ldTeam: false, territory: false };
  const closed = { frontline: null, ldTeam: false, territory: false };
  const teamGap = { frontline: null, ldTeam: true, territory: false };
  const lanhDia = { frontline: null, ldTeam: false, territory: true };
  const clockCases = [
    ['clock:11:59', vnAt(11, 59), closed],
    ['clock:12:00', vnAt(12, 0), open],
    ['clock:12:24', vnAt(12, 24), open],
    ['clock:12:25', vnAt(12, 25), teamGap],
    ['clock:12:29', vnAt(12, 29), teamGap],
    ['clock:12:30', vnAt(12, 30), lanhDia],
    ['clock:12:44', vnAt(12, 44), lanhDia],
    ['clock:12:45', vnAt(12, 45), closed],
    ['clock:21:29', vnAt(21, 29), closed],
    ['clock:21:30', vnAt(21, 30), evening],
    ['clock:21:54', vnAt(21, 54), evening],
    ['clock:21:55', vnAt(21, 55), closed]
  ];
  for (const [name, at, expect] of clockCases) {
    const harness = makeHarness({ startMs: at });
    harness.boot();
    const clock = harness.sandbox.KVPV_DAILY?.vnTime?.() || {};
    const got = {
      frontline: clock.frontline ?? null,
      ldTeam: clock.ldTeam === true,
      territory: clock.territory === true
    };
    const wrong = Object.keys(expect).filter(key => got[key] !== expect[key]);
    if (wrong.length)
      failures.push(`${name}: ` + wrong.map(key => `${key}=${JSON.stringify(got[key])} expected ${JSON.stringify(expect[key])}`).join(', '));
    checks.push({ name, ...got });
  }

  // vnTime() of 04-engine is not exported, so the delegation cannot be observed
  // through the harness — but the failure mode is a stale private copy, and that
  // is a text property. Refuse the old :30 boundaries anywhere in the sources,
  // and refuse a private window table that forgot ldTeam: a copy without it
  // silently disables the 12:25-12:30 team gap for every consumer of that copy,
  // which is how #47 lost its effect in the first place.
  const staleBounds = [
    /frontline:\s*m >= 720 && m < 750/,
    /frontline:\s*m >= 1290 && m < 1320/,
    /minute >= 720 && minute < 750/,
    /minute >= 1290 && minute < 1320/
  ];
  for (const file of ['01-red-dot-module.mjs', '03-daily-core.mjs', '04-engine.mjs']) {
    const text = fs.readFileSync(path.join(rootDir, 'esm', 'modules', file), 'utf8');
    for (const pattern of staleBounds)
      if (pattern.test(text)) failures.push(`${file}: front-line window still ends at :30 (${pattern})`);
    // Only a real window table (frontline + territory together) owes ldTeam;
    // 01 also has `frontline:` as its handler state object and owes nothing.
    if (/frontline:/.test(text) && /territory:/.test(text) && !/ldTeam:/.test(text))
      failures.push(`${file}: carries a private front-line window but no ldTeam`);
    // 03 is the owner; every other window table must read it instead of standing
    // alone, otherwise the next rule change lands in one copy again. A generic
    // ".vnTime" test cannot tell delegation from a private copy — 04 is 46k lines
    // and mentions vnTime all over — so require the actual delegate call.
    const delegate = {
      '01-red-dot-module.mjs': /__getKVPV3\(\)\?\.vnTime/,
      '04-engine.mjs': /window\.KVPV_DAILY\?\.vnTime/
    }[file];
    if (delegate && /frontline:/.test(text) && /territory:/.test(text) && !delegate.test(text))
      failures.push(`${file}: private front-line window without delegating to 03.vnTime`);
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
