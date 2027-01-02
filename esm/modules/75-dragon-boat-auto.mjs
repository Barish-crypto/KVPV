/* ===== KVPV SRC =====
 * Đua Thuyền Rồng 15:00-15:30 (giờ VN), KVPV_DRAGON_BOAT_AUTO.
 * Phiên thật 2026-12-14: popup "Đang tiến hành" -> Tham gia -> Sảnh Tổ Đội
 * -> Tạo đội (không có đội) -> Khiêu chiến ngay; thuyền tự đua, Thủy Quái
 * tự đánh, xong hạng 1 trong 143.51s; sau đua Sảnh Tổ Đội xám (hết lượt
 * chính). Native tương đương đã có trong 46-team-coordinator (phòng type 4,
 * map 2641, creSerAreRoom + sendInviteChatInfo) nhưng bản đó bắt buộc đủ
 * cặp main+clone; module này chạy solo một tài khoản.
 * Model _Ba._htt._stt.inst (isopen/isHave/myRanking), party _Ba._cm._q3t.ins,
 * rpc _Ba._cm._u3t.ins. isHave=true nghĩa là lượt chính hôm nay đã dùng
 * (Sảnh xám) -> dừng, không vào lại.
 * Hai acc (routine tay của Abigail): MAIN tạo phòng, mời acc phụ (clone id
 * trong config local tinhThanCloneId / companionRole), chờ có hạn rồi
 * Khiêu chiến; acc phụ tự nhận lời mời của đúng main và là acc DUY NHẤT
 * được trợ lực (DragonBoatCheer tốn Nguyên Bảo) trong lúc đua, có trần
 * KNB/ngày + trần số lần cấu hình được. MAIN không bao giờ trợ uy
 * (allowKNB=false giữ nguyên cho main). Không Tam Giới gọi, không dùng
 * lượt "hỗ trợ" 5/5 ở bất kỳ acc nào. Alt không tới kịp: main đua solo
 * miễn phí thay vì lỡ cửa 15:00-15:30. Phối hợp xuyên profile qua chính
 * lời mời native (inviUserSARoom/agrInviUSARoom như 46-team-coordinator),
 * không cần BroadcastChannel.
 * Poll thích ứng như 74-tien-ton: 250ms trong cửa, tối đa 30s ngoài cửa,
 * thức đúng 15:00. Sai actor/halt thì không chạy. allowKNB=false.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + cấu hình C + trạng thái S
 *   2. Đọc model / party / rpc (model, party, rpc, owned, boatRpc, role, members)
 *   3. Lịch + ghi nhận (clock, nextDelay, scheduleNext, note, data)
 *   4. Cổ vũ + altTick
 *   5. tick
 *   6. status / stop / start + KVPV_DRAGON_BOAT_AUTO
 */
import {getKVPV_DAILY as __getDaily,getKVPV_DRAGON_BOAT_AUTO as __getSelf,getKVPV_V1 as __getV1} from '../api.mjs';

/* ---- [1] Khởi tạo + cấu hình C + trạng thái S ---- */
export function initialize(){
  'use strict';
  const W=window,NS=W.KVPV||(W.KVPV={}),actor=String(W.__KVPV_OWN_ACTOR_ID||'');
  const old=__getSelf(),carry=old?._handoff?.();old?.stop?.(true);
  if(!actor||String(W._Ba?._rJ?._O$?.ins?.actorId??'')!==actor)return;
  const same=carry?.actor===actor;
  const C={enabled:true,pollMs:250,idlePollMs:30000,windowStart:900,windowEnd:930,
    teamType:4,mapId:2641,createRetryMs:1200,createMax:5,enterRetryMs:15000,
    enterMax:3,raceTimeoutMs:12*60000,allowKNB:false,
    // Acc phụ trợ lực: giá xác minh từ client (dragonboat_base[4]=[200,0.5]:
    // 200 Nguyên Bảo/lần, +50% tốc độ 5s, tích lũy trần 15s) nên trần
    // 2000 KNB/ngày = tối đa 10 lần; nhịp >=5s tránh phí chồng quá trần.
    // Chỉnh qua KVPV_DAILY.config (dragonBoatAltCheerCapKnb /
    // dragonBoatAltCheerMaxCount / dragonBoatCheerCostKnb).
    altCheerCapKnb:2000,altCheerMaxCount:20,cheerCostKnb:200,cheerEveryMs:5000,
    joinWaitMs:10000,inviteRetryMs:3000,inviteMax:10};
  const S={timer:null,reason:'waiting_window',lastError:'',phase:'idle',
    doneDay:same?carry.doneDay:null,createKey:same?carry.createKey:null,
    createAt:0,createAttempts:same?carry.createAttempts:0,
    enterKey:same?carry.enterKey:null,enterAt:0,enterAttempts:same?carry.enterAttempts:0,
    enteredAt:same?carry.enteredAt:0,races:same?carry.races:0,
    inviteKey:same?carry.inviteKey:null,inviteAt:0,inviteAttempts:same?carry.inviteAttempts:0,
    roomSince:same?carry.roomSince:0,roomKey:same?carry.roomKey:null,joinKey:same?carry.joinKey:null,
    cheerDay:same?carry.cheerDay:null,cheers:same?carry.cheers:0,
    cheerSpentKnb:same?carry.cheerSpentKnb:0,cheerAt:0,
    history:same?carry.history.slice(-30):[],clockCache:null,clockCacheAt:0,
    nextDelayMs:C.idlePollMs};
/* ---- [2] Đọc model / party / rpc ---- */
  const model=()=>W._Ba?._htt?._stt?.inst;
  const party=()=>W._Ba?._cm?._q3t?.ins;
  const rpc=()=>W._Ba?._cm?._u3t?.ins;
  const owned=()=>!W.__KVPV_UNIVERSAL_HALTED&&
    String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor;
  const boatRpc=()=>W._Ba?._htt?._z0n?.inst;
  function role(){const explicit=String(
      (W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();
    if(explicit==='main'||explicit==='clone')return explicit;
    const cfg=__getDaily()?.config||{};
    const main=String(cfg.tinhThanMainId??'').trim(),
      clone=String(cfg.tinhThanCloneId??'').trim();
    if(clone&&actor===clone)return 'clone';
    if(main&&actor===main)return 'main';
    return clone?'none':'solo';}
  const cloneId=()=>String(__getDaily()?.config?.tinhThanCloneId??'').trim();
  const mainId=()=>String(__getDaily()?.config?.tinhThanMainId??'').trim();
  function cheerCfg(){const cfg=__getDaily()?.config||{};
    const num=(v,d)=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):d;
    return {capKnb:num(cfg.dragonBoatAltCheerCapKnb,C.altCheerCapKnb),
      maxCount:num(cfg.dragonBoatAltCheerMaxCount,C.altCheerMaxCount),
      costKnb:num(cfg.dragonBoatCheerCostKnb,C.cheerCostKnb)};}
  const members=()=>[...new Set((party()?.getTeamAllMembers?.()||[])
    .map(r=>String(r?.[0]??'')).filter(id=>/^[1-9]\d{4,19}$/.test(id)))];
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',
    hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit'});
/* ---- [3] Lịch + ghi nhận (clock, nextDelay, scheduleNext, note, data) ---- */
  function clock(){const now=Date.now();
    if(S.clockCache&&now-S.clockCacheAt<900)return S.clockCache;
    const sv=Number(W._Sa?.svrTime);
    const svMs=Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-now)<=12*3600000?sv:now; // sanity window like 62/03
    const p=Object.fromEntries(formatter.formatToParts(new Date(svMs))
      .map(x=>[x.type,x.value]));
    S.clockCache={day:p.year+'-'+p.month+'-'+p.day,
      minute:Number(p.hour)*60+Number(p.minute),second:Number(p.second)};
    S.clockCacheAt=now;return S.clockCache;}
  // Thức đúng 15:00 thay vì lượng tử hoá theo poll cố định cả ngày:
  // trong cửa 30 phút poll 250ms để thấy ACK tạo đội/vào đua gần như ngay,
  // ngoài cửa ngủ tối đa 30s nhưng không bao giờ ngủ qua đầu cửa.
  function nextDelay(){try{const c=clock();
    if(c.minute>=C.windowStart&&c.minute<C.windowEnd)return C.pollMs;
    if(c.minute<C.windowStart){
      const ms=(C.windowStart-c.minute)*60000-c.second*1000;
      return ms<=1000?250:Math.min(C.idlePollMs,ms);}
    return C.idlePollMs;}catch(_){return C.idlePollMs;}}
  function scheduleNext(){if(!C.enabled||S.timer!==null)return;
    S.nextDelayMs=nextDelay();
    S.timer=(__getV1()?.timers?.setTimeout??W.setTimeout)(
      ()=>{S.timer=null;tick();scheduleNext();},S.nextDelayMs);}
  function note(kind){S.history.push({at:Date.now(),kind});
    if(S.history.length>40)S.history.shift();}
  function data(){const c=clock(),m=model(),p=party();
    const map=Number(W._C?._Mn?._Cn?.currentID??
      W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    return {day:c.day,withinHours:c.minute>=C.windowStart&&c.minute<C.windowEnd,
      open:m?.isopen===true,entered:m?.isHave===true,warLive:m?.isWar===true,
      ranking:Number.isFinite(Number(m?.myRanking))?Number(m.myRanking):null,
      enterCd:Number(m?.getEnterCD?.()||0),
      hasTeam:p?.getHasTeams?.()===true,
      inBoatRoom:p?.getHasTeamByType?.(C.teamType)===true,
      roomId:p?.roomId??null,roomMapId:Number(p?.roomMapId),
      roomTier:Number(p?.mapLve??p?.roomMapLv),isLeader:p?.isLeader===true,
      map,common:W._Ba?._$a?.SceneUtil?.isCommonScene===true,
      inMission:W._Ba?._$a?._yo?.ins?.isInMission===true};}
  function finish(d,reason){S.phase='done';S.doneDay=d.day;S.reason=reason;
    note(reason);}
  const cheerKey=day=>'KVPV_DRAGON_CHEER_'+actor+'_'+day;
  function cheerPersist(d){try{localStorage.setItem(cheerKey(d.day),JSON.stringify({cheers:S.cheers,spent:S.cheerSpentKnb}));}catch(_){}}
/* ---- [4] Cổ vũ + altTick ---- */
  function cheer(d){
    if(S.cheerDay!==d.day){S.cheerDay=d.day;S.cheers=0;S.cheerSpentKnb=0;
      try{const x=JSON.parse(localStorage.getItem(cheerKey(d.day))||'null');
        if(x){S.cheers=Math.max(0,Number(x.cheers)||0);S.cheerSpentKnb=Math.max(0,Number(x.spent)||0);}}catch(_){}}
    // Verified race only: phase flips on entry request, before server ACK.
    // Passenger alt (Abigail 2027-01-01 "không tự trợ lực"): the alt joins as
    // a passenger and never uses its own attempt, so isHave stays false and
    // the old gate waited forever. The server-pushed war flag (same signal
    // 06-range guards with) verifies the live race for every room member.
    if(!(d.entered||(d.inMission&&!d.common)||model()?.isWar===true)){S.reason='alt_cheer_waiting_race_ack';return;}
    const cfg=cheerCfg();
    if(S.cheers>=cfg.maxCount){S.reason='alt_cheer_count_cap';return;}
    // Giá mặc định 200/lần (client) nên trần KNB là cổng cứng; chỉ khi
    // config đặt giá 0 tường minh mới rơi về trần số lần + costUnknown.
    if(cfg.costKnb>0&&S.cheerSpentKnb+cfg.costKnb>cfg.capKnb){
      S.reason='alt_cheer_knb_cap';return;}
    if(Date.now()-S.cheerAt<C.cheerEveryMs)return;
    if(typeof boatRpc()?.DragonBoatCheer!=='function'){
      S.reason='alt_cheer_rpc_unavailable';return;}
    S.cheerAt=Date.now();
    try{boatRpc().DragonBoatCheer(0);}catch(e){S.reason='alt_cheer_rpc_error';S.lastError=String(e?.message||e);return;}
    S.cheers++;S.cheerSpentKnb+=cfg.costKnb;cheerPersist(d);
    S.reason='alt_cheering';note('alt_cheer_'+S.cheers);}
  function altTick(d){
    // Acc phụ: không tự tạo phòng, không tự bắt đầu đua. Chỉ nhận lời mời
    // thuyền rồng của đúng main đã cấu hình, rồi chờ đua + trợ lực.
    if(S.phase==='racing')return false; // tick chính xử lý đua/trợ lực
    if(!d.withinHours){S.phase='idle';S.reason='outside_1500_1530';return true;}
    if(d.inBoatRoom){
      if(d.entered||d.inMission||!d.common||model()?.isWar===true){
        S.phase='racing';S.enteredAt=S.enteredAt||Date.now();
        S.reason='racing_auto';return false;}
      S.reason='alt_in_room_waiting_main_start';return true;}
    if(d.hasTeam){S.reason='other_team_preserved';return true;}
    const main=mainId();
    const inbox=party()?.getAskLs?.(W._Ba?._cm?.TeamTypeToFuncId?.[C.teamType]);
    const invite=Array.isArray(inbox)?inbox.find(r=>Array.isArray(r)&&
      Number(r[1])===C.teamType&&main&&String(r[5])===main&&
      Number(r[4])===1):null;
    if(!invite){S.reason='alt_waiting_main_invite';return true;}
    if(!d.common||d.inMission){S.reason='alt_waiting_common_scene_before_join';return true;}
    const key=d.day+'/join/'+String(invite[2]);
    if(S.joinKey===key&&Date.now()-S.inviteAt<3000){
      S.reason='alt_joining';return true;}
    if(typeof rpc()?.agrInviUSARoom!=='function'){
      S.reason='party_rpc_unavailable';return true;}
    S.joinKey=key;S.inviteAt=Date.now();S.phase='joining';
    rpc().agrInviUSARoom([C.teamType,invite[2],invite[4]]);
    S.reason='alt_accepting_invite';note('alt_accept_invite');return true;}
/* ---- [5] tick ---- */
  function tick(){if(!C.enabled)return;try{
    if(!owned()){S.reason='actor_changed';return;}
    if(W.KVPV_ENTRY_POLICY?.manual===true){S.reason='manual_entry_policy';return;}
    const d=data(),daily=__getDaily(),q=daily?.quickState?.();
    if(daily?.config?.enableDragonBoatAuto===false||
       NS.events?.config?.enabled===false){S.reason='daily_or_event_disabled';return;}
    if(S.doneDay===d.day){S.phase='done';S.reason='already_raced_today';return;}
    if(role()==='none'){S.phase='idle';S.reason='role_none_blocked';return;}
    if(role()==='clone'&&altTick(d))return;
    // Đang đua: thuyền tự chạy, không bấm gì thêm (đặc biệt không Trợ Uy).
    // Xong khi model báo đã dùng lượt (Sảnh xám) và đã về cảnh thường.
    if(S.phase==='racing'){
      // Chỉ acc phụ trợ lực, chỉ trong lúc đua, có trần KNB + số lần.
      // Main/solo không bao giờ chạm DragonBoatCheer.
      if(role()==='clone')cheer(d);
      // Main/solo: server ACK (isHave) still the completion authority. The
      // passenger clone never gets isHave, so a live-war-then-war-ended cycle
      // in the room completes its race day.
      if((d.entered||(role()==='clone'&&model()?.isWar!==true))&&d.common&&!d.inMission&&
         Date.now()-S.enteredAt>10000){S.races++;finish(d,'race_completed');return;}
      // Challenge sent but no server ACK (not entered, no live war, still
      // leader in the room on a common scene): the first send flipped phase
      // to racing, which made the enterRetryMs/enterMax machinery below
      // unreachable, so one swallowed/rejected challenge stranded the room
      // for the whole window. Re-send bounded like 46-team-coordinator.
      if(role()!=='clone'&&d.inBoatRoom&&d.isLeader&&!d.entered&&!d.warLive&&
         d.common&&!d.inMission&&d.withinHours&&d.open&&S.enterAt&&
         Date.now()-S.enterAt>=C.enterRetryMs){
        if(S.enterAttempts>=C.enterMax&&Date.now()-S.enterAt<60000){
          S.reason='entry_retry_slow';return;}
        if(S.enterAttempts>=C.enterMax)S.enterAttempts=0;
        if(typeof rpc()?.sendInviteChatInfo!=='function'){
          S.reason='entry_rpc_unavailable';return;}
        S.enterAt=Date.now();S.enterAttempts++;S.enteredAt=Date.now();
        rpc().sendInviteChatInfo([C.teamType,Number(d.roomId),C.mapId,-1,0,0]);
        S.reason='race_entry_retry';note('race_entry_retry');return;}
      if(Date.now()-S.enteredAt>C.raceTimeoutMs){
        // Không vào lại: isHave/attempt đã bị server ghi nhận, đua lại chỉ
        // rủi ro tốn lượt hỗ trợ. Đánh dấu xong ngày, báo rõ timeout.
        finish(d,'race_timeout_no_reentry');return;}
      S.reason='racing_auto';return;}
    if(!d.withinHours){S.phase='idle';S.reason='outside_1500_1530';return;}
    if(!d.open){S.reason='waiting_server_open';return;}
    if(d.entered){finish(d,'already_entered_today');return;}
    // With 62 holding dua_thuyen, daily already yielded; a busy job label
    // must not block entry for the whole window (quiz precedent).
    // Pre-entry gates only guard STARTING (creating the room). Once the
    // room exists they must not strand it: the team lobby can flip the
    // scene non-common (altTick already reads in-room + non-common as race
    // live), daily can pick up a job label, a panel lock can arm user-UI,
    // and another event can take the hold/reservation after creation.
    // Challenge is free and window-bound; halt/manual/window/open/leader/
    // enterCd below still guard it.
    if(!d.inBoatRoom){
    const holdKey=W.KVPV_EVENT_PRIORITY?.hold?.()?.key;
    if(holdKey&&holdKey!=='dua_thuyen'){S.reason='waiting_event_hold';return;}
    const reserved=holdKey==='dua_thuyen';
    if(!reserved&&q?.running===true&&q?.job&&!['rảnh','ranh','idle'].includes(String(q.job))){
      S.reason='waiting_daily_job';return;}
    if(!d.common||d.inMission){S.reason='waiting_common_map';return;}
    if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){
      S.reason='waiting_user_ui';return;}
    const reserve=NS.timeline?.reservation?.({atMs:Date.now(),
      flags:daily?.config||{},excludeKeys:['dua_thuyen'],forTask:'long'});
    if(reserve){S.reason='reserved_'+reserve.key;return;}}
    // Đang ở đội khác: giữ nguyên, không phá đội của người chơi.
    if(d.hasTeam&&!d.inBoatRoom){S.reason='other_team_preserved';return;}
    if(!d.inBoatRoom){
      // Sảnh Tổ Đội -> Tạo đội. Solo vẫn tạo được như phiên thật.
      const key=d.day+'/create';
      if(S.createKey!==key){S.createKey=key;S.createAttempts=0;S.createAt=0;}
      if(S.createAttempts>=C.createMax){
        // Slow-retry until window end instead of losing the whole day.
        if(Date.now()-S.createAt<60000){S.reason='party_create_retry_slow';return;}
        S.createAttempts=0;
      }
      if(Date.now()-S.createAt<C.createRetryMs){
        S.reason='waiting_party_create_ack';return;}
      if(typeof rpc()?.creSerAreRoom!=='function'){
        S.reason='party_rpc_unavailable';return;}
      S.createAt=Date.now();S.createAttempts++;S.phase='creating_team';
      rpc().creSerAreRoom([C.teamType,'DRAGON BOAT',C.mapId,1,0,0,0,1,false,false]);
      S.reason='creating_party';note('create_party');return;}
    // Đã trong phòng thuyền: kiểm tra leader trước khi Khiêu chiến.
    if(!d.isLeader){S.reason='waiting_party_leader';return;}
    // Mời acc phụ rồi chờ có hạn; alt không tới thì đua solo miễn phí.
    const clone=cloneId();
    if(clone&&clone!==actor&&!members().includes(clone)){
      const rkey=d.day+'/'+String(d.roomId);
      if(S.roomKey!==rkey){S.roomKey=rkey;S.roomSince=Date.now();}
      if(!S.roomSince)S.roomSince=Date.now();
      const waited=Date.now()-S.roomSince;
      const c=clock(),windowLeftMs=Math.max(0,(C.windowEnd-c.minute)*60000-c.second*1000-60000);
      if(waited<Math.min(C.joinWaitMs,windowLeftMs)){
        const ikey=d.day+'/invite/'+String(d.roomId)+'/'+clone;
        if(S.inviteKey!==ikey){S.inviteKey=ikey;S.inviteAttempts=0;S.inviteAt=0;}
        if(S.inviteAttempts<C.inviteMax&&
           Date.now()-S.inviteAt>=C.inviteRetryMs&&
           typeof rpc()?.inviUserSARoom==='function'){
          S.inviteAt=Date.now();S.inviteAttempts++;
          rpc().inviUserSARoom([C.teamType,1,[Number(clone)]]);
          note('invite_alt');}
        S.reason='waiting_alt_join';return;}
      S.reason='alt_absent_racing_solo';note('alt_absent_solo_fallback');}
    if(d.enterCd>0){S.reason='waiting_entry_cooldown';return;}
    const key=d.day+'/enter/'+String(d.roomId);
    if(S.enterKey!==key){S.enterKey=key;S.enterAttempts=0;S.enterAt=0;}
    if(S.enterAttempts>=C.enterMax){
      if(Date.now()-S.enterAt<60000){S.reason='entry_retry_slow';return;}
      S.enterAttempts=0;
    }
    if(S.enterAt&&Date.now()-S.enterAt<C.enterRetryMs){
      S.reason='waiting_event_entry_ack';return;}
    if(typeof rpc()?.sendInviteChatInfo!=='function'){
      S.reason='entry_rpc_unavailable';return;}
    S.enterAt=Date.now();S.enterAttempts++;
    rpc().sendInviteChatInfo([C.teamType,Number(d.roomId),C.mapId,-1,0,0]);
    S.enteredAt=Date.now();S.phase='racing';
    S.reason='race_entry_requested';note('race_entry_requested');
  }catch(e){S.lastError=String(e.message||e).slice(0,300);S.reason='error';}}
/* ---- [6] status / stop / start + KVPV_DRAGON_BOAT_AUTO ---- */
  function status(){let d=null;try{d=data();}catch(_){}
    return {version:'1.0.0',actor,enabled:C.enabled,timerActive:S.timer!==null,
      reason:S.reason,lastError:S.lastError,phase:S.phase,
      withinHours:d?.withinHours??false,serverOpen:d?.open??false,
      enteredToday:d?.entered??false,ranking:d?.ranking??null,
      inBoatRoom:d?.inBoatRoom??false,races:S.races,doneDay:S.doneDay,
      createAttempts:S.createAttempts,enterAttempts:S.enterAttempts,
      windowStart:C.windowStart,windowEnd:C.windowEnd,mapId:C.mapId,
      role:(()=>{try{return role();}catch(_){return '';}})(),
      allowKNB:false,allowPurchase:false,
      premiumCheer:(()=>{try{return role()==='clone'?'alt_capped':'disabled';}catch(_){return 'disabled';}})(),
      altCheer:{cheers:S.cheers,spentKnbEst:S.cheerSpentKnb,
        ...(()=>{try{const c=cheerCfg();return {capKnb:c.capKnb,
          maxCount:c.maxCount,costKnb:c.costKnb,costUnknown:c.costKnb<=0,
          cheerEveryMs:C.cheerEveryMs};}
          catch(_){return{};}})()},
      inviteAttempts:S.inviteAttempts,
      pollMs:C.pollMs,idlePollMs:C.idlePollMs,nextDelayMs:S.nextDelayMs,
      dailyTimerRunning:__getDaily()?.quickState?.()?.running===true};}
  function stop(preserve=false){C.enabled=false;if(!preserve)W.__KVPV_DRAGON_BOAT_OWNER=false;
    if(S.timer!==null){(__getV1()?.timers?.clearTimeout??W.clearTimeout)(S.timer);
      S.timer=null;}
    S.reason=preserve?'reloading':'stopped';return status();}
  function start(){C.enabled=true;
    if(S.timer!==null){(__getV1()?.timers?.clearTimeout??W.clearTimeout)(S.timer);
      S.timer=null;}
    tick();scheduleNext();return status();}
  const api=Object.freeze({version:'1.0.0',config:C,start,stop,tick,status,
    statusLite(){let d=null;try{d=data();}catch(_){}
      return {enabled:C.enabled,phase:S.phase,withinHours:d?.withinHours??false};},
    history:()=>S.history.map(x=>({...x})),
    _handoff:()=>({actor,doneDay:S.doneDay,createKey:S.createKey,
      createAttempts:S.createAttempts,enterKey:S.enterKey,
      enterAttempts:S.enterAttempts,enteredAt:S.enteredAt,races:S.races,
      inviteKey:S.inviteKey,inviteAttempts:S.inviteAttempts,
      roomSince:S.roomSince,roomKey:S.roomKey,joinKey:S.joinKey,cheerDay:S.cheerDay,
      cheers:S.cheers,cheerSpentKnb:S.cheerSpentKnb,
      history:S.history.slice()})});
  W.KVPV_DRAGON_BOAT_AUTO=api;NS.dragonBoat=api;W.__KVPV_DRAGON_BOAT_OWNER=true;
  // Tự chạy như 23-beast-island; mọi cổng (cửa giờ, actor, daily, đội khác,
  // isHave) nằm trong tick nên ngoài 15:00-15:30 chỉ ngủ chờ.
  tick();scheduleNext();
}
export {getKVPV_DRAGON_BOAT_AUTO} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_DRAGON_BOAT_AUTO(){return globalThis.KVPV_DRAGON_BOAT_AUTO;},
});
