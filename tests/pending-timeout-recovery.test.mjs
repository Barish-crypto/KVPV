import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('automatic event holds defer inside Linh Lung and Phù Văn', () => {
  const source = read('esm/modules/62-event-priority.mjs');
  assert.match(source, /const BOSS_DEFER_KINDS=Object\.freeze\(\['LINH'\+'_LUNG','PHU'\+'_VAN','TRU'\+'_TIEN','EXPEDITION'\]\)/);
  assert.match(source, /if\(reservation&&reservation\.requiresManualEntry!==true&&deferInBossScope\(\)\)/);
  assert.match(source, /if\(deferInBossScope\(\)&&event\?\.requiresManualEntry!==true\)/);
  const pacing = read('esm/modules/00-skill-pacing.mjs');
  assert.match(pacing, /if\(window\.KVPV_EVENT_PRIORITY\?\.hold\?\.\(\)\)return 'event_priority';/);
});

test('event priority cannot exit a boss map for an arbitrary scheduled entry', () => {
  const source = read('esm/modules/62-event-priority.mjs');
  assert.match(source, /if\(!known&&!highPriority\)return null;/);
  assert.ok(!source.includes('if(!known&&!highPriority&&!scheduled)return null;'),
    'a plain time string must not reserve the stage and call exitDungeon');
});

// These modules had pending locks that were never cleared on ACK timeout,
// permanently blocking their feature. Guard the timeout recovery branches.
test('summon boss clears pending lock and lease on entry ACK timeout', () => {
  const source = read('esm/modules/24-summon-boss.mjs');
  assert.match(source, /Date\.now\(\)-S\.pending\.at>30000/);
  assert.match(source, /S\.pending=null;S\.nextSummon=Date\.now\(\)\+5000;disableAuto\(\);release\(\);/);
  assert.match(source, /if\(Date\.now\(\)<S\.nextSummon\)\{S\.reason='summon_backoff';return;\}/);
});

test('rune boss clears pending and attempted on entry ACK timeout', () => {
  const source = read('esm/modules/25-rune-boss.mjs');
  assert.match(source, /Date\.now\(\)-S\.pending\.at>25000/);
  assert.match(source, /if\(S\.attempted===floorPending\)S\.attempted=null;/);
  assert.match(source, /S\.nextAttempt=Date\.now\(\)\+5000;release\(\);/);
  assert.match(source, /if\(Date\.now\(\)<S\.nextAttempt\)\{S\.reason='entry_backoff';return;\}/);
  assert.match(source, /const replay=next-1;/);
  assert.match(source, /rqEtScene\(2201,replay\)/);
  assert.match(source, /replay<1\)\{release\(\);S\.reason='no_cleared_floor';return;\}/);
  assert.match(source, /S\.reason='replay_floor_left'/);
  assert.match(source, /function guardNativeNext\(\)/);
  assert.match(source, /if\(S\.enabled&&current\(\)===2201\)\{S\.reason='blocked_native_next';leaveClearedFloor\(\);return;\}/);
  assert.match(source, /return nativeNext\.apply\(this,args\);/);
  assert.match(source, /rqEtScene\?\.\(0\)/);
  assert.ok(!source.includes('rqEtScene(2201,floor)'), 'must enter the cleared floor, not the next challenge');
});

test('guild boss acquires the scene lease before disabling automation', () => {
  const source = read('esm/modules/48-guild-boss.mjs');
  const hold = source.slice(source.indexOf('function hold()'), source.indexOf('__esmLocal10=hold'));
  const acquireAt = hold.indexOf("scene()?.acquire?.('combat'");
  const stopAt = hold.indexOf("__getKVPV4()?.stop?.(");
  assert.ok(acquireAt >= 0 && stopAt > acquireAt, 'lease must be acquired before stopping automation');
  assert.match(source, /if\(!hold\(\)\)\{S\.reason='combat_scene_lease_denied';return;\}/);
});

test('tien ton award retry limit resets instead of blocking forever', () => {
  const source = read('esm/modules/74-tien-ton-native-auto.mjs');
  assert.match(source, /S\.claimKey=null;S\.claimAt=0;S\.claimAttempts=0;S\.claimBackoff=Date\.now\(\)\+15000;/);
  assert.match(source, /award_claim_retry_limit_backoff';return false;/);
  assert.match(source, /if\(S\.refreshDay!==d\.day\)\{\s*S\.claimKey=null/);
});

test('pet travel retries lost queries with a bounded timeout', () => {
  const source = read('esm/modules/66-pet-travel.mjs');
  assert.match(source, /if\(age>=30000\)\{S\.pending\.delete\(id\);S\.reason='pending_timeout_no_retry';continue;\}/);
  assert.match(source, /query\(id,'pending\/'\+id\+'\/'\+Math\.floor\(age\/10000\)\)/);
});

test('login streak re-queries until native state is available', () => {
  const source = read('esm/modules/67-login-streak.mjs');
  assert.ok(!source.includes('S.queried'), 'one-shot queried flag must be removed');
  assert.match(source, /Date\.now\(\)-Number\(S\.lastQueryAt\|\|0\)>=30000/);
  assert.match(source, /hasState=acts\.some\(/);
});

test('quick-use marks key sent only after native call succeeds', () => {
  const source = read('esm/modules/21-quick-use.mjs');
  const callAt = source.indexOf('popup._M_0();');
  const sentAt = source.indexOf('S.sent.add(key);while', callAt);
  assert.ok(callAt >= 0 && sentAt > callAt, 'sent marker must follow the native call');
});

test('diet tho hao retries bounded instead of one attempt per day', () => {
  const source = read('esm/modules/80-diet-tho-hao-auto.mjs');
  assert.ok(!source.includes("entry_requested_once"), 'one-shot day gate must be removed');
  assert.match(source, /if\(S\.attempts>=MAX_ATTEMPTS\)\{S\.reason='entry_retry_limit';return;\}/);
  assert.match(source, /S\.nextRetry=Date\.now\(\)\+Math\.min\(30000,15000\*S\.attempts\)/);
  assert.match(source, /if\(S\.key!==key\)\{S\.key=key;S\.attempts=0;S\.nextRetry=0;\}/);
});

test('diet tho hao defers entry to the event priority owner', () => {
  const source = read('esm/modules/80-diet-tho-hao-auto.mjs');
  const ownerAt = source.indexOf('const entryOwner=W.KVPV_EVENT_PRIORITY?.status?.();');
  const sendAt = source.indexOf('rpc.rqEtScene(scene,1)', ownerAt);
  assert.ok(ownerAt >= 0 && sendAt > ownerAt, 'event owner gate must precede native entry');
  assert.match(source, /entryOwner\?\.hold\?\.key==='diet_tho_hao'\|\|entryOwner\?\.eventEntry\?\.key==='diet_tho_hao'/);
  assert.match(source, /S\.reason='event_priority_entry_owner';return;/);
});

test('festival free clears pending ACK on timeout with bounded retry', () => {
  const source = read('esm/modules/68-festival-free.mjs');
  assert.match(source, /Date\.now\(\)-p\.at>=30000/);
  assert.match(source, /S\.attempts\.set\(p\.key,n\)/);
  assert.match(source, /n>=3\?'waiting_'\+p\.kind\+'_ack_retry_limit':'waiting_'\+p\.kind\+'_ack_will_retry'/);
  assert.ok(source.includes('S.pending={...p,key,at:Date.now()}'), 'pending must carry its key for bounded retry');
});

test('mathan rage uses bounded ACK retry and no console.table in status', () => {
  const source = read('esm/modules/79-mathan-rage.mjs');
  assert.ok(!source.includes('console.table'), 'status() must not spam console');
  // A permanent halt after three failures froze the summon for the rest of the
  // session ("kích nộ vài lần rồi đơ"), so the retry budget is now per cycle and
  // the backoff escalates instead of latching.
  assert.ok(!source.includes('S.halted=true'), 'no permanent halt may be latched');
  assert.match(source, /S\.attemptsThisCycle>=cfg\.maxAttemptsPerCycle/);
  assert.match(source, /S\.nextRetryAt=Date\.now\(\)\+Math\.min\(cfg\.maxBackoffMs,2000\*Math\.pow\(2,Math\.min\(S\.failures-1,4\)\)\)/);
  assert.match(source, /if\(S\.cycleKey!==key\)\{S\.cycleKey=key;S\.attemptsThisCycle=0;/);
  // This used to pin `delete W.KVPV_MATHAN_RAGE`. That delete was the bug: the
  // module unregistered its own public API, and the handoff at the top of
  // initialize() then left `KVPV_MATHAN_RAGE` undefined after a re-inject
  // ("Uncaught ReferenceError: KVPV_MATHAN_RAGE is not defined"). A module must
  // never delete its own window.KVPV_* global.
  assert.ok(!/delete\s+W\.KVPV_MATHAN/.test(source), 'stop() must not unregister the public API');
  assert.match(source, /function publish\(\)/);
  assert.match(source, /if\(W\.KVPV_MATHAN_RAGE!==api\)W\.KVPV_MATHAN_RAGE=api;/);
  assert.match(source, /^ publish\(\);\n if\(!valid\(\)\)/m, 'every poll must re-assert the global');
});
