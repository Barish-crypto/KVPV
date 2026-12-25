import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('near-runtime update cadence',()=>{
 assert.match(read('edge-addon/native/host.cjs'),/setInterval\(checkGit,30000\);setTimeout\(checkGit,5000\)/);
 assert.match(read('live/git-autoupdate.cjs'),/KVPV_UPDATE_FULL_TEST==='1'/);
 assert.match(read('edge-addon/background.js'),/sinceReload<10000/);
});
