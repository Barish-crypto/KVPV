import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('HITRUN exposes statusLite and pacing uses it', () => {
  assert.match(read('04-engine.mjs'), /statusLite:\(\)=>\(\{running:S\.running,phase:S\.phase,reason:S\.reason,bossId:S\.bossId,/);
  assert.match(read('00-skill-pacing.mjs'), /KVPV_HITRUN1\?\.statusLite\?\.\(\)/);
});
test('gate modules use HITRUN statusLite', () => {
  for (const f of ['14-eight-floor.mjs','16-strongest-team.mjs','20-daily-trial.mjs','01-quest-priority.mjs'])
    assert.match(read(f), /statusLite\?\.\(\)/, f);
});
test('09-modes uses HITRUN statusLite', () => { assert.match(read('09-modes.mjs'), /statusLite\?\.\(\)/); });
test('18-supervisors uses HITRUN statusLite', () => {
  assert.match(read('18-supervisors.mjs'), /statusLite\?\.\(\)/);
});
test('33-progress-planner uses HITRUN statusLite', () => {
  assert.match(read('33-progress-planner.mjs'), /statusLite\?\.\(\)/);
});
test('remaining running probes use statusLite', () => {
  for (const f of ['02-scene.mjs','23-beast-island.mjs','24-summon-boss.mjs','26-fabao-fast.mjs','28-appearance-auto.mjs','29-quest-goals.mjs'])
    assert.match(read(f), /statusLite\?\.\(\)/, f);
});
