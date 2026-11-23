import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { TU_VUOT_WAVE_GATE, tuVuotWaveReady } from '../esm/modules/03-daily-core.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('tu vuot opens after 3 accumulated waves instead of the full stage requirement', () => {
  assert.equal(TU_VUOT_WAVE_GATE, 3);

  // A stage asking for 12 kills must still open at 3 waves.
  assert.equal(tuVuotWaveReady(0, 12), false);
  assert.equal(tuVuotWaveReady(2, 12), false);
  assert.equal(tuVuotWaveReady(3, 12), true);
  assert.equal(tuVuotWaveReady(9, 12), true);

  // Short stages are not made stricter than the native requirement.
  assert.equal(tuVuotWaveReady(1, 2), false);
  assert.equal(tuVuotWaveReady(2, 2), true);

  // Unknown / invalid counts never open the stage.
  assert.equal(tuVuotWaveReady(undefined, 12), false);
  assert.equal(tuVuotWaveReady(NaN, 12), false);
  assert.equal(tuVuotWaveReady('abc', 12), false);
  assert.equal(tuVuotWaveReady(3, undefined), true);
});

test('canonical tuVuotIdle checks the wave gate before writing native auto', () => {
  const source = read('esm/modules/03-daily-core.mjs');
  const start = source.indexOf('function tuVuotIdle()');
  const gate = source.indexOf('if(!tuVuotWaveReady(d.m.curWare,d.needed))return false;', start);
  const auto = source.indexOf('d.m.auto=true;', start);
  assert.ok(start >= 0 && gate > start && auto > gate, 'wave gate must precede native auto enable');
  assert.ok(!source.slice(start, auto).includes('Number(d.m.curWare)>=d.needed'), 'full needed check must be removed from idle gate');
});

test('legacy scheduler uses the same 3-wave gate', () => {
  const source = read('esm/modules/04-engine.mjs');
  const start = source.indexOf('function tuVuotIdle()');
  const gate = source.indexOf('if(!engineTuVuotWaveReady(d.m.curWare,d.needed))return false;', start);
  const auto = source.indexOf('d.m.auto=true;', start);
  assert.ok(start >= 0 && gate > start && auto > gate, 'legacy wave gate must precede native auto enable');
  assert.match(source, /const ENGINE_TU_VUOT_WAVE_GATE=3;/);
  assert.match(source, /Math\.min\(ENGINE_TU_VUOT_WAVE_GATE,raw\)/);
});

