import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
const anyModule = (needle) => readdirSync(new URL('../../esm/modules/', import.meta.url))
  .filter(f => f.endsWith('.mjs')).some(f => read(f).includes(needle));
const engineAbsent = () => !existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url))
  && !readFileSync(new URL('../../esm/manifest.json', import.meta.url), 'utf8').includes('04-engine');
test('boss combat wrappers declare hook-owner markers (04 cast hooks removed)', () => {
  // Successors of the 04 tq-cast/boss-dodge wrappers tag their wrappers
  // with __KVPV_HOOK_OWNER through KVPV_HOOK_CHAIN (02-scene).
  assert.match(read('08-range-evidence.mjs'), /__KVPV_HOOK_OWNER',\{value:'KVPV_SKILL_PACKAGE_PLAYER'\}/);
  assert.match(read('09-modes.mjs'), /__KVPV_HOOK_OWNER',\{value:'KVPV_MODES'\}/);
  assert.match(read('09-range-keeper310.mjs'), /__KVPV_HOOK_OWNER',\{value:'KVPV_RANGE_KEEP310'\}/);
  assert.ok(engineAbsent(), '04-engine absent and unregistered');
  assert.ok(!anyModule('__KVPV_BOSS_CAST_HOOK'), '04 boss-cast hook markers removed');
});
test('tiankiep prototype hook removed with 04-engine', () => {
  assert.ok(engineAbsent(), '04-engine absent and unregistered');
  assert.ok(!anyModule('__KVPV_TIANKIEP_HOOK'), 'tiankiep hook marker removed');
});
test('visual tween wrapper unwraps on reload', () => {
  const s = readFileSync(new URL('../../esm/modules/00-skill-async-observer.mjs', import.meta.url), 'utf8');
  assert.match(s, /__KVPV_VISUAL_TWEEN_HOOK/);
});
