/* Lane 20 safety round 45 (2026-12-20): guardHealth thresholds.
 * Size component used stale >=50/>=60; now >=56/>=65 matching
 * round-40 coverage. Title senders audited: setTitle blocked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('guardHealth size thresholds current', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /guardSizes\?\.purchase>=56&&noTouchState\.guardSizes\?\.destructive>=65/);
});
