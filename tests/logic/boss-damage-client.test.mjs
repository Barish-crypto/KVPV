/* Client-first boss/damage round: source pins for evidence-backed fixes.
 * Client ground truth: TH row[1]=dueAt; 7701/7702/7708 %HP finishers;
 * 7703/5613 defensive; Vô Hạn Đảo unlimited (blend 232001);
 * Tinh Thần strengthvalue>0 gate. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');

test('thCooldownLeft treats row[1] as dueAt, not lastCastAt', () => {
  const s = src('08-range-evidence.mjs');
  assert.match(s, /due>0&&dur>0\)last=Math\.max\(last,due-dur\)/);
  assert.doesNotMatch(s, /else if\(Number\.isFinite\(due\)&&due>0\)last=Math\.max\(last,due\)/);
});
test('companion: %HP finishers exempt from HP gate, defensive skills held at high HP', () => {
  const s = src('50-companion-combat.mjs');
  assert.match(s, /PCT_HP_FINISHER_IDS=new Set\(\[7701,7702,7708\]\)/);
  assert.match(s, /DEFENSIVE_HOLD_PCT=Object\.freeze\(\{7703:50,5613:70\}\)/);
  assert.match(s, /if\(defensiveHold\(id\)\)return 1000;/);
});
test('beast infinite: no local 3h entry gate, unACKed entry backoff 60s', () => {
  const s = src('23-beast-island.mjs');
  assert.doesNotMatch(s, /infinite_cycle_cooldown/);
  assert.match(s, /state\.entryAcked\?INFINITE_ENTRY_BACKOFF_MS:60000/);
});
test('guild boss: failed entry clears seen, bounded 2 retries', () => {
  const s = src('48-guild-boss.mjs');
  assert.match(s, /function failEntry\(p\)/);
  assert.match(s, /entryFails\?\.get\(d\.key\)\|\|0\)>=2/);
});
test('summon native-auto has pending deadline + ticket delta', () => {
  const s = src('24-summon-boss.mjs');
  assert.match(s, /pending=\{at:Date\.now\(\),entered:false,auto:true/);
  assert.match(s, /summon_auto_ticket_consumed_no_entry/);
});
test('boss-team: Tinh Than gate is strengthvalue>0, TTL before guild return', () => {
  const s = src('47-boss-team.mjs');
  assert.match(s, /return map===2371&&Number\(model\(\)\?\.strengthvalue\)>0;/);
  assert.ok(s.indexOf('PENDING_TTL_MS') < s.indexOf("S.reason='guild_boss_priority'"));
});
