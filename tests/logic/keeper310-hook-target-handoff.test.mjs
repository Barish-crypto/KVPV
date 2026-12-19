import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-range-keeper310.mjs', import.meta.url), 'utf8');
// The moveTo guard closure captures role/target at install. Early-returning
// on mover identity alone left the guard comparing against the old boss
// after a handoff: safe=false, native chase into the new boss unblocked.
test('keeper310 guard re-installs when role/target changes on same mover', () => {
  assert.match(src, /hook\?\.m===mover&&hook\.role===role&&hook\.target===target\)return/);
  assert.match(src, /hook=\{m:mover,own,fn:mover\.moveTo,role,target\}/);
  assert.match(src, /hook=\{m:mover,own,fn:legacy,role,target\}/);
});
// resyncExit sets the 15s anti-shuttle cooldown when back on 305; the same
// tick's targetOk branch used to clear it, making the cooldown dead code.
test('keeper310 targetOk does not clear resync anti-shuttle cooldown', () => {
  assert.match(src, /if\(targetOk\)\{S\.resyncStartAt=0;S\.resyncAnchorKey='';S\.resyncTouchedAt=0;endResyncTap\(\);\}/);
  assert.match(src, /S\.resyncCooldownUntil=now\+C\.resyncExitCooldownMs/);
});
