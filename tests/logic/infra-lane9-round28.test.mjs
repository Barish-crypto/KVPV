/* Làn 9 vòng 28: orbit timer tick không dựng full maStatus mỗi nhịp.
 *   node --test tests/logic/infra-lane9-round28.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('orbit timer path returns lite, sync path keeps full status', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-pacing.mjs'), 'utf8');
  assert.match(src, /schedule\(\(\)=>orbitTick\(true\),ma\.intervalMs\)/,
    'timer callback marks itself timer-driven');
  assert.match(src, /return forTimer\?maLite\(\):maStatus\(scope\);/,
    'success path lite for timer, full for sync caller');
  assert.match(src, /sync:orbitTick/, 'public sync unchanged');
});
