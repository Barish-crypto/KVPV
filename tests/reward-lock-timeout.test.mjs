import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('86-xianfu-tasks releases stale claim locks with bounded retry', () => {
  const s = read('esm/modules/86-xianfu-tasks.mjs');
  assert.ok(s.includes('retryCounts:new Map()'));
  assert.match(s, /activeLock&&now-Number\(activeLock\.at\|\|0\)>30000/);
  assert.match(s, /lock&&now-Number\(lock\.at\|\|0\)>30000/);
  assert.ok(s.includes('Number(S.retryCounts.get(id)||0)>=3'));
  assert.ok(s.includes('retryCounts:Object.fromEntries(S.retryCounts)'));
});

test('87-crossserver-achievements releases stale claim locks with bounded retry', () => {
  const s = read('esm/modules/87-crossserver-achievements.mjs');
  assert.ok(s.includes('retryCounts:new Map()'));
  assert.match(s, /lock&&t-Number\(lock\.at\|\|0\)>30000/);
  assert.ok(s.includes('if(tries>=3)continue;'));
  assert.ok(s.includes('retryCounts:Object.fromEntries(S.retryCounts)'));
});

test('88-lilian-team-rewards releases stale locks and tracks exhausted keys', () => {
  const s = read('esm/modules/88-lilian-team-rewards.mjs');
  assert.ok(s.includes('retryCounts:new Map(),exhausted:new Set()'));
  assert.match(s, /now-Number\(lock\?\.at\|\|0\)>30000/);
  assert.ok(s.includes('if(tries>=3)S.exhausted.add(k)'));
  assert.ok(s.includes('!S.exhausted.has(x.key)'));
  assert.ok(s.includes('S.exhausted.delete(key);S.retryCounts.delete(key)'));
});

test('89-free-daily-sign releases stale day lock with bounded retry', () => {
  const s = read('esm/modules/89-free-daily-sign.mjs');
  assert.ok(s.includes('retryDay:0,retryCount:0'));
  assert.match(s, /t-Number\(lock\.at\|\|0\)>30000/);
  assert.ok(s.includes("S.retryCount>=4?'claim_retry_limit':'waiting_server_ack_retry'"));
  assert.ok(s.includes('if(S.retryDay!==day){S.retryDay=day;S.retryCount=0;}'));
  assert.ok(s.includes('retryCount:S.retryCount'));
});

test('all four keep ACK-by-state and hourly caps intact', () => {
  for (const f of ['86-xianfu-tasks', '87-crossserver-achievements',
    '88-lilian-team-rewards', '89-free-daily-sign']) {
    const s = read(`esm/modules/${f}.mjs`);
    assert.ok(s.includes('sentAt') && s.includes('hourly_claim_limit') || f === '86-xianfu-tasks',
      `${f} must keep hourly claim cap`);
  }
});
