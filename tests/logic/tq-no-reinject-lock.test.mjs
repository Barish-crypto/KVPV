import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

test('live core stamps __KVPV_LIVE_BUILD before same-build FULL re-inject', () => {
  const src = read('live/core.cjs');
  assert.match(src, /if\(window\.KVPV_V1&&String\(before\.bundleBuild\|\|''\)===\$\{JSON\.stringify\(build\)\}\)window\.__KVPV_LIVE_BUILD=\$\{JSON\.stringify\(build\)\};try\{\\n\$\{full\}\\n\}catch\(e\)\{if\(!window\.KVPV_V1\)throw e;/);
  assert.match(src, /bundleBuild:W\.__KVPV_BUNDLE_BUILD\|\|null/);
  assert.match(src, /state\.ready&&state\.hasRuntime&&runtime\?\.build&&state\.bundleBuild===runtime\.build/);
  // build.cjs regenerates edge-addon/core.js from live/core.cjs with a stamp.
  assert.match(read('edge-addon/core.js'), /if\(window\.KVPV_V1&&String\(before\.bundleBuild\|\|''\)===\$\{JSON\.stringify\(build\)\}\)window\.__KVPV_LIVE_BUILD=\$\{JSON\.stringify\(build\)\};try\{/);
});

test('tuVuotStart preserves 3-consecutive-failure lock; tuVuotReset unlocks explicitly', () => {
  const core = read('esm/modules/03-daily-core.mjs');
  const start = core.slice(core.indexOf('function tuVuotStart('), core.indexOf('function tuVuotReset('));
  assert.match(start, /if\(!force&&tuVuot\.stopped===true&&\/too_hard\|Thất bại liên tiếp\|Thử vào ải\/\.test\(String\(tuVuot\.reason\?\?''\)\)\)/);
  assert.match(start, /return tuVuotStatus\(false\);/);
  const reset = core.slice(core.indexOf('function tuVuotReset('), core.indexOf('function tuVuotStatus('));
  assert.match(reset, /return tuVuotStart\(true\);/);
});

test('Thiên Quan entry backoff survives same-build FULL re-inject', () => {
  const tq = read('esm/modules/11-auto-tianquan.mjs');
  assert.match(tq, /const savedBackoff=W\.__KVPV_TQ_ENTRY_BACKOFF;/);
  assert.match(tq, /entryTimeouts:backoffValid\?Number\(savedBackoff\.timeouts\)\|\|0:0,/);
  assert.match(tq, /entryBackoffUntil:backoffValid\?Number\(savedBackoff\.until\)\|\|0:0,/);
  assert.match(tq, /if\(manualRetry\)clearEntryBackoff\(\);else persistEntryBackoff\(\);/);
});
