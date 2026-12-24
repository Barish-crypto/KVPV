import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyModule, filterModules, applyToggle } from './module-toggle-panel.mjs';

test('safety locked, manual-only, unsupported, toggle', () => {
  assert.equal(classifyModule('00-spending-policy').canToggle, false);
  assert.equal(classifyModule('17-linh-lung-th').kind, 'manual-only');
  assert.equal(classifyModule('x', false).kind, 'unsupported');
  assert.equal(applyToggle({}, '03-daily', false).applied, true);
  assert.equal(applyToggle({}, '16-phu-van-th', true).applied, false);
  assert.equal(filterModules([{ id: '03-daily', label: 'Daily' }], 'dai').length, 1);
});
