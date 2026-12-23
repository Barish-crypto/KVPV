/* Delegated entry owners (75 boat, 71 kiem-khieu, e25 siege) bypassed the
 * daily label under their own hold but ignored a hold for another big
 * event, so overlapping windows could steal the stage.
 *   node --test tests/logic/event-entry-other-hold.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('entry owners yield other-event holds', () => {
  assert.match(read('75-dragon-boat-auto.mjs'), /waiting_event_hold/);
  assert.match(read('71-kiem-khieu.mjs'), /hold\?\.\(\)\?\.key/);
  assert.match(read('05-event-manager.mjs'), /holdKey==='sa_thanh'/);
});
