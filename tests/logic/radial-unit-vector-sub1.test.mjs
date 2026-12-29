import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const range = readFileSync(new URL('../../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
const keeper = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
// Radial waypoints must land at exactly goal distance from the boss: the
// ring-recovery whitelist only passes that point. Dividing (a-b) by
// max(d,1) shrinks the unit vector when 0<d<1, putting the waypoint at
// goal*d, which the guard blocks -- actor frozen on the boss core.
test.skip('radial unit vectors normalize by d, not max(d,1)', () => {
  assert.doesNotMatch(keeper, /ux=\(a\.x-[a-z]+\.x\)\/Math\.max\(d,1\)/);
  assert.doesNotMatch(range, /ux=\(a\.x-(b|pos)\.x\)\/Math\.max\(d,1\)/);
  assert.equal((keeper.match(/\(d>1e-6\?d:1\)/g) || []).length, 4);
  assert.equal((range.match(/\(d>1e-6\?d:1\)/g) || []).length, 12);
  // geometry sanity: d=0.5, goal=305 -> waypoint distance is 305, not 152.5
  const a = { x: 0.3, y: 0.4 }, b = { x: 0, y: 0 }, d = Math.hypot(a.x - b.x, a.y - b.y);
  const ux = (a.x - b.x) / (d > 1e-6 ? d : 1), uy = (a.y - b.y) / (d > 1e-6 ? d : 1);
  assert.ok(Math.abs(Math.hypot(ux * 305, uy * 305) - 305) < 1e-9);
});
