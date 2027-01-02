/* Dashboard polish from Rivera's live screenshot 2027-01-02: incident
 * centre showed 15 rows with 11 identical "Hồ sơ BẬT nhưng module chưa
 * chạy" lines, KNB panel printed raw watchdog JSON, and the scheduler
 * actor selector said "chưa có nhân vật" while incidents carried IDs.
 *   node --test tests/logic/dashboard-polish.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const require = createRequire(import.meta.url);
const v2 = require(path.join(ROOT, 'live/dashboard-v2.cjs'));
const monitorSrc = fs.readFileSync(path.join(ROOT, 'monitor-local.cjs'), 'utf8');

// Exact live shape: actor ...941 not loaded + status timeout; actor
// ...946 scheduler over budget, 11 profile-on-not-running modules,
// one event-hold info. Raw total 15.
function liveStatus() {
  const stuck = Array.from({ length: 11 }, (_, i) => ({
    id: 'KVPV_MOD_' + i,
    g: 'KVPV_MOD_' + i,
    k: 'Module ' + i,
    file: 'mod-' + i + '.js',
    on: true,
    r: 'hồ sơ BẬT, chưa chạy · waiting',
  }));
  return {
    ok: true,
    latestBuildId: '525199224aa6',
    rows: [
      {
        actor: '10228867268941', name: '', loaded: false, isDead: false,
        degraded: 'status_timeout', modules: [], scheduler: null,
        perf: { probeDrift: 3 }, eventHold: '', initErrors: [],
        buildId: '525199224aa6',
      },
      {
        actor: '10228867268946', name: '', loaded: true, isDead: false,
        modules: stuck,
        scheduler: { enabled: true, overBudget: 10, tickP95Ms: 0.1 },
        perf: { probeDrift: 3 }, eventHold: 'sự kiện lớn', initErrors: [],
        buildId: '525199224aa6',
      },
    ],
    ops: { health: { level: 'ok', line: 'ops ổn' }, autoOptIn: true },
  };
}

test('live fixture: 15 raw incidents group into 5, stuck group ×11 with module names', () => {
  const incidents = v2.buildIncidents(liveStatus());
  const rawTotal = incidents.reduce((n, i) => n + (i.count || 1), 0);
  assert.equal(rawTotal, 15);
  assert.equal(incidents.length, 5);
  const stuck = incidents.find(i => i.reason === 'module_not_running');
  assert.ok(stuck);
  assert.equal(stuck.count, 11);
  assert.equal(stuck.actor, '10228867268946');
  assert.deepEqual(stuck.modules, Array.from({ length: 11 }, (_, i) => 'Module ' + i));
  assert.equal(incidents.filter(i => i.reason === 'module_not_running').length, 1);
  assert.ok(incidents.some(i => i.reason === 'not_loaded' && i.severity === 'critical'));
  assert.ok(incidents.some(i => i.reason === 'status_timeout'));
  assert.ok(incidents.some(i => i.reason === 'scheduler_over_budget'));
  assert.ok(incidents.some(i => i.reason === 'event_hold' && i.severity === 'info'));
});

test('watchdog null: human label, never raw JSON on UI', () => {
  const knb = v2.knbLedger(liveStatus());
  assert.equal(knb.watchdog.enabled, null);
  assert.equal(knb.watchdog.label, 'Tắt (chưa có API điều khiển)');
  assert.equal(knb.available, false);
  const off = v2.knbLedger({ rows: [{ actor: '12345', spendWatchdog: { disabled: true } }] });
  assert.equal(off.watchdog.label, 'Tắt (đang tắt chủ đích)');
  // UI layer: fmtV2 must not stringify objects, KNB panel uses the label,
  // and the meaningless "available TẮT" row is filtered out.
  assert.doesNotMatch(monitorSrc, /typeof v==='object'\)return JSON\.stringify/);
  assert.match(monitorSrc, /watchdog\.label/);
  assert.match(monitorSrc, /key==='available'/);
  assert.doesNotMatch(monitorSrc, /bands ' \+ JSON\.stringify/);
});

test('incident UI shows ×count, module names, raw total + group count', () => {
  assert.match(monitorSrc, /×'\+count/);
  assert.match(monitorSrc, /Module: '/);
  assert.match(monitorSrc, /rawTotal\+' · '\+items\.length\+' nhóm/);
});

test('actor selector also reads actors from incidents and daily report', () => {
  const fn = monitorSrc.match(/function renderV2ActorOptions\(\)\{[\s\S]*?\n\}/)[0];
  assert.match(fn, /v2\.incidents/);
  assert.match(fn, /dailyReport\.actors/);
  assert.match(fn, /'ID '\+c\.actor/);
});
