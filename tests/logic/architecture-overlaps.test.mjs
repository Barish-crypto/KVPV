/* Architecture overlaps (Abigail 2026-12-16 "tiếp tục fix" from 96d9407):
 * native hook restore order, stage.auto single writer, tier lease hardening.
 *   node --test tests/logic/architecture-overlaps.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
globalThis.window = globalThis;
const scene = await import(pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?arch=1');

test('hook chain: middle removal rewires, no resurrection', () => {
  const chain = scene.createHookChain();
  const calls = [];
  const obj = { combat(x) { calls.push('native'); return x + 1; } };
  chain.install(obj, 'combat', 'a-guard', (next, self, args) => { calls.push('a'); return next(...args); });
  chain.install(obj, 'combat', 'b-guard', (next, self, args) => { calls.push('b'); return next(...args); });
  assert.equal(obj.combat(1), 2);
  assert.deepEqual(calls, ['b', 'a', 'native']);
  // Remove the middle (a) while b stays on top: b must now call native.
  assert.equal(chain.remove(obj, 'combat', 'a-guard'), true);
  calls.length = 0;
  assert.equal(obj.combat(2), 3);
  assert.deepEqual(calls, ['b', 'native'], 'removed guard never runs again');
  // Remove top: original restored by identity.
  assert.equal(chain.remove(obj, 'combat', 'b-guard'), true);
  assert.equal(obj.combat.__KVPV_HOOK_OWNER, undefined);
  calls.length = 0;
  assert.equal(obj.combat(3), 4);
  assert.deepEqual(calls, ['native']);
});

test('hook chain: buried under foreign wrapper becomes pass-through', () => {
  const chain = scene.createHookChain();
  const calls = [];
  const obj = { moveTo(x) { calls.push('native'); return x; } };
  chain.install(obj, 'moveTo', 'keeper', (next, self, args) => { calls.push('keeper'); return next(...args); });
  const foreign = function (x) { calls.push('foreign'); return obj.__below(x); };
  obj.__below = obj.moveTo;
  obj.moveTo = foreign; // foreign wrapper captures our wrapper below
  assert.equal(chain.remove(obj, 'moveTo', 'keeper'), true);
  obj.moveTo(5);
  assert.deepEqual(calls, ['foreign', 'native'], 'disabled hook passes through, never resurrects');
  assert.equal(chain.status(obj, 'moveTo')[0].enabled, false);
});

test('hook chain: same owner reinstall replaces handler (hot reload)', () => {
  const chain = scene.createHookChain();
  const obj = { select() { return 'native'; } };
  chain.install(obj, 'select', 'pkg', () => 'old');
  chain.install(obj, 'select', 'pkg', () => 'new');
  assert.equal(obj.select(), 'new');
  assert.equal(chain.status(obj, 'select').length, 1);
});

test('stage.auto gate: pause beats maintain, restore cannot resurrect over manual off', () => {
  let now = 1000;
  let manualOff = false;
  const gate = scene.createStageAutoGate({ now: () => now, canRestore: () => !manualOff });
  const model = { auto: false };
  assert.equal(gate.request(model, '11-auto-tianquan', true, { priority: 60 }).ok, true);
  assert.equal(model.auto, true);
  // Activity pause preempts maintain.
  assert.equal(gate.request(model, '14-eight-floor', false, { priority: 80 }).ok, true);
  assert.equal(model.auto, false);
  // Maintain cannot re-arm during pause; same-value clear does not steal holder.
  assert.equal(gate.request(model, '11-auto-tianquan', true, { priority: 60 }).ok, false);
  assert.equal(gate.request(model, '11-auto-tianquan', false, { priority: 60 }).heldBy, '14-eight-floor');
  // Manual off arrives while paused: restore must not resurrect.
  manualOff = true;
  assert.equal(gate.release('14-eight-floor', model, true), true);
  assert.equal(model.auto, false, 'late restore blocked by manual-off gate');
  // Normal restore path still works.
  manualOff = false;
  gate.request(model, '11-auto-tianquan', true, { priority: 60 });
  gate.request(model, '14-eight-floor', false, { priority: 80 });
  gate.release('14-eight-floor', model, true);
  assert.equal(model.auto, true);
  // Force rewrite writes even at equality (native setter trigger).
  let writes = 0;
  const m2 = { _a: true, get auto() { return this._a; }, set auto(v) { writes++; this._a = v; } };
  gate.request(m2, '11-auto-tianquan', false, { priority: 60 });
  gate.request(m2, '11-auto-tianquan', true, { priority: 60, force: true });
  assert.equal(writes, 2, 'false->true rewrite reaches setter');
  // TTL expiry frees the holder.
  now += 60000;
  assert.equal(gate.status().holder, null);
});

test('stage.auto single writer: only 02-scene writes .auto directly', () => {
  const dir = path.join(ROOT, 'esm/modules');
  const offenders = [];
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.mjs'))) {
    if (file === '02-scene.mjs' || file === '09-modes.mjs') continue; // 09: comments only
    const src = read('esm/modules/' + file);
    for (const line of src.split('\n')) {
      if (/\.auto\s*=[^=]/.test(line) && !line.trim().startsWith('//')) offenders.push(file + ': ' + line.trim().slice(0, 80));
    }
  }
  assert.deepEqual(offenders, [], 'all stage.auto writes go through KVPV_STAGE_AUTO');
});

test('orbit and keeper move through the movement lane', () => {
  const pacing = read('esm/modules/00-skill-pacing.mjs');
  assert.match(pacing, /forceClaim\('00-skill-pacing-orbit',70,'movement'\)/);
  assert.doesNotMatch(pacing, /ctx\.mover\.moveTo\(bx,by\)/, 'hard standoff uses maMove lane wrapper');
  const keeper = read('esm/modules/09-range-keeper310.mjs');
  assert.match(keeper, /forceClaim\('09-range-keeper310',65,'movement'\)/);
});

test('bot-manager lease: resource whitelist + generation fencing', async () => {
  const mgr = await import(pathToFileURL(path.join(ROOT, 'esm/modules/00-bot-manager.mjs')).href + '?arch=1');
  mgr.initialize?.();
  const api = globalThis.KVPV_BOT_MANAGER;
  assert.equal(api.acquire('ui-typo', '01-red-dot-module.js').ok, false, 'unknown resource rejected, not created');
  assert.equal(api.canRun('01-red-dot-module.js', 'ui-typo').ok, false);
  const first = api.acquire('ui', '01-quest-priority.js', 2500);
  assert.equal(first.ok, true);
  assert.equal(api.acquire('ui', '01-parallel-actions.js', 2500).ok, false, 'same rank first-come');
  api.release('ui', '01-quest-priority.js');
  const second = api.acquire('ui', '01-parallel-actions.js', 2500);
  assert.equal(second.ok, true);
  assert.ok(second.generation > first.generation, 'generation increases so preemption is detectable');
  api.release('ui', '01-parallel-actions.js');
});

test('aux sub-APIs of 19 are in desktop lifecycle schema (timers stop with file)', async () => {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const dc = require('../../live/desktop-controls.cjs');
  for (const api of ['KVPV_FAST927', 'KVPV_QUEST929', 'KVPV_RUNES930', 'KVPV_RUNE_INLAY931', 'KVPV_STAR_REWARD932', 'KVPV_BEAUTY933', 'KVPV_ESCORT934'])
    assert.ok(dc.auxStopSchema['19-account-features.js'].includes(api), api + ' stop-only aux');
  // Stop-only, never main schema: ON loop start/missing trap on clones.
  assert.deepEqual(dc.moduleSchema['19-account-features.js'], ['KVPV_ASYNC928']);
  assert.ok(dc.auxStopSchema['04-engine.js'].includes('KVPV_MAIN_SOLO'));
  assert.match(read('esm/modules/72-desktop-control.mjs'), /__KVPV_AUX_STOP_SCHEMA/, '72 stop loop reads aux schema');
  assert.match(read('build.cjs'), /__KVPV_AUX_STOP_SCHEMA=/, 'bundle injects aux schema');
  assert.match(read('esm/modules/19-account-features.mjs'), /stop:stopMonitor/, 'FAST927 stop alias');
});

test('hot-reload guards are build-stamped, not existence-based (03/05)', () => {
  const daily = read('esm/modules/03-daily-core.mjs');
  assert.match(daily, /prevDaily\.__build===W\.__KVPV_BUNDLE_BUILD/);
  assert.match(daily, /prevDaily\.stop\?\.\(\)/, 'stale build prev-stops');
  const events = read('esm/modules/05-event-manager.mjs');
  assert.match(events, /__build===window\.__KVPV_BUNDLE_BUILD/);
  assert.match(read('build.cjs'), /window\.__KVPV_BUNDLE_BUILD=/, 'bundle publishes build stamp');
});

test('speed boosters arbitrate on speed channel, not movement', () => {
  assert.match(read('esm/modules/02-scene.mjs'), /'movement','manual','speed'/);
  assert.match(read('esm/modules/09-combat-engine.mjs'), /claim\?\.\('09-combat-engine',60,'speed'\)/);
  assert.match(read('esm/modules/71-kiem-khieu-basic.mjs'), /claim\?\.\('71-kiem-khieu-basic',60,'speed'\)/);
  assert.match(read('esm/modules/00-skill-pacing.mjs'), /forceClaim\('00-skill-pacing-orbit',70,'movement'\)/);
});

test('hook chain: handles tracked, __KVPV_ORIGINAL declared and splice-live (lane5)', () => {
  const chain = scene.createHookChain();
  const native = function (x) { return x + 1; };
  const obj = { f: native };
  chain.install(obj, 'f', 'owner-a', (next, self, args) => next(...args) * 10);
  assert.equal(obj.f.__KVPV_ORIGINAL, native, 'wrapper declares __KVPV_ORIGINAL');
  chain.install(obj, 'f', 'owner-b', (next, self, args) => next(...args) + 100);
  assert.equal(obj.f.__KVPV_ORIGINAL.__KVPV_HOOK_OWNER, 'owner-a');
  assert.deepEqual(chain.owners().sort((a, b) => a.owner.localeCompare(b.owner)),
    [{ owner: 'owner-a', hooks: 1 }, { owner: 'owner-b', hooks: 1 }]);
  // Middle removal: top wrapper ORIGINAL must rewire to native, not stale a.
  assert.equal(chain.remove(obj, 'f', 'owner-a'), true);
  assert.equal(obj.f.__KVPV_ORIGINAL, native, 'ORIGINAL follows splice');
  assert.equal(obj.f(1), 102);
  // removeAll actually removes (handles map was never populated before).
  assert.equal(chain.removeAll('owner-b'), 1);
  assert.equal(obj.f, native);
  assert.deepEqual(chain.owners(), []);
  // A stray self-assignment cannot create an ORIGINAL cycle.
  chain.install(obj, 'f', 'owner-c', (next, self, args) => next(...args));
  obj.f.__KVPV_ORIGINAL = obj.f;
  assert.equal(obj.f.__KVPV_ORIGINAL, native);
  chain.removeAll('owner-c');
});

test('stage.auto gate: same-value agreer survives holder release and expiry (lane5)', () => {
  let now = 1000;
  const gate = scene.createStageAutoGate({ now: () => now });
  const model = { auto: true };
  gate.request(model, '14-eight-floor', false, { priority: 80, ttlMs: 10000 });
  const agree = gate.request(model, '20-daily-trial', false, { priority: 80, ttlMs: 60000 });
  assert.equal(agree.heldBy, '14-eight-floor');
  assert.deepEqual(gate.status().agreers.map(a => a.owner), ['20-daily-trial']);
  // Holder finishes first: auto must stay paused under the agreer.
  assert.equal(gate.release('14-eight-floor', model, true), true);
  assert.equal(model.auto, false, 'no resurrection under still-pausing agreer');
  assert.equal(gate.status().holder, '20-daily-trial');
  assert.equal(gate.release('20-daily-trial', model, true), true);
  assert.equal(model.auto, true, 'last pauser restores');
  // Expiry path: short holder + long agreer promotes instead of restoring.
  gate.request(model, '14-eight-floor', false, { priority: 80, ttlMs: 1000 });
  gate.request(model, '20-daily-trial', false, { priority: 80, ttlMs: 60000 });
  now += 2000;
  assert.equal(gate.status().holder, '20-daily-trial');
  assert.equal(model.auto, false);
  // Agreer release drops only its agreement.
  gate.request(model, '23-beast-island', false, { priority: 80, ttlMs: 60000 });
  assert.equal(gate.release('23-beast-island', model, true), true);
  assert.equal(model.auto, false);
  assert.equal(gate.status().holder, '20-daily-trial');
});

test('combat dispatcher: throwing context fails closed, never throws (lane5)', () => {
  const d = scene.createCombatDispatcher({ context: () => { throw new Error('scope boom'); } });
  assert.equal(d.claim('aaa', 50), false);
  assert.equal(d.forceClaim('aaa', 50), false);
  assert.equal(d.withdraw('aaa'), false);
  assert.equal(d.status().lanes.player, undefined);
});

test('hook chain: reinstall after native restored over wrapper revives hook (lane5)', () => {
  const chain = scene.createHookChain();
  const native = () => 'native';
  const obj = { f: native };
  chain.install(obj, 'f', 'owner-a', () => 'old');
  obj.f = native; // external restore buries/kills the wrapper
  chain.install(obj, 'f', 'owner-a', () => 'new');
  assert.equal(obj.f(), 'new', 'reinstalled handler actually runs');
  assert.equal(chain.status(obj, 'f').filter(e => e.enabled).length, 1);
  assert.equal(chain.removeAll('owner-a'), 1);
  assert.equal(obj.f, native);
});

test('stage.auto: false request after expiry does not flicker auto=true (lane5)', () => {
  let now = 1000;
  const gate = scene.createStageAutoGate({ now: () => now });
  const writes = [];
  const model = { _a: true, get auto() { return this._a; },
    set auto(v) { writes.push(v); this._a = v; } };
  gate.request(model, '14-eight-floor', false, { priority: 80, ttlMs: 1000 });
  now += 2000; // pause expired, nobody polled status()
  writes.length = 0;
  gate.request(model, '72-desktop-manual', false, { priority: 95, ttlMs: 60000 });
  assert.deepEqual(writes, [], 'no true-write flicker before the false request');
  assert.equal(model.auto, false);
});

test('stage.auto: release restore setter throw keeps holder for retry (lane5)', () => {
  const gate = scene.createStageAutoGate({ now: () => 1000 });
  let fail = true;
  const model = { _a: true, get auto() { return this._a; },
    set auto(v) { if (fail && v === true) throw new Error('setter boom'); this._a = v; } };
  gate.request(model, '14-eight-floor', false, { priority: 80 });
  assert.equal(gate.release('14-eight-floor', model, true), false);
  assert.equal(gate.status().holder, '14-eight-floor', 'holder kept for retry');
  fail = false;
  assert.equal(gate.release('14-eight-floor', model, true), true);
  assert.equal(model.auto, true);
});

test('scene guards: exit native-check first, spend manual OR, frozen verdict (lane5)', () => {
  const src = read('esm/modules/02-scene.mjs');
  const checkAt = src.indexOf('controller.checkEnterScene(0,false)!==true');
  const exitAt = src.indexOf("reason:'native_denied'", checkAt);
  const killAutoAt = src.indexOf("request?.(model,'02-scene-exit'", checkAt);
  assert.ok(checkAt > 0 && exitAt > checkAt && killAutoAt > exitAt,
    'checkEnterScene denial happens before stage.auto is killed');
  // Lane 20 round 6: manual excuse is trusted-click <8s only; panel
  // lock alone (up to 10min) no longer excuses a spend drop.
  assert.match(src, /const manual=lastTrusted&&nowMs>=lastTrusted&&nowMs-lastTrusted<8000;/);
  assert.match(src, /Object\.freeze\(noTouchSceneUncached\(id\)\)/);
  assert.match(src, /let before=null;try\{before=attr\?\.snapshot\?\.\(\)/);
});

test('scene entry status read-only, guard disabled, lease survives re-init (lane5 r2)', () => {
  const g = globalThis;
  delete g.KVPV_BOT_MANAGER;
  delete g.__KVPV_SCENE_STATE_V1;
  g.__KVPV_OWN_ACTOR_ID = 'me';
  let exits = 0;
  const controller = { rqEtScene() { exits++; }, swpCpy() {} };
  const manager = { openByActionId() {}, open() {}, isOpened: () => false };
  g._Ba = { _$a: { _yo: { ins: { intoSce: [2301], isInMission: true } },
      SceneUtil: { isCommonScene: false, curScene: 0 } },
    _sst: { _Cht: { inst: controller } },
    _rJ: { _O$: { ins: { actorId: 'me', selectTar() {} } } },
    _Co: { _Mo: { ins: { curLv: 1, auto: false } } } };
  g._C = { _Mn: { _Cn: { currentID: 2301 } } };
  g._ft = { _Y4n: { ins: manager }, _po: { ins: { getCfgById: () => [2301, 'Than Binh'] } } };
  g._v = { ins: { send() {} } };
  try {
    scene.initialize();
    const guard = g.KVPV_SCENE_ENTRY_GUARD;
    const st = guard.status();
    assert.equal(st.locked, false, 'no-touch guard disabled');
    assert.equal(st.reason, '');
    assert.equal(exits, 0, 'status() must not send exit');
    assert.equal(st.installedGuards.rqEtScene, false, 'no wrapper installed while guard disabled');
    assert.equal(st.installedGuards.openByActionId, false);
    // Manager swapped for one without the methods: installed stays honest.
    g._ft._Y4n.ins = {};
    g.KVPV_NO_TOUCH_SCENE.install();
    assert.equal(g.KVPV_NO_TOUCH_SCENE.status().installed.openByActionId, false,
      'installed recomputed from current manager, not sticky');
    g._ft._Y4n.ins = manager;
    const verdict = g.KVPV_NO_TOUCH_SCENE.check(2301);
    assert.equal(verdict.blocked, false, 'guard disabled allows entry');
    assert.equal(verdict.reason, 'guard_disabled');
    // Lease survives hot-reload re-initialize (same actor).
    assert.equal(g.KVPV.core.scene.acquire('daily', 'job-a'), true);
    scene.initialize();
    assert.equal(g.KVPV.core.scene.statusLite().owner, 'daily');
    assert.equal(g.KVPV.core.scene.statusLite().tag, 'job-a');
  } finally {
    if (g.__KVPV_NO_TOUCH_TIMER != null) clearInterval(g.__KVPV_NO_TOUCH_TIMER);
    delete g.__KVPV_SCENE_STATE_V1;
  }
});
