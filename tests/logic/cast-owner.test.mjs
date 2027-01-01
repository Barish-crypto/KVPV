/* Offline: one cast owner — skill package (08+50). Module 92 removed
 * (Abigail, 2026-12-16): no file, no manifest entry, no yield guard.
 *   node --test tests/logic/cast-owner.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('module 92 is gone from source, manifest, tiers and senders', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/92-recursive-cast.mjs')), false);
  const manifest = JSON.parse(read('esm/manifest.json'));
  assert.equal(manifest.modules.length, 120); // 125 -> 120 modules after later removals; 92 still absent below
  assert.ok(!manifest.modules.some(m => m.name === '92-recursive-cast.js'));
  assert.ok(!manifest.initializedModules.includes('92-recursive-cast.js'));
  for (const f of ['esm/index.mjs', 'esm/api.mjs', 'esm/modules/00-bot-manager.mjs',
    'esm/modules/08-range-evidence.mjs', 'esm/modules/09-combat-engine.mjs',
    'esm/modules/50-companion-combat.mjs', 'monitor-local.cjs']) {
    assert.doesNotMatch(read(f), /92-recursive-cast|singularity_92|fallback_standby/, f);
  }
});

test('skill package always on by default; explicit UI off wins (Abigail 2026-12-26)', () => {
  const ctl = read('esm/modules/72-desktop-control.mjs');
  assert.match(ctl, /ALWAYS_ON_FILES=new Set\(\['08-range-evidence\.js','50-companion-combat\.js'\]\)/);
  assert.match(ctl, /return ALWAYS_ON_FILES\.has\(file\)\|\|moduleSettings\[file\]!==false;/);
  assert.match(ctl, /if\(typeof explicit==='boolean'\)return explicit;/);
  const host = read('live/module-dashboard.cjs');
  assert.match(host, /file === '08-range-evidence\.js' \|\| file === '50-companion-combat\.js'/);
});
