import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initialize, api} from '../esm/modules/00-bot-manager.mjs';

function freshManager() {
  const existing = globalThis.KVPV_BOT_MANAGER;
  if (existing) for (const spec of existing.status().registered) existing.revoke(spec.id);
  delete globalThis.KVPV_BOT_MANAGER;
  initialize();
  return globalThis.KVPV_BOT_MANAGER;
}

test('manager bot registers narrow roles and routes by owned task kind', () => {
  const manager = freshManager();
  assert.equal(manager.register({id: 'bad', role: 'scope'}).ok, false);
  assert.equal(manager.register({id: 'scope', role: 'scope-detection', owns: ['scope.status'],
    handle: () => ({ok: true, value: 7})}).ok, true);
  const routed = manager.delegate('scope-detection', {kind: 'scope.status'});
  assert.equal(routed.ok, true);
  assert.equal(routed.result.value, 7);
  assert.equal(manager.delegate('scope-detection', {kind: 'other'}).reason, 'out-of-role');
  assert.equal(manager.delegate('unknown', {kind: 'scope.status'}).reason, 'no-specialist');
  assert.equal(manager.delegate('scope-detection', {}).reason, 'missing-kind');
  const status = manager.status();
  assert.equal(status.registered[0].id, 'scope');
  assert.equal(status.registered[0].done, 1);
  assert.equal(typeof status.registered[0].handle, 'undefined');
  assert.equal(api.KVPV_BOT_MANAGER, manager);
});

test('manager bot refuses to overload one specialist and balances role peers', () => {
  const manager = freshManager();
  manager.register({id: 'a', role: 'worker', owns: ['job'], capacity: 1, handle: () => ({deferred: true})});
  manager.register({id: 'b', role: 'worker', owns: ['job'], capacity: 1, handle: () => ({deferred: true})});
  const first = manager.delegate('worker', {kind: 'job'});
  const second = manager.delegate('worker', {kind: 'job'});
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.notEqual(first.by, second.by);
  assert.equal(manager.delegate('worker', {kind: 'job'}).reason, 'specialist-busy');
  assert.equal(manager.status().activeTasks, 2);
  assert.equal(manager.finish(first.taskId, {ok: true}).ok, true);
  assert.equal(manager.status().activeTasks, 1);
  assert.equal(manager.finish(first.taskId).reason, 'unknown-task');
  manager.stop();
  assert.equal(manager.status().activeTasks, 0);
});

test('manager bot respects per-role minimum interval', () => {
  const manager = freshManager();
  manager.register({id: 'rate', role: 'rate', owns: ['ping'], capacity: 2,
    minIntervalMs: 60000, handle: () => ({ok: true})});
  assert.equal(manager.delegate('rate', {kind: 'ping'}).ok, true);
  assert.equal(manager.delegate('rate', {kind: 'ping'}).reason, 'specialist-busy');
});

test('manager bot never becomes a game controller', () => {
  const source = fs.readFileSync(new URL('../esm/modules/00-bot-manager.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\.combat\(|\.selectSkill\(|\.moveTo\(|c_send/);
  assert.doesNotMatch(source, /setInterval|setTimeout/);
});

test('specialist modules register themselves with the manager', () => {
  for (const file of ['00-far-scope.mjs', '02-scene.mjs', '46-team-coordinator.mjs']) {
    const source = fs.readFileSync(new URL('../esm/modules/' + file, import.meta.url), 'utf8');
    assert.match(source, /KVPV_BOT_MANAGER\?\.register\(/, file);
  }
});

test('manager bot is wired into the ESM catalog and boots first', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../esm/manifest.json', import.meta.url), 'utf8'));
  assert.ok(manifest.modules.some(item => item.name === '00-bot-manager.js'));
  assert.equal(manifest.initializedModules[0], '00-bot-manager.js');
  const index = fs.readFileSync(new URL('../esm/index.mjs', import.meta.url), 'utf8');
  assert.match(index, /import \{initialize as __initialize136,api as __api136\} from "\.\/modules\/00-bot-manager\.mjs";/);
  assert.match(index, /"00-bot-manager\.js":__initialize136,/);
  assert.match(index, /"00-bot-manager\.js":__api136,/);
  assert.match(index, /__safeInit\('136',\(\)=>\{__initialize136\(\);\}\)/);
});
