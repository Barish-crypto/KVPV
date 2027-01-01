/* Lane 18 PvP round 93: the Arena quest markers that lived in
 * 04-engine now live in the remaining Arena executor,
 * 38-reborn-executors; 04 itself stays deleted.
 *   node --test tests/logic/pvp-lane18-round93.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
const pin04Gone = () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
};

test('arena quest markers present in 38; 04 removed', () => {
  pin04Gone();
  const s = read('38-reborn-executors.mjs');
  assert.match(s, /challengeArena/);
  assert.match(s, /flushArena/);
});
