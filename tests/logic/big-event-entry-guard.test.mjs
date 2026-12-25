import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
globalThis.window = globalThis;
const sceneMod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?big-event=1');

test('big event entry pierces scene-entry arbiter defer (Vinh Du live 2026-12-25)', () => {
  let now = 1000000;
  const arb = sceneMod.createSceneEntryArbiter({ now: () => now });
  arb.record([2998, 1], true); // farm/train entry in flight
  now += 100;
  for (const map of [2162, 8501, 2181, 7101, 2151, 2152]) {
    const d = arb.decide([map, 1]);
    assert.equal(d.action, 'pass', `map ${map}`);
    assert.equal(d.reason, 'big_event_rank1');
  }
  // dynamic Tu La map via event-hold flag
  assert.equal(arb.decide([9999, 1], null, { bigEvent: true }).action, 'pass');
  // ordinary entry still defers behind in-flight
  assert.equal(arb.decide([2061, 1]).action, 'defer');
  assert.ok(sceneMod.BIG_EVENT_ENTRY_MAPS.includes(2162));
});

test('wrapper retries rank-1 entry when native pending gate refuses', () => {
  const src = read('esm/modules/02-scene.mjs');
  assert.match(src, /scheduleBigEventRetry\(this,original,args\)/);
  assert.match(src, /attempts>=40/);
  assert.match(src, /KVPV_EVENT_PRIORITY\?\.hold/);
  assert.match(src, /__KVPV_LAST_TRUSTED_INPUT_AT/);
});
