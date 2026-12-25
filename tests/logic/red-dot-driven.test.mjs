import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL(`../../esm/modules/${f}`, import.meta.url), 'utf8');

test('red-dot bus publishes added/removed diffs', () => {
  const s = read('01-red-dot-module.mjs');
  assert.match(s, /KVPV_RED_DOT_BUS/);
  assert.match(s, /publishRedChange\(\[\.\.\.redActive\]\.filter/);
  assert.match(s, /subscribe\(fn\)/);
});

test('dispatch wake gating with resync and rewake', () => {
  const s = read('01-red-dot-module.mjs');
  assert.match(s, /redResyncMs = 60000/);
  assert.match(s, /redRewakeMs = 15000/);
  assert.match(s, /skippedSleeping/);
});

test('free-claim modules wake on red change, 30s resync only', () => {
  for (const f of ['57-free-daily-bag.mjs','61-peak-chest.mjs','64-eight-chest.mjs',
    '67-login-streak.mjs','68-festival-free.mjs','89-free-daily-sign.mjs']) {
    const s = read(f);
    assert.match(s, /KVPV_RED_DOT_BUS\?\.subscribe/, f);
    assert.doesNotMatch(s, /S\.timer=.*\((?:tick|sync),(?:500|1000|2000|5000)\)/, f);
  }
});
