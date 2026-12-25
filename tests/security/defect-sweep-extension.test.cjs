const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const ROOT=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('popup/monitor XSS actor+tier escape',()=>{
 assert.match(read('edge-addon/popup.js'),/filter\(c=>\/\^\[1-9\]/);
 assert.match(read('edge-addon/popup.js'),/esc\(m\.tier\)/);
 assert.match(read('monitor-local.cjs'),/filter\(c=>\/\^\[1-9\]/);
 assert.match(read('monitor-local.cjs'),/verified:live!==null/);
});
test('key bridge origin scope + receiver auth + https gameURL',()=>{
 const s=read('live/core.cjs');
 assert.doesNotMatch(s,/origin='\*'/);assert.match(s,/u\.protocol!=='https:'\|\|u\.hostname!=='play\.choingay\.vn'/);
 assert.match(read('esm/modules/08-range-evidence.mjs'),/ev\.origin!=='https:\/\/play\.choingay\.vn'/);
});
test('bridge rotate live, CSP, GET token forbidden, journal cap',()=>{
 const s=read('bridge/server.cjs');
 assert.match(s,/createBridgeServer\(\{ bind \}\)/);
 assert.match(s,/Content-Security-Policy/);assert.match(s,/token_in_query_forbidden/);
 assert.match(s,/journalFile \+ '\.old'/);
});
test('git-sync test before merge, PID strict; verified ESM sha; doctor sha',()=>{
 const s=read('git-sync/auto-pull.cjs');
 assert.ok(s.indexOf('pre-merge gate')<s.indexOf("git(['merge'"));
 assert.match(s,/\/\^\[1-9\]\\d\*\$\/\.test\(parts\[0\]\)/);
 assert.match(read('live/verified.cjs'),/extensionSha256/);
 assert.match(read('live/doctor.cjs'),/sha LỆCH/);
});
test('atomic writes, profile partial+lock, core stamp, native atomic',()=>{
 assert.match(read('tools/source-manager/server.cjs'),/fs\.rename\(tmp, absolute\)/);
 assert.match(read('live/desktop-controls.cjs'),/partial invalid: keep valid actors/);
 assert.match(read('live/desktop-controls.cjs'),/desktop-controls\.json'\)\.lock|file\+'\.lock'/);
 assert.match(read('build-edge-addon.cjs'),/KVPV_EDGE_CORE_STAMP/);
 assert.match(read('edge-addon/native/install.ps1'),/Move-Item -LiteralPath \$tmpExe/);
});
