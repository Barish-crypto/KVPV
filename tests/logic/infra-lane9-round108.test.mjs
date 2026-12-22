/* Làn 9 vòng 108 (tình huống): net/health counters tràn.
 *   node --test tests/logic/infra-lane9-round108.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('net health counters bounded', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.doesNotMatch(src, /(netWatch\.attempts|entry\.(failures|restarts))\+\+/);
});
