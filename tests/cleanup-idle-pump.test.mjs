import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const require = createRequire(import.meta.url);
const { readDesktopControls, writeModuleControls, profileValidationIssue, validateProfile } = require('../live/desktop-controls.cjs');

test('idle pump is 2 s and no report/party code came back', () => {
  const background = read('edge-addon/background.js');
  const core = read('live/core.cjs');
  assert.match(background, /PUMP_INTERVAL_MS=2000/);
  assert.ok(!background.includes('diagnostics'), 'background must not pump diagnostics');
  assert.ok(!background.includes('partyPeers'), 'background must not relay party peers');
  assert.match(core, /if\(desktopControls!==this\.lastControls\)/);
  assert.match(core, /Page\.setWebLifecycleState/);
  assert.match(core, /Emulation\.setIdleOverride/);
  assert.ok(!core.includes('setFocusEmulationEnabled'), 'focus emulation must stay removed');
  assert.ok(!core.includes('KVPV_EXECUTOR_REPORT'), 'probe must not rebuild the removed report');
  assert.ok(!core.includes('partyPeers'));
});

test('native connection tolerates profile bursts and silent hosts', () => {
  const background = read('edge-addon/background.js');
  const host = read('edge-addon/native/host.cjs');
  assert.ok(background.includes('PROFILE_PUMP_DEBOUNCE_MS=250'), 'profile updates must be coalesced');
  assert.ok(background.includes('function schedulePump'), 'pump must be scheduled, not fired per profile packet');
  assert.ok(background.includes("m.type==='heartbeat'"), 'extension must consume host heartbeats');
  assert.ok(background.includes('NATIVE_SILENT_MS=90000'), 'silent host must trigger a reconnect');
  assert.ok(background.includes('i+=4'), 'attachAll must batch CDP attaches');
  assert.ok(host.includes('heartbeatTimer=setInterval'), 'host must emit liveness heartbeats');
  assert.ok(host.includes('writeQueue'), 'bundle packets must be queued through stdout');
  assert.ok(host.includes("process.stdout.once('drain',done)"), 'queued writes must respect backpressure');
});

test('obsolete watcher launcher no longer points at deleted scripts', () => {
  const start = read('BAT_TU_CAP_NHAT.bat');
  const stop = read('TAT_TU_CAP_NHAT.bat');
  assert.ok(!start.includes('powershell.exe'), 'start bat must not launch the deleted watcher script');
  assert.ok(!stop.includes('powershell.exe'), 'stop bat must not launch the leftover watcher script');
  assert.ok(start.includes('CAI_DONG_BO_EDGE.bat'), 'start bat must point to the active sync method');
  assert.ok(start.includes('CAI_GITHUB_AUTO_SYNC.bat'), 'start bat must mention GitHub auto-sync');
  assert.ok(read('TU_CAP_NHAT.md').includes('Đã ngừng dùng'), 'old guide must be marked retired');
});

test('native host defaults every selectable module to on but honors saved off values', () => {
  const host = read('edge-addon/native/host.cjs');
  const helper = read('live/module-dashboard.cjs');
  assert.ok(helper.includes('profile?.modules?.[file] !== false'), 'only an explicit false may disable a module');
  assert.ok(host.includes('forceAllModules(require(file).readDesktopControls(root),root)'), 'saved profile must pass through the forcing helper');
  assert.ok(helper.includes("'force-all-modules'"), 'forced profile must get a stable distinct revision');
  assert.match(host, /if\(forcedProfilesCache&&forcedProfilesKey===key\)return forcedProfilesCache/, 'unchanged profiles must not be re-parsed every relay tick');
  assert.match(host, /selectableOrderCache/, 'module catalog must be memoized between ticks');
  assert.match(host, /emitProfiles\(profiles,key\)/, 'a changed profile must reuse its computed key');
  assert.match(read('edge-addon/native/protocol.cjs'), /sha256=p\.sha256\|\|/, 'artifact hash must not be recomputed per emission');
  assert.match(read('live/verify.cjs'), /cached\(root,digest\)/, 'build cache must reuse the source digest');
});

test('focus module and focus emulation are fully removed', () => {
  for (const name of [
    'esm/modules/04-engine.mjs',
    'esm/api.mjs',
    'esm/index.mjs',
    'esm/manifest.json',
    'src/04-engine.js',
    'live/core.cjs',
    'edge-addon/core.js'
  ]) {
    const source = read(name);
    assert.ok(!source.includes('KVPV_FOCUS922'), name + ' still exposes KVPV_FOCUS922');
    assert.ok(!source.includes('[KVPV FOCUS]'), name + ' still logs [KVPV FOCUS]');
    assert.ok(!source.includes('setFocusEmulationEnabled'), name + ' still spoofs focus via CDP');
  }
  const manifest = JSON.parse(read('esm/manifest.json'));
  assert.ok(!JSON.stringify(manifest).includes('FOCUS922'));
  assert.ok(!read('KVPV_V1_FULL.js').includes('KVPV_FOCUS922'), 'bundle must not boot the focus module');
});

test('idle hook re-arm timers use the one-second floor', () => {
  const moveVisual = read('esm/modules/82-move-visual99.mjs');
  assert.match(moveVisual, /schedule\(tick,1000\)/);
  assert.match(moveVisual, /pollMs:1000/);
  assert.ok(!moveVisual.includes('schedule(tick,1)'), 'movement visual must not poll every 1 ms');
  assert.match(moveVisual, /S\.excludedState=excluded\(\)/, 'move visual wrapper must cache excluded state');
  assert.match(moveVisual, /configure\(config/);


  const combatVisual = read('esm/modules/00-skill-async-observer.mjs');
  assert.match(combatVisual, /syncVisualHook\(\);sampleVisualGovernor\(\);\},100\)/);
  assert.ok(!combatVisual.includes('schedule(syncVisualHook,16)'));

  const soulStone = read('esm/modules/40-soul-stone-fast.mjs');
  assert.match(soulStone, /setInterval\)\(tick,1000\)/);
  assert.match(soulStone, /pollMs:1000/);

  const boost = read('esm/modules/10-experimental-boost.mjs');
  assert.match(boost, /movementSyncMs:1000/);

  const quickUse = read('esm/modules/21-quick-use.mjs');
  assert.match(quickUse, /setInterval\)\(tick,1000\)/);
  assert.match(quickUse, /pollMs:1000/);
});

test('non-skill runtime sources have no recurring sub-second poll intervals', () => {
  const fastSkillFiles = new Set([
    '00-skill-async-observer.mjs', '00-skill-pacing.mjs', '04-engine.mjs', '07-tuyet-hoc.mjs', '08-range-evidence.mjs',
    '09-boss-unified.mjs', '09-combat-engine.mjs', '09-modes.mjs', '09-range-keeper310.mjs',
    '09-tq-ma-than.mjs', '11-auto-tianquan.mjs', '12-basic-outside.mjs', '13-transform-skills.mjs',
    '23-beast-island.mjs', '50-companion-combat.mjs', '71-kiem-khieu-basic.mjs',
    '76-trutien-pvp.mjs', '77-strongest-team-pvp.mjs', '78-tula-pvp.mjs', '79-mathan-rage.mjs',
    '80-tienma-quyetchien-pvp.mjs', '81-tranh-ba-tu-phuong-pvp.mjs', '84-basic310-universal.mjs',
    '85-le-hoi-khu-thu-boss.mjs', '86-dinh-cao-basic-combo.mjs'
  ]);
  const files = fs.readdirSync(path.join(root, 'esm/modules'))
    .filter(name => name.endsWith('.mjs') && !fastSkillFiles.has(name))
    .map(name => 'esm/modules/' + name);
  files.push(
    'src/07-skill-system.js',
    'KVPV_BOSS_AP_SAT_THU.js',
    'KVPV_BOSS_AP_SAT_TRUC_TIEP.js',
    'KVPV_BOSS_RANGE0_SKILL_NATIVE.js',
    'KVPV_BOSS_RANGE0_TU_DONG_NATIVE.js',
    'KVPV_DOC_BOSS_TRUOC_KHI_DANH.js',
    'KVPV_THU_BOSS_1_HP_3S.js',
    'KVPV_THU_CONFIG_BOSS_15S.js',
    'KVPV_THU_HP_BOSS_5S.js',
    'android/loader.js'
  );
  const intervalCall = /\b(?:setInterval|schedule|set\.call)\s*\([^\n]{0,180}?,\s*(?:[1-9]|[1-9][0-9]|[1-9][0-9]{2})\s*\)/;
  const intervalField = /\b(?:pollMs|scanMs|intervalMs|checkMs|backgroundGapMs|watchMs|movementSyncMs|companionScanMs|bagScanMs)\s*[:=]\s*(?:[1-9]|[1-9][0-9]|[1-9][0-9]{2})\b/;
  for (const name of files) {
    const source = read(name);
    assert.ok(!intervalCall.test(source), name + ' still arms a recurring timer below 1000ms');
    assert.ok(!intervalField.test(source), name + ' still declares a sub-second poll field');
  }
});

test('desktop profile reads are cached but a real write is visible immediately', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-controls-cache-'));
  const actor = '10158939833447';
  const initialRevision = 'a'.repeat(32);
  try {
    const dir = path.join(tmp, '.kvpv-live');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'desktop-controls.json'), JSON.stringify({
      schema: 1,
      actors: { [actor]: { revision: initialRevision, modules: {} } }
    }), 'utf8');

    const first = readDesktopControls(tmp);
    assert.equal(first.length, 1);
    assert.equal(first[0].revision, initialRevision);
    assert.equal(readDesktopControls(tmp), first, 'unchanged file must reuse the validated projection');

    const written = writeModuleControls(tmp, actor, {}, undefined, undefined, undefined);
    assert.notEqual(written.revision, initialRevision);
    const second = readDesktopControls(tmp);
    assert.equal(second[0].revision, written.revision, 'writeModuleControls must invalidate the cache');
    assert.equal(readDesktopControls(tmp), second, 'the new projection is cached again');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('companionRole is explicit and validated in desktop profiles', () => {
  const revision = 'd'.repeat(32);
  assert.equal(profileValidationIssue({ revision, companionRole: 'clone' }), null);
  assert.equal(profileValidationIssue({ revision, companionRole: 'main' }), null);
  assert.equal(profileValidationIssue({ revision, companionRole: 'fallback' }), 'invalid companionRole');
  assert.equal(validateProfile({ revision, companionRole: 'clone' }).companionRole, 'clone');
});
