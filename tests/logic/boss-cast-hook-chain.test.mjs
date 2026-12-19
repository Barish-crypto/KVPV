import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('boss combat wrappers declare chain markers', () => {
  const s = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
  assert.match(s, /__KVPV_BOSS_CAST_HOOK==='tq-cast'/);
  assert.match(s, /__KVPV_BOSS_CAST_HOOK==='boss-dodge'/);
});
test('tiankiep prototype hook declares chain marker', () => {
  const s = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
  assert.match(s, /__KVPV_TIANKIEP_HOOK===key/);
});
test('visual tween wrapper unwraps on reload', () => {
  const s = readFileSync(new URL('../../esm/modules/00-skill-async-observer.mjs', import.meta.url), 'utf8');
  assert.match(s, /__KVPV_VISUAL_TWEEN_HOOK/);
});
