import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const source = fs.readFileSync(path.join(root, 'esm/modules/78-tula-pvp.mjs'), 'utf8');

test('Tu La module exposes weakest-player selection with native API only', () => {
  assert.ok(source.includes('preferWeakPlayers:true'));
  assert.ok(source.includes('function weakestPlayer(model)'));
  assert.ok(source.includes('function chooseWeakPlayer(r,model)'));
  assert.ok(source.includes('alive.sort((a,b)=>Number(a[1])-Number(b[1])||Number(a[0])-Number(b[0]))'),
    'players must be sorted ascending by fight power');
  assert.ok(source.includes('model.setPlayerTarget(id,position||null,2)'),
    'player selection must use the native Tu La API');
  assert.ok(source.includes('PICK.lockedId=PICK.pendingId'), 'ACK must lock the chosen opponent');
  // No unsafe target writes or fabricated RPC.
  assert.ok(!source.includes('combat.target='), 'must never write the native target getter');
  assert.ok(!source.includes('rqEtScene') && !source.includes('c2s'), 'no scene entry/RPC from this module');
});

test('Tu La respects alive, self and protected-player filters', () => {
  assert.ok(source.includes('id===Number(actor)'));
  assert.ok(source.includes('row[6]===true||Number(row[6])===1'));
  assert.ok(source.includes('Number(row[7])>svr'));
  assert.ok(source.includes("target.isValid!==false"), 'must verify the opponent role is alive');
  assert.ok(source.includes("nearPlayers is already the arena's verified opponent list"),
    'must rely on the game-provided opponent list rather than a hard-coded PvP type');
  assert.ok(source.includes("type!==1&&type!==3&&type!==4&&type!==8"),
    'validTarget must accept all known PvP role types');
});

test('Tu La selection keeps native ACK gate and boss fallback', () => {
  assert.ok(source.includes('PICK.mode=\'waiting_weak_player_ack\''));
  assert.ok(source.includes('Date.now()-PICK.pendingAt>Number(C.playerAckMs)'));
  assert.ok(source.includes("PICK.mode='native_boss_fallback'"));
  assert.ok(source.includes("S.reason='waiting_weak_player_selection_ack';return;"),
    'no cast before the native target switches to the chosen player');
  assert.ok(source.includes("S.reason=PICK.mode==='weak_player_acknowledged'?'weak_player_target':'native_boss_target'"));
});

test('Tu La status exposes target-selection telemetry', () => {
  assert.ok(source.includes('targetSelection:{mode:PICK.mode,preferWeakPlayers:C.preferWeakPlayers===true'));
  assert.ok(source.includes('chosenFight:PICK.chosenFight,selectCalls:PICK.selectCalls,selectFailures:PICK.selectFailures'));
  assert.ok(source.includes("attackMode:C.preferWeakPlayers?'weakest_player_then_native_boss'"));
});

test('all existing safety gates remain in place', () => {
  for (const gate of [
    '__getKVPV2()?.manual===true',
    'W.document?.hidden===true',
    'W.document?.hasFocus?.()===false',
    'W.__KVPV_USER_UI_UNTIL',
    'W._Ba?._rJ?._O$?.ins?.isDead===true',
    "combat?.claim?.('78-tula-pvp',100)!==true"
  ]) {
    assert.ok(source.includes(gate), `missing safety gate: ${gate}`);
  }
});
