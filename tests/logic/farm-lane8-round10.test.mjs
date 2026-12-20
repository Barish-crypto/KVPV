/* Lane 8 round 10 (2026-12-20): boss ETA now pre-yields farm;
 * strongest-team diagnosis; farm progress watchdog verdict.
 *   node --test tests/logic/farm-lane8-round10.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const farm = read('esm/modules/12-basic-outside.mjs');
const team = read('esm/modules/16-strongest-team.mjs');

test('boss ETA under 60s pre-yields farm', () => {
  assert.match(farm, /else if\(b\?\.enabled!==false&&b\?\.nextBossEtaMs>0&&b\.nextBossEtaMs<=60000\)F\.beastSignal='beast_eta';/);
  assert.match(farm, /beast_eta:'boss Thần Thú sắp hồi, nhường trước để vào kịp',/);
});

test('strongest-team explains itself in one sentence', () => {
  assert.match(team, /diagnosis:S\.phase==='ACTIVE'\?'đang đánh boss đội mạnh nhất':/);
});

test('farm watchdog verdict distinguishes no-progress states', () => {
  assert.match(farm, /watchdog:\{verdict:S\.farm\.expZeroSlices>=2\?'no_exp_progress':\(S\.area\.members\|\|0\)===0\?'empty_spot':'progressing',/);
});
