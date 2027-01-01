import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('HITRUN removed with 04-engine; pacing probes via statusLite', () => {
  assert.ok(!existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), '04-engine removed');
  assert.ok(!readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  const mods = readdirSync(new URL('../../esm/modules/', import.meta.url)).filter(f => f.endsWith('.mjs'));
  assert.ok(!mods.some(f => read(f).includes('KVPV_HITRUN')), 'no HITRUN API remains in any module');
  assert.match(read('00-skill-pacing.mjs'), /statusLite\?\.\(\)/);
});
test('gate modules probe via statusLite (16/24 HITRUN probe removed)', () => {
  for (const f of ['14-eight-floor.mjs','01-quest-priority.mjs'])
    assert.match(read(f), /statusLite\?\.\(\)/, f);
  // 20 exposes its own statusLite; 16/24 no longer probe a HITRUN status.
  assert.match(read('20-daily-trial.mjs'), /statusLite\(\)\{/);
  for (const f of ['16-strongest-team.mjs','24-summon-boss.mjs'])
    assert.ok(!read(f).includes('KVPV_HITRUN'), f + ' has no HITRUN probe');
});
test('09-modes probes via statusLite', () => { assert.match(read('09-modes.mjs'), /statusLite\?\.\(\)/); });
test('18-supervisors probes via statusLite', () => {
  assert.match(read('18-supervisors.mjs'), /statusLite\?\.\(\)/);
});
test('33-progress-planner probes via statusLite', () => {
  assert.match(read('33-progress-planner.mjs'), /statusLite\?\.\(\)/);
});
test('remaining running probes use statusLite', () => {
  for (const f of ['02-scene.mjs','23-beast-island.mjs','26-fabao-fast.mjs','28-appearance-auto.mjs','29-quest-goals.mjs'])
    assert.match(read(f), /statusLite\?\.\(\)/, f);
});
