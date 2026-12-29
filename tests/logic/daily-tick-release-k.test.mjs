import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');
test.skip('daily tick releases scene lease without undefined k', () => {
  assert.doesNotMatch(src, /release\?\.\('daily',k\);\n        \/\/ Night pause/);
  assert.match(src, /release\?\.\('daily',job\?\.type\|\|'night-pause'\)/);
  assert.match(src, /release\?\.\('daily',job\?\.type\|\|'far-tower'\)/);
});
