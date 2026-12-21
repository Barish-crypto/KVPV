/* Làn 9 vòng 56 (tình huống): hai job cùng band, một hay fail — fallback ưu tiên okRate cao.
 *   node --test tests/logic/infra-lane9-round56.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

test('fallback tie-breaks by okRate', () => {
  const src = fs.readFileSync(path.join(ROOT, 'esm/modules/00-bot-manager.mjs'), 'utf8');
  assert.match(src, /\(plannerOkRates\.get\(String\(b\.id\)\) \?\? 0\.5\) - \(plannerOkRates\.get\(String\(a\.id\)\) \?\? 0\.5\)/);
});
