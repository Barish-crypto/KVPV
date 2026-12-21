/* Lane 8 round 5 (2026-12-20, Abigail live: don't train world map too much).
 * Before: 3x90s train + 60s rest = 82% duty, yield only quest-turnin/
 * daily/red-dot/lease/panel.
 * After: 2x90s + 120s rest (60%), every 2nd rest 300s (46% over 2 cycles),
 * plus event-hold and beast-reward yield signals.
 *   node --test tests/logic/farm-lane8-round5.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('world train duty cycle is capped well below half over two cycles', () => {
  assert.match(farm, /const FARM_MAX_SLICES=2,FARM_REST_MS=120000,FARM_LONG_REST_MS=300000;/);
  assert.match(farm, /const longRest=F\.rests%2===0\|\|ratioOver\|\|watchdogLong;/);
  assert.match(farm, /F\.restKind=watchdogLong\?'watchdog_long':ratioOver\?'ratio_long':longRest\?'long':'short';/);
});

test('reward work pulls farm off the world map', () => {
  assert.match(farm, /try\{if\(cachedHold\(\)\)return 'event';\}catch\(_\)\{\}/);
  assert.match(farm, /if\(b\?\.enabled!==false&&\(\(q\?\.boss\?\.remaining\|\|0\)>0\|\|\(q\?\.phoenix\?\.remaining\|\|0\)>0\)\)F\.beastSignal='beast_reward';/);
  // Beast status is snapshot-heavy: signal cached 10s, not per tick.
  assert.match(farm, /if\(now-F\.beastCheckedAt>=10000\)/);
});

test('farm yield order follows P1 ranks: event > daily_trial > quest > daily', () => {
  const event = farm.indexOf("return 'event'");
  const trial = farm.indexOf("return 'daily_trial'");
  const quest = farm.indexOf("return 'quest'");
  const daily = farm.indexOf("return 'daily'");
  assert.ok(event > 0 && trial > event && quest > trial && daily > quest);
});
