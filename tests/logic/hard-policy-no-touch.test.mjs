/* Hard policy (Abigail, 2026-12-15): never touch Thần Binh, Thời Trang,
 * Linh Dực, Linh Tí, Phi Phong, bồi dưỡng Linh Thú, bồi dưỡng Ngự Thú —
 * upgrade, illusion, soul, rank/refine/formation alike. Their red dots are
 * catalog-only: no handler registers, controls cannot re-enable, and the
 * 04-engine quest feed executors stay off.
 *   node --test tests/logic/hard-policy-no-touch.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const HARD = [
  22, 23, 24, 25, 26, 27, 872,          // Thần Binh
  144, 145, 146, 147, 148, 873,        // Thời Trang
  28, 29, 30, 31, 32, 33, 871,         // Linh Dực
  150, 151, 152, 153, 154, 155, 874,   // Linh Tí
  641, 642, 643, 644, 645, 646, 955,   // Phi Phong
  1, 3, 4, 5, 10, 102, 103, 104,       // bồi dưỡng Linh Thú
  7, 8, 9, 11, 12, 13, 105, 106, 107,  // bồi dưỡng Ngự Thú
];
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '12345';
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
globalThis.KVPV = { core: { scene: { status: () => ({ owner: null }) } } };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_DAILY = {
  config: {}, quickState: () => ({ running: true, job: 'rảnh' }),
  redDotTick: () => ({}), tuVuotCanRun: () => true,
  tuVuotProgressTick: () => {}, tuVuotIdle: () => true,
};

test('hard policy: seven systems catalog-only, register/controls cannot enable', async () => {
  const reds = new Set(HARD);
  const rp = { _Uu: new Map(HARD.map(id => [id, 1])), getRpKeyState: id => reds.has(id) };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
    _$a: { SceneUtil: { isCommonScene: true, curScene: 1 }, _yo: { ins: { isInMission: false } } },
    _Co: { _Mo: { ins: { auto: false } } },
    _Xo: { _Ko: { instance: rp } },
  };
  const sent = [];
  globalThis._v = { ins: { send: (opcode, args) => sent.push([opcode, args]) } };
  delete globalThis.KVPV_RED_DOT_MODULE;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-red-dot-module.mjs')).href + '?hard=1');
  mod.initialize();
  const api = globalThis.KVPV_RED_DOT_MODULE;
  api.start();

  const byId = new Map(globalThis.KVPV_RED_DOT.catalog().map(e => [e.id, e]));
  for (const id of HARD) {
    const entry = byId.get(id);
    assert.ok(entry, `catalog explains hard-off red ${id}`);
    assert.equal(entry.automatic, false, `red ${id} never auto-dispatched`);
    assert.equal(entry.handlers.length, 0, `red ${id} has no handler`);
    assert.match(entry.route, /tắt cứng|tắt theo chính sách/, `red ${id} route names the policy`);
  }
  assert.deepEqual(sent, [], 'nothing sent for hard-off reds');

  // A later register() attempt (plugin/profile) cannot revive them.
  let ran = 0;
  for (const id of HARD) api.register(id, {
    name: 'revive attempt', module: 'esm/01-red-dot-module.mjs',
    route: 'revive', automatic: true, handler: () => { ran++; },
  });
  const after = new Map(globalThis.KVPV_RED_DOT.catalog().map(e => [e.id, e]));
  for (const id of HARD) {
    assert.equal(after.get(id).automatic, false, `red ${id} stays off after register attempt`);
    assert.equal(after.get(id).handlers.length, 0, `red ${id} handler dropped`);
  }
  api.sync();
  assert.equal(ran, 0, 'revive handlers never run');
  assert.deepEqual(sent, [], 'still nothing sent');
});

test('hard policy: quest feed executors removed with 04-engine', () => {
  // The quest-feed executor/qfGate stack was deleted with 04-engine;
  // pin its absence across every module, not just a default-off flag.
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false, '04-engine removed');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8').includes('04-engine'),
    '04-engine not in manifest');
  const mods = fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(f => f.endsWith('.mjs'));
  const all = mods.map(f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8')).join('\n');
  assert.ok(!/qfGate|questFeed/.test(all), 'quest-feed executor gate removed');
  assert.ok(!/autoFeed:\s*true/.test(all), 'pet/mount feed executors never enabled');
  assert.ok(!/autoWeapon:\s*true|autoWing:\s*true/.test(all),
    'Thần Binh/Linh Dực quest executors never enabled');
  // 00-material-reserve actively disables the legacy upgrade config keys.
  const reserve = fs.readFileSync(path.join(ROOT, 'esm/modules/00-material-reserve.mjs'), 'utf8');
  assert.match(reserve, /disable\(__getKVPV8\(\)\?\.config,\['autoWeapon','autoWing','autoArm'\]\)/);
  const appearance = fs.readFileSync(path.join(ROOT, 'esm/modules/28-appearance-auto.mjs'), 'utf8');
  assert.match(appearance, /allowedRedPointKeys=new Set\(\[\]\)/,
    'appearance-auto queue stays empty');
});
