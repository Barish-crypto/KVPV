import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'esm/modules/23-beast-island.mjs'), 'utf8');

// The infinite Thần Thú map used to freeze in four different ways, all of them
// "return early forever" rather than a crash, which is why nothing showed up in
// the logs. These pins keep the bounded policies from being simplified away.
test('the infinite run retries its exit instead of waiting forever', () => {
  assert.match(source, /INFINITE_EXIT_RETRY_MS\s*=\s*15000/);
  assert.match(source, /INFINITE_EXIT_MAX_TRIES\s*=\s*8/);
  assert.match(source, /exit\('infinite_exit_retry_'\+state\.exitAttempts\)/);
  assert.match(source, /infinite_exit_gave_up_after_/);
  // The retry only helps if a finished run can actually leave the map, and the
  // old code gated that on `isCommonScene`, which never arrives when the native
  // scene change is throttled.
  assert.match(source, /INFINITE_EXIT_CONFIRM_MS/);
  assert.match(source, /infinite_complete_outside_map/);
});

test('a boss that is already dead when we arrive still counts', () => {
  // `witnessed` is seeded from the row state at entry, so a row that was dead
  // before entry could never satisfy the witnessed path: the character parked
  // at "0 of 3" with no live boss and no exit.
  assert.match(source, /INFINITE_UNSEEN_GRACE_MS/);
  assert.match(source, /if\(!state\.unseenAt\[key\]\)state\.unseenAt\[key\]=now/);
  assert.match(source, /state\.defeated\[key\]=true;delete state\.unseenAt\[key\]/);
  assert.match(source, /delete state\.unseenAt\[key\];\}/, 'seeing a boss alive must clear the unseen timer');
});

test('staying inside the map without progress is bounded', () => {
  assert.match(source, /INFINITE_BLOCK_MAX_MS\s*=\s*90000/);
  assert.match(source, /infinite_bad_rows_over_90s/);
  assert.match(source, /infinite_scene_blocked_over_90s/);
  assert.match(source, /INFINITE_ENTRY_BACKOFF_MS\s*=\s*5000/);
  assert.match(source, /infinite_entry_backoff/);
});

test('giving up cannot loop back into the completion path', () => {
  assert.match(source, /state\.gaveUp=true/);
  assert.match(source, /if\(state\.gaveUp\)\{/);
  assert.match(source, /infinite_gave_up_leave_map/);
  assert.match(source, /state\.gaveUp=false;/, 'a fresh entry or a new day must clear the flag');
});

test('a handoff from an older build is healed before use', () => {
  // Without this a live bundle swap leaves `unseenAt` undefined and every tick
  // throws inside handleInfinite, parking the module at reason='error'.
  assert.match(source, /for\(const key of \['witnessed','defeated','diedAt','unseenAt'\]\)/);
  assert.match(source, /inf\.gaveUp=inf\.gaveUp===true/);
});

test('the stuck reason is translated for the dashboard', () => {
  assert.match(source, /function infiniteDiagnosis\(\)/);
  assert.match(source, /infiniteDiagnosis:infiniteDiagnosis\(\)/);
  assert.match(source, /infiniteExit:\{pending:/);
  // Every bounded policy above must have a readable line, or the dashboard shows
  // a raw key again.
  for (const reason of ['infinite_exit_retry_', 'infinite_waiting_exit_retry', 'infinite_complete_outside_map', 'infinite_scene_blocked', 'infinite_bad_rows', 'infinite_gave_up', 'infinite_bosses_'])
    assert.ok(source.includes(reason), 'missing diagnosis branch for ' + reason);
});
