/* Tien Ton (74) and Tien Duyen (86) entry ignored a 62 hold for another
 * big event; overlapping windows could steal the stage.
 *   node --test tests/logic/event-tienton-tienduyen-hold.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('tien ton / tien duyen yield other-event hold', () => {
  assert.match(read('74-tien-ton-native-auto.mjs'), /waiting_event_hold/);
  assert.match(read('86-tien-duyen-dai-chien.mjs'), /waiting_event_hold/);
});
