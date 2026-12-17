import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('online reward refreshes without red dot and panel 31/212 close', () => {
  const s = read('01-red-dot-module.mjs');
  assert.match(s, /getOnlineReward/);
  assert.match(s, /S\.onlineReward\.pending \|\| \(S\.enabled && owned\(\)\)/);
  const p = read('22-confirm-popups.mjs');
  assert.match(p, /for\(const id of \[31,212,96\]\)/);
});
test('arena quick only when my rank better, pending expires, flush opponents', () => {
  const s = read('38-reborn-executors.mjs');
  assert.match(s, /rank<target\.rank/);
  assert.match(s, /arena_ack_timeout_cleared_retry/);
  assert.match(s, /flushArena/);
});
test('tomb boss uses native rqEtScene scene 62 not boss-home', () => {
  const s = read('01-red-dot-module.mjs');
  assert.match(s, /rqEtScene\(Number\(target\.row\[0\]\), Number\(target\.row\[1\]\), \[\], 0, target\.bossId\)/);
  assert.doesNotMatch(s, /enterBsHome\(Number\(target\.row/);
  assert.match(s, /sceneType === 62/);
});
