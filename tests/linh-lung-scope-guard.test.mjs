import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { linhLungScopeGuardDecision } from '../esm/modules/04-engine.mjs';

const source = readFileSync(new URL('../esm/modules/04-engine.mjs', import.meta.url), 'utf8');

test('Linh Lung scope guard only stops a fighting floor after the grace window', () => {
  assert.deepEqual(
    linhLungScopeGuardDecision({ phase: 'idle', pendingFloor: 1368, scopeKind: 'THIEN_QUAN', mismatchMs: 9000, graceMs: 5000 }),
    { action: 'none', reason: 'not_fighting' }
  );
  assert.deepEqual(
    linhLungScopeGuardDecision({ phase: 'fighting', pendingFloor: null, scopeKind: 'THIEN_QUAN', mismatchMs: 9000, graceMs: 5000 }),
    { action: 'none', reason: 'not_fighting' }
  );
  assert.deepEqual(
    linhLungScopeGuardDecision({ phase: 'fighting', pendingFloor: 1368, scopeKind: 'LINH_LUNG', mismatchMs: 9000, graceMs: 5000 }),
    { action: 'none', reason: 'scope_ok' },
    'a verified Linh Lung fight must never be stopped as a scope mismatch'
  );
  assert.deepEqual(
    linhLungScopeGuardDecision({ phase: 'fighting', pendingFloor: 1368, scopeKind: null, mismatchMs: 9000, graceMs: 5000 }),
    { action: 'none', reason: 'scope_unknown' }
  );
  assert.deepEqual(
    linhLungScopeGuardDecision({ phase: 'fighting', pendingFloor: 1368, scopeKind: 'THIEN_QUAN', mismatchMs: 4999, graceMs: 5000 }),
    { action: 'wait', reason: 'scope_mismatch_grace' }
  );
  assert.deepEqual(
    linhLungScopeGuardDecision({ phase: 'fighting', pendingFloor: 1368, scopeKind: 'THIEN_QUAN', mismatchMs: 5000, graceMs: 5000 }),
    { action: 'stop', reason: 'scope_changed' }
  );
});

test('Linh Lung auto entry replays the cleared floor, not the next challenge', () => {
  const sendStart = source.indexOf('function sendFloor(p){');
  const sendEnd = source.indexOf('__esmLocal1751=sendFloor', sendStart);
  assert.ok(sendStart >= 0 && sendEnd > sendStart, 'sendFloor must exist');
  const send = source.slice(sendStart, sendEnd);
  assert.match(source, /const replay=f,replayConfig=replay>=1\?configFloor\(replay\):null/);
  assert.match(send, /if\(!p\.hasReplay\)/);
  assert.match(send, /replay:true/);
  assert.match(send, /rpc\.rqEtScene\(p\.replaySceneId,p\.replay\)/);
  assert.doesNotMatch(send, /rqEtScene\(p\.sceneId,p\.next\)/);
  assert.match(source, /a\.replay===true/);
  assert.match(source, /S\.reason='replay_floor_left'/);
});

test('tower tick runs the scope guard before following a pending floor', () => {
  const tickAt = source.indexOf('function tick(){');
  const guardAt = source.indexOf('if(!scopeGuard())return;', tickAt);
  const startedAt = source.indexOf('if(!S.startedAt)return;', tickAt);
  const followAt = source.indexOf('if(S.pending){followFloor(p);return;}', tickAt);

  assert.ok(tickAt >= 0, 'tower tick must exist');
  assert.ok(guardAt > tickAt, 'tick must call scopeGuard');
  assert.ok(startedAt > guardAt, 'scopeGuard must run before startedAt gate');
  assert.ok(followAt > guardAt, 'scopeGuard must run before followFloor');
});

test('scope guard reads FarScope, reports telemetry, and issues no RPC', () => {
  const start = source.indexOf('function scopeGuard(){');
  const end = source.indexOf('function safeToEnter(){', start);
  assert.ok(start >= 0 && end > start, 'scopeGuard must exist before safeToEnter');
  const body = source.slice(start, end);

  assert.match(body, /W\.KVPV_FAR_SCOPE\?\.status\?\.\(\)\?\.kind/);
  assert.match(body, /linhLungScopeGuardDecision/);
  assert.match(body, /const expected='LINH'\+'_LUNG'/);
  assert.match(body, /scopeGuardReason/);
  assert.match(body, /Scope changed to \$\{kind\}/);
  assert.doesNotMatch(body, /rqEtScene|getCpAward|combat\.combat/);

  assert.match(source, /scopeGuardGraceMs:5000/);
  assert.match(source, /S\.scopeKind=null;S\.scopeMismatchSince=0;S\.scopeMismatchMs=0;/);
  assert.match(source, /scopeKind:S\.scopeKind\?\?null/);
  assert.match(source, /scopeGuardActive:S\.phase==='fighting'&&!!S\.pending/);
});

test('Linh Lung auto-arm and far scope survive a stopped tower model', () => {
  const root = new URL('../esm/modules/', import.meta.url);
  const module17 = readFileSync(new URL('17-linh-lung-th.mjs', root), 'utf8');
  const farScope = readFileSync(new URL('00-far-scope.mjs', root), 'utf8');

  assert.match(module17, /expectedScopeKind|autoArmGate/, 'Linh Lung auto-arm keeps shared gates');
  const armAt = module17.indexOf('function autoArmGate()');
  const scopeAt = module17.indexOf('lastAutoScope=key;', armAt);
  const activeAt = module17.indexOf("towerActive&&mode!=='OFF'", armAt);
  assert.ok(scopeAt > activeAt, 'lastAutoScope must only be committed after all gates pass');

  assert.match(module17, /__KVPV_LINHLUNG_APPLY_PROFILE/);
  assert.match(module17, /applyProfile\(\);/, 'focus restore must reapply the 307 profile');
  assert.match(farScope, /for\(let n=1;n<=upper;n\+\+\)/,
    'physical tower scene must resolve a floor even when the model pending state is cleared');
  assert.match(farScope, /maxLv/);
});
