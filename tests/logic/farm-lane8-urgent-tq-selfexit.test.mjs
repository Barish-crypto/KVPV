/* Lane 8 urgent 2026-12-23 09:29 VN: TQ cast a few skills then self-exited.
 * Blind-exit branch ignored cast recency; quest hold lastLiveAt only
 * updated while gate blocked. Never exit live boss being cast at.
 *   node --test tests/logic/farm-lane8-urgent-tq-selfexit.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const modes = readFileSync(path.join(ROOT, 'esm/modules/09-modes.mjs'), 'utf8');
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('blind exit blocked by recent cast on live boss', () => {
  assert.match(modes, /if\(alive>0&&now-lastFarCastAt<exitWaitMs\)return false;/);
});
test('lastLiveAt tracked every tick inside TQ', () => {
  const track = tq.indexOf('autoVuot.lastLiveAt=Date.now();');
  const gate = tq.indexOf('const qfTick=questFirstGate();');
  assert.ok(track > 0 && gate > track, 'lastLiveAt tracked before quest gate every tick');
});
