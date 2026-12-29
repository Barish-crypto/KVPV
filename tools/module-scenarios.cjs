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

  // The generated module embeds the config as compact JSON (single line).
  if (!generated.includes(JSON.stringify(config)))
    failures.push('generated esm/modules/00-module-scenarios.mjs is stale');
  if (!bundle.includes('KVPV_MODULE_SCENARIOS'))
    failures.push('generated bundle does not expose KVPV_MODULE_SCENARIOS');

  for (const module of config.modules) {
    if (typeof module.global !== 'string' || !/^KVPV_[A-Z0-9_]+$/.test(module.global))
      failures.push('invalid global in module scenario: ' + JSON.stringify(module));
    else if (!bundle.includes(module.global))
      failures.push('bundle missing global: ' + module.global);
  }

  // Gameplay guards were removed by the user on 2026-12-29 (commit 3da914a3):
  // the no-touch guard stays disabled (installed:false), map 2301 is no longer
  // denied (reason guard_disabled) and exit() sends rqEtScene(0,1) regardless
  // of mission. The entry-quota ledger is the only active scene-entry layer.
  // Pin that new contract so a silent guard revival is caught.
  for (const scenario of config.scenarios) {
    const harness = makeHarness({ sceneRpc: true, inMission: scenario.scene === 'dungeon' });
    harness.boot();
    const sandbox = harness.sandbox;
    const guard = sandbox.KVPV_SCENE_ENTRY_GUARD;
    sandbox[scenario.global] = { status: () => resolveDeadlines(scenario.state) };
    const status = guard.status();
    const decision = guard.decision([2616, 1]);
    if (status.installed !== false)
      failures.push(`${scenario.name}: no-touch guard must stay disabled (installed:${status.installed})`);
    if (sandbox.KVPV_ENTRY_LEDGER?.installed?.() !== true)
      failures.push(`${scenario.name}: entry ledger must be installed`);
    if (decision.allow !== true)
      failures.push(`${scenario.name}: ordinary scene changes must stay allowed (${decision.reason})`);
    const noTouch = sandbox.KVPV_NO_TOUCH_SCENE?.check?.(2301);
    if (noTouch?.blocked !== false || noTouch?.reason !== 'guard_disabled')
      failures.push(`${scenario.name}: no-touch map 2301 must stay unguarded (${JSON.stringify(noTouch)})`);
    if (status.locked || status.holds.length)
      failures.push(`${scenario.name}: scene guard must not hold the map`);
    const calls = sandbox.__KVPV_HARNESS_SCENE_CALLS || [];
    calls.length = 0;
    const out = guard.exit(scenario.name);
    if (out.ok !== true || out.reason !== scenario.name)
      failures.push(`${scenario.name}: exit must send (${out.reason})`);
    if (calls.length !== 1 || calls[0][0] !== 0 || calls[0][1] !== 1)
      failures.push(`${scenario.name}: exit must send exactly one rqEtScene(0,1), got ${JSON.stringify(calls)}`);
    const harnessErrors = harness.report().errors;
    if (harnessErrors.length) failures.push(`${scenario.name}: console errors ${harnessErrors.length}`);
    checks.push({
      name: scenario.name,
      scene: scenario.scene,
      allow: decision.allow,
      reason: decision.reason,
      exit: out,
      sends: calls.length
    });
  }

  // sync() used to be checked once per module with autoHold:true, and no module
  // declares that flag any more, so the loop ran zero times and proved nothing.
  // The holds feature is gone, so assert the replacement directly: sync() must
  // be inert for any owner and any cooldown.
  {
    const harness = makeHarness({ sceneRpc: true, inMission: true });
    harness.boot();
    const guard = harness.sandbox.KVPV_SCENE_ENTRY_GUARD;
    const owner = 'check:scene_guard_stub';
    const until = Date.now() + 60000;
    guard.sync(owner, { reason: 'done_waiting_cooldown', cooldownUntil: until });
    const held = guard.status().holds.some(hold => hold.owner === owner);
    if (held) failures.push('scene guard: settled state must not create a scene hold');
    guard.sync(owner, { reason: 'idle', cooldownUntil: 0 });
    const cleared = !guard.status().holds.some(hold => hold.owner === owner);
    if (!cleared) failures.push('scene guard: ready state left a scene hold');
    checks.push({ name: 'lifecycle:scene_guard_stub', held, cleared });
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
    ['clock:21:59', vnAt(21, 59), evening],
    ['clock:22:00', vnAt(22, 0), closed]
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
  // is a text property. Do not blacklist the old ":30" values: a copy could drift
  // to any other wrong number (m < 740 passes a blacklist but is just as broken),
  // and the fallbacks must stay — with per-module toggles a profile can run
  // 04-engine without 03-daily-core, and then 04's own body is the only clock.
  // Instead take the windows from 03 and require every other copy to match.
  const readModule = name => fs.readFileSync(path.join(rootDir, 'esm', 'modules', name), 'utf8');
  const windowPairs = (text, marker) => {
    // Take the first line that actually carries a (start, end) pair, not merely
    // the first line containing the marker. Decoy lines already exist in the
    // sources — `c.territory:!!c.frontline` in 03/04, the delegate branch in 01 —
    // so a plain `.find(includes)` only hit the right line because of line order.
    // Move a block down the file and the check would start reading the decoy.
    for (const line of text.split('\n')) {
      if (!line.includes(marker)) continue;
      const found = [];
      // Keep the slot literal next to its range. Comparing bare numbers lets a
      // label swap through: `720-745` -> '2130' keeps every number identical
      // while the handler would exit at the wrong hour.
      const re = /(?:m|minute) >= (\d+) && (?:m|minute) < (\d+)(?:\s*\?\s*'([^']*)')?/g;
      let hit;
      while ((hit = re.exec(line))) found.push({ span: `${hit[1]}-${hit[2]}`, label: hit[3] || '' });
      if (found.length) return found;
    }
    return null;
  };
  const spansOf = pairs => pairs.map(item => item.span).join(',');
  // 03/04 spell the slot as a time ('12:00'), 01 as an id ('1200'). Normalise the
  // colon so the label can be compared across all three instead of only by range.
  const labelled = pairs => pairs.map(item => `${item.span}:${item.label.replace(/:/g, '')}`).join(',');
  const ownerText = readModule('03-daily-core.mjs');
  const ownerFrontline = windowPairs(ownerText, 'frontline:');
  const ownerTerritory = windowPairs(ownerText, 'territory:');
  const ownerLdTeam = windowPairs(ownerText, 'ldTeam:');
  // Every owner window needs its own guard. Without it a renamed key makes
  // windowPairs return null, sameWindow skips the comparison and the check goes
  // green while testing nothing — the exact failure this round was about.
  if (!ownerFrontline || ownerFrontline.length !== 2)
    failures.push('03-daily-core.mjs: front-line window table not recognised');
  if (!ownerTerritory || ownerTerritory.length !== 1)
    failures.push('03-daily-core.mjs: territory window not recognised');
  if (!ownerLdTeam || ownerLdTeam.length !== 1)
    failures.push('03-daily-core.mjs: ldTeam window not recognised');
  const sameWindow = (file, marker, expected, label, strict) => {
    const found = windowPairs(readModule(file), marker);
    // 04-engine no longer carries a private copy of the windows (single source
    // is 03-daily-core, 2026-12-29): missing marker there is the desired state.
    if ((!found || !found.length) && file === '04-engine.mjs') return;
    // An empty result is not "no difference": it means the marker moved and this
    // assertion no longer compares anything.
    if (!found || !found.length) {
      failures.push(`${file}: ${label} marker not found, comparison would be vacuous`);
      return;
    }
    if (!expected || !expected.length) return;
    const got = strict ? labelled(found) : spansOf(found);
    const want = strict ? labelled(expected) : spansOf(expected);
    if (got !== want) failures.push(`${file}: ${label} ${got} differs from 03 (${want})`);
  };
  // 01 keeps its own handler clock and names the variable `minute`; its slot ids
  // are normalised by labelled(), so the comparison is still label-aware.
  sameWindow('01-red-dot-module.mjs', "'1200'", ownerFrontline, 'front-line window', true);
  // 04 mirrors 03 field for field, so compare the labels too.
  sameWindow('04-engine.mjs', 'frontline:', ownerFrontline, 'front-line window', true);
  sameWindow('04-engine.mjs', 'territory:', ownerTerritory, 'territory window', true);
  sameWindow('04-engine.mjs', 'ldTeam:', ownerLdTeam, 'ldTeam window', true);
  // The same window is spelled out a second time as a slot string in the event
  // catalog, and 04 keeps a literal copy of that catalog for profiles that run
  // the engine without 03. It had already drifted to the old '12:00-12:30',
  // which is the value that swallowed the team gap in the first place, so the
  // fallback would have recreated the bug on its own. Compare the slot list.
  const slotList = (text, key) => {
    for (const line of text.split('\n')) {
      if (!line.includes(`key:'${key}'`)) continue;
      const hit = /slots:\[([^\]]*)\]/.exec(line);
      if (hit) return hit[1].replace(/['\s]/g, '');
    }
    return null;
  };
  for (const key of ['tientuyen', 'lanhdia']) {
    const want = slotList(ownerText, key);
    if (!want) {
      failures.push(`03-daily-core.mjs: ${key} slot list not recognised`);
      continue;
    }
    const got = slotList(readModule('04-engine.mjs'), key);
    // 04 delegates the event catalog to 03; no private slot list is expected.
    if (!got) continue;
    if (got !== want) failures.push(`04-engine.mjs: ${key} slots ${got} differs from 03 (${want})`);
  }
  for (const [file, delegate] of [
    ['04-engine.mjs', /window\.KVPV_DAILY\?\.vnTime/],
    ['01-red-dot-module.mjs', /__getKVPV3\(\)\?\.vnTime/]
  ]) {
    const text = readModule(file);
    if (/frontline:/.test(text) && /territory:/.test(text) && !/ldTeam:/.test(text))
      failures.push(`${file}: carries a private front-line window but no ldTeam`);
    if (/frontline:/.test(text) && /territory:/.test(text) && !delegate.test(text))
      failures.push(`${file}: private front-line window without delegating to 03.vnTime`);
  }

  // The frozen-stage escape needs both halves of the contract: the watcher that
  // proves an exit was ignored, and the recovery it hands the tab to. Pin them
  // together, and pin the trap that made the first attempt wrong: reloading the
  // game frame (this code runs inside kvpv-tjqy-center) drops both accounts to
  // auth.choingay.vn, so the recovery must go through the native relogin.
  {
    const modes = readModule('09-modes.mjs');
    const scene = readModule('02-scene.mjs');
    if (!/FAR_STAGE_EXIT_MAX_IGNORED/.test(modes))
      failures.push('09-modes.mjs: verified-ignored exits are not bounded');
    if (!/(KVPV_SCENE_ENTRY_GUARD|sceneEntryGuard\(\))?\?\.recover\?\./.test(modes))
      failures.push('09-modes.mjs: stalled stage does not ask for a scene recovery');
    if (!/recover:recoverStalledScene/.test(scene))
      failures.push('02-scene.mjs: scene guard does not expose the stall recovery');
    if (!/reloginHandler/.test(scene))
      failures.push('02-scene.mjs: stall recovery must use the native relogin');
    if (/location\.reload/.test(scene))
      failures.push('02-scene.mjs: stall recovery must not reload the game frame (drops to auth)');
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
