/* Client-first audit + module order + no-touch blacklist + Tiên Phủ.
 * Source pins for paths that need a live client to execute, plus manifest
 * order pins. Behavioral coverage lives in mail-daily-trial (trial/mail),
 * module-priority-tiers (rank/tier), farm-yield-panel (panel/farm).
 *   node --test tests/logic/client-first-order-blacklist.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const mod = n => read('esm/modules/' + n);

test('init order: 43 context < quest < red/parallel; 50/20 < far-ring 11; 72 late', () => {
  const manifest = JSON.parse(read('esm/manifest.json'));
  const init = manifest.initializedModules || manifest.initOrder || [];
  assert.ok(init.length > 50, 'initializedModules present');
  const idx = n => init.indexOf(n);
  assert.ok(idx('43-context-brain.js') < idx('01-quest-priority.js'));
  assert.ok(idx('01-quest-priority.js') < idx('01-red-dot-module.js'));
  assert.ok(idx('01-quest-priority.js') < idx('01-parallel-actions.js'));
  assert.ok(idx('50-companion-combat.js') < idx('11-auto-tianquan.js'));
  assert.ok(idx('20-daily-trial.js') < idx('11-auto-tianquan.js'));
  assert.ok(idx('72-desktop-control.js') > idx('50-companion-combat.js'));
  const index = read('esm/index.mjs');
  const alias = new Map([...index.matchAll(/initialize as (__initialize\d+)[^;]*?from "\.\/modules\/([^"]+)"/g)]
    .map(m => [m[1], m[2].replace(/\.mjs$/, '.js')]));
  const calls = [...index.matchAll(/(__initialize\d+)\(\)/g)].map(m => alias.get(m[1])).filter(Boolean);
  assert.ok(calls.length > 50, 'index initializer calls present');
  assert.deepEqual(calls, init, 'index call order matches manifest initializedModules');
});

test('A quest progress parse + expPerMin; farm owns level goal', () => {
  const q = mod('01-quest-priority.mjs'), farm = mod('12-basic-outside.mjs');
  assert.match(q, /progressCurrent/); assert.match(q, /taskInfo\.progress/);
  assert.match(q, /expPerMin/); assert.match(q, /exp_levelup_total_unknown/);
  assert.match(farm, /levelGoalOwner:'farm_common_scene'/);
  assert.doesNotMatch(farm, /levelGoal\|\|Number\(q\.task/);
});

test('B trial preflight classify, unknown defer21 no cap, model-only snapshot', () => {
  const t = mod('20-daily-trial.mjs');
  for (const r of ['guard_removed',
    'entry_refused_unknown_defer21','feature_shown_not_open','modelIds'])
    assert.ok(t.includes(r), r);
  for (const r of ['phoBanPanel','p_ls','SCROLL-RECOVERY','scrollTo'])
    assert.ok(!t.includes(r), 'panel/scroll removed: ' + r);
});

test('C mail pure fusion guard, 249 excluded, truncated unknown', () => {
  const r = mod('01-red-dot-module.mjs');
  assert.doesNotMatch(r, /BeiBaoTool\.isShowFusionTip\(\)|tool\.isShowFusionTip\(\)/);
  assert.match(r, /row_type_249_excluded/);
  assert.match(r, /mail_rows_truncated_uuid_gt_rows/);
  assert.match(r, /fusion_bag_space_insufficient/);
});

test('D panel filter-first, scene proof, context cfg label', () => {
  for (const f of ['43-context-brain.mjs','01-parallel-actions.mjs','44-red-navigator.mjs','20-daily-trial.mjs'])
    assert.doesNotMatch(mod(f), /openTable[^\n]*slice\(0, ?80\)[^\n]*isOpened/, f);
  const c = mod('43-context-brain.mjs');
  assert.match(c, /mission_flag_stale_vs_cfg_type/);
  assert.match(c, /unknown_scene_/);
  assert.match(c, /2241:'Tiên Phủ'/);
  assert.match(c, /2141:'Đào Nguyên Dao Trì'/);
  assert.match(c, /cfgName/);
});

test('E aggregator fail-closed truncation/deferred/invalid', () => {
  const c = mod('43-context-brain.mjs');
  for (const r of ['remaining_items_truncated','deferred_due:','invalid_ttl_','invalid_at_',
    'actor_mismatch_','invalid_quality_']) assert.ok(c.includes(r), r);
});

test('F online reward refresh-only UI, _f6t one-key, retry cap, rp259 reason', () => {
  const r = mod('01-red-dot-module.mjs');
  assert.match(r, /_s6t\?\._f6t|_s6t\._f6t/);
  assert.match(r, /online_reward_retry_cap/);
  assert.match(r, /online_reward_row_ready_rp259_off/);
  assert.match(r, /waiting_user_ui_refreshed/);
});

test('G cast attempted vs dispatched 1039, cloak 3901-3925, TH pool filter', () => {
  const c50 = mod('50-companion-combat.mjs'), c08 = mod('08-range-evidence.mjs');
  assert.match(c50, /attemptedByCompanion/); assert.match(c50, /dispatchedByCompanion/);
  assert.match(c50, /no_rows_for_family/); assert.match(c50, /onlyCommonRestore/);
  assert.match(c08, /3901/); assert.match(c08, /3925/);
  assert.match(c08, /phi_phong_skillLst_3901_3925/);
});

test('blacklist: 02 central guard all seven maps/features, exit0 allowed', () => {
  const s = mod('02-scene.mjs');
  for (const id of [2301,2311,2321,2331,2721,2081,2071]) assert.ok(s.includes(String(id)), 'map '+id);
  for (const fc of [219,220,221,222,679,24,25]) assert.ok(s.includes(String(fc)), 'fc '+fc);
  assert.match(s, /KVPV_NO_TOUCH_SCENE/);
  assert.match(s, /swpCpy/); assert.match(s, /openByActionId/);
  assert.match(s, /__KVPV_NO_TOUCH_TIMER/);
});

test('blacklist: 20 trial mọi map roster (Abigail 2026-12-22), 33/35 filter, confirm invite, red34', () => {
  const t = mod('20-daily-trial.mjs');
  assert.match(t, /ALLOWED_MAPS=new Set\(\[2051,2061,2721,2071,2081,2301,2331,2321,2311,2341\]\)/);
  assert.match(t, /no_touch_scene/); assert.match(t, /cancelNoTouch/);
  assert.match(t, /task_locked_no_touch_scene/);
  for (const f of ['33-progress-planner.mjs','35-equipment-treasure.mjs'])
    assert.match(mod(f), /\[2051,2061,2721,2071,2081,2301,2331,2321,2311,2341\]/, f);
  assert.match(mod('33-progress-planner.mjs'), /no_touch_scene/);
  assert.match(mod('22-confirm-popups.mjs'), /no_touch_scene_invite/);
  const r = mod('01-red-dot-module.mjs');
  assert.match(r, /daily_trial_allowed_map_/);
  assert.match(r, /no_touch_objective_fc_/);
  assert.match(mod('44-red-navigator.mjs'), /no_touch_feature_/);
});

test('Tiên Phủ: 86 executor 2241, selectTar, id0 claim, cfg6=1 claim-only', () => {
  const x = mod('86-xianfu-tasks.mjs');
  assert.match(x, /rqEtScene\(2241,0\)/);
  assert.match(x, /5408/);
  assert.match(x, /selectTar\(1,-1\)/);
  assert.match(x, /selectTar\(3,gid\)/);
  assert.match(x, /getCfgByLvAndWheel/);
  assert.match(x, /xianfu_daily_claim_only_no_build_spend/);
  assert.match(x, /id<0/);
  assert.match(x, /activityDetail/);
  assert.match(mod('01-red-dot-module.mjs'), /id < 0 \|\| !conf/);
});

test('cloud scene: 02 exit 2241/type15 + unknown idle, 93 idle exit owner', () => {
  const s = mod('02-scene.mjs'), f = mod('93-freeze-heal.mjs');
  assert.match(s, /xianfu_2241_type15/);
  assert.match(s, /unknown_idle_exit_throttled/);
  assert.match(f, /unknown_idle_scene_exit/);
  assert.match(f, /cfgType/);
});

test('order follow-up: 16 retry, 43 defer autoPve, 72 settings-before-start/stop reverse', () => {
  assert.match(mod('16-phu-van-th.mjs'), /scheduleApplyRetry/);
  assert.match(mod('43-context-brain.mjs'), /waiting_remaining_work_owners/);
  const d = mod('72-desktop-control.mjs');
  assert.match(d, /stopEnabledModules/);
});

test('server stones claimable, client stones no-touch (Abigail 2026-12-25)', () => {
  const r = mod('01-red-dot-module.mjs');
  // Server-side unclaimed rewards (week card, mail, frontline) must not
  // be blanket-locked by stone name; client bag use stays guarded.
  assert.doesNotMatch(r, /no_touch_reward_choice_week_card/);
  assert.doesNotMatch(r, /no_touch_reward_choice_mail/);
  assert.doesNotMatch(r, /frontline_no_touch_reward/);
  assert.match(r, /getCfgById\?\.\(234001\)/);
  assert.match(r, /noTouchRewardChoice/);
  assert.match(r, /upgrade_stone_reserved/);
  assert.match(mod('03-daily-core.mjs'), /function frontlineRewardBlocked\(\)\{return false;\}/);
  const c = mod('22-confirm-popups.mjs');
  assert.match(c, /no_touch_reward_choice/);
  // Mere stone mention in a reward listing is not a choice.
  assert.doesNotMatch(c, /da\.\*tu chon\|da tang cap/);
});

test('reward-choice exact ID guard + quick-use/confirm panel blacklist', () => {
  const m = mod('00-bot-manager.mjs');
  for (const id of [39950155,11430001,11930001,12430001,14230001,10930001,10530001,11430003])
    assert.match(m, new RegExp(String(id)));
  assert.match(m, /NO_TOUCH_REWARD_IDS=new Map/);
  assert.match(m, /collectRewardIds/);
  // Guard disabled: check allows with explicit reason; ids/panels still declared.
  assert.match(m, /reason:'guard_disabled'/);
  assert.match(m, /KVPV_REWARD_GUARD=rewardGuard/);
  assert.match(mod('01-red-dot-module.mjs'), /KVPV_REWARD_GUARD/);
  const q = mod('21-quick-use.mjs');
  assert.match(q, /no_touch_reward_choice_quick_use/);
  assert.ok(q.indexOf('no_touch_reward_choice_quick_use') < q.lastIndexOf('popup._M_0()'));
  const c = mod('22-confirm-popups.mjs');
  assert.match(c, /id===138\|\|id===1766/);
  assert.ok(c.indexOf('no_touch_reward_choice_panel') < c.indexOf('explicitFree'));
});

test('Hong Hoang chest blacklist: 2181 allowed, 2181002 Ngự Thú blocked, chain sanitized', () => {
  const s = mod('02-scene.mjs');
  // Client proof: scene 2181 Hồng Hoang Bí Bảo type17; blend[28001]
  // [2181002,2181001]; npc 2181001 Rương Pháp Thuật, 2181002 Rương Ngự Thú.
  assert.match(s, /2181002,'ngu_thu'/);
  assert.match(s, /no_touch_chest_/);
  assert.match(s, /checkGather:noTouchGather/);
  assert.match(s, /'selectTar'/); assert.match(s, /panel215_Agi/);
  assert.match(s, /interruptNoTouchGather/);
  assert.match(s, /gather\.interrupt/);
  for (const sys of ['than_binh','thoi_trang','linh_duc','linh_ti','phi_phong','linh_thu','ngu_thu'])
    assert.ok(s.includes(sys), sys);
  // Chain sanitization lives in 03 only now (single daily source).
  const m = mod('03-daily-core.mjs');
  assert.match(m, /xianLing: Number\(m\?\.xLId\)/);
  assert.match(m, /native_chain_sanitized_to_phap_thuat/);
  assert.match(m, /honghoang_entry/);
  assert.match(m, /honghoang_chest_phap_thuat/);
  assert.ok(m.indexOf('native_chain_sanitized_to_phap_thuat') <
    m.indexOf('Rương Pháp Thuật ${h.count}'), 'sanitize before retarget log');
  // 04-engine removed; honghoang_entry is defined in 03 only.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!read('esm/manifest.json').includes('04-engine'), '04-engine not in manifest');
  const defs = fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(f => f.endsWith('.mjs'))
    .filter(f => mod(f).includes('honghoang_entry'));
  assert.deepEqual(defs, ['03-daily-core.mjs'], 'single honghoang chain owner');
});

test('attribution ring/wrapper/observer names owner or native_unknown', () => {
  const m = mod('00-bot-manager.mjs'), s = mod('02-scene.mjs');
  assert.match(m, /ATTR_MAX=300/);
  assert.match(m, /KVPV_ATTRIBUTION=attribution/);
  assert.match(m, /\[KVPV ATTR\]/);
  assert.match(m, /native_unknown/);
  assert.match(m, /lease\.acquire/);
  assert.match(s, /scene\.request/);
  assert.match(s, /scene\.observed/);
  assert.match(s, /panel\.close/);
  assert.match(s, /denied_no_touch/);
});
