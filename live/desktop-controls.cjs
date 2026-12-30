
 

'use strict';const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

const CONTROL_PROFILE_VERSION=10;

// The native host re-reads the profile once a second just to compare a stamp.
// Cache the validated projection by file identity; writeModuleControls() drops
// the entry right after the atomic rename, so a real edit is still seen at once.
const controlProfileCache=new Map();
function controlCacheKey(file,stat){return file+'\0'+stat.mtimeMs+'\0'+stat.size+'\0'+stat.ino;}
function invalidateControlCache(root){controlProfileCache.clear();} // cache keys carry mtime/size/ino; deleting by bare path never hit

const baseSchema={
 ...require('../windows-app/control-schema.json'),
 ...require('./dashboard-module-schema.json')
};
const esmManifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../esm/manifest.json'),'utf8').replace(/^\uFEFF/, ''));
const lifecycleSchema=Object.fromEntries(esmManifest.modules.flatMap(module=>{
 const functions=new Set(module.functions||[]);
 const apis=(module.apis||[]).filter(api=>
  functions.has(`call_${api}_stop`)&&
  !['KVPV_DESKTOP_CONTROL','KVPV_CHECK','KVPV_V1'].includes(api));
 return apis.length?[ [module.name,apis] ]:[];
}));
const schema={...lifecycleSchema};
// Stop-only auxiliary APIs: auto-started sub-APIs with real stop() but no
// call_<api>_stop wrapper, so they never entered the lifecycle schema and
// their timers survived toggling the owning file off. They must NOT join
// the main schema: the desktop ON loop would call start() on actor-gated /
// manual-only APIs and stick the module pending on clones. 72 stops these
// alongside schema APIs and never starts them.
const auxStopSchema={
 '19-account-features.js':['KVPV_FAST927','KVPV_QUEST929','KVPV_RUNES930','KVPV_RUNE_INLAY931','KVPV_STAR_REWARD932','KVPV_BEAUTY933','KVPV_ESCORT934'],
 '31-map-task-radar.js':['KVPV_MAP_TASK_ROUTER'],
 '42-world-eye.js':['KVPV_MAP_HOOK'],
};
// Single lifecycle owner per shared global: stub/standby files must not stop
// the real owner's API when toggled off (ADVENTURE=01, DAILY/HITRUN_AUTO=04).
for(const [file,api] of [['49-adventure.js','KVPV_ADVENTURE'],['03-daily-core.js','KVPV_DAILY']]){
 if(Array.isArray(schema[file])){schema[file]=schema[file].filter(name=>name!==api);if(!schema[file].length)delete schema[file];}
 else if(schema[file]===api)delete schema[file];
}
for(const [file,value]of Object.entries(baseSchema)){
 const names=[...(Array.isArray(schema[file])?schema[file]:schema[file]?[schema[file]]:[]),
  ...(Array.isArray(value)?value:[value])];
 const unique=[...new Set(names)];
 schema[file]=unique.length===1?unique[0]:unique;
}

for(const [file,api] of [['49-adventure.js','KVPV_ADVENTURE'],['03-daily-core.js','KVPV_DAILY']]){
 if(Array.isArray(schema[file])){schema[file]=schema[file].filter(name=>name!==api);if(!schema[file].length)delete schema[file];}
 else if(schema[file]===api)delete schema[file];
}
function validRedDotControls(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||
  !Object.keys(value).every(key=>key==='groups'||key==='ids')||
  !value.groups||typeof value.groups!=='object'||Array.isArray(value.groups)||
  !value.ids||typeof value.ids!=='object'||Array.isArray(value.ids))return false;
 const groups=Object.entries(value.groups),ids=Object.entries(value.ids);
 return groups.length<=128&&ids.length<=256&&
  groups.every(([key,on])=>typeof key==='string'&&key.length>0&&key.length<=80&&!/[\u0000-\u001f]/.test(key)&&typeof on==='boolean')&&
  ids.every(([id,on])=>/^\d{1,5}$/.test(id)&&typeof on==='boolean');
}

function validHolyProcTagControls(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const keys=['enabled','cooldownMs','timeoutMs','minGoal','step','request'],entries=Object.entries(value);
 if(entries.length===0||entries.some(([key])=>!keys.includes(key)))return false;
 if(value.enabled===undefined||typeof value.enabled!=='boolean')return false;
 if(value.request!==undefined&&typeof value.request!=='boolean')return false;
 for(const [key,min,max] of [['cooldownMs',1000,300000],['timeoutMs',1000,60000],['minGoal',30,500],['step',10,200]])
  if(value[key]!==undefined&&(!Number.isSafeInteger(value[key])||value[key]<min||value[key]>max))return false;
 return true;
}

function validComboPolicyControls(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const keys=['source','strictChain','chainTimeoutMs','chainMaxMisses','chainBackoffMs','holyProcTag'],entries=Object.entries(value);
 if(entries.length===0||entries.some(([key])=>!keys.includes(key)))return false;
 if(value.source!==undefined&&!['native','custom'].includes(value.source))return false;
 if(value.strictChain!==undefined&&typeof value.strictChain!=='boolean')return false;
 if(value.holyProcTag!==undefined&&!validHolyProcTagControls(value.holyProcTag))return false;
 for(const [key,min,max] of [['chainTimeoutMs',100,3000],['chainMaxMisses',1,5],['chainBackoffMs',100,10000]])
  if(value[key]!==undefined&&(!Number.isSafeInteger(value[key])||value[key]<min||value[key]>max))return false;
 return true;
}

function validSelfInvincibilityControls(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const keys=['enabled','mode','hpPct','cooldownMs','skills'],entries=Object.entries(value);
 if(entries.length===0||entries.some(([key])=>!keys.includes(key)))return false;
 if(value.enabled===undefined||typeof value.enabled!=='boolean')return false;
 if(value.mode!==undefined&&!['low_hp','manual'].includes(value.mode))return false;
 if(value.hpPct!==undefined&&(!Number.isFinite(Number(value.hpPct))||Number(value.hpPct)<1||Number(value.hpPct)>100))return false;
 if(value.cooldownMs!==undefined&&(!Number.isSafeInteger(value.cooldownMs)||value.cooldownMs<1000||value.cooldownMs>120000))return false;
 if(value.skills!==undefined){
  const allowed=[9152,7708,7703];
  if(!Array.isArray(value.skills)||value.skills.length===0||value.skills.length>allowed.length||
     value.skills.some(id=>!allowed.includes(Number(id))))return false;
 }
 return true;
}

function profileValidationIssue(p){

 if(p?.combatProfiles!==undefined){const validator=require.resolve('./combat-profiles.cjs');delete require.cache[validator];if(!require(validator).validCombatProfiles(p.combatProfiles))return 'invalid combatProfiles';}

 if(p?.comboPolicy!==undefined&&!validComboPolicyControls(p.comboPolicy))return 'invalid comboPolicy';

 if(p?.selfInvincibility!==undefined&&!validSelfInvincibilityControls(p.selfInvincibility))return 'invalid selfInvincibility';

 if(p?.roadMinCastMs!==undefined&&(!Number.isSafeInteger(p.roadMinCastMs)||p.roadMinCastMs<0||p.roadMinCastMs>5000))return 'invalid roadMinCastMs';

 if(p?.roadCombatMode!==undefined&&!['native','basic8001'].includes(p.roadCombatMode))return 'invalid roadCombatMode';
 if(p?.towerBasicOnly!==undefined&&typeof p.towerBasicOnly!=='boolean')return 'invalid towerBasicOnly';
 if(p?.companionRole!==undefined&&!['main','clone'].includes(p.companionRole))return 'invalid companionRole';

 if(!p||typeof p!=='object'||Array.isArray(p))return 'profile is not an object';
 if(!/^[a-f0-9]{32}$/.test(p.revision))return 'invalid revision';

 if(p.distance!==undefined&&(!Number.isFinite(p.distance)||p.distance<281||p.distance>600))return 'invalid distance';

 if(p.animationSpeed!==undefined&&![1,9,99,99999].includes(p.animationSpeed))return 'invalid animationSpeed';

 if(p.stageAuto!==undefined&&typeof p.stageAuto!=='boolean')return 'invalid stageAuto';
 if(p.dailyEnabled!==undefined&&p.dailyEnabled!==true)return 'invalid dailyEnabled';
 if(p.scopeLock!==undefined&&!['ALL','THIEN_QUAN'].includes(p.scopeLock))return 'invalid scopeLock';

 if(p.modules!==undefined&&(!p.modules||typeof p.modules!=='object'||Array.isArray(p.modules)||Object.entries(p.modules).some(([k,v])=>!Object.hasOwn(schema,k)||typeof v!=='boolean')))return 'invalid modules';
 if(p.redDots!==undefined&&!validRedDotControls(p.redDots))return 'invalid redDots';

 return null;
}

function validateProfile(p){
 if(profileValidationIssue(p))return null;
 return {revision:p.revision,...(p.modules?{modules:{...p.modules}}:{}),...(p.redDots?{redDots:{groups:{...p.redDots.groups},ids:{...p.redDots.ids}}}:{}),...(p.comboPolicy?{comboPolicy:{...p.comboPolicy}}:{}),...(p.selfInvincibility?{selfInvincibility:{...p.selfInvincibility}}:{}),...Object.fromEntries(['distance','animationSpeed','stageAuto','dailyEnabled','roadCombatMode','towerBasicOnly','roadMinCastMs','companionRole','combatProfiles','scopeLock'].filter(k=>p[k]!==undefined).map(k=>[k,p[k]]))};
}

function readControlDocument(root,preserveInvalid=false){
 const dir=path.join(root,'.kvpv-live'),file=path.join(dir,'desktop-controls.json');
 try{const dirStat=fs.lstatSync(dir);if(!dirStat.isDirectory()||dirStat.isSymbolicLink())throw Error('Desktop controls directory must be a regular directory');}
 catch(error){if(error.code==='ENOENT')return {schema:1,actors:{}};throw error;}
 let stat;try{stat=fs.lstatSync(file);}catch(error){if(error.code==='ENOENT')return {schema:1,actors:{}};throw error;}
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size>32768)throw Error('Desktop controls file is not a regular file or exceeds 32 KB');
 const doc=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/, ''));
 if(doc?.schema!==1||!doc.actors||typeof doc.actors!=='object'||Array.isArray(doc.actors)||Object.keys(doc.actors).length>8)throw Error('Desktop controls file has an invalid schema');
 for(const [actor,profile]of Object.entries(doc.actors)){
  // Deleted modules (04-engine, 09-boss-unified, 91-free-tq-rewards...) linger
  // in old profiles and fail `invalid modules`, making readDesktopControls()
  // drop every actor so the dashboard "Bật tất cả" preset cannot work. Prune
  // unknown keys on both read and write paths; never invent missing keys.
  if(profile&&profile.modules&&typeof profile.modules==='object'&&!Array.isArray(profile.modules)){
   const clean={};
   for(const [k,v]of Object.entries(profile.modules))if(Object.hasOwn(schema,k)&&typeof v==='boolean')clean[k]=v;
   profile.modules=clean;
  }
  if(preserveInvalid)continue; // write path must not silently drop profiles it cannot validate
  if(!/^[1-9]\d{4,24}$/.test(actor)){delete doc.actors[actor];continue;} // partial invalid: keep valid actors
  if(profileValidationIssue(profile))delete doc.actors[actor];
 }
 return doc;
}

function readDesktopControls(root){
 const file=path.join(root,'.kvpv-live','desktop-controls.json');
 let stat;try{stat=fs.lstatSync(file);}catch(_){controlProfileCache.delete(file);return [];}
 const key=controlCacheKey(file,stat),cached=controlProfileCache.get(key);
 if(cached)return JSON.parse(JSON.stringify(cached));
 try{
  const doc=readControlDocument(root);
  const profiles=Object.entries(doc.actors).slice(0,8).map(([actor,profile])=>({actor,...validateProfile(profile)}));
  controlProfileCache.clear();controlProfileCache.set(key,profiles);
  return JSON.parse(JSON.stringify(profiles));
 }catch(_){controlProfileCache.delete(key);return [];}
}

function writeModuleControls(root,actor,modules,redDots,comboPolicy,selfInvincibility,scopeLock){
 if(typeof actor!=='string'||!/^[1-9]\d{4,24}$/.test(actor))throw Error('Invalid character reference');
 if(!modules||typeof modules!=='object'||Array.isArray(modules)||Object.keys(modules).length>Object.keys(schema).length||
  Object.entries(modules).some(([file,on])=>!Object.hasOwn(schema,file)||typeof on!=='boolean'))throw Error('Invalid module selection');
 if(redDots!==undefined&&!validRedDotControls(redDots))throw Error('Invalid red-dot selection');
 if(comboPolicy!==undefined&&!validComboPolicyControls(comboPolicy))throw Error('Invalid combo policy');
 if(selfInvincibility!==undefined&&!validSelfInvincibilityControls(selfInvincibility))throw Error('Invalid self-invincibility policy');
 if(scopeLock!==undefined&&!['ALL','THIEN_QUAN'].includes(scopeLock))throw Error('Invalid scope lock');

 const dir=path.join(root,'.kvpv-live'),file=path.join(dir,'desktop-controls.json');
 fs.mkdirSync(dir,{recursive:true});
 const lockFile=file+'.lock';let lockFd=null;
 for(let i=0;i<50&&lockFd===null;i++){try{lockFd=fs.openSync(lockFile,'wx');fs.writeFileSync(lockFd,String(process.pid));}
  catch(e){if(e.code!=='EEXIST')throw e;
   try{if(Date.now()-fs.statSync(lockFile).mtimeMs>30000)fs.unlinkSync(lockFile);}catch(_){}
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20);}}
 if(lockFd===null)throw Error('Desktop controls locked by another writer');
 try{return writeModuleControlsLocked(root,actor,modules,redDots,comboPolicy,selfInvincibility,scopeLock);}
 finally{try{fs.closeSync(lockFd);}catch(_){}try{fs.unlinkSync(lockFile);}catch(_){}}
}
function writeModuleControlsLocked(root,actor,modules,redDots,comboPolicy,selfInvincibility,scopeLock){
 const dir=path.join(root,'.kvpv-live'),file=path.join(dir,'desktop-controls.json');
 const dirStat=fs.lstatSync(dir);if(!dirStat.isDirectory()||dirStat.isSymbolicLink())throw Error('Desktop controls directory must be a regular directory');
 const doc=readControlDocument(root,true);
 if(!Object.hasOwn(doc.actors,actor)&&Object.keys(doc.actors).length>=8)throw Error('At most 8 character profiles can be managed');
 const previous=doc.actors[actor]||{};
 const profile={
  ...previous,
  revision:crypto.randomBytes(16).toString('hex'),
  modules:{...(previous.modules||{}),...modules},
  ...(redDots!==undefined?{redDots:{groups:{...redDots.groups},ids:{...redDots.ids}}}:{}),
  ...(comboPolicy!==undefined?{comboPolicy:{...(previous.comboPolicy||{}),...comboPolicy}}:{}),
  ...(selfInvincibility!==undefined?{selfInvincibility:{...(previous.selfInvincibility||{}),...selfInvincibility}}:{}),
  ...(scopeLock!==undefined?{scopeLock}:{})
 };
 if(!validateProfile(profile))throw Error('Module profile failed validation');
 doc.actors[actor]=profile;
 const json=JSON.stringify(doc,null,2);
 if(Buffer.byteLength(json,'utf8')>32768)throw Error('Desktop controls file exceeds 32 KB');
 const temp=file+'.'+process.pid+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';
 try{
  fs.writeFileSync(temp,json+'\n',{encoding:'utf8',mode:0o600});
  fs.renameSync(temp,file);
  invalidateControlCache(root);
 }
 finally{try{fs.unlinkSync(temp);}catch(error){if(error.code!=='ENOENT')throw error;}}
 return {revision:profile.revision,modules:profile.modules,redDots:profile.redDots||null,comboPolicy:profile.comboPolicy||null,selfInvincibility:profile.selfInvincibility||null,companionRole:profile.companionRole||null};
}

module.exports={CONTROL_PROFILE_VERSION,profileValidationIssue,validateProfile,validRedDotControls,validComboPolicyControls,validSelfInvincibilityControls,readDesktopControls,writeModuleControls,readControlDocument,moduleSchema:schema,auxStopSchema};
