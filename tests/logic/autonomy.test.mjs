/* Autonomy round: extension must run unattended without Muse.
 * Source pins for boot/recovery/Dao Tri/Ren Luyen fixes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('72: one module install throw cannot kill boot; self-stopped re-arm', () => {
  const s = read('esm/modules/72-desktop-control.mjs');
  assert.match(s, /error:'install: '/);
  assert.match(s, /REARM_FILES/);
  assert.match(s, /21-quick-use\.js/);
  assert.match(s, /22-confirm-popups\.js/);
  assert.doesNotMatch(s, /throw Error\('Installer unavailable/);
});

test('background: already-attached adopted, game tabs rediscovered', () => {
  const s = read('edge-addon/background.js');
  assert.match(s, /already attached/i);
  assert.match(s, /gameTabCandidates\(targets\)/);
});

test('Dao Tri: named reasons, done latch, hard exit before Tien Ton, fish watchdog', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  for (const r of ['waiting_team','waiting_common_map','waiting_server_open','done_today','entry_denied'])
    assert.ok(s.includes(r), r);
  assert.match(s, /19\*60\+29/);
  assert.match(s, /ACK bắt cá thất lạc >25s/);
  assert.match(s, /daoTri:\{reason:daoState\.reason/);
});

test('timed entry retries to window end; Dinh Cao native gate decides', () => {
  const s = read('esm/modules/03-daily-core.mjs');
  assert.match(s, /timedEntryMaxAttempts: 40/);
  assert.match(s, /tranh_ba_dinh_cao.*slots:\['21:00-21:30'\], days:\[2,4,6\], action:'auto'/);
});

test('Ren Luyen: tier ACK on advance, planner never picks spend task', () => {
  const s = read('esm/modules/88-lilian-team-rewards.mjs');
  assert.match(s, /tier!==dailyLock\.tier/);
  assert.match(s, /gapOrder=\[1025,1003\]/); // chat last
  assert.match(s, /projected/);
  assert.match(s, /spendTaskExcluded:1002/);
});
