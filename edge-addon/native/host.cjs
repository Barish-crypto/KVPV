'use strict';

const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process');


function fileStamp(file){try{const s=fs.statSync(file);return s.mtimeMs+'\0'+s.size+'\0'+s.ino;}catch(_){return 'missing';}}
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

const root=path.resolve(__dirname,'../..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'edge-addon','manifest.json'),'utf8'));

const id=extensionId(manifest.key);
// Pull only fast-forward commits the user approved (live/update-approval.cjs)
// that then pass an isolated build and artifact validation.
// The extension runs the canonical KVPV Live FULL bundle. Do not replace it with an ESM profile build.
let updateTimer=null;
let lastPendingHead='';
function checkGit(){void gitAutoUpdate().then(r=>{if(r.status==='updated'){lastPendingHead='';state('GitHub: updated '+r.head+'; validating V1 Full');}else if(r.status==='pending_approval'&&r.head!==lastPendingHead){lastPendingHead=r.head;state('GitHub: commit '+r.head+' đang chờ phê duyệt. Chạy DUYET_CAP_NHAT.bat trong thư mục KVPV để duyệt áp dụng, hoặc đặt KVPV_UPDATE_AUTO=1 nếu muốn tự động hoàn toàn.');}else if(r.status==='kept_current')state('GitHub update skipped; current V1 Full retained: '+r.error);}).catch(e=>console.error('Git auto update: '+e.message));}

if(process.argv[2]!=='chrome-extension://'+id+'/')process.exit(2);

/* User order: no auto rebuild/reload when sources change. Initial connect and
   explicit `{type:'sync'}` still load/emit the current FULL artifact. */
const AUTO_REBUILD_ON_FILE_CHANGE=false;

let active=false,building=false,queued=false,debounce=null,current=null,watchers=[],relayTimer=null,heartbeatTimer=null,profileSignature=null;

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

function profileKey(profiles){return JSON.stringify(profiles.map(profile=>[profile.actor,profile.revision,profile.modules]));}
function emitBundle(bundle,actor=null){for(const m of payloadPackets({build:bundle.build,sha256:bundle.sha256,bytes:bundle.bytes,modules:bundle.modules,actor}))send(m);}
function emitFull(profiles=readDesktopControls(root)){if(!current)return;profileSignature=profileKey(profiles);send({type:'profilesBegin'});send({type:'desktopControls',profiles});emitBundle(current);send({type:'profilesReady'});}
function emitProfiles(profiles,key=profileKey(profiles)){profileSignature=key;send({type:'profilesBegin'});send({type:'desktopControls',profiles});send({type:'profilesReady'});}

function build(){if(!active)return;if(building){queued=true;return;}building=true;state('Đang build bản đồng bộ…');

 execFile(process.execPath,[path.join(root,'live/verify.cjs')],{cwd:root,windowsHide:true,maxBuffer:1024*1024},(error,stdout,stderr)=>{

  building=false;if(error){current=null;state('Build lỗi, giữ bản đang chạy. '+String(stderr||stdout||error.message).slice(-600));}

  else try{current={...readArtifact(root),modules:selectableModules(root)};if(!queued&&!debounce){state((stdout.includes('CACHED ')?'Dùng bản đã xác thực · ':'Đã build · ')+current.build);emitFull();}}catch(e){current=null;state(e.message);}

  if(queued){queued=false;build();}

 });}

function changed(){
 if(!AUTO_REBUILD_ON_FILE_CHANGE)return;
 clearTimeout(debounce);debounce=setTimeout(()=>{debounce=null;build();},150);
}

function start(){if(active){if(current&&!building)emitFull();return;}active=true;

 watchers=AUTO_REBUILD_ON_FILE_CHANGE?watchSources(root,changed):[];
 updateTimer=setInterval(checkGit,300000);setTimeout(checkGit,15000);relayTimer=setInterval(()=>{try{const profiles=readDesktopControls(root),key=profileKey(profiles);/* The 27 KB profile used to be re-sent over native messaging every second even when unchanged; emitFull() already delivers it on every watch/reconnect, and a real edit changes profileKey. */if(key!==profileSignature)emitProfiles(profiles,key);}catch(_){}},1000);
 heartbeatTimer=setInterval(()=>send({type:'heartbeat',at:Date.now()}),30000);build();}

const parser=new Parser(message=>{if(message.type==='watch')start();else if(message.type==='sync'&&active){if(current&&!building)emitFull();else if(!building)build();}});

process.stdin.on('data',bytes=>{try{parser.push(bytes);}catch(e){console.error(e.message);process.exit(2);}});

process.stdin.on('end',()=>{active=false;clearInterval(relayTimer);clearInterval(heartbeatTimer);clearTimeout(debounce);for(const w of watchers)w.close();process.exit(0);});
