import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'esm/modules/01-red-dot-module.mjs'), 'utf8');

// The pill furnace is red dot 78 / building 2. Three separate defects made it
// look "not working": an unreachable claim, a swallowed blocking reason, and a
// latch that never retried. These pins keep all three closed.
test('the furnace claim accepts the same collectible status as the other buildings', () => {
  assert.match(source, /FURNACE_COLLECT_STATUSES\s*=\s*Object\.freeze\(\[2, 3\]\)/);
  assert.match(source, /if \(FURNACE_COLLECT_STATUSES\.includes\(status\)\) \{/);
  // Buildings 0/1 already treat 3 as collectible; the furnace must agree.
  assert.match(source, /Number\(b\[3\]\) !== 3 \|\| typeof r\.getBuildProduceAward !== 'function'\) \{ T\.reason = 'no_collectible_building'/);
  assert.ok(!/if \(status === 2\) \{/.test(source), 'hard-coded 2 must not come back');
});

test('a furnace that is still running reports that instead of falling through', () => {
  assert.match(source, /if \(status !== 0\) \{ T\.reason = 'furnace_busy'; return; \}/);
  assert.match(source, /if \(!Array\.isArray\(b\) \|\| !Number\.isFinite\(status\)\) \{ T\.reason = 'waiting_furnace_data'; return; \}/);
  assert.match(source, /furnace_busy: 'lò đang luyện, chờ mẻ hiện tại xong'/);
});

test('the real furnace gate is reported, not replaced by a generic reason', () => {
  // `if (!state.ready) continue;` threw away waiting_furnace_energy /
  // pill_limit_reached / waiting_pill_limit_model and ended at
  // `no_ready_xianfu_work`, which names nothing.
  assert.ok(!/if \(!state\.ready\) continue;/.test(source));
  assert.match(source, /if \(!state\.ready\) \{ T\.reason = state\.reason \|\| 'furnace_not_ready'; return; \}/);
  for (const reason of ['waiting_furnace_energy', 'pill_limit_reached', 'waiting_pill_limit_model', 'waiting_furnace_recipe_config', 'no_furnace_recipes']) {
    assert.ok(source.includes(`${reason}:`), `${reason} must have a Vietnamese diagnosis`);
  }
});

test('a blocked xianfu claim retries instead of latching for the session', () => {
  assert.match(source, /XIANFU_BLOCK_RETRY_MS\s*=\s*60000/);
  assert.match(source, /else if \(!T\.blockedAt\) \{ T\.blockedAt = Date\.now\(\); T\.reason = 'ack_timeout_no_retry'; return; \}/);
  assert.match(source, /else if \(Date\.now\(\) - T\.blockedAt >= XIANFU_BLOCK_RETRY_MS\) \{/);
  assert.match(source, /T\.blockedTries = Math\.min\(99, Number\(T\.blockedTries \|\| 0\) \+ 1\)/);
  assert.match(source, /T\.blocked = null; T\.blockedAt = 0; T\.reason = 'xianfu_blocked_retry';/);
  // A changed signature still clears the latch immediately.
  assert.match(source, /if \(current !== T\.blocked\.before\) \{ T\.blocked = null; T\.blockedAt = 0; T\.blockedTries = 0; \}/);
});

test('the furnace state is diagnosable from status()', () => {
  assert.match(source, /function xianfuFurnaceDiagnosis\(\)/);
  assert.match(source, /diagnosis: xianfuFurnaceDiagnosis\(\)/);
  assert.match(source, /blockedTries: Number\(S\.xianfu\.blockedTries \|\| 0\)/);
  assert.match(source, /blockedRetryInMs: S\.xianfu\.blockedAt \? Math\.max\(0, XIANFU_BLOCK_RETRY_MS - \(Date\.now\(\) - S\.xianfu\.blockedAt\)\) : 0/);
  assert.match(source, /max: Number\(m\?\.getSmeltMaxNum\?\.\(\)\)/);
  // Status text covers idle, running and collectible without guessing.
  assert.match(source, /if \(status === 0\) return 'lò đang rảnh'/);
  assert.match(source, /if \(status === 1\) return 'lò đang luyện'/);
  assert.match(source, /if \(FURNACE_COLLECT_STATUSES\.includes\(status\)\) return 'lò có đan chờ nhận'/);
});

test('the furnace still never buys or instant-finishes', () => {
  const furnace = source.slice(source.indexOf("if (redId !== 78 || !api.isActive(78))"));
  const branch = furnace.slice(0, furnace.indexOf("T.reason = 'no_ready_xianfu_work';"));
  assert.ok(!/Buy|KNB|Instant|quickFinish|FinishNow/i.test(branch), 'no purchase or instant-finish path');
  assert.match(branch, /r\.makeItem\(\[id, \[\[choice\.index, choice\.qty\]\]\]\)/);
  assert.match(branch, /r\.getBuildProduceAward\(\[id\], xianfuRewardItems\(id\)\)/);
});
