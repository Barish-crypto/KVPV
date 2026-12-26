'use strict';

const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process');


function fileStamp(file){try{return fileStampFromStat(fs.statSync(file));}catch(_){return fileStampFromStat(null);}}
let selectableOrderCache=null,selectableKey='';
function selectableModules(root){
 const key=[path.join(root,'esm','manifest.json'),path.join(root,'windows-app','control-schema.json'),
  path.join(root,'live','dashboard-module-schema.json'),path.join(root,'live','desktop-controls.cjs')]
  .map(fileStamp).join('\0');
 if(!selectableOrderCache||key!==selectableKey){selectableOrderCache=moduleCatalog(root).selectableOrder;selectableKey=key;}
 return selectableOrderCache;
}
const {forceAllModules}=require('../../live/module-dashboard.cjs');
let forcedProfilesCache=null,forcedProfilesKey='';
function readDesktopControls(root){
 const file=require.resolve('../../live/desktop-controls.cjs');
 // The relay used to re-require the profile module every second, which threw
 // away its own mtime cache and re-parsed every profile. Keep the pinned call,
 // but only redo it when the profile file or the control module really changed.
 const key=fileStamp(path.join(root,'.kvpv-live','desktop-controls.json'))+'\0'+fileStamp(file);
 if(forcedProfilesCache&&forcedProfilesKey===key)return forcedProfilesCache;
 delete require.cache[file];
 forcedProfilesCache=forceAllModules(require(file).readDesktopControls(root),root);
 forcedProfilesKey=key;
 return forcedProfilesCache;
}


const {packet,payloadPackets,Parser}=require('./protocol.cjs');

const {readArtifact,extensionId,watchSources}=require('../../live/project.cjs');
const {moduleCatalog}=require('../../live/runtime-bundles.cjs');
const {update:gitAutoUpdate}=require('../../live/git-autoupdate.cjs');
const {readSyncState,readAutoOptIn}=require('../../live/update-approval.cjs');
const {EXTENSION_FILES,extensionStampFromContents,buildOpsStatus,appendRecoveryHistory,recoveryStats,recoveryTrend,repairHostManifest,extensionIdFromKey,appendMsHistory,registryRepairDecision,nodePathDecision,opsHealthSummary,profileKey,fileStampFromStat,plannerLiveDecision,appendPlannerHistory}=require('../../live/ops-state.cjs');
const {appendConsoleEntries}=require('../../live/console-log.cjs');

const root=path.resolve(__dirname,'../..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'edge-addon','manifest.json'),'utf8').replace(/^\uFEFF/, ''));

const id=extensionId(manifest.key);
// Pull only fast-forward commits the user approved (live/update-approval.cjs)
// that then pass an isolated build and artifact validation.
// The extension runs the canonical KVPV Live FULL bundle. Do not replace it with an ESM profile build.
let updateTimer=null,lastProfiles=null;
let lastPendingHead='';
let lastSyncSignature='';
function diskBuild(){try{return String(JSON.parse(fs.readFileSync(path.join(root,'MANIFEST.json'),'utf8').replace(/^\uFEFF/, '')).buildId||'');}catch(_){return '';}}
function headCommit(){try{const head=fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim();const ref=head.match(/^ref:\s*(.+)$/);if(!ref)return /^[0-9a-f]{40}$/i.test(head)?head.slice(0,12):'';let sha='';try{sha=fs.readFileSync(path.join(root,'.git',ref[1].trim()),'utf8').trim();}catch(_){
   const packed=fs.readFileSync(path.join(root,'.git','packed-refs'),'utf8');
   const line=packed.split('\n').find(l=>l.endsWith(' '+ref[1].trim()));sha=line?line.split(' ')[0]:'';}
  return /^[0-9a-f]{40}$/i.test(sha)?sha.slice(0,12):'';}catch(_){return '';}}
/* Visibility: popup/badge/dashboard must answer "pending? failed? disk build
   vs tab build?" without guessing. Sent on start and whenever it changes. */
const ancestorCache=new Map();
function isAncestorOfHead(sha){
  // Relay polls every 3s; spawning git each time while a pending/failed
  // record exists is pure waste. The answer only changes when HEAD moves.
  const key=sha+'@'+headCommit();
  if(ancestorCache.has(key))return ancestorCache.get(key);
  let result=false;
  try{require('node:child_process').execFileSync('git',['merge-base','--is-ancestor',sha,'HEAD'],{cwd:root,timeout:5000,stdio:'ignore'});result=true;}catch(_){}
  if(ancestorCache.size>32)ancestorCache.clear();
  ancestorCache.set(key,result);return result;
}
let lastExtensionStamp='',lastGitCheck=null;
function extensionStamp(){
  try{return extensionStampFromContents(EXTENSION_FILES.map(name=>({name,content:fs.readFileSync(path.join(root,name),'utf8')})));}
  catch(_){return '';}
}
function emitExtensionStamp(force=false){
  const stamp=extensionStamp();
  if(!stamp||(!force&&stamp===lastExtensionStamp))return;
  lastExtensionStamp=stamp;
  // Background adopts the first stamp it sees, reloads once when the disk
  // code changes under it, and defers while a FULL sync is in flight.
  send({type:'extensionReload',stamp});
}
let recoveryHistory=[],updateCycleMs=null,updateCycleStartAt=0,updateCycleHistory=[],hostBootMs=null,hostStartAt=0,hostBootHistory=[],plannerMetrics=null,plannerHistory=[],opsWriteFailures=0;
try{const prevOps=JSON.parse(fs.readFileSync(path.join(root,'.kvpv-live','ops-status.json'),'utf8').replace(/^\uFEFF/, ''));recoveryHistory=prevOps.recoveryHistory||[];updateCycleHistory=prevOps.updateCycleHistory||[];updateCycleMs=prevOps.updateCycleMs??null;hostBootHistory=prevOps.hostBootHistory||[];plannerMetrics=prevOps.planner||null;plannerHistory=prevOps.plannerHistory||[];}catch(_){}
function writeOpsStatus(){
  try{
    const sync=readSyncState(root);
    const status=buildOpsStatus({at:Date.now(),diskBuild:diskBuild(),commit:headCommit(),
      pending:sync.pending,failed:sync.failed,autoOptIn:readAutoOptIn(root),
      extensionStamp:lastExtensionStamp||extensionStamp(),lastGitCheck,hostPid:process.pid,recoveryHistory,updateCycleMs,updateCycleHistory,hostBootMs,hostBootHistory,planner:plannerMetrics,plannerHistory});
    fs.mkdirSync(path.join(root,'.kvpv-live'),{recursive:true});
    const opsFile=path.join(root,'.kvpv-live','ops-status.json');
    fs.writeFileSync(opsFile+'.tmp',JSON.stringify(status,null,2)+'\n');
    fs.renameSync(opsFile+'.tmp',opsFile);
  }catch(_){opsWriteFailures++;}
}
function emitSyncState(force=false){
  const sync=readSyncState(root);
  // Manual pull can move HEAD past a quarantined/pending commit; that stale
  // state must not keep blocking the popup forever.
  if(sync.failed&&isAncestorOfHead(sync.failed.sha)){try{fs.unlinkSync(path.join(root,'.kvpv-live','failed-update.json'));}catch(_){}sync.failed=null;}
  if(sync.pending&&isAncestorOfHead(sync.pending.sha)){try{fs.unlinkSync(path.join(root,'.kvpv-live','pending-update.json'));}catch(_){}sync.pending=null;}
  const message={type:'syncState',diskBuild:diskBuild(),commit:headCommit(),
    pending:sync.pending?{sha:sync.pending.sha.slice(0,12),at:sync.pending.at}:null,
    failed:sync.failed?{sha:sync.failed.sha.slice(0,12),reason:sync.failed.reason,failures:sync.failed.failures,at:sync.failed.at}:null,
    autoOptIn:readAutoOptIn(root),extensionStamp:lastExtensionStamp||extensionStamp(),
    lastGitCheck:lastGitCheck?{status:lastGitCheck.status,at:lastGitCheck.at}:null,
    recoveryStats:recoveryStats(recoveryHistory),recoveryTrend:recoveryTrend(recoveryHistory,{now:Date.now()}),hostBootMs,updateCycleMs,planner:plannerMetrics,opsHealth:opsHealthSummary({autoOptIn:readAutoOptIn(root),hostBootMs,updateCycleMs,recoveryHistory,planner:plannerMetrics,plannerHistory,failed:readSyncState(root).failed,pending:readSyncState(root).pending,now:Date.now(),opsWriteFailures}),opsWriteFailures,};
  const signature=JSON.stringify(message);
  if(!force&&signature===lastSyncSignature)return;
  lastSyncSignature=signature;send(message);writeOpsStatus();
}
let gitRetryTimer=null;
function scheduleGitRetry(ms){if(gitRetryTimer)return;gitRetryTimer=setTimeout(()=>{gitRetryTimer=null;checkGit();},Math.max(1000,Math.min(70000,ms)));if(gitRetryTimer.unref)gitRetryTimer.unref();}
function checkGit(){const startedAt=Date.now();void gitAutoUpdate().then(r=>{lastGitCheck={status:String(r.status||''),at:Date.now()};writeOpsStatus();
  // Near-runtime: don't wait for the next poll tick when the other
  // updater held the lock or a quarantine cooldown is about to end
  // (live 2026-12-26 build pushed 09:48 still not in tab 09:52).
  if(r.status==='busy')scheduleGitRetry(3000);
  else if(r.status==='quarantined'&&r.retryAt)scheduleGitRetry(r.retryAt-Date.now()+250);
  if(r.status==='updated'){updateCycleStartAt=startedAt;lastPendingHead='';state('GitHub: updated '+r.head+'; đang build và nạp bản mới vào tab…');emitSyncState(true);build();}
  else if(r.status==='pending_approval'&&r.head!==lastPendingHead){lastPendingHead=r.head;state('GitHub: commit '+r.head+' đang chờ phê duyệt. Chạy DUYET_CAP_NHAT.bat trong thư mục KVPV để duyệt áp dụng, hoặc đặt KVPV_UPDATE_AUTO=1 nếu muốn tự động hoàn toàn.');emitSyncState(true);}
  else if(r.status==='quarantined'){state('GitHub: commit '+r.head+' đã fail build/verify, quarantine cooldown 60s rồi tự retry. Lý do: '+String(r.error||'').slice(0,300));emitSyncState(true);}
  else if(r.status==='kept_current')state('GitHub update skipped; current V1 Full retained: '+r.error);
  else if(!['current','busy'].includes(r.status))state('GitHub update chưa áp dụng ('+r.status+')'+(r.error?': '+String(r.error).slice(0,300):'')+(Array.isArray(r.files)&&r.files.length?': '+r.files.join(', ').slice(0,300):'')+'; bản đang chạy được giữ nguyên.');
  else emitSyncState();
}).catch(e=>console.error('Git auto update: '+e.message));}

if(process.argv[2]!=='chrome-extension://'+id+'/')process.exit(2);

/* User order: no auto rebuild/reload when sources change. Initial connect and
   explicit `{type:'sync'}` still load/emit the current FULL artifact. */
const AUTO_REBUILD_ON_FILE_CHANGE=false;

let active=false,building=false,lastRelayBuildAt=0,lastRelayDisk=null,queued=false,debounce=null,current=null,watchers=[],relayTimer=null,heartbeatTimer=null,profileSignature=null;

/* Native messaging writes are queued so a 3.7 MB bundle cannot flood the pipe
   in one synchronous burst. Chrome kills the host when stdout stalls, so each
   packet waits for drain before the next one is written. */
let writeQueue=Promise.resolve();
function send(m){
 let body;try{body=packet(m);}catch(error){console.error(error.message);process.exit(2);}
 writeQueue=writeQueue.then(()=>new Promise(resolve=>{
  if(process.stdout.write(body))return resolve();
  const done=()=>{process.stdout.off('drain',done);process.stdout.off('close',done);resolve();};
  process.stdout.once('drain',done);process.stdout.once('close',done);
 })).catch(()=>{});
 return writeQueue;
}
const state=text=>send({type:'state',text});

function emitBundle(bundle,actor=null){for(const m of payloadPackets({build:bundle.build,commit:bundle.commit||headCommit(),sha256:bundle.sha256,bytes:bundle.bytes,modules:bundle.modules,actor}))send(m);}
function emitFull(profiles=readDesktopControls(root)){if(!current)return;if(hostStartAt&&hostBootMs===null){const bootMs=Date.now()-hostStartAt;if(bootMs<=600000){hostBootMs=bootMs;hostBootHistory=appendMsHistory(hostBootHistory,hostBootMs);}else hostBootMs=0;writeOpsStatus();}profileSignature=profileKey(profiles);send({type:'profilesBegin'});send({type:'desktopControls',profiles});emitBundle(current);send({type:'profilesReady'});}
function emitProfiles(profiles,key=profileKey(profiles)){profileSignature=key;send({type:'profilesBegin'});send({type:'desktopControls',profiles});send({type:'profilesReady'});}

function build(){if(!active)return;if(building){queued=true;return;}building=true;state('Đang build bản đồng bộ…');

 execFile(process.execPath,[path.join(root,'live/verify.cjs')],{cwd:root,windowsHide:true,maxBuffer:1024*1024,timeout:180000,killSignal:'SIGKILL'},(error,stdout,stderr)=>{

  building=false;if(error){state('Build lỗi, giữ bản đang chạy'+(current?' '+current.build:'')+'. '+String(stderr||stdout||error.message).slice(-600));emitSyncState(true);}

  else try{current={...readArtifact(root),commit:headCommit(),modules:selectableModules(root)};if(!queued&&!debounce){state((stdout.includes('CACHED ')?'Dùng bản đã xác thực · ':'Đã build · ')+current.build+(current.commit?' @ '+current.commit:''));emitFull();if(updateCycleStartAt){const cycleMs=Date.now()-updateCycleStartAt;if(cycleMs<=1800000){updateCycleMs=cycleMs;updateCycleHistory=appendMsHistory(updateCycleHistory,updateCycleMs,Date.now(),1800000);}updateCycleStartAt=0;}emitSyncState(true);}}catch(e){state(e.message+' (giữ bản đang chạy'+(current?' '+current.build:'')+')');emitSyncState(true);}

  if(queued){queued=false;build();}

 });}

function changed(){
 if(!AUTO_REBUILD_ON_FILE_CHANGE)return;
 clearTimeout(debounce);debounce=setTimeout(()=>{debounce=null;build();},150);
}

function repairHostManifestFile(){
  // Self-heal allowed_origins drift (e.g. extension key changed): Chrome
  // silently refuses native messaging on mismatch, killing auto-update.
  try{
    const manifestPath=path.join(__dirname,'host-manifest.json');
    const current=JSON.parse(fs.readFileSync(manifestPath,'utf8').replace(/^\uFEFF/, ''));
    const id=extensionIdFromKey(JSON.parse(fs.readFileSync(path.join(root,'edge-addon','manifest.json'),'utf8').replace(/^\uFEFF/, '')).key);
    const {changed,manifest}=repairHostManifest(current,id,path.join(__dirname,'KvpvNativeHost.exe'));
    if(changed){fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');state('Đã tự sửa allowed_origins trong host-manifest');}
  }catch(_){}
}
function repairRegistry(){
  if(process.platform!=='win32')return;
  const expectedPath=path.join(__dirname,'host-manifest.json');
  for(const key of ['HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\com.kvpv.localwatch',
                    'HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\com.kvpv.localwatch']){
    execFile('reg',['query',key,'/ve'],{windowsHide:true,timeout:10000},(error,stdout)=>{
      const match=String(stdout||'').match(/REG_SZ\s+(.+)/);
      const currentValue=match?match[1].trim():'';
      if(registryRepairDecision({currentValue,expectedPath}).action!=='repair')return;
      execFile('reg',['add',key,'/ve','/t','REG_SZ','/d',expectedPath,'/f'],
        {windowsHide:true,timeout:10000},e=>{if(!e)state('Đã tự sửa registry native host: '+key);});
    });
  }
}
function repairNodePath(){
  // Launcher spawns host.cjs via node-path.txt; if that path rots (Node
  // upgraded/moved) the host never starts again. The running host knows
  // a working node: itself. Rewrite only when invalid/missing.
  if(process.platform!=='win32'||!/node\.exe$/i.test(process.execPath))return;
  try{
    const file=path.join(__dirname,'node-path.txt');
    let content='';try{content=fs.readFileSync(file,'utf8');}catch(_){}
    const decision=nodePathDecision(content,content.trim()?fs.existsSync(content.trim()):false);
    if(!decision.ok){fs.writeFileSync(file,process.execPath);state('Đã tự sửa node-path.txt: '+process.execPath);}
  }catch(_){}
}
function cleanStaleTmp(){try{for(const f of fs.readdirSync(path.join(root,'.kvpv-live'))){if(f.endsWith('.tmp'))try{fs.unlinkSync(path.join(root,'.kvpv-live',f));}catch(_){}}}catch(_){}}
function start(){cleanStaleTmp();if(active){if(current&&!building)emitFull();return;}active=true;hostStartAt=Date.now();hostBootMs=null;repairHostManifestFile();repairRegistry();repairNodePath();

 watchers=AUTO_REBUILD_ON_FILE_CHANGE?watchSources(root,changed):[];
 updateTimer=setInterval(checkGit,10000);setTimeout(checkGit,2000); // near-runtime: Abigail 2026-12-25 thao tác gần như phải là runtime
 relayTimer=setInterval(()=>{try{
  /* Path A (git-sync poller) merges+builds on disk without telling the host.
     Poll the disk MANIFEST: a new disk build must reach the running tab. */
  emitExtensionStamp();
  const disk=diskBuild();
  // Build-failure backoff: retrying a failing build every 3s spawned
  // verify forever and ate CPU. Same disk build retries at most 1/min;
  // a changed disk build retries immediately. Backoff 60s->30s:
  const relayDue=Date.now()-lastRelayBuildAt>=30000||disk!==lastRelayDisk;
  if(disk&&current&&disk!==current.build&&!building&&relayDue){lastRelayBuildAt=Date.now();lastRelayDisk=disk;state('Phát hiện bản mới trên đĩa '+disk+'; đang nạp vào tab…');build();}
  else if(!current&&!building&&relayDue){lastRelayBuildAt=Date.now();lastRelayDisk=disk;build();}
  emitSyncState();
 }catch(_){}
 try{const profiles=readDesktopControls(root);if(profiles!==lastProfiles){lastProfiles=profiles;const key=profileKey(profiles);/* The 27 KB profile used to be re-sent over native messaging every second even when unchanged; emitFull() already delivers it on every watch/reconnect, and a real edit changes profileKey. */if(key!==profileSignature)emitProfiles(profiles,key);}}catch(_){}},3000);
 heartbeatTimer=setInterval(()=>send({type:'heartbeat',at:Date.now()}),30000);emitSyncState(true);emitExtensionStamp(true);writeOpsStatus();build();}

const parser=new Parser(message=>{if(message.type==='consoleLog'){try{appendConsoleEntries(root,message.entries);}catch(_){}}
 else if(message.type==='watch')start();
 else if(message.type==='recovery'){recoveryHistory=appendRecoveryHistory(recoveryHistory,message);writeOpsStatus();}
 else if(message.type==='planner'){const next=message.planner||null;if(next&&plannerMetrics&&next.actor&&plannerMetrics.actor&&next.actor!==plannerMetrics.actor)plannerHistory=[];plannerMetrics=next?{...next,at:Date.now()}:null;plannerHistory=appendPlannerHistory(plannerHistory,{at:Date.now(),enable:plannerMetrics?plannerLiveDecision({...plannerMetrics,quarantined:!!readSyncState(root).failed}).enable:false});writeOpsStatus();}
 else if(message.type==='sync'&&active){const disk=diskBuild();if(current&&!building&&(!disk||disk===current.build))emitFull();else if(!building)build();emitSyncState(true);}});

process.stdin.on('data',bytes=>{try{parser.push(bytes);}catch(e){console.error(e.message);process.exit(2);}});

process.stdin.on('end',()=>{active=false;clearInterval(relayTimer);clearInterval(heartbeatTimer);clearTimeout(debounce);for(const w of watchers)w.close();process.exit(0);});
