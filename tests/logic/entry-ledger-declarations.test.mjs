/* Entry-quota declarations (2026-12-29, Step 2): daily-core and red-dot must
 * report their per-target remaining counts to the shared ledger in 02-scene
 * so bulk module runs cannot exceed daily limits. Source pins only: behaviour
 * of the ledger itself is covered by entry-ledger-quota.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = rel => readFileSync(path.join(root, rel), 'utf8');

test('red-dot declares quotas for frontline, tomb boss, ma than, quan hung', () => {
  const src = read('esm/modules/01-red-dot-module.mjs');
  for (const source of ['frontline_remainTimes', 'tomb_boss_leftnum', 'ma_than_challengePhyStren', 'quanh_hung_challenge']) {
    assert.match(src, new RegExp(`KVPV_ENTRY_LEDGER\\?\\.observe\\([^\\n]*${source}`), `missing observe for ${source}`);
  }
  assert.match(src, /KVPV_ENTRY_LEDGER\?\.observe\(Number\(target\.row\[0\]\), \{ remaining: Number\(model\.leftnum\), cap: 2/);
});

test('daily-core declares quotas through observeEntryQuota helper', () => {
  const src = read('esm/modules/03-daily-core.mjs');
  assert.match(src, /function observeEntryQuota\(target,info\)\{/);
  for (const source of [
    'daotri_max_minus_count', 'tinh_than_strengthvalue', 'boss_nhom', 'yeu_vuong',
    'manhoang_strength', 'tientuyen_remainTimes',
  ]) {
    assert.match(src, new RegExp(`observeEntryQuota\\([^\\n]*${source}`), `missing observeEntryQuota for ${source}`);
  }
  // Every quota source must be observed at least twice (redDotDispatch + dispatchBoss/timed path).
  const bossNhom = src.match(/observeEntryQuota\(s\.t\?\.\[0\],\{remaining:s\.n,source:'boss_nhom'\}\)/g) || [];
  assert.ok(bossNhom.length >= 2, 'boss_nhom must be declared on both dispatch paths');
  const manHoang = src.match(/observeEntryQuota\(s\.map,\{remaining:s\.strength,source:'manhoang_strength'\}\)/g) || [];
  assert.ok(manHoang.length >= 2, 'manhoang_strength must be declared on both dispatch paths');
  const yeuVuong = src.match(/observeEntryQuota\(s\.t\?\.\[0\],\{remaining:s\.n,source:'yeu_vuong'\}\)/g) || [];
  assert.ok(yeuVuong.length >= 2, 'yeu_vuong must be declared on both dispatch paths');
});

test('bundle carries the declarations into the generated runtime', () => {
  const bundle = read('KVPV_V1_ESM.js');
  for (const source of ['frontline_remainTimes', 'tomb_boss_leftnum', 'ma_than_challengePhyStren', 'quanh_hung_challenge', 'daotri_max_minus_count', 'tinh_than_strengthvalue', 'boss_nhom', 'yeu_vuong', 'manhoang_strength', 'tientuyen_remainTimes']) {
    assert.ok(bundle.includes(source), `bundle missing quota source ${source}`);
  }
});
