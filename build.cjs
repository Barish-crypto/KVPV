'use strict';

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {compileModuleRuntime,moduleCatalog,moduleRuntimeStart,moduleRuntimeEnd}=require('./live/runtime-bundles.cjs');
const {CONTROL_PROFILE_VERSION}=require('./live/desktop-controls.cjs');
const {transformSync}=require('esbuild');
const {buildEdgeAddonCore}=require('./build-edge-addon.cjs');

const root=__dirname;
const esmDir=path.join(root,'esm');
const moduleDir=path.join(esmDir,'modules');
const liveDir=path.join(root,'.kvpv-live');
const buildLock=path.join(liveDir,'build.lock');

if(fs.existsSync(path.join(root,'.kvpv-live','maintenance.lock'))&&process.env.KVPV_VERIFY_MAINTENANCE!=='1')
  throw Error('MAINTENANCE: giữ bản đang chạy trong lúc dọn nguồn.');

fs.mkdirSync(liveDir,{recursive:true});
function acquireBuildLock(){
  const mine=process.pid+'@'+Date.now();
  for(let attempt=0;attempt<2;attempt++){
    let fd;
    try{
      fd=fs.openSync(buildLock,'wx');
      fs.writeFileSync(fd,mine);
      fs.closeSync(fd);
      return mine;
    }catch(error){
      if(fd!==undefined)try{fs.closeSync(fd);}catch{}
      if(error.code!=='EEXIST')throw error;
      let raw='',mtimeMs=0;
      try{raw=fs.readFileSync(buildLock,'utf8').trim();mtimeMs=fs.statSync(buildLock).mtimeMs;}catch(_){}
      const parts=raw.split('@');
      const owner=Number(parts[0]);
      const startedAt=Number(parts[1])||mtimeMs;
      // A build is bounded by the 180s gate timeout; a lock older than
      // 5 min is orphaned (holder SIGKILLed on timeout so the exit
      // handler never ran, or the PID was reused by an unrelated
      // process on Windows). Without this every later build threw
      // 'Another build is already running' and the SHA quarantined
      // (live 2026-12-26 build stuck >4 min in the tab).
      const stale=startedAt>0&&(Date.now()-startedAt>5*60*1000||startedAt-Date.now()>5*60*1000);
      if(stale){try{fs.unlinkSync(buildLock);continue;}catch(_){}}
      if(!Number.isSafeInteger(owner)||owner<=0)throw Error('Build lock exists with an invalid owner; inspect '+buildLock);
      try{process.kill(owner,0);}
      catch(ownerError){
        if(ownerError.code==='ESRCH'){
          fs.unlinkSync(buildLock);
          continue;
        }
        if(ownerError.code!=='EPERM')throw ownerError;
      }
      throw Error('Another build is already running (pid '+owner+'); retry after it finishes.');
    }
  }
  throw Error('Could not acquire build lock: '+buildLock);
}
const buildLockOwner=acquireBuildLock();
process.once('exit',()=>{
  try{if(fs.readFileSync(buildLock,'utf8').trim()===buildLockOwner)fs.unlinkSync(buildLock);}catch{}
});

function writeArtifactsAtomically(artifacts){
  const staged=[];
  let rollbackFailed=false;
  try{
    for(const [name,content] of artifacts){
      const target=path.join(root,name),temp=target+'.'+process.pid+'.tmp',backup=target+'.'+process.pid+'.bak';
      const entry={target,temp,backup,hadOriginal:fs.existsSync(target),installed:false};
      staged.push(entry);
      if(entry.hadOriginal)fs.copyFileSync(target,backup,fs.constants.COPYFILE_EXCL);
      fs.writeFileSync(temp,content,{flag:'wx'});
    }
    for(const entry of staged){
      fs.renameSync(entry.temp,entry.target);
      entry.installed=true;
    }
  }catch(error){
    const rollbackErrors=[];
    for(const entry of staged.slice().reverse()){
      if(!entry.installed)continue;
      try{
        if(entry.hadOriginal)fs.renameSync(entry.backup,entry.target);
        else fs.unlinkSync(entry.target);
        entry.installed=false;
      }catch(rollbackError){rollbackFailed=true;rollbackErrors.push(rollbackError.message);}
    }
    if(rollbackErrors.length)throw Error('Build artifact commit failed ('+error.message+'); rollback failed ('+rollbackErrors.join('; ')+'). Preserve backup files for recovery.');
    throw Error('Build artifact commit failed; previous outputs were restored: '+error.message);
  }finally{
    for(const entry of staged){
      try{if(fs.existsSync(entry.temp))fs.unlinkSync(entry.temp);}catch{}
      if(!rollbackFailed)try{if(fs.existsSync(entry.backup))fs.unlinkSync(entry.backup);}catch{}
    }
  }
}

const esmManifest=JSON.parse(fs.readFileSync(path.join(esmDir,'manifest.json'),'utf8'));
if(esmManifest.format!=='esm'||esmManifest.entry!=='index.mjs'||!Array.isArray(esmManifest.modules)||!Array.isArray(esmManifest.initializedModules))
  throw Error('Invalid ESM source manifest');

const moduleNames=esmManifest.modules.map(item=>item.name);
if(moduleNames.some(name=>typeof name!=='string'||!/^\d\d-.*\.js$/.test(name))||new Set(moduleNames).size!==moduleNames.length)
  throw Error('Invalid or duplicate ESM module names');

const liveModules=esmManifest.initializedModules;
if(new Set(liveModules).size!==liveModules.length||liveModules.some(name=>!moduleNames.includes(name)))
  throw Error('Invalid ESM initialization order');

const expectedFiles=new Set(moduleNames.map(name=>name.replace(/\.js$/,'.mjs')));
const actualFiles=fs.readdirSync(moduleDir).filter(name=>name.endsWith('.mjs'));
if(actualFiles.length!==expectedFiles.size||actualFiles.some(name=>!expectedFiles.has(name)))
  throw Error('ESM module files do not match esm/manifest.json');

const prelude=fs.readFileSync(path.join(root,'runtime-v1.js'),'utf8');
const indexSource=fs.readFileSync(path.join(esmDir,'index.mjs'),'utf8');
if(!indexSource.includes('moduleInitializers')||!indexSource.includes('initializeAll();'))
  throw Error('ESM entry must export initializers and initialize the runtime');
const indexImports=[...indexSource.matchAll(/import\s+\{initialize as __initialize(\d+),api as __api\d+\}\s+from\s+["']\.\/modules\/([^"']+)\.mjs["'];/g)];
if(indexImports.length!==moduleNames.length||indexImports.some((match,index)=>match[2]+'.js'!==moduleNames[index]))
  throw Error('ESM entry module imports do not match esm/manifest.json');
const initializerIndexes=new Map(indexImports.map(match=>[match[2]+'.js',match[1]]));
const expectedInitializers=liveModules.map(name=>'__initialize'+initializerIndexes.get(name)+'();');
const actualInitializers=[...indexSource.matchAll(/__initialize\d+\(\);/g)].map(match=>match[0]);
if(expectedInitializers.length!==actualInitializers.length||expectedInitializers.some((call,index)=>call!==actualInitializers[index]))
  throw Error('ESM entry initialization order does not match esm/manifest.json');

const scenarioConfigText=fs.readFileSync(path.join(root,'config','module-scenarios.json'),'utf8');
const generatedScenario=fs.readFileSync(path.join(moduleDir,'00-module-scenarios.mjs'),'utf8');
// The generated module embeds the config as compact JSON (single line, so
// CRLF checkouts cannot make a fresh file look stale).
if(!generatedScenario.includes(JSON.stringify(JSON.parse(scenarioConfigText))))
  throw Error('Generated module scenarios are stale; run node tools/generate-module-scenarios.cjs');

const controlSchema=require('./windows-app/control-schema.json');
const dashboardModuleSchema=require('./live/dashboard-module-schema.json');
for(const file of Object.keys(dashboardModuleSchema))if(Object.hasOwn(controlSchema,file))
  throw Error('Dashboard control module duplicates the existing allowlist: '+file);
const fullControlSchema=require('./live/desktop-controls.cjs').moduleSchema;
for(const file of Object.keys(fullControlSchema))if(!moduleNames.includes(file))
  throw Error('Control module is not present in the ESM source: '+file);

// Deterministic discipline gate (O1.1): current known debt is frozen as an
// explicit baseline so any NEW violation breaks the build instead of adding
// more prose rules. Keep the baseline in sync only when reducing debt.
// The 9 remaining "stop() with timers" entries manage their timers through
// window.KVPV_* runtime API stop methods (called by 72-desktop-control), not
// through an ESM `export function stop` that the runtime never imports.
const CONTRACT_BASELINE=new Set([
  '00-learning.js: stop() with timers','00-skill-pacing.js: stop() with timers',
  '02-scene.js: stop() with timers','11-auto-tianquan.js: stop() with timers',
  '13-transform-skills.js: stop() with timers','16-phu-van-th.js: stop() with timers',
  '17-linh-lung-th.js: stop() with timers','43-context-brain.js: stop() with timers',
  '58-idle-daily.js: stop() with timers'
]);
// These 7 globals are intentional cooperative contracts, not conflicting
// owners: guarded fallback stubs (ADVENTURE/TD925/MATHAN_SUMMON), default
// init + adaptive governor (ASK_GAP_MS/FAR_ASK_GAP_MS), and save/restore
// cross-sender pacing (PLAYER_ASK_AT/PLAYER_ASK_OPEN). New writers stay blocked.
const MULTIWRITER_BASELINE=new Map([
  ['KVPV_PLAYER_ASK_AT',['08-range-evidence.js','09-combat-engine.js','09-modes.js','71-kiem-khieu-basic.js','86-tien-duyen-dai-chien.js']],
  ['KVPV_PLAYER_ASK_OPEN',['08-range-evidence.js','09-combat-engine.js','09-modes.js']],
  ['KVPV_ASK_GAP_MS',['00-skill-async-observer.js','00-skill-pacing.js']],
  ['KVPV_FAR_ASK_GAP_MS',['00-skill-pacing.js','08-range-evidence.js']],
  ['KVPV_ADVENTURE',['01-red-dot-module.js','49-adventure.js']],
  ['KVPV_TD925',['03-daily-core.js','19-account-features.js']],
  ['KVPV_MATHAN_SUMMON',['72-desktop-control.js','79-mathan-rage.js']]
]);
const DOCUMENTED_SENDERS=new Set([
  '08-range-evidence.js','09-combat-engine.js','12-basic-outside.js','50-companion-combat.js',
  '71-kiem-khieu-basic.js','75-pvp-luofeng.js','76-trutien-pvp.js','77-strongest-team-pvp.js',
  '78-tula-pvp.js','80-tienma-quyetchien-pvp.js','81-tranh-ba-tu-phuong-pvp.js',
  '84-basic310-universal.js','86-tien-duyen-dai-chien.js','86-dinh-cao-basic-combo.js'
]);
const SENDER_BASELINE=new Set([
  '23-beast-island.js','85-le-hoi-khu-thu-boss.js','90-self-invincibility.js',
  '00-skill-pacing.js','09-range-keeper310.js'
]);
const stripModuleComments=src=>src
  .replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,''))
  .replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const disciplineViolations=[];
const globalWriters=new Map();
for(const file of actualFiles){
  const raw=fs.readFileSync(path.join(moduleDir,file),'utf8');
  const name=file.replace(/\.mjs$/,'.js');
  for(const w of transformSync(raw,{loader:'js',logLevel:'silent',sourcefile:file}).warnings)
    if(w.id==='duplicate-object-key')disciplineViolations.push('duplicate object key '+name+':'+w.location.line);
  const code=stripModuleComments(raw);
  const missing=[
    !/export function initialize\s*\(/.test(code)&&'initialize()',
    !/export const api\s*=/.test(code)&&'api object',
    !/from '\.\.\/api\.mjs'/.test(code)&&'api re-export',
    /\bset(?:Timeout|Interval)\b/.test(code)&&!/\bfunction\s+stop\s*\(/.test(code)&&'stop() with timers'
  ].filter(Boolean);
  for(const item of missing){const key=name+': '+item;if(!CONTRACT_BASELINE.has(key))disciplineViolations.push('new module contract violation '+key);}
  for(const m of code.matchAll(/(?:globalThis|window|self|W)\.(KVPV_[A-Z0-9_]+)\s*=(?!=)/g)){
    if(!globalWriters.has(m[1]))globalWriters.set(m[1],new Set());
    globalWriters.get(m[1]).add(name);
  }
  if(/\.selectSkill\s*\(|(?<![.\w$])combat\s*\(|\.combat\s*\(|\.moveTo\s*\(/.test(code)&&!DOCUMENTED_SENDERS.has(name)&&!SENDER_BASELINE.has(name))
    disciplineViolations.push('undocumented sender '+name);
  if(/delete\s+(?:window|W|globalThis)\.KVPV_|\bnew\s+Function\s*\(|(?<![.\w$])eval\s*\(|allowKNB\s*:\s*true/.test(code))
    disciplineViolations.push('forbidden API '+name);
}
for(const [globalName,writers] of globalWriters){
  const baseline=MULTIWRITER_BASELINE.get(globalName);
  if(!baseline){if(writers.size>1)disciplineViolations.push('new multi-writer global '+globalName+' ('+[...writers].join(',')+')');continue;}
  for(const writer of writers)if(!baseline.includes(writer))disciplineViolations.push('new writer of '+globalName+': '+writer);
}
if(disciplineViolations.length)throw Error('Discipline gate failed:\n'+disciplineViolations.join('\n'));

// O3.2 ratchet: freeze the 6 existing >420-line functions as named extraction
// units; any NEW oversized function breaks the build instead of growing debt.
const GIANT_FUNCTION_BASELINE=new Set([
  '01-red-dot-module.mjs:installSmeltAckEvents','08-range-evidence.mjs:tick',
  '22-confirm-popups.mjs:tick','08-range-evidence.mjs:mapSkillSweep',
  '08-range-evidence.mjs:bind','11-auto-tianquan.mjs:autoVuotTick'
]);
function braceEnd(src,open){
  let depth=0,mode=0;
  for(let i=open;i<src.length;i++){
    const c=src[i];
    if(mode===0){
      if(c==="'"||c==='"'||c==='`'){mode=c==="'"?1:c==='"'?2:3;continue;}
      if(c==='{')depth++;
      else if(c==='}'){depth--;if(depth===0)return i;}
    }else{
      if(c==='\\'){i++;continue;}
      if((mode===1&&c==="'")||(mode===2&&c==='"')||(mode===3&&c==='`'))mode=0;
    }
  }
  return -1;
}
for(const file of actualFiles){
  const code=stripModuleComments(fs.readFileSync(path.join(moduleDir,file),'utf8'));
  for(const m of code.matchAll(/^[ \t]*function\s+([A-Za-z0-9_$]+)\s*\(/gm)){
    const open=code.indexOf('{',m.index);
    if(open<0)continue;
    const end=braceEnd(code,open);
    if(end<0||end-m.index<420)continue; // cheap char floor before line count
    const lines=code.slice(m.index,end+1).split('\n').length;
    if(lines>420&&!GIANT_FUNCTION_BASELINE.has(file+':'+m[1]))
      disciplineViolations.push('new oversized function '+file+':'+m[1]+' ('+lines+' lines)');
  }
}
if(disciplineViolations.length)throw Error('Discipline gate failed:\n'+disciplineViolations.join('\n'));

const rustDir=path.join(root,'rust-core');
const cargoPath=process.platform==='win32'?path.join(process.env.USERPROFILE||'','.cargo','bin','cargo.exe'):'cargo';
const cargoCommand=cargoPath!=='cargo'&&fs.existsSync(cargoPath)?cargoPath:'cargo';
// Hermetic cargo invocation. rust-core has zero dependencies, so build
// offline with an isolated CARGO_HOME and scrub any locked/offline
// settings leaked from the host environment or a global cargo config.
// Windows CI runners failed here with "cannot update the lock file ...
// because --locked was passed" even though this command passes no
// --locked; the old kvpv-build workflow failed the same way on main,
// which points to host-environment leakage, not a lockfile problem.
// The committed rust-core/Cargo.lock already matches Cargo.toml
// (one package, no dependencies).
const cargoHome=path.join(liveDir,'cargo-home');
fs.mkdirSync(cargoHome,{recursive:true});
const cargoEnv={...process.env,CARGO_HOME:cargoHome,CARGO_NET_OFFLINE:'true'};
delete cargoEnv.CARGO_BUILD_LOCKED;
// Scratch-worktree gate builds (git-autoupdate/auto-pull) start with
// no rust target dir, so every pushed SHA cold-compiled wasm inside
// the 180s gate timeout; one slow compile timed out and quarantined
// the SHA (live 2026-12-26 09:01 build never reached the tab).
// Updaters pass a shared warm target dir under the real root's
// .kvpv-live; cargo's own target lock serializes concurrent builds.
const cargoTargetDir=process.env.KVPV_CARGO_TARGET_DIR||path.join(rustDir,'target');
// Skip cargo entirely when the rust inputs are unchanged and the wasm
// from the last successful cargo run is still in the (shared warm)
// target dir. Every update gate ran cargo even for JS-only pushes:
// scratch gate + root verify contended on cargo's target lock, one
// waited past the 150s spawn timeout, the gate failed and the SHA
// quarantined -- pushed build never reached the tab (live 2026-12-26
// 09:48 build 0a874ebb609a still not in tab at 09:52). The stamp is
// the hash of exactly the rust inputs; any rust change re-runs cargo.
const rustInputsHash=(()=>{const h=crypto.createHash('sha256');
  for(const f of [path.join(rustDir,'Cargo.toml'),path.join(rustDir,'Cargo.lock'),
      path.join(root,'rust-toolchain.toml'),path.join(rustDir,'src','lib.rs')]){
    h.update(path.basename(f)+'\0');
    try{h.update(fs.readFileSync(f,'utf8').replace(/\r\n?/g,'\n'));}catch(_){h.update('missing');}
    h.update('\0');
  }
  return h.digest('hex');})();
const rustStampFile=path.join(cargoTargetDir,'kvpv-rust-inputs.sha256');
const rustWasmFile=path.join(cargoTargetDir,'wasm32-unknown-unknown','release','kvpv_rust_core.wasm');
let rustStamp='';
try{rustStamp=fs.readFileSync(rustStampFile,'utf8').trim();}catch(_){}
if(rustStamp!==rustInputsHash||!fs.existsSync(rustWasmFile)){
  const rustBuild=spawnSync(cargoCommand,['build','--manifest-path',path.join(rustDir,'Cargo.toml'),'--target','wasm32-unknown-unknown','--release','--offline','--target-dir',cargoTargetDir],{cwd:rustDir,encoding:'utf8',env:cargoEnv,timeout:150000});
  if(rustBuild.error)throw Error('Rust/WASM build failed: '+rustBuild.error.message);
  if(rustBuild.status!==0)throw Error('Rust/WASM build failed:\n'+(rustBuild.stderr||rustBuild.stdout||'cargo exited '+rustBuild.status));
  try{fs.mkdirSync(cargoTargetDir,{recursive:true});fs.writeFileSync(rustStampFile,rustInputsHash+'\n');}catch(_){}
}

const rustWasm=fs.readFileSync(path.join(cargoTargetDir,'wasm32-unknown-unknown','release','kvpv_rust_core.wasm'));
const rustCoreHash=crypto.createHash('sha256').update(rustWasm).digest('hex');
const rustWasmBase64=rustWasm.toString('base64');
const rustBootstrap=`if(window.__KVPV_RUST_CORE_BUILD!==${JSON.stringify(rustCoreHash)}){const encoded=atob(${JSON.stringify(rustWasmBase64)});const bytes=Uint8Array.from(encoded,c=>c.charCodeAt(0));const exports=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;if(typeof exports.kvpv_preflight_ready!=='function'||typeof exports.kvpv_account_polling_mode!=='function'||typeof exports.kvpv_boss_recovery_range!=='function'||typeof exports.kvpv_boss_recovery_range_known!=='function'||typeof exports.kvpv_boss_recovery_ring!=='function')throw Error('Rust/WASM export missing');window.__KVPV_RUST_CORE=Object.freeze({preflightReady:exports.kvpv_preflight_ready,accountPollingMode:exports.kvpv_account_polling_mode,bossRecoveryRange:exports.kvpv_boss_recovery_range,bossRecoveryRangeKnown:exports.kvpv_boss_recovery_range_known,bossRecoveryRing:exports.kvpv_boss_recovery_ring});window.__KVPV_RUST_CORE_BUILD=${JSON.stringify(rustCoreHash)};}\n`;

const moduleInputs=[
  path.join(esmDir,'api.mjs'),
  path.join(esmDir,'index.mjs'),
  path.join(esmDir,'data','skill-catalog.generated.mjs'),
  path.join(esmDir,'data','skill-catalog-api.mjs'),
  ...actualFiles.map(name=>path.join(moduleDir,name))
];
const hash=crypto.createHash('sha256');
for(const file of [
  ...moduleInputs,
  path.join(esmDir,'manifest.json'),
  path.join(root,'runtime-v1.js'),
  path.join(root,'windows-app','control-schema.json'),
  path.join(root,'live','dashboard-module-schema.json'),
  path.join(root,'live','runtime-bundles.cjs'),
  path.join(root,'live','desktop-controls.cjs'),
  path.join(root,'config','module-scenarios.json'),
  path.join(root,'tools','generate-module-scenarios.cjs'),
  path.join(rustDir,'Cargo.toml'),
  path.join(rustDir,'Cargo.lock'),
  path.join(root,'rust-toolchain.toml'),
  path.join(rustDir,'src','lib.rs'),
  path.join(root,'package-lock.json'),
  __filename
].sort()){
  hash.update(path.relative(root,file).replace(/\\/g,'/')+'\0');
  hash.update(fs.readFileSync(file,'utf8').replace(/\r\n?/g,'\n')); // CRLF checkout must not change buildId
  hash.update('\0');
}
hash.update(rustWasm);
const buildId=hash.digest('hex').slice(0,12);
const modules=esmManifest.modules.map(({name,apis=[]})=>({file:name,apis}));
const catalog=moduleCatalog(root);
const embeddedModules=catalog.baseline;
const metadata=JSON.stringify({id:buildId,sourceBuild:buildId,release:'1.0.0',recovery:'35-100-observed-ring',rustCore:{abi:1,sha256:rustCoreHash},modules,embeddedModules});
const controlSchemaText=JSON.stringify(fullControlSchema);
const auxStopSchemaText=JSON.stringify(require('./live/desktop-controls.cjs').auxStopSchema);
const runtimeCode=compileModuleRuntime(root,null,catalog).code;

const prepareUpdateFor=(id)=>`
const W=window;
if(!W.KVPV_V1){console.warn("[KVPV] Live update skipped: V1 session unavailable");return;}
if(W._Ba?._rJ?._O$?.ins?.isDead===true)throw Error("Hồi sinh nhân vật trước khi chạy bản vá");
if(String(W.__KVPV_OWN_ACTOR_ID)!==String(W._Ba?._rJ?._O$?.ins?.actorId)||W.__KVPV_UNIVERSAL_HALTED)throw Error("Actor/session mismatch");
// Hot-reload without F5: only a DIFFERENT build tears the old runtime down.
// Same-build re-inject keeps timers (module guards early-return on same
// build, clearing would leave them dead). clearAll exists from the first
// hot-reload-capable runtime onward; older tabs rely on prev-stop guards.
if(W.__KVPV_PREV_BUNDLE_BUILD&&W.__KVPV_PREV_BUNDLE_BUILD!==${JSON.stringify(id)}){
  try{const n=W.KVPV_V1.timers?.clearAll?.();if(n)console.log("[KVPV] Hot-reload: cleared "+n+" old timers");}
  catch(e){console.warn("[KVPV] Hot-reload timer clear failed:",e);}
}
W.KVPV_TQ_SINGLE_STRONGEST_TH=false;W.KVPV_SKILL_PACKAGE_PLAYER?.setBasicOnly?.(false);W.KVPV_SKILL_PACKAGE_PLAYER?.setTianQuanTuyetHoc?.(false);W.KVPV_SKILL_PACKAGE_PLAYER?.setTianQuanFiveBasics?.(false);W.KVPV_SKILL_PACKAGE_PLAYER?.stop?.('user');
try{W.KVPV_MODE?.stop?.("Custom skill controllers removed");}catch(e){console.warn("[KVPV] Previous combat mode stop failed during reload:",e);}
W.KVPV_COMBAT_ENGINE?.stop?.();W.KVPV_BASIC310_UNIVERSAL?.stop?.();W.KVPV_TQ_8001_CD?.stop?.('native combat restored');W.KVPV_BEAST_ISLAND?.stop?.();W.KVPV_COMPANION_COMBAT?.stop?.();W.KVPV_KIEM_KHIEU_BASIC?.stop?.();W.KVPV_TRUTIEN_PVP?.stop?.();W.KVPV_STRONGEST_PVP?.stop?.();W.KVPV_TIENMA_PVP?.stop?.();W.KVPV_TRANH_BA_TU_PHUONG?.stop?.();W.KVPV_LE_HOI_KHU_THU?.stop?.();W.KVPV_PVP_LUOFENG?.stop?.();W.KVPV_STRONGEST_TEAM?.stop?.();W.KVPV_HONOR_TARGET?.stop?.();W.KVPV_BASIC10?.stop?.();W.KVPV_STAND281?.stop?.();
`;

function makeBundle(id,esmFormat){
  const buildMetadata=JSON.stringify({...JSON.parse(metadata),id,...(esmFormat?{format:'esm'}:{})});
  return '/* KVPV V1 / generated from esm/; edit esm/modules/, not this file. */\n(()=>{\n'+
    'const __KVPV_V1_BUILD=Object.freeze('+buildMetadata+');window.__KVPV_PREV_BUNDLE_BUILD=window.__KVPV_BUNDLE_BUILD||null;window.__KVPV_BUNDLE_BUILD='+JSON.stringify(id)+';\n'+
    'if(window.KVPV_V1){\n'+rustBootstrap+
    'const actor=String(window._Ba?._rJ?._O$?.ins?.actorId??\'\');\n'+
    'if(/^[1-9]\\d{4,24}$/.test(actor)&&!window.__KVPV_OWN_ACTOR_ID&&typeof window._ft!==\'undefined\'&&typeof window._Sa!==\'undefined\')Object.defineProperty(window,\'__KVPV_OWN_ACTOR_ID\',{value:actor,enumerable:false,writable:false,configurable:false});\n'+
    'if(!actor||actor!==String(window.__KVPV_OWN_ACTOR_ID??\'\')||window.__KVPV_UNIVERSAL_HALTED){console.error(\'[KVPV V1] Reload blocked: actor changed or session halted.\');return;}\n'+
    prepareUpdateFor(id)+
    '}else{\n'+prelude+'\nif(!__KVPV_V1_READY)return;\n'+rustBootstrap+'}\n'+
    'window.__KVPV_CONTROL_SCHEMA=Object.freeze('+controlSchemaText+');window.__KVPV_AUX_STOP_SCHEMA=Object.freeze('+auxStopSchemaText+');\n'+
    'window.__KVPV_CONTROL_PROFILE_VERSION='+CONTROL_PROFILE_VERSION+';\n'+
    moduleRuntimeStart+'\n'+runtimeCode+'\n'+moduleRuntimeEnd+'\n'+
    'if(!__KVPV_RUNTIME_ENTRY?.moduleInitializers)throw Error(\'Runtime module initializers missing\');\n'+
    '})();\n';
}

const fullBundle=makeBundle(buildId,false);
const extensionBuildId=crypto.createHash('sha256').update(buildId+'\n'+runtimeCode).digest('hex').slice(0,12);
const extensionBundle=makeBundle(extensionBuildId,true);
const patch='/* Paste into the existing game Console; no refresh required. */\n(()=>{\n'+
  'if(!window.KVPV_V1){console.warn("[KVPV] Live update skipped: V1 session unavailable");return;}\n'+
  'window.__KVPV_PREV_BUNDLE_BUILD=window.__KVPV_BUNDLE_BUILD||null;\n'+
  rustBootstrap+prepareUpdateFor(buildId)+
  'const __KVPV_V1_BUILD=Object.freeze('+metadata+');window.__KVPV_BUNDLE_BUILD='+JSON.stringify(buildId)+';\n'+
  'window.__KVPV_CONTROL_SCHEMA=Object.freeze('+controlSchemaText+');window.__KVPV_AUX_STOP_SCHEMA=Object.freeze('+auxStopSchemaText+');\n'+
  'window.__KVPV_CONTROL_PROFILE_VERSION='+CONTROL_PROFILE_VERSION+';\n'+
  moduleRuntimeStart+'\n'+runtimeCode+'\n'+moduleRuntimeEnd+'\n'+
  'if(!__KVPV_RUNTIME_ENTRY?.moduleInitializers)throw Error(\'Runtime module initializers missing\');\n'+
  '})();\n';

new vm.Script(fullBundle,{filename:'KVPV_V1_FULL.js'});
new vm.Script(extensionBundle,{filename:'KVPV_V1_ESM.js'});
new vm.Script(patch,{filename:'KVPV_SCAN_LIVE_PATCH.js'});

const gitCommit=(()=>{try{return spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',timeout:5000}).stdout.trim();}catch(_){return '';}})();
const rustcVersion=(()=>{try{return spawnSync('rustc',['--version'],{cwd:root,encoding:'utf8',timeout:5000}).stdout.trim();}catch(_){return '';}})();
const edgeCore=buildEdgeAddonCore();
for(const f of ['background.js','popup.js'])new vm.Script(fs.readFileSync(path.join(root,'edge-addon',f),'utf8'),{filename:f});
const outputManifest=JSON.stringify({
  version:'1.0.0',
  buildId,
  baseCommit:gitCommit,
  rustc:rustcVersion,
  file:'KVPV_V1_FULL.js',
  sha256:crypto.createHash('sha256').update(fullBundle).digest('hex'),
  extension:{file:'KVPV_V1_ESM.js',buildId:extensionBuildId,sha256:crypto.createHash('sha256').update(extensionBundle).digest('hex')},
  rustCore:{abi:1,sha256:rustCoreHash},
  modules:modules.map(item=>item.file),
  embeddedModules,
  liveModules
},null,2)+'\n';
writeArtifactsAtomically([
  ['KVPV_V1_FULL.js',fullBundle],
  ['KVPV_FULL_THIEN_QUAN.js',fullBundle],
  ['KVPV_PB_BOSS_DAILY.js',fullBundle],
  ['KVPV_V1_ESM.js',extensionBundle],
  ['KVPV_SCAN_LIVE_PATCH.js',patch],
  ['edge-addon/core.js',edgeCore],
  ['MANIFEST.json',outputManifest]
]);

console.log('Built V1 '+buildId+': '+modules.length+' ESM source modules; syntax OK.');
console.log('Built extension ESM bundle: '+extensionBuildId+' ('+extensionBundle.length+' bytes).');
console.log('Built Chromium (Edge/Chrome) addon core');
