/* Lane 8 farm/boss/tower round 1 (2026-12-20), from client excavation:
 * - Thiên Quan re-entry counters only count a press that armed native entry
 * - Strongest-team findNearMonster is nearest-to-point: use character coords
 * - Beast-island status exposes server-written native autoEnter
 * - Empty farm bãi self re-anchors to the nearest live cluster
 * - waiting_revive is bounded (45s) with exit escalation, manual map kept
 *   node --test tests/logic/farm-lane8-round1.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const tq = read('esm/modules/11-auto-tianquan.mjs');
const farm = read('esm/modules/12-basic-outside.mjs');
const team = read('esm/modules/16-strongest-team.mjs');
const beast = read('esm/modules/23-beast-island.mjs');

test('tianquan map re-entry counters only increment on successful press', () => {
  assert.match(tq, /if\(gate&&pressStageAuto\(gate\.m,gate\.scene,'pressed','entry_pressed_from_stage_map',true\)\)\{\s*(?:\/\/[^\n]*\n\s*)*autoVuot\.mapEntries\+\+;/);
  assert.doesNotMatch(tq, /pressStageAuto\(gate\.m,gate\.scene,'pressed','entry_pressed_from_stage_map',true\);\s*autoVuot\.mapEntries\+\+;/);
});

test('strongest-team boss search is centred on the character, not origin', () => {
  assert.match(team, /const mePos=prop\(world\?\.getRole\?\.\(Number\(actor\)\),'position'\);/);
  assert.match(team, /findNearMonster\?\.\(Number\(mePos\?\.x\)\|\|0,Number\(mePos\?\.y\)\|\|0,Number\.MAX_VALUE,bossNode\.npcId\)/);
  assert.doesNotMatch(team, /findNearMonster\?\.\(0,0,/);
});

test('beast status exposes native autoEnter tri-state', () => {
  assert.match(beast, /nativeAutoEnter:model\(\)\?\.autoEnter===true\?true:model\(\)\?\.autoEnter===false\?false:null/);
});

test('empty farm bãi re-anchors to nearest live cluster after the wait', () => {
  assert.match(farm, /else if\(now-A\.emptySince>=AREA_EMPTY_REANCHOR_MS&&mobs\.length\)/);
  assert.match(farm, /A\.cx=nearest\.x;A\.cy=nearest\.y/);
  assert.match(farm, /A\.switches\+\+;A\.reason='reanchored_empty_spot';saveArea\(\);/);
  // Farm rest / daily yield still runs before rememberArea.
  assert.match(farm, /const farmYield=farmGate\(combat,now\);\s*if\(farmYield\)\{release\(\);S\.rapidPoll=false;S\.reason='farm_yield_'\+farmYield;return;\}\s*rememberArea\(combat\.target\);/);
});

test('waiting_revive is bounded with exit escalation in boss modules', () => {
  assert.match(team, /if\(time-S\.deadSince>=45000\)\{S\.deadSince=0;S\.phase='EXITING'/);
  assert.match(team, /note\('REVIVE-TIMEOUT-EXIT'\);S\.reason='revive_timeout_exit'/);
  assert.match(beast, /if\(now-S\.deadSince>=45000&&!S\.manualInside\)\{S\.deadSince=0;exit\('revive_timeout_exit'\);return;\}/);
  assert.match(beast, /waiting_native_revive_timeout/);
  // Dead-since resets once alive again in both modules.
  assert.match(team, /S\.deadSince=0;\n\s*if\(time-S\.lastAction>=4000\)/);
  assert.match(beast, /S\.deadSince=0;\n\s*if\(W\._Ba\?\._K_t\?\._Z7t\?\.ins\?\.gathering\)/);
});
