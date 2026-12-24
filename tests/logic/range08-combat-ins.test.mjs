import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 combatIns/actorDead/liveActorId helper', () => {
  assert.equal((src.match(/actorDead\(/g) || []).length, 10);
  assert.equal((src.match(/liveActorId\(/g) || []).length, 6);
});
