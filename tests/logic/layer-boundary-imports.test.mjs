import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
/* Deep-dive mục (4): biên lớp L0-L7. Import chéo lớp hiện có (25 lượt,
 * 13 cạnh duy nhất, 2026-12-20) nằm trong allowlist; cạnh chéo lớp mới
 * làm test đỏ. Coupling chính của KVPV là global KVPV_*, import trực tiếp
 * phải giữ ít và đi qua lớp thấp hơn khi có thể. */
const ALLOW = new Set([
  '00-preflight.mjs->09-combat-engine.mjs',
  '04-engine.mjs->00-boss-recovery.mjs',
  '04-engine.mjs->00-far-scope.mjs',
  '04-engine.mjs->07-hitrun-compat.mjs',
  '04-engine.mjs->03-daily-core.mjs',
  '08-range-evidence.mjs->00-far-scope.mjs',
  '09-modes.mjs->00-far-scope.mjs',
  '09-modes.mjs->07-hitrun-compat.mjs',
  '11-auto-tianquan.mjs->03-daily-core.mjs',
  '18-supervisors.mjs->07-hitrun-compat.mjs',
  '29-quest-goals.mjs->17-linh-lung-th.mjs',
  '33-progress-planner.mjs->17-linh-lung-th.mjs',
  '62-resume-stage.mjs->04-engine.mjs',
  // 62-resume-stage (L2) calls KVPV_DAILY.tuVuotStart via the generated
  // call_* wrapper in 03-daily-core (L5); single narrow entry, no other
  // daily internals imported.
  '62-resume-stage.mjs->03-daily-core.mjs',
  '99-manual-entry.mjs->01-red-dot-module.mjs',
]);
test('no new cross-layer imports beyond the allowlist', () => {
  const layers = JSON.parse(readFileSync(new URL('../../docs/module-layers.json', import.meta.url), 'utf8')).layers;
  const layerOf = {};
  Object.entries(layers).forEach(([l, v]) => v.modules.forEach(m => layerOf[m] = l));
  const dir = new URL('../../esm/modules/', import.meta.url);
  for (const name of readdirSync(dir).filter(n => n.endsWith('.mjs'))) {
    const src = readFileSync(new URL(name, dir), 'utf8');
    for (const m of src.matchAll(/from\s+["']\.\/([^"']+\.mjs)["']/g)) {
      if (layerOf[m[1]] === layerOf[name]) continue;
      assert.ok(ALLOW.has(`${name}->${m[1]}`),
        `${name} (${layerOf[name]}) imports ${m[1]} (${layerOf[m[1]]}) across layers — route via global API or update allowlist with reason`);
    }
  }
});
