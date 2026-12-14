/* Farm-spot anchor (2026-12-15): Abigail reported the character abandons
 * its bãi. Old area lock recomputed centroid around the player every tick
 * (ratchet drift), never checked a still-valid far target, and native-jumped
 * selectTar(1,-1) when the area emptied. Anchor must be fixed per scene. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('anchor fixed at standing spot, centroid never recomputed around player', () => {
  assert.match(src, /A\.cx=p\.x;A\.cy=p\.y/);
  assert.doesNotMatch(src, /near\.reduce/);
  assert.match(src, /areaByScene/);
  assert.match(src, /restored_after_activity/);
});
test('anchor only on common farm scene, not mission/event', () => {
  assert.match(src, /isCommonScene===true&&W\._Ba\?\._\$a\?\._yo\?\.ins\?\.isInMission!==true/);
});
test('far still-valid target rejected, boss exempt', () => {
  assert.match(src, /AREA_CHASE_LIMIT=600/);
  assert.match(src, /farm_anchor_reject_far_target/);
  assert.match(src, /isBoss\?\.\(occ\)===true\)return false/);
  assert.match(src, /if\(farmAnchorGuard\(role,combat\)\)return;/);
});
test('empty bãi returns/waits, no native any-cluster jump while anchored', () => {
  assert.match(src, /else if\(anchorActive\(\)\)returnToAnchor\(role\);/);
  assert.match(src, /returning_to_farm_anchor/);
  assert.match(src, /AREA_EMPTY_REANCHOR_MS=20000/);
});
