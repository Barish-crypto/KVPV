import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const ROOT=path.resolve(fileURLToPath(new URL('../..',import.meta.url)));
globalThis.window=globalThis;
test('far-ring profile allows Tuyet Hoc by default once enabled',async()=>{
  const m=await import(pathToFileURL(path.join(ROOT,'esm/modules/00-tq-basic-profile.mjs')).href);
  m.initialize();
  for(const scope of ['THIEN_QUAN','LINH_LUNG','PHU_VAN']){
    const p=globalThis.KVPV_TQ_BASIC_PROFILE.create({scope:()=>scope,learned:()=>[8001,8002,8003,8004,8005]});
    p.configure(true,0);
    assert.equal(p.allowsTuyetHoc(),true,scope+' must cast Tuyet Hoc, not basic only');
  }
});
test('speed + pet approach in far ring',()=>{
  const s50=readFileSync(path.join(ROOT,'esm/modules/50-companion-combat.mjs'),'utf8');
  const s08=readFileSync(path.join(ROOT,'esm/modules/08-range-evidence.mjs'),'utf8');
  assert.match(s50,/visualSpeed:99,basicVisualSpeed:99/);
  assert.doesNotMatch(s50,/far_ring_hold/);
  assert.match(s50,/castAt-20/,'pet stops inside cast range, not at boss centre');
  assert.match(s50,/statusLite\?\.\(\)\?\?th\.status\?\.\(false\)\)\?\.tianQuanFiveBasics/,'five-basics read from status, not API object');
  assert.match(s08,/KVPV_FAR_ASK_GAP_MS\?\?10/);
});
