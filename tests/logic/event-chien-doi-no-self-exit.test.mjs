/* Chien Doi scene type 82 (16-strongest-team inside) missing from insideEventMap:
 * its own reservation hold would exit it via yieldStage.
 *   node --test tests/logic/event-chien-doi-no-self-exit.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
test('insideEventMap chien_doi scene 82', () => {
  assert.match(src, /if\(key==='chien_doi'\)return type===82;/); // key = event?.key hoisted in insideEventMap
});
