/* Abigail 2026-12-14: all modules stay continuously ON; monitor must not flap. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('night TQ-only is opt-in, modules stay on at night by default', () => {
  const s = read('esm/modules/00-far-scope.mjs');
  // Default off on fresh tab; a user-enabled nightAuto survives hot-reload.
  assert.match(s, /nightAuto:W\.KVPV_TQ_FOCUS\?\.nightAuto===true/);
  assert.doesNotMatch(s, /TQ_FOCUS=\{[^}]*nightAuto:true/);
});

test('monitor on = enabled, transient waiting reason does not show TAT', () => {
  const s = read('live/core.cjs');
  assert.doesNotMatch(s, /enabled===true&&[a-z]+\.reason!=='night_tq_only'/);
  assert.doesNotMatch(s, /enabled===true&&!tqFocus\.blocked/);
  assert.match(s, /daily\.owner==='red-dot'/);
});

test('rearm has backoff, no 1s start/stop flapping loop', () => {
  const s = read('esm/modules/72-desktop-control.mjs');
  assert.match(s, /REARM_COOLDOWN_MS=15000/);
  assert.match(s, /rearmAt\.set\(file,Date\.now\(\)\)/);
});
