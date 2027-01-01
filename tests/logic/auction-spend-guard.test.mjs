/* Auction hard block + KNB/Tien Ngoc decrease watchdog.
 * Live 2026-12-17 12:50: auction panel auto-opened hands-off, leading
 * bid 100, HUD first currency 105->5. Client: fc445, panels 903/904/905,
 * red dots 454/455, RPC Tqju [item,price,0 bid|1 raise|2 buyout].
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const mod = n => fs.readFileSync(path.join(ROOT, 'esm/modules/' + n), 'utf8');

test('auction panels/feature/RPC hard-blocked centrally in 02-scene', () => {
  const s = mod('02-scene.mjs');
  assert.match(s, /AUCTION_PANELS=new Set\(\[903,904,905\]\)/);
  assert.match(s, /AUCTION_RPC=new Set\(\['Tqju','TAQV','TWeg'\]\)/);
  assert.match(s, /auction_panel_blocked/);
  assert.match(s, /auction_feature_blocked/);
  assert.match(s, /auction_rpc_blocked/);
  assert.match(s, /Number\(id\)===445/);
  // open + openByActionId + net send all wrapped; already-open closed in poll
  assert.match(s, /wrapNative\(manager,'open'/);
  assert.match(s, /auctionVerdict\('feature',args\[0\]\)/);
  assert.match(s, /wrapNative\(net,'send'/);
  assert.match(s, /closeAuctionPanels\(\);\s*\n\s*checkSpendWatchdog\(\);/);
  assert.match(s, /kind:'auction\.blocked'/);
});

test('auction red dots/objective/confirm paths excluded', () => {
  const r = mod('01-red-dot-module.mjs');
  assert.match(r, /\['KNB-or-ticket', \[[^\]]*454,455/);
  assert.doesNotMatch(r, /\['navigation-only', \[[^\]]*\b455\b/);
  assert.match(r, /auction_objective_fc_445/);
  // 04-engine removed; the fc445 objective block lives only in 01 (above).
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  assert.match(mod('44-red-navigator.mjs'), /auction_red_dot_blocked/);
  assert.match(mod('22-confirm-popups.mjs'), /id===903\|\|id===904\|\|id===905/);
});

test('spend watchdog halts automation on unexplained decrease', () => {
  const s = mod('02-scene.mjs');
  assert.match(s, /90140001/); // ingot / Nguyen Bao
  assert.match(s, /curXjNum/); // Tien Ngoc (HUD first currency 105->5)
  assert.match(s, /W\.__KVPV_UNIVERSAL_HALTED=true/);
  assert.match(s, /kind:'spend\.halt'/);
  assert.match(s, /unexplained_'\+key\+'_decrease/);
  // explained drops do not halt: manual UI + dragon alt cheer cap 2000
  assert.match(s, /manual_ui_recent/);
  assert.match(s, /dragon_alt_cheer_cap/);
  assert.match(s, /cheerAllowed\+drop>2000/);
  assert.match(mod('00-bot-manager.mjs'), /'spend\.halt'/);
  // manual bids by Abigail must not halt: trusted-input window
  assert.match(s, /auction_manual_trusted_input/);
  assert.match(s, /__KVPV_LAST_TRUSTED_INPUT_AT/);
  assert.match(mod('01-parallel-actions.mjs'), /__KVPV_LAST_TRUSTED_INPUT_AT = now/);
});
