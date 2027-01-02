import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
test('alive counts only live monsters, no Object.keys', () => {
  // frozen-exit: normalize array/object monsters, skip invalid and
  // proven-dead (guarded hp<=0) entries; unreadable hp counts as alive.
  assert.match(src, /const monsterList=isArr\(monsters\)\?monsters:\(monsters\?Object\.values\(monsters\):\[\]\);\s*for\(const m of monsterList\)\{if\(m&&typeof m==='object'&&m\.isValid===false\)continue;\s*const mhp=m\?\.property\?\.get\?\.\('hp'\);\s*if\(isArr\(mhp\)&&mhp\[0\]!==null&&mhp\[0\]!==''&&numOf\(mhp\[0\]\)<=0\)continue;alive\+\+;\}/);
  assert.doesNotMatch(src, /Object\.keys\(monsters\)\.length/);
});
