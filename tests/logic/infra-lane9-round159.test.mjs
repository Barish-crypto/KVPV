/* Làn 9 vòng 159: At family sweep.
 *   node --test tests/logic/infra-lane9-round159.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('At family bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /registeredAt: spec\.registeredAt/);
  assert.match(src, /lastRestartAt: entry\.lastRestartAt/);
});
