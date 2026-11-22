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
  for (const key of ['tien_ma', 'diet_tho_hao', 'tien_duyen_tac_chien']) {
    const entry = entries.find(e => e.includes(`key:'${key}'`));
    assert.match(entry, /entry:/, `${key} must declare verified entry`);
  }
});

test('event priority owns a bounded retry state machine with ACK by scene change', () => {
  const source = read('esm/modules/62-event-priority.mjs');
  assert.match(source, /const ENTRY=\{maxAttempts:3,retryMs:15000,ackTimeoutMs:30000/);
  assert.match(source, /function entryPlan\(event\)/);
  assert.match(source, /ACK is an actual scene\/state change, never the rqEtScene\(\) return value/);
  assert.match(source, /state\.attempts\+\+;state\.pendingSince=0;state\.nextRetryAt=now\+Math\.min\(30000,ENTRY\.retryMs\*state\.attempts\)/);
  assert.match(source, /state\.attempts>=ENTRY\.maxAttempts/);
  assert.match(source, /eventEntry:S\.entry\?\{key:S\.entry\.key,attempts:S\.entry\.attempts,maxAttempts:ENTRY\.maxAttempts/);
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

test('tien duyen timed entry clears its pending lock on ACK timeout', () => {
  const source = read('esm/modules/86-tien-duyen-dai-chien.mjs');
  assert.match(source, /S\.entryPending=false;S\.entryAttempts\+\+;/);
  assert.match(source, /S\.entryNextRetry=Date\.now\(\)\+Math\.min\(30000,10000\*S\.entryAttempts\)/);
  assert.match(source, /S\.entryAttempts>=3\?'event_entry_retry_limit':'event_entry_timeout_will_retry'/);
  assert.match(source, /if\(Date\.now\(\)<S\.entryNextRetry\)\{S\.reason='event_entry_backoff';return false;\}/);
});
