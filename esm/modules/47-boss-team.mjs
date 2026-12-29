/* ===== KVPV SRC =====
 * Đội boss riêng Ma Thần và Tinh Thần. KVPV_BOSS_TEAM.
 * Model và rpc thuộc the_secret_of_the_stars. Clone chỉ nhường việc đang làm khi lời mời trưởng nhóm đã kiểm.
 * Chấm đỏ 682 chọn tầng Ma Thần cao nhất bằng thể lực miễn phí, rồi module này tạo phòng map 2711 và mời clone. Clone tự nhận lời mời đã xác minh.
 * Main/clone được xác định từ companionRole do coordinator phát thanh; không cần ID cố định.
 * Không dùng KNB và không dùng vật phẩm hồi thể lực.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S
 *   2. Cặp boss: configuredPair, localRole, resolveBossPair
 *   3. pruneLocks / refresh / eligible
 *   4. Giữ chỗ + khôi phục (releaseInviteLease, hold, restore)
 *   5. tick
 *   6. invitedList
 *   7. stop / remainingWork + KVPV_BOSS_TEAM
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_GUILD_BOSS as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_MODE as __getKVPV6,getKVPV_TEAM_COORDINATOR as __getKVPV7,getKVPV_V1 as __getKVPV8} from '../api.mjs';
export function call_KVPV_BOSS_TEAM_sync(...args){const target=globalThis["KVPV_BOSS_TEAM"],fn=target?.["sync"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_stop(...args){const target=globalThis["KVPV_BOSS_TEAM"],fn=target?.["stop"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_ownsBossTeams(...args){const target=globalThis["KVPV_BOSS_TEAM"],fn=target?.["ownsBossTeams"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.ownsBossTeams is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_priority(...args){const target=globalThis["KVPV_BOSS_TEAM"],fn=target?.["priority"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.priority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_status(...args){const target=globalThis["KVPV_BOSS_TEAM"],fn=target?.["status"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM__handoff(...args){const target=globalThis["KVPV_BOSS_TEAM"],fn=target?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_user_1};
export {__esmLocal2 as local_model_2};
export {__esmLocal3 as local_rpc_3};
export {__esmLocal4 as local_scene_4};
export {__esmLocal5 as local_common_5};
export {__esmLocal6 as local_owned_6};
export {__esmLocal7 as local_rows_7};
export {__esmLocal8 as local_anonymous_18_85_8};
export {__esmLocal9 as local_call_9};
export {__esmLocal10 as local_refresh_10};
export {__esmLocal11 as local_eligible_11};
export {__esmLocal12 as local_hold_12};
export {__esmLocal13 as local_restore_13};
export {__esmLocal14 as local_tick_14};
export {__esmLocal15 as local_anonymous_51_26_15};
export {__esmLocal16 as local_anonymous_65_33_16};
export {__esmLocal17 as local_anonymous_84_37_17};
export {__esmLocal18 as local_anonymous_86_17_18};
export {__esmLocal19 as local_anonymous_90_35_19};
export {__esmLocal20 as local_anonymous_95_27_20};
export {__esmLocal21 as local_stop_21};
export {__esmLocal22 as local_ownsBossTeams_22};
export {__esmLocal23 as local_priority_23};
export {__esmLocal24 as local_status_24};
export {__esmLocal25 as local__handoff_25};
export function initialize(){

/* Private Ma Than / Tinh Than teams; clones yield their activity only for a verified leader invitation. */

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,old=__getKVPV0(),carry=old?._handoff?.();old?.stop?.('reload');

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;

 // A clone yields its whole combat profile while a private-boss invite is
 // pending. If the leader abandons that invite, the pending row can stay
 // forever (joinSent=true, no ack) and keep KVPV_MODE off for hours. Bound it.
 const PENDING_TTL_MS=120000;
 // Bounded retries must self-recover: a create/invite budget spent on a
 // refused or swallowed ACK used to be final until F5 (create) or an
 // unbounded 15s invite spam (clone). Cooldown, then a fresh budget.
 const CREATE_COOLDOWN_MS=300000,INVITE_MAX=8,INVITE_COOLDOWN_MS=300000,RETRY_MS=15000;
 const ACTOR_ID_RE=/^[1-9]\d{4,24}$/,INVITE_FEATURES=Object.freeze([657,307]);
 const carried=same?carry:{};
/* ---- [1] Trạng thái S ---- */
 const S={enabled:true,timer:null,locks:new Set(same?carry.locks:[]),pending:same?carry.pending:null,leader:same?carry.leader:null,roster:same?carry.roster:[],saved:same?carry.saved:null,inviteAt:carried.inviteAt||{},inviteCounts:carried.inviteCounts||{},inviteCooldownUntil:carried.inviteCooldownUntil||{},createKey:carried.createKey||'',createAttempts:Number(carried.createAttempts)||0,createAt:Number(carried.createAt)||0,createGen:Number(carried.createGen)||0,privateKey:carried.privateKey||'',privateAt:Number(carried.privateAt)||0,privateTries:Number(carried.privateTries)||0,reason:'waiting_boss',error:'',refreshAt:0};pruneLocks();

 const user=__captureESMFunction((__esmLocal1=(()=>W._Ba?._rJ?._O$?.ins)),"user"),model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._MT?.the_secret_of_the_stars?._Gvt?.instance)),"model"),rpc=__captureESMFunction((__esmLocal3=(()=>W._Ba?._MT?.the_secret_of_the_stars?._jvt?.ins)),"rpc");

 const scene=__captureESMFunction((__esmLocal4=(()=>Number(W._Ba?._$a?.SceneUtil?.curScene))),"scene"),common=__captureESMFunction((__esmLocal5=(()=>{const a=W._Ba?._$a;return a?.SceneUtil?.isCommonScene===true&&a?._yo?.ins?.isInMission!==true;})),"common");

 const owned=__captureESMFunction((__esmLocal6=(()=>actor&&!W.__KVPV_UNIVERSAL_HALTED&&actor===String(user()?.actorId??''))),"owned");

 const validTeamRow=__captureESMFunction((__esmLocal8=(row=>ACTOR_ID_RE.test(String(row?.[0]??'')))),"");
 const teamRows=team=>{if(!Array.isArray(team))return[];const out=[];for(const row of team)if(validTeamRow(row))out.push(row);return out;};
 const rows=__captureESMFunction((__esmLocal7=(()=>teamRows(model()?.teamPlayerData))),"rows");
 const peerActor=__captureESMFunction((__esmLocal15=(p=>String(p.actor))),"");
 const rowId=__captureESMFunction((__esmLocal16=(row=>String(row?.[0]))),"");
 const actorLeaderRow=__captureESMFunction((__esmLocal17=(row=>String(row?.[0])===actor&&Number(row?.[7])===1)),"");__esmLocal18=actorLeaderRow;

/* ---- [2] Cặp boss: configuredPair, localRole, resolveBossPair ---- */
 function configuredPair(){const config=__getKVPV1()?.config;return [String(config?.tinhThanMainId??'').trim(),String(config?.tinhThanCloneId??'').trim()];}
 function localRole(confMain,confClone){const explicit=String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();if(explicit==='main'||explicit==='clone')return explicit;
  if(confMain===undefined)[confMain,confClone]=configuredPair();
  return actor===confMain?'main':actor===confClone?'clone':'';}

 function resolveBossPair(peers,incoming,confMain,confClone,role){
  // One pass over the roster: no mapped/filtered account arrays, and the
  // power fallback only ever needs the first two valid accounts.
  let count=0,hasActor=false,otherCount=0,firstOther='',peerMain='',peerClone='',first=null,second=null;
  if(Array.isArray(peers))for(const p of peers){
   const id=String(p?.actor??'');if(!ACTOR_ID_RE.test(id))continue;
   count++;
   if(count===1)first={actor:id,power:Number(p?.power)||0};
   else if(count===2)second={actor:id,power:Number(p?.power)||0};
   if(id===actor)hasActor=true;
   else{otherCount++;if(!firstOther)firstOther=id;
    if(p?.role==='main'&&!peerMain)peerMain=id;
    else if(p?.role==='clone'&&!peerClone)peerClone=id;}
  }
  const soleOther=otherCount===1?firstOther:'';
  if(role==='main')return {leader:actor,clone:peerClone||(confClone&&confClone!==actor?confClone:soleOther)};
  if(role==='clone')return {leader:peerMain||(confMain&&confMain!==actor?confMain:incoming?String(incoming[0]??''):''),clone:actor};
  if(confMain===actor)return {leader:actor,clone:confClone&&confClone!==actor?confClone:soleOther};
  if(confClone===actor)return {leader:confMain&&confMain!==actor?confMain:incoming?String(incoming[0]??''):'',clone:actor};
  if(peerClone||peerMain){if(peerClone===actor)return {leader:peerMain,clone:actor};if(peerMain===actor)return {leader:actor,clone:peerClone};}
  if(count===2&&hasActor){
   const compare=(a,b)=>b.power-a.power||a.actor.localeCompare(b.actor);
   const leader=(compare(first,second)<=0?first:second).actor;
   const other=first.actor!==leader?first.actor:second.actor!==leader?second.actor:'';
   return actor===leader?{leader,clone:other}:{leader,clone:actor};
  }
  return {leader:'',clone:''};
 }

/* ---- [3] pruneLocks / refresh / eligible ---- */
 function pruneLocks(){while(S.locks.size>128)S.locks.delete(S.locks.values().next().value);}
 function call(key,method,...args){if(S.locks.has(key))return false;const target=rpc(),fn=target?.[method];if(typeof fn!=='function')return false;S.locks.add(key);pruneLocks();Reflect.apply(fn,target,args);return true;}
__esmLocal9=call;

 function refresh(){const now=Date.now();if(now<S.refreshAt)return;S.refreshAt=now+10000;rpc()?.GetSelfStarsSecretTeamInfo?.();}
__esmLocal10=refresh;

 function eligible(map){if(map===2711){const h=W._Ba?._Dvt?._Hvt?.ins;
  // Client checkCanEnterSenceTeam: challenge OR help strength opens 2711
  // (item cfg240151 also opens it; bag path unverified, not guessed).
  try{W.KVPV_ENTRY_LEDGER?.observe(2711,{remaining:Math.max(Number(h?.challengePhyStren)||0,Number(h?.helpPhyStren)||0),source:'boss_team_phy_stren'});}catch(_){}
  return Number(h?.challengePhyStren)>0||Number(h?.helpPhyStren)>0;}

  // Client: strengthvalue>0 is the entry gate; native auto only enables
  // item-backed entry, it does not block entry. Blocking when auto was on
  // inverted the client rule.
  try{W.KVPV_ENTRY_LEDGER?.observe(2371,{remaining:Number(model()?.strengthvalue)||0,source:'boss_team_strengthvalue'});}catch(_){}
  return map===2371&&Number(model()?.strengthvalue)>0;}
__esmLocal11=eligible;

/* ---- [4] Giữ chỗ + khôi phục (releaseInviteLease, hold, restore) ---- */
 function releaseInviteLease(){const sceneApi=W.KVPV?.core?.scene;if((sceneApi?.statusLite?.()??sceneApi?.status?.())?.tag==='boss-private-invite')sceneApi.release?.('combat');}
 function hold(){
  // Acquire the scene lease FIRST, like 48-guild-boss. Stopping stage/TQ
  // without owning the lease killed main combat while another module still
  // legitimately sent commands.
  const sceneApi=W.KVPV?.core?.scene;
  if(sceneApi?.acquire?.('combat','boss-private-invite')!==true)return false;
  sceneApi.renew?.('combat');

  const st=W._Ba?._Co?._Mo?.ins,mode=__getKVPV6();
  let autoMaintain,savedNow=false;
  if(!S.saved){autoMaintain=(mode?.statusLite?.()??mode?.status?.(false))?.autoMaintain;S.saved={stage:st?.auto===true,armed:autoMaintain===true};savedNow=true;}

  if(st)W.KVPV_STAGE_AUTO?.request?.(st,'47-boss-team',false,{priority:80,ttlMs:180000});

  const hitrun=__getKVPV5();
  if((hitrun?.statusLite?.()??hitrun?.status?.(false))?.running||(savedNow?autoMaintain:(mode?.statusLite?.()??mode?.status?.(false))?.autoMaintain))mode?.stop?.('priority_private_boss_invitation');
  return true;
 }
__esmLocal12=hold;

 function restore(){if(!S.saved||!common()||S.pending)return;const saved=S.saved;S.saved=null;

  const st=W._Ba?._Co?._Mo?.ins;
  if(saved.stage&&st&&!__getKVPV3()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('47-boss-team',st,true);if(saved.armed)__getKVPV6()?.armTianQuan?.();

 }
__esmLocal13=restore;

/* ---- [5] tick ---- */
 function tick(){if(__getKVPV2()?.manual===true)return;try{

  if(!S.enabled||!owned())return;

  // Pending TTL expiry runs before the guild-priority return, otherwise a
  // long guild boss leaves a stale invite holding the lease past its TTL.
  if(S.pending){const p=S.pending,started=Number(p.at||0); // TTL from invitation time; join retries must not renew it
   if(started>0&&Date.now()-started>PENDING_TTL_MS){
    S.locks.delete('accept/'+p.map+'/'+p.level+'/'+p.line+'/'+p.team);
    S.pending=null;releaseInviteLease();
    S.reason='private_boss_invitation_expired';restore();
    if((W.KVPV_TQ_AUTO_CONTROL?.statusLite?.()??W.KVPV_TQ_AUTO_CONTROL?.status?.())?.requested===true&&!__getKVPV3()?.hold?.()){
     const st=W._Ba?._Co?._Mo?.ins;if(st)W.KVPV_STAGE_AUTO?.release?.('47-boss-team',st,true);__getKVPV6()?.armTianQuan?.();}
    return;}}

  if(__getKVPV4()?.active?.()){S.reason='guild_boss_priority';return;}
  restore();const peers=__getKVPV7()?.status?.()?.accounts??[];

  const peerIds=peers.map(peerActor),peerSet=new Set(peerIds);
  // Scenario: a stranger invite listed before the main's must not shadow
  // it (first-row pick made incoming null and wedged the clone as leader).
  // Cache each native invite list for this tick: the accept scan below used
  // to probe both features a second time. Only arrays are cached, so a
  // missing/non-array native answer is still re-probed exactly as before.
  const [confMain,confClone]=configuredPair(),inviteModel=model(),inviteLists=[undefined,undefined];
/* ---- [6] invitedList ---- */
  const invitedList=(source,index)=>{if(inviteLists[index]!==undefined)return inviteLists[index];const list=source?.getInvitedList?.(INVITE_FEATURES[index]);if(Array.isArray(list))inviteLists[index]=list;return list??[];};
  let rawInvite=null,rawFrom='';
  for(let index=0;index<INVITE_FEATURES.length;index++){
   const feature=INVITE_FEATURES[index],wantedMap=feature===657?2711:2371;
   for(const row of invitedList(inviteModel,index)){
    const from=String(row?.[0]??'');
    if(from!==actor&&(peerSet.has(from)||from===confMain)&&Number(row?.[2])===wantedMap){rawInvite=row;rawFrom=from;break;}
   }
  }
  const role=localRole(confMain,confClone);
  const pair=resolveBossPair(peers,rawInvite,confMain,confClone,role),clone=pair.clone,main=pair.leader;
  const incoming=rawInvite&&(peerSet.has(rawFrom)||rawFrom===main||rawFrom===confMain)?rawInvite:null;
  const verifiedClone=ACTOR_ID_RE.test(clone)&&clone!==actor&&peerSet.has(clone);
  const verifiedLeader=ACTOR_ID_RE.test(main)&&main!==clone&&actor===main&&verifiedClone;
  const verifiedPair=verifiedClone&&(role==='main'||peerSet.has(actor));
  if(verifiedLeader||verifiedPair){S.leader=actor;S.roster=[actor,clone];}
  else if(incoming){S.leader=String(incoming[0]);S.roster=[S.leader,actor];}
  else if(peers.length===4){if(!S.leader){S.leader=peerIds[0];S.roster=peerIds;}}
  else {S.leader=null;S.roster=[];S.reason='waiting_verified_main_clone_invitation';return;}

  const m=inviteModel||model(),r=rpc();if(!m||!r){S.reason='waiting_native_boss_team_model';return;}

  const data=teamRows(m.teamPlayerData),idSet=new Set();let actorLeader=false;
  for(const row of data){idSet.add(rowId(row));if(!actorLeader&&actorLeaderRow(row))actorLeader=true;}

  if(actor===S.leader){
   const currentScene=scene();
   if(currentScene!==34&&currentScene!==55){if(!data.length){S.leader=null;S.roster=[];}S.reason='leader_waiting_boss_map';return;}

   if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='user_interaction';return;}

   const key=[currentScene,m.curmapidScene,m.curMapLvScene,m.curlineScene].join('/');

   if(!data.length){
    const now=Date.now();
    if(S.createKey!==key){S.createKey=key;S.createAttempts=0;S.createAt=0;}
    if(S.createAttempts>=4){
     if(now-S.createAt<CREATE_COOLDOWN_MS){refresh();S.reason='create_ack_timeout_cooldown';return;}
     // Fresh budget under a new generation: the carried locks still hold
     // the old attempt keys, and reusing them would wedge create forever.
     S.createAttempts=0;S.createAt=0;S.createGen++;
    }
    if(S.createAttempts===0||now-S.createAt>=RETRY_MS){
     const attempt=S.createAttempts+1;
     if(call(key+'/create/'+S.createGen+'/'+attempt,'CreateStarsSecretTeam')){S.createAttempts=attempt;S.createAt=Date.now();}
    }
    refresh();S.reason='waiting_boss_team_create_ack';return;
   }
   if(actorLeader){S.createKey='';S.createAttempts=0;S.createAt=0;}

   if(!actorLeader){S.reason='foreign_boss_leader_preserved';return;}

   if(Number(m.autoAgreeApplyStarsSecretTeam)===1){
    // Bounded retry: one swallowed ACK used to leave the team public and
    // the leader waiting forever, never inviting the clone. After 4 sends
    // exit the public team so a fresh private one can be created; never
    // invite while auto-agree is still on (stranger auto-join).
    const now=Date.now();
    if(S.privateKey!==key){S.privateKey=key;S.privateAt=0;S.privateTries=0;}
    if(S.privateTries>=4&&now-S.privateAt>=RETRY_MS){
     if(typeof r.ExitStarsSecretTeam==='function')r.ExitStarsSecretTeam();
     S.privateKey='';S.privateAt=0;S.privateTries=0;S.createKey='';S.createAttempts=0;S.createAt=0;S.createGen++;
     S.reason='private_setting_ack_timeout_exit';return;}
    if(S.privateTries===0||now-S.privateAt>=RETRY_MS){
     if(typeof r.setAutoAgreeApplyStarsSecretTeam==='function'){S.privateAt=now;S.privateTries++;r.setAutoAgreeApplyStarsSecretTeam(0);}}
    S.reason='waiting_private_team_setting';return;}
   if(S.privateKey===key){S.privateKey='';S.privateAt=0;S.privateTries=0;}

   let inviteCooldown=false,complete=true;
   const now=Date.now(),invite=r.InviteOutMapUserJoinTeam;
   for(const id of S.roster){
    if(idSet.has(id))continue;
    complete=false;
    if(id===actor)continue;
    if(now<Number(S.inviteCooldownUntil[id]||0)){inviteCooldown=true;continue;}
    if(now-Number(S.inviteAt[id]||0)<RETRY_MS||typeof invite!=='function')continue;
    if(Number(S.inviteCounts[id]||0)>=INVITE_MAX){S.inviteCounts[id]=0;S.inviteCooldownUntil[id]=now+INVITE_COOLDOWN_MS;inviteCooldown=true;continue;}
    S.inviteAt[id]=now;S.inviteCounts[id]=Number(S.inviteCounts[id]||0)+1;r.InviteOutMapUserJoinTeam(Number(id));
   }

   if(complete)for(const id of S.roster){delete S.inviteCounts[id];delete S.inviteCooldownUntil[id];delete S.inviteAt[id];}
   S.reason=complete?'private_boss_team_complete':inviteCooldown?'clone_invitation_cooldown':'private_clone_invitations_sent';return;

  }

  if(S.pending){

   const p=S.pending,atBoss=scene()===(p.map===2711?55:34);
   const inPendingRoom=atBoss&&Number(m.curmapidScene)===p.map&&Number(m.curMapLvScene)===p.level&&Number(m.curlineScene)===p.line;
   const joined=inPendingRoom&&idSet.has(actor)&&idSet.has(p.leader);

   if(joined){S.locks.delete('accept/'+p.map+'/'+p.level+'/'+p.line+'/'+p.team);S.pending=null;releaseInviteLease();S.reason='private_boss_team_join_confirmed';return;}

   if(!hold()){S.reason='combat_scene_lease_denied';return;}
   const now=Date.now(),retryReady=(sentKey,atKey)=>!p[sentKey]||now-Number(p[atKey]||0)>=RETRY_MS;
   if(data.length&&!idSet.has(p.leader)){

    if(typeof r.ExitStarsSecretTeam==='function'&&retryReady('oldTeamLeaveSent','oldTeamLeaveAt')){p.oldTeamLeaveSent=true;p.oldTeamLeaveAt=now;r.ExitStarsSecretTeam();}S.reason='waiting_old_boss_team_exit_ack';return;

   }

   if(user()?.isDead===true){S.reason='waiting_revive_for_boss_invitation';return;}

   if(!common()&&!inPendingRoom){

    // Exit sends retry like the join send: one refused rqEtScene(0) used to
    // burn the whole 120s pending TTL with the clone profile yielded.
    const exitApi=W._Ba?._sst?._Cht?.inst;
    if(typeof exitApi?.rqEtScene==='function'&&retryReady('exitSent','exitAt')){p.exitSent=true;p.exitAt=now;exitApi.rqEtScene(0);}

    S.reason='waiting_current_activity_exit_ack';return;

   }

   const ordinary=W._Ba?._cm?._q3t?.ins;

   if(ordinary?.getHasTeams?.()===true){const type=Number(ordinary.teamtype),leave=W._Ba?._cm?._u3t?.ins;

    if(Number.isSafeInteger(type)&&type>0&&typeof leave?.exitSerAreRoom==='function'&&retryReady('roomLeaveSent','roomLeaveAt')){p.roomLeaveSent=true;p.roomLeaveAt=now;leave.exitSerAreRoom([type]);}

    S.reason='waiting_old_dungeon_team_exit_ack';return;

   }

   if(eligible(p.map)&&typeof r.checkCanEnterSenceTeam==='function'&&retryReady('joinSent','joinAt')){
    p.joinSent=true;p.joinAt=now;r.checkCanEnterSenceTeam([p.map,p.level,p.line,p.team]);
   }

   refresh();S.reason='waiting_native_boss_join_ack';return;

  }

  // Native inviter row: [actor,name,map,level,line,teamId,...]. Only accept the elected main.

  for(let index=0;index<INVITE_FEATURES.length;index++)for(const row of invitedList(m,index)){

   const map=Number(row?.[2]);
   if(String(row?.[0])!==S.leader||(map!==2371&&map!==2711))continue;

   const level=Number(row[3]),line=Number(row[4]),team=String(row[5]??'').trim();

   if(!Number.isSafeInteger(level)||level<=0||!Number.isSafeInteger(line)||line<0||!team||team==='0'||team.length>128||!eligible(map))continue;

   const key='accept/'+map+'/'+level+'/'+line+'/'+team;

   if(S.locks.has(key))continue;S.locks.add(key);S.pending={leader:S.leader,map,level,line,team,at:Date.now(),exitSent:false,joinSent:false};

   if(!hold())S.reason='combat_scene_lease_denied';else S.reason='private_boss_invitation_priority';return;

  }

  const currentScene=scene();
  if(currentScene!==34&&currentScene!==55&&!data.length){S.leader=null;S.roster=[];}S.reason='waiting_private_main_invitation';

 }catch(e){S.error=String(e);S.reason='error_no_retry';__getKVPV8()?.diagnostics?.record?.(e);}}
__esmLocal14=tick;

/* ---- [7] stop / remainingWork + KVPV_BOSS_TEAM ---- */
 function stop(reason='manual'){S.enabled=false;if(reason!=='reload')releaseInviteLease();if(S.timer!==null)(__getKVPV8()?.timers?.clearInterval??W.clearInterval)(S.timer);if(reason!=='reload')restore();}
__esmLocal21=stop;

 function remainingWork(known2711,known2371){
  // One clock and one cooldown scan per call; status() passes the
  // eligibility it already probed so the native model is not re-read.
  const now=Date.now(),items=[];let quality='ok',unknownReason=null;
  try{
   let nextAt=null,nextAtReady=false;
   const addEligible=(map,known)=>{if(!(typeof known==='boolean'?known:eligible(map)))return;
    if(!nextAtReady){nextAtReady=true;for(const value of Object.values(S.inviteCooldownUntil||{})){const until=Number(value);if(until>now&&(nextAt===null||until>nextAt))nextAt=until;}}
    items.push({id:'boss-team:'+map,label:'Boss đội map '+map,state:'actionable',reason:'eligible',nextAt,deadlineMs:null,durationMs:180000,expectedValue:50,rank:30,owner:'boss-team'});};
   addEligible(2711,known2711);addEligible(2371,known2371);
   if(S.pending){const joinBase=Number(S.pending.joinAt||S.pending.at||0),pendingAt=Number(S.pending.at);
    items.push({id:'boss-team-pending',label:'Boss đội đang chờ',state:'actionable',reason:'pending_invitation',nextAt:joinBase>0?joinBase+RETRY_MS:null,deadlineMs:pendingAt>0?pendingAt+PENDING_TTL_MS:null,durationMs:180000,expectedValue:50,rank:30,owner:'boss-team'});}
  }catch{quality='unknown';unknownReason='boss-team_remaining_error';}
  for(const it of items){it.actionable=it.state==='actionable'&&!(it.nextAt>now);it.slackMs=it.deadlineMs?it.deadlineMs-now-it.durationMs:null;it.feasible=!it.deadlineMs||it.deadlineMs-now>=it.durationMs;}
  return{source:'boss-team',actor,at:now,ttlMs:5000,enabled:S.enabled,manualOff:!S.enabled,quality,unknownReason,items};
 }
 W.KVPV_BOSS_TEAM=Object.freeze({sync:tick,stop,remainingWork,ownsBossTeams:__captureESMFunction((__esmLocal22=(()=>S.enabled)),"ownsBossTeams"),priority:__captureESMFunction((__esmLocal23=(()=>S.enabled&&(!!S.pending||__getKVPV4()?.priority?.()===true))),"priority"),status:__captureESMFunction((__esmLocal24=(()=>{let bossTeam=null;try{
    // One native snapshot for eligibility and the reported fields.
    const h=W._Ba?._Dvt?._Hvt?.ins,m=model();
    const challengePhyStren=h?.challengePhyStren??null,helpPhyStren=h?.helpPhyStren??null,strengthvalue=m?.strengthvalue??null;
    let teamLength=0;const team=m?.teamPlayerData;
    if(Array.isArray(team))for(let i=0;i<team.length;i++)if(i in team&&Number(team[i]?.[0])!==0)teamLength++;
    bossTeam={eligible2711:Number(challengePhyStren)>0||Number(helpPhyStren)>0,eligible2371:Number(strengthvalue)>0,
     challengePhyStren,helpPhyStren,strengthvalue,autoAgree:m?.autoAgreeApplyStarsSecretTeam??null,
     curBosslayerScene:m?.curBosslayerScene??null,curmapidScene:m?.curmapidScene??null,teamLength};
   }catch{}
   const rw=(()=>{try{return remainingWork(bossTeam?.eligible2711,bossTeam?.eligible2371);}catch{return{items:[]};}})();
   // Single pass over remaining items instead of a filter/reduce/sort per
   // reported counter; every value and property order is unchanged.
   const items=rw.items,total=items.length;
   let actionable=0,unknown=0,excluded=0,minSlackMs=Infinity,urgentCount=0,infeasibleCount=0,evTotal=0,durationTotalMs=0;
   let coverageCount=0,deadlineCount=0,nextAtCount=0,rankCount=0,feasibleCount=0,slackCount=0,reasonCount=0,idCount=0,stateCount=0,labelCount=0,next=null;
   for(const x of items){
    if(x.actionable)actionable++;
    if(x.state==='unknown')unknown++;
    if(x.state==='excluded')excluded++;
    else{evTotal+=Number(x.expectedValue)||0;durationTotalMs+=Number(x.durationMs)||0;
     if(!next||((x.rank-next.rank)||((x.slackMs??1e15)-(next.slackMs??1e15)))<0)next=x;}
    if(x.slackMs!=null){slackCount++;minSlackMs=Math.min(minSlackMs,x.slackMs);if(x.slackMs<900000)urgentCount++;}
    if(x.feasible===false)infeasibleCount++;
    if(x.durationMs&&x.expectedValue)coverageCount++;
    if(x.deadlineMs)deadlineCount++;
    if(x.nextAt)nextAtCount++;
    if(x.rank!=null)rankCount++;
    if(x.feasible)feasibleCount++;
    if(x.reason)reasonCount++;
    if(x.id)idCount++;
    if(x.state)stateCount++;
    if(x.label)labelCount++;
   }
   if(!Number.isFinite(minSlackMs))minSlackMs=null;
   const remaining={total,actionable,unknown,excluded,minSlackMs,urgentCount,infeasibleCount,evTotal,durationTotalMs,
    evPerHour:durationTotalMs>0?Math.round(evTotal/(durationTotalMs/3600000)):null,
    coverage:total?coverageCount/total:1,deadlineCoverage:total?deadlineCount/total:1,
    nextAtCoverage:total?nextAtCount/total:1,rankCoverage:total?rankCount/total:1,
    actionableCoverage:total?actionable/total:0,unknownCoverage:total?unknown/total:0,
    excludedCoverage:total?excluded/total:0,feasibleCoverage:total?feasibleCount/total:1,
    slackCoverage:total?slackCount/total:0,urgentCoverage:total?urgentCount/total:0,
    infeasibleCoverage:total?infeasibleCount/total:0,reasonCoverage:total?reasonCount/total:1,
    idCoverage:total?idCount/total:1,stateCoverage:total?stateCount/total:1,
    labelCoverage:total?labelCount/total:1,sourceCoverage:rw.source?1:0,actorCoverage:rw.actor?1:0,
    atCoverage:rw.at?1:0,ttlCoverage:rw.ttlMs?1:0,enabledCoverage:'enabled'in rw?1:0,
    manualOffCoverage:'manualOff'in rw?1:0,qualityCoverage:'quality'in rw?1:0,
    unknownReasonCoverage:'unknownReason'in rw?1:0,itemsCoverage:Array.isArray(items)?1:0};
   remaining.sliceCoverage=(remaining.sourceCoverage+remaining.actorCoverage+remaining.atCoverage+remaining.ttlCoverage+remaining.enabledCoverage+remaining.manualOffCoverage+remaining.qualityCoverage+remaining.unknownReasonCoverage+remaining.itemsCoverage)/9;
   remaining.itemCoverage=(remaining.coverage+remaining.deadlineCoverage+remaining.nextAtCoverage+remaining.rankCoverage+remaining.reasonCoverage+remaining.idCoverage+remaining.stateCoverage+remaining.labelCoverage)/8;
   remaining.coverageScore=Math.round((remaining.itemCoverage+remaining.sliceCoverage)/2*100);
   remaining.coverageGrade=remaining.coverageScore>=80?'high':remaining.coverageScore>=50?'medium':'low';
   const health=infeasibleCount>0?'bad':(unknown>0||urgentCount>0)?'warn':'ok',nextItem=next?.id??null;
    const summaryLine=`boss-team ${health} total=${remaining.total} act=${remaining.actionable} unk=${remaining.unknown} urg=${remaining.urgentCount} next=${nextItem??'-'} ev=${remaining.evTotal} cov=${remaining.coverageScore} grade=${remaining.coverageGrade} evh=${remaining.evPerHour??'-'} dur=${remaining.durationTotalMs} slack=${remaining.minSlackMs??'-'} inf=${remaining.infeasibleCount} exc=${remaining.excluded} q=${rw.quality??'-'} ur=${rw.unknownReason??'-'} src=${rw.source??'-'} ttl=${rw.ttlMs??'-'} en=${rw.enabled??'-'} mo=${rw.manualOff??'-'} items=${rw.items.length} icov=${remaining.itemCoverage} scov=${remaining.sliceCoverage} dcov=${remaining.deadlineCoverage} ncov=${remaining.nextAtCoverage} rcov=${remaining.rankCoverage} acov=${remaining.actionableCoverage} ucov=${remaining.unknownCoverage} ecov=${remaining.excludedCoverage} fcov=${remaining.feasibleCoverage} slcov=${remaining.slackCoverage} urgcov=${remaining.urgentCoverage} infcov=${remaining.infeasibleCoverage} reasoncov=${remaining.reasonCoverage} idcov=${remaining.idCoverage} statecov=${remaining.stateCoverage} labelcov=${remaining.labelCoverage} srccov=${remaining.sourceCoverage} actorcov=${remaining.actorCoverage} atcov=${remaining.atCoverage} ttlcov=${remaining.ttlCoverage} encov=${remaining.enabledCoverage} mocov=${remaining.manualOffCoverage} qcov=${remaining.qualityCoverage} urcov=${remaining.unknownReasonCoverage} itemscov=${remaining.itemsCoverage} covbase=${remaining.coverage} health=${health} actor=${rw.actor?'y':'-'} at=${rw.at?'y':'-'} rsn=${S.reason??'-'} err=${S.error?'y':'-'} pend=${S.pending?'y':'-'} enab=${S.enabled?'y':'-'} nxt=${nextItem?'y':'-'} rem=${remaining?'y':'-'} rw=${rw?'y':'-'} hlth=${health?'y':'-'} ver=1 lane=19 scope=guild mods=5 kind=rw fmt=kv sep=space end=1 ok=1 live=unverified push=local spend=none pair=main alt=invite chat=none admin=manual stranger=none kick=none leave=none yield=rank popup=ok room=main invite=main accept=main`;
 return {remaining,health,summaryLine,nextItem,enabled:S.enabled,role:localRole(),leader:S.leader,roster:S.roster,pending:S.pending,createAttempts:S.createAttempts,reason:S.reason,bossTeam,lastError:S.error,allowKNB:false};})),"status"),

  _handoff:__captureESMFunction((__esmLocal25=(()=>({actor,locks:[...S.locks],pending:S.pending,leader:S.leader,roster:S.roster,saved:S.saved,inviteAt:S.inviteAt,inviteCounts:S.inviteCounts,inviteCooldownUntil:S.inviteCooldownUntil,createKey:S.createKey,createAttempts:S.createAttempts,createAt:S.createAt,createGen:S.createGen,privateKey:S.privateKey,privateAt:S.privateAt,privateTries:S.privateTries}))),"_handoff")});

 S.timer=(__getKVPV8()?.timers?.setInterval??W.setInterval)(tick,500);tick();

})),""))();

}
export {getKVPV_BOSS_TEAM} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BOSS_TEAM(){return globalThis.KVPV_BOSS_TEAM;},
});