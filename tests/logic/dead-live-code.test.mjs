import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('dead live/background helpers removed', () => {
  assert.ok(!readFileSync(new URL('../../edge-addon/background.js', import.meta.url), 'utf8').includes('lastMonitorRows'));
  assert.ok(!readFileSync(new URL('../../live/core.cjs', import.meta.url), 'utf8').includes('sameModuleSet'));
});
test('dead live locals removed', () => {
  const core = readFileSync(new URL('../../live/core.cjs', import.meta.url), 'utf8');
  assert.ok(!core.includes('launched'));
});
