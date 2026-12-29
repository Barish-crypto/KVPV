/* Lane 8 round 3 (2026-12-20): measurable evolution over round 2.
 * Before: boss level fallback silent (0 signals), tower entry press-only
 * (no confirmation), farm spot ungraded, manualInside ageless.
 * After: mismatch bool+count, confirmedEnters+pendingEntryAgeMs,
 * spotScore/spotGrade, manualInsideAgeMs.
 *   node --test tests/logic/farm-lane8-round3.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const tower = read('esm/modules/11-auto-tianquan.mjs');
const farm = read('esm/modules/12-basic-outside.mjs');
const beast = read('esm/modules/23-beast-island.mjs');

test('boss level fallback is a counted mismatch signal, not silent', () => {
  assert.match(beast, /S\.bossMismatch=!!preferred&&preferred\.level!==wanted;/);
  assert.match(beast, /if\(mismatchKey&&mismatchKey!==S\.bossMismatchKey\)\{S\.bossMismatchCount\+\+;/);
  assert.match(beast, /bossWanted:S\.bossWanted,bossMismatch:S\.bossMismatch,bossMismatchCount:S\.bossMismatchCount,/);
});

test('tower entry press is confirmed only by observed inside scope', () => {
  assert.match(tower, /autoVuot\.loop\.pendingEntryAt=Date\.now\(\);/);
  assert.match(tower, /if\(autoVuot\.loop\.pendingEntryAt&&verifiedInsideTQ\(scope\)\)\{autoVuot\.loop\.confirmedEnters\+\+;autoVuot\.lastLiveAt=Date\.now\(\);clearEntryPending\(\);clearEntryBackoff\(\);autoVuot\.loop\.entryTimeouts=0;autoVuot\.loop\.entryBackoffUntil=0;/);
  assert.match(tower, /confirmedEnters:autoVuot\.loop\.confirmedEnters,pendingEntryAgeMs:/);
  // Inside another far ring after a TQ press is rejection, not confirmation.
  assert.match(tower, /else if\(autoVuot\.loop\.pendingEntryAt&&String\(scope\.kind\)!==STAGE_KIND\)\{/);
});

test('farm spot has a numeric score and grade', () => {
  assert.match(farm, /spotScore:Math\.round\(\(\(S\.area\.members\|\|0\)\*10\+Math\.max\(0,Number\(S\.farm\.expPerMin\)\|\|0\)\)\*10\)\/10,/);
  assert.match(farm, /spotGrade:\(S\.area\.members\|\|0\)>=8\?'dense':\(S\.area\.members\|\|0\)>=3\?'ok':\(S\.area\.members\|\|0\)>0\?'thin':'empty',/);
});

test('manualInside carries an age so parking is measurable', () => {
  assert.match(beast, /if\(!S\.manualInside\)S\.manualInsideSince=now;/);
  assert.match(beast, /manualInsideAgeMs:S\.manualInside&&S\.manualInsideSince\?Date\.now\(\)-S\.manualInsideSince:0,/);
});
