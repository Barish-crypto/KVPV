import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const s=fs.readFileSync(new URL('../../esm/modules/62-event-priority.mjs',import.meta.url),'utf8');
const daily=fs.readFileSync(new URL('../../esm/modules/03-daily-core.mjs',import.meta.url),'utf8');
test('Boss Chien Tuyen 12:00 reservation does not block its own entry lease',()=>{
  assert.match(daily,/tientuyen.*12:00-12:25.*21:30-22:00/);
  assert.match(s,/S\.hold\.key!=='tientuyen'.*acquire/);
  assert.match(s,/tientuyen.*release.*62-event-priority/);
});
