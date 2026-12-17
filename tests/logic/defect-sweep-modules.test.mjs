import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const ROOT=path.resolve(import.meta.dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('no-start self-stop rearm/reinstall',()=>{
 const s=read('esm/modules/72-desktop-control.mjs');
 assert.match(s,/st\.running===false\|\|st\.timerActive===false/);
 assert.match(s,/no-start module self-stopped: reinstall/);
});
test('82 tween + 06 isValidRange via hook chain',()=>{
 assert.match(read('esm/modules/82-move-visual99.mjs'),/HOOK_CHAIN\?\.install\?\.\(avatar,'getActionTween','KVPV_MOVE_VISUAL99'/);
 assert.match(read('esm/modules/06-range.mjs'),/HOOK_CHAIN\?\.install\?\.\(P,'isValidRange','06-range',hooked\)/);
});
test('79 mathan owner, bot-manager stamp, claim fail-closed',()=>{
 assert.match(read('esm/modules/79-mathan-rage.mjs'),/_handoff\?\.\(\)\?\.actor===owner/);
 assert.match(read('esm/modules/00-bot-manager.mjs'),/__KVPV_BOT_MANAGER_STAMP/);
 const s=read('esm/modules/02-scene.mjs');
 assert.doesNotMatch(s,/throw new TypeError\('Invalid combat sender/);
 assert.match(s,/return false; \/\/ fail-closed/);
});
