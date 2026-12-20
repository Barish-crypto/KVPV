/* Lane 20 safety round 44 (2026-12-20): halt record no raw actor.
 * localStorage spend halt stored raw actor id. Store a hash;
 * restore compares hash. Mount buy senders: none. Halt heal
 * audited sound.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('spend halt persists actor hash not raw id', () => {
  const s = fs.readFileSync(path.join(ROOT, 'esm/modules/02-scene.mjs'), 'utf8');
  assert.match(s, /actorHash/);
  assert.doesNotMatch(s, /spendHalt=\{[^}]*actor:cur\.actor/);
});
