/* Quiz stage reservation (62): Tam Tien Van Dao must reserve the stage
 * when the native copy state reports it open, so daily work yields before
 * the window instead of blocking 60-quiz-auto autoJoin.
 *   node --test tests/logic/event-quiz-reservation.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../esm/modules/62-event-priority.mjs', import.meta.url), 'utf8');
const mgr = readFileSync(new URL('../../esm/modules/05-event-manager.mjs', import.meta.url), 'utf8');

test('tam_tien is a known reservation key gated on native quiz state', () => {
  assert.match(src, /tam_tien:true/);
  assert.match(src, /e\.key==='tam_tien'&&Number\(globalThis\._Ba\?\._sst\?\._ist\?\.inst\?\.getCpSceneStateByType\?\.\(69\)\?\.\[2\]\)===2/);
  assert.match(mgr, /tam_tien:\['auto','60-quiz-auto/);
  assert.match(mgr, /tien_ma:\['partial-auto','62-event-priority/);
  assert.match(mgr, /diet_tho_hao:\['partial-auto','62-event-priority/);
});
