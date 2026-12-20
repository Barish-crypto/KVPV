/* Lane 8 round 8 (2026-12-20): round 7 acted on ratio, round 8 measures
 * how fast farm actually yields and keeps the ratio window sliding.
 *   node --test tests/logic/farm-lane8-round8.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('yield latency is measured with a running max', () => {
  assert.match(farm, /F\.yieldLatencyMs=Math\.max\(0,now-F\.checkedAt\);/);
  assert.match(farm, /if\(F\.yieldLatencyMs>F\.yieldLatencyMaxMs\)F\.yieldLatencyMaxMs=F\.yieldLatencyMs;/);
  assert.match(farm, /yieldLatencyMaxMs:S\.farm\.yieldLatencyMaxMs,/);
});

test('train ratio window slides instead of accumulating forever', () => {
  assert.match(farm, /if\(F\.trainMs\+F\.restMs>3600000\)\{F\.trainMs=Math\.round\(F\.trainMs\/2\);F\.restMs=Math\.round\(F\.restMs\/2\);\}/);
});
