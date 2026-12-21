/* Làn 9 vòng 32: sampleVisualGovernor không dựng full visualStatus mỗi 100ms.
 *   node --test tests/logic/infra-lane9-round32.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('governor sample returns governor slice only', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-skill-async-observer.mjs'), 'utf8');
  assert.doesNotMatch(src, /return visualStatus\(\)\.governor;/);
  assert.match(src, /function governorStatus\(\)\{/);
  assert.match(src, /governor:governorStatus\(\),/);
});
