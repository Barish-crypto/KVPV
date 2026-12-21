/* Live 2026-12-21: [HITRUN] Error spam at error level for expected game
 * states (Movement disabled by game x34, Character is dead/died x8,
 * Scene changed x6 of 64 recent errors). Those are normal safety stops:
 * info level, deduped per reason per minute, stop behaviour unchanged.
 * Real faults still console.error with stack. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = fs.readFileSync(path.join(ROOT, 'esm/modules/04-engine.mjs'), 'utf8');

test('expected hitrun stops log info deduped, faults stay error', () => {
  for (const reason of ['Movement disabled by game', 'Character is dead',
    'Character died', 'Scene changed', 'Boss target lost',
    'HP format unavailable', 'Position disappeared'])
    assert.ok(src.includes(reason), reason);
  assert.match(src, /console\.info\('\[HITRUN\] Safety stop \(expected\):',S\.lastError\)/);
  assert.match(src, /S\._expectedStopReason!==S\.lastError\|\|nowMs-Number\(S\._expectedStopAt\|\|0\)>=60000/);
  assert.match(src, /\}else console\.error\('\[HITRUN\] Error:',e\.stack\|\|e\);/);
  // Stop behaviour identical for every catch path.
  assert.match(src, /stop\('Safety stop: '\+S\.lastError\);/);
});
