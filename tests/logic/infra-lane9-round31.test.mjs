/* Làn 9 vòng 31: observer scan cache inventory theo signature rows.
 *   node --test tests/logic/infra-lane9-round31.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('observer scan skips inventory rebuild when rows unchanged', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.match(src, /let scanSignature='';/);
  assert.match(src, /if\(signature!==scanSignature\)\{/);
  assert.match(src, /S\.checks = Math\.min\(S\.checks \+ 1, 1e9\);S\.updatedAt=Date\.now\(\);/,
    'heartbeat/checks still advance on cached scans');
});
