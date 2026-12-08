/* ===== KVPV SRC =====
 * Lạc Phong PvP. KVPV_PVP_LUOFENG. Mặc định tắt, auto dodge tắt.
 * Quan sát tín hiệu 1039 của người chơi khác, tuyệt học 1001-1008 và đánh thường 8001-8009, trong bán kính 450. Tín hiệu remote không được coi là luôn replicate.
 * Né ngang chỉ khi start được gọi với auto né: bước 115, nhịp 120 ms, tối đa 4 địch gần.
 * Gap riêng theo loại đòn: tuyệt học 1250 ms, đánh thường 1600 ms, nên một đòn thường không bao giờ chiếm mất lượt né tuyệt học.
 * Không đổi hồi chiêu gốc, không hook combat để gửi đòn, không dùng bộ skill PvE map thường, không tự bật.
 */
import {getKVPV_BASIC10 as __getKVPV0,getKVPV_BOSS_TEAM as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_FAR_SCOPE as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_MODE as __getKVPV6,getKVPV_STRONGEST_TEAM as __getKVPV7,getKVPV_TH300 as __getKVPV8,getKVPV_V1 as __getKVPV9} from '../api.mjs';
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
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_prop_1};
export {__esmLocal2 as local_id_2};
export {__esmLocal3 as local_types_3};
export {__esmLocal4 as local_me_4};
export {__esmLocal5 as local_component_5};
export {__esmLocal6 as local_scene_6};
export {__esmLocal7 as local_owned_7};
export {__esmLocal8 as local_pos_8};
export {__esmLocal9 as local_inTruTien_9};
export {__esmLocal10 as local_inTuLa_10};
export {__esmLocal11 as local_inStrongest_11};
export {__esmLocal12 as local_opposingStrongest_12};
export {__esmLocal13 as local_anonymous_45_13_13};
export {__esmLocal14 as local_isEnemy_14};
export {__esmLocal15 as local_selected_15};
export {__esmLocal16 as local_log_16};
export {__esmLocal17 as local_unlinkNearby_17};
export {__esmLocal18 as local_verifiedNearby_18};
export {__esmLocal19 as local_anonymous_65_39_19};
export {__esmLocal20 as local_refreshNearby_20};
export {__esmLocal21 as local_fn_21};
export {__esmLocal22 as local_unlink_22};
export {__esmLocal23 as local_blocked_23};
export {__esmLocal24 as local_enemyCast_24};
export {__esmLocal25 as local_status_25};
export {__esmLocal26 as local_sync_26};
export {__esmLocal27 as local_start_27};
export {__esmLocal28 as local_stop_28};
export {__esmLocal29 as local_setDodgeBasic_29};
export function initialize(){
/* La Phong PVP: remote TH(1001..1008) observer + optional native sideways evade.
 * Event 1039 on remote players is unverified: not guaranteed to replicate.
 * No native cooldown change, combat hook override, packet injection or auto-start.
 */
(__captureESMFunction((__esmLocal0=(() => {
'use strict';
const W=window,KEY='KVPV_PVP_LUOFENG',actorId=String(W.__KVPV_OWN_ACTOR_ID||W._Ba?._rJ?._O$?.ins?.actorId||'');
try{W[KEY]?.stop?.();}catch(e){__getKVPV9()?.diagnostics?.record?.(e);}
const cfg=Object.freeze({event:1039,maxDistance:450,campWarDistance:650,step:115,interval:120,minGap:1250,basicMinGap:1600,maxHistory:30,maxNearbyEnemies:4,
 thMin:1001,thMax:1008,basicMin:8001,basicMax:8009});
const S={on:false,auto:false,timer:null,target:null,targetId:'',scene:'',signals:0,threats:0,basicThreats:0,
 dodgeAttempts:0,blocked:0,lastDodge:-Infinity,lastThDodge:-Infinity,lastBasicDodge:-Infinity,side:1,lastSkill:null,lastSignal:null,dodgeBasic:true,lastSkillKind:null,
 reason:'off',error:'',history:[],nearby:new Map(),nearbyMode:false,nearbyThreats:0};
const prop=__captureESMFunction((__esmLocal1=((r,k)=>r?.property?.get?.(k))),"prop");
const id=__captureESMFunction((__esmLocal2=(r=>String(r?.id??prop(r,'id')??''))),"id");
const types=__captureESMFunction((__esmLocal3=(()=>W._d?._Yct??{})),"types");
const me=__captureESMFunction((__esmLocal4=(()=>W._C?._Ba?.instance?.getRole?.(Number(actorId))??null)),"me");
const component=__captureESMFunction((__esmLocal5=((r,k)=>{const c=types()[k];return c?r?.getComponent?.(c):null;})),"component");
const scene=__captureESMFunction((__esmLocal6=(()=>String(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]??''))),"scene");
const hongHoang=__captureESMFunction((()=>{
 const map=Number(scene());
 return Number(W._Ba?._$a?.SceneUtil?.curScene)===17||
  Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7])===17;
}),"hongHoang");
const owned=__captureESMFunction((__esmLocal7=(()=>!!actorId&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actorId&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
const pos=__captureESMFunction((__esmLocal8=(r=>{const p=prop(r,'position')??r?.coords??r?.position;const x=Number(p?.x),y=Number(p?.y);return p&&Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;})),"pos");
const inTruTien=__captureESMFunction((__esmLocal9=(()=>{const s=__getKVPV4()?.status?.();return s?.inside===true&&s.kind==='TRU_TIEN';})),"inTruTien");
// Native Tu La model + the existing Daily scene observer must agree. Never
// infer arena membership from map number alone.
const inTuLa=__captureESMFunction((__esmLocal10=(()=>{
 const q=__getKVPV2()?.tuLaStatus?.(false);
 const native=W._Ba?._hE?._olt?.inst;
 const sceneType=Number(W._Ba?._$a?.SceneUtil?.curScene);
 const foreign=__getKVPV4()?.status?.();
 if(foreign?.inside===true&&foreign.kind!=='TU_LA')return false;
 const job=__getKVPV2()?.quickState?.()?.job;
 return q?.dangTrongTran===true&&[58,61].includes(Number(q.canh))&&
   [58,61].includes(sceneType)&&Number(q.giaiDoan)>=1&&
   native?.funIsOpen===true&&(!job||['tula','rảnh','ranh','idle'].includes(String(job).toLowerCase()));
})),"inTuLa");
const inStrongest=__captureESMFunction((__esmLocal11=(()=>{
 const st=__getKVPV7()?.status?.();
 return st?.enabled===true&&st?.inside===true&&st?.open===true&&st?.phase==='ACTIVE';
})),"inStrongest");
// Camp-war arenas. Both owners already publish a verified `inside` (native map +
// war state / calibrated map + live calendar event), so the dodge observer asks
// them instead of re-deriving a second, weaker membership test here.
const ownerInside=__captureESMFunction((key=>{try{return W[key]?.status?.()?.inside===true;}catch(_){return false;}}),"ownerInside");
const inTienMa=__captureESMFunction((()=>ownerInside('KVPV_TIENMA_PVP')),"inTienMa");
const inTranhBa=__captureESMFunction((()=>ownerInside('KVPV_TRANH_BA_TU_PHUONG')),"inTranhBa");
// isEnemy()/blocked() run on every remote cast signal and on the 120 ms sync, and
// each owner's status() builds a full object (Tranh Ba also reads the calendar).
// Arena membership cannot flip inside 250 ms, so answer from one shared probe.
let campWarAt=0,campWarValue=false;
const campWar=__captureESMFunction((()=>{const now=Date.now();if(now-campWarAt<250)return campWarValue;
 campWarAt=now;campWarValue=inTienMa()||inTranhBa();return campWarValue;}),"campWar");
// The 450 band was measured for the 280..310 standing rings. Tien Ma fights at
// 600 and kites above 580, so with one shared band every camp-war threat fell
// outside the band and the dodge never fired there. Camp wars get their own,
// wider band; the ring arenas keep exactly 450.
const threatBand=__captureESMFunction((()=>campWar()?cfg.campWarDistance:cfg.maxDistance),"threatBand");
// A Strongest Team opponent must be a real player, be selected by the native
// event selector, and be explicitly marked as not on our team.
const opposingStrongest=__captureESMFunction((__esmLocal12=(enemy=>{
 if(!inStrongest()||Number(prop(enemy,'type'))!==4)return false;
 const m=W._Ba?._T3?._G_t?.instance,rank=m?.getNearPlayerRank?.();
 return !!m&&String(m.selectTagetId)===id(enemy)&&Array.isArray(rank)&&
   rank.some(__captureESMFunction((__esmLocal13=(e=>e&&String(e.objId)===id(enemy)&&m.isMyTeam?.(e.color)===false)),""));
})),"opposingStrongest");
const isEnemy=__captureESMFunction((__esmLocal14=((enemy,actor)=>{if(!enemy||enemy===actor||enemy.isValid===false||!id(enemy)||id(enemy)===actorId)return false;
 const type=Number(prop(enemy,'type'));
 const war=campWar();
 const pvpScene=inTruTien()||inTuLa()||inStrongest()||war;
 // Camp war (Tien Ma, Tranh Ba): the native camp field decides an opponent,
 // never the map number alone. Both arenas use type-4 player roles.
 if(war){
  const mine=Number(prop(actor,'campType')),theirs=Number(prop(enemy,'campType'));
  if(!Number.isInteger(mine)||!Number.isInteger(theirs)||mine===theirs)return false;
 }
 // Real player roles use type 4. Strongest Team additionally checks native enemy-team membership.
 return (inStrongest()?opposingStrongest(enemy):pvpScene?type===4:[0,2].includes(type))&&
   typeof enemy.on==='function'&&typeof enemy.off==='function';})),"isEnemy");
const selected=__captureESMFunction((__esmLocal15=(()=>{const a=me(),t=component(a,'_Het')?.target;return owned()&&isEnemy(t,a)?{actor:a,enemy:t}:null;})),"selected");
function log(kind,extra={}){S.history.push({at:Date.now(),kind,...extra});if(S.history.length>cfg.maxHistory)S.history.shift();}
__esmLocal16=log;

function unlinkNearby(){
 for(const v of S.nearby.values()){
  try{v.role?.off?.(cfg.event,S,v.fn);}catch(e){S.error=String(e);}
 }
 S.nearby.clear();
}
__esmLocal17=unlinkNearby;

function verifiedNearby(role,actor){
 if(!role||role===actor||role.isValid===false||
    Number(prop(role,'type'))!==4||!id(role)||id(role)===actorId)return false;
 // Camp war: any type-4 player on the other native camp inside the threat band
 // is a real source of incoming skills, not only the currently selected one.
 if(campWar()){
  const mine=Number(prop(actor,'campType')),theirs=Number(prop(role,'campType'));
  return Number.isInteger(mine)&&Number.isInteger(theirs)&&mine!==theirs;
 }
 if(!inStrongest())return false;
 const m=W._Ba?._T3?._G_t?.instance;
 const list=m?.getNearPlayerRank?.();
 return Array.isArray(list)&&list.some(__captureESMFunction((__esmLocal19=(row=>row&&String(row.objId)===id(role)&&m.isMyTeam?.(row.color)===false)),""));
}
__esmLocal18=verifiedNearby;

function refreshNearby(cur){
 if(!S.nearbyMode||!cur||(!inStrongest()&&!campWar())){unlinkNearby();return;}
 const m=W._Ba?._T3?._G_t?.instance,world=W._C?._Ba?.instance;
 const rank=m?.getNearPlayerRank?.(),wanted=new Map(),a=pos(cur.actor);
 if(Array.isArray(rank)&&a){
  for(const row of rank){
   if(wanted.size>=cfg.maxNearbyEnemies)break;
   if(!row||m.isMyTeam?.(row.color)!==false)continue;
   const role=world?.getRole?.(row.objId),b=pos(role),key=id(role);
   if(!role||role===cur.enemy||!b||key!==String(row.objId)||wanted.has(key)||
      !verifiedNearby(role,cur.actor)||typeof role.on!=='function'||typeof role.off!=='function')continue;
   const distance=Math.hypot(a.x-b.x,a.y-b.y);
   if(distance>=1&&distance<=cfg.maxDistance)wanted.set(key,role);
  }
 }
 // Camp war has no team roster model; the world role table is the only source.
 // Bounded by maxNearbyEnemies, and every candidate is re-checked against the
 // native camp field by verifiedNearby().
 if(campWar()&&a){
  const roles=world?.getRoles?.(),band=threatBand();
  if(roles&&typeof roles==='object'){
   for(const role of Object.values(roles)){
    if(wanted.size>=cfg.maxNearbyEnemies)break;
    const b=pos(role),key=id(role);
    if(!role||role===cur.enemy||!b||!key||wanted.has(key)||
       !verifiedNearby(role,cur.actor)||typeof role.on!=='function'||typeof role.off!=='function')continue;
    const distance=Math.hypot(a.x-b.x,a.y-b.y);
    if(distance>=1&&distance<=band)wanted.set(key,role);
   }
  }
 }
 for(const [key,v] of S.nearby){
  if(wanted.get(key)===v.role)continue;
  try{v.role.off(cfg.event,S,v.fn);}catch(e){S.error=String(e);}
  S.nearby.delete(key);
 }
 for(const [key,role] of wanted){
  if(S.nearby.has(key))continue;
  const fn=__captureESMFunction((__esmLocal21=((targetId,skillId)=>enemyCast(targetId,skillId,role))),"fn");
  try{role.on(cfg.event,S,fn);S.nearby.set(key,{role,fn});}
  catch(e){S.error=String(e);}
 }
}
__esmLocal20=refreshNearby;

function unlink(){unlinkNearby();const old=S.target;S.target=null;S.targetId='';S.scene='';
 try{old?.off?.(cfg.event,S,enemyCast);}catch(e){S.error=String(e);}}
__esmLocal22=unlink;

function blocked(actor,enemy,kind='th'){
 if(hongHoang())return 'honghoang_combat_paused';
 if(!S.auto)return 'observe_only';
 if(!owned())return 'actor_changed';
 if(W.document?.hidden===true||W.document?.hasFocus?.()===false)return 'unfocused';
 if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return 'manual_ui';
 if(__getKVPV3()?.manual===true)return 'manual_entry_policy';
 if(__getKVPV4()?.status?.()?.inside===true&&!inTruTien()&&!inStrongest()&&!inTuLa())return 'dungeon_priority';
 if(inStrongest()&&W._Ba?._T3?._G_t?.instance?.collecting===true)return 'native_collecting';
 if(__getKVPV8()?.status?.(false)?.running===true||__getKVPV5()?.status?.(false)?.running===true)return 'boss_owner';
 const mode=__getKVPV6()?.status?.(false)?.mode;if(mode&&mode!=='OFF'&&!inStrongest()&&!inTuLa())return 'combat_mode_owner';
 if(__getKVPV1()?.priority?.()===true||__getKVPV0()?.status?.()?.roadMelee?.active===true)return 'higher_priority';
 const job=__getKVPV2()?.quickState?.()?.job;
 // Same exception Tu La already had: inside a camp-war arena the daily
 // scheduler owns no executor for that event, so its job label must not stop
 // the dodge. Outside those arenas the daily gate stays exactly as it was.
 if(job&&!['rảnh','ranh','idle'].includes(String(job).toLowerCase())&&!inStrongest()&&!campWar()&&!(inTuLa()&&String(job).toLowerCase()==='tula'))return 'daily_job';
 const hp=prop(actor,'hp');if(Array.isArray(hp)&&Number(hp[0])<=0)return 'dead';
 const move=component(actor,'_zet');if(!move||typeof move?.moveTo!=='function')return 'move_unavailable';
 // A Tuyet Hoc may interrupt a plain walk. Tien Ma keeps a kite running and
 // Tranh Ba keeps an approach running, so "movement_busy" used to swallow every
 // ultimate dodge in both arenas. A forced native state (3/4) is never cut.
 const forcedMove=[3,4].includes(Number(move._fut));
 if(forcedMove||(kind!=='th'&&move.running?.()===true))return 'movement_busy';
 const a=pos(actor),b=pos(enemy);if(!a||!b)return 'position_unknown';
 const distance=Math.hypot(a.x-b.x,a.y-b.y);
 if(distance<1||distance>threatBand())return 'outside_threat_band';
 // Per-class gap: a basic dodge must never consume the cooldown that a real
 // ultimate dodge needs, so each threat class keeps its own last-dodge stamp.
 if(Date.now()-(kind==='basic'?S.lastBasicDodge:S.lastThDodge)<(kind==='basic'?cfg.basicMinGap:cfg.minGap))return 'dodge_cooldown';
 return null;
}
__esmLocal23=blocked;

function enemyCast(targetId,skillId,source=S.target){
 if(!S.on||!S.target||!owned())return;
 const skill=Number(skillId);if(!Number.isSafeInteger(skill))return;
 S.signals++;S.lastSignal=Date.now();S.lastSkill=skill;
 // Two threat classes for a player caster: Tuyet Hoc 1001..1008 and the basic
 // attack roster 8001..8009 (SKILL_CATALOG_DEFAULT_BASIC_ORDER). Anything else
 // (monster/other skill ids) is not a player attack and never moves the actor.
 const th=skill>=cfg.thMin&&skill<=cfg.thMax;
 const basic=!th&&skill>=cfg.basicMin&&skill<=cfg.basicMax;
 if((!th&&!basic)||String(targetId)!==actorId)return;
 if(basic&&!S.dodgeBasic)return;
 const kind=th?'th':'basic';
 S.lastSkillKind=kind;
 const cur=selected();if(!cur||cur.enemy!==S.target||S.scene!==scene())return;
 const secondary=source!==S.target;
 if(secondary&&(!S.nearbyMode||(!inStrongest()&&!campWar())||
   S.nearby.get(id(source))?.role!==source||!verifiedNearby(source,cur.actor)))return;
 if(th)S.threats++;else S.basicThreats++;
 if(secondary)S.nearbyThreats++;
 const threat=secondary?source:cur.enemy,why=blocked(cur.actor,threat,kind);
 if(why){S.blocked++;S.reason=why;log(kind==='th'?'TH_OBSERVED':'BASIC_OBSERVED',{skill,reason:why});return;}
 const a=pos(cur.actor),b=pos(threat);if(!a||!b)return;
 const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);
 if(!(d>=1&&d<=threatBand())){S.blocked++;S.reason='outside_threat_band';return;}
 const side=S.side,vx=dx/d*.3-dy/d*side,vy=dy/d*.3+dx/d*side,n=Math.hypot(vx,vy);
 const x=a.x+cfg.step*vx/n,y=a.y+cfg.step*vy/n;
 try{const issued=component(cur.actor,'_zet').moveTo(x,y);
   if(issued===false){S.blocked++;S.reason='native_move_rejected';log('MOVE_REJECTED',{skill});return;}
   S.lastDodge=Date.now();if(kind==='th')S.lastThDodge=S.lastDodge;else S.lastBasicDodge=S.lastDodge;
   S.side=-side;S.dodgeAttempts++;S.reason='native_move_issued';
   log('DODGE_ATTEMPT',{skill,kind,source:id(threat),x,y});
 }catch(e){S.error=String(e);S.blocked++;S.reason='movement_failed';log('MOVE_ERROR',{skill});}
}
__esmLocal24=enemyCast;

function status(){const candidate=component(me(),'_Het')?.target;return {enabled:S.on,autoDodge:S.auto,attached:!!S.target,enemyId:S.targetId,
 selectedTargetId:id(candidate),selectedTargetType:prop(candidate,'type')??null,
 scene:S.scene,pausedByHongHoang:hongHoang(),scope:inTruTien()?'TRU_TIEN':inStrongest()?'STRONGEST_TEAM':inTuLa()?'TU_LA':inTienMa()?'TIEN_MA':inTranhBa()?'TRANH_BA':'OTHER',
 observedSignals:S.signals,observedTH:S.threats,observedBasic:S.basicThreats,nearbyTH:S.nearbyThreats,
 nearbyMode:S.nearbyMode,monitoredNearby:[...S.nearby.keys()],lastDodgeAt:Number.isFinite(S.lastDodge)?S.lastDodge:null,
 dodgeBasic:S.dodgeBasic,lastSkillKind:S.lastSkillKind,
 nativeDodgeAttempts:S.dodgeAttempts,
 blocked:S.blocked,lastSkill:S.lastSkill,lastSignalAt:S.lastSignal,lastReason:S.reason,error:S.error,
 config:{...cfg},recent:S.history.slice(),
 note:'Remote 1039 may not fire for opponents; dodge is a bounded native lateral move, not guaranteed evasion. Tu La only observes selected native player targets in scene 58/61; no unverified nearby roster scan.'};}
__esmLocal25=status;

function sync(){
 if(!S.on)return status();
 if(!owned()){stop('actor_changed');return status();}
 if(hongHoang()){unlink();S.reason='honghoang_combat_paused';return status();}
 const cur=selected(),enemy=cur?.enemy??null,currentScene=scene(),enemyId=id(enemy);
 if(S.target===enemy&&S.scene===currentScene&&S.targetId===enemyId){refreshNearby(cur);return status();}
 unlink();if(!enemy){S.reason='select_pvp_target';return status();}
 try{enemy.on(cfg.event,S,enemyCast);S.target=enemy;S.targetId=enemyId;S.scene=currentScene;
   S.reason='listening_if_remote_event_exists';log('LISTEN',{enemyId,scene:currentScene});refreshNearby(cur);
 }catch(e){S.error=String(e);S.reason='remote_event_unavailable';}
 return status();
}
__esmLocal26=sync;

function start(opts={}){
 if(!opts||typeof opts!=='object')throw Error('Use start({autoDodge:true|false})');
 if(!owned()){S.reason='wrong_actor';return status();}
 // The skill package (50) owns dodgeBasic through setDodgeBasic(); an arena
 // arming the observer must not reset that policy, so only an explicit
 // opts.dodgeBasic overrides it here.
 S.on=true;S.auto=opts.autoDodge===true;S.nearbyMode=opts.nearby===true;
 if(opts.dodgeBasic!==undefined)S.dodgeBasic=opts.dodgeBasic!==false;
 if(S.timer==null)S.timer=(__getKVPV9()?.timers?.setInterval??W.setInterval)(sync,cfg.interval);
 return sync();
}
__esmLocal27=start;

// The PvP owners (76 Tru Tien, 77 Strongest Team) call start() themselves, so the
// basic-attack class needs its own switch: dodging every basic moves the actor
// almost permanently, which is not what a burst window wants.
function setDodgeBasic(enabled=true){S.dodgeBasic=enabled!==false;return {dodgeBasic:S.dodgeBasic};}
__esmLocal29=setDodgeBasic;

function stop(reason='manual_stop'){
 S.on=false;S.auto=false;S.nearbyMode=false;
 if(S.timer!=null)(__getKVPV9()?.timers?.clearInterval??W.clearInterval)?.(S.timer);
 S.timer=null;unlink();S.reason=reason;return status();
}
__esmLocal28=stop;

W[KEY]=Object.freeze({start,stop,sync,status,setDodgeBasic});
})),""))();
}
export const api=Object.freeze({
});