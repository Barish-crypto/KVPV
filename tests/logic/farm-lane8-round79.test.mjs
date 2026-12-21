/* Lane 8 round 79 (2026-12-22) scenario: tower scope changes
 * mid-session (Thien Quan -> Linh Lung handoff). loop.scopeChanges
 * counts it separately from plain exits.
 *   node --test tests/logic/farm-lane8-round79.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');

test('scopeChanges counted and exposed', () => {
  assert.match(tq, /loop:\{stages:0,exits:0,scopeChanges:0,/);
  assert.match(tq, /autoVuot\.loop\.exits\+\+;autoVuot\.loop\.scopeChanges\+\+;/);
  assert.match(tq, /scopeChanges:autoVuot\.loop\.scopeChanges\|\|0,/);
});
