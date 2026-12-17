import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('offline profit panel 96 explicit close, freeze heal wired',()=>{
 assert.match(read('esm/modules/22-confirm-popups.mjs'),/\[31,212,96\]/);
 assert.match(read('esm/modules/22-confirm-popups.mjs'),/offline_profit_panel_closed/);
 assert.match(read('esm/manifest.json'),/"93-freeze-heal\.js"/);
 assert.match(read('esm/index.mjs'),/__initialize138/);
 assert.match(read('esm/modules/93-freeze-heal.mjs'),/classification/);
});
test('perf/leak guards',()=>{
 assert.doesNotMatch(read('esm/modules/43-context-brain.mjs'),/decision!=='clear'/);
 assert.match(read('esm/modules/00-bot-manager.mjs'),/__KVPV_BUNDLE_BUILD/);
 assert.match(read('esm/modules/50-companion-combat.mjs'),/signalBound\.clear/);
 assert.match(read('edge-addon/background.js'),/tabs\.delete\(tabId\)/);
});
test('frontline no-touch reward guard',()=>{
 assert.match(read('esm/modules/01-red-dot-module.mjs'),/frontline_no_touch_reward/);
 assert.match(read('esm/modules/03-daily-core.mjs'),/frontlineRewardBlocked/);
});
