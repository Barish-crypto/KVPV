import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('EVENT_SCHEDULE assigns explicit priority to every timed event', () => {
  const source = read('esm/modules/03-daily-core.mjs');
  const start = source.indexOf('const EVENT_SCHEDULE = [');
  const end = source.indexOf('];', start);
  const catalog = source.slice(start, end);
  const entries = [...catalog.matchAll(/\{key:'([^']+)'[^\n]*?\}/g)].map(m => m[0]);
  assert.ok(entries.length >= 20, 'catalog must contain all timed events');
  for (const entry of entries) {
    assert.match(entry, /priority:\d+/, `every event needs explicit priority: ${entry}`);
  }
  // Highest ranks belong to the short, hard-scheduled combat windows.
  assert.match(entries.find(e => e.includes("key:'honghoang'")), /priority:1/);
  assert.match(entries.find(e => e.includes("key:'tientuyen'")), /priority:2/);
  assert.match(entries.find(e => e.includes("key:'lanhdia'")), /priority:2/);
  // Verified entry RPCs are marked for automatic entry.
  for (const key of ['tien_ma', 'diet_tho_hao', 'tien_duyen_tac_chien', 'sa_thanh']) {
    const entry = entries.find(e => e.includes(`key:'${key}'`));
    assert.match(entry, /entry:/, `${key} must declare verified entry`);
  }
});

test('Sa Thành cooldown uses a fresh server read after the native getter', () => {
  const source = read('esm/modules/05-event-manager.mjs');
  // nxtEnterTime returns `_aMt || _Sa.svrTime`; comparing it against the
  // earlier `t` snapshot made a ready event look locked by a few ms.
  assert.match(source, /const gateNow=number\(_Sa\?\.svrTime\);/);
  assert.match(source, /const cooldownReady=next===null\|\|\(gateNow!==null&&gateNow>=next\);/);
  assert.match(source, /x\.cooldownReady&&x\.modelFound/);
  assert.ok(!source.includes('(x.nextEnter===null||x.time>=x.nextEnter)'),
    'stale nextEnter comparison must not gate Sa Thành again');
});

test('event priority reserves verified Sa Thành but leaves entry to the ACK guard', () => {
  const source = read('esm/modules/62-event-priority.mjs');
  assert.match(source, /verifiedUnlock=e\.key==='sa_thanh'&&siegeState\(\)\.enterable===true/);
  assert.match(source, /if\(e\.unlock&&!verifiedUnlock\)return null;/);
  assert.match(source, /if\(event\.key==='sa_thanh'\)\{S\.reason='entry_delegated_to_e25_siege_guard';return;\}/);
  const plan = source.slice(source.indexOf('function entryPlan('), source.indexOf('function resetEntry('));
  assert.ok(!plan.includes("event.key==='sa_thanh'"),
    '62 must not become a second rqEtScene sender beside e25_siege_guard');
});

test('event priority owns a punctual retry state machine with ACK by scene change', () => {
  const source = read('esm/modules/62-event-priority.mjs');
  // Timed events are hard deadlines: short ACK wait, sub-second retries, capped
  // backoff, and no permanent give-up while the window is still open.
  assert.match(source, /const ENTRY=\{maxAttempts:120,retryMs:800,retryMaxMs:5000,ackTimeoutMs:4000,dedupeMs:0\}/);
  assert.ok(!/nextRetryAt=Infinity/.test(source), 'entry must never latch a permanent stop');
  assert.match(source, /function entryPlan\(event\)/);
  assert.match(source, /ACK is an actual scene\/state change, never the rqEtScene\(\) return value/);
  assert.match(source, /state\.nextRetryAt=now\+Math\.min\(ENTRY\.retryMaxMs,ENTRY\.retryMs\*Math\.max\(1,state\.attempts\)\)/);
  assert.match(source, /state\.attempts>=ENTRY\.maxAttempts/);
  assert.match(source, /eventEntry:S\.entry\?\{key:S\.entry\.key,attempts:S\.entry\.attempts,maxAttempts:ENTRY\.maxAttempts/);
  // The window end is the only real stop, and it is measured on the server clock.
  assert.match(source, /const wallMinute=serverMs\(\)\/60000\+420/);
  assert.match(source, /if\(endMinute!==null&&wallMinute>=endMinute\)\{resetEntry\('window_closed'\)/);
  // Auto-entry is limited to events whose RPC/module path is verified.
  assert.match(source, /if\(event\.key==='tien_ma'\)/);
  assert.match(source, /if\(event\.key==='diet_tho_hao'\)/);
  assert.match(source, /if\(event\.key==='tien_duyen_tac_chien'\)/);
});

test('EVENT_SCHEDULE matches client scene_limittime for corrected and added events', () => {
  const source = read('esm/modules/03-daily-core.mjs');
  const catalog = source.slice(source.indexOf('const EVENT_SCHEDULE = ['), source.indexOf('const SCHEDULE_BY_KEY'));
  const entries = [...catalog.matchAll(/\{key:'([^']+)'[^\n]*?\}/g)].map(m => m[0]);
  const dinhCao = entries.find(e => e.includes("key:'tranh_ba_dinh_cao'"));
  assert.match(dinhCao, /days:\[2,4,6\]/, 'Tranh Ba Dinh Cao must be Tue/Thu/Sat on mature servers');
  assert.match(dinhCao, /entry:'tranh_ba_dinh_cao'/);
  for (const key of ['dau_phap_dinh_cao','tien_vuc_tranh_phong','di_tich_co_than','kiem_tien_dau_phap',
    'kiem_khieu_quan_hung','cong_thanh_chien','tru_tien_dai_chien','boss_thien_mo',
    'quan_hung_truc_loc','tho_hao_lsv']) {
    assert.ok(entries.some(e => e.includes(`key:'${key}'`)), `missing client event: ${key}`);
  }
});

test('legacy 04-engine inherits canonical schedule instead of overwriting with 20 events', () => {
  const source = read('esm/modules/04-engine.mjs');
  assert.match(source, /const inheritedSchedule = window\.KVPV_DAILY\?\.lichEvents\?\.\(\);/);
  assert.match(source, /Array\.isArray\(inheritedSchedule\) && inheritedSchedule\.length/);
  assert.match(source, /Object\.freeze\(inheritedSchedule\.map\(x => \(\{\s*\.\.\.x\s*\}\)\)\)/);
  // The canonical source must still contain the client-derived events.
  const canonical = read('esm/modules/03-daily-core.mjs');
  assert.ok(canonical.includes("key:'kiem_khieu_quan_hung'"));
  assert.ok(canonical.includes("key:'tho_hao_lsv'"));
});

test('legacy engine merges into canonical KVPV_DAILY instead of replacing it', () => {
  const source = read('esm/modules/04-engine.mjs');
  assert.match(source, /window\.KVPV_DAILY=Object\.assign\(window\.KVPV_DAILY\|\|\{\},\{/);
  // 03-only methods must survive the legacy engine load; start must remain.
  const canonical = read('esm/modules/03-daily-core.mjs');
  for (const method of ['configureTimeline', 'redDotDispatch', 'redDotTick',
    'tuVuotCanRun', 'tuVuotIdle', 'tuVuotProgressTick']) {
    assert.ok(new RegExp(method + '[:,]').test(canonical), `03 must expose ${method}`);
  }
  assert.match(source, /start,stop,reset,check,status,config:C/);
});

test('manual kill switch and user UI guard remain on the retry path', () => {
  const source = read('esm/modules/62-event-priority.mjs');
  assert.ok(source.includes('manual===true'), 'manual kill switch must be checked');
  assert.ok(source.includes('isCommonScene!==true'), 'entry must require a common scene');
  assert.ok(source.includes('!owned()') && source.includes('return null;'), 'actor ownership gate must remain');
});

test('frontline timed entry retries within the window instead of one-shot', () => {
  const source = read('esm/modules/01-red-dot-module.mjs');
  assert.match(source, /F\.attempts\+\+;[\s\S]{0,120}F\.reason = F\.attempts >= 3 \? 'entry_retry_limit' : 'entry_timeout_will_retry'/);
  assert.match(source, /if \(F\.attempts >= 3\) \{ F\.reason = 'frontline_entry_retry_limit'; return; \}/);
  assert.match(source, /if \(Date\.now\(\) < F\.nextRetry\) \{ F\.reason = 'frontline_entry_backoff'; return; \}/);
  assert.match(source, /if \(F\.attempted !== clock\.key\) \{ F\.attempted = clock\.key; F\.attempts = 0; F\.nextRetry = 0; \}/);
});

test('no module hardcodes actor IDs; every connected actor uses its own tab', () => {
  const dir = path.join(root, 'esm/modules');
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.mjs'))) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.doesNotMatch(src, /10228867268946|10228867268941/, `${file} must not hardcode actor IDs`);
  }
  const daily = read('esm/modules/03-daily-core.mjs');
  assert.ok(daily.includes("tinhThanMainId: String(window.__KVPV_OWN_ACTOR_ID || '')"), 'default main must be the actor owning the tab');
  assert.ok(daily.includes("tinhThanCloneId: ''"), 'default clone must be empty until configured');
  assert.ok(read('esm/modules/23-beast-island.mjs').includes("__getKVPV2()?.config?.tinhThanMainId||actor||''"));
  assert.ok(read('esm/modules/55-crystal-capture.mjs').includes("W.KVPV_DAILY?.config?.tinhThanMainId||actor||''"));
  assert.ok(read('esm/modules/65-marry-arena.mjs').includes('selectedAccount()'));
  assert.ok(read('esm/modules/69-marry-rewards.mjs').includes('selectedAccount()'));
});

test('tien duyen timed entry clears its pending lock on ACK timeout', () => {
  const source = read('esm/modules/86-tien-duyen-dai-chien.mjs');
  assert.doesNotMatch(source, /10228867268946|10228867268941/, 'Tiên Duyên must not whitelist hardcoded actor IDs');
  assert.ok(source.includes('const mainId=()=>String(K.marryBattle?.config?.mainId'), 'main role must come from runtime config');
  assert.ok(source.includes("actor===mainId()?'main':actor===cloneId()?'clone':'none'"), 'role must be derived from the connected actor');
  assert.ok(source.includes('battle.config.mainId=mainId();battle.config.cloneId=cloneId();'), 'native battle config must follow the connected actor');
  assert.match(source, /S\.entryPending=false;S\.entryAttempts\+\+;/);
  assert.match(source, /S\.entryNextRetry=Date\.now\(\)\+Math\.min\(30000,10000\*S\.entryAttempts\)/);
  assert.match(source, /S\.entryAttempts>=3\?'event_entry_retry_limit':'event_entry_timeout_will_retry'/);
  assert.match(source, /if\(Date\.now\(\)<S\.entryNextRetry\)\{S\.reason='event_entry_backoff';return false;\}/);
});

// The entry loop is an inner function, so it is lifted with `new Function` and
// given exactly the state it reads. This proves the timing behaviour without
// booting the whole module.
const entrySource = (() => {
  const source = read('esm/modules/62-event-priority.mjs');
  return source.slice(source.indexOf('function enterOpening(event){'), source.indexOf('function tick(){'));
})();

function buildEntry(overrides = {}) {
  const S = { entry: null, confirmedEvents: 0, reason: '', lastError: '' };
  const calls = { sent: 0, reset: [] };
  const ENTRY = { maxAttempts: 120, retryMs: 800, retryMaxMs: 5000, ackTimeoutMs: 4000, dedupeMs: 0 };
  const clock = { now: 1_000_000 };
  const DateStub = { now: () => clock.now };
  const factory = new Function('S', 'ENTRY', 'scene', 'entryPlan', 'resetEntry', 'note', 'serverMs', 'Date',
    `${entrySource}\nreturn enterOpening;`);
  const enter = factory(
    S,
    ENTRY,
    overrides.scene || (() => ({ SceneUtil: { isCommonScene: true } })),
    overrides.entryPlan || (() => ({ map: 2191, send: () => { calls.sent++; }, inside: () => overrides.inside === true })),
    reason => { calls.reset.push(reason); S.entry = null; },
    () => {},
    () => (overrides.serverNow ? overrides.serverNow(clock.now) : clock.now),
    DateStub
  );
  return { enter, S, calls, clock, ENTRY };
}

const openingEvent = { key: 'tien_ma', name: 'Tien Ma', phase: 'opening', time: '20:00', end: 1201.5 };

test('event entry fires immediately and retries in under a second, not in 15s steps', () => {
  const { enter, S, calls, clock } = buildEntry();
  enter(openingEvent);
  assert.equal(calls.sent, 1, 'first tick inside the window must send');
  assert.equal(S.reason, 'event_entry_requested');

  clock.now += 500;
  enter(openingEvent);
  assert.equal(calls.sent, 1, 'still waiting for the ACK inside the 4s window');

  clock.now += 4000;
  enter(openingEvent);
  assert.equal(calls.sent, 1, 'ACK timeout only counts the attempt');
  assert.equal(S.entry.attempts, 1);
  assert.ok(S.entry.nextRetryAt - clock.now <= 800, 'retry is sub-second, not 15s');

  clock.now += 801;
  enter(openingEvent);
  assert.equal(calls.sent, 2, 'the retry actually re-sends');
});

test('event entry keeps retrying while the window is open and never latches a stop', () => {
  const { enter, S, clock, ENTRY } = buildEntry();
  S.entry = {
    id: 'tien_ma/20:00/', key: 'tien_ma', phase: 'opening', time: '20:00',
    attempts: ENTRY.maxAttempts, lastAt: 0, nextRetryAt: 0, pendingSince: 0, lastReason: ''
  };
  enter(openingEvent);
  assert.equal(S.reason, 'entry_retry_slow', 'past the attempt budget it slows down instead of giving up');
  assert.ok(Number.isFinite(S.entry.nextRetryAt), 'no Infinity latch');
  assert.ok(S.entry.nextRetryAt - clock.now <= ENTRY.retryMaxMs);
});

test('event entry stops only when the window closes, and exits a dungeon first', () => {
  const closed = buildEntry({ serverNow: () => (1201.5 - 420) * 60000 });
  closed.enter(openingEvent);
  assert.deepEqual(closed.calls.reset, ['window_closed']);
  assert.equal(closed.S.reason, 'event_window_closed');
  assert.equal(closed.calls.sent, 0);

  const insideStage = buildEntry({ scene: () => ({ SceneUtil: { isCommonScene: false } }) });
  insideStage.enter(openingEvent);
  assert.equal(insideStage.calls.sent, 0, 'never send an entry while still inside the old scene');
  assert.equal(insideStage.S.reason, 'waiting_stage_exit_before_entry');
});

test('the event calendar follows the server clock when it is available', () => {
  const daily = read('esm/modules/03-daily-core.mjs');
  assert.match(daily, /function serverMs\(\)\{[\s\S]{0,200}svrTime[\s\S]{0,120}Math\.abs\(sv-Date\.now\(\)\)<=12\*3600000/);
  assert.match(daily, /formatToParts\(new Date\(serverMs\(\)\)\)/);
  assert.match(read('esm/modules/62-event-priority.mjs'), /const wallMinute=serverMs\(\)\/60000\+420/);
});
