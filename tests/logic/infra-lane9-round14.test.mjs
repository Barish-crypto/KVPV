/* Làn 9 vòng 14: attribution scene.request không module được suy ra từ
 * scene lease holder (confidence inferred), không holder thì native_unknown.
 *   node --test tests/logic/infra-lane9-round14.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
delete globalThis.KVPV_BOT_MANAGER;
const mod = await load('00-bot-manager.mjs', '?lane9r14=1');
mod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;
const attr = globalThis.KVPV_ATTRIBUTION ?? bm.attribution;

test('scene.request without module infers scene lease holder', () => {
  assert.ok(attr?.record, 'attribution exposed');
  const noHolder = attr.record({ kind: 'scene.request', module: null, reason: 'rqEtScene', target: '2201' });
  assert.equal(noHolder.module, null);
  assert.equal(noHolder.confidence, 'native_unknown');
  const lease = bm.acquire('scene', '03-daily-core.js', 30000);
  assert.ok(lease.ok ?? lease, 'scene lease acquired');
  const inferred = attr.record({ kind: 'scene.request', module: null, reason: 'rqEtScene', target: '2201' });
  assert.equal(inferred.module, '03-daily-core.js');
  assert.equal(inferred.confidence, 'inferred');
  const direct = attr.record({ kind: 'scene.request', module: '62-event-priority.js', reason: 'event' });
  assert.equal(direct.module, '62-event-priority.js', 'explicit module never overridden');
  assert.equal(direct.confidence, 'direct');
  bm.release('scene', '03-daily-core.js');
});
