import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
test('08 entryManual/eventHold all sites', () => {
  assert.equal((src.match(/W\.KVPV_ENTRY_POLICY/g) || []).length, 1);
  assert.equal((src.match(/W\.KVPV_EVENT_PRIORITY/g) || []).length, 1);
});
