/* Lane 18 PvP round 98: no integration-checklist doc at this base;
 * lane knowledge lives in skill kvpv-pvp. Pin docs presence.
 *   node --test tests/logic/pvp-lane18-round98.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('docs baseline', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/module-layers.json')));
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/native-hooks.json')));
});
