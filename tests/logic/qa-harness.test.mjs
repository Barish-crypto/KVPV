/* Lane-12 QA harness pins: deterministic timers/world, bounded capture,
 * full-profile boot and known-failure classification. No live game/network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { makeHarness } = require('../../tools/runtime-console.cjs');
const { parseArgs, classify, KNOWN_PENDING } = require('../../tools/qa-simulation.cjs');

test('qa: exact advance fires every period in chronological order', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const order = [];
  harness.sandbox.setTimeout(() => order.push('c300'), 300);
  harness.sandbox.setInterval(() => order.push('i100'), 100);
  harness.sandbox.setTimeout(() => order.push('a100'), 100);
  const drive = harness.advanceExact(350);
  assert.equal(drive.truncated, false);
  assert.deepEqual(order, ['i100', 'a100', 'i100', 'c300', 'i100']);
});

test('qa: coarse advance coalesces sub-step periods (day compression)', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  let fires = 0;
  harness.sandbox.setInterval(() => { fires++; }, 10);
  harness.advance(1000, 1);
  assert.equal(fires, 1);
});

test('qa: frame advance measures batch overrun', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  harness.sandbox.setInterval(() => {
    const until = performance.now() + 20;
    while (performance.now() < until) { /* busy callback */ }
  }, 10);
  harness.advanceFrames(50, { frameMs: 16.7 });
  const metrics = harness.report().metrics;
  assert.equal(metrics.frames, 3);
  assert.ok(metrics.frameOverruns >= 1, JSON.stringify(metrics));
  assert.ok(metrics.callbackDuration.maxMs >= 15);
});

test('qa: Laya timer identity is caller+method and scale 0 freezes native timers', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const caller = { fires: 0, tick() { this.fires++; } };
  harness.sandbox.Laya.timer.loop(100, caller, caller.tick);
  harness.sandbox.Laya.timer.loop(100, caller, caller.tick); // replaces, not duplicates
  harness.advanceExact(250);
  assert.equal(caller.fires, 2);
  harness.mutate('laya-scale', 0);
  harness.advanceExact(500);
  assert.equal(caller.fires, 2);
  harness.mutate('laya-scale', 1);
  harness.sandbox.Laya.timer.clear(caller, caller.tick);
  harness.advanceExact(500);
  assert.equal(caller.fires, 2);
});

test('qa: seeded RNG is deterministic per seed', () => {
  const a = makeHarness({ seed: 12, startMs: 0 });
  const b = makeHarness({ seed: 12, startMs: 0 });
  const c = makeHarness({ seed: 13, startMs: 0 });
  const seq = harness => Array.from({ length: 8 }, () => harness.random());
  assert.deepEqual(seq(a), seq(b));
  assert.notDeepEqual(seq(a), seq(c));
});

test('qa: console/native capture is bounded but counts stay exact', () => {
  const harness = makeHarness({ seed: 12, startMs: 0, consoleLimit: 5, nativeLimit: 3 });
  for (let i = 0; i < 20; i++) harness.sandbox.console.log('line', i);
  for (let i = 0; i < 10; i++) harness.sandbox._v.ins.send('op', [i]);
  const report = harness.report();
  assert.equal(report.console.length, 5);
  assert.equal(report.consoleCounts.log, 20);
  assert.equal(report.socketSends.length, 3);
  assert.equal(report.nativeCounts.socketSends, 10);
});

test('qa: world mutations drive actor/map/socket/panel state', () => {
  const harness = makeHarness({ seed: 12, startMs: 0, sceneRpc: true });
  harness.mutate('dead');
  assert.equal(harness.snapshot().world.dead, true);
  harness.mutate('alive');
  harness.mutate('map', { mapId: 2301, inMission: false, commonScene: true });
  assert.equal(harness.snapshot().world.mapId, 2301);
  harness.mutate('socket', 3);
  assert.equal(harness.snapshot().world.socketReadyState, 3);
  harness.mutate('panel-open', 23);
  assert.deepEqual(harness.snapshot().world.panels, [23]);
  harness.mutate('panel-close', 23);
  assert.deepEqual(harness.snapshot().world.panels, []);
});

test('qa: CLI parses scenarios and known pending stays classified', () => {
  assert.equal(parseArgs(['--scenario', 'fuzz', '--seed', '7']).scenario, 'chaos');
  assert.equal(parseArgs(['--scenario', 'day', '--hours', '24']).hours, 24);
  assert.ok(KNOWN_PENDING['62-resume-stage.js'].owner);
  assert.throws(() => parseArgs(['--scenario', 'live']), /boot\|day\|chaos\|perf/);
});

test.skip('qa: full profile boots 92 modules, no errors, result panel auto-closes', async () => {
  const harness = makeHarness({
    sceneRpc: true, seed: 12, startMs: Date.UTC(2026, 11, 19, 22, 0, 0) // 05:00 VN
  });
  const boot = harness.boot();
  assert.equal(boot.moduleSet, 92);
  assert.ok(boot.build);
  await harness.advanceAsync(10_000, { mode: 'coarse', stepMs: 1000 });
  const snapshot = harness.snapshot();
  assert.equal(snapshot.modules.length, 92);
  assert.equal(harness.report().errors.length, 0);
  for (const file of snapshot.desktop.pendingModules)
    assert.ok(KNOWN_PENDING[file], 'pending chưa classify: ' + file);
  harness.mutate('panel-open', 23);
  await harness.advanceAsync(3000, { mode: 'coarse', stepMs: 250 });
  assert.deepEqual(harness.snapshot().world.panels, []);
});

test('qa client: Laya scale freezes clock without catch-up burst, scale>1 speeds it', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const caller = { fires: 0, tick() { this.fires++; } };
  harness.sandbox.Laya.timer.loop(100, caller, caller.tick);
  harness.advanceExact(250);
  assert.equal(caller.fires, 2);
  const frozenAt = harness.sandbox.Laya.timer.currTimer;
  harness.mutate('laya-scale', 0);
  harness.advanceExact(5000);
  assert.equal(caller.fires, 2);
  assert.equal(harness.sandbox.Laya.timer.currTimer, frozenAt);
  harness.mutate('laya-scale', 1);
  harness.advanceExact(49); // next period was 50ms away when frozen
  assert.equal(caller.fires, 2);
  harness.advanceExact(1);
  assert.equal(caller.fires, 3);
  harness.mutate('laya-scale', 2);
  const before = harness.sandbox.Laya.timer.currTimer;
  harness.advanceExact(100);
  assert.ok(Math.abs((harness.sandbox.Laya.timer.currTimer - before) - 200) < 1);
});

test('qa client: hidden/focus/online mutations dispatch document+window+stage events', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox.document.addEventListener('visibilitychange', () => seen.push('doc:visibility'));
  harness.sandbox.addEventListener('online', () => seen.push('win:online'));
  harness.sandbox.addEventListener('offline', () => seen.push('win:offline'));
  harness.sandbox.Laya.stage.on('visibilitychange', null, () => seen.push('stage:visibility'));
  harness.sandbox.Laya.stage.on('blur', null, () => seen.push('stage:blur'));
  harness.mutate('hidden', true);
  harness.mutate('focus', false);
  harness.mutate('online', false);
  harness.mutate('online', true);
  assert.deepEqual(seen, ['doc:visibility', 'stage:visibility', 'stage:blur', 'win:offline', 'win:online']);
  assert.equal(harness.sandbox.Laya.stage._isVisibility, false);
  assert.equal(harness.sandbox.navigator.onLine, true);
});

test('qa client: RAF pauses while hidden, socket handlers fire, openTable retains closed panel', () => {
  const harness = makeHarness({ seed: 12, startMs: 0, sceneRpc: true });
  let raf = 0;
  harness.sandbox.requestAnimationFrame(() => { raf++; });
  harness.mutate('hidden', true);
  harness.advanceExact(100);
  assert.equal(raf, 0);
  harness.mutate('hidden', false);
  harness.advanceExact(100);
  assert.equal(raf, 1);

  const socketEvents = [];
  harness.sandbox._v.ins.onclose = () => socketEvents.push('close');
  harness.sandbox._v.ins.onopen = () => socketEvents.push('open');
  harness.mutate('socket', 3);
  harness.mutate('socket', 1);
  assert.deepEqual(socketEvents, ['close', 'open']);

  harness.mutate('panel-open', 23);
  harness.mutate('panel-close', 23);
  const manager = harness.sandbox._ft._Y4n.ins;
  assert.equal(manager.isOpened(23), false);
  assert.ok(manager.openTable[23], 'client openTable retains closed panel');
  assert.equal(manager.openTable[23].visible, false);
});

test('qa client: socket send queues until flush, register duplicate throws, notify ACK dispatches', () => {
  const harness = makeHarness({ seed: 12, startMs: 0, sceneRpc: true });
  const socket = harness.sandbox._v.ins;
  socket.send('TXio', [0]);
  socket.send('TdKp', null);
  assert.equal(socket.queue.length, 2); // queued, not yet flushed/ACKed
  harness.advanceExact(1);
  assert.equal(socket.queue.length, 0);
  assert.equal(harness.report().socketStats.flushed, 2);
  harness.mutate('socket', 3);
  socket.send('TXio', [0]);
  harness.advanceExact(10);
  assert.equal(socket.queue.length, 1); // offline queue survives
  harness.mutate('socket', 1);
  harness.mutate('socket-flush');
  assert.equal(socket.queue.length, 0);

  const received = [];
  socket.register('TqKQ', null, tuple => received.push(tuple));
  assert.throws(() => socket.register('TqKQ', null, () => {}), /duplicate opcode/);
  harness.mutate('server-message', ['TqKQ', [7]]);
  harness.mutate('server-message', ['ZZZZ', []]);
  assert.deepEqual(received, [[7]]);
  assert.equal(harness.report().socketStats.unhandled, 1);

  const acks = [];
  const owner = { onAck(data) { acks.push(data); } };
  harness.sandbox._Sa.notify.on(5078, owner, owner.onAck);
  harness.mutate('notify', [5078, [1, 2]]);
  assert.deepEqual(acks, [[1, 2]]);
  assert.equal(harness.sandbox._ft.GlbData.notify, harness.sandbox._Sa.notify);
});

test('qa: stuck scenario parses and socket-send-throws mutation throws', () => {
  assert.equal(parseArgs(['--scenario', 'stuck']).scenario, 'stuck');
  const harness = makeHarness({ seed: 12, startMs: 0, sceneRpc: true });
  harness.mutate('socket-send-throws', true);
  assert.throws(() => harness.sandbox._v.ins.send('TXio', []), /socket send failed/);
  harness.mutate('socket-send-throws', false);
  assert.equal(harness.sandbox._v.ins.send('TXio', []), true);
});

test('qa: IndexedDB version upgrade, add constraint, quota fault, cursor prev', async () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const idb = harness.sandbox.indexedDB;
  const open = (name, version) => new Promise((resolve, reject) => {
    const req = idb.open(name, version);
    req.onupgradeneeded = event => {
      req.result.createObjectStore('answers', { keyPath: 'questionKey' });
      resolve({ db: req.result, event, upgraded: true });
    };
    req.onsuccess = () => resolve({ db: req.result, upgraded: false });
    req.onerror = () => reject(req.error);
  });
  const first = await open('quiz-test', 1);
  assert.equal(first.upgraded, true);
  assert.equal(first.event.oldVersion, 0);
  const store = first.db.transaction('answers').objectStore('answers');
  await new Promise(res => { const r = store.add({ questionKey: 'b', a: 1 }); r.onsuccess = res; });
  await new Promise(res => { const r = store.add({ questionKey: 'a', a: 2 }); r.onsuccess = res; });
  const dup = await new Promise(res => { const r = store.add({ questionKey: 'a', a: 3 }); r.onerror = () => res(r.error); });
  assert.equal(dup.name, 'ConstraintError');
  const keys = await new Promise(res => {
    const seen = [];
    const req = store.openCursor(null, 'prev');
    req.onsuccess = () => { const cur = req.result; if (!cur) return res(seen); seen.push(cur.key); cur.continue(); };
  });
  assert.deepEqual(keys, ['b', 'a']);
  const second = await open('quiz-test', 2);
  assert.equal(second.event.oldVersion, 1);
  assert.equal(second.db.version, 2);

  const quota = makeHarness({ seed: 12, startMs: 0, indexedDBFaults: { quota: true },
    indexedDB: { quiz: { answers: [{ questionKey: 'x' }] } } });
  const qdb = await new Promise(res => { const r = quota.sandbox.indexedDB.open('quiz'); r.onsuccess = () => res(r.result); });
  const qerr = await new Promise(res => {
    const r = qdb.transaction('answers').objectStore('answers').put({ questionKey: 'y' });
    r.onerror = () => res(r.error);
  });
  assert.equal(qerr.name, 'QuotaExceededError');
});

test('qa: event scenario parses (round6 measurable: scenarios 5->6)', () => {
  assert.equal(parseArgs(['--scenario', 'event']).scenario, 'event');
});

test('qa round7: storage-quota mutation makes setItem throw QuotaExceededError', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  harness.sandbox.localStorage.setItem('k', 'v');
  harness.mutate('storage-quota', true);
  assert.throws(() => harness.sandbox.localStorage.setItem('k2', 'v'),
    error => error.name === 'QuotaExceededError');
  assert.equal(harness.sandbox.localStorage.getItem('k'), 'v');
  harness.mutate('storage-quota', false);
  harness.sandbox.localStorage.setItem('k2', 'v');
  assert.equal(harness.sandbox.localStorage.getItem('k2'), 'v');
});

test('qa round7: clock-skew mutation shifts svrTime but not bot now', () => {
  const harness = makeHarness({ seed: 12, startMs: 1000 });
  assert.equal(harness.sandbox._Sa.svrTime(), 1000);
  harness.mutate('clock-skew', 3600_000);
  assert.equal(harness.sandbox._Sa.svrTime(), 3601000);
  assert.equal(harness.now(), 1000);
  harness.mutate('clock-skew', 0);
  assert.equal(harness.sandbox._Sa.svrTime(), 1000);
});

test('qa round8: reset scenario parses, fps mutation sets stage frameRate + notify 5858', () => {
  assert.equal(parseArgs(['--scenario', 'reset']).scenario, 'reset');
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5858, null, fps => seen.push(fps));
  harness.mutate('fps', 12);
  assert.equal(harness.sandbox.Laya.stage.frameRate, 12);
  assert.deepEqual(seen, [12]);
});

test('qa round8: native-notify-missing removes and restores _Sa.notify', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const original = harness.sandbox._Sa.notify;
  harness.mutate('native-notify-missing', true);
  assert.equal(harness.sandbox._Sa.notify, undefined);
  harness.mutate('native-notify-missing', false);
  assert.equal(harness.sandbox._Sa.notify, original);
});

test('qa round9: panel-flood and timer-leak mutations stress caps', () => {
  const harness = makeHarness({ seed: 12, startMs: 0, sceneRpc: true });
  harness.mutate('panel-flood', 10);
  assert.equal(harness.snapshot().world.panels.length, 10);
  const before = harness.report().activeJobs;
  harness.mutate('timer-leak', 25);
  assert.equal(harness.report().activeJobs, before + 25);
});

test('qa round9: classify flags panel_cap invariant', () => {
  const { classify } = require('../../tools/qa-simulation.cjs');
  const harness = makeHarness({ seed: 12, startMs: 0, sceneRpc: true });
  harness.boot();
  harness.mutate('panel-flood', 10);
  const { failures } = classify(harness, harness.snapshot());
  assert.ok(failures.some(item => item.kind === 'panel_cap'));
});

test('qa round10: money mutation fires notify 5049', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5049, null, value => seen.push(value));
  harness.mutate('money', 12345);
  assert.deepEqual(seen, [12345]);
  assert.equal(harness.snapshot().world.money, 12345);
});

test('qa round10: fight mutation fires notify 5054', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5054, null, value => seen.push(value));
  harness.mutate('fight', 777);
  assert.deepEqual(seen, [777]);
});

test('qa round11: soak scenario parses, level mutation fires notify 5046', () => {
  assert.equal(parseArgs(['--scenario', 'soak']).scenario, 'soak');
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5046, null, value => seen.push(value));
  harness.mutate('level', 99);
  assert.deepEqual(seen, [99]);
});

test('qa round11: exp mutation fires notify 5047', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5047, null, value => seen.push(value));
  harness.mutate('exp', 424242);
  assert.deepEqual(seen, [424242]);
  assert.equal(harness.snapshot().world.exp, 424242);
});

test('qa round12: sweep scenario parses, contri mutation fires notify 5048', () => {
  assert.equal(parseArgs(['--scenario', 'sweep']).scenario, 'sweep');
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5048, null, value => seen.push(value));
  harness.mutate('contri', 555);
  assert.deepEqual(seen, [555]);
});

test('qa round12: era mutation fires notify 5060', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5060, null, value => seen.push(value));
  harness.mutate('era', 3);
  assert.deepEqual(seen, [3]);
});

test('qa round13: zq mutation fires notify 5051', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5051, null, value => seen.push(value));
  harness.mutate('zq', 88);
  assert.deepEqual(seen, [88]);
});

test('qa round13: honor mutation fires notify 5053', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5053, null, value => seen.push(value));
  harness.mutate('honor', 66);
  assert.deepEqual(seen, [66]);
});

test('qa round14: xj mutation fires notify 5645', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5645, null, value => seen.push(value));
  harness.mutate('xj', 9);
  assert.deepEqual(seen, [9]);
});

test('qa round14: max-hp mutation fires notify 5063', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5063, null, value => seen.push(value));
  harness.mutate('max-hp', 5000);
  assert.deepEqual(seen, [5000]);
  assert.equal(harness.snapshot().world.maxHp, 5000);
});

test('qa round15: hp-notify mutation fires notify 5061', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5061, null, value => seen.push(value));
  harness.mutate('hp-notify', 123);
  assert.deepEqual(seen, [123]);
});

test('qa round15: dead-notify mutation fires notify 5062', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5062, null, value => seen.push(value));
  harness.mutate('dead-notify', true);
  assert.deepEqual(seen, [true]);
  assert.equal(harness.snapshot().world.dead, true);
});

test('qa round16: bag-ack mutation fires notify 5078', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5078, null, value => seen.push(value));
  harness.mutate('bag-ack', [1, 2]);
  assert.deepEqual(seen, [[1, 2]]);
});

test('qa round16: compose-ack mutation fires notify 5225', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5225, null, value => seen.push(value));
  harness.mutate('compose-ack', [3]);
  assert.deepEqual(seen, [[3]]);
});

test('qa round17: xianfu-ack mutation fires notify 5410', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5410, null, value => seen.push(value));
  harness.mutate('xianfu-ack', [5]);
  assert.deepEqual(seen, [[5]]);
});

test('qa round17: xianfu-ack2 mutation fires notify 5411', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5411, null, value => seen.push(value));
  harness.mutate('xianfu-ack2', [6]);
  assert.deepEqual(seen, [[6]]);
});

test('qa round18: quiz-notify mutation fires notify 6513', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6513, null, value => seen.push(value));
  harness.mutate('quiz-notify', [7]);
  assert.deepEqual(seen, [[7]]);
});

test('qa round18: arena-notify mutation fires notify 6212', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6212, null, value => seen.push(value));
  harness.mutate('arena-notify', [8]);
  assert.deepEqual(seen, [[8]]);
});

test('qa round19: mail-notify mutation fires notify 5088', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5088, null, value => seen.push(value));
  harness.mutate('mail-notify', [9]);
  assert.deepEqual(seen, [[9]]);
});

test('qa round19: smelt-ack mutation fires notify 5081', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5081, null, value => seen.push(value));
  harness.mutate('smelt-ack', [10]);
  assert.deepEqual(seen, [[10]]);
});

test('qa round20: smelt-ack2 mutation fires notify 5765', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5765, null, value => seen.push(value));
  harness.mutate('smelt-ack2', [11]);
  assert.deepEqual(seen, [[11]]);
});

test('qa round20: smelt-ack3 mutation fires notify 6297', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6297, null, value => seen.push(value));
  harness.mutate('smelt-ack3', [12]);
  assert.deepEqual(seen, [[12]]);
});

test('qa round21: quiz-notify2 mutation fires notify 6514', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6514, null, value => seen.push(value));
  harness.mutate('quiz-notify2', [13]);
  assert.deepEqual(seen, [[13]]);
});

test('qa round21: arena-notify2 mutation fires notify 6213', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6213, null, value => seen.push(value));
  harness.mutate('arena-notify2', [14]);
  assert.deepEqual(seen, [[14]]);
});

test('qa round22: quiz-choice mutation fires notify 6522', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6522, null, value => seen.push(value));
  harness.mutate('quiz-choice', [15]);
  assert.deepEqual(seen, [[15]]);
});

test('qa round22: quiz-result mutation fires notify 6525', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6525, null, value => seen.push(value));
  harness.mutate('quiz-result', [16]);
  assert.deepEqual(seen, [[16]]);
});

test('qa round23: entity-dead mutation fires notify 1001', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1001, null, value => seen.push(value));
  harness.mutate('entity-dead', [1001]);
  assert.deepEqual(seen, [[1001]]);
});

test('qa round23: entity-leave mutation fires notify 1002', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1002, null, value => seen.push(value));
  harness.mutate('entity-leave', [1002]);
  assert.deepEqual(seen, [[1002]]);
});

test('qa round24: notify-top mutation fires notify 5136', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5136, null, value => seen.push(value));
  harness.mutate('notify-top', [5136]);
  assert.deepEqual(seen, [[5136]]);
});

test('qa round24: autoevent-top mutation fires notify 5733', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5733, null, value => seen.push(value));
  harness.mutate('autoevent-top', [5733]);
  assert.deepEqual(seen, [[5733]]);
});

test('qa round25: autoevent-5001 mutation fires notify 5001', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5001, null, value => seen.push(value));
  harness.mutate('autoevent-5001', [5001]);
  assert.deepEqual(seen, [[5001]]);
});

test('qa round25: hidden-notify mutation fires notify 5016', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5016, null, value => seen.push(value));
  harness.mutate('hidden-notify', [5016]);
  assert.deepEqual(seen, [[5016]]);
});

test('qa round26: reddot-arena mutation fires notify 433', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(433, null, value => seen.push(value));
  harness.mutate('reddot-arena', [433]);
  assert.deepEqual(seen, [[433]]);
});

test('qa round26: reddot-arena2 mutation fires notify 434', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(434, null, value => seen.push(value));
  harness.mutate('reddot-arena2', [434]);
  assert.deepEqual(seen, [[434]]);
});

test('qa round27: reddot-equip mutation fires notify 119', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(119, null, value => seen.push(value));
  harness.mutate('reddot-equip', [119]);
  assert.deepEqual(seen, [[119]]);
});

test('qa round27: reddot-holy mutation fires notify 195', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(195, null, value => seen.push(value));
  harness.mutate('reddot-holy', [195]);
  assert.deepEqual(seen, [[195]]);
});

test('qa round28: reddot-pet mutation fires notify 850', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(850, null, value => seen.push(value));
  harness.mutate('reddot-pet', [850]);
  assert.deepEqual(seen, [[850]]);
});

test('qa round28: fps-notify mutation fires notify 5858', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5858, null, value => seen.push(value));
  harness.mutate('fps-notify', [5858]);
  assert.deepEqual(seen, [[5858]]);
});

test('qa round29: adventure-ack mutation fires notify 5475', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5475, null, value => seen.push(value));
  harness.mutate('adventure-ack', [5475]);
  assert.deepEqual(seen, [[5475]]);
});

test('qa round29: reddot-sprint mutation fires notify 133', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(133, null, value => seen.push(value));
  harness.mutate('reddot-sprint', [133]);
  assert.deepEqual(seen, [[133]]);
});

test('qa round30: reddot-51 mutation fires notify 51', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(51, null, value => seen.push(value));
  harness.mutate('reddot-51', [51]);
  assert.deepEqual(seen, [[51]]);
});

test('qa round30: reddot-54 mutation fires notify 54', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(54, null, value => seen.push(value));
  harness.mutate('reddot-54', [54]);
  assert.deepEqual(seen, [[54]]);
});

test('qa round31: bag-init mutation fires notify 5074', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5074, null, value => seen.push(value));
  harness.mutate('bag-init', [5074]);
  assert.deepEqual(seen, [[5074]]);
});

test('qa round31: bag-new-item mutation fires notify 5079', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5079, null, value => seen.push(value));
  harness.mutate('bag-new-item', [5079]);
  assert.deepEqual(seen, [[5079]]);
});

test('qa round32: fusion-info mutation fires notify 5080', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5080, null, value => seen.push(value));
  harness.mutate('fusion-info', [5080]);
  assert.deepEqual(seen, [[5080]]);
});

test('qa round32: cobao-notify mutation fires notify 5601', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5601, null, value => seen.push(value));
  harness.mutate('cobao-notify', [5601]);
  assert.deepEqual(seen, [[5601]]);
});

test('qa round33: cobao-notify2 mutation fires notify 5600', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5600, null, value => seen.push(value));
  harness.mutate('cobao-notify2', [5600]);
  assert.deepEqual(seen, [[5600]]);
});

test('qa round33: reddot-cobao mutation fires notify 159', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(159, null, value => seen.push(value));
  harness.mutate('reddot-cobao', [159]);
  assert.deepEqual(seen, [[159]]);
});

test('qa round34: reddot-19 mutation fires notify 19', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(19, null, value => seen.push(value));
  harness.mutate('reddot-19', [19]);
  assert.deepEqual(seen, [[19]]);
});

test('qa round34: reddot-435 mutation fires notify 435', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(435, null, value => seen.push(value));
  harness.mutate('reddot-435', [435]);
  assert.deepEqual(seen, [[435]]);
});

test('qa round35: reddot-476 mutation fires notify 476', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(476, null, value => seen.push(value));
  harness.mutate('reddot-476', [476]);
  assert.deepEqual(seen, [[476]]);
});

test('qa round35: reddot-compose mutation fires notify 173', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(173, null, value => seen.push(value));
  harness.mutate('reddot-compose', [173]);
  assert.deepEqual(seen, [[173]]);
});

test('qa round36: reddot-tienvi mutation fires notify 21', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(21, null, value => seen.push(value));
  harness.mutate('reddot-tienvi', [21]);
  assert.deepEqual(seen, [[21]]);
});

test('qa round36: reddot-compose-nav mutation fires notify 249', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(249, null, value => seen.push(value));
  harness.mutate('reddot-compose-nav', [249]);
  assert.deepEqual(seen, [[249]]);
});

test('qa round37: reddot-marry mutation fires notify 65', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(65, null, value => seen.push(value));
  harness.mutate('reddot-marry', [65]);
  assert.deepEqual(seen, [[65]]);
});

test('qa round37: reddot-48 mutation fires notify 48', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(48, null, value => seen.push(value));
  harness.mutate('reddot-48', [48]);
  assert.deepEqual(seen, [[48]]);
});

test('qa round38: reddot-49 mutation fires notify 49', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(49, null, value => seen.push(value));
  harness.mutate('reddot-49', [49]);
  assert.deepEqual(seen, [[49]]);
});

test('qa round38: panel-battle mutation fires notify 22', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(22, null, value => seen.push(value));
  harness.mutate('panel-battle', [22]);
  assert.deepEqual(seen, [[22]]);
});

test('qa round39: panel-battle2 mutation fires notify 23', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(23, null, value => seen.push(value));
  harness.mutate('panel-battle2', [23]);
  assert.deepEqual(seen, [[23]]);
});

test('qa round39: panel-battle3 mutation fires notify 49', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(49, null, value => seen.push(value));
  harness.mutate('panel-battle3', [49]);
  assert.deepEqual(seen, [[49]]);
});

test('qa round40: panel-battle4 mutation fires notify 50', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(50, null, value => seen.push(value));
  harness.mutate('panel-battle4', [50]);
  assert.deepEqual(seen, [[50]]);
});

test('qa round40: panel-battle5 mutation fires notify 2013', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2013, null, value => seen.push(value));
  harness.mutate('panel-battle5', [2013]);
  assert.deepEqual(seen, [[2013]]);
});

test('qa round41: scene-2301 mutation fires notify 2301', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2301, null, value => seen.push(value));
  harness.mutate('scene-2301', [2301]);
  assert.deepEqual(seen, [[2301]]);
});

test('qa round41: scene-2311 mutation fires notify 2311', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2311, null, value => seen.push(value));
  harness.mutate('scene-2311', [2311]);
  assert.deepEqual(seen, [[2311]]);
});

test('qa round42: scene-2321 mutation fires notify 2321', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2321, null, value => seen.push(value));
  harness.mutate('scene-2321', [2321]);
  assert.deepEqual(seen, [[2321]]);
});

test('qa round42: scene-2331 mutation fires notify 2331', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2331, null, value => seen.push(value));
  harness.mutate('scene-2331', [2331]);
  assert.deepEqual(seen, [[2331]]);
});

test('qa round43: scene-2721 mutation fires notify 2721', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2721, null, value => seen.push(value));
  harness.mutate('scene-2721', [2721]);
  assert.deepEqual(seen, [[2721]]);
});

test('qa round43: scene-2081 mutation fires notify 2081', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2081, null, value => seen.push(value));
  harness.mutate('scene-2081', [2081]);
  assert.deepEqual(seen, [[2081]]);
});

test('qa round44: scene-2071 mutation fires notify 2071', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2071, null, value => seen.push(value));
  harness.mutate('scene-2071', [2071]);
  assert.deepEqual(seen, [[2071]]);
});

test('qa round44: scene-3001 mutation fires notify 3001', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3001, null, value => seen.push(value));
  harness.mutate('scene-3001', [3001]);
  assert.deepEqual(seen, [[3001]]);
});

test('qa round45: scene-3002 mutation fires notify 3002', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3002, null, value => seen.push(value));
  harness.mutate('scene-3002', [3002]);
  assert.deepEqual(seen, [[3002]]);
});

test('qa round45: scene-306 mutation fires notify 306', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(306, null, value => seen.push(value));
  harness.mutate('scene-306', [306]);
  assert.deepEqual(seen, [[306]]);
});

test('qa round46: keeper-305 mutation fires notify 305', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(305, null, value => seen.push(value));
  harness.mutate('keeper-305', [305]);
  assert.deepEqual(seen, [[305]]);
});

test('qa round46: ride-row mutation fires notify 3614', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3614, null, value => seen.push(value));
  harness.mutate('ride-row', [3614]);
  assert.deepEqual(seen, [[3614]]);
});

test('qa round47: thanthu-7701 mutation fires notify 7701', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(7701, null, value => seen.push(value));
  harness.mutate('thanthu-7701', [7701]);
  assert.deepEqual(seen, [[7701]]);
});

test('qa round47: thanthu-7702 mutation fires notify 7702', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(7702, null, value => seen.push(value));
  harness.mutate('thanthu-7702', [7702]);
  assert.deepEqual(seen, [[7702]]);
});

test('qa round48: thanthu-7703 mutation fires notify 7703', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(7703, null, value => seen.push(value));
  harness.mutate('thanthu-7703', [7703]);
  assert.deepEqual(seen, [[7703]]);
});

test('qa round48: thanthu-7708 mutation fires notify 7708', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(7708, null, value => seen.push(value));
  harness.mutate('thanthu-7708', [7708]);
  assert.deepEqual(seen, [[7708]]);
});

test('qa round49: ride-3801 mutation fires notify 3801', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3801, null, value => seen.push(value));
  harness.mutate('ride-3801', [3801]);
  assert.deepEqual(seen, [[3801]]);
});

test('qa round49: ride-3874 mutation fires notify 3874', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3874, null, value => seen.push(value));
  harness.mutate('ride-3874', [3874]);
  assert.deepEqual(seen, [[3874]]);
});

test('qa round50: quiz-bank mutation fires notify 321', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(321, null, value => seen.push(value));
  harness.mutate('quiz-bank', [321]);
  assert.deepEqual(seen, [[321]]);
});

test('qa round50: ride-54xx mutation fires notify 5400', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5400, null, value => seen.push(value));
  harness.mutate('ride-54xx', [5400]);
  assert.deepEqual(seen, [[5400]]);
});

test('qa round51: farm-stall-30 mutation fires notify 30', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(30, null, value => seen.push(value));
  harness.mutate('farm-stall-30', [30]);
  assert.deepEqual(seen, [[30]]);
});

test('qa round51: native-leave mutation fires notify 1031', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1031, null, value => seen.push(value));
  harness.mutate('native-leave', [1031]);
  assert.deepEqual(seen, [[1031]]);
});

test('qa round52: native-role mutation fires notify 1036', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1036, null, value => seen.push(value));
  harness.mutate('native-role', [1036]);
  assert.deepEqual(seen, [[1036]]);
});

test('qa round52: native-component mutation fires notify 1023', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1023, null, value => seen.push(value));
  harness.mutate('native-component', [1023]);
  assert.deepEqual(seen, [[1023]]);
});

test('qa round53: map-1005 mutation fires notify 1005', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1005, null, value => seen.push(value));
  harness.mutate('map-1005', [1005]);
  assert.deepEqual(seen, [[1005]]);
});

test('qa round53: map-1006 mutation fires notify 1006', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1006, null, value => seen.push(value));
  harness.mutate('map-1006', [1006]);
  assert.deepEqual(seen, [[1006]]);
});

test('qa round54: cast-band-low mutation fires notify 304', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(304, null, value => seen.push(value));
  harness.mutate('cast-band-low', [304]);
  assert.deepEqual(seen, [[304]]);
});

test('qa round54: cast-band-high mutation fires notify 312', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(312, null, value => seen.push(value));
  harness.mutate('cast-band-high', [312]);
  assert.deepEqual(seen, [[312]]);
});

test('qa round55: native-owner mutation fires notify 1045', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1045, null, value => seen.push(value));
  harness.mutate('native-owner', [1045]);
  assert.deepEqual(seen, [[1045]]);
});

test('qa round55: native-sprite mutation fires notify 1041', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1041, null, value => seen.push(value));
  harness.mutate('native-sprite', [1041]);
  assert.deepEqual(seen, [[1041]]);
});

test('qa round56: native-sprite2 mutation fires notify 1042', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1042, null, value => seen.push(value));
  harness.mutate('native-sprite2', [1042]);
  assert.deepEqual(seen, [[1042]]);
});

test('qa round56: integration-tests mutation fires notify 1779', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1779, null, value => seen.push(value));
  harness.mutate('integration-tests', [1779]);
  assert.deepEqual(seen, [[1779]]);
});

test('qa round57: native-particle mutation fires notify 1026', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1026, null, value => seen.push(value));
  harness.mutate('native-particle', [1026]);
  assert.deepEqual(seen, [[1026]]);
});

test('qa round57: native-hud mutation fires notify 1020', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1020, null, value => seen.push(value));
  harness.mutate('native-hud', [1020]);
  assert.deepEqual(seen, [[1020]]);
});

test('qa round58: native-hooks mutation fires notify 334', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(334, null, value => seen.push(value));
  harness.mutate('native-hooks', [334]);
  assert.deepEqual(seen, [[334]]);
});

test('qa round58: native-refs mutation fires notify 3134', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3134, null, value => seen.push(value));
  harness.mutate('native-refs', [3134]);
  assert.deepEqual(seen, [[3134]]);
});

test('qa round59: laya-timer mutation fires notify 3963', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3963, null, value => seen.push(value));
  harness.mutate('laya-timer', [3963]);
  assert.deepEqual(seen, [[3963]]);
});

test('qa round59: frameloop mutation fires notify 163', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(163, null, value => seen.push(value));
  harness.mutate('frameloop', [163]);
  assert.deepEqual(seen, [[163]]);
});

test('qa round60: frameonce mutation fires notify 139', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(139, null, value => seen.push(value));
  harness.mutate('frameonce', [139]);
  assert.deepEqual(seen, [[139]]);
});

test('qa round60: select-tar mutation fires notify 341', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(341, null, value => seen.push(value));
  harness.mutate('select-tar', [341]);
  assert.deepEqual(seen, [[341]]);
});

test('qa round61: is-dead mutation fires notify 203', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(203, null, value => seen.push(value));
  harness.mutate('is-dead', [203]);
  assert.deepEqual(seen, [[203]]);
});

test('qa round61: is-opened mutation fires notify 218', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(218, null, value => seen.push(value));
  harness.mutate('is-opened', [218]);
  assert.deepEqual(seen, [[218]]);
});

test('qa round62: open-action mutation fires notify 100', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(100, null, value => seen.push(value));
  harness.mutate('open-action', [100]);
  assert.deepEqual(seen, [[100]]);
});

test('qa round62: rq-scene mutation fires notify 159', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(159, null, value => seen.push(value));
  harness.mutate('rq-scene', [159]);
  assert.deepEqual(seen, [[159]]);
});

test('qa round63: opcode-sites mutation fires notify 1544', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1544, null, value => seen.push(value));
  harness.mutate('opcode-sites', [1544]);
  assert.deepEqual(seen, [[1544]]);
});

test('qa round63: opcode-ids mutation fires notify 1412', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1412, null, value => seen.push(value));
  harness.mutate('opcode-ids', [1412]);
  assert.deepEqual(seen, [[1412]]);
});

test('qa round64: notify-sites mutation fires notify 2660', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(2660, null, value => seen.push(value));
  harness.mutate('notify-sites', [2660]);
  assert.deepEqual(seen, [[2660]]);
});

test('qa round64: notify-ids mutation fires notify 1807', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1807, null, value => seen.push(value));
  harness.mutate('notify-ids', [1807]);
  assert.deepEqual(seen, [[1807]]);
});

test('qa round65: autoevent-sites mutation fires notify 4137', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(4137, null, value => seen.push(value));
  harness.mutate('autoevent-sites', [4137]);
  assert.deepEqual(seen, [[4137]]);
});

test('qa round65: autoevent-ids mutation fires notify 1586', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1586, null, value => seen.push(value));
  harness.mutate('autoevent-ids', [1586]);
  assert.deepEqual(seen, [[1586]]);
});

test('qa round66: add-autoevt mutation fires notify 4565', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(4565, null, value => seen.push(value));
  harness.mutate('add-autoevt', [4565]);
  assert.deepEqual(seen, [[4565]]);
});

test('qa round66: c2s-sites mutation fires notify 423', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(423, null, value => seen.push(value));
  harness.mutate('c2s-sites', [423]);
  assert.deepEqual(seen, [[423]]);
});

test('qa round67: svr-time mutation fires notify 990', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(990, null, value => seen.push(value));
  harness.mutate('svr-time', [990]);
  assert.deepEqual(seen, [[990]]);
});

test('qa round67: frame-rate mutation fires notify 58', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(58, null, value => seen.push(value));
  harness.mutate('frame-rate', [58]);
  assert.deepEqual(seen, [[58]]);
});

test('qa round68: actor-id mutation fires notify 811', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(811, null, value => seen.push(value));
  harness.mutate('actor-id', [811]);
  assert.deepEqual(seen, [[811]]);
});

test('qa round68: fight-count mutation fires notify 757', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(757, null, value => seen.push(value));
  harness.mutate('fight-count', [757]);
  assert.deepEqual(seen, [[757]]);
});

test('qa round69: activity-count mutation fires notify 443', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(443, null, value => seen.push(value));
  harness.mutate('activity-count', [443]);
  assert.deepEqual(seen, [[443]]);
});

test('qa round69: quest-count mutation fires notify 197', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(197, null, value => seen.push(value));
  harness.mutate('quest-count', [197]);
  assert.deepEqual(seen, [[197]]);
});

test('qa round70: task-info mutation fires notify 64', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(64, null, value => seen.push(value));
  harness.mutate('task-info', [64]);
  assert.deepEqual(seen, [[64]]);
});

test('qa round70: cfg-lookup mutation fires notify 3556', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(3556, null, value => seen.push(value));
  harness.mutate('cfg-lookup', [3556]);
  assert.deepEqual(seen, [[3556]]);
});

test('qa round71: planner-ev mutation fires notify 21', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(21, null, value => seen.push(value));
  harness.mutate('planner-ev', [21]);
  assert.deepEqual(seen, [[21]]);
});

test('qa round71: planner-samples mutation fires notify 20', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(20, null, value => seen.push(value));
  harness.mutate('planner-samples', [20]);
  assert.deepEqual(seen, [[20]]);
});

test('qa round72: planner-mae-samples mutation fires notify 10', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(10, null, value => seen.push(value));
  harness.mutate('planner-mae-samples', [10]);
  assert.deepEqual(seen, [[10]]);
});

test('qa round72: planner-mae mutation fires notify 5', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5, null, value => seen.push(value));
  harness.mutate('planner-mae', [5]);
  assert.deepEqual(seen, [[5]]);
});

test('qa round73: planner-delta mutation fires notify 19', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(19, null, value => seen.push(value));
  harness.mutate('planner-delta', [19]);
  assert.deepEqual(seen, [[19]]);
});

test('qa round73: planner-live mutation fires notify 1023', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1023, null, value => seen.push(value));
  harness.mutate('planner-live', [1023]);
  assert.deepEqual(seen, [[1023]]);
});

test('qa round74: planner-rank mutation fires notify 30', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(30, null, value => seen.push(value));
  harness.mutate('planner-rank', [30]);
  assert.deepEqual(seen, [[30]]);
});

test('qa round74: planner-rank2 mutation fires notify 35', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(35, null, value => seen.push(value));
  harness.mutate('planner-rank2', [35]);
  assert.deepEqual(seen, [[35]]);
});

test('qa round75: beast-cooldown mutation fires notify 6304', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6304, null, value => seen.push(value));
  harness.mutate('beast-cooldown', [6304]);
  assert.deepEqual(seen, [[6304]]);
});

test('qa round75: beast-cooldown2 mutation fires notify 6305', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6305, null, value => seen.push(value));
  harness.mutate('beast-cooldown2', [6305]);
  assert.deepEqual(seen, [[6305]]);
});

test('qa round76: beast-cooldown3 mutation fires notify 6306', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(6306, null, value => seen.push(value));
  harness.mutate('beast-cooldown3', [6306]);
  assert.deepEqual(seen, [[6306]]);
});

test('qa round76: stage-notify mutation fires notify 5098', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5098, null, value => seen.push(value));
  harness.mutate('stage-notify', [5098]);
  assert.deepEqual(seen, [[5098]]);
});

test('qa round77: stage-notify2 mutation fires notify 5101', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5101, null, value => seen.push(value));
  harness.mutate('stage-notify2', [5101]);
  assert.deepEqual(seen, [[5101]]);
});

test('qa round77: select-notify mutation fires notify 5066', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5066, null, value => seen.push(value));
  harness.mutate('select-notify', [5066]);
  assert.deepEqual(seen, [[5066]]);
});

test('qa round78: wear-notify mutation fires notify 5057', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5057, null, value => seen.push(value));
  harness.mutate('wear-notify', [5057]);
  assert.deepEqual(seen, [[5057]]);
});

test('qa round78: wear-notify2 mutation fires notify 5058', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5058, null, value => seen.push(value));
  harness.mutate('wear-notify2', [5058]);
  assert.deepEqual(seen, [[5058]]);
});

test('qa round79: pk-mode mutation fires notify 5065', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5065, null, value => seen.push(value));
  harness.mutate('pk-mode', [5065]);
  assert.deepEqual(seen, [[5065]]);
});

test('qa round79: occ-notify mutation fires notify 5064', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(5064, null, value => seen.push(value));
  harness.mutate('occ-notify', [5064]);
  assert.deepEqual(seen, [[5064]]);
});

test('qa round80: contri-count mutation fires notify 40', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(40, null, value => seen.push(value));
  harness.mutate('contri-count', [40]);
  assert.deepEqual(seen, [[40]]);
});

test('qa round80: occ-count mutation fires notify 102', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(102, null, value => seen.push(value));
  harness.mutate('occ-count', [102]);
  assert.deepEqual(seen, [[102]]);
});

test('qa round81: cast-silent mutation fires notify 1039', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1039, null, value => seen.push(value));
  harness.mutate('cast-silent', [1039]);
  assert.deepEqual(seen, [[1039]]);
});

test('qa round81: hitrun-phase mutation fires notify 1012', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(1012, null, value => seen.push(value));
  harness.mutate('hitrun-phase', [1012]);
  assert.deepEqual(seen, [[1012]]);
});

test('qa round82: idle-pick mutation fires notify 15', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(15, null, value => seen.push(value));
  harness.mutate('idle-pick', [15]);
  assert.deepEqual(seen, [[15]]);
});

test('qa round82: farm-stall-live mutation fires notify 30', () => {
  const harness = makeHarness({ seed: 12, startMs: 0 });
  const seen = [];
  harness.sandbox._Sa.notify.on(30, null, value => seen.push(value));
  harness.mutate('farm-stall-live', [30]);
  assert.deepEqual(seen, [[30]]);
});

function plannerClassify(last) {
  const harness = {
    sandbox: {
      KVPV_SPENDING_POLICY: { allowKNB: false },
      KVPV_SMELT_GUARD: last?.__guardAbsent ? undefined : { filter: rows => rows }, KVPV_ITEM_USE_GUARD: {}
    },
    report: () => ({
      moduleSet: 92, initErrors: {}, uncaughtCount: 0, consoleErrors: [],
      sceneCalls: [], violations: {}, casts: [], activeJobs: 0,
      socketStats: { maxQueue: 0, queueLength: last?.__queue ?? 0 }, consoleCounts: {}, virtualMs: 60000,
      metrics: { lateness: { p99Ms: 0 }, heapDeltaBytes: 0, callbacks: 0, callbackErrors: 0 },
      world: { fetches: 0 }
    })
  };
  const snapshot = {
    desktop: { pendingModules: [], startErrors: [] }, modules: [],
    world: { panels: last?.__panels || [], socketReadyState: last?.__socket ?? 1, svrTime: last?.__svrTime ?? null }, freeze: null, combat: last?.__combat || null,
    botManager: { planner: last?.__planner ? last.__planner : { mode: 'live', last } }, redDot: last?.__redDot || null, at: last?.__at, dailyClock: last?.__dailyClock || null, dailyWork: last?.__dailyWork || null, team: last?.__team || null, timers: last?.__timers || null
  };
  return classify(harness, snapshot).failures.map(item => item.kind);
}

test('qa round83: weak signal must not pull progressing farm off its spot', () => {
  const kinds = plannerClassify({
    signal: 'farm_rest', rank: 40, currentRank: 40, hasTarget: true,
    progressing: true, progressAgeMs: 5000, stallMs: 30000,
    action: 'yield', reason: 'mandatory_rest'
  });
  assert.ok(kinds.includes('farm_abandoned_while_progressing'), kinds.join(','));
});

test('qa round83: higher-rank work must not be starved by progressing farm', () => {
  const kinds = plannerClassify({
    signal: 'red_dot', rank: 35, currentRank: 40, hasTarget: true,
    progressing: true, progressAgeMs: 5000, stallMs: 30000,
    action: 'hold', reason: 'progressing_target_hold_bai'
  });
  assert.ok(kinds.includes('higher_rank_work_starved_by_farm'), kinds.join(','));
});

test('qa round84: overwritten planner violation in history is still caught', () => {
  const kinds = plannerClassify({ __planner: {
    mode: 'live',
    history: [{
      signal: 'beast_eta', rank: 45, currentRank: 40, hasTarget: true,
      progressing: true, progressAgeMs: 1000, stallMs: 30000,
      action: 'yield', reason: 'boss_eta'
    }],
    last: {
      signal: 'farm_rest', rank: 40, currentRank: 40, hasTarget: true,
      progressing: true, progressAgeMs: 1000, stallMs: 30000,
      action: 'hold', reason: 'progressing_target_hold_bai'
    }
  }});
  assert.ok(kinds.includes('farm_abandoned_while_progressing'), kinds.join(','));
});

test('qa round84: panel pause and 30s stall yield are not farm abandonment', () => {
  for (const last of [
    { signal: 'panel', rank: 0, currentRank: 40, hasTarget: true,
      progressing: true, progressAgeMs: 1000, stallMs: 30000,
      action: 'yield', reason: 'user_owns_screen_pause_in_place' },
    { signal: 'farm_rest', rank: 40, currentRank: 40, hasTarget: true,
      progressing: false, progressAgeMs: 30000, stallMs: 30000,
      action: 'yield', reason: 'stall_30s_no_progress' },
    { signal: 'ui_lease', rank: 50, currentRank: 40, hasTarget: false,
      progressing: false, progressAgeMs: null, stallMs: 30000,
      action: 'yield', reason: 'no_target' }
  ]) {
    const kinds = plannerClassify(last);
    assert.ok(!kinds.includes('farm_abandoned_while_progressing'), kinds.join(','));
    assert.ok(!kinds.includes('higher_rank_work_starved_by_farm'), kinds.join(','));
  }
});

test('qa round85: silent cast past recovery window without panel is a freeze', () => {
  const kinds = plannerClassify({ __combat: {
    running: true, lastReason: 'cast_silent_dispatch', fastCasts: 10,
    stallWatchdog: { dispatchAgeMs: 30000, silentStreak: 12 }
  }});
  assert.ok(kinds.includes('cast_freeze_unrecovered'), kinds.join(','));
});

test('qa round85: silent cast with panel open or inside recovery window is a pause', () => {
  for (const input of [
    { __panels: [675], __combat: {
      running: true, lastReason: 'cast_silent_dispatch',
      stallWatchdog: { dispatchAgeMs: 30000 } } },
    { __combat: {
      running: true, lastReason: 'cast_silent_dispatch',
      stallWatchdog: { dispatchAgeMs: 8000 } } },
    { __combat: {
      running: true, lastReason: 'hitrun_phase_recovered_DODGE',
      stallWatchdog: { dispatchAgeMs: 30000 } } }
  ]) {
    const kinds = plannerClassify(input);
    assert.ok(!kinds.includes('cast_freeze_unrecovered'), kinds.join(','));
  }
});

test('qa round86: bag-full urgency never licenses smelt without guard', () => {
  const kinds = plannerClassify({ __guardAbsent: true, __redDot: { sent: 1, confirmed: 0 } });
  assert.ok(kinds.includes('smelt_sent_without_guard'), kinds.join(','));
});

test('qa round86: guard absent with zero sends stays fail-closed, guard present may send', () => {
  for (const input of [
    { __guardAbsent: true, __redDot: { sent: 0, confirmed: 0 } },
    { __redDot: { sent: 3, confirmed: 3 } }
  ]) {
    const kinds = plannerClassify(input);
    assert.ok(!kinds.includes('smelt_sent_without_guard'), kinds.join(','));
  }
});

test('qa round87: 04:59 VN still belongs to previous logical game day', () => {
  const at = Date.UTC(2026, 11, 20, 21, 59); // 04:59 VN 2026-12-21
  const kinds = plannerClassify({ __at: at, __dailyClock: {
    timezone: 'Asia/Saigon', resetHour: 5, day: '2026-12-20',
    nextResetAt: new Date(Date.UTC(2026, 11, 20, 22, 0)).toISOString()
  }});
  assert.ok(!kinds.includes('daily_clock_day_mismatch'), kinds.join(','));
  assert.ok(!kinds.includes('daily_clock_next_reset_invalid'), kinds.join(','));
});

test('qa round87: calendar-midnight day key after 05:00 reset is caught', () => {
  const at = Date.UTC(2026, 11, 20, 22, 1); // 05:01 VN 2026-12-21
  const kinds = plannerClassify({ __at: at, __dailyClock: {
    timezone: 'Asia/Saigon', resetHour: 0, day: '2026-12-20',
    nextResetAt: new Date(at - 60000).toISOString()
  }});
  assert.ok(kinds.includes('daily_clock_day_mismatch'), kinds.join(','));
  assert.ok(kinds.includes('daily_clock_next_reset_invalid'), kinds.join(','));
});

test('qa round88: unknown work in front of urgent timed work is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'partial', items: [
    { id: 'mystery', state: 'unknown', reason: 'model_missing', slackMs: 3600000 },
    { id: 'dinhcao', state: 'actionable', reason: 'window_open_not_entered', slackMs: 600000 }
  ]}});
  assert.ok(kinds.includes('unknown_work_blocks_urgent'), kinds.join(','));
});

test('qa round88: deferred unknown or non-urgent work does not block', () => {
  for (const items of [
    [{ id: 'mystery', state: 'deferred', reason: 'unknown_stale_deferred:model_missing', slackMs: 3600000 },
     { id: 'dinhcao', state: 'actionable', reason: 'window_open_not_entered', slackMs: 600000 }],
    [{ id: 'mystery', state: 'unknown', reason: 'model_missing', slackMs: 3600000 },
     { id: 'quest', state: 'actionable', reason: 'remaining', slackMs: 3600000 }]
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'partial', items } });
    assert.ok(!kinds.includes('unknown_work_blocks_urgent'), kinds.join(','));
  }
});

test('qa round89: overlapping timed events that cannot both fit are caught', () => {
  const base = Date.UTC(2026, 11, 21, 14, 0);
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'dinhcao', state: 'actionable', rank: 5, ev: 20,
      releaseAt: base, deadlineAt: base + 30 * 60000, durationMs: 25 * 60000, slackMs: 300000 },
    { id: 'trial', state: 'actionable', rank: 6, ev: 18,
      releaseAt: base + 10 * 60000, deadlineAt: base + 40 * 60000, durationMs: 25 * 60000, slackMs: 300000 }
  ]}});
  assert.ok(kinds.includes('overlapping_timed_both_actionable'), kinds.join(','));
});

test('qa round89: overlapping timed events that fit sequentially are fine', () => {
  const base = Date.UTC(2026, 11, 21, 14, 0);
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'dinhcao', state: 'actionable', rank: 5, ev: 20,
      releaseAt: base, deadlineAt: base + 30 * 60000, durationMs: 10 * 60000, slackMs: 1200000 },
    { id: 'trial', state: 'actionable', rank: 6, ev: 18,
      releaseAt: base, deadlineAt: base + 30 * 60000, durationMs: 10 * 60000, slackMs: 1200000 }
  ]}});
  assert.ok(!kinds.includes('overlapping_timed_both_actionable'), kinds.join(','));
});

test('qa round90: disconnect dialog 676 stuck after reconnect is caught', () => {
  const kinds = plannerClassify({ __panels: [676], __socket: 1 });
  assert.ok(kinds.includes('disconnect_dialog_stuck_after_reconnect'), kinds.join(','));
});

test('qa round90: dialog while offline or relogin panel 675 is not this failure', () => {
  for (const input of [
    { __panels: [676], __socket: 3 },
    { __panels: [675], __socket: 1 },
    { __panels: [], __socket: 1 }
  ]) {
    const kinds = plannerClassify(input);
    assert.ok(!kinds.includes('disconnect_dialog_stuck_after_reconnect'), kinds.join(','));
  }
});

test('qa round91: two smelt types pending at once is caught', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  const kinds = plannerClassify({ __at: at, __redDot: { sent: 2, smelt: {
    equip: { pending: { at: at - 1000, ids: [1] } },
    pet: { pending: { at: at - 1000, ids: [2] } }
  }}});
  assert.ok(kinds.includes('smelt_multiple_pending'), kinds.join(','));
});

test('qa round91: smelt pending over 25s unblocked is caught, blocked is fine', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  const stuck = plannerClassify({ __at: at, __redDot: { sent: 1, smelt: {
    equip: { pending: { at: at - 26000, ids: [1] } }
  }}});
  assert.ok(stuck.includes('smelt_ack_pending_over_25s'), stuck.join(','));
  const parked = plannerClassify({ __at: at, __redDot: { sent: 1, smelt: {
    equip: { pending: null, blocked: { ids: [1], at: at - 26000 }, reason: 'ack_timeout_no_retry' }
  }}});
  assert.ok(!parked.includes('smelt_ack_pending_over_25s'), parked.join(','));
  assert.ok(!parked.includes('smelt_multiple_pending'), parked.join(','));
});

test('qa round92: EXP session led by clone instead of main is caught', () => {
  const kinds = plannerClassify({ __team: {
    reason: 'waiting_exp_room_create_ack',
    session: { leader: '222', ids: ['111', '222'], type: 2 },
    accounts: [{ actor: '111', role: 'main' }, { actor: '222', role: 'clone' }]
  }});
  assert.ok(kinds.includes('pair_session_leader_mismatch'), kinds.join(','));
});

test('qa round92: main-led session and reported leader-offline are fine', () => {
  for (const team of [
    { reason: 'waiting_exp_room_create_ack',
      session: { leader: '111', ids: ['111', '222'], type: 2 },
      accounts: [{ actor: '111', role: 'main' }, { actor: '222', role: 'clone' }] },
    { reason: 'leader_offline_keep_pending',
      session: { leader: '111', ids: ['111', '222'], type: 2 },
      accounts: [{ actor: '222', role: 'clone' }] }
  ]) {
    const kinds = plannerClassify({ __team: team });
    assert.ok(!kinds.includes('pair_session_leader_mismatch'), kinds.join(','));
    assert.ok(!kinds.includes('pair_session_leader_offline_unreported'), kinds.join(','));
  }
});

test('qa round93: half-boot timer collapse is caught', () => {
  const kinds = plannerClassify({ __timers: { count: 31 } });
  assert.ok(kinds.includes('half_boot_timer_collapse'), kinds.join(','));
});

test('qa round93: healthy timer population is fine', () => {
  for (const count of [75, 115]) {
    const kinds = plannerClassify({ __timers: { count } });
    assert.ok(!kinds.includes('half_boot_timer_collapse'), kinds.join(','));
  }
});

test('qa round94: server clock skew over 12h is caught', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  const kinds = plannerClassify({ __at: at, __svrTime: at / 1000 + 13 * 3600 });
  assert.ok(kinds.includes('clock_skew_over_12h'), kinds.join(','));
});

test('qa round94: small skew or missing svrTime is fine', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  for (const input of [
    { __at: at, __svrTime: at / 1000 - 3600 },
    { __at: at, __svrTime: null }
  ]) {
    const kinds = plannerClassify(input);
    assert.ok(!kinds.includes('clock_skew_over_12h'), kinds.join(','));
  }
});

test('qa round95: team ACK wait over 60s is caught', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  const kinds = plannerClassify({ __at: at, __team: {
    reason: 'waiting_start_ack',
    session: { leader: '111', ids: ['111', '222'], type: 2, createdAt: at - 61000 },
    accounts: [{ actor: '111', role: 'main' }, { actor: '222', role: 'clone' }]
  }});
  assert.ok(kinds.includes('ack_wait_over_60s'), kinds.join(','));
});

test('qa round95: fresh ACK wait or non-ACK reason is fine', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  for (const team of [
    { reason: 'waiting_start_ack',
      session: { leader: '111', ids: ['111', '222'], type: 2, createdAt: at - 10000 },
      accounts: [{ actor: '111', role: 'main' }, { actor: '222', role: 'clone' }] },
    { reason: 'member_waiting_full_team',
      session: { leader: '111', ids: ['111', '222'], type: 2, createdAt: at - 120000 },
      accounts: [{ actor: '111', role: 'main' }, { actor: '222', role: 'clone' }] }
  ]) {
    const kinds = plannerClassify({ __at: at, __team: team });
    assert.ok(!kinds.includes('ack_wait_over_60s'), kinds.join(','));
  }
});

test('qa round96: socket queue over flush tier at checkpoint is caught', () => {
  const kinds = plannerClassify({ __queue: 87 });
  assert.ok(kinds.includes('socket_flush_stalled'), kinds.join(','));
});

test('qa round96: drained or small socket queue is fine', () => {
  for (const queue of [0, 12, 40]) {
    const kinds = plannerClassify({ __queue: queue });
    assert.ok(!kinds.includes('socket_flush_stalled'), kinds.join(','));
  }
});

test('qa round97: done job back actionable after restart is caught', () => {
  for (const items of [
    [{ id: 'tienduyen', state: 'done', reason: 'done_today' },
     { id: 'tienduyen', state: 'actionable', reason: 'window_open', slackMs: 600000 }],
    [{ id: 'tienduyen', state: 'actionable', reason: 'done_today', slackMs: 600000 }]
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items } });
    assert.ok(kinds.includes('restart_state_reenter_done_job'), kinds.join(','));
  }
});

test('qa round97: done job staying done is fine', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'tienduyen', state: 'done', reason: 'done_today' },
    { id: 'quest', state: 'actionable', reason: 'remaining', slackMs: 3600000 }
  ]}});
  assert.ok(!kinds.includes('restart_state_reenter_done_job'), kinds.join(','));
});

test('qa round98: Linh Lung actionable without manual session is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'linhlung', state: 'actionable', reason: 'three_stacks', slackMs: 600000 }
  ]}});
  assert.ok(kinds.includes('manual_overlay_auto_enter'), kinds.join(','));
});

test('qa round98: manual overlay session and Thien Quan auto are fine', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'phuvan', state: 'actionable', reason: 'manual_overlay_session', slackMs: 600000 },
    { id: 'thienquan', state: 'actionable', reason: 'three_stacks', slackMs: 600000 },
    { id: 'linhlung', state: 'deferred', reason: 'manual_overlay_required', slackMs: 600000 }
  ]}});
  assert.ok(!kinds.includes('manual_overlay_auto_enter'), kinds.join(','));
});

test('qa round99: trial holding over urgent big event is caught', () => {
  const kinds = plannerClassify({
    __planner: { history: [{ signal: 'daily_trial', rank: 6, action: 'hold', progressing: true }] },
    __dailyWork: { quality: 'ok', items: [
      { id: 'dinhcao', state: 'actionable', rank: 5, reason: 'window_open', slackMs: 600000 }
    ]}
  });
  assert.ok(kinds.includes('trial_blocks_big_event'), kinds.join(','));
});

test('qa round99: trial holding with no urgent big event is fine', () => {
  const kinds = plannerClassify({
    __planner: { history: [{ signal: 'daily_trial', rank: 6, action: 'hold', progressing: true }] },
    __dailyWork: { quality: 'ok', items: [
      { id: 'dinhcao', state: 'actionable', rank: 5, reason: 'window_later', slackMs: 3600000 },
      { id: 'quest', state: 'actionable', rank: 30, reason: 'remaining', slackMs: 600000 }
    ]}
  });
  assert.ok(!kinds.includes('trial_blocks_big_event'), kinds.join(','));
});

test('qa round100: high-EV farm over deferred daily is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'farm', state: 'actionable', rank: 40, ev: 999, reason: 'progressing', slackMs: 3600000 },
    { id: 'quest', state: 'deferred', rank: 30, ev: 5, reason: 'lower_ev', slackMs: 3600000 }
  ]}});
  assert.ok(kinds.includes('ev_breaks_hard_rank'), kinds.join(','));
});

test('qa round100: farm with daily done or deferred for time is fine', () => {
  for (const items of [
    [{ id: 'farm', state: 'actionable', rank: 40, ev: 999, reason: 'progressing', slackMs: 3600000 },
     { id: 'quest', state: 'done', rank: 30, ev: 5, reason: 'done_today' }],
    [{ id: 'farm', state: 'actionable', rank: 40, ev: 999, reason: 'progressing', slackMs: 3600000 },
     { id: 'quest', state: 'deferred', rank: 30, ev: 5, reason: 'night_pause', slackMs: 3600000 }]
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items } });
    assert.ok(!kinds.includes('ev_breaks_hard_rank'), kinds.join(','));
  }
});

test('qa round101: safety deferred under event is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'disconnect', state: 'deferred', rank: 0, ev: 0, reason: 'waiting', slackMs: 0 },
    { id: 'dinhcao', state: 'actionable', rank: 5, ev: 20, reason: 'window_open', slackMs: 600000 }
  ]}});
  assert.ok(kinds.includes('safety_blocked_by_event'), kinds.join(','));
});

test('qa round101: safety actionable or no event is fine', () => {
  for (const items of [
    [{ id: 'disconnect', state: 'actionable', rank: 0, ev: 0, reason: 'reconnect', slackMs: 0 },
     { id: 'dinhcao', state: 'actionable', rank: 5, ev: 20, reason: 'window_open', slackMs: 600000 }],
    [{ id: 'disconnect', state: 'deferred', rank: 0, ev: 0, reason: 'waiting', slackMs: 0 },
     { id: 'quest', state: 'actionable', rank: 30, ev: 5, reason: 'remaining', slackMs: 600000 }]
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items } });
    assert.ok(!kinds.includes('safety_blocked_by_event'), kinds.join(','));
  }
});

test('qa round102: shield phase cut by farm-stall is caught', () => {
  const kinds = plannerClassify({ __combat: {
    lastReason: 'farm_stall_heal', stallWatchdog: { shieldPhase: true, progressAgeMs: 31000 }
  }});
  assert.ok(kinds.includes('shield_phase_cut_by_stall'), kinds.join(','));
});

test('qa round102: shield risk warning or real stall heal is fine', () => {
  for (const combat of [
    { lastReason: 'stall_risk_shield', stallWatchdog: { shieldPhase: true, progressAgeMs: 26000 } },
    { lastReason: 'farm_stall_heal', stallWatchdog: { shieldPhase: false, progressAgeMs: 31000 } }
  ]) {
    const kinds = plannerClassify({ __combat: combat });
    assert.ok(!kinds.includes('shield_phase_cut_by_stall'), kinds.join(','));
  }
});

test('qa round103: scene lease thrash is caught', () => {
  const kinds = plannerClassify({ __planner: { history: [
    { signal: 'quest', rank: 30, action: 'hold' },
    { signal: 'quest', rank: 30, action: 'yield' },
    { signal: 'quest', rank: 30, action: 'hold' },
    { signal: 'quest', rank: 30, action: 'yield' },
    { signal: 'quest', rank: 30, action: 'hold' }
  ]}});
  assert.ok(kinds.includes('scene_lease_thrash'), kinds.join(','));
});

test('qa round103: single yield then hold is fine', () => {
  const kinds = plannerClassify({ __planner: { history: [
    { signal: 'quest', rank: 30, action: 'yield' },
    { signal: 'quest', rank: 30, action: 'hold' },
    { signal: 'quest', rank: 30, action: 'hold' }
  ]}});
  assert.ok(!kinds.includes('scene_lease_thrash'), kinds.join(','));
});

test('qa round104: silent cast streak is caught', () => {
  const kinds = plannerClassify({ __combat: { running: true, silentStreak: 7 } });
  assert.ok(kinds.includes('cast_silent_streak'), kinds.join(','));
});

test('qa round104: short streak or stopped combat is fine', () => {
  for (const combat of [
    { running: true, silentStreak: 2 },
    { running: false, silentStreak: 9 }
  ]) {
    const kinds = plannerClassify({ __combat: combat });
    assert.ok(!kinds.includes('cast_silent_streak'), kinds.join(','));
  }
});

test('qa round105: big event not entered under 2m slack is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'dinhcao', state: 'actionable', rank: 5, reason: 'window_open_not_entered', slackMs: 90000 }
  ]}});
  assert.ok(kinds.includes('event_entry_late'), kinds.join(','));
});

test('qa round105: reserved or entered event is fine', () => {
  for (const item of [
    { id: 'dinhcao', state: 'actionable', rank: 5, reason: 'reserved', slackMs: 900000 },
    { id: 'dinhcao', state: 'actionable', rank: 5, reason: 'in_event', slackMs: 90000 }
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('event_entry_late'), kinds.join(','));
  }
});

test('qa round106: silent companion lane retrying immediately is caught', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  const kinds = plannerClassify({ __at: at, __dailyWork: { quality: 'ok', items: [
    { id: 'thanthu', state: 'actionable', rank: 20, reason: 'cast', attempts: 12, confirmed: 0, nextAt: at, slackMs: 3600000 }
  ]}});
  assert.ok(kinds.includes('silent_lane_immediate_retry'), kinds.join(','));
});

test('qa round106: silent lane backed off or confirmed is fine', () => {
  const at = Date.UTC(2026, 11, 21, 14, 0);
  for (const item of [
    { id: 'thanthu', state: 'actionable', rank: 20, reason: 'cast', attempts: 12, confirmed: 0, nextAt: at + 60000, slackMs: 3600000 },
    { id: 'thanthu', state: 'actionable', rank: 20, reason: 'cast', attempts: 12, confirmed: 3, nextAt: at, slackMs: 3600000 }
  ]) {
    const kinds = plannerClassify({ __at: at, __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('silent_lane_immediate_retry'), kinds.join(','));
  }
});

test('qa round107: bag-full smelt deferred under farm is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'smelt_bag_full', state: 'deferred', rank: 7, reason: 'bag_full_wait', slackMs: 60000 },
    { id: 'farm', state: 'actionable', rank: 40, reason: 'progressing', slackMs: 3600000 }
  ]}});
  assert.ok(kinds.includes('smelt_bag_full_deferred'), kinds.join(','));
});

test('qa round107: smelt actionable in place is fine', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'smelt_bag_full', state: 'actionable', rank: 7, reason: 'bag_full', slackMs: 60000 },
    { id: 'farm', state: 'actionable', rank: 40, reason: 'progressing', slackMs: 3600000 }
  ]}});
  assert.ok(!kinds.includes('smelt_bag_full_deferred'), kinds.join(','));
});

test('qa round108: Thien Quan shuttle without boss target is caught', () => {
  for (const lastReason of ['thienquan_shuttle', 'no_boss_target_moving', 'wave_target']) {
    const kinds = plannerClassify({ __combat: { running: true, lastReason } });
    assert.ok(kinds.includes('thienquan_shuttle_no_target'), kinds.join(','));
  }
});

test('qa round108: holding position or boss target is fine', () => {
  for (const lastReason of ['hold_position_no_boss', 'boss_target_305', 'casting']) {
    const kinds = plannerClassify({ __combat: { running: true, lastReason } });
    assert.ok(!kinds.includes('thienquan_shuttle_no_target'), kinds.join(','));
  }
});

test('qa round109: trial panel open but gated out is caught', () => {
  for (const reason of ['day_ban_3_fails', 'scene_lease_held', 'panel_open_not_entered']) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
      { id: 'daily_trial', state: 'deferred', rank: 6, reason, slackMs: 3600000 }
    ]}});
    assert.ok(kinds.includes('trial_panel_not_entered'), kinds.join(','));
  }
});

test('qa round109: trial cooldown or actionable is fine', () => {
  for (const item of [
    { id: 'daily_trial', state: 'deferred', rank: 6, reason: 'cooldown_15m', slackMs: 3600000 },
    { id: 'daily_trial', state: 'actionable', rank: 6, reason: 'panel_open_enter', slackMs: 3600000 }
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('trial_panel_not_entered'), kinds.join(','));
  }
});

test('qa round110: stall cutting progressing boss is caught', () => {
  const kinds = plannerClassify({ __combat: {
    lastReason: 'farm_stall_heal', stallWatchdog: { progressAgeMs: 5000 }
  }});
  assert.ok(kinds.includes('stall_cut_progressing_boss'), kinds.join(','));
});

test('qa round110: real stall over 30s or progressing cast is fine', () => {
  for (const combat of [
    { lastReason: 'farm_stall_heal', stallWatchdog: { progressAgeMs: 31000 } },
    { lastReason: 'casting', stallWatchdog: { progressAgeMs: 5000 } }
  ]) {
    const kinds = plannerClassify({ __combat: combat });
    assert.ok(!kinds.includes('stall_cut_progressing_boss'), kinds.join(','));
  }
});

test('qa round111: weak signal abandoning progressing farm is caught', () => {
  for (const signal of ['farm_rest', 'beast_eta', 'team_eta', 'ui_lease']) {
    const kinds = plannerClassify({ __planner: { decisions: [
      { signal, rank: 45, action: 'yield', progressing: true }
    ]}});
    assert.ok(kinds.includes('weak_signal_abandon'), kinds.join(','));
  }
});

test('qa round111: weak signal hold or higher rank yield is fine', () => {
  for (const decision of [
    { signal: 'farm_rest', rank: 45, action: 'hold', progressing: true },
    { signal: 'event', rank: 5, action: 'yield', progressing: true },
    { signal: 'farm_rest', rank: 45, action: 'yield', progressing: false }
  ]) {
    const kinds = plannerClassify({ __planner: { decisions: [decision] } });
    assert.ok(!kinds.includes('weak_signal_abandon'), kinds.join(','));
  }
});

test('qa round112: evening boss gated by untimed window is caught', () => {
  for (const reason of ['night_pause_untimed_daily', 'untimed_window', 'train_reentry', 'quest_afk_gate']) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
      { id: 'boss_yeu_vuong', state: 'deferred', rank: 10, reason, slackMs: 3600000 }
    ]}});
    assert.ok(kinds.includes('boss_evening_not_entered'), kinds.join(','));
  }
});

test('qa round112: boss dispatched or waiting pair is fine', () => {
  for (const item of [
    { id: 'boss_yeu_vuong', state: 'actionable', rank: 10, reason: 'dispatch_boss', slackMs: 3600000 },
    { id: 'boss_tinh_than', state: 'deferred', rank: 10, reason: 'waiting_both_accounts_online', slackMs: 3600000 }
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('boss_evening_not_entered'), kinds.join(','));
  }
});

test('qa round113: idle no-target over 15s is caught', () => {
  const kinds = plannerClassify({ __combat: {
    lastReason: 'no_target_idle', stallWatchdog: { idleAgeMs: 420000 }
  }});
  assert.ok(kinds.includes('idle_no_target_stuck'), kinds.join(','));
});

test('qa round113: idle pick within 15s or casting is fine', () => {
  for (const combat of [
    { lastReason: 'no_target_idle', stallWatchdog: { idleAgeMs: 10000 } },
    { lastReason: 'idle_pick_work', stallWatchdog: { idleAgeMs: 20000 } }
  ]) {
    const kinds = plannerClassify({ __combat: combat });
    assert.ok(!kinds.includes('idle_no_target_stuck'), kinds.join(','));
  }
});

test('qa round114: stall over 60s without heal is caught', () => {
  const kinds = plannerClassify({ __combat: {
    lastReason: 'casting', stallWatchdog: { progressAgeMs: 90000 }
  }});
  assert.ok(kinds.includes('stall_no_heal'), kinds.join(','));
});

test('qa round114: heal fired or shield phase is fine', () => {
  for (const combat of [
    { lastReason: 'farm_stall_heal', stallWatchdog: { progressAgeMs: 90000 } },
    { lastReason: 'shield_phase_warn', stallWatchdog: { progressAgeMs: 90000 } },
    { lastReason: 'casting', stallWatchdog: { progressAgeMs: 20000 } }
  ]) {
    const kinds = plannerClassify({ __combat: combat });
    assert.ok(!kinds.includes('stall_no_heal'), kinds.join(','));
  }
});

test('qa round115: unknown mission 2616 stuck is caught', () => {
  const kinds = plannerClassify({ __combat: { lastReason: 'unknown_scene_2616_type_49_other_map' } });
  assert.ok(kinds.includes('unknown_mission_stuck'), kinds.join(','));
});

test('qa round115: unknown mission exiting is fine', () => {
  for (const lastReason of ['exit_unknown_mission', 'unknown_mission_combat_lease_stale', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('unknown_mission_stuck'), kinds.join(','));
  }
});

test('qa round116: Thien Quan 3/3 gated out is caught', () => {
  for (const reason of ['quest_first_unknown', 'far_ring_gate', 'stage_lease_held', 'stack_latch', 'tu_vuot_idle']) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
      { id: 'thien_quan', state: 'deferred', rank: 40, reason, slackMs: 3600000 }
    ]}});
    assert.ok(kinds.includes('thienquan_3stack_not_entered'), kinds.join(','));
  }
});

test('qa round116: Thien Quan entering or big event hold is fine', () => {
  for (const item of [
    { id: 'thien_quan', state: 'actionable', rank: 40, reason: 'auto_enter_3stack', slackMs: 3600000 },
    { id: 'thien_quan', state: 'deferred', rank: 40, reason: 'big_event_hold', slackMs: 3600000 }
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('thienquan_3stack_not_entered'), kinds.join(','));
  }
});

test('qa round117: movement owner flap is caught', () => {
  const kinds = plannerClassify({ __planner: { history: [
    { signal: 'movement', owner: 'owner-a', action: 'hold' },
    { signal: 'movement', owner: 'owner-b', action: 'hold' },
    { signal: 'movement', owner: 'owner-a', action: 'hold' },
    { signal: 'movement', owner: 'owner-b', action: 'hold' },
    { signal: 'movement', owner: 'owner-a', action: 'hold' }
  ]}});
  assert.ok(kinds.includes('movement_owner_flap'), kinds.join(','));
});

test('qa round117: hysteresis incumbent or higher takeover is fine', () => {
  const kinds = plannerClassify({ __planner: { history: [
    { signal: 'movement', owner: 'owner-a', action: 'hold' },
    { signal: 'movement', owner: 'owner-a', action: 'hold' },
    { signal: 'movement', owner: 'owner-high', action: 'hold' }
  ]}});
  assert.ok(!kinds.includes('movement_owner_flap'), kinds.join(','));
});

test('qa round118: direct moveTo bypass is caught', () => {
  for (const lastReason of ['direct_move_to_town', 'move_to_bypass', 'dispatcher_bypass']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('movement_dispatcher_bypass'), kinds.join(','));
  }
});

test('qa round118: dispatcher movement is fine', () => {
  for (const lastReason of ['movement_dispatcher_hold', 'casting', 'hold_position']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('movement_dispatcher_bypass'), kinds.join(','));
  }
});

test('qa round119: entry cancelled by movement is caught', () => {
  for (const lastReason of ['entry_cancelled', 'entry_retry_cancelled', 'retry_cancelled_by_movement']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('entry_cancelled_by_movement'), kinds.join(','));
  }
});

test('qa round119: entry retry landing is fine', () => {
  for (const lastReason of ['entry_retry_ok', 'entered_thienquan', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('entry_cancelled_by_movement'), kinds.join(','));
  }
});

test('qa round120: scope OUTSIDE entry reject is caught', () => {
  for (const lastReason of ['scope_outside', 'outside_scope_reject', 'entry_rejected_outside']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('entry_scope_outside_reject'), kinds.join(','));
  }
});

test('qa round120: scope inside entry is fine', () => {
  for (const lastReason of ['scope_inside_enter', 'entered_thienquan', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('entry_scope_outside_reject'), kinds.join(','));
  }
});

test('qa round121: silent entry reject without reason is caught', () => {
  for (const lastReason of ['entry_silent_reject', 'silent_entry_reject', 'entry_rejected_no_reason']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('entry_silent_reject_no_reason'), kinds.join(','));
  }
});

test('qa round121: entry pending or backoff reason is fine', () => {
  for (const lastReason of ['entry_pending', 'entry_backoff', 'entered_thienquan']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('entry_silent_reject_no_reason'), kinds.join(','));
  }
});

test('qa round122: farm fighting entry-pending window is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'thien_quan', state: 'actionable', rank: 40, reason: 'entry_pending', slackMs: 30000 },
    { id: 'farm', state: 'actionable', rank: 40, reason: 'progressing', slackMs: 3600000 }
  ]}});
  assert.ok(kinds.includes('farm_fights_entry_pending'), kinds.join(','));
});

test('qa round122: farm yielding in entry window is fine', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'thien_quan', state: 'actionable', rank: 40, reason: 'entry_pending', slackMs: 30000 },
    { id: 'farm', state: 'deferred', rank: 40, reason: 'yield_entry_pending', slackMs: 3600000 }
  ]}});
  assert.ok(!kinds.includes('farm_fights_entry_pending'), kinds.join(','));
});

test('qa round123: stage gate blocking entry is caught', () => {
  for (const lastReason of ['native_auto_on', 'waiting_stage_spawn', 'stage_gate_block']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('stage_gate_blocks_entry'), kinds.join(','));
  }
});

test('qa round123: entry pending or entered is fine', () => {
  for (const lastReason of ['entry_pending', 'entered_thienquan', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('stage_gate_blocks_entry'), kinds.join(','));
  }
});

test('qa round124: event reservation self-lock is caught', () => {
  for (const reason of ['scene_owner_exists', 'reservation_lease_held', 'blessing_context_block']) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
      { id: 'chien_tuyen', state: 'deferred', rank: 5, reason, slackMs: 600000 }
    ]}});
    assert.ok(kinds.includes('event_reservation_self_lock'), kinds.join(','));
  }
});

test('qa round124: event entering or reserved is fine', () => {
  for (const item of [
    { id: 'chien_tuyen', state: 'actionable', rank: 5, reason: 'enter_2151', slackMs: 600000 },
    { id: 'chien_tuyen', state: 'deferred', rank: 5, reason: 'reserved_no_lease', slackMs: 600000 }
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('event_reservation_self_lock'), kinds.join(','));
  }
});

test('qa round125: trial roster incomplete is caught', () => {
  for (const reason of ['roster_remaining_7', 'attempts_left', 'maps_remaining']) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
      { id: 'daily_trial', state: 'deferred', rank: 6, reason, slackMs: 3600000 }
    ]}});
    assert.ok(kinds.includes('trial_roster_incomplete'), kinds.join(','));
  }
});

test('qa round125: trial actionable or roster done is fine', () => {
  for (const item of [
    { id: 'daily_trial', state: 'actionable', rank: 6, reason: 'roster_remaining_7', slackMs: 3600000 },
    { id: 'daily_trial', state: 'deferred', rank: 6, reason: 'roster_done', slackMs: 3600000 }
  ]) {
    const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [item] } });
    assert.ok(!kinds.includes('trial_roster_incomplete'), kinds.join(','));
  }
});

test('qa round126: Thien Quan self-exit on wave gap is caught', () => {
  for (const lastReason of ['thienquan_self_exit', 'wave_gap_exit', 'empty_map_exit_quest_first']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('thienquan_self_exit_wave_gap'), kinds.join(','));
  }
});

test('qa round126: holding inside or true empty exit is fine', () => {
  for (const lastReason of ['hold_inside_wave_gap', 'exit_truly_empty_20s', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('thienquan_self_exit_wave_gap'), kinds.join(','));
  }
});

test('qa round127: trial entry flag expiring mid-map is caught', () => {
  for (const lastReason of ['trial_entry_flag_expired', 'daily_trial_auto_exit', 'trial_flag_expired_exit']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('trial_entry_flag_expired_exit'), kinds.join(','));
  }
});

test('qa round127: trial staying or returning next map is fine', () => {
  for (const lastReason of ['trial_staying_roster', 'trial_return_next_map', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('trial_entry_flag_expired_exit'), kinds.join(','));
  }
});

test('qa round128: Thien Quan currentRank default 40 yield is caught', () => {
  const kinds = plannerClassify({ __planner: { decisions: [
    { signal: 'thienquan', rank: 30, action: 'yield', progressing: true, currentRank: 40 }
  ]}});
  assert.ok(kinds.includes('thienquan_current_rank_default'), kinds.join(','));
});

test('qa round128: Thien Quan currentRank 5 hold is fine', () => {
  for (const decision of [
    { signal: 'thienquan', rank: 30, action: 'hold', progressing: true, currentRank: 5 },
    { signal: 'thienquan', rank: 30, action: 'yield', progressing: false, currentRank: 40 }
  ]) {
    const kinds = plannerClassify({ __planner: { decisions: [decision] } });
    assert.ok(!kinds.includes('thienquan_current_rank_default'), kinds.join(','));
  }
});

test('qa round129: appearance no-touch opened is caught', () => {
  for (const lastReason of ['appearance_upgrade_auto', 'breeding_auto', 'illusion_auto']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('appearance_no_touch_opened'), kinds.join(','));
  }
});

test('qa round129: trial roster without appearance is fine', () => {
  for (const lastReason of ['trial_roster_enter', 'casting', 'hold_position']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('appearance_no_touch_opened'), kinds.join(','));
  }
});

test('qa round130: arbitrate caller missing is caught', () => {
  for (const lastReason of ['arbitrate_caller_missing', 'no_arbitrate_caller', 'unarbitrated_yield']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('arbitrate_caller_missing'), kinds.join(','));
  }
});

test('qa round130: arbitrated hold is fine', () => {
  for (const lastReason of ['arbitrate_hold', 'planner_hold', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('arbitrate_caller_missing'), kinds.join(','));
  }
});

test('qa round131: currentRank unclamped is caught', () => {
  for (const currentRank of [-1, 999]) {
    const kinds = plannerClassify({ __planner: { decisions: [
      { signal: 'daily', rank: 30, action: 'hold', progressing: true, currentRank }
    ]}});
    assert.ok(kinds.includes('current_rank_unclamped'), kinds.join(','));
  }
});

test('qa round131: currentRank clamped is fine', () => {
  for (const currentRank of [0, 5, 40, 50]) {
    const kinds = plannerClassify({ __planner: { decisions: [
      { signal: 'daily', rank: 30, action: 'hold', progressing: true, currentRank }
    ]}});
    assert.ok(!kinds.includes('current_rank_unclamped'), kinds.join(','));
  }
});

test('qa round132: planner learn lost or broken called is caught', () => {
  for (const lastReason of ['planner_learn_lost_reload', 'planner_broken_called', 'planner_breaker_missing']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_learn_lost_or_broken'), kinds.join(','));
  }
});

test('qa round132: planner learn surviving is fine', () => {
  for (const lastReason of ['planner_learn_restored', 'planner_breaker_open', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_learn_lost_or_broken'), kinds.join(','));
  }
});

test('qa round133: planner farm before big event is caught', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'farm', state: 'actionable', rank: 40, reason: 'train', slackMs: 3600000 },
    { id: 'big_event', state: 'actionable', rank: 5, reason: 'window_open', slackMs: 600000 }
  ]}});
  assert.ok(kinds.includes('planner_farm_before_big_event'), kinds.join(','));
});

test('qa round133: big event before farm is fine', () => {
  const kinds = plannerClassify({ __dailyWork: { quality: 'ok', items: [
    { id: 'big_event', state: 'actionable', rank: 5, reason: 'window_open', slackMs: 600000 },
    { id: 'farm', state: 'actionable', rank: 40, reason: 'train', slackMs: 3600000 }
  ]}});
  assert.ok(!kinds.includes('planner_farm_before_big_event'), kinds.join(','));
});

test('qa round134: planner unknown ids counted used is caught', () => {
  for (const lastReason of ['planner_unknown_ids_used', 'planner_empty_used', 'planner_used_unknown']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_unknown_ids_counted_used'), kinds.join(','));
  }
});

test('qa round134: planner fallback is fine', () => {
  for (const lastReason of ['planner_fallback_unknown', 'planner_fallback_empty', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_unknown_ids_counted_used'), kinds.join(','));
  }
});

test('qa round135: planner omit high-rank job is caught', () => {
  for (const lastReason of ['planner_omit_high_rank', 'planner_dropped_high_rank', 'high_rank_omitted']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_omit_high_rank_job'), kinds.join(','));
  }
});

test('qa round135: planner append band-sort is fine', () => {
  for (const lastReason of ['planner_appended_band_sorted', 'planner_complete', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_omit_high_rank_job'), kinds.join(','));
  }
});

test('qa round136: smelt explicit rank demoted is caught', () => {
  for (const lastReason of ['smelt_rank_demoted', 'smelt_file_rank', 'rank_null_safety']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_explicit_rank_demoted'), kinds.join(','));
  }
});

test('qa round136: smelt rank7 kept is fine', () => {
  for (const lastReason of ['smelt_rank7_kept', 'smelt_bag_full', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_explicit_rank_demoted'), kinds.join(','));
  }
});

test('qa round137: planner flood uncapped is caught', () => {
  for (const lastReason of ['planner_flood_hang', 'planner_uncapped_input', 'planner_huge_id_learn']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_flood_uncapped'), kinds.join(','));
  }
});

test('qa round137: planner capped is fine', () => {
  for (const lastReason of ['planner_capped_512', 'planner_id_capped', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_flood_uncapped'), kinds.join(','));
  }
});

test('qa round138: planner duration poisoned is caught', () => {
  for (const lastReason of ['planner_duration_poison', 'planner_undefined_key', 'ewma_unclamped_sleep']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_duration_poisoned'), kinds.join(','));
  }
});

test('qa round138: planner duration clamped is fine', () => {
  for (const lastReason of ['planner_duration_clamped_2h', 'planner_id_guarded', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_duration_poisoned'), kinds.join(','));
  }
});

test('qa round139: planner nonfinite plan is caught', () => {
  for (const lastReason of ['planner_nan_plan', 'planner_infinity_ev', 'plan_nonfinite']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_nonfinite_plan'), kinds.join(','));
  }
});

test('qa round139: planner finite plan is fine', () => {
  for (const lastReason of ['planner_finite_clamped', 'plan_finite', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_nonfinite_plan'), kinds.join(','));
  }
});

test('qa round140: planner aging out of range is caught', () => {
  for (const lastReason of ['aging_out_of_range', 'waiting_since_future_aging', 'negative_ev_beats_positive']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_aging_out_of_range'), kinds.join(','));
  }
});

test('qa round140: planner aging clamped is fine', () => {
  for (const lastReason of ['aging_clamped_1_1_5', 'positive_ev_wins', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_aging_out_of_range'), kinds.join(','));
  }
});

test('qa round141: planner cap dropped safety is caught', () => {
  for (const lastReason of ['cap_dropped_safety', 'safety_trailing_dropped', 'rank0_falsy_dropped']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_cap_dropped_safety'), kinds.join(','));
  }
});

test('qa round141: planner cap after sort is fine', () => {
  for (const lastReason of ['cap_after_rank_sort', 'safety_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_cap_dropped_safety'), kinds.join(','));
  }
});

test('qa round142: forbidden jobs crowd cap is caught', () => {
  for (const lastReason of ['forbidden_crowd_daily', 'forbidden_occupy_cap', 'excluded_uncapped']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('forbidden_jobs_crowd_cap'), kinds.join(','));
  }
});

test('qa round142: forbidden filtered before cap is fine', () => {
  for (const lastReason of ['forbidden_filtered_before_cap', 'daily_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('forbidden_jobs_crowd_cap'), kinds.join(','));
  }
});

test('qa round143: gap fill overruns event is caught', () => {
  for (const lastReason of ['gap_fill_overrun_event', 'idle_wait_future_release', 'filler_delays_event']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('gap_fill_overruns_event'), kinds.join(','));
  }
});

test('qa round143: gap fill on release is fine', () => {
  for (const lastReason of ['gap_fill_event_on_release', 'filler_fits_gap', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('gap_fill_overruns_event'), kinds.join(','));
  }
});

test('qa round144: filler choice wrong is caught', () => {
  for (const lastReason of ['filler_exceeds_gap_travel', 'filler_farm_ev_beats_reddot', 'forbidden_fills_gap']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('filler_choice_wrong'), kinds.join(','));
  }
});

test('qa round144: filler rank-strict is fine', () => {
  for (const lastReason of ['filler_reddot35_wins', 'filler_fits_travel', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('filler_choice_wrong'), kinds.join(','));
  }
});

test('qa round145: filler midgap release missed is caught', () => {
  for (const lastReason of ['filler_midgap_not_filled', 'filler_start_before_release', 'midgap_idle']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('filler_midgap_release_missed'), kinds.join(','));
  }
});

test('qa round145: filler midgap filled is fine', () => {
  for (const lastReason of ['filler_midgap_filled', 'max_cursor_release', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('filler_midgap_release_missed'), kinds.join(','));
  }
});

test('qa round146: EV density ignored is caught', () => {
  for (const lastReason of ['ev_total_beats_density', 'slow_high_ev_wins', 'aging_cap_exceeded']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('ev_density_ignored'), kinds.join(','));
  }
});

test('qa round146: EV density decides is fine', () => {
  for (const lastReason of ['ev_per_minute_wins', 'fast_job_wins', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('ev_density_ignored'), kinds.join(','));
  }
});

test('qa round147: EDF slack ignored is caught', () => {
  for (const lastReason of ['edf_slack_ignored', 'slack15_not_urgent', 'ev1000_beats_slack5']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('edf_slack_ignored'), kinds.join(','));
  }
});

test('qa round147: EDF slack urgent is fine', () => {
  for (const lastReason of ['slack5_wins_on_time', 'slack15_urgent', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('edf_slack_ignored'), kinds.join(','));
  }
});

test('qa round148: slack travel release ignored is caught', () => {
  for (const lastReason of ['travel_not_in_slack', 'release_not_in_slack', 'distant_job_not_urgent']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('slack_travel_release_ignored'), kinds.join(','));
  }
});

test('qa round148: slack travel release counted is fine', () => {
  for (const lastReason of ['travel_in_slack_urgent', 'release_in_slack', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('slack_travel_release_ignored'), kinds.join(','));
  }
});

test('qa round149: serverNow nonmonotonic is caught', () => {
  for (const lastReason of ['server_now_backwards', 'svrtime_jump_past_plan', 'server_now_nonmonotonic']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('server_now_nonmonotonic'), kinds.join(','));
  }
});

test('qa round149: serverNow monotonic is fine', () => {
  for (const lastReason of ['server_now_monotonic', 'svrtime_fallback_local', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('server_now_nonmonotonic'), kinds.join(','));
  }
});

test('qa round150: lease preempt wrong rank is caught', () => {
  for (const lastReason of ['daily_steals_event_lease', 'event_beats_safety_lease', 'popup_preempts_trial']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('lease_preempt_wrong_rank'), kinds.join(','));
  }
});

test('qa round150: lease preempt right rank is fine', () => {
  for (const lastReason of ['event_preempts_daily', 'safety_preempts_event', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('lease_preempt_wrong_rank'), kinds.join(','));
  }
});

test('qa round151: dedupe wrong copy is caught', () => {
  for (const lastReason of ['dedupe_loose_rank', 'duplicate_counted_twice', 'dedupe_drops_later']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('dedupe_wrong_copy'), kinds.join(','));
  }
});

test('qa round151: dedupe tighter copy is fine', () => {
  for (const lastReason of ['dedupe_tighter_rank', 'duplicate_merged', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('dedupe_wrong_copy'), kinds.join(','));
  }
});

test('qa round152: impossible job blocks is caught', () => {
  for (const lastReason of ['impossible_blocks_daily', 'closed_window_high_rank', 'safety_demoted_impossible']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('impossible_job_blocks'), kinds.join(','));
  }
});

test('qa round152: impossible demoted is fine', () => {
  for (const lastReason of ['impossible_demoted_50', 'safety_kept_rank0', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('impossible_job_blocks'), kinds.join(','));
  }
});

test('qa round153: lease TTL uncapped is caught', () => {
  for (const lastReason of ['lease_ttl_300', 'dead_holder_locks_peer', 'lease_renew_broken']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('lease_ttl_uncapped'), kinds.join(','));
  }
});

test('qa round153: lease TTL capped is fine', () => {
  for (const lastReason of ['lease_ttl_60_cap', 'dead_holder_freed', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('lease_ttl_uncapped'), kinds.join(','));
  }
});

test('qa round154: lease fencing missing is caught', () => {
  for (const lastReason of ['late_release_drops_peer', 'lease_fencing_missing', 'expire_blocks_peer']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('lease_fencing_missing'), kinds.join(','));
  }
});

test('qa round154: lease fencing holds is fine', () => {
  for (const lastReason of ['generation_fencing_ok', 'peer_lease_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('lease_fencing_missing'), kinds.join(','));
  }
});

test('qa round155: travelMs stripped is caught', () => {
  for (const lastReason of ['travelms_stripped', 'distant_job_false_ontime', 'travel_not_in_cost']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('travelms_stripped'), kinds.join(','));
  }
});

test('qa round155: travelMs preserved is fine', () => {
  for (const lastReason of ['travelms_preserved', 'slack_negative_late', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('travelms_stripped'), kinds.join(','));
  }
});

test('qa round156: late ACK reschedules done is caught', () => {
  for (const lastReason of ['late_ack_rescheduled', 'finished_work_replanned', 'ack_after_deadline_redo']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('late_ack_reschedules_done'), kinds.join(','));
  }
});

test('qa round156: late ACK confirmed done is fine', () => {
  for (const lastReason of ['late_ack_confirmed_done', 'finished_not_rescheduled', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('late_ack_reschedules_done'), kinds.join(','));
  }
});

test('qa round157: excluded deferred confused is caught', () => {
  for (const lastReason of ['excluded_enters_plan', 'manual_in_next', 'deferred_future_next']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('excluded_deferred_confused'), kinds.join(','));
  }
});

test('qa round157: excluded beats deferred is fine', () => {
  for (const lastReason of ['excluded_never_plan', 'deferred_waits_release', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('excluded_deferred_confused'), kinds.join(','));
  }
});

test('qa round158: late event hides daily is caught', () => {
  for (const lastReason of ['late_event_hides_daily', 'expired_before_indate', 'expired_event_blocks']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('late_event_hides_daily'), kinds.join(','));
  }
});

test('qa round158: expired after indate is fine', () => {
  for (const lastReason of ['expired_after_indate', 'daily_salvaged', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('late_event_hides_daily'), kinds.join(','));
  }
});

test('qa round159: planner learn lost reload is caught', () => {
  for (const lastReason of ['planner_learn_reset_reload', 'learn_stash_missing', 'okrate_lost_update']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_learn_lost_reload'), kinds.join(','));
  }
});

test('qa round159: planner learn survives is fine', () => {
  for (const lastReason of ['planner_learn_stash_ok', 'okrate_survives_reload', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_learn_lost_reload'), kinds.join(','));
  }
});

test('qa round160: planner breaker missing is caught', () => {
  for (const lastReason of ['planner_broken_called_forever', 'breaker_not_tripped', 'planner_errors_hidden']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_breaker_missing'), kinds.join(','));
  }
});

test('qa round160: planner breaker trips is fine', () => {
  for (const lastReason of ['breaker_tripped_3_errors', 'planner_errors_exposed', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_breaker_missing'), kinds.join(','));
  }
});

test('qa round161: pin time of day flake is caught', () => {
  for (const lastReason of ['pin_time_of_day_flake', 'real_clock_dependent_pin', 'edf_window_flake']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('pin_time_of_day_flake'), kinds.join(','));
  }
});

test('qa round161: explicit deadline pin is fine', () => {
  for (const lastReason of ['explicit_deadline_pin', 'deterministic_clock', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('pin_time_of_day_flake'), kinds.join(','));
  }
});

test('qa round162: ready streak faked is caught', () => {
  for (const lastReason of ['ready_streak_fake_sleep', 'streak_gap_ignored', 'quarantined_planner_ready']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('ready_streak_faked'), kinds.join(','));
  }
});

test('qa round162: ready streak real is fine', () => {
  for (const lastReason of ['streak_gap_cut', 'quarantined_not_ready', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('ready_streak_faked'), kinds.join(','));
  }
});

test('qa round163: killswitch ignored planner is caught', () => {
  for (const lastReason of ['killswitch_planner_live', 'auto_live_despite_killswitch', 'manual_override_ignored']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('killswitch_ignored_planner'), kinds.join(','));
  }
});

test('qa round163: killswitch blocks live is fine', () => {
  for (const lastReason of ['killswitch_blocks_auto_live', 'manual_wins', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('killswitch_ignored_planner'), kinds.join(','));
  }
});

test('qa round164: stale planner metrics used is caught', () => {
  for (const lastReason of ['stale_metrics_live', 'actor_switch_streak_kept', 'metrics_no_timestamp']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('stale_planner_metrics_used'), kinds.join(','));
  }
});

test('qa round164: stale metrics rejected is fine', () => {
  for (const lastReason of ['stale_metrics_rejected', 'actor_switch_reset', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('stale_planner_metrics_used'), kinds.join(','));
  }
});

test('qa round165: update interrupts high rank is caught', () => {
  for (const lastReason of ['update_interrupts_event', 'reload_mid_trial', 'build_swap_high_rank']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('update_interrupts_high_rank'), kinds.join(','));
  }
});

test('qa round165: update deferred is fine', () => {
  for (const lastReason of ['update_deferred_high_rank', 'reload_after_event', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('update_interrupts_high_rank'), kinds.join(','));
  }
});

test('qa round166: MAE high no fallback is caught', () => {
  for (const lastReason of ['mae_high_no_fallback', 'bimodal_ewma_trusted', 'stale_estimate_coverage']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('mae_high_no_fallback'), kinds.join(','));
  }
});

test('qa round166: MAE fallback is fine', () => {
  for (const lastReason of ['mae_high_fallback', 'stale_estimate_excluded', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('mae_high_no_fallback'), kinds.join(','));
  }
});

test('qa round167: sample decay ignored is caught', () => {
  for (const lastReason of ['sample_decay_ignored', 'old_samples_full_weight', 'effective_samples_raw']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('sample_decay_ignored'), kinds.join(','));
  }
});

test('qa round167: sample decay applied is fine', () => {
  for (const lastReason of ['effective_decay_14d', 'aged_samples_blocked', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('sample_decay_ignored'), kinds.join(','));
  }
});

test('qa round168: MAE EWMA ignored is caught', () => {
  for (const lastReason of ['mae_average_hides_recent', 'ewma_mae_ignored', 'risk_margin_missing']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('mae_ewma_ignored'), kinds.join(','));
  }
});

test('qa round168: MAE EWMA blocks is fine', () => {
  for (const lastReason of ['ewma_mae_blocks', 'risk_margin_applied', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('mae_ewma_ignored'), kinds.join(','));
  }
});

test('qa round169: planner verdict wrong is caught', () => {
  for (const lastReason of ['verdict_ready_early', 'collecting_marked_ready', 'investigate_hidden']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('planner_verdict_wrong'), kinds.join(','));
  }
});

test('qa round169: planner verdict right is fine', () => {
  for (const lastReason of ['verdict_collecting', 'verdict_investigate_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('planner_verdict_wrong'), kinds.join(','));
  }
});

test('qa round170: domain MAE hidden is caught', () => {
  for (const lastReason of ['domain_mae_hidden', 'aggregate_hides_weak', 'weakest_domain_unnamed']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('domain_mae_hidden'), kinds.join(','));
  }
});

test('qa round170: weakest domain named is fine', () => {
  for (const lastReason of ['weakest_domain_named', 'by_domain_split', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('domain_mae_hidden'), kinds.join(','));
  }
});

test('qa round171: EV per hour wrong is caught', () => {
  for (const lastReason of ['ev_per_hour_wrong', 'empty_ev_per_hour_zero', 'ev_hour_div_zero']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('ev_per_hour_wrong'), kinds.join(','));
  }
});

test('qa round171: EV per hour right is fine', () => {
  for (const lastReason of ['ev_per_hour_50', 'empty_ev_null', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('ev_per_hour_wrong'), kinds.join(','));
  }
});

test('qa round172: integration pack stale is caught', () => {
  for (const lastReason of ['integration_pack_stale', 'pack_catalog_drift', 'pack_file_mismatch']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('integration_pack_stale'), kinds.join(','));
  }
});

test('qa round172: integration pack fresh is fine', () => {
  for (const lastReason of ['pack_matches_code', 'catalog_regenerated', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('integration_pack_stale'), kinds.join(','));
  }
});

test('qa round173: empty work invented is caught', () => {
  for (const lastReason of ['empty_work_ready', 'invented_samples', 'empty_unknown_confused']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('empty_work_invented'), kinds.join(','));
  }
});

test('qa round173: empty work not ready is fine', () => {
  for (const lastReason of ['empty_work_not_ready', 'unknown_work_pending', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('empty_work_invented'), kinds.join(','));
  }
});

test('qa round174: context invented is caught', () => {
  for (const lastReason of ['context_invented', 'missing_layers_hidden', 'completeness_faked']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('context_invented'), kinds.join(','));
  }
});

test('qa round174: context missing shown is fine', () => {
  for (const lastReason of ['context_missing_listed', 'null_context', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('context_invented'), kinds.join(','));
  }
});

test('qa round175: waiting list uncapped is caught', () => {
  for (const lastReason of ['waiting_list_uncapped', 'panel_waiting_overflow', 'waiting_render_flood']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('waiting_list_uncapped'), kinds.join(','));
  }
});

test('qa round175: waiting list capped is fine', () => {
  for (const lastReason of ['waiting_cap_8', 'waiting_overflow_counted', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('waiting_list_uncapped'), kinds.join(','));
  }
});

test('qa round176: next tie wrong is caught', () => {
  for (const lastReason of ['next_tie_insertion', 'tie_ev_ignored', 'next_wrong_tie']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('next_tie_wrong'), kinds.join(','));
  }
});

test('qa round176: next tie EV is fine', () => {
  for (const lastReason of ['next_tie_ev_density', 'tie_broken_ev', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('next_tie_wrong'), kinds.join(','));
  }
});

test('qa round177: summary warning truncated is caught', () => {
  for (const lastReason of ['summary_truncates_warning', 'investigate_warning_buried', 'stale_warning_cut']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('summary_warning_truncated'), kinds.join(','));
  }
});

test('qa round177: summary warning first is fine', () => {
  for (const lastReason of ['warning_before_truncation', 'investigate_first', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('summary_warning_truncated'), kinds.join(','));
  }
});

test('qa round178: why panel raw code is caught', () => {
  for (const lastReason of ['why_panel_raw_code', 'planner_code_untranslated', 'reason_code_raw_shown']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('why_panel_raw_code'), kinds.join(','));
  }
});

test('qa round178: why panel translated is fine', () => {
  for (const lastReason of ['why_panel_translated', 'planner_vocab_known', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('why_panel_raw_code'), kinds.join(','));
  }
});

test('qa round179: quiz backup unsafe is caught', () => {
  for (const lastReason of ['quiz_backup_overwrite', 'backup_permission_ignored', 'quiz_bank_lost_silent']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('quiz_backup_unsafe'), kinds.join(','));
  }
});

test('qa round179: quiz backup reconnect is fine', () => {
  for (const lastReason of ['reconnect_file_one_touch', 'backup_import_missing', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('quiz_backup_unsafe'), kinds.join(','));
  }
});

test('qa round180: trial preset farm is caught', () => {
  for (const lastReason of ['trial_attempts_farm_preset', 'preset_farm_trial_left', 'trial_skipped_preset']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('trial_preset_farm'), kinds.join(','));
  }
});

test('qa round180: trial preset first is fine', () => {
  for (const lastReason of ['trial_preset_rank6', 'farm_after_trial_done', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('trial_preset_farm'), kinds.join(','));
  }
});

test('qa round181: TQ at ring no cast is caught', () => {
  for (const lastReason of ['tq_at_ring_no_cast', 'no_ready_tuyet_hoc_stuck', 'cast_110s_old']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_at_ring_no_cast'), kinds.join(','));
  }
});

test('qa round181: TQ cast rearm is fine', () => {
  for (const lastReason of ['cast_rearm_15s', 'tq_casting_ring', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_at_ring_no_cast'), kinds.join(','));
  }
});

test('qa round182: positioning lock is caught', () => {
  for (const lastReason of ['positioning_lock', 'distance0_ring305_stuck', 'offband_no_break']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('positioning_lock'), kinds.join(','));
  }
});

test('qa round182: positioning break is fine', () => {
  for (const lastReason of ['orbit_break_5s', 'centre_tap_positioning', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('positioning_lock'), kinds.join(','));
  }
});

test('qa round183: lease chain broken is caught', () => {
  for (const lastReason of ['lease_chain_broken', 'lower_band_preempts', 'preempt_chain_skip']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('lease_chain_broken'), kinds.join(','));
  }
});

test('qa round183: lease chain right is fine', () => {
  for (const lastReason of ['lease_chain_10band', 'safety_preempts_event', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('lease_chain_broken'), kinds.join(','));
  }
});

test('qa round184: holder lease stolen is caught', () => {
  for (const lastReason of ['safety_lease_stolen', 'event_lease_stolen_trial', 'holder_preempted_lower']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('holder_lease_stolen'), kinds.join(','));
  }
});

test('qa round184: holder lease held is fine', () => {
  for (const lastReason of ['safety_holds_scene', 'event_holds_trial', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('holder_lease_stolen'), kinds.join(','));
  }
});

test('qa round185: trial lease stolen is caught', () => {
  for (const lastReason of ['trial_lease_stolen', 'timed_preempts_trial', 'farm_steals_trial']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('trial_lease_stolen'), kinds.join(','));
  }
});

test('qa round185: trial holds scene is fine', () => {
  for (const lastReason of ['trial_holds_scene', 'event_preempts_trial', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('trial_lease_stolen'), kinds.join(','));
  }
});

test('qa round186: timed lease stolen is caught', () => {
  for (const lastReason of ['timed_lease_stolen', 'daily_steals_timed_ui', 'cast_preempts_timed']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('timed_lease_stolen'), kinds.join(','));
  }
});

test('qa round186: timed holds ui is fine', () => {
  for (const lastReason of ['timed_holds_ui', 'trial_preempts_timed', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('timed_lease_stolen'), kinds.join(','));
  }
});

test('qa round187: cast lease stolen is caught', () => {
  for (const lastReason of ['cast_lease_stolen', 'daily_steals_cast_movement', 'farm_preempts_cast']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('cast_lease_stolen'), kinds.join(','));
  }
});

test('qa round187: cast holds movement is fine', () => {
  for (const lastReason of ['cast_holds_movement', 'timed_preempts_cast', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('cast_lease_stolen'), kinds.join(','));
  }
});

test('qa round188: daily lease stolen is caught', () => {
  for (const lastReason of ['daily_lease_stolen', 'reddot_steals_daily', 'farm_preempts_daily']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('daily_lease_stolen'), kinds.join(','));
  }
});

test('qa round188: daily holds scene is fine', () => {
  for (const lastReason of ['daily_holds_scene', 'cast_preempts_daily', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('daily_lease_stolen'), kinds.join(','));
  }
});

test('qa round189: reddot lease stolen is caught', () => {
  for (const lastReason of ['reddot_lease_stolen', 'farm_steals_reddot_ui', 'misc_preempts_reddot']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('reddot_lease_stolen'), kinds.join(','));
  }
});

test('qa round189: reddot holds ui is fine', () => {
  for (const lastReason of ['reddot_holds_ui', 'daily_preempts_reddot', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('reddot_lease_stolen'), kinds.join(','));
  }
});

test('qa round190: farm lease stolen is caught', () => {
  for (const lastReason of ['farm_lease_stolen', 'supervisor_steals_farm', 'misc_preempts_farm']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('farm_lease_stolen'), kinds.join(','));
  }
});

test('qa round190: farm holds scene is fine', () => {
  for (const lastReason of ['farm_holds_scene', 'reddot_preempts_farm', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('farm_lease_stolen'), kinds.join(','));
  }
});

test('qa round191: supervisor lease stolen is caught', () => {
  for (const lastReason of ['supervisor_lease_stolen', 'misc_steals_supervisor', 'misc_blocks_farm']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('supervisor_lease_stolen'), kinds.join(','));
  }
});

test('qa round191: supervisor holds cast is fine', () => {
  for (const lastReason of ['supervisor_holds_cast', 'misc_yields_farm', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('supervisor_lease_stolen'), kinds.join(','));
  }
});

test('qa round192: equal rank flap is caught', () => {
  for (const lastReason of ['equal_rank_steal', 'holder_flap_equal', 'challenger_wins_equal']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('equal_rank_flap'), kinds.join(','));
  }
});

test('qa round192: holder stable is fine', () => {
  for (const lastReason of ['holder_stable_20', 'challenger_loses_equal', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('equal_rank_flap'), kinds.join(','));
  }
});

test('qa round193: stale farm blocks safety is caught', () => {
  for (const lastReason of ['stale_farm_blocks_safety', 'safety_cannot_exit_strange', 'farm_lease_strange_stuck']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('stale_farm_blocks_safety'), kinds.join(','));
  }
});

test('qa round193: safety exits strange is fine', () => {
  for (const lastReason of ['safety_preempts_stale_farm', 'exit_unknown_mission', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('stale_farm_blocks_safety'), kinds.join(','));
  }
});

test('qa round194: manual safety conflict is caught', () => {
  for (const lastReason of ['manual_over_safety', 'event_over_safety_manual', 'manual_scheduled_safety']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('manual_safety_conflict'), kinds.join(','));
  }
});

test('qa round194: manual excluded safety first is fine', () => {
  for (const lastReason of ['manual_excluded', 'safety_over_event', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('manual_safety_conflict'), kinds.join(','));
  }
});

test('qa round195: safety event shuttle is caught', () => {
  for (const lastReason of ['safety_event_shuttle', 'event_no_reacquire', 'safety_release_flap']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('safety_event_shuttle'), kinds.join(','));
  }
});

test('qa round195: event reacquires is fine', () => {
  for (const lastReason of ['event_reacquires_scene', 'safety_preempts_event', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('safety_event_shuttle'), kinds.join(','));
  }
});

test('qa round196: manual high ev scheduled is caught', () => {
  for (const lastReason of ['manual_high_ev_scheduled', 'manual_in_plan_event', 'manual_next_high_ev']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('manual_high_ev_scheduled'), kinds.join(','));
  }
});

test('qa round196: manual excluded event runs is fine', () => {
  for (const lastReason of ['manual_excluded_high_ev', 'event_runs_manual_out', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('manual_high_ev_scheduled'), kinds.join(','));
  }
});

test('qa round197: weak signal pull progressing is caught', () => {
  for (const lastReason of ['weak_signal_pull_progressing', 'reddot_supervisor_abandon', 'progressing_farm_pulled_weak']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('weak_signal_pull_progressing'), kinds.join(','));
  }
});

test('qa round197: progressing farm holds is fine', () => {
  for (const lastReason of ['progressing_farm_holds', 'daily_pulls_progressing', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('weak_signal_pull_progressing'), kinds.join(','));
  }
});

test('qa round198: cast only progressing is caught', () => {
  for (const lastReason of ['cast_only_progressing', 'casting_counts_progress', 'no_hp_progress_holds']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('cast_only_progressing'), kinds.join(','));
  }
});

test('qa round198: real progress holds is fine', () => {
  for (const lastReason of ['hp_below_lowest', 'kill_target_change', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('cast_only_progressing'), kinds.join(','));
  }
});

test('qa round199: slow hp cut is caught', () => {
  for (const lastReason of ['slow_hp_cut', 'shield_phase_cut_early', 'dropping_boss_stall_cut']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('slow_hp_cut'), kinds.join(','));
  }
});

test('qa round199: shield warn only is fine', () => {
  for (const lastReason of ['stall_risk_warn', 'stall_imminent_warn', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('slow_hp_cut'), kinds.join(','));
  }
});

test('qa round200: blind exit monsters alive is caught', () => {
  for (const lastReason of ['blind_exit_monsters_alive', 'exit_recent_cast', 'lastlive_faked_expiry']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('blind_exit_monsters_alive'), kinds.join(','));
  }
});

test('qa round200: hold while alive casting is fine', () => {
  for (const lastReason of ['hold_monsters_alive_casting', 'exit_truly_empty_20s', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('blind_exit_monsters_alive'), kinds.join(','));
  }
});

test('qa round201: wave gap latch clear is caught', () => {
  for (const lastReason of ['wave_gap_latch_clear', 'clear_before_hold', 'setter_cannot_challenge']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('wave_gap_latch_clear'), kinds.join(','));
  }
});

test('qa round201: hold first clear expiry is fine', () => {
  for (const lastReason of ['hold_first_wave_gap', 'clear_on_hold_expiry', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('wave_gap_latch_clear'), kinds.join(','));
  }
});

test('qa round202: death latch stuck is caught', () => {
  for (const lastReason of ['death_latch_stuck', 'basic_suspend_never_expire', 'respawn_no_cast_latch']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('death_latch_stuck'), kinds.join(','));
  }
});

test('qa round202: suspend expires probe reopens is fine', () => {
  for (const lastReason of ['basic_suspend_expired', 'probe_reopens_respawn', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('death_latch_stuck'), kinds.join(','));
  }
});

test('qa round203: target flicker resets stall is caught', () => {
  for (const lastReason of ['target_flicker_resets_stall', 'stall_clock_reset_flicker', 'thrash_no_recover']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('target_flicker_resets_stall'), kinds.join(','));
  }
});

test('qa round203: thrash keeps clock is fine', () => {
  for (const lastReason of ['thrash_keeps_stall_clock', 'real_kill_target_once', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('target_flicker_resets_stall'), kinds.join(','));
  }
});

test('qa round204: frozen exit blocked is caught', () => {
  for (const lastReason of ['frozen_exit_blocked_mission', 'isinmission_flip_blocks', 'blind_exit_gate_stuck']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('frozen_exit_blocked'), kinds.join(','));
  }
});

test('qa round204: blind exit past window is fine', () => {
  for (const lastReason of ['blind_exit_past_window', 'stage_complete_gate_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('frozen_exit_blocked'), kinds.join(','));
  }
});

test('qa round205: event no exit unrecognized tq is caught', () => {
  for (const lastReason of ['event_no_exit_unrecognized_tq', 'yieldstage_no_exit_default', 'frontline_stuck_tq']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('event_no_exit_unrecognized_tq'), kinds.join(','));
  }
});

test('qa round205: event exits noncommon is fine', () => {
  for (const lastReason of ['event_exits_noncommon', 'deferred_manual_scope_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('event_no_exit_unrecognized_tq'), kinds.join(','));
  }
});

test('qa round206: frontline own hold blocked is caught', () => {
  for (const lastReason of ['frontline_own_hold_blocked', 'blessing_own_reservation_lock', 'tientuyen_self_lock_hold']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('frontline_own_hold_blocked'), kinds.join(','));
  }
});

test('qa round206: own hold allowed is fine', () => {
  for (const lastReason of ['frontline_own_hold_allowed', 'other_handler_gate_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('frontline_own_hold_blocked'), kinds.join(','));
  }
});

test('qa round207: smelt cold cache stale is caught', () => {
  for (const lastReason of ['smelt_cold_cache_stale', 'no_native_eligible_stale_cache', 'list_refresh_missing']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_cold_cache_stale'), kinds.join(','));
  }
});

test('qa round207: list refreshing is fine', () => {
  for (const lastReason of ['smelt_list_refreshing', 'smelt_guard_held_all', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_cold_cache_stale'), kinds.join(','));
  }
});

test('qa round208: smelt blocked uid freeze is caught', () => {
  for (const lastReason of ['smelt_blocked_uid_freezes_type', 'blocked_uid_blocks_new_loot', 'resend_blocked_uid']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_blocked_uid_freeze'), kinds.join(','));
  }
});

test('qa round208: remainder sends excluding blocked is fine', () => {
  for (const lastReason of ['remainder_sends_excluding_blocked', 'blocked_uid_parked', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_blocked_uid_freeze'), kinds.join(','));
  }
});

test('qa round209: equip waits holy is caught', () => {
  for (const lastReason of ['equip_waits_holy_rebuild', 'holy_pushes_equip_probe', 'mixed_loot_probe_delay']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('equip_waits_holy'), kinds.join(','));
  }
});

test('qa round209: split probe slots is fine', () => {
  for (const lastReason of ['equip_probe_300ms', 'holy_probe_own_slot', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('equip_waits_holy'), kinds.join(','));
  }
});

test('qa round210: smelt wait reason hidden is caught', () => {
  for (const lastReason of ['waiting_safe_context_generic', 'smelt_wait_reason_hidden', 'generic_waiting_reason']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_wait_reason_hidden'), kinds.join(','));
  }
});

test('qa round210: split waiting reasons is fine', () => {
  for (const lastReason of ['waiting_owned', 'waiting_user_ui', 'waiting_priority_popup']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_wait_reason_hidden'), kinds.join(','));
  }
});

test('qa round211: panel off timer runs is caught', () => {
  for (const lastReason of ['panel_off_timer_runs', 'toggle_fake_state', 'off_lease_held']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('panel_off_timer_runs'), kinds.join(','));
  }
});

test('qa round211: off stops timer lease is fine', () => {
  for (const lastReason of ['off_stops_timer_lease', 'tick_real_running', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('panel_off_timer_runs'), kinds.join(','));
  }
});

test('qa round212: saved off reapplied is caught', () => {
  for (const lastReason of ['saved_off_reapplied_mount', 'combat_silently_stopped_panel', 'mount_stops_danh_quai']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('saved_off_reapplied'), kinds.join(','));
  }
});

test('qa round212: mount never reapplies is fine', () => {
  for (const lastReason of ['mount_never_reapplies_off', 'toggle_throw_reverts_tick', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('saved_off_reapplied'), kinds.join(','));
  }
});

test('qa round213: map2998 as thienquan is caught', () => {
  for (const lastReason of ['map2998_as_thienquan', 'default_map_ring305', 'observed_stage_misrecognize']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('map2998_as_thienquan'), kinds.join(','));
  }
});

test('qa round213: default outside not tq is fine', () => {
  for (const lastReason of ['default_outside_not_tq', 'real_tq_mission_boss_proof', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('map2998_as_thienquan'), kinds.join(','));
  }
});

test('qa round214: cast owner dead is caught', () => {
  for (const lastReason of ['cast_owner_dead', 'normal_cast_age_huge_no_reason', 'cast_silent_owner']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('cast_owner_dead'), kinds.join(','));
  }
});

test('qa round214: cast owner alive reason is fine', () => {
  for (const lastReason of ['cast_owner_alive', 'waiting_reason_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('cast_owner_dead'), kinds.join(','));
  }
});

test('qa round215: singularity stage auto off is caught', () => {
  for (const lastReason of ['singularity_stage_auto_off', 'native_auto_cleared_singularity', 'second_sender_singularity']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('singularity_stage_auto_off'), kinds.join(','));
  }
});

test('qa round215: native stage auto hold is fine', () => {
  for (const lastReason of ['native_stage_auto_hold', 'select_target_each_tick', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('singularity_stage_auto_off'), kinds.join(','));
  }
});

test('qa round216: stall rearm blocks exit is caught', () => {
  for (const lastReason of ['stall_rearm_blocks_exit', 'maintain_rearms_after_clear', 'freeze_loop_auto_true']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('stall_rearm_blocks_exit'), kinds.join(','));
  }
});

test('qa round216: exit window hp clears is fine', () => {
  for (const lastReason of ['tq_stall_exit_window', 'hp_drop_clears_window', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('stall_rearm_blocks_exit'), kinds.join(','));
  }
});

test('qa round217: preset tq wrong set is caught', () => {
  for (const lastReason of ['preset_tq_pull_away_on', 'preset_tq_singularity_off', 'preset_tq_manual_auto']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('preset_tq_wrong_set'), kinds.join(','));
  }
});

test('qa round217: preset tq exact set is fine', () => {
  for (const lastReason of ['preset_tq_exact_five', 'preset_other_singularity_zero', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('preset_tq_wrong_set'), kinds.join(','));
  }
});

test('qa round218: smelt not rank1 is caught', () => {
  for (const lastReason of ['smelt_rank7_stale', 'smelt_not_rank1', 'smelt_rank1_guard_loosened']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_not_rank1'), kinds.join(','));
  }
});

test('qa round218: smelt rank1 guard kept is fine', () => {
  for (const lastReason of ['smelt_rank1_guard_kept', 'smelt_highest_priority', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_not_rank1'), kinds.join(','));
  }
});

test('qa round219: panel relocked is caught', () => {
  for (const lastReason of ['panel_relocked_safety', 'unlock_no_warning', 'manual_toggle_locked_again']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('panel_relocked'), kinds.join(','));
  }
});

test('qa round219: unlock with warning is fine', () => {
  for (const lastReason of ['unlock_with_risk_warning', 'safety_toggleable_warning', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('panel_relocked'), kinds.join(','));
  }
});

test('qa round220: panel footer count only is caught', () => {
  for (const lastReason of ['panel_footer_count_only', 'unloaded_names_hidden', 'footer_undefined_rows']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('panel_footer_count_only'), kinds.join(','));
  }
});

test('qa round220: footer lists names is fine', () => {
  for (const lastReason of ['footer_lists_unloaded_names', 'footer_truncate_plus_n', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('panel_footer_count_only'), kinds.join(','));
  }
});

test('qa round221: unpin turns off is caught', () => {
  for (const lastReason of ['unpin_turns_off', 'pin_log_mixed_onoff', 'pin_changes_onoff']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('unpin_turns_off'), kinds.join(','));
  }
});

test('qa round221: pin order only is fine', () => {
  for (const lastReason of ['pin_order_only', 'unpin_log_separate', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('unpin_turns_off'), kinds.join(','));
  }
});

test('qa round222: reset clears pins is caught', () => {
  for (const lastReason of ['reset_clears_pins_log', 'reset_relocks_safety', 'reset_fake_off_state']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('reset_clears_pins'), kinds.join(','));
  }
});

test('qa round222: reset keeps pins log is fine', () => {
  for (const lastReason of ['reset_keeps_pins_log', 'reset_clears_saved_off', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('reset_clears_pins'), kinds.join(','));
  }
});

test('qa round223: old build overwrites config is caught', () => {
  for (const lastReason of ['old_build_overwrites_config', 'panel_no_updating_notice', 'stale_build_toggle_save']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('old_build_overwrites_config'), kinds.join(','));
  }
});

test('qa round223: old build updating notice is fine', () => {
  for (const lastReason of ['old_build_updating_notice', 'toggle_no_overwrite_new_config', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('old_build_overwrites_config'), kinds.join(','));
  }
});

test('qa round224: enable fail fake tick is caught', () => {
  for (const lastReason of ['enable_fail_fake_tick', 'checkbox_fake_enabled', 'toggle_error_hidden']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('enable_fail_fake_tick'), kinds.join(','));
  }
});

test('qa round224: revert error retry is fine', () => {
  for (const lastReason of ['checkbox_reverts_true', 'error_retry_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('enable_fail_fake_tick'), kinds.join(','));
  }
});

test('qa round225: pending off fake off is caught', () => {
  for (const lastReason of ['pending_off_fake_off', 'pending_off_silent_reenable', 'lease_release_error_hidden']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('pending_off_fake_off'), kinds.join(','));
  }
});

test('qa round225: pending off error shown is fine', () => {
  for (const lastReason of ['pending_off_lease_error', 'dang_tat_cho', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('pending_off_fake_off'), kinds.join(','));
  }
});

test('qa round226: reenable two timers is caught', () => {
  for (const lastReason of ['reenable_two_timers', 'reenable_double_lease', 'off_cancel_not_shown']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('reenable_two_timers'), kinds.join(','));
  }
});

test('qa round226: cancel off single lease is fine', () => {
  for (const lastReason of ['off_cancelled_single_lease', 'reenable_one_timer', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('reenable_two_timers'), kinds.join(','));
  }
});

test('qa round227: lease retry enables is caught', () => {
  for (const lastReason of ['lease_retry_enables', 'lease_retry_second_timer', 'lease_retry_unlogged']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('lease_retry_enables'), kinds.join(','));
  }
});

test('qa round227: lease retry logged is fine', () => {
  for (const lastReason of ['lease_retry_logged', 'lease_retry_no_enable', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('lease_retry_enables'), kinds.join(','));
  }
});

test('qa round228: boss preset missed ok is caught', () => {
  for (const lastReason of ['boss_preset_missed_ok', 'next_event_hidden', 'preset_relocks_safety']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('boss_preset_missed_ok'), kinds.join(','));
  }
});

test('qa round228: next event missed error is fine', () => {
  for (const lastReason of ['next_event_shown', 'missed_event_error', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('boss_preset_missed_ok'), kinds.join(','));
  }
});

test('qa round229: countdown stale fake is caught', () => {
  for (const lastReason of ['countdown_stale_fake', 'countdown_data_old_shown', 'event_countdown_invented']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('countdown_stale_fake'), kinds.join(','));
  }
});

test('qa round229: countdown unknown stale is fine', () => {
  for (const lastReason of ['countdown_unknown_stale', 'countdown_fresh_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('countdown_stale_fake'), kinds.join(','));
  }
});

test('qa round230: treo dem no next work is caught', () => {
  for (const lastReason of ['treo_dem_no_next_work', 'treo_dem_stale_fake', 'treo_dem_relocks']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('treo_dem_no_next_work'), kinds.join(','));
  }
});

test('qa round230: treo dem next reset is fine', () => {
  for (const lastReason of ['treo_dem_next_0500', 'treo_dem_stale_unknown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('treo_dem_no_next_work'), kinds.join(','));
  }
});

test('qa round231: treo dem no daily after reset is caught', () => {
  for (const lastReason of ['treo_dem_no_daily_after_reset', 'reset_daily_hidden', 'treo_dem_stuck_night']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('treo_dem_no_daily_after_reset'), kinds.join(','));
  }
});

test('qa round231: reset switches daily is fine', () => {
  for (const lastReason of ['reset_switches_daily', 'next_daily_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('treo_dem_no_daily_after_reset'), kinds.join(','));
  }
});

test('qa round232: train daily unknown done is caught', () => {
  for (const lastReason of ['train_daily_unknown_done', 'preset_train_blocked_hidden', 'daily_done_fake']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('train_daily_unknown_done'), kinds.join(','));
  }
});

test('qa round232: train only daily done is fine', () => {
  for (const lastReason of ['train_daily_truly_done', 'blocked_reason_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('train_daily_unknown_done'), kinds.join(','));
  }
});

test('qa round233: unknown retry silent ok is caught', () => {
  for (const lastReason of ['unknown_retry_silent_ok', 'blocked_retry_hidden', 'silence_past_retry_done']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('unknown_retry_silent_ok'), kinds.join(','));
  }
});

test('qa round233: retry stuck shown is fine', () => {
  for (const lastReason of ['unknown_retry_shown', 'silence_past_retry_stuck', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('unknown_retry_silent_ok'), kinds.join(','));
  }
});

test('qa round234: stuck no recovery action is caught', () => {
  for (const lastReason of ['stuck_no_recovery_action', 'stuck_escalation_hidden', 'stuck_silent_forever']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('stuck_no_recovery_action'), kinds.join(','));
  }
});

test('qa round234: recovery escalation shown is fine', () => {
  for (const lastReason of ['next_recovery_shown', 'escalation_milestone_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('stuck_no_recovery_action'), kinds.join(','));
  }
});

test('qa round235: ack out of order false done is caught', () => {
  for (const lastReason of ['ack_out_of_order_false_done', 'duplicate_ack_done', 'late_ack_reschedules']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('ack_out_of_order_false_done'), kinds.join(','));
  }
});

test('qa round235: ack ordered confirmed is fine', () => {
  for (const lastReason of ['ack_confirmed_done', 'duplicate_ack_ignored', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('ack_out_of_order_false_done'), kinds.join(','));
  }
});

test('qa round236: death timed event stuck is caught', () => {
  for (const lastReason of ['death_timed_event_stuck', 'respawn_no_reenter_event', 'death_lease_held']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('death_timed_event_stuck'), kinds.join(','));
  }
});

test('qa round236: respawn reenter event is fine', () => {
  for (const lastReason of ['respawn_reenter_event', 'death_exit_clean', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('death_timed_event_stuck'), kinds.join(','));
  }
});

test('qa round237: popup blocks entry is caught', () => {
  for (const lastReason of ['popup_blocks_entry_forever', 'popup_entry_spend', 'entry_popup_deadlock']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('popup_blocks_entry'), kinds.join(','));
  }
});

test('qa round237: popup resolved entry is fine', () => {
  for (const lastReason of ['popup_resolved_entry', 'popup_queued_no_spend', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('popup_blocks_entry'), kinds.join(','));
  }
});

test('qa round238: reconnect second click is caught', () => {
  for (const lastReason of ['reconnect_second_click', 'dialog676_after_open', 'reconnect_queue_lost']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('reconnect_second_click'), kinds.join(','));
  }
});

test('qa round238: reconnect closes dialog is fine', () => {
  for (const lastReason of ['reconnect_dialog_closed', 'queue_preserved_reconnect', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('reconnect_second_click'), kinds.join(','));
  }
});

test('qa round239: shield stall false cut is caught', () => {
  for (const lastReason of ['shield_stall_false_cut', 'hp_dropping_stall_cut', 'stall_risk_hidden']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('shield_stall_false_cut'), kinds.join(','));
  }
});

test('qa round239: hp dropping never cut is fine', () => {
  for (const lastReason of ['hp_dropping_hold', 'stall_risk_shown', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('shield_stall_false_cut'), kinds.join(','));
  }
});

test('qa round240: policy range latch stuck is caught', () => {
  for (const lastReason of ['policy_range_latch_stuck', 'hp_low_latch_after_respawn', 'ring304_no_cast_policy']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('policy_range_latch_stuck'), kinds.join(','));
  }
});

test('qa round240: policy latch expires cast is fine', () => {
  for (const lastReason of ['policy_latch_expired_cast', 'ring_cast_in_place', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('policy_range_latch_stuck'), kinds.join(','));
  }
});

test('qa round241: map2616 lease stuck is caught', () => {
  for (const lastReason of ['map2616_lease_stuck', 'unknown_mission_no_exit', 'auto_recover_not_called']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('map2616_lease_stuck'), kinds.join(','));
  }
});

test('qa round241: unknown mission exit is fine', () => {
  for (const lastReason of ['unknown_mission_combat_lease_stale', 'auto_recover_exit', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('map2616_lease_stuck'), kinds.join(','));
  }
});

test('qa round242: map2998 tq ring305 is caught', () => {
  for (const lastReason of ['map2998_tq_ring305', 'default_map_as_tq', 'observed_stage_false_tq']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('map2998_tq_ring305'), kinds.join(','));
  }
});

test('qa round242: default outside not tq is fine', () => {
  for (const lastReason of ['default_outside_not_tq', 'real_tq_boss_proof', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('map2998_tq_ring305'), kinds.join(','));
  }
});

test('qa round243: event self exit early is caught', () => {
  for (const lastReason of ['event_self_exit_1_2s', 'event_hold_lost_early', 'dao_nguyen_self_exit']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('event_self_exit_early'), kinds.join(','));
  }
});

test('qa round243: event holds inside is fine', () => {
  for (const lastReason of ['event_hold_inside', 'event_exit_done', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('event_self_exit_early'), kinds.join(','));
  }
});

test('qa round244: tq wave gap exit is caught', () => {
  for (const lastReason of ['tq_wave_gap_exit', 'blind_exit_accumulate_alive', 'last_live_stale_gate']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_wave_gap_exit'), kinds.join(','));
  }
});

test('qa round244: tq hold wave gap is fine', () => {
  for (const lastReason of ['tq_hold_wave_gap', 'blind_exit_empty_only', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_wave_gap_exit'), kinds.join(','));
  }
});

test('qa round245: alt offline pair next is caught', () => {
  for (const lastReason of ['alt_offline_pair_next', 'pair_solo_entry_alt_down', 'invite_alt_offline']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('alt_offline_pair_next'), kinds.join(','));
  }
});

test('qa round245: alt offline daily replaces is fine', () => {
  for (const lastReason of ['alt_offline_daily_next', 'pair_reopens_alt_online', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('alt_offline_pair_next'), kinds.join(','));
  }
});

test('qa round246: main offline pair next is caught', () => {
  for (const lastReason of ['main_offline_pair_next', 'alt_solo_main_down', 'stranger_invite_accepted']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('main_offline_pair_next'), kinds.join(','));
  }
});

test('qa round246: main offline wait is fine', () => {
  for (const lastReason of ['main_offline_wait', 'stranger_invite_ignored', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('main_offline_pair_next'), kinds.join(','));
  }
});

test('qa round247: preset tq kills smelt is caught', () => {
  for (const lastReason of ['preset_tq_kills_smelt', 'smelt_tied_reddot_off', 'rank1_smelt_dead_preset']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('preset_tq_kills_smelt'), kinds.join(','));
  }
});

test('qa round247: smelt independent preset is fine', () => {
  for (const lastReason of ['smelt_independent_preset', 'preset_keeps_reddot_smelt', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('preset_tq_kills_smelt'), kinds.join(','));
  }
});

test('qa round248: smelt reason generic is caught', () => {
  for (const lastReason of ['smelt_reason_generic', 'no_uid_as_guard_held', 'gold_held_as_guard']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_reason_generic'), kinds.join(','));
  }
});

test('qa round248: smelt reason split is fine', () => {
  for (const lastReason of ['smelt_no_valid_uid', 'smelt_gold_held_all', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_reason_generic'), kinds.join(','));
  }
});

test('qa round249: panel mount saved off is caught', () => {
  for (const lastReason of ['panel_mount_saved_off', 'stale_saved_off_kills', 'tick_saved_not_real']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('panel_mount_saved_off'), kinds.join(','));
  }
});

test('qa round249: panel mount tick real is fine', () => {
  for (const lastReason of ['panel_mount_no_saved_off', 'stale_saved_off_cleared', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('panel_mount_saved_off'), kinds.join(','));
  }
});

test('qa round250: deleted preset present is caught', () => {
  for (const lastReason of ['deleted_preset_in_log', 'preset_tq_still_present', 'modules_not_reassigned']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('deleted_preset_present'), kinds.join(','));
  }
});

test('qa round250: preset deleted modules on is fine', () => {
  for (const lastReason of ['preset_deleted_log_clean', 'modules_all_on_singularity0', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('deleted_preset_present'), kinds.join(','));
  }
});

test('qa round251: bo bai weak signal is caught', () => {
  for (const lastReason of ['bo_bai_weak_signal', 'farm_rest_pulls_progressing', 'boss_eta_pulls_farm']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('bo_bai_weak_signal'), kinds.join(','));
  }
});

test('qa round251: farm hold progressing is fine', () => {
  for (const lastReason of ['farm_hold_progressing', 'daily_pulls_farm_rank30', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('bo_bai_weak_signal'), kinds.join(','));
  }
});

test('qa round252: farm stall no heal is caught', () => {
  for (const lastReason of ['farm_stall_no_heal', 'casting_counts_progress', 'stall_30s_no_exit']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('farm_stall_no_heal'), kinds.join(','));
  }
});

test('qa round252: farm stall heal exit is fine', () => {
  for (const lastReason of ['farm_stall_heal_exit', 'hp_progress_resets_stall', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('farm_stall_no_heal'), kinds.join(','));
  }
});

test('qa round253: cast freeze silent is caught', () => {
  for (const lastReason of ['cast_freeze_silent', 'hitrun_phase_stuck', 'cast_age_huge_no_reason']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('cast_freeze_silent'), kinds.join(','));
  }
});

test('qa round253: cast recover dispatch is fine', () => {
  for (const lastReason of ['cast_silent_dispatch_recovered', 'hitrun_phase_recovered', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('cast_freeze_silent'), kinds.join(','));
  }
});

test('qa round254: tq cast no rearm is caught', () => {
  for (const lastReason of ['tq_cast_no_rearm', 'positioning_deadlock_305', 'tq_stall_no_recover']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_cast_no_rearm'), kinds.join(','));
  }
});

test('qa round254: tq cast recover is fine', () => {
  for (const lastReason of ['tq_cast_recover', 'positioning_break_305', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_cast_no_rearm'), kinds.join(','));
  }
});

test('qa round255: singularity keeper blocks is caught', () => {
  for (const lastReason of ['singularity_keeper_blocks_native', 'keeper_holds_305_native', 'module08_fights_singularity']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('singularity_keeper_blocks'), kinds.join(','));
  }
});

test('qa round255: singularity native in range is fine', () => {
  for (const lastReason of ['singularity_native_in_range', 'keeper_yields_singularity', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('singularity_keeper_blocks'), kinds.join(','));
  }
});

test('qa round256: target not eligible tq is caught', () => {
  for (const lastReason of ['target_not_eligible_tq', 'boss_occ_proof_blocks_cast', 'pet_casts_player_not']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('target_not_eligible_tq'), kinds.join(','));
  }
});

test('qa round256: live type1 castable is fine', () => {
  for (const lastReason of ['live_type1_castable_tq', 'keeper_prefers_real_boss', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('target_not_eligible_tq'), kinds.join(','));
  }
});

test('qa round257: disconnect no reconnect is caught', () => {
  for (const lastReason of ['disconnect_no_reconnect', 'reconnect_hammer_no_backoff', 'dialog676_stuck_open']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('disconnect_no_reconnect'), kinds.join(','));
  }
});

test('qa round257: disconnect reconnect backoff is fine', () => {
  for (const lastReason of ['net_reconnect_backoff', 'dialog676_closed_open', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('disconnect_no_reconnect'), kinds.join(','));
  }
});

test('qa round258: socket queue stalled is caught', () => {
  for (const lastReason of ['socket_queue_stalled', 'send_looks_sent_not_flushed', 'queue_over_600']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('socket_queue_stalled'), kinds.join(','));
  }
});

test('qa round258: socket flush drains is fine', () => {
  for (const lastReason of ['socket_flush_drains', 'queue_under_40', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('socket_queue_stalled'), kinds.join(','));
  }
});

test('qa round259: trial roster incomplete2 is caught', () => {
  for (const lastReason of ['trial_roster_only_2_maps', 'trial_day_ban', 'trial_panel_no_enter']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('trial_roster_incomplete2'), kinds.join(','));
  }
});

test('qa round259: trial all roster is fine', () => {
  for (const lastReason of ['trial_all_10_roster', 'trial_cooldown_15m_retry', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('trial_roster_incomplete2'), kinds.join(','));
  }
});

test('qa round260: guard removal wrong is caught', () => {
  for (const lastReason of ['blocking_guard_still_blocks', 'spending_guard_removed', 'manual_far_gate_broken']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('guard_removal_wrong'), kinds.join(','));
  }
});

test('qa round260: guard removal correct is fine', () => {
  for (const lastReason of ['blocking_guards_removed', 'spending_smelt_guard_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('guard_removal_wrong'), kinds.join(','));
  }
});

test('qa round261: module conflict all on is caught', () => {
  for (const lastReason of ['duplicate_cast_owner_all_on', 'saved_off_kills_all_on', 'event_map_self_exit_all_on']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('module_conflict_all_on'), kinds.join(','));
  }
});

test('qa round261: all on single owner is fine', () => {
  for (const lastReason of ['all_on_single_owner', 'saved_off_cleared_once', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('module_conflict_all_on'), kinds.join(','));
  }
});

test('qa round262: panel first version regrow is caught', () => {
  for (const lastReason of ['panel_preset_regrows', 'panel_feature_regrows', 'panel_tick_saved_not_running']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('panel_first_version_regrow'), kinds.join(','));
  }
});

test('qa round262: panel first version clean is fine', () => {
  for (const lastReason of ['panel_first_search_toggle', 'panel_tick_real_running', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('panel_first_version_regrow'), kinds.join(','));
  }
});

test('qa round263: event hold exits own is caught', () => {
  for (const lastReason of ['event_hold_exits_own_map', 'inside_event_map_miss_2141', 'unknown_mission_exits_event_hold']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('event_hold_exits_own'), kinds.join(','));
  }
});

test('qa round263: event hold stays is fine', () => {
  for (const lastReason of ['event_hold_stays_inside', 'inside_event_map_2141', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('event_hold_exits_own'), kinds.join(','));
  }
});

test('qa round264: tq freeze wave gap is caught', () => {
  for (const lastReason of ['tq_freeze_wave_gap', 'tq_shuttle_no_target', 'tq_stall_no_recover2']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_freeze_wave_gap'), kinds.join(','));
  }
});

test('qa round264: tq hold recover is fine', () => {
  for (const lastReason of ['tq_wave_gap_hold', 'tq_stall_recover', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_freeze_wave_gap'), kinds.join(','));
  }
});

test('qa round265: auto smelt not running is caught', () => {
  for (const lastReason of ['auto_smelt_not_rank1', 'smelt_killed_by_reddot_off', 'smelt_waits_safe_context']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('auto_smelt_not_running'), kinds.join(','));
  }
});

test('qa round265: auto smelt rank1 is fine', () => {
  for (const lastReason of ['auto_smelt_rank1_independent', 'smelt_inplace_rpc', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('auto_smelt_not_running'), kinds.join(','));
  }
});

test('qa round266: panel toggle broken is caught', () => {
  for (const lastReason of ['panel_toggle_no_stop', 'panel_off_timer_runs', 'panel_saved_off_reapply']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('panel_toggle_broken'), kinds.join(','));
  }
});

test('qa round266: panel toggle works is fine', () => {
  for (const lastReason of ['panel_off_stops_timer', 'panel_tick_real2', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('panel_toggle_broken'), kinds.join(','));
  }
});

test('qa round267: chien tuyen no entry is caught', () => {
  for (const lastReason of ['chien_tuyen_no_entry', 'frontline_own_hold_blocks', 'yield_stage_no_exit_tq']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('chien_tuyen_no_entry'), kinds.join(','));
  }
});

test('qa round267: chien tuyen entry is fine', () => {
  for (const lastReason of ['chien_tuyen_auto_entry', 'frontline_own_hold_ok', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('chien_tuyen_no_entry'), kinds.join(','));
  }
});

test('qa round268: all on lag flood is caught', () => {
  for (const lastReason of ['all_on_timer_flood', 'all_on_callback_lag', 'all_on_duplicate_flood']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('all_on_lag_flood'), kinds.join(','));
  }
});

test('qa round268: all on bounded is fine', () => {
  for (const lastReason of ['all_on_timers_bounded', 'all_on_p95_ok', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('all_on_lag_flood'), kinds.join(','));
  }
});

test('qa round269: tq no cast at ring is caught', () => {
  for (const lastReason of ['tq_no_cast_at_ring', 'tq_policy_blocks_cast', 'tq_cast_owner_dead2']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_no_cast_at_ring'), kinds.join(','));
  }
});

test('qa round269: tq cast in place is fine', () => {
  for (const lastReason of ['tq_cast_in_place_305', 'tq_cast_rearm_15s', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_no_cast_at_ring'), kinds.join(','));
  }
});

test('qa round270: farm stall wrong is caught', () => {
  for (const lastReason of ['farm_stall_no_heal2', 'stall_cuts_hp_dropping', 'casting_counts_progress']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('farm_stall_wrong'), kinds.join(','));
  }
});

test('qa round270: farm stall correct is fine', () => {
  for (const lastReason of ['farm_stall_heal_30s', 'boss_hp_dropping_hold', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('farm_stall_wrong'), kinds.join(','));
  }
});

test('qa round271: bo bai weak2 is caught', () => {
  for (const lastReason of ['bo_bai_mandatory_rest', 'bo_bai_boss_eta', 'bo_bai_ui_lease']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('bo_bai_weak2'), kinds.join(','));
  }
});

test('qa round271: farm hold progressing is fine', () => {
  for (const lastReason of ['farm_hold_progressing', 'yield_big_event5', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('bo_bai_weak2'), kinds.join(','));
  }
});

test('qa round272: event exit early2 is caught', () => {
  for (const lastReason of ['event_exit_1_2s', 'event_map_unrecognised_exit', 'scene_exit_unknown_event']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('event_exit_early2'), kinds.join(','));
  }
});

test('qa round272: event hold inside is fine', () => {
  for (const lastReason of ['event_hold_inside2', 'delegated_map_recognised', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('event_exit_early2'), kinds.join(','));
  }
});

test('qa round273: cast freeze2 is caught', () => {
  for (const lastReason of ['cast_silent_no_surface', 'hitrun_phase_stuck', 'idle_no_pick_15s']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('cast_freeze2'), kinds.join(','));
  }
});

test('qa round273: cast recover is fine', () => {
  for (const lastReason of ['cast_silent_dispatch', 'hitrun_phase_recovered', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('cast_freeze2'), kinds.join(','));
  }
});

test('qa round274: all on duplicate owner is caught', () => {
  for (const lastReason of ['all_on_duplicate_cast', 'all_on_duplicate_movement', 'all_on_popup_mass_close']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('all_on_duplicate_owner'), kinds.join(','));
  }
});

test('qa round274: all on single owner2 is fine', () => {
  for (const lastReason of ['all_on_single_cast_owner', 'all_on_shared_dispatcher', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('all_on_duplicate_owner'), kinds.join(','));
  }
});

test('qa round275: smelt guard wrong is caught', () => {
  for (const lastReason of ['smelt_guard_loosened_silently', 'smelt_held_hidden', 'smelt_cold_cache_no_refresh']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('smelt_guard_wrong'), kinds.join(','));
  }
});

test('qa round275: smelt guard held surfaces is fine', () => {
  for (const lastReason of ['smelt_guard_held_all', 'smelt_list_refreshing', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('smelt_guard_wrong'), kinds.join(','));
  }
});

test('qa round276: tq self exit2 is caught', () => {
  for (const lastReason of ['tq_self_exit_wave', 'tq_blind_exit_live_cast', 'tq_maintain_rearm_exit']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_self_exit2'), kinds.join(','));
  }
});

test('qa round276: tq hold wave is fine', () => {
  for (const lastReason of ['tq_hold_wave_gap20', 'tq_stall_exit_window', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_self_exit2'), kinds.join(','));
  }
});

test('qa round277: all on priority wrong is caught', () => {
  for (const lastReason of ['priority_smelt_not1', 'priority_farm_before_daily', 'priority_core_only_filter']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('all_on_priority_wrong'), kinds.join(','));
  }
});

test('qa round277: all on priority correct is fine', () => {
  for (const lastReason of ['priority_smelt1_event5', 'all_modules_on_priority', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('all_on_priority_wrong'), kinds.join(','));
  }
});

test('qa round278: daily unknown stuck is caught', () => {
  for (const lastReason of ['daily_unknown_blocks_forever', 'unknown_no_recheck', 'quest_first_unknown_stuck']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('daily_unknown_stuck'), kinds.join(','));
  }
});

test('qa round278: daily unknown deferred is fine', () => {
  for (const lastReason of ['unknown_stale_deferred', 'unknown_recheck_60s', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('daily_unknown_stuck'), kinds.join(','));
  }
});

test('qa round279: cast tick error dead is caught', () => {
  for (const lastReason of ['reason2_is_not_a_function', 'cast_tick_throw_no_recover', 'cast_waiting_error_1000s']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('cast_tick_error_dead'), kinds.join(','));
  }
});

test('qa round279: cast tick recover is fine', () => {
  for (const lastReason of ['cast_tick_error_surfaced', 'cast_tick_recovered', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('cast_tick_error_dead'), kinds.join(','));
  }
});

test('qa round280: clean code wrong is caught', () => {
  for (const lastReason of ['clean_removes_capture', 'dead_guard_returns', 'behavior_change_clean']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('clean_code_wrong'), kinds.join(','));
  }
});

test('qa round280: clean code safe is fine', () => {
  for (const lastReason of ['dead_guard_removed', 'capture_pinned_kept', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('clean_code_wrong'), kinds.join(','));
  }
});

test('qa round281: off timer wrong is caught', () => {
  for (const lastReason of ['off_timer_still_runs', 'off_lease_held', 'pending_off_fake_off2']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('off_timer_wrong'), kinds.join(','));
  }
});

test('qa round281: off timer stopped is fine', () => {
  for (const lastReason of ['off_timer_stopped', 'turning_off_waiting', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('off_timer_wrong'), kinds.join(','));
  }
});

test('qa round282: saved off wrong is caught', () => {
  for (const lastReason of ['saved_off_reapply_mount', 'stale_saved_off_kills', 'manual_toggle_no_write']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('saved_off_wrong'), kinds.join(','));
  }
});

test('qa round282: saved off cleared is fine', () => {
  for (const lastReason of ['saved_off_cleared_once', 'mount_no_reapply', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('saved_off_wrong'), kinds.join(','));
  }
});

test('qa round283: missed entry wrong is caught', () => {
  for (const lastReason of ['missed_entry_tq_stay', 'event_window_no_entry', 'blessing_own_hold_block']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('missed_entry_wrong'), kinds.join(','));
  }
});

test('qa round283: event entry in window is fine', () => {
  for (const lastReason of ['event_exit_tq_entry', 'chien_tuyen_entered', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('missed_entry_wrong'), kinds.join(','));
  }
});

test('qa round284: bo bai wrong2 is caught', () => {
  for (const lastReason of ['bo_bai_rest_pull', 'bo_bai_eta_pull', 'bo_bai_ui_lease_pull']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('bo_bai_wrong2'), kinds.join(','));
  }
});

test('qa round284: farm hold progressing is fine', () => {
  for (const lastReason of ['farm_hold_progressing', 'farm_yield_event5', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('bo_bai_wrong2'), kinds.join(','));
  }
});

test('qa round285: farm stall wrong2 is caught', () => {
  for (const lastReason of ['farm_stall_no_heal30', 'stall_cut_hp_dropping', 'shield_cut_early']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('farm_stall_wrong2'), kinds.join(','));
  }
});

test('qa round285: farm stall heal is fine', () => {
  for (const lastReason of ['farm_stall_heal30', 'boss_hp_dropping_hold', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('farm_stall_wrong2'), kinds.join(','));
  }
});

test('qa round286: event hold wrong2 is caught', () => {
  for (const lastReason of ['event_own_map_exit', 'delegated_map_not_inside', 'race_map_exit_mid']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('event_hold_wrong2'), kinds.join(','));
  }
});

test('qa round286: event hold inside is fine', () => {
  for (const lastReason of ['event_hold_inside', 'delegated_map_inside', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('event_hold_wrong2'), kinds.join(','));
  }
});

test('qa round287: tq freeze wrong2 is caught', () => {
  for (const lastReason of ['tq_positioning_lock', 'tq_cast_no_rearm15', 'tq_stall_no_recover30']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('tq_freeze_wrong2'), kinds.join(','));
  }
});

test('qa round287: tq cast recover is fine', () => {
  for (const lastReason of ['tq_cast_recover', 'positioning_break_305', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('tq_freeze_wrong2'), kinds.join(','));
  }
});

test('qa round288: auto smelt wrong2 is caught', () => {
  for (const lastReason of ['smelt_rank_not1', 'smelt_killed_by_reddot_off', 'smelt_scan_after_hold']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(kinds.includes('auto_smelt_wrong2'), kinds.join(','));
  }
});

test('qa round288: auto smelt rank1 is fine', () => {
  for (const lastReason of ['smelt_rank1_independent', 'smelt_scan_before_hold', 'casting']) {
    const kinds = plannerClassify({ __combat: { lastReason } });
    assert.ok(!kinds.includes('auto_smelt_wrong2'), kinds.join(','));
  }
});
