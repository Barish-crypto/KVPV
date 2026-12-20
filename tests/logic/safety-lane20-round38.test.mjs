/* Lane 20 safety round 38 (2026-12-20): dwell cap.
 * skippedCloseMs configurable to 300s left a paid popup open
 * for native timers. Cap 30s. eupXl/xlRiseAddLev audited:
 * material progression, owner lane.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('skippedCloseMs capped at 30s', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/22-confirm-popups.mjs'), 'utf8');
  assert.match(s, /ms>30000\)throw Error\('Confirm popups skippedCloseMs must be 0\.\.30000'\)/);
});
