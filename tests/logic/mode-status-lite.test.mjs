import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('MODE statusLite used by gate callers', () => {
  assert.match(read('09-modes.mjs'), /statusLite:\(\)=>\(\{mode:S\.mode/);
  // Gate callers read KVPV_MODE.statusLite (31 via W., 90 via globalThis.);
  // 17-linh-lung-th reads its own tower statusLite, not MODE's.
  for (const f of ['31-map-task-radar.mjs','90-self-invincibility.mjs'])
    assert.match(read(f), /KVPV_MODE\?\.statusLite\?\.\(\)/, f);
});
test('85 uses statusLite', () => {
  // 07-tuyet-hoc was removed with the old cast stack (Singularity);
  // 85 still gates on statusLite snapshots.
  assert.match(read('85-le-hoi-khu-thu-boss.mjs'), /statusLite\?\.\(\)/);
});
