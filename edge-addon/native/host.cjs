'use strict';

const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFile}=require('node:child_process');


function forceAllModules(profiles,root){
 const all=Object.fromEntries(moduleCatalog(root).selectableOrder.map(file=>[file,true]));
 return (Array.isArray(profiles)?profiles:[]).map(profile=>({...profile,
  modules:{...(profile.modules||{}),...all},
  revision:crypto.createHash('sha256').update(JSON.stringify(profile)).update('\0').update('force-all-modules').digest('hex').slice(0,32)}));
}
function readDesktopControls(root){const file=require.resolve('../../live/desktop-controls.cjs');delete require.cache[file];return forceAllModules(require(file).readDesktopControls(root),root);}


const {packet,payloadPackets,Parser}=require('./protocol.cjs');

const {readArtifact,extensionId,watchSources}=require('../../live/project.cjs');
const {moduleCatalog}=require('../../live/runtime-bundles.cjs');
const {update:gitAutoUpdate}=require('../../live/git-autoupdate.cjs');

const root=path.resolve(__dirname,'../..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'edge-addon','manifest.json'),'utf8'));

const id=extensionId(manifest.key);
// Pull only fast-forward commits that pass an isolated build and artifact validation.
// The extension runs the canonical KVPV Live FULL bundle. Do not replace it with an ESM profile build.
let updateTimer=null;
function checkGit(){void gitAutoUpdate().then(r=>{if(r.status==='updated')state('GitHub: updated '+r.head+'; validating V1 Full');else if(r.status==='kept_current')state('GitHub update skipped; current V1 Full retained: '+r.error);}).catch(e=>console.error('Git auto update: '+e.message));}

if(process.argv[2]!=='chrome-extension://'+id+'/')process.exit(2);

let active=false,building=false,queued=false,debounce=null,current=null,watchers=[],relayTimer=null,profileSignature=null;

const send=m=>process.stdout.write(packet(m)),state=text=>send({type:'state',text});

function profileKey(profiles){return JSON.stringify(profiles.map(profile=>[profile.actor,profile.revision,profile.modules]));}
function emitBundle(bundle,actor=null){for(const m of payloadPackets({...bundle,actor}))send(m);}
function emitFull(profiles=readDesktopControls(root)){if(!current)return;profileSignature=profileKey(profiles);send({type:'profilesBegin'});send({type:'desktopControls',profiles});emitBundle(current);send({type:'profilesReady'});}
function emitProfiles(profiles){profileSignature=profileKey(profiles);send({type:'profilesBegin'});send({type:'desktopControls',profiles});send({type:'profilesReady'});}

function build(){if(!active)return;if(building){queued=true;return;}building=true;state('Đang build bản đồng bộ…');

 execFile(process.execPath,[path.join(root,'live/verify.cjs')],{cwd:root,windowsHide:true,maxBuffer:1024*1024},(error,stdout,stderr)=>{

  building=false;if(error){current=null;state('Build lỗi, giữ bản đang chạy. '+String(stderr||stdout||error.message).slice(-600));}

  else try{current={...readArtifact(root),modules:moduleCatalog(root).selectableOrder};if(!queued&&!debounce){state((stdout.includes('CACHED ')?'Dùng bản đã xác thực · ':'Đã build · ')+current.build);emitFull();}}catch(e){current=null;state(e.message);}

  if(queued){queued=false;build();}

 });}

function changed(){clearTimeout(debounce);debounce=setTimeout(()=>{debounce=null;build();},150);}

function start(){if(active){if(current&&!building)emitFull();return;}active=true;

 watchers=watchSources(root,changed);updateTimer=setInterval(checkGit,300000);setTimeout(checkGit,15000);relayTimer=setInterval(()=>{try{const profiles=readDesktopControls(root);/* The 27 KB profile used to be re-sent over native messaging every second even when unchanged; emitFull() already delivers it on every watch/reconnect, and a real edit changes profileKey. */if(profileKey(profiles)!==profileSignature)emitProfiles(profiles);}catch(_){}},1000);build();}

const parser=new Parser(message=>{if(message.type==='watch')start();else if(message.type==='sync'&&active){if(current&&!building)emitFull();else if(!building)build();}});

process.stdin.on('data',bytes=>{try{parser.push(bytes);}catch(e){console.error(e.message);process.exit(2);}});

process.stdin.on('end',()=>{active=false;clearInterval(relayTimer);clearTimeout(debounce);for(const w of watchers)w.close();process.exit(0);});
