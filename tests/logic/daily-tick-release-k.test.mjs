import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/03-daily-core.mjs', import.meta.url), 'utf8');
const eng = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
test('daily tick releases scene lease without undefined k', () => {
  assert.doesNotMatch(src, /release\?\.\('daily',k\);\n        \/\/ Night pause/);
  assert.match(src, /const k = job\?\.type \|\| '\?';[\s\S]{0,1200}release\?\.\('daily',k\)/);
  assert.match(src, /release\?\.\('daily',job\?\.type\|\|'night-pause'\)/);
  assert.ok(!eng.includes("release?.('daily',job?.type"), '04 has no daily tick copy');
});
