import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, 'esm/modules', file), 'utf8');

test('far-ring scope publishes a shared owner check', () => {
  const source = read('00-far-scope.mjs');
  assert.match(source, /function isFarRing\(kind=status\(\)\.kind\)/);
  assert.match(source, /inside:__captureESMFunction\(\(__esmLocal8=\(\(\)=>status\(\)\.inside\)\),"inside"\),isFarRing,/);
});

test('event-scope PvP and unified boss cannot take over a far ring', () => {
  const tienMa = read('80-tienma-quyetchien-pvp.mjs');
  assert.match(tienMa, /isFarRing\?\.\(far\?\.kind\)===true&&far\?\.inside===true/);
  assert.match(tienMa, /S\.reason='far_ring_owner'/);

  const trutien = read('76-trutien-pvp.mjs');
  assert.match(trutien, /const farRingOwned=/);
  assert.match(trutien, /if\(farRingOwned\(\)\)\{S\.reason='far_ring_owner';return;\}/);
  assert.match(trutien, /if\(farRingOwned\(\)\)throw Error\('Far ring owns the actor/);

  const unified = read('09-boss-unified.mjs');
  assert.match(unified, /isFarRing\?\.\(far\?\.kind\)===true\)throw Error\('Far ring owns the actor'\);/);
});

test('tower profile installers stay inside their own scope', () => {
  const phuVan = read('16-phu-van-th.mjs');
  assert.match(phuVan, /scope\?\.inside!==true\|\|String\(scope\?\.kind\?\?''\)!=='PHU'\+'_VAN'\)return;/);

  const linhLung = read('17-linh-lung-th.mjs');
  assert.match(linhLung, /scope\?\.inside!==true\|\|String\(scope\?\.kind\?\?''\)!=='LINH'\+'_LUNG'\)return true;/);
});

test('persistent visual hooks use one owner at a time', () => {
  const observer = read('00-skill-async-observer.mjs');
  assert.match(observer, /owner&&owner!=='KVPV_COMBAT_VISUAL'/);
  assert.match(observer, /W\.__KVPV_VISUAL_TWEEN_OWNER='KVPV_COMBAT_VISUAL'/);
  assert.match(observer, /__KVPV_VISUAL_TWEEN_OWNER==='KVPV_COMBAT_VISUAL'\)W\.__KVPV_VISUAL_TWEEN_OWNER=''/);

  const visual99 = read('82-move-visual99.mjs');
  assert.match(visual99, /__KVPV_VISUAL_TWEEN_OWNER==='KVPV_MOVE_VISUAL99'\)W\.__KVPV_VISUAL_TWEEN_OWNER=''/);
  assert.match(visual99, /W\.__KVPV_VISUAL_TWEEN_OWNER='KVPV_MOVE_VISUAL99'/);
  assert.match(visual99, /tweenOwner:String\(W\.__KVPV_VISUAL_TWEEN_OWNER\?\?''\)/);

  const kiemKhieu = read('71-kiem-khieu-basic.mjs');
  assert.match(kiemKhieu, /String\(W\.__KVPV_VISUAL_TWEEN_OWNER\?\?''\)!==''/);
});

test('tuyet hoc hooks are installed only after scope, mode and HitRun gates', () => {
  const source = read('07-tuyet-hoc.mjs');
  const sceneAt = source.indexOf('if(!sceneOk(c))');
  const bindAt = source.indexOf('if(!bind(c))', sceneAt);
  const hitrunAt = source.indexOf("hr.phase!=='FIGHT'", sceneAt);
  assert.ok(sceneAt > 0 && bindAt > sceneAt && hitrunAt > sceneAt && bindAt > hitrunAt,
    'bind() must come after all three gates');
});

test('stage writers use the shared canStageNow gate', () => {
  const modules = {
    '01-red-dot-module.mjs': 'stage:frontline',
    '12-basic-outside.mjs': 'stage:honghoang_return',
    '29-quest-goals.mjs': 'stage:cobao_farming',
    '43-context-brain.mjs': 'stage:auto_pve',
    '63-peak-completion.mjs': 'stage:peak_completion',
    '72-desktop-control.mjs': 'stage:desktop'
  };
  for (const [file, owner] of Object.entries(modules)) {
    const source = read(file);
    assert.match(source, new RegExp("canStageNow\\?\\.\\('" + owner.replace(/:/g, ':') + "'\\)"),
      file + ' must consult the shared stage gate');
  }
});
