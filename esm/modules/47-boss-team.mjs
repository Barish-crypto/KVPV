/* ===== KVPV SRC =====
 * Đội boss riêng Ma Thần và Tinh Thần. KVPV_BOSS_TEAM.
 * Model và rpc thuộc the_secret_of_the_stars. Clone chỉ nhường việc đang làm khi lời mời trưởng nhóm đã kiểm.
 * Chấm đỏ 682 chọn tầng Ma Thần cao nhất bằng thể lực miễn phí, rồi module này tạo phòng map 2711 và mời clone. Clone tự nhận lời mời đã xác minh.
 * Main/clone được xác định từ companionRole do coordinator phát thanh; không cần ID cố định.
 * Không dùng KNB và không dùng vật phẩm hồi thể lực.
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_GUILD_BOSS as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_MODE as __getKVPV6,getKVPV_TEAM_COORDINATOR as __getKVPV7,getKVPV_V1 as __getKVPV8} from '../api.mjs';
export function call_KVPV_BOSS_TEAM_sync(...args){const target=globalThis["KVPV_BOSS_TEAM"];const fn=globalThis["KVPV_BOSS_TEAM"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_stop(...args){const target=globalThis["KVPV_BOSS_TEAM"];const fn=globalThis["KVPV_BOSS_TEAM"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_ownsBossTeams(...args){const target=globalThis["KVPV_BOSS_TEAM"];const fn=globalThis["KVPV_BOSS_TEAM"]?.["ownsBossTeams"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.ownsBossTeams is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_priority(...args){const target=globalThis["KVPV_BOSS_TEAM"];const fn=globalThis["KVPV_BOSS_TEAM"]?.["priority"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.priority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM_status(...args){const target=globalThis["KVPV_BOSS_TEAM"];const fn=globalThis["KVPV_BOSS_TEAM"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_TEAM__handoff(...args){const target=globalThis["KVPV_BOSS_TEAM"];const fn=globalThis["KVPV_BOSS_TEAM"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_BOSS_TEAM._handoff is not available");return Reflect.apply(fn,target,args);}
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
 const CREATE_COOLDOWN_MS=300000,INVITE_MAX=8,INVITE_COOLDOWN_MS=300000;
 const S={enabled:true,timer:null,locks:new Set(same?carry.locks:[]),pending:same?carry.pending:null,leader:same?carry.leader:null,roster:same?carry.roster:[],saved:same?carry.saved:null,inviteAt:same&&carry.inviteAt?carry.inviteAt:{},inviteCounts:same&&carry.inviteCounts?carry.inviteCounts:{},inviteCooldownUntil:same&&carry.inviteCooldownUntil?carry.inviteCooldownUntil:{},createKey:same?carry.createKey||'':'',createAttempts:same?Number(carry.createAttempts)||0:0,createAt:same?Number(carry.createAt)||0:0,createGen:same?Number(carry.createGen)||0:0,privateKey:same?carry.privateKey||'':'',privateAt:same?Number(carry.privateAt)||0:0,privateTries:same?Number(carry.privateTries)||0:0,reason:'waiting_boss',error:'',refreshAt:0};while(S.locks.size>128)S.locks.delete(S.locks.values().next().value);

 const user=__captureESMFunction((__esmLocal1=(()=>W._Ba?._rJ?._O$?.ins)),"user"),model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._MT?.the_secret_of_the_stars?._Gvt?.instance)),"model"),rpc=__captureESMFunction((__esmLocal3=(()=>W._Ba?._MT?.the_secret_of_the_stars?._jvt?.ins)),"rpc");

 const scene=__captureESMFunction((__esmLocal4=(()=>Number(W._Ba?._$a?.SceneUtil?.curScene))),"scene"),common=__captureESMFunction((__esmLocal5=(()=>W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true)),"common");

 const owned=__captureESMFunction((__esmLocal6=(()=>actor&&actor===String(user()?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

 const rows=__captureESMFunction((__esmLocal7=(()=>Array.isArray(model()?.teamPlayerData)?model().teamPlayerData.filter(__captureESMFunction((__esmLocal8=(row=>/^[1-9]\d{4,24}$/.test(String(row?.[0]??'')))),"")):[])),"rows");

 function localRole(){const explicit=String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();if(explicit==='main'||explicit==='clone')return explicit;
  const main=String(__getKVPV1()?.config?.tinhThanMainId??'').trim(),clone=String(__getKVPV1()?.config?.tinhThanCloneId??'').trim();
  return actor===main?'main':actor===clone?'clone':'';}

 function resolveBossPair(peers,incoming){
  const accounts=(Array.isArray(peers)?peers:[]).map(p=>({actor:String(p?.actor??''),role:p?.role==='main'||p?.role==='clone'?p.role:'',power:Number(p?.power)||0})).filter(p=>/^[1-9]\d{4,24}$/.test(p.actor));
  const others=accounts.filter(p=>p.actor!==actor),ids=accounts.map(p=>p.actor);
  const confMain=String(__getKVPV1()?.config?.tinhThanMainId??'').trim(),confClone=String(__getKVPV1()?.config?.tinhThanCloneId??'').trim();
  const peerMain=accounts.find(p=>p.role==='main'&&p.actor!==actor)?.actor??'';
  const peerClone=accounts.find(p=>p.role==='clone'&&p.actor!==actor)?.actor??'';
  const role=localRole();
  if(role==='main')return {leader:actor,clone:peerClone||(confClone&&confClone!==actor?confClone:others.length===1?others[0].actor:'')};
  if(role==='clone')return {leader:peerMain||(confMain&&confMain!==actor?confMain:incoming?String(incoming[0]??''):''),clone:actor};
  if(confMain===actor)return {leader:actor,clone:confClone&&confClone!==actor?confClone:others.length===1?others[0].actor:''};
  if(confClone===actor)return {leader:confMain&&confMain!==actor?confMain:incoming?String(incoming[0]??''):'',clone:actor};
  if(peerClone||peerMain){if(peerClone===actor)return {leader:peerMain,clone:actor};if(peerMain===actor)return {leader:actor,clone:peerClone};}
  if(accounts.length===2&&ids.includes(actor)){
   const sorted=[...accounts].sort((a,b)=>b.power-a.power||a.actor.localeCompare(b.actor));
   const leader=sorted[0]?.actor??actor,other=sorted.find(p=>p.actor!==leader)?.actor??'';
   return actor===leader?{leader,clone:other}:{leader,clone:actor};
  }
  return {leader:'',clone:''};
 }

 function pruneLocks(){while(S.locks.size>128)S.locks.delete(S.locks.values().next().value);}
 function call(key,method,...args){if(S.locks.has(key)||typeof rpc()?.[method]!=='function')return false;S.locks.add(key);pruneLocks();rpc()[method](...args);return true;}
__esmLocal9=call;


 function refresh(){if(Date.now()<S.refreshAt)return;S.refreshAt=Date.now()+10000;rpc()?.GetSelfStarsSecretTeamInfo?.();}
__esmLocal10=refresh;


 function eligible(map){if(map===2711){const h=W._Ba?._Dvt?._Hvt?.ins;
  // Client checkCanEnterSenceTeam: challenge OR help strength opens 2711
  // (item cfg240151 also opens it; bag path unverified, not guessed).
  return Number(h?.challengePhyStren)>0||Number(h?.helpPhyStren)>0;}

  // Client: strengthvalue>0 is the entry gate; native auto only enables
  // item-backed entry, it does not block entry. Blocking when auto was on
  // inverted the client rule.
  return map===2371&&Number(model()?.strengthvalue)>0;}
__esmLocal11=eligible;


 function hold(){
  // Acquire the scene lease FIRST, like 48-guild-boss. Stopping stage/TQ
  // without owning the lease killed main combat while another module still
  // legitimately sent commands.
  if(W.KVPV?.core?.scene?.acquire?.('combat','boss-private-invite')!==true)return false;
  W.KVPV?.core?.scene?.renew?.('combat');

  if(!S.saved)S.saved={stage:W._Ba?._Co?._Mo?.ins?.auto===true,armed:(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false))?.autoMaintain===true};

  const st=W._Ba?._Co?._Mo?.ins;if(st)W.KVPV_STAGE_AUTO?.request?.(st,'47-boss-team',false,{priority:80,ttlMs:180000});

  if((__getKVPV5()?.statusLite?.()??__getKVPV5()?.status?.(false))?.running||(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false))?.autoMaintain)__getKVPV6()?.stop?.('priority_private_boss_invitation');
  return true;
 }
__esmLocal12=hold;


 function restore(){if(!S.saved||!common()||S.pending)return;const saved=S.saved;S.saved=null;

  if(saved.stage&&W._Ba?._Co?._Mo?.ins&&!__getKVPV3()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('47-boss-team',W._Ba._Co._Mo.ins,true);if(saved.armed)__getKVPV6()?.armTianQuan?.();

 }
__esmLocal13=restore;


 function tick(){if(__getKVPV2()?.manual===true)return;try{

  if(!S.enabled||!owned())return;

  // Pending TTL expiry runs before the guild-priority return, otherwise a
  // long guild boss leaves a stale invite holding the lease past its TTL.
  if(S.pending){const p=S.pending,started=Number(p.at||0); // TTL from invitation time; join retries must not renew it
   if(started>0&&Date.now()-started>PENDING_TTL_MS){
    S.locks.delete('accept/'+p.map+'/'+p.level+'/'+p.line+'/'+p.team);
    S.pending=null;if((W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.tag==='boss-private-invite')W.KVPV.core.scene.release?.('combat');
    S.reason='private_boss_invitation_expired';restore();
    if((W.KVPV_TQ_AUTO_CONTROL?.statusLite?.()??W.KVPV_TQ_AUTO_CONTROL?.status?.())?.requested===true&&!__getKVPV3()?.hold?.()){
     const st=W._Ba?._Co?._Mo?.ins;if(st)W.KVPV_STAGE_AUTO?.release?.('47-boss-team',st,true);__getKVPV6()?.armTianQuan?.();}
    return;}}

  if(__getKVPV4()?.active?.()){S.reason='guild_boss_priority';return;}
  restore();const peers=__getKVPV7()?.status?.()?.accounts??[];

  const peerIds=peers.map(__captureESMFunction((__esmLocal15=(p=>String(p.actor))),""));
  // Scenario: a stranger invite listed before the main's must not shadow
  // it (first-row pick made incoming null and wedged the clone as leader).
  const confMainEarly=String(__getKVPV1()?.config?.tinhThanMainId??'').trim();
  let rawInvite=null;
  for(const feature of [657,307])for(const row of model()?.getInvitedList?.(feature)??[]){
   const map=Number(row?.[2]),from=String(row?.[0]??'');
   if(from!==actor&&(peerIds.includes(from)||from===confMainEarly)&&((feature===657&&map===2711)||(feature===307&&map===2371))){rawInvite=row;break;}
  }
  const pair=resolveBossPair(peers,rawInvite),clone=pair.clone,main=pair.leader;
  const confMain=String(__getKVPV1()?.config?.tinhThanMainId??'').trim();
  const incoming=rawInvite&&(peerIds.includes(String(rawInvite[0]))||String(rawInvite[0])===main||String(rawInvite[0])===confMain)?rawInvite:null;
  const verifiedClone=/^[1-9]\d{4,24}$/.test(clone)&&clone!==actor&&peerIds.includes(clone);
  const verifiedLeader=/^[1-9]\d{4,24}$/.test(main)&&main!==clone&&actor===main&&verifiedClone;
  const verifiedPair=verifiedClone&&(localRole()==='main'||peerIds.includes(actor));
  if(verifiedLeader||verifiedPair){S.leader=actor;S.roster=[actor,clone];}
  else if(incoming){S.leader=String(incoming[0]);S.roster=[S.leader,actor];}
  else if(peers.length===4){if(!S.leader){S.leader=peerIds[0];S.roster=peerIds;}}
  else {S.leader=null;S.roster=[];S.reason='waiting_verified_main_clone_invitation';return;}

  const m=model(),r=rpc();if(!m||!r){S.reason='waiting_native_boss_team_model';return;}

  const data=rows(),ids=data.map(__captureESMFunction((__esmLocal16=(row=>String(row?.[0]))),""));

  if(actor===S.leader){

   if(![34,55].includes(scene())){if(!data.length){S.leader=null;S.roster=[];}S.reason='leader_waiting_boss_map';return;}

   if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='user_interaction';return;}

   const key=[scene(),m.curmapidScene,m.curMapLvScene,m.curlineScene].join('/');

   if(!data.length){
    if(S.createKey!==key){S.createKey=key;S.createAttempts=0;S.createAt=0;}
    if(S.createAttempts>=4){
     if(Date.now()-S.createAt<CREATE_COOLDOWN_MS){refresh();S.reason='create_ack_timeout_cooldown';return;}
     // Fresh budget under a new generation: the carried locks still hold
     // the old attempt keys, and reusing them would wedge create forever.
     S.createAttempts=0;S.createAt=0;S.createGen++;
    }
    if(S.createAttempts===0||Date.now()-S.createAt>=15000){
     const attempt=S.createAttempts+1;
     if(call(key+'/create/'+S.createGen+'/'+attempt,'CreateStarsSecretTeam')){S.createAttempts=attempt;S.createAt=Date.now();}
    }
    refresh();S.reason='waiting_boss_team_create_ack';return;
   }
   if(ids.includes(actor)&&data.some(__captureESMFunction((__esmLocal17=(row=>String(row?.[0])===actor&&Number(row?.[7])===1)),""))){S.createKey='';S.createAttempts=0;S.createAt=0;}

   if(!data.some(__captureESMFunction((__esmLocal18=(row=>String(row?.[0])===actor&&Number(row?.[7])===1)),""))){S.reason='foreign_boss_leader_preserved';return;}

   if(Number(m.autoAgreeApplyStarsSecretTeam)===1){
    // Bounded retry: one swallowed ACK used to leave the team public and
    // the leader waiting forever, never inviting the clone. After 4 sends
    // exit the public team so a fresh private one can be created; never
    // invite while auto-agree is still on (stranger auto-join).
    if(S.privateKey!==key){S.privateKey=key;S.privateAt=0;S.privateTries=0;}
    if(S.privateTries>=4&&Date.now()-S.privateAt>=15000){
     if(typeof r.ExitStarsSecretTeam==='function')r.ExitStarsSecretTeam();
     S.privateKey='';S.privateAt=0;S.privateTries=0;S.createKey='';S.createAttempts=0;S.createAt=0;S.createGen++;
     S.reason='private_setting_ack_timeout_exit';return;}
    if(S.privateTries===0||Date.now()-S.privateAt>=15000){
     if(typeof r.setAutoAgreeApplyStarsSecretTeam==='function'){S.privateAt=Date.now();S.privateTries++;r.setAutoAgreeApplyStarsSecretTeam(0);}}
    S.reason='waiting_private_team_setting';return;}
   if(S.privateKey===key){S.privateKey='';S.privateAt=0;S.privateTries=0;}

   let inviteCooldown=false;
   for(const id of S.roster.filter(__captureESMFunction((__esmLocal19=(id=>id!==actor&&!ids.includes(id))),""))){
    if(Date.now()<Number(S.inviteCooldownUntil[id]||0)){inviteCooldown=true;continue;}
    if(Date.now()-Number(S.inviteAt[id]||0)<15000||typeof r.InviteOutMapUserJoinTeam!=='function')continue;
    if(Number(S.inviteCounts[id]||0)>=INVITE_MAX){S.inviteCounts[id]=0;S.inviteCooldownUntil[id]=Date.now()+INVITE_COOLDOWN_MS;inviteCooldown=true;continue;}
    S.inviteAt[id]=Date.now();S.inviteCounts[id]=Number(S.inviteCounts[id]||0)+1;r.InviteOutMapUserJoinTeam(Number(id));
   }

   const complete=S.roster.every(__captureESMFunction((__esmLocal20=(id=>ids.includes(id))),""));
   if(complete)for(const id of S.roster){delete S.inviteCounts[id];delete S.inviteCooldownUntil[id];delete S.inviteAt[id];}
   S.reason=complete?'private_boss_team_complete':inviteCooldown?'clone_invitation_cooldown':'private_clone_invitations_sent';return;

  }

  if(S.pending){

   const p=S.pending,atBoss=scene()===(p.map===2711?55:34),joined=atBoss&&ids.includes(actor)&&ids.includes(p.leader)&&Number(m.curmapidScene)===p.map&&Number(m.curMapLvScene)===p.level&&Number(m.curlineScene)===p.line;

   if(joined){S.locks.delete('accept/'+p.map+'/'+p.level+'/'+p.line+'/'+p.team);S.pending=null;if((W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.tag==='boss-private-invite')W.KVPV.core.scene.release?.('combat');S.reason='private_boss_team_join_confirmed';return;}

   if(!hold()){S.reason='combat_scene_lease_denied';return;}if(data.length&&!ids.includes(p.leader)){

    if(typeof r.ExitStarsSecretTeam==='function'&&(!p.oldTeamLeaveSent||Date.now()-Number(p.oldTeamLeaveAt||0)>=15000)){p.oldTeamLeaveSent=true;p.oldTeamLeaveAt=Date.now();r.ExitStarsSecretTeam();}S.reason='waiting_old_boss_team_exit_ack';return;

   }

   if(user()?.isDead===true){S.reason='waiting_revive_for_boss_invitation';return;}

   if(!common()&&!(atBoss&&Number(m.curmapidScene)===p.map&&Number(m.curMapLvScene)===p.level&&Number(m.curlineScene)===p.line)){

    // Exit sends retry like the join send: one refused rqEtScene(0) used to
    // burn the whole 120s pending TTL with the clone profile yielded.
    if(typeof W._Ba?._sst?._Cht?.inst?.rqEtScene==='function'&&(!p.exitSent||Date.now()-Number(p.exitAt||0)>=15000)){p.exitSent=true;p.exitAt=Date.now();W._Ba._sst._Cht.inst.rqEtScene(0);}

    S.reason='waiting_current_activity_exit_ack';return;

   }

   const ordinary=W._Ba?._cm?._q3t?.ins;

   if(ordinary?.getHasTeams?.()===true){const type=Number(ordinary.teamtype),leave=W._Ba?._cm?._u3t?.ins;

    if(Number.isSafeInteger(type)&&type>0&&typeof leave?.exitSerAreRoom==='function'&&(!p.roomLeaveSent||Date.now()-Number(p.roomLeaveAt||0)>=15000)){p.roomLeaveSent=true;p.roomLeaveAt=Date.now();leave.exitSerAreRoom([type]);}

    S.reason='waiting_old_dungeon_team_exit_ack';return;

   }

   if(eligible(p.map)&&typeof r.checkCanEnterSenceTeam==='function'&&(!p.joinSent||Date.now()-Number(p.joinAt||0)>=15000)){
    p.joinSent=true;p.joinAt=Date.now();r.checkCanEnterSenceTeam([p.map,p.level,p.line,p.team]);
   }

   refresh();S.reason='waiting_native_boss_join_ack';return;

  }

  // Native inviter row: [actor,name,map,level,line,teamId,...]. Only accept the elected main.

  for(const feature of [657,307])for(const row of m.getInvitedList?.(feature)??[]){

   if(String(row?.[0])!==S.leader||![2371,2711].includes(Number(row?.[2])))continue;

   const map=Number(row[2]),level=Number(row[3]),line=Number(row[4]),team=String(row[5]??'').trim();

   if(!Number.isSafeInteger(level)||level<=0||!Number.isSafeInteger(line)||line<0||!team||team==='0'||team.length>128||!eligible(map))continue;

   const key='accept/'+map+'/'+level+'/'+line+'/'+team;

   if(S.locks.has(key))continue;S.locks.add(key);S.pending={leader:S.leader,map,level,line,team,at:Date.now(),exitSent:false,joinSent:false};

   if(!hold())S.reason='combat_scene_lease_denied';else S.reason='private_boss_invitation_priority';return;

  }

  if(![34,55].includes(scene())&&!data.length){S.leader=null;S.roster=[];}S.reason='waiting_private_main_invitation';

 }catch(e){S.error=String(e);S.reason='error_no_retry';__getKVPV8()?.diagnostics?.record?.(e);}}
__esmLocal14=tick;


 function stop(reason='manual'){S.enabled=false;if(reason!=='reload'&&(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.tag==='boss-private-invite')W.KVPV.core.scene.release?.('combat');if(S.timer!==null)(__getKVPV8()?.timers?.clearInterval??W.clearInterval)(S.timer);if(reason!=='reload')restore();}
__esmLocal21=stop;


 function remainingWork(){const items=[];let quality='ok',unknownReason=null;try{
  for(const map of [2711,2371])if(eligible(map))
   items.push({id:'boss-team:'+map,label:'Boss đội map '+map,state:'actionable',reason:'eligible',nextAt:Math.max(0,...Object.values(S.inviteCooldownUntil||{}).map(Number).filter(v=>v>Date.now()))||null,deadlineMs:null,durationMs:180000,expectedValue:50,rank:30,owner:'boss-team'});
  if(S.pending)items.push({id:'boss-team-pending',label:'Boss đội đang chờ',state:'actionable',reason:'pending_invitation',nextAt:Number(S.pending.joinAt||S.pending.at||0)>0?Number(S.pending.joinAt||S.pending.at)+15000:null,deadlineMs:Number(S.pending.at)>0?Number(S.pending.at)+PENDING_TTL_MS:null,durationMs:180000,expectedValue:50,rank:30,owner:'boss-team'});
 }catch{quality='unknown';unknownReason='boss-team_remaining_error';}for(const it of items){it.actionable=it.state==='actionable'&&!(it.nextAt>Date.now());it.slackMs=it.deadlineMs?it.deadlineMs-Date.now()-it.durationMs:null;it.feasible=!it.deadlineMs||it.deadlineMs-Date.now()>=it.durationMs;}return{source:'boss-team',actor,at:Date.now(),ttlMs:5000,enabled:S.enabled,manualOff:!S.enabled,quality,unknownReason,items};}
 W.KVPV_BOSS_TEAM=Object.freeze({sync:tick,stop,remainingWork,ownsBossTeams:__captureESMFunction((__esmLocal22=(()=>S.enabled)),"ownsBossTeams"),priority:__captureESMFunction((__esmLocal23=(()=>S.enabled&&(!!S.pending||__getKVPV4()?.priority?.()===true))),"priority"),status:__captureESMFunction((__esmLocal24=(()=>{let bossTeam=null;try{bossTeam={eligible2711:eligible(2711),eligible2371:eligible(2371),
 challengePhyStren:W._Ba?._Dvt?._Hvt?.ins?.challengePhyStren??null,
 helpPhyStren:W._Ba?._Dvt?._Hvt?.ins?.helpPhyStren??null,
 strengthvalue:model()?.strengthvalue??null,autoAgree:model()?.autoAgreeApplyStarsSecretTeam??null,curBosslayerScene:model()?.curBosslayerScene??null,
 curmapidScene:model()?.curmapidScene??null,teamLength:Array.isArray(model()?.teamPlayerData)?model().teamPlayerData.filter(r=>Number(r?.[0])!==0).length:0};}catch{}
 const rw=(()=>{try{return remainingWork();}catch{return{items:[]};}})();const remaining={total:rw.items.length,actionable:rw.items.filter(x=>x.actionable).length,unknown:rw.items.filter(x=>x.state==='unknown').length,excluded:rw.items.filter(x=>x.state==='excluded').length,minSlackMs:rw.items.reduce((m,x)=>x.slackMs==null?m:Math.min(m,x.slackMs),Infinity)};if(!Number.isFinite(remaining.minSlackMs))remaining.minSlackMs=null;
    remaining.urgentCount=rw.items.filter(x=>x.slackMs!=null&&x.slackMs<15*60*1000).length;
    remaining.infeasibleCount=rw.items.filter(x=>x.feasible===false).length;
    remaining.evTotal=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.expectedValue)||0),0);
    remaining.durationTotalMs=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.durationMs)||0),0);
    remaining.evPerHour=remaining.durationTotalMs>0?Math.round(remaining.evTotal/(remaining.durationTotalMs/3600000)):null;
    remaining.coverage=rw.items.length?rw.items.filter(x=>x.durationMs&&x.expectedValue).length/rw.items.length:1;
    remaining.deadlineCoverage=rw.items.length?rw.items.filter(x=>x.deadlineMs).length/rw.items.length:1;
    remaining.nextAtCoverage=rw.items.length?rw.items.filter(x=>x.nextAt).length/rw.items.length:1;
    remaining.rankCoverage=rw.items.length?rw.items.filter(x=>x.rank!=null).length/rw.items.length:1;
    remaining.actionableCoverage=rw.items.length?rw.items.filter(x=>x.actionable).length/rw.items.length:0;
    remaining.unknownCoverage=rw.items.length?rw.items.filter(x=>x.state==='unknown').length/rw.items.length:0;
    remaining.excludedCoverage=rw.items.length?rw.items.filter(x=>x.state==='excluded').length/rw.items.length:0;
    remaining.feasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible).length/rw.items.length:1;
    remaining.slackCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null).length/rw.items.length:0;
    remaining.urgentCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null&&x.slackMs<900000).length/rw.items.length:0;
    remaining.infeasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible===false).length/rw.items.length:0;
    remaining.reasonCoverage=rw.items.length?rw.items.filter(x=>x.reason).length/rw.items.length:1;
    remaining.idCoverage=rw.items.length?rw.items.filter(x=>x.id).length/rw.items.length:1;
    remaining.stateCoverage=rw.items.length?rw.items.filter(x=>x.state).length/rw.items.length:1;
    remaining.labelCoverage=rw.items.length?rw.items.filter(x=>x.label).length/rw.items.length:1;
    remaining.sourceCoverage=rw.source?1:0;
    remaining.actorCoverage=rw.actor?1:0;
    remaining.atCoverage=rw.at?1:0;
    remaining.ttlCoverage=rw.ttlMs?1:0;
    remaining.enabledCoverage='enabled'in rw?1:0;
    remaining.manualOffCoverage='manualOff'in rw?1:0;
    remaining.qualityCoverage='quality'in rw?1:0;
    remaining.unknownReasonCoverage='unknownReason'in rw?1:0;
    remaining.itemsCoverage=Array.isArray(rw.items)?1:0;
    remaining.sliceCoverage=(remaining.sourceCoverage+remaining.actorCoverage+remaining.atCoverage+remaining.ttlCoverage+remaining.enabledCoverage+remaining.manualOffCoverage+remaining.qualityCoverage+remaining.unknownReasonCoverage+remaining.itemsCoverage)/9;
    remaining.itemCoverage=(remaining.coverage+remaining.deadlineCoverage+remaining.nextAtCoverage+remaining.rankCoverage+remaining.reasonCoverage+remaining.idCoverage+remaining.stateCoverage+remaining.labelCoverage)/8;
    remaining.coverageScore=Math.round((remaining.itemCoverage+remaining.sliceCoverage)/2*100);
    remaining.coverageGrade=remaining.coverageScore>=80?'high':remaining.coverageScore>=50?'medium':'low';
    const health=remaining.infeasibleCount>0?'bad':(remaining.unknown>0||remaining.urgentCount>0)?'warn':'ok';
    const nextItem=rw.items.filter(x=>x.state!=='excluded').sort((a,b)=>(a.rank-b.rank)||((a.slackMs??1e15)-(b.slackMs??1e15)))[0]?.id??null;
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