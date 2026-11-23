import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const require = createRequire(import.meta.url);
const { readDesktopControls, writeModuleControls } = require('../live/desktop-controls.cjs');

test('idle pump is 2 s and no report/party code came back', () => {
  const background = read('edge-addon/background.js');
  const core = read('live/core.cjs');
  assert.match(background, /PUMP_INTERVAL_MS=2000/);
  assert.ok(!background.includes('diagnostics'), 'background must not pump diagnostics');
  assert.ok(!background.includes('partyPeers'), 'background must not relay party peers');
  assert.match(core, /if\(desktopControls!==this\.lastControls\)/);
  assert.match(core, /Page\.setWebLifecycleState/);
  assert.match(core, /Emulation\.setIdleOverride/);
  assert.ok(!core.includes('setFocusEmulationEnabled'), 'focus emulation must stay removed');
  assert.ok(!core.includes('KVPV_EXECUTOR_REPORT'), 'probe must not rebuild the removed report');
  assert.ok(!core.includes('partyPeers'));
});

test('focus module and focus emulation are fully removed', () => {
  for (const name of [
    'esm/modules/04-engine.mjs',
    'esm/api.mjs',
    'esm/index.mjs',
    'esm/manifest.json',
    'src/04-engine.js',
    'live/core.cjs',
    'edge-addon/core.js'
  ]) {
    const source = read(name);
    assert.ok(!source.includes('KVPV_FOCUS922'), name + ' still exposes KVPV_FOCUS922');
    assert.ok(!source.includes('[KVPV FOCUS]'), name + ' still logs [KVPV FOCUS]');
    assert.ok(!source.includes('setFocusEmulationEnabled'), name + ' still spoofs focus via CDP');
  }
  const manifest = JSON.parse(read('esm/manifest.json'));
  assert.ok(!JSON.stringify(manifest).includes('FOCUS922'));
  assert.ok(!read('KVPV_V1_FULL.js').includes('KVPV_FOCUS922'), 'bundle must not boot the focus module');
});

test('idle hook re-arm timers do not run at frame rate', () => {
  const moveVisual = read('esm/modules/82-move-visual99.mjs');
  assert.match(moveVisual, /schedule\(tick,100\)/);
  assert.match(moveVisual, /pollMs:100/);
  assert.ok(!moveVisual.includes('schedule(tick,1)'), 'movement visual must not poll every 1 ms');

  const combatVisual = read('esm/modules/00-skill-async-observer.mjs');
  assert.match(combatVisual, /syncVisualHook\(\);sampleVisualGovernor\(\);\},100\)/);
  assert.ok(!combatVisual.includes('schedule(syncVisualHook,16)'));

  const soulStone = read('esm/modules/40-soul-stone-fast.mjs');
  assert.match(soulStone, /setInterval\)\(tick,200\)/);
  assert.match(soulStone, /pollMs:200/);

  const boost = read('esm/modules/10-experimental-boost.mjs');
  assert.match(boost, /movementSyncMs:100/);

  const quickUse = read('esm/modules/21-quick-use.mjs');
  assert.match(quickUse, /setInterval\)\(tick,100\)/);
  assert.match(quickUse, /pollMs:100/);
});

test('desktop profile reads are cached but a real write is visible immediately', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kvpv-controls-cache-'));
  const actor = '10158939833447';
  const initialRevision = 'a'.repeat(32);
  try {
    const dir = path.join(tmp, '.kvpv-live');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'desktop-controls.json'), JSON.stringify({
      schema: 1,
      actors: { [actor]: { revision: initialRevision, modules: {} } }
    }), 'utf8');

    const first = readDesktopControls(tmp);
    assert.equal(first.length, 1);
    assert.equal(first[0].revision, initialRevision);
    assert.equal(readDesktopControls(tmp), first, 'unchanged file must reuse the validated projection');

    const written = writeModuleControls(tmp, actor, {}, undefined, undefined, undefined);
    assert.notEqual(written.revision, initialRevision);
    const second = readDesktopControls(tmp);
    assert.equal(second[0].revision, written.revision, 'writeModuleControls must invalidate the cache');
    assert.equal(readDesktopControls(tmp), second, 'the new projection is cached again');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
