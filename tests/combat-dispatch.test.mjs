import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCombatDispatcher, createStageOwnership } from '../esm/modules/02-scene.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('selects the highest-priority active sender after the settle window', () => {
  let time = 0;
  const dispatcher = createCombatDispatcher({
    now: () => time,
    context: () => 'actor:map:scene',
    settleMs: 100,
    ttlMs: 500
  });

  assert.equal(dispatcher.claim('general', 20), false);
  time = 50;
  assert.equal(dispatcher.claim('event', 80), false);
  assert.equal(dispatcher.status().lanes.player.owner, 'event');
  time = 150;
  assert.equal(dispatcher.claim('general', 20), false);
  assert.equal(dispatcher.claim('event', 80), true);
});

test('forceClaim lets emergency recovery preempt a settled lane owner', () => {
  let time = 0;
  const dispatcher = createCombatDispatcher({
    now: () => time,
    context: () => 'actor:map:scene',
    settleMs: 100,
    ttlMs: 500
  });

  assert.equal(dispatcher.claim('09-combat-engine', 60, 'movement'), false);
  time = 100;
  assert.equal(dispatcher.claim('09-combat-engine', 60, 'movement'), true);
  assert.equal(dispatcher.claim('08-far-ring-recovery', 90, 'movement'), false);
  assert.equal(dispatcher.forceClaim('08-far-ring-recovery', 90, 'movement'), true);
  assert.equal(dispatcher.status().lanes.movement.owner, '08-far-ring-recovery');
  assert.equal(dispatcher.claim('08-far-ring-recovery', 90, 'movement'), true);
});

test('resets ownership on a scene change and expires stale senders', () => {
  let time = 0;
  let context = 'actor:map-a:scene-a';
  const dispatcher = createCombatDispatcher({
    now: () => time,
    context: () => context,
    settleMs: 100,
    ttlMs: 300
  });

  assert.equal(dispatcher.claim('general', 20), false);
  time = 100;
  assert.equal(dispatcher.claim('general', 20), true);

  context = 'actor:map-b:scene-b';
  assert.equal(dispatcher.claim('event', 80), false);
  assert.equal(dispatcher.status().lanes.player.owner, 'event');
  time = 400;
  assert.equal(dispatcher.status().lanes.player.owner, null);
});

test('keeps companion and player senders on independent lanes', () => {
  let time = 0;
  const dispatcher = createCombatDispatcher({
    now: () => time,
    context: () => 'actor:map:scene',
    settleMs: 50,
    ttlMs: 300
  });

  assert.equal(dispatcher.claim('player-strategy', 30), false);
  assert.equal(dispatcher.claim('companion-strategy', 10, 'companion'), false);
  time = 50;
  assert.equal(dispatcher.claim('player-strategy', 30), true);
  assert.equal(dispatcher.claim('companion-strategy', 10, 'companion'), true);
});

test('movement is an independent arbitration lane', () => {
  let time = 0;
  const dispatcher = createCombatDispatcher({
    now: () => time,
    context: () => 'actor:map:scene',
    settleMs: 50,
    ttlMs: 300
  });

  assert.equal(dispatcher.claim('08-range-evidence', 80), false);
  assert.equal(dispatcher.claim('84-basic310-universal', 50, 'movement'), false);
  time = 50;
  assert.equal(dispatcher.claim('08-range-evidence', 80), true);
  assert.equal(dispatcher.claim('84-basic310-universal', 50, 'movement'), true);
  assert.equal(dispatcher.status().lanes.player.owner, '08-range-evidence');
  assert.equal(dispatcher.status().lanes.movement.owner, '84-basic310-universal');
});

test('far-ring scope changes reset combat and movement owners', () => {
  let time = 0;
  let scope = '';
  const dispatcher = createCombatDispatcher({
    now: () => time,
    context: () => 'actor:map:' + scope,
    settleMs: 50,
    ttlMs: 300
  });

  assert.equal(dispatcher.claim('84-basic310-universal', 60), false);
  assert.equal(dispatcher.claim('84-basic310-universal', 50, 'movement'), false);
  time = 50;
  assert.equal(dispatcher.claim('84-basic310-universal', 60), true);
  assert.equal(dispatcher.claim('84-basic310-universal', 50, 'movement'), true);
  scope = 'THIEN_QUAN';
  assert.equal(dispatcher.status().lanes.player?.owner??null, null);
  assert.equal(dispatcher.status().lanes.movement?.owner??null, null);
  assert.equal(dispatcher.claim('08-range-evidence', 80), false);
  assert.equal(dispatcher.claim('09-range-keeper310', 70, 'movement'), false);
});

test('stage ownership is exclusive, renewable and expires', () => {
  let time = 1000;
  const ownership = createStageOwnership({ now: () => time, ttlMs: 1000 });

  assert.equal(ownership.acquire('stage-resume', 'stage'), true);
  assert.equal(ownership.acquire('stage-resume', 'combat'), false);
  assert.equal(ownership.renew('stage-resume', 'stage', 2000), true);
  assert.equal(ownership.status().holders[0].expiresInMs, 2000);
  assert.equal(ownership.release('stage-resume', 'combat'), false);
  assert.equal(ownership.release('stage-resume', 'stage'), true);

  assert.equal(ownership.acquire('daily-trial', 'combat', 1000), true);
  time += 1001;
  assert.deepEqual(ownership.status().holders, []);
  assert.equal(ownership.acquire('daily-trial', 'stage'), true);
});

test('scene combat facade exposes emergency forceClaim to recovery owners', () => {
  const source = read('esm/modules/02-scene.mjs');
  assert.match(source, /forceClaim\(sender,priority,channel='player'\)\{/);
  assert.match(source, /combatDispatcher\.forceClaim\(sender,priority,channel\)/);
});
