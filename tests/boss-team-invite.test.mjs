import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, 'esm/modules', file), 'utf8');

const MAIN = '11111';
const CLONE = '22222';

const KEY_NAMES = [
  'window', 'KVPV_BOSS_TEAM', 'KVPV_DAILY', 'KVPV_ENTRY_POLICY', 'KVPV_EVENT_PRIORITY',
  'KVPV_GUILD_BOSS', 'KVPV_HITRUN1', 'KVPV_MODE', 'KVPV_TEAM_COORDINATOR', 'KVPV_V1', 'KVPV'
];

function captureGlobals() {
  return new Map(KEY_NAMES.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
}

function restoreGlobals(saved) {
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
}

async function boot({ actor, companionRole, accounts, teamRows = [], invitedRows = [] }) {
  const model = {
    teamPlayerData: teamRows,
    getInvitedList: feature => feature === 657 ? invitedRows : [],
    autoAgreeApplyStarsSecretTeam: 0,
    strengthvalue: 10,
    curmapidScene: 2711,
    curMapLvScene: 42,
    curlineScene: 0
  };
  const calls = { create: 0, invite: [], join: [], leave: [] };
  const rpc = {
    CreateStarsSecretTeam() {
      calls.create++;
      model.teamPlayerData = [[actor, 'Leader', 0, 0, 0, '1', 0, 1]];
    },
    GetSelfStarsSecretTeamInfo() {},
    InviteOutMapUserJoinTeam(id) { calls.invite.push(Number(id)); },
    checkCanEnterSenceTeam(args) { calls.join.push([...args]); },
    ExitStarsSecretTeam() {},
    setAutoAgreeApplyStarsSecretTeam() {}
  };
  const common = actor === MAIN ? 55 : 55;

  globalThis.window = globalThis;
  Object.assign(globalThis, {
    __KVPV_OWN_ACTOR_ID: actor,
    __KVPV_USER_UI_UNTIL: 0,
    KVPV_BOSS_TEAM: null,
    KVPV_DAILY: { config: {} },
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_GUILD_BOSS: { active: () => false, priority: () => false },
    KVPV_HITRUN1: { status: () => ({ running: false }) },
    KVPV_MODE: { status: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} },
    KVPV_TEAM_COORDINATOR: { status: () => ({ accounts }) },
    KVPV_V1: { timers: { setInterval: () => 1, clearInterval() {} } },
    KVPV: { core: { scene: { status: () => ({}), acquire() {}, release() {} } } },
    KVPV_DESKTOP_CONTROL: { status: () => ({ companionRole }) }
  });
  Object.defineProperty(globalThis, '_Ba', {
    configurable: true,
    writable: true,
    value: {
      _rJ: { _O$: { ins: { actorId: actor, isDead: false } } },
      _MT: { the_secret_of_the_stars: { _Gvt: { instance: model }, _jvt: { ins: rpc } } },
      _$a: { SceneUtil: { curScene: common, isCommonScene: true } },
      _yo: { ins: { intoSce: [], isInMission: false } },
      _Dvt: { _Hvt: { ins: { challengePhyStren: 1 } } },
      _Co: { _Mo: { ins: { auto: false } } },
      _sst: { _Cht: { inst: { rqEtScene() {} } } },
      _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: { exitSerAreRoom() {} } } }
    }
  });

  const mod = await import(`../esm/modules/47-boss-team.mjs?case=${Date.now()}-${Math.random()}`);
  mod.initialize();
  return { api: globalThis.KVPV_BOSS_TEAM, calls, model };
}

test('main discovers the clone by companion role, creates the private team and invites it', async () => {
  const saved = captureGlobals();
  try {
    const { api, calls } = await boot({
      actor: MAIN,
      companionRole: 'main',
      accounts: [
        { actor: MAIN, role: 'main', power: 100 },
        { actor: CLONE, role: 'clone', power: 50 }
      ]
    });
    assert.equal(api.status().role, 'main');
    assert.equal(api.status().leader, MAIN);
    assert.deepEqual(api.status().roster, [MAIN, CLONE]);

    api.sync();
    assert.equal(calls.create, 1, 'main creates the private boss team');
    api.sync();
    assert.deepEqual(calls.invite, [Number(CLONE)], 'main invites the discovered clone');
    api.stop();
  } finally {
    restoreGlobals(saved);
  }
});

test('clone accepts a verified main invitation and sends the native join request', async () => {
  const saved = captureGlobals();
  try {
    const level = 4203;
    const line = 0;
    const teamId = 'team-42';
    const { api, calls } = await boot({
      actor: CLONE,
      companionRole: 'clone',
      accounts: [
        { actor: MAIN, role: 'main', power: 100 },
        { actor: CLONE, role: 'clone', power: 50 }
      ],
      invitedRows: [[MAIN, 'Main', 2711, level, line, teamId]]
    });
    assert.equal(api.status().role, 'clone');
    assert.equal(api.status().leader, MAIN);
    assert.deepEqual(api.status().pending, {
      leader: MAIN, map: 2711, level, line, team: teamId,
      exitSent: false, joinSent: false
    });

    api.sync();
    assert.deepEqual(calls.join, [[2711, level, line, teamId]], 'clone enters the invited boss team');
    api.stop();
  } finally {
    restoreGlobals(saved);
  }
});

test('role pairing is published by the coordinator and the red-dot entry accepts it', () => {
  const coordinator = read('46-team-coordinator.mjs');
  assert.match(coordinator, /role:localRole\(\)/);
  assert.match(coordinator, /p\.role==='main'\|\|p\.role==='clone'/);
  assert.match(coordinator, /role:p\.role\?\?''/);

  const redDot = read('01-red-dot-module.mjs');
  assert.match(redDot, /clone_waits_for_main_invite/);
  assert.match(redDot, /waiting_clone_peer/);
  assert.ok(!redDot.includes('waiting_configured_clone_id'), 'no hard-coded clone-ID gate');
});
