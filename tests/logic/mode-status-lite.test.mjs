import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('MODE statusLite used by gate callers', () => {
  assert.match(read('09-modes.mjs'), /statusLite:\(\)=>\(\{mode:S\.mode/);
  for (const f of ['17-linh-lung-th.mjs','31-map-task-radar.mjs','90-self-invincibility.mjs'])
    assert.match(read(f), /MODE\?\.statusLite\?\.\(\)/, f);
});
test('07/85 use statusLite', () => {
  assert.match(read('07-tuyet-hoc.mjs'), /statusLite\?\.\(\)/);
  assert.match(read('85-le-hoi-khu-thu-boss.mjs'), /statusLite\?\.\(\)/);
});
