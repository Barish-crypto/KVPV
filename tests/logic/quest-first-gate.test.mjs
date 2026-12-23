import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('manual-only far gate: Linh Lung/Phu Van need overlay session', () => {
  const src = read('esm/modules/43-context-brain.mjs');
  assert.ok(src.includes('manual_overlay_required_'));
  assert.ok(!src.includes("reason:'guard_removed'"));
});
