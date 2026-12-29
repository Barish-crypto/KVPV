/* ===== KVPV SRC =====
 * Nhận lệnh điều khiển từ máy và nạp đúng bộ module. KVPV_DESKTOP_CONTROL.
 * receive(rows) chỉ nhận profile đúng actor, revision 32 ký tự hex, và schema module đã biết.
 * Khoảng cách 281 đến 600, đường 20 đến 150. Animation chỉ nhận 1, 9, 99, 99999.
 * stageAuto false thì tắt cờ auto ải gốc, không tự start Daily. Chết hoặc đang trong UI người chơi thì chờ.
 * Profile sai thì reason invalid_desktop_profile và không áp.
 *
 * Bundle dở dang: host rebuild ~150 ms sau mỗi lần lưu file, nên receive() bọc
 * try/catch để một lần rebuild giữa chừng không ném lỗi ra frame game.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. withAttr + healthTick
 *   2. Kiểm tra cấu hình (panelExplicit, validCombatProfiles, valid*)
 *   3. Nhả lease + dừng module (releaseLeases, stopEnabledModules, invalidReason)
 *   4. Revision + mainProfileRow
 *   5. receive — nhận lệnh điều khiển
 *   6. selfStopped / modeNeedsRestart
 *   7. tick
 *   8. stop + KVPV_DESKTOP_CONTROL
 */
import {getKVPV_DESKTOP_CONTROL as __getKVPV0,getKVPV_FAR_SCOPE as __getKVPV1,getKVPV_ROAD_CADENCE as __getKVPV2,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV3,getKVPV_V1 as __getKVPV4} from '../api.mjs';
export function call_KVPV_DESKTOP_CONTROL_receive(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["receive"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.receive is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL_sync(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL_stop(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL_scopeProfile(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["scopeProfile"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.scopeProfile is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL_distance(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["distance"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.distance is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL_stageAllowed(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["stageAllowed"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.stageAllowed is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL_status(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DESKTOP_CONTROL__handoff(...args){const target=globalThis["KVPV_DESKTOP_CONTROL"];const fn=globalThis["KVPV_DESKTOP_CONTROL"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_DESKTOP_CONTROL._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
let __esmLocal6;
let __esmLocal7;
let __esmLocal8;
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
let __esmLocal16;
let __esmLocal17;
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_validCombatProfiles_1};
export {__esmLocal2 as local_anonymous_16_144_2};
export {__esmLocal3 as local_anonymous_16_317_3};
export {__esmLocal4 as local_anonymous_16_362_4};
export {__esmLocal5 as local_anonymous_16_478_5};
export {__esmLocal6 as local_scopeProfile_6};
export {__esmLocal7 as local_valid_7};
export {__esmLocal8 as local_anonymous_20_110_8};
export {__esmLocal9 as local_anonymous_26_196_9};
export {__esmLocal10 as local_receive_10};
export {__esmLocal11 as local_anonymous_28_94_11};
export {__esmLocal12 as local_tick_12};
export {__esmLocal13 as local_stop_13};
export {__esmLocal14 as local_distance_14};
export {__esmLocal15 as local_stageAllowed_15};
export {__esmLocal16 as local_status_16};
export {__esmLocal17 as local__handoff_17};
export function initialize(){

 

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,old=__getKVPV0(),previousStatus=old?.status?.(),carry=old?._handoff?.();old?.stop?.();
 // Attribution (lane11 round 5): install/start/restart run inside
 // attribution.with(file) so timers created there capture their owner
 // and native chokepoints name the module instead of native_unknown.
/* ---- [1] withAttr + healthTick ---- */
 const withAttr=(file,reason,fn)=>{const a=W.KVPV_ATTRIBUTION;return a?.with?a.with(file,reason,fn):fn();};
 // Health enrollment (lane11 round 6): registerHealth covered only the
 // 3 self-registering 00-* modules (3/124). Desktop already knows which
 // files are desired-on and how to start them, and timer lastFire
 // (round 5) is the heartbeat -- enroll every on-module that owns a
 // timer, heartbeat it while its timers fire, unregister when off.
 // Restart goes through the same start path; check() re-reads desired
 // state so manual/profile-off is never resurrected.
 const healthEnrolled=new Set();
 function healthTick(){
  const bm=W.KVPV_BOT_MANAGER;if(!bm?.registerHealth)return;
  let tasks=[];try{tasks=W.KVPV_V1?.timers?.status?.()?.tasks??[];}catch(_){}
  const byOwner=new Map();
  const timeoutFire=new Map();
  for(const t of tasks){if(!t.owner)continue;
   if(t.kind==='timeout'){timeoutFire.set(t.owner,Math.max(timeoutFire.get(t.owner)||0,Number(t.lastFireAt||0)));continue;}
   const cur=byOwner.get(t.owner);
   // Lane11 round 20: replacing cur with a newer-firing task dropped
   // the accumulated maxDelay, shrinking staleMs and risking false
   // health restarts for modules with one sparse + one fast timer.
   const maxDelay=Math.max(cur?.maxDelay||0,Number(t.delay||0));
   if(!cur||Number(t.lastFireAt||0)>Number(cur.lastFireAt||0))byOwner.set(t.owner,t);
   byOwner.get(t.owner).maxDelay=maxDelay;}
  for(const file of schemaFiles){
   const on=states.get(file)===true,owned=byOwner.get(file);
   if(!on){if(healthEnrolled.delete(file))bm.unregisterHealth?.(file);continue;}
   if(!owned)continue;
   if(!healthEnrolled.has(file)){
    const names=Array.isArray(schema[file])?schema[file]:[schema[file]];
    if(!names.some(name=>typeof W[name]?.start==='function'))continue;
    const staleMs=Math.max(30000,Math.min(180000,(owned.maxDelay||1000)*3));
    const r=bm.registerHealth({file,staleMs,
     check:()=>states.get(file)===true&&panelExplicit(file)!==false,
     restart:()=>{for(const name of names){if(typeof W[name]?.start==='function')withAttr(file,'health-restart',()=>W[name].start());}}});
    if(r?.ok)healthEnrolled.add(file);
   }
   const lastFire=Math.max(Number(owned.lastFireAt||0),timeoutFire.get(file)||0);
   if(lastFire&&Date.now()-lastFire<30000)bm.heartbeat?.(file);
  }
 }

 if(typeof W.KVPV_MATHAN_SUMMON?.status!=='function')W.KVPV_MATHAN_SUMMON={status(){return {enabled:false,running:false,reason:'Engine chưa vào vòng Ma Thần'};},stop(){return this.status();},start(){return this.status();}};

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),schema=W.__KVPV_CONTROL_SCHEMA??{},schemaFiles=Object.keys(schema),tierOrderCache=new Map(),tierOrder=(files,desc)=>{const cacheKey=desc?'d':'a';if(files===schemaFiles&&tierOrderCache.has(cacheKey))return tierOrderCache.get(cacheKey);let out;try{out=W.KVPV_BOT_MANAGER?.orderByTier?.(files,desc)??files;}catch(_){out=files;}if(files===schemaFiles)tierOrderCache.set(cacheKey,out);return out;},retryablePreviousFailure=String(previousStatus?.lastError||'').includes('Module API unavailable after install:');
 const PROFILE_KEYS=['actor','revision','modules','redDots','distance','animationSpeed','stageAuto','dailyEnabled','roadCombatMode','towerBasicOnly','roadMinCastMs','companionRole','combatProfiles','comboPolicy','selfInvincibility','scopeLock','skillCooldowns','eventDays','outsideVisualSpeed'];

 let desired=carry?.actor===actor?carry.desired:null,applied='',timer=null,continuationTimer=null,reason='waiting_desktop',error='',questFirstDeferred=false,questFirstReason='',questFirstLogAt=0,combatApi=null,redDotsApi=null,redDotsRevision='',comboApi=null,comboRevision='',holyTagAppliedKey='',selfInvApi=null,selfInvRevision='',stageRevision='',failedRetryAt=0,failedRevision=carry?.actor===actor&&!retryablePreviousFailure?carry.failedRevision:'',reloadRequired=false,startErrors=[],pendingModules=[],rejectedProfile='',profileSource='none';

 const targets=new Map(),states=new Map(),stoppedApis=new Map(),installRetryAt=new Map();
 // Manual-off registry (Abigail 2026-12-26: panel UI off is really
 // off, never resurrect). 43's panel writes explicit on/off to
 // localStorage 'kvpv_module_panel_v1' (stamped __manualOffV2);
 // explicit state wins over desktop profile AND always-on here:
 // no start, no rearm, no health-restart for explicit-off, and
 // explicit-on starts even if the profile says off. No explicit
 // entry = old behavior (profile, missing=ON, always-on 08/50).
 let manualOffRaw=null,manualOffState={};
/* ---- [2] Kiểm tra cấu hình (panelExplicit, valid*) ---- */
 function panelExplicit(file){
  try{const raw=W.localStorage?.getItem('kvpv_module_panel_v1')||'{}';
   if(raw!==manualOffRaw){manualOffRaw=raw;
    const parsed=JSON.parse(raw)||{};
    manualOffState=parsed.__manualOffV2===2?parsed:{};}}catch(_){manualOffState={};}
  const base=file.replace(/\.js$/,'');
  const names=Array.isArray(schema[file])?schema[file]:schema[file]?[schema[file]]:[];
  const keys=['FILE_'+base,file,...names];
  if(file==='08-range-evidence.js')keys.push('KVPV_SKILL_PACKAGE_PLAYER');
  if(file==='09-range-keeper310.js')keys.push('KVPV_RANGE_KEEP310');
  if(file==='84-basic310-universal.js')keys.push('KVPV_BASIC310_UNIVERSAL');
  for(const k of keys)if(typeof manualOffState[k]==='boolean')return manualOffState[k];
  return undefined;
 }

 let roadApi=null;

 function validCombatProfiles(profiles){return !!profiles&&typeof profiles==='object'&&!Array.isArray(profiles)&&Object.entries(profiles).every(([scope,p])=>typeof scope==='string'&&scope.length>0&&p&&typeof p==='object'&&!Array.isArray(p)&&['mode','distance','intervalMs'].every(k=>Object.hasOwn(p,k))&&Number.isFinite(p.distance)&&Number.isSafeInteger(p.intervalMs));}
__esmLocal1=validCombatProfiles;


 function scopeProfile(scope){return desired?.combatProfiles?.[scope]??null;}
 // Quest-first: desktop stageAuto=true is a direct Thiên Quan entry write;
 // defer it (profile stays desired/ON, stageRevision not advanced so the
 // next tick retries) while quest/task/daily/free red/mail is unfinished.
 function questFirstGate(){
  let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.();}catch(_){g=null;}
    questFirstDeferred=false;questFirstReason='';
  return {allow:true,decision:'clear',reason:String(g?.reason||'quest_first_clear')};
 }
 function liveMonsters(){
  const mo=W._Ba?._$a?._yo?.ins?.monsters;
  return mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
 }
__esmLocal6=scopeProfile;


 function validRedDotControls(value){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>k==='groups'||k==='ids')&&!!value.groups&&typeof value.groups==='object'&&!Array.isArray(value.groups)&&!!value.ids&&typeof value.ids==='object'&&!Array.isArray(value.ids)&&Object.entries(value.groups).length<=128&&Object.entries(value.ids).length<=256&&Object.entries(value.groups).every(([k,v])=>typeof k==='string'&&k.length>0&&k.length<=80&&!/[\u0000-\u001f]/.test(k)&&typeof v==='boolean')&&Object.entries(value.ids).every(([k,v])=>/^\d{1,5}$/.test(k)&&typeof v==='boolean');}


 function validHolyProcTag(value){if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const keys=['enabled','cooldownMs','timeoutMs','minGoal','step','request'];
  if(Object.keys(value).length===0||!Object.keys(value).every(k=>keys.includes(k)))return false;
  if(value.enabled===undefined||typeof value.enabled!=='boolean')return false;
  if(value.request!==undefined&&typeof value.request!=='boolean')return false;
  for(const [key,min,max] of [['cooldownMs',1000,300000],['timeoutMs',1000,60000],['minGoal',30,500],['step',10,200]])
   if(value[key]!==undefined&&(!Number.isSafeInteger(value[key])||value[key]<min||value[key]>max))return false;
  return true;}
 function validComboPolicy(value){if(value===undefined)return true;if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const keys=['source','strictChain','chainTimeoutMs','chainMaxMisses','chainBackoffMs','holyProcTag'];
  if(Object.keys(value).length===0||!Object.keys(value).every(k=>keys.includes(k)))return false;
  if(value.source!==undefined&&!['native','custom'].includes(value.source))return false;
  if(value.strictChain!==undefined&&typeof value.strictChain!=='boolean')return false;
  // Must validate the tag object itself. Passing the whole comboPolicy made every
  // profile that carries holyProcTag fail: validHolyProcTag then required every
  // key to be one of the tag's own fields, so source/strictChain were "unknown"
  // and receive() reported `Hồ sơ điều khiển bị từ chối ở trường: comboPolicy`.
  // live/desktop-controls.cjs (server side) always validated value.holyProcTag.
  if(value.holyProcTag!==undefined&&!validHolyProcTag(value.holyProcTag))return false;
  for(const [key,min,max] of [['chainTimeoutMs',100,3000],['chainMaxMisses',1,5],['chainBackoffMs',100,10000]])
   if(value[key]!==undefined&&(!Number.isSafeInteger(value[key])||value[key]<min||value[key]>max))return false;
  return true;}

 function validSelfInvincibility(value){if(value===undefined)return true;if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const keys=['enabled','mode','hpPct','cooldownMs','skills'];if(Object.keys(value).length===0||!Object.keys(value).every(k=>keys.includes(k)))return false;
  if(typeof value.enabled!=='boolean')return false;
  if(value.mode!==undefined&&!['low_hp','manual'].includes(value.mode))return false;
  if(value.hpPct!==undefined&&(!Number.isFinite(Number(value.hpPct))||Number(value.hpPct)<1||Number(value.hpPct)>100))return false;
  if(value.cooldownMs!==undefined&&(!Number.isSafeInteger(value.cooldownMs)||value.cooldownMs<1000||value.cooldownMs>120000))return false;
  if(value.skills!==undefined){const allowed=[9152,7708,7703];if(!Array.isArray(value.skills)||value.skills.length===0||value.skills.length>allowed.length||value.skills.some(id=>!allowed.includes(Number(id))))return false;}
  return true;}
 function valid(p){return invalidReason(p)==='unknown';}
__esmLocal7=valid;


/* ---- [3] Nhả lease + dừng module (releaseLeases, stopEnabledModules, invalidReason) ---- */
 function releaseLeases(file){for(const res of ['scene','ui','progression','movement','cast'])try{W.KVPV_BOT_MANAGER?.release?.(res,file);}catch(_){}}
 function stopEnabledModules(){for(const file of tierOrder([...states.keys()],true)){const on=states.get(file);if(!on)continue;const names=[...(W.__KVPV_AUX_STOP_SCHEMA?.[file]??[]),...(Array.isArray(schema[file])?schema[file]:[schema[file]])];for(const name of names){try{(W[name]?.stop??W[name]?.stopMonitor)?.call(W[name]);}catch(_){}}releaseLeases(file);states.set(file,false);}targets.clear();stoppedApis.clear();}


 // Single profile validator: returns the first failing field, or 'unknown'
 // when the profile is valid. `valid()` remains as a compatibility boolean
 // wrapper for exported callers; receive() uses this reason directly.
 function invalidReason(p){
  if(!p)return 'missing';
  if(String(p.actor)!==actor)return 'actor';
  if(!/^[a-f0-9]{32}$/.test(String(p.revision)))return 'revision';
  const extra=Object.keys(p).filter(__captureESMFunction((__esmLocal8=(k=>!PROFILE_KEYS.includes(k))),""));
  if(extra.length)return 'unknown_key:'+extra.slice(0,4).join('|');
  if(p.distance!==undefined&&!(Number.isFinite(p.distance)&&p.distance>=281&&p.distance<=600))return 'distance';
  if(p.animationSpeed!==undefined&&![1,9,99,99999].includes(p.animationSpeed))return 'animationSpeed';
  if(p.stageAuto!==undefined&&typeof p.stageAuto!=='boolean')return 'stageAuto';
  if(p.dailyEnabled!==undefined&&p.dailyEnabled!==true)return 'dailyEnabled';
  if(p.scopeLock!==undefined&&!['ALL','THIEN_QUAN'].includes(p.scopeLock))return 'scopeLock';
  if(p.roadCombatMode!==undefined&&!['native','basic8001'].includes(p.roadCombatMode))return 'roadCombatMode';
  if(p.towerBasicOnly!==undefined&&typeof p.towerBasicOnly!=='boolean')return 'towerBasicOnly';
  if(p.roadMinCastMs!==undefined&&!(Number.isSafeInteger(p.roadMinCastMs)&&p.roadMinCastMs>=0&&p.roadMinCastMs<=5000))return 'roadMinCastMs';
  if(p.companionRole!==undefined&&!['main','clone'].includes(p.companionRole))return 'companionRole';
  if(p.combatProfiles!==undefined&&!validCombatProfiles(p.combatProfiles))return 'combatProfiles';
  if(p.redDots!==undefined&&!validRedDotControls(p.redDots))return 'redDots';
  if(p.comboPolicy!==undefined&&!validComboPolicy(p.comboPolicy))return 'comboPolicy';
  if(p.selfInvincibility!==undefined&&!validSelfInvincibility(p.selfInvincibility))return 'selfInvincibility';
  if(p.modules!==undefined&&!(p.modules&&typeof p.modules==='object'&&!Array.isArray(p.modules)&&Object.entries(p.modules).every(__captureESMFunction((__esmLocal9=(([file,on])=>Object.prototype.hasOwnProperty.call(schema,file)&&typeof on==='boolean')),""))))return 'modules';
  return 'unknown';
}

 // Deterministic 32-hex revision for a merged profile: apply again when either
 // the main module set or the actor's own settings change.
/* ---- [4] Revision + mainProfileRow ---- */
 function syncRevision(...parts){
  const text=parts.map(x=>String(x??'')).join('|');let out='';
  for(let seed=0;seed<4;seed++){
   let h=(0x811c9dc5^seed)>>>0;
   for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}
   out+=h.toString(16).padStart(8,'0');
  }
  return out;
 }
 function mainProfileRow(rows){
  const cfg=W.KVPV_DAILY?.config??{},main=String(cfg.tinhThanMainId||''),clone=String(cfg.tinhThanCloneId||'');
  if(actor&&main&&actor===main)return null;
  if(actor&&clone&&actor===clone&&main&&main!==actor){
   const row=rows.find(x=>String(x?.actor)===main);
   if(row)return {row,configured:true};
  }
  const others=rows.filter(x=>String(x?.actor)!==actor);
  return others.length===1?{row:others[0],configured:false}:null;
 }

 // The host rebuilds the bundle ~150 ms after every source save, so a rebuild
 // can catch this file mid-edit. A half-written module used to throw straight
 // out of receive() into the page ("FRAME ERROR: ReferenceError: X is not
 // defined") and stop the whole control profile. A failed apply must degrade to
 // a reported error instead of breaking the frame.
/* ---- [5] receive — nhận lệnh điều khiển ---- */
 function receive(rows){try{
  if(!Array.isArray(rows)||rows.length>8)return false;
  let p=rows.find(__captureESMFunction((__esmLocal11=(x=>String(x?.actor)===actor)),""));
  profileSource=p?'own':'none';
  const mainInfo=mainProfileRow(rows);
  let fellBack=false;
  // A clone without its own saved profile follows the configured main actor.
  if(!p&&mainInfo){p={...mainInfo.row,actor};profileSource=mainInfo.configured?'main_fallback':'single_main_fallback';fellBack=true;}
  // Module selection is always synchronized from main. Until 2026-12-09 the
  // other fields stayed actor-specific when an explicit profile existed, so the
  // secondary account could run a different distance / animation speed / combat
  // profile / combo policy than main. User order: the clone runs the SAME policy
  // and profile. When main is explicitly configured (tinhThanMainId +
  // tinhThanCloneId) the whole row is copied; actor and the clone role are the
  // only fields kept from this tab, because two tabs claiming companionRole
  // 'main' would break the 46/47 main-clone coordination and 01's
  // "clone waits for main invite" gate. This branch only runs when
  // mainInfo.configured is true, i.e. this actor IS the configured clone.
  if(!fellBack&&p&&mainInfo&&mainInfo.row!==p&&String(mainInfo.row?.actor)!==actor){
   if(mainInfo.configured){
    p={...mainInfo.row,actor,companionRole:'clone'};
    profileSource='own_profile_from_main';
   }else{
    p={...p,modules:{...(mainInfo.row.modules??{})},revision:syncRevision(mainInfo.row.revision,p.revision)};
    profileSource='own_modules_from_single_main';
   }
  }
  if(!p)return false;const reject=invalidReason(p);if(reject!=='unknown'){reason='invalid_desktop_profile';rejectedProfile=reject;error='Hồ sơ điều khiển bị từ chối ở trường: '+reject;return false;}

  rejectedProfile='';
  if(desired?.revision!==p.revision){desired=JSON.parse(JSON.stringify(p));error='';failedRevision='';installRetryAt.clear();}
  const loaded=W.__KVPV_RUNTIME_MODULE_SET,requested=Object.entries(p.modules??{}).filter(([,on])=>on===true).map(([file])=>file);
  const installers=W.__KVPV_CONTROL_INSTALLERS;
  if(!Array.isArray(loaded)||requested.some(file=>typeof installers?.[file]!=='function')){
   reloadRequired=true;reason='reload_required';error='Runtime cũ chưa hỗ trợ bật/tắt nóng; cần tải lại tab game một lần để cập nhật.';failedRevision='';stopEnabledModules();return true;
  }
  reloadRequired=false;tick();return true;
 }catch(e){
  reason='receive_error';error='Hồ sơ điều khiển lỗi khi áp: '+String(e?.message??e);
  try{console.warn('[KVPV CONTROL] receive lỗi:',e);}catch(_){}
  return false;
 }}
__esmLocal10=receive;


 // Second safety net: the saved profile still says "on" after KVPV_MODE
 // stopped itself, so the same-API shortcut in tick() would never call start()
 // again. Only an owned far-ring scope and an internal STOP reason qualify;
 // a manual stop must stay stopped.
 const FAR_RING_KINDS=['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'];
 const RESTART_STOP=/^(?:yield_to_scheduled_event_|Actor\/session changed|Đổi phạm vi\/map\/tầng|Chết: chờ hồi sinh|tq_stuck_empty_stage_rearm)/;
 // Shared with 11-auto-tianquan.mjs (rearmAfterInternalStop): both timers read
 // and write this one stamp, so a single internal STOP re-arms the far ring once
 // instead of starting Tian Quan twice and resetting lastTianQuanKey.
 const MODE_REARM_COOLDOWN_MS=2000;
 const REARM_FILES=new Set(['21-quick-use.js','22-confirm-popups.js','74-tien-ton-native-auto.js','75-dragon-boat-auto.js','05-event-manager.js','23-beast-island.js','62-event-priority.js','24-summon-boss.js','25-rune-boss.js','14-eight-floor.js','09-combat-engine.js','08-range-evidence.js','50-companion-combat.js','86-tien-duyen-dai-chien.js','16-strongest-team.js','60-quiz-auto.js','01-red-dot-module.js']);
 // Skill package is the default cast owner (Abigail, 2026-12-16): 08
 // (character) + 50 (companion/skill package) are always on. A manual-off
 // or stale saved profile must not keep them off; module 92 removed.
 const ALWAYS_ON_FILES=new Set(['08-range-evidence.js','50-companion-combat.js']);
 // Rearm backoff: a module that self-stops again right after start() (its
 // own safety/context gate) must not be restarted every 1s tick — that
 // start/stop loop is the flapping seen in the monitor. One rearm attempt
 // per file per 15s; profile-off (user toggle) never rearms.
 const rearmAt=new Map(),REARM_COOLDOWN_MS=15000,rearmCheckedAt=new Map(),REARM_CHECK_MS=5000;
/* ---- [6] selfStopped / modeNeedsRestart ---- */
 function selfStopped(file,apis){
  // Principle, not allowlist: any profile-ON module that self-stopped
  // (actor/halt flicker) rearms with cooldown. Manual-off never reaches
  // here (moduleOn gate in tick). REARM_FILES kept for reference/tests.
  if(Date.now()-(rearmAt.get(file)||0)<REARM_COOLDOWN_MS)return false;
  // Full status() of 11 modules every 1s tick is pure overhead when all are
  // on (the normal state); re-check at most every 5s. Rearm latency <=5s,
  // still well inside the 15s rearm cooldown.
  // Stagger first checks by filename hash so every module's status()
  // does not land in the same 1s tick every 5s.
  if(!rearmCheckedAt.has(file)){let h=0;for(const ch of file)h=(h*31+ch.charCodeAt(0))%5000;rearmCheckedAt.set(file,Date.now()-REARM_CHECK_MS+h);return false;}
  if(Date.now()-(rearmCheckedAt.get(file)||0)<REARM_CHECK_MS)return false;
  rearmCheckedAt.set(file,Date.now());
  const stopped=apis.some(api=>{try{const st=api?.status?.();if(!st)return false;
   return st.enabled===false||st.running===false||st.timerActive===false||st.timer===false;}catch(_){return false;}});
  if(stopped)rearmAt.set(file,Date.now());
  return stopped;
 }
 function modeNeedsRestart(file,api){
  if(file!=='11-auto-tianquan.js'||typeof api?.start!=='function')return false;
  let mode=null;try{mode=(W.KVPV_MODE?.statusLite?.()??W.KVPV_MODE?.status?.(false));}catch(_){return false;}
  if(!mode||String(mode.mode??'OFF')!=='OFF'||mode.pendingTianQuanMode||mode.autoMaintain||mode.actorValid===false)return false;
  const scope=W.KVPV_FAR_SCOPE?.status?.();
  if(!FAR_RING_KINDS.includes(String(scope?.effectiveKind??scope?.kind??''))||(scope?.inside!==true&&!scope?.physical))return false;
  const history=Array.isArray(mode.history)?mode.history:[];
  const last=[...history].reverse().find(entry=>entry?.event==='STOP');
  if(!RESTART_STOP.test(String(last?.detail??'')))return false;
  if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return false;
  const qf=questFirstGate();
  const finishing=String(scope?.kind??'')==='THIEN'+'_QUAN'&&scope?.inside===true&&liveMonsters()>0;
  if(!qf.allow&&!finishing){reason=qf.reason;return false;}
  const now=Date.now(),at=Number(W.__KVPV_FAR_MODE_REARM_AT||0);
  if(now-at<MODE_REARM_COOLDOWN_MS)return false;
  W.__KVPV_FAR_MODE_REARM_AT=now;
  return true;
 }

/* ---- [7] tick ---- */
 function tick(){let operation='profile update';try{

  if(String(W._Ba?._rJ?._O$?.ins?.actorId??'')!==actor||W.__KVPV_UNIVERSAL_HALTED)return;
  if(reloadRequired)return;
  if(desired&&failedRevision===desired.revision&&Date.now()<failedRetryAt)return; // retry with backoff, never brick the profile

  startErrors=[];pendingModules=[];
  // Skill package player (08) is outside the control schema (no stop
  // wrapper), so the schema loop never rearms it. Always-on means 72
  // checks it directly: repair dead polling, restart SCAN if stopped.
  try{
   const sp=W.KVPV_SKILL_PACKAGE_PLAYER;
   if(sp&&desired&&panelExplicit('08-range-evidence.js')!==false&&W.KVPV_COMPANION_COMBAT&&Date.now()-(rearmCheckedAt.get('08-range-evidence.js')||0)>=REARM_CHECK_MS){
    rearmCheckedAt.set('08-range-evidence.js',Date.now());
    if(typeof sp.repairPolling==='function')sp.repairPolling();
    let st=null;try{st=sp.status?.(false);}catch(_){}
    if(st&&(st.running===false||st.enabled===false)&&Date.now()-(rearmAt.get('08-range-evidence.js')||0)>=REARM_COOLDOWN_MS){
     rearmAt.set('08-range-evidence.js',Date.now());
     try{sp.start('SCAN');}catch(e){startErrors.push({file:'08-range-evidence.js',module:'KVPV_SKILL_PACKAGE_PLAYER',error:String(e?.message??e)});}
    }
   }
  }catch(_){}
  try{if(panelExplicit('08-range-evidence.js')===false){
   const sp=W.KVPV_SKILL_PACKAGE_PLAYER;let st=null;try{st=sp?.status?.(false);}catch(_){}
   if(sp&&typeof sp.stop==='function'&&st?.enabled!==false)sp.stop();
  }}catch(_){}
  const moduleSettings=desired?.modules??{};
  const moduleOn=file=>{const explicit=panelExplicit(file);
   if(typeof explicit==='boolean')return explicit; // UI toggle is authoritative
   return ALWAYS_ON_FILES.has(file)||moduleSettings[file]!==false;}; // missing = ON, same as host/monitor (sparse profile must not flap-stop everything)
  for(const file of tierOrder(schemaFiles,true)){
   if(moduleOn(file))continue;
   const names=[...(W.__KVPV_AUX_STOP_SCHEMA?.[file]??[]),...(Array.isArray(schema[file])?schema[file]:[schema[file]])],stopped=stoppedApis.get(file)||new Set();
   for(const name of names){
    const api=W[name];
    if(!api)continue;
    // Read-only/stateless APIs (for example KVPV_ACCOUNT_POLICY) publish no
    // stop(). Turning their module off only means no start()/timer is owned;
    // throwing here aborted the whole profile for every actor that had them
    // installed by the built-in full profile.
    if(typeof api.stop!=='function'&&typeof api.stopMonitor!=='function')continue;
    if(!stopped.has(api)){operation='stop '+file+' / '+name;try{(api.stop??api.stopMonitor).call(api);}catch(e){startErrors.push({file,module:name,error:'stop: '+String(e?.message??e)});}stopped.add(api);}
   }
   releaseLeases(file);stoppedApis.set(file,stopped);states.set(file,false);
  }

  if(!desired){reason='waiting_local_profile';return;}

// Stage control updates the native stage flag directly; it does not start Daily.
  if(desired.stageAuto===false&&moduleSettings['11-auto-tianquan.js']!==true){const stage=W._Ba?._Co?._Mo?.ins;if(stage&&stage.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'72-desktop-manual',false,{priority:95,ttlMs:600000});}

  if(W._Ba?._rJ?._O$?.ins?.isDead!==false||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){reason='waiting_user_or_revive';return;}

  // Settings before start: red-dot controls / road / combat / combo /
  // self-invincibility apply before any module start() acts on defaults.
  // Missing settings API defers to next tick instead of aborting start.
  try{
  if(desired.redDots!==undefined){
   const api=W.KVPV_RED_DOT_MODULE;
   if(typeof api?.setControls!=='function')throw Error('Red-dot controls API unavailable');
   if(redDotsApi!==api||redDotsRevision!==desired.revision){operation='apply red-dot controls';api.setControls(desired.redDots);redDotsApi=api;redDotsRevision=desired.revision;}
  }

  if(desired.roadCombatMode!==undefined||desired.roadMinCastMs!==undefined){const api=__getKVPV2();if(desired.roadCombatMode!==undefined&&typeof api?.setCombatMode!=='function'||desired.roadMinCastMs!==undefined&&typeof api?.setMinCastInterval!=='function')throw Error('Road settings API unavailable');if(roadApi!==api||applied!==desired.revision){operation='apply road combat settings';if(desired.roadCombatMode!==undefined)api.setCombatMode(desired.roadCombatMode);if(desired.roadMinCastMs!==undefined)api.setMinCastInterval(desired.roadMinCastMs);roadApi=api;}}

  const combat=__getKVPV3();

  if(combat&&(combatApi!==combat||applied!==desired.revision)){

   operation='apply tower combat settings';

   if(desired.distance!==undefined)combat.setDistance(desired.distance);

   if(desired.animationSpeed!==undefined)combat.setBasicAnimationSpeed(desired.animationSpeed);

   combatApi=combat;

  }

  if(desired.comboPolicy!==undefined){
   const api=W.KVPV_COMBO_POLICY;
   if(typeof api?.configure!=='function')throw Error('Combo policy API unavailable');
   if(comboApi!==api||comboRevision!==desired.revision){
    operation='apply combo policy';
    const {holyProcTag,...comboConfig}=desired.comboPolicy;
    if(Object.keys(comboConfig).length>0)api.configure(comboConfig);
    if(holyProcTag!==undefined){
     if(typeof api.configureHolyProcTag!=='function'||typeof api.requestHolyProcTag!=='function')throw Error('Holy proc tag API unavailable');
     const request=holyProcTag.request===true,tagConfig={...holyProcTag};
     delete tagConfig.request;
     const tagKey=JSON.stringify(tagConfig);
     api.configureHolyProcTag(tagConfig);
     if(request&&holyTagAppliedKey!==tagKey){operation='request Holy proc tag';api.requestHolyProcTag();}
     holyTagAppliedKey=tagKey;
    }
    comboApi=api;comboRevision=desired.revision;
   }
  }

  if(desired.selfInvincibility!==undefined){
   const api=W.KVPV_SELF_INVINCIBILITY;
   if(typeof api?.configure!=='function')throw Error('Self invincibility API unavailable');
   if(selfInvApi!==api||selfInvRevision!==desired.revision){
    operation='apply self invincibility';api.configure({...desired.selfInvincibility});selfInvApi=api;selfInvRevision=desired.revision;
   }
  }

  }catch(e){startErrors.push({file:'settings',module:'profile',error:String(e?.message??e)});}
  // Start budget: installing+starting up to 92 files in one synchronous
  // tick was the sync-press freeze. Spread starts over continuation ticks
  // (tier order keeps important modules first); stops stay immediate.
  const tickStartedAt=Date.now();let startsThisTick=0;
  for(const file of tierOrder(schemaFiles,false)){
   const names=Array.isArray(schema[file])?schema[file]:[schema[file]],on=moduleOn(file);
   if(!on)continue;
   if(states.get(file)!==true)startsThisTick++;
   if(states.get(file)!==true&&Date.now()<(installRetryAt.get(file)||0)){pendingModules.push(file);continue;}
   let apis=names.map(name=>W[name]);
   const previous=targets.get(file);
   let installed=false;
   // A module whose API never appears must not stop the profile. `return` here
   // aborted the whole loop, so one module that never publishes its global
   // (installer gated by actor/frame, or a schema name that no module owns)
   // silently starved every module after it in the schema order — which is why
   // 79-mathan-rage.js could be `true` in the saved profile while
   // KVPV_MATHAN_RAGE was still undefined. Deferred modules are retried on the
   // next tick and reported through status().pendingModules.
   // Read-only/stateless APIs (KVPV_ACCOUNT_FEATURES, KVPV_ACCOUNT_POLICY, ...)
   // publish no stop(); they are valid once the global exists. Only a missing
   // global means "not installed yet" and must trigger the installer/retry.
   const missing=()=>apis.some(api=>!api);
   if(missing()){
    if(Date.now()<(installRetryAt.get(file)||0)){pendingModules.push(file);continue;}
    const install=W.__KVPV_CONTROL_INSTALLERS?.[file];
    if(typeof install!=='function'){installRetryAt.set(file,Date.now()+30000);pendingModules.push(file);continue;}
    operation='install '+file;
    try{withAttr(file,'install',install);}catch(e){startErrors.push({file,module:names[0],error:'install: '+String(e?.message??e)});installRetryAt.set(file,Date.now()+15000);pendingModules.push(file);continue;}
    installed=true;apis=names.map(name=>W[name]);
    if(missing()){
     installRetryAt.set(file,Date.now()+5000);pendingModules.push(file);continue;
    }
    installRetryAt.delete(file);
   }
   if(missing()){installRetryAt.set(file,Date.now()+5000);pendingModules.push(file);continue;}
   if(Array.isArray(previous)&&previous.length===apis.length&&previous.every((api,index)=>api===apis[index])&&states.get(file)===on){
    if(on&&(modeNeedsRestart(file,apis[0])||selfStopped(file,apis))){
     operation='restart '+file;
     let restarted=false;
     for(let i=0;i<apis.length;i++){if(typeof apis[i].start!=='function')continue;
      try{withAttr(file,'restart',()=>apis[i].start());restarted=true;}catch(e){startErrors.push({file,module:names[i],error:String(e?.message??e)});}}
     if(!restarted){ // no-start module self-stopped: reinstall via installer
      const install=W.__KVPV_CONTROL_INSTALLERS?.[file];
      if(typeof install==='function'){try{withAttr(file,'reinstall',install);targets.delete(file);states.set(file,false);}catch(e){startErrors.push({file,module:names[0],error:'reinstall: '+String(e?.message??e)});}}
     }
    }
    continue;
   }
   {
    const install=W.__KVPV_CONTROL_INSTALLERS?.[file];
    if(!installed){
     if(typeof install!=='function'){installRetryAt.set(file,Date.now()+30000);pendingModules.push(file);continue;}
    operation='install '+file;
    try{withAttr(file,'install',install);}catch(e){startErrors.push({file,module:names[0],error:'install: '+String(e?.message??e)});installRetryAt.set(file,Date.now()+15000);pendingModules.push(file);continue;}
    apis=names.map(name=>W[name]);
    }
    if(missing()){installRetryAt.set(file,Date.now()+5000);pendingModules.push(file);continue;}
    installRetryAt.delete(file);
    // One module refusing to start (e.g. combat owner requires a selected boss) must
    // not abort the whole dashboard profile apply or block later modules.
    let startFailed=false;
    for(let index=0;index<apis.length;index++){
      operation='start '+file+' / '+names[index];
      if(typeof apis[index].start!=='function')continue;
      try{withAttr(file,'start',()=>apis[index].start());}
      catch(e){startFailed=true;startErrors.push({file,module:names[index],error:String(e?.message??e)});}
    }
    if(startFailed){states.set(file,false);installRetryAt.set(file,Date.now()+15000);pendingModules.push(file);continue;}
    stoppedApis.delete(file);
   }
   targets.set(file,apis);states.set(file,on);
  }

  if(!desired){reason='waiting_local_profile';return;}

  if(stageRevision!==desired.revision){
// Legacy dailyEnabled is accepted for protocol compatibility and intentionally ignored.
   // dailyEnabled is accepted for protocol compatibility but no longer starts a daily scheduler.
// Stage progression resumes through the red-dot main loop after red work clears.
   const qfStage=desired.stageAuto===true?questFirstGate():{allow:true};
   if(desired.stageAuto===true&&!qfStage.allow){
    reason=qfStage.reason;
    // Do not advance stageRevision: retry the direct write once clear.
   }else{
    if(desired.stageAuto===true&&W.KVPV_EVENT_PRIORITY?.canStageNow?.('stage:desktop')!==false){operation='resume stage automation';const stage=W._Ba?._Co?._Mo?.ins;if(stage)W.KVPV_STAGE_AUTO?.request?.(stage,'72-desktop-manual',true,{priority:95,ttlMs:600000});}
    stageRevision=desired.revision;
   }

  }

  try{healthTick();}catch(_){}
  applied=desired.revision;
  if(questFirstDeferred&&desired.stageAuto===true)reason=questFirstReason;
  // Every module has now had its turn. Anything still pending is reported by
  // name so a stuck module is identifiable from the dashboard instead of only
  // showing a generic "waiting_module_api".
  reason=pendingModules.length?'waiting_module_api':(questFirstDeferred&&desired.stageAuto===true?questFirstReason:'desktop_applied');
  error='';

 }catch(e){failedRevision=desired?.revision;failedRetryAt=Date.now()+20000;error=(operation+': '+String(e?.stack||e?.message||e)).slice(0,1200);reason='desktop_apply_error';}}
__esmLocal12=tick;


/* ---- [8] stop + KVPV_DESKTOP_CONTROL ---- */
 function stop(){if(timer!==null)(__getKVPV4()?.timers?.clearInterval??W.clearInterval)(timer);timer=null;}
__esmLocal13=stop;


 W.KVPV_DESKTOP_CONTROL=Object.freeze({receive,sync:tick,stop,scopeProfile,distance:__captureESMFunction((__esmLocal14=(()=>scopeProfile(__getKVPV1()?.status?.()?.kind)?.distance??desired?.distance)),"distance"),stageAllowed:__captureESMFunction((__esmLocal15=(()=>desired?.stageAuto!==false)),"stageAllowed"),

  // Gate readers only need role/scopeLock/stageAuto/modules/profileSource;
  // full status slices error/module arrays every call.
  statusLite:()=>({reason,profileSource,companionRole:desired?.companionRole??null,
    modules:desired?.modules??{},stageAuto:desired?.stageAuto??null,
    scopeLock:desired?.scopeLock??'ALL',requested:desired?.revision??null}),
  status:__captureESMFunction((__esmLocal16=(()=>({reason,lastError:error,reloadRequired,rejectedProfile,profileSource,startErrors:startErrors.slice(-8),pendingModules:pendingModules.slice(-16),healthEnrolled:healthEnrolled.size,runtimeModules:Array.isArray(W.__KVPV_RUNTIME_MODULE_SET)?W.__KVPV_RUNTIME_MODULE_SET:[],requested:desired?.revision??null,applied,companionRole:desired?.companionRole??null,modules:desired?.modules??{},redDots:desired?.redDots??null,comboPolicy:desired?.comboPolicy??null,selfInvincibility:desired?.selfInvincibility??null,distance:desired?.distance??null,animationSpeed:desired?.animationSpeed??null,stageAuto:desired?.stageAuto??null,questFirstDeferred,questFirstReason:questFirstReason||null,lastReason:reason,scopeLock:desired?.scopeLock??'ALL'}))),"status"),_handoff:__captureESMFunction((__esmLocal17=(()=>({actor,desired,failedRevision}))),"_handoff")});

 timer=(__getKVPV4()?.timers?.setInterval??W.setInterval)(tick,1000);

})),""))();


}
export {getKVPV_DESKTOP_CONTROL} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_DESKTOP_CONTROL(){return globalThis.KVPV_DESKTOP_CONTROL;},
});