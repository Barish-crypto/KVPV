import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/00-skill-pacing.mjs', import.meta.url), 'utf8');
test('maMove reads HITRUN status once', () => {
  assert.equal((src.match(/KVPV_HITRUN1\?\.status\?\.\(false\)/g)||[]).length,1);
});
