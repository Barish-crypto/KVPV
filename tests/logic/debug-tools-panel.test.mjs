/* Debug tools (Abigail 2026-12-24): Eruda + Chii in the Module panel,
 * default OFF, bulk on/off must not touch it, nothing loads until toggled. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = fs.readFileSync(path.join(ROOT, 'esm/modules/43-context-brain.mjs'), 'utf8');

test('debug tools default off, no autostart', () => {
  assert.match(src, /const debugState=\{enabled:false/);
  assert.ok(!/debugStart\(\)\s*;/.test(src.replace('async function debugStart()', '')),
    'debugStart must only run from the panel toggle');
});

test('eruda pinned, chii url configurable with localhost default', () => {
  assert.match(src, /eruda@3\.4\.3\/eruda\.js/);
  assert.match(src, /kvpv_debug_chii_url/);
  assert.match(src, /127\.0\.0\.1:8080\/target\.js/);
});

test('bulk toggle skips debug; panel DOM removed (dashboard only)', () => {
  assert.match(src, /const modulePanelBulkRows=\(\)=>modulePanelList\(\)\.filter\(m=>m\.name!=='KVPV_DEBUG_TOOLS'\);/);
  // Panel DOM deleted 2027-01-01 ("chỉ cập nhật qua dashboard"): no
  // per-row checkbox rendering remains in 43.
  assert.match(src, /Panel DOM XÓA/);
  assert.ok(!src.includes('modulePanelRowChecked'), 'row checkbox renderer removed with panel DOM');
});

test('bulk toggle API remains for dashboard; no Bật-tất-cả checkbox', () => {
  assert.match(src, /function modulePanelBulkToggle\(on\)\{/);
  assert.match(src, /bulk:modulePanelBulkToggle/);
  assert.ok(!src.includes("allText.textContent='Bật tất cả module'"),
    'bulk checkbox removed with panel DOM');
});

test('debug api exposed with start/stop/status/configure', () => {
  assert.match(src, /W\.KVPV_DEBUG_TOOLS=Object\.freeze\(\{start:debugStart,stop:debugStop/);
  assert.match(src, /status:debugStatus,configure:debugConfigure/);
});

test('eruda and chii load in parallel with timeout, stop race guarded', () => {
  assert.match(src, /Promise\.all\(\[debugLoadEruda\(gen\),debugLoadChii\(gen\)\]\)/);
  assert.match(src, /load_timeout:/);
  assert.match(src, /off_reload_to_close/);
});

test('configure reloads chii while enabled; panel url input removed', () => {
  assert.ok(!src.includes('Chii target.js URL'), 'panel chii-url input removed with panel DOM');
  assert.match(src, /if\(opts\?\.chiiUrl&&debugState\.enabled\)debugLoadChii\(debugGen\)/);
});

test('chii target code loads from https cdn, ws server via ChiiServerUrl', () => {
  // Live 2026-12-25: HTTPS game page blocks http://127.0.0.1/target.js
  // script (CSP/private-network); Eruda HTTPS CDN passes. Target code
  // must come from jsDelivr, server URL passed via window.ChiiServerUrl.
  assert.match(src, /cdn\.jsdelivr\.net\/npm\/chii@1\.15\.5\/public\/target\.js/);
  assert.match(src, /W\.ChiiServerUrl=debugChiiServerUrl\(\)/);
  assert.match(src, /blocked_or_timeout/);
});

test('chii ws relays through extension, status only connected when socket opens', () => {
  // Live 2026-12-25 round 2: code loaded, panel said on, Chii page
  // still 0 Target — Chrome Local Network Access blocks the HTTPS page
  // opening ws://127.0.0.1. Loopback sockets must shim through the
  // extension relay, and status must not claim connected before the
  // real socket opens.
  assert.match(src, /__kvpvChiiRelay/);
  assert.match(src, /debugRelayProbe/);
  assert.match(src, /connected_relay/);
  assert.match(src, /code_loaded_ws_connecting/);
  assert.match(src, /code_loaded_ws_unverified/);
  assert.match(src, /ws_failed/);
  assert.ok(!/chii='on_check_target_list'/.test(src), 'no fake-on status');
  const relay = fs.readFileSync(path.join(ROOT, 'edge-addon/chii-relay.js'), 'utf8');
  assert.match(relay, /kvpv-chii-relay/);
  const bg = fs.readFileSync(path.join(ROOT, 'edge-addon/background.js'), 'utf8');
  assert.match(bg, /onConnect\.addListener/);
  assert.match(bg, /relay_loopback_only/);
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'edge-addon/manifest.json'), 'utf8'));
  assert.deepEqual(manifest.host_permissions, ['http://127.0.0.1/*', 'http://localhost/*']);
  assert.equal(manifest.content_scripts[0].js[0], 'chii-relay.js');
  assert.match(manifest.content_scripts[0].matches[0], /play\.choingay\.vn\/1046/);
  // Live 2026-12-25 round 4: bundle/panel run in the game iframe
  // (kvpv-tjqy-center.choingay.vn/client/main, seen in the target ws
  // url= param), relay only matched the top frame, ping never met it,
  // target opened ws://127.0.0.1 direct and LNA blocked it.
  assert.ok(manifest.content_scripts[0].matches.some(m => /kvpv-tjqy-center\.choingay\.vn/.test(m)),
    'relay must match the game iframe origin');
  assert.equal(manifest.content_scripts[0].all_frames, true);
  assert.match(bg, /kvpv-tjqy-center\.choingay\.vn/);
});

test('extension stamp covers chii-relay, unverified hint names git pull + chrome://extensions', () => {
  // Live 2026-12-25 round 3: relay file missing from EXTENSION_FILES meant
  // a relay-only change would never trigger extension self-reload, and the
  // panel hint did not name git pull / new-permission check.
  const ops = fs.readFileSync(path.join(ROOT, 'live/ops-state.cjs'), 'utf8');
  assert.match(ops, /'edge-addon\/chii-relay\.js'/);
  // The panel hint naming git pull / chrome://extensions was removed
  // with the panel DOM (2027-01-01); no stale hint text remains in 43.
  assert.ok(!src.includes('git pull trong thư mục repo extension'), 'panel hint removed');
  assert.ok(!src.includes('chrome://extensions'), 'panel hint removed');
});

test('chii relay transport is CustomEvent, never postMessage echo loop', () => {
  // Live 2026-12-25 round 5: game iframe logs every postMessage
  // ("收到数据2：" + payload); relay frames became console entries,
  // Chii captured and re-sent them through the relay, game logged
  // again — 3605 frames/7.7MB in 1.26s, 116712 console messages,
  // zero real log lines. Transport must be DOM CustomEvents (shared
  // DOM crosses isolated world, game message listener never sees it)
  // and the shim must drop console frames mentioning the relay.
  assert.match(src, /kvpv-chii-relay-page/);
  assert.match(src, /kvpv-chii-relay-ext/);
  assert.match(src, /frame\.includes\(DEBUG_RELAY_TAG\)/);
  assert.ok(!/W\.postMessage\(\{\[DEBUG_RELAY_TAG\]/.test(src),
    'page side must not postMessage relay frames');
  const relay = fs.readFileSync(path.join(ROOT, 'edge-addon/chii-relay.js'), 'utf8');
  assert.match(relay, /document\.addEventListener\(PAGE_EVT/);
  assert.match(relay, /new CustomEvent\(EXT_EVT/);
  assert.ok(!/window\.postMessage\(/.test(relay),
    'content script must not postMessage relay frames');
  assert.ok(!/console\.log/.test(relay), 'relay must never log frames');
});

test('console log spam floors: CONTEXT/ATTR/FAST/V7 throttled, ring n/a outside far-ring', () => {
  // Live 2026-12-25 11:06 via Chii: ~1 message/s (13->101 in a minute)
  // from CONTEXT signature churn, ATTR distinct keys, FAST status polls
  // and Auto Daily start/stop alternation. Ring goal null on generic
  // boss map 2101 is by design, not missing data.
  assert.match(src, /logMs:60000,minLogMs:20000/);
  assert.match(src, /n\/a \(ngoài far-ring\)/);
  assert.match(src, /ring\.goalReason!=='not_far_ring_scope'/);
  const bm = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(bm, /attrLogSeen\.get\('__last'\)/);
  // FAST926 log throttle lived in 04-engine, now removed entirely.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  const mods = fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(f => f.endsWith('.mjs'));
  assert.ok(!mods.some(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8')
    .includes('__KVPV_FAST926_LOG_KEY')), 'FAST926 log key removed with 04');
  // Daily V7 log throttle moved to 03 (single source).
  const daily = fs.readFileSync(path.join(ROOT, 'esm/modules/03-daily-core.mjs'), 'utf8');
  assert.match(daily, /logSeenAt\.get\(msg\)/);
  const comp = fs.readFileSync(path.join(ROOT, 'esm/modules/50-companion-combat.mjs'), 'utf8');
  assert.match(comp, /than_thu_no_77xx_rows_in_player_selector/);
});

test('death unconfirmed transient + console.table guard pins', () => {
  const basic = fs.readFileSync(new URL('../../esm/modules/84-basic310-universal.mjs', import.meta.url), 'utf8');
  // Death detection removed 2026-12-31 ("đừng có nhận diện player
  // chết"): no death_unconfirmed gate remains in basic310.
  assert.match(basic, /no death detection/);
  assert.ok(!/death_unconfirmed/.test(basic.replace('no dead/death_unconfirmed stop-cast gate', '')),
    'death_unconfirmed gate removed');
  assert.ok(!basic.includes('deadFlag&&hpZero'), 'dead-flag gate removed');
  const mgr = fs.readFileSync(new URL('../../esm/modules/00-bot-manager.mjs', import.meta.url), 'utf8');
  assert.match(mgr, /__KVPV_TABLE_GUARD/);
  assert.match(mgr, /attrLogSeen\.get\('__last'\)\|\|0\)>=10000/);
});
