import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('guard removal: farRingGate always clear', () => {
  assert.ok(read('esm/modules/43-context-brain.mjs').includes("function farRingGate(options){return {decision:'clear',allow:true,reason:'guard_removed'"));
});
