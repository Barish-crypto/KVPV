import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const modes = fs.readFileSync(path.join(root, 'esm/modules/09-modes.mjs'), 'utf8');
const desktop = fs.readFileSync(path.join(root, 'esm/modules/72-desktop-control.mjs'), 'utf8');

test('09-modes never starts HitRun against a PvP player target', () => {
  assert.ok(modes.includes("const targetType=Number(target.property?.get?.('type'));"));
  assert.ok(modes.includes("if(targetType!==1){S.reason='HitRun: native target is not a boss/monster';return;}"));
  // The guard must come before the HITRUN1.start() call in syncTowerBoss.
  const guardAt = modes.indexOf('if(targetType!==1)');
  const startAt = modes.indexOf('__callKVPV3();__getKVPV7().sync?.()', guardAt);
  assert.ok(guardAt > 0 && startAt > guardAt, 'type guard must precede HitRun start');
});

test('desktop control apply isolates per-module start failures', () => {
  assert.ok(desktop.includes('startErrors=[]'));
  assert.ok(desktop.includes('try{apis[index].start();}'));
  assert.ok(desktop.includes('catch(e){startErrors.push({file,module:names[index],error:String(e?.message??e)});}'));
  assert.ok(desktop.includes('startErrors:startErrors.slice(-8)'));
  // A module failure must not abort the whole revision apply loop.
  const loop = desktop.slice(desktop.indexOf('for(let index=0;index<apis.length;index++)'),
    desktop.indexOf('stoppedApis.delete(file)'));
  assert.ok(loop.includes('continue') && loop.includes('catch'), 'loop must continue past a failing module');
});
