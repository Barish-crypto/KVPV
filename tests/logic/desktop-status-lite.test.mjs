import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../esm/modules/' + f, import.meta.url), 'utf8');
test('DESKTOP_CONTROL statusLite used by gate readers', () => {
  assert.match(read('72-desktop-control.mjs'), /statusLite:\(\)=>\(\{reason,profileSource,companionRole/);
  assert.match(read('09-modes.mjs'), /DESKTOP_CONTROL\?\.statusLite\?\.\(\)/);
});
