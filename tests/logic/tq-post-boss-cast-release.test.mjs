/* Rivera live: "sau khi đánh xong boss thiên quan thì bị kẹt cast".
 * Post-boss centre tap finishes (doneKey latched) while the native target
 * still points at the dead boss (hp<=0): centreTapTick returned true
 * forever and the 08 tick returned on it every tick, so the cast session
 * never released and nothing fell through to exit/next-wave handling.
 * Dead entities also stayed counted as "alive" monsters in 11/09, which
 * blocked the complete+empty auto clear and frozen-stage exit.
 *   node --test tests/logic/tq-post-boss-cast-release.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const range = readFileSync(path.join(ROOT, 'esm/modules/08-range-evidence.mjs'), 'utf8');
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
const modes = readFileSync(path.join(ROOT, 'esm/modules/09-modes.mjs'), 'utf8');

test('finished post-boss tap releases instead of owning every tick', () => {
  // doneKey latch must signal "done, fall through" (false), never park cast.
  assert.match(range, /if\(!probe&&ct\.doneKey===key\)\{setReason\('centre_tap_done'\);return false;\}/);
  assert.doesNotMatch(range, /doneKey===key\)\{setReason\('centre_tap_done'\);return true;\}/);
});

test('dead-boss target releases the cast session once the tap is done', () => {
  assert.match(range, /if\(centreTapTick\(r,scope,bossTarget,bossKey\)\)return;\s*unlisten\(\);setReason\('post_boss_dead_target_released'\);return;/);
});

test('stage-wave cast path never treats a dead target as castable', () => {
  assert.match(range, /const stageWave=\(scope\?\.kind===STAGE_KIND&&scope\?\.inside===true&&boolOf\(r\.c\?\.target\)&&\s*numOf\(prop\(r\.c\.target,'type'\)\)===1&&targetAlive&&!targetEligible\)/);
});

test('centre tap adds no second skill sender', () => {
  const start = range.indexOf('function centreTapTick(');
  const end = range.indexOf('function stop(', start);
  assert.ok(start > 0 && end > start);
  assert.doesNotMatch(range.slice(start, end), /\.combat\(|selectSkill\(/);
});

test('TQ live-monster count excludes proven-dead entities, unknown counts alive', () => {
  assert.match(tq, /function monsterAlive\(m\)\{if\(!m\|\|typeof m!=='object'\)return true;if\(m\.isValid===false\)return false;\s*const hp=m\.property\?\.get\?\.\('hp'\);return !\(Array\.isArray\(hp\)&&hp\[0\]!==null&&hp\[0\]!==''&&Number\(hp\[0\]\)<=0\);\}/);
  assert.match(tq, /function liveMonsters\(\)\{\s*const mo=W\._Ba\?\._\$a\?\._yo\?\.ins\?\.monsters;if\(!mo\)return 0;\s*const list=Array\.isArray\(mo\)\?mo:Object\.values\(mo\);\s*let n=0;for\(const m of list\)if\(monsterAlive\(m\)\)n\+\+;return n;\s*\}/);
  // No remaining raw length count of the monsters collection in module 11.
  assert.doesNotMatch(tq, /monsters\?\(Array\.isArray\(monsters\)\?monsters\.length:Object\.keys\(monsters\)\.length\):0/);
  assert.doesNotMatch(tq, /smon\?\(Array\.isArray\(smon\)\?smon\.length:Object\.keys\(smon\)\.length\):0/);
});

test('frozen-stage exit counts only living monsters', () => {
  assert.match(modes, /const monsterList=isArr\(monsters\)\?monsters:\(monsters\?Object\.values\(monsters\):\[\]\);\s*for\(const m of monsterList\)\{if\(m&&typeof m==='object'&&m\.isValid===false\)continue;\s*const mhp=m\?\.property\?\.get\?\.\('hp'\);\s*if\(isArr\(mhp\)&&mhp\[0\]!==null&&mhp\[0\]!==''&&numOf\(mhp\[0\]\)<=0\)continue;alive\+\+;\}/);
});
