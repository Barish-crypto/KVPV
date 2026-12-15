/* ===== KVPV SRC =====
 * Singularity cast duy nhất: KVPV_RECURSIVE_CAST (92). Bot singularity-cast.
 * 1 cast/tick, hỏi lại 100ms; skill thường CD~0 → BASIC_GAP 1000ms nhưng poll
 * lấy min(basic pace, TH due) nên TH sẵn không bị giữ ~900ms sau basic.
 * RUNNING → sender khác + companion yield; SENDING chặn 1039. Weave + autoTune.
 */
import {getKVPV_RECURSIVE_CAST as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_RECURSIVE_CAST_start(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_stop(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_status(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_configure(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["configure"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.configure is not available");return Reflect.apply(fn,target,args);}

export function initialize(){
  const W=globalThis;
  try{W.KVPV_RECURSIVE_CAST?.stop?.('reinit');}catch(_){}
  const FAR=Object.freeze(['THIEN_QUAN','LINH_LUNG','PHU_VAN']);
  const MODES=Object.freeze(['all','tuyetHoc','basic','weave']);
  const WIN=40;
  const S={
    enabled:false,
    singularity:false, // opt-in only: optimized package (50/08) is the default sender
    mode:'weave',
    autoTune:true,
    depth:0,
    maxDepth:0,
    tickDepth:0,
    maxTickDepth:0,
    casts:0,
    thCasts:0,
    basicCasts:0,
    ticks:0,
    tunes:0,
    lastSkill:0,
    lastAt:0,
    startedAt:0,
    reason:'off',
    tuneReason:'',
    error:'',
    timer:null,
    armTimer:null,
    gapMs:16,
    gapFloor:16,
    gapCeil:16,
    adaptiveGap:true,
    maxPerTick:1,
    gen:0,
    distance:null,
    farRing:false,
    validRange:null,
    thCursor:0,
    basicCursor:0,
    window:[],
    lastTuneAt:0,
    best:{cps:0,gapMs:16,maxPerTick:1,mode:'weave'},
    ewma:{fail:0,cps:0,init:false},
    adapt:{score:0,goodStreak:0,badStreak:0,coolUntil:0,target:16},
    // Singularity 92: 1 cast/tick; basic CD~0 nên lastBasicAt + BASIC_GAP siết riêng.
    rate:{maxPerSec:14,minGapMs:72,windowStart:0,windowCount:0,lastAt:0,lastBasicAt:0,skips:0,trips:0},
    hitWin:{enabled:false,n:4,nLocked:false,hits:[],pending:false,retargets:0,ok:0,fail:0,lastAt:0,minGapMs:2000,lastResult:''},
    still:{x:null,y:null,at:0,still:false},
    selfStill:{x:null,y:null,at:0,still:false},
    pairStill:false,pairStillBasicFills:0,
    targetType:null,
    lastTargetKind:0,
    agent:{starts:0,rearms:0,delegates:0}
  };
  // Skill targetKind (cfg[15]): 1 = tự thân, khác = địch (thường 0). Entity type 0/1 = quái PvE.
  const SKILL_SELF=1;
  const SKILL_ENEMY=0;
  const PVE_ENTITY=new Set([0,1]);

  function isTh(id){const n=Number(id);return Number.isSafeInteger(n)&&n>=1001&&n<=1008;}
  function isBasic(id){const n=Number(id);return Number.isSafeInteger(n)&&n>=8001&&n<=8005;}
  function actorId(){return String(W._Ba?._rJ?._O$?.ins?.actorId??'');}
  let ownActor=String(W.__KVPV_OWN_ACTOR_ID||'');
  function owned(){return !W.__KVPV_UNIVERSAL_HALTED&&(!ownActor||actorId()===ownActor);}
  function role(){
    const id=Number(actorId());
    if(!Number.isFinite(id)||id<=0)return null;
    return W._C?._Ba?.instance?.getRole?.(id)??null;
  }
  function component(r,key){
    try{return r?.getComponent?.(W._d?._Yct?.[key]);}catch(_){return null;}
  }
  function pos(o){
    const p=o?.property?.get?.('position');
    const x=Number(p?.x??o?.x??o?.pos?.x),y=Number(p?.y??o?.y??o?.pos?.y);
    return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
  }
  function scopeKind(){
    const k=String(W.KVPV_FAR_SCOPE?.status?.()?.kind??'');
    return FAR.includes(k)?k:'';
  }
  function clearTimer(){
    if(S.timer==null)return;
    const clear=W.KVPV_V1?.timers?.clearTimeout??W.clearTimeout;
    try{clear?.(S.timer);}catch(_){}
    S.timer=null;
  }
  function schedule(gen,depth,ms){
    clearTimer();
    const wait=Math.max(1,Number(ms)||S.gapMs);
    const set=W.KVPV_V1?.timers?.setTimeout??W.setTimeout;
    if(typeof set!=='function'){S.reason='no_timer';return;}
    S.timer=set(()=>step(gen,depth),wait);
  }
  function canCastRange(combat,d,far){
    S.validRange=combat.isValidRange?.()===true;
    if(S.validRange)return true;
    if(far)return true;
    if(Number.isFinite(d)&&d>=300&&d<=320)return true;
    if(W.KVPV_RANGE_KEEP310?.status?.()?.enabled===true&&Number.isFinite(d)&&d>=280&&d<=330)return true;
    return false;
  }

  function filterRows(list,pred){
    return (Array.isArray(list)?list:[]).filter(r=>pred(Number(r?.[0])));
  }
  function rowReady(row,now){
    const readyAt=Number(Array.isArray(row)?row[1]:NaN);
    return Number.isFinite(readyAt)&&readyAt<=now;
  }
  // Chỉ _rtt/_wet: skill học ngoài selector native không cast được.
  function rosterIds(selector,pred,cursorKey,readyOnly){
    const ids=[];const seen=new Set();
    const now=Date.now();
    const push=row=>{
      const id=Number(Array.isArray(row)?row[0]:row);
      if(!pred(id)||seen.has(id))return;
      if(readyOnly&&!rowReady(row,now))return;
      seen.add(id);ids.push(id);
    };
    for(const row of filterRows(selector._rtt,pred))push(row);
    for(const row of filterRows(selector._wet,pred))push(row);
    if(!ids.length)return ids;
    const start=S[cursorKey]%ids.length;
    return ids.slice(start).concat(ids.slice(0,start));
  }
  function advanceCursor(cursorKey,id,roster){
    const i=roster.indexOf(id);
    if(i>=0)S[cursorKey]=(S[cursorKey]+i+1)%Math.max(roster.length,1);
  }
  function pickFromPool(selector,pred,cursorKey){
    const active=filterRows(selector._rtt,pred);
    const common=filterRows(selector._wet,pred);
    if(!active.length&&!common.length)return -1;
    if(typeof selector._f7t==='function'){
      try{
        const chosen=Number(selector._f7t.call(selector,active,common,1));
        // Native _f7t can name a Tuyet Hoc whose row is still cooling; the
        // real cooldown row wins, fall through to the ready roster below.
        const chosenRow=[...active,...common].find(r=>Number(r?.[0])===chosen);
        if(pred(chosen)&&!(isTh(chosen)&&chosenRow&&!rowReady(chosenRow,Date.now()))){
          const roster=rosterIds(selector,pred,cursorKey,false);
          advanceCursor(cursorKey,chosen,roster);
          return chosen;
        }
      }catch(_){}
    }
    // Không fallback skill đang CD — tránh spam cast hụt khi _f7t trả -1.
    const roster=rosterIds(selector,pred,cursorKey,true);
    if(!roster.length)return -1;
    const id=roster[0];
    advanceCursor(cursorKey,id,roster);
    return id;
  }
  function pickTuyetHoc(selector){return pickFromPool(selector,isTh,'thCursor');}
  function pickBasic(selector){return pickFromPool(selector,isBasic,'basicCursor');}
  function pickAll(selector){
    if(typeof W.KVPV_MAP_SKILL_SWEEP==='function'){
      const sweep=Number(W.KVPV_MAP_SKILL_SWEEP(selector)??-1);
      if(sweep>0)return sweep;
    }
    if(typeof selector.selectSkill==='function')return Number(selector.selectSkill());
    return -1;
  }
  function pickWeave(selector){
    const th=pickTuyetHoc(selector);
    if(th>0)return th;
    return pickBasic(selector);
  }
  function pickSkill(selector){
    if(S.mode==='tuyetHoc')return pickTuyetHoc(selector);
    if(S.mode==='basic')return pickBasic(selector);
    if(S.mode==='weave')return pickWeave(selector);
    return pickAll(selector);
  }

  function note(kind,extra){
    S.window.push({t:Date.now(),kind,skill:extra?.skill||0,fired:extra?.fired||0});
    if(S.window.length>WIN)S.window.shift();
  }
  function windowStats(){
    const now=Date.now();
    const rows=S.window.filter(x=>now-x.t<=3000);
    const casts=rows.filter(x=>x.kind==='cast').length;
    const fail=rows.filter(x=>x.kind==='fail').length;
    const readyMiss=rows.filter(x=>x.kind==='fail'&&/no_ready/.test(String(x.skill||x.reason||''))).length;
    const th=rows.filter(x=>x.kind==='cast'&&isTh(x.skill)).length;
    const basic=rows.filter(x=>x.kind==='cast'&&isBasic(x.skill)).length;
    const firedSum=rows.reduce((a,x)=>a+(x.fired||0),0);
    const span=rows.length>1?Math.max(1,rows[rows.length-1].t-rows[0].t):1;
    const cps=casts*1000/span;
    return {casts,fail,readyMiss,th,basic,firedSum,cps,samples:rows.length};
  }

  // Singularity 92: hỏi lại 100ms (Tuyệt Học); skill thường CD mặc định 0ms → BASIC_GAP 500ms.
  const TARGET_GAP=16;
  const BASIC_GAP_MS=280;
  const GAP_OPT_MAX=5000;
  const STILL_EPS=8;
  const EWMA_A=0.28;
  const SAFE_MAX_PER_SEC=14;
  const SAFE_MAX_PER_TICK=1;
  function rateCap(){
    const n=Number(W.KVPV_MAX_CASTS_PER_SEC);
    if(Number.isFinite(n)&&n>=1&&n<=100)return Math.floor(n);
    const c=Number(S.rate.maxPerSec);
    return Math.max(1,Math.min(100,Number.isFinite(c)?Math.floor(c):SAFE_MAX_PER_SEC));
  }
  function rateFloorMs(){
    return Math.ceil(1000/Math.max(1,rateCap()));
  }
  function minSendGap(){
    const g=Number(S.rate.minGapMs);
    if(Number.isFinite(g)&&g>0)return Math.floor(g);
    return rateFloorMs();
  }
  function effectiveFloor(){
    return TARGET_GAP;
  }
  function notePosStill(slot,p){
    if(!p){slot.still=false;return false;}
    const prevX=slot.x,prevY=slot.y;
    if(!Number.isFinite(prevX)||!Number.isFinite(prevY)){
      slot.x=p.x;slot.y=p.y;slot.at=Date.now();slot.still=true;
      return true;
    }
    const moved=Math.hypot(p.x-prevX,p.y-prevY)>STILL_EPS;
    if(moved){slot.x=p.x;slot.y=p.y;slot.at=Date.now();slot.still=false;return false;}
    slot.still=true;
    return true;
  }
  function publishPairStill(){
    S.pairStill=!!(S.still.still&&S.selfStill.still);
    // Companion đọc cờ này: đứng im đôi → nhường cast, tránh xả skill tăng tốc → disconnect.
    W.KVPV_RECURSIVE_CAST_STILL_PAIR=S.pairStill;
    return S.pairStill;
  }
  function basicPaceLeft(){
    if(!S.rate.lastBasicAt)return 0;
    return Math.max(0,BASIC_GAP_MS-(Date.now()-S.rate.lastBasicAt));
  }
  function nextThWait(selector){
    const now=Date.now();
    let best=Infinity;
    const rows=[...(Array.isArray(selector?._rtt)?selector._rtt:[]),...(Array.isArray(selector?._wet)?selector._wet:[])];
    for(const row of rows){
      if(!isTh(Number(row?.[0])))continue;
      const readyAt=Number(row?.[1]);
      if(!Number.isFinite(readyAt))continue;
      if(readyAt<=now)return 0;
      if(readyAt-now<best)best=readyAt-now;
    }
    return Number.isFinite(best)?best:null;
  }
  function continuousPoll(selector,fired){
    // Wake at the EARLIEST next event (min), never sleep the full basic gap
    // past a Tuyet Hoc coming due: after a basic, TH due in 200ms is cast at
    // ~200ms, not held ~900ms. Basics still fill every BASIC_GAP slot while
    // every TH cools, and the send-rate floor still bounds actual casts.
    const thWait=nextThWait(selector);
    const rateWait=S.rate.lastAt>0?Math.max(0,minSendGap()-(Date.now()-S.rate.lastAt)):0;
    const thPoll=thWait==null?null:Math.max(rateWait,thWait||TARGET_GAP);
    if(fired>0&&isBasic(S.lastSkill)){
      const basicWait=basicPaceLeft()||BASIC_GAP_MS;
      return thPoll==null?basicWait:Math.min(basicWait,thPoll);
    }
    if(S.pairStill){
      const basicWait=basicPaceLeft()||TARGET_GAP;
      return thPoll==null?Math.max(TARGET_GAP,basicWait):Math.min(Math.max(TARGET_GAP,basicWait),thPoll);
    }
    if(fired===0){
      const waits=[];
      const basicWait=basicPaceLeft();
      if(basicWait>0)waits.push(basicWait);
      if(thPoll!=null)waits.push(Math.min(GAP_OPT_MAX,thPoll));
      if(S.reason==='rate_cap'&&rateWait>0)waits.push(rateWait);
      if(waits.length)return Math.max(1,Math.min(...waits));
    }
    return TARGET_GAP;
  }
  function clampGap(ms){
    const floor=effectiveFloor();
    const ceil=Math.max(floor,Number(S.gapCeil)||TARGET_GAP);
    const n=Math.round(Number(ms));
    if(!Number.isFinite(n))return ceil;
    return Math.min(ceil,Math.max(floor,n));
  }
  function castBudgetOk(){
    const now=Date.now();
    if(!S.rate.windowStart||now-S.rate.windowStart>=1000){
      S.rate.windowStart=now;S.rate.windowCount=0;S.rate.skips=0;
    }
    const minGap=minSendGap();
    if(minGap>0&&S.rate.lastAt>0&&now-S.rate.lastAt<minGap){S.rate.skips++;return false;}
    if(S.rate.windowCount>=rateCap()){S.rate.skips++;return false;}
    return true;
  }
  function noteCastSend(){
    const now=Date.now();
    if(!S.rate.windowStart||now-S.rate.windowStart>=1000){
      S.rate.windowStart=now;S.rate.windowCount=0;S.rate.skips=0;
    }
    S.rate.windowCount++;
    S.rate.lastAt=now;
  }
  function updateEwma(st){
    const total=Math.max(1,st.casts+st.fail);
    const failRatio=st.fail/total;
    if(!S.ewma.init){
      S.ewma.fail=failRatio;S.ewma.cps=st.cps;S.ewma.init=true;
      return;
    }
    S.ewma.fail=S.ewma.fail*(1-EWMA_A)+failRatio*EWMA_A;
    S.ewma.cps=S.ewma.cps*(1-EWMA_A)+st.cps*EWMA_A;
  }
  function healthScore(st){
    const fail=S.ewma.fail;
    const cap=rateCap();
    // Ưu tiên ổn định socket hơn CPS cao: điểm bão hòa sớm quanh 0.6*cap.
    const cpsN=Math.min(1,S.ewma.cps/Math.max(4,cap*0.7));
    const readyPen=Math.min(1,st.readyMiss/6);
    const castBonus=Math.min(1,st.casts/8);
    const ratePen=S.rate.windowCount>=cap*0.75?0.3:S.ewma.cps>=cap*0.85?0.25:0;
    let score=0.4*castBonus+0.25*cpsN+0.25*(1-fail)-0.35*readyPen-ratePen;
    if(fail>=0.5)score-=0.25;
    if(st.casts===0&&st.fail>=3)score=Math.min(score,0.15);
    return Math.max(0,Math.min(1,score));
  }
  function targetFromScore(score,floor,ceil){
    const t=score*score*(3-2*score);
    return clampGap(ceil+(floor-ceil)*t);
  }
  function adaptGap(st){
    // Khóa hỏi lại singularity 100ms — không burst sync.
    updateEwma(st);
    const score=healthScore(st);
    S.adapt.score=Math.round(score*1000)/1000;
    S.adapt.target=TARGET_GAP;
    if(S.adaptiveGap===false)return {gap:TARGET_GAP,reason:'adapt_off_singularity'};
    if(score>=0.62){S.adapt.goodStreak++;S.adapt.badStreak=0;}
    else if(score<=0.38){S.adapt.badStreak++;S.adapt.goodStreak=0;}
    else{S.adapt.goodStreak=0;S.adapt.badStreak=0;}
    if(S.rate.windowCount>=rateCap()){S.rate.trips++;S.adapt.coolUntil=Date.now()+TARGET_GAP;}
    if(S.gapMs!==TARGET_GAP)return {gap:TARGET_GAP,reason:'adapt_lock_singularity'};
    return {gap:TARGET_GAP,reason:S.pairStill?'adapt_hold_still_pair':'adapt_hold_singularity'};
  }
  function tune(depth){
    if(!S.autoTune||depth>4)return;
    const now=Date.now();
    if(now-S.lastTuneAt<280)return;
    const st=windowStats();
    if(st.samples<6)return;
    S.lastTuneAt=now;
    let changed=false;

    if(S.maxPerTick!==SAFE_MAX_PER_TICK){S.maxPerTick=SAFE_MAX_PER_TICK;S.tuneReason='force_box_1';changed=true;}
    if(st.readyMiss>=4&&S.mode==='tuyetHoc'){S.mode='weave';S.tuneReason='th_starved_to_weave';changed=true;}
    else if(S.mode==='basic'){S.mode='weave';S.tuneReason='prefer_weave';changed=true;}

    const adapted=adaptGap(st);
    if(adapted.gap!==S.gapMs){
      S.gapMs=adapted.gap;
      S.tuneReason=adapted.reason;
      changed=true;
    }else if(!changed){
      S.tuneReason=adapted.reason;
    }

    if(st.cps>=S.best.cps&&st.casts>=3&&S.ewma.fail<=0.35){
      S.best={cps:st.cps,gapMs:S.gapMs,maxPerTick:S.maxPerTick,mode:S.mode};
    }

    if(st.fail>st.casts*3&&S.mode!=='weave'){S.mode='weave';S.tuneReason='fail_to_weave';changed=true;}

    if(changed){
      S.tunes++;
      note('tune',{skill:0,fired:0});
      if(depth<3&&S.maxPerTick!==SAFE_MAX_PER_TICK)tune(depth+1);
    }
  }

  function hitWindowN(){
    if(S.hitWin.nLocked)return Math.max(2,Math.floor(Number(S.hitWin.n)||12));
    const n=rateCap();
    S.hitWin.n=Math.max(2,n);
    return S.hitWin.n;
  }
  // Baseline: n hit trong n giây.
  function hitWindowMs(){
    return hitWindowN()*1000;
  }
  function noteHitCast(){
    if(S.hitWin.enabled===false)return;
    const now=Date.now();
    const n=hitWindowN();
    const win=hitWindowMs();
    S.hitWin.hits.push(now);
    while(S.hitWin.hits.length&&now-S.hitWin.hits[0]>win)S.hitWin.hits.shift();
    if(S.hitWin.hits.length>=n&&now-(S.hitWin.lastAt||0)>=(Number(S.hitWin.minGapMs)||2000)){
      S.hitWin.pending=true;
    }
  }
  function entityType(o){
    const t=Number(o?.property?.get?.('type'));
    return Number.isFinite(t)?t:NaN;
  }
  function isPveEnemy(o){
    return PVE_ENTITY.has(entityType(o));
  }
  // cfg[15] = skill targetKind (nhiều loại; 1=self, còn lại địch).
  function skillTargetKind(skillId){
    try{
      const cfg=W._Ba?._Jtt?._ant?.ins?.getCfgById?.(10000*Number(skillId)+1);
      const k=Number(cfg?.[15]);
      if(Number.isFinite(k))return k;
    }catch(_){}
    return SKILL_ENEMY;
  }
  function applySkillTarget(combat,selfRole,enemy,skillId){
    const tk=skillTargetKind(skillId);
    S.lastTargetKind=tk;
    const dest=tk===SKILL_SELF?selfRole:enemy;
    if(!dest)return {ok:false,tk};
    // Đã đúng đích + kind hợp lệ → không setTarget lại (tránh spam RPC disconnect).
    if(combat.target===dest){
      if(typeof combat.isValidTarget!=='function'||combat.isValidTarget(tk)===true){
        return {ok:true,tk,dest,skipped:true};
      }
    }
    if(typeof combat.setTarget!=='function')return {ok:false,tk};
    try{combat.setTarget(dest,tk);}catch(_){return {ok:false,tk};}
    if(typeof combat.isValidTarget==='function'&&combat.isValidTarget(tk)!==true)return {ok:false,tk};
    return {ok:true,tk,dest,skipped:false};
  }
  // Clear bằng self-kind, gắn lại địch đúng targetKind (không hardcode 1 = self).
  function clearAndRetarget(combat,target,selfRole){
    if(typeof combat?.setTarget!=='function'||!target)return false;
    try{if(selfRole)combat.setTarget(selfRole,SKILL_SELF);}catch(_){}
    const tk=Number.isFinite(S.lastTargetKind)&&S.lastTargetKind!==SKILL_SELF?S.lastTargetKind:SKILL_ENEMY;
    S.lastTargetKind=tk;
    try{combat.setTarget(target,tk);}catch(_){
      try{combat.setTarget(target);}catch(__){return false;}
    }
    const got=combat.target;
    if(typeof combat.isValidTarget==='function'&&combat.isValidTarget(tk)!==true)return false;
    return !!got&&got.isValid!==false&&(got===target||entityType(got)===entityType(target));
  }
  function maybeRetarget(combat,target,selfRole){
    if(!S.hitWin.pending||S.hitWin.enabled===false)return false;
    S.hitWin.pending=false;
    S.hitWin.retargets++;
    S.hitWin.lastAt=Date.now();
    S.hitWin.hits.length=0;
    const ok=clearAndRetarget(combat,target,selfRole);
    if(ok){S.hitWin.ok++;S.hitWin.lastResult='hitwin_retarget_ok';}
    else{S.hitWin.fail++;S.hitWin.lastResult='hitwin_retarget_fail';}
    S.reason=S.hitWin.lastResult;
    return true;
  }

  function castOnce(combat,selector,target,selfRole){
    if(!castBudgetOk())return {ok:false,reason:'rate_cap'};
    // Skill thường CD~0: ưu tiên TH; đứng im đôi → chỉ TH (không spam basic).
    let skill=0;
    if(S.mode==='weave'||S.mode==='all'){
      const th=Number(pickTuyetHoc(selector));
      if(th>0)skill=th;
      else if(S.pairStill){
        // Standing pair used to refuse EVERY slot once no ult was ready, so a
        // tower with all TH cooling sat idle. Basic has no cooldown: allow one
        // paced basic per BASIC_GAP_MS (1s) instead of none. The pace - not a
        // blanket ban - is what keeps the still-pair from spamming and dropping
        // the account. TH always wins when one is castable, so the 5+8 weave
        // is preserved and the actor is never empty-handed during TH recovery.
        if(basicPaceLeft()>0)return {ok:false,reason:'pair_still_basic_pace'};
        const b=Number(pickBasic(selector));
        if(!(b>0))return {ok:false,reason:'pair_still_no_basic'};
        S.pairStillBasicFills=(Number(S.pairStillBasicFills)||0)+1;
        skill=b;
      }
      else if(basicPaceLeft()>0)return {ok:false,reason:'basic_pace'};
      else skill=Number(S.mode==='weave'?pickBasic(selector):pickSkill(selector));
    }else if(S.mode==='basic'&&S.pairStill){
      return {ok:false,reason:'pair_still_th_only'};
    }else{
      skill=Number(pickSkill(selector));
    }
    if(!(skill>0)){
      const reason=S.mode==='tuyetHoc'?'no_ready_tuyet_hoc':S.mode==='basic'?'no_ready_basic':'no_ready_skill';
      return {ok:false,reason};
    }
    if(S.mode==='tuyetHoc'&&!isTh(skill))return {ok:false,reason:'skip_non_th_'+skill};
    if(S.mode==='basic'&&!isBasic(skill))return {ok:false,reason:'skip_non_basic_'+skill};
    if(isBasic(skill)&&basicPaceLeft()>0)return {ok:false,reason:'basic_pace'};
    const aim=applySkillTarget(combat,selfRole,target,skill);
    if(!aim.ok)return {ok:false,reason:'target_kind_'+aim.tk};
    if(aim.tk!==SKILL_SELF&&combat.target!==target&&combat.target!==aim.dest){
      return {ok:false,reason:'target_changed'};
    }
    // Chặn companion onPlayerCast re-enter cùng stack native combat (disconnect / call stack).
    W.KVPV_RECURSIVE_CAST_SENDING=true;
    try{
      if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,aim.dest||target,combat,'92-recursive-cast');
      else{
        try{combat.combat(skill,0,aim.tk);}catch(_){combat.combat(skill);}
      }
    }finally{
      W.KVPV_RECURSIVE_CAST_SENDING=false;
    }
    noteCastSend();
    noteHitCast();
    S.casts++;S.lastSkill=skill;S.lastAt=Date.now();
    if(isTh(skill))S.thCasts++;
    if(isBasic(skill)){S.basicCasts++;S.rate.lastBasicAt=S.lastAt;}
    S.reason='cast_'+skill+(isTh(skill)?'_th':'')+(isBasic(skill)?'_basic':'')+'_tk'+aim.tk+(S.farRing?'_far':'');
    note('cast',{skill,fired:1});
    return {ok:true,skill};
  }

  // Vòng lặp thay đệ quy — tránh cộng thêm N frame lên call stack native combat.
  function burstTick(combat,selector,target,selfRole){
    const limit=Math.max(1,Math.min(20,Number(S.maxPerTick)||1));
    let n=0;
    while(n<limit){
      S.tickDepth=n;
      if(n>S.maxTickDepth)S.maxTickDepth=n;
      const result=castOnce(combat,selector,target,selfRole);
      if(!result.ok){
        if(n===0){S.reason=result.reason;note('fail',{skill:result.reason,fired:0});}
        break;
      }
      n++;
    }
    return n;
  }

  function step(gen,depth){
    if(gen!==S.gen||!S.enabled){S.reason=S.enabled?'stale_gen':'off';return;}
    S.depth=depth;
    if(depth>S.maxDepth)S.maxDepth=depth;
    S.ticks++;
    try{
      if(!owned()){stop(W.__KVPV_UNIVERSAL_HALTED?'universal_halt':'actor_changed');return;}
      if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';schedule(gen,depth+1,50);return;}
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='manual_ui';schedule(gen,depth+1,50);return;}
      const r=role();
      const combat=component(r,'_Het');
      const selector=component(r,'_Eet');
      if(!r||typeof combat?.combat!=='function'||!selector){
        S.reason='waiting_native';schedule(gen,depth+1,16);return;
      }
      const target=combat.target;
      const kind=entityType(target);
      S.targetType=Number.isFinite(kind)?kind:null;
      if(!target||target.isValid===false||!isPveEnemy(target)){
        S.reason='waiting_monster';S.distance=null;schedule(gen,depth+1,16);return;
      }
      const hp=target.property?.get?.('hp');
      if(Array.isArray(hp)&&Number(hp[0])<=0){S.reason='target_dead';schedule(gen,depth+1,16);return;}
      const a=pos(r),b=pos(target);
      const d=a&&b?Math.hypot(a.x-b.x,a.y-b.y):NaN;
      S.distance=Number.isFinite(d)?Math.round(d*100)/100:null;
      notePosStill(S.still,b);
      notePosStill(S.selfStill,a);
      const pairStill=publishPairStill();
      S.farRing=!!scopeKind();
      if(!canCastRange(combat,d,S.farRing)){
        S.reason='out_of_range';note('fail',{skill:'out_of_range',fired:0});
        if(S.autoTune)tune(0);
        schedule(gen,depth+1,pairStill?TARGET_GAP:16);return;
      }
      // Đứng im đôi: tối đa 1 cast rồi nghỉ đủ TARGET_GAP — không xả theo CD sẵn.
      if(pairStill&&S.rate.lastAt>0&&Date.now()-S.rate.lastAt<TARGET_GAP){
        S.reason='pair_still_pace';
        schedule(gen,depth+1,TARGET_GAP-(Date.now()-S.rate.lastAt));
        return;
      }
      const fired=burstTick(combat,selector,target,r);
      if(S.autoTune)tune(0);
      if(maybeRetarget(combat,target,r)){
        schedule(gen,depth+1,continuousPoll(selector,0));
        return;
      }
      if(fired===0&&S.reason==='rate_cap'){
        S.adapt.coolUntil=Math.max(S.adapt.coolUntil,Date.now()+TARGET_GAP);
      }
      schedule(gen,depth+1,continuousPoll(selector,fired));
    }catch(e){
      S.error=String(e?.message??e);S.reason='error';
      note('fail',{skill:'error',fired:0});
      if(S.autoTune){
        S.gapMs=clampGap(S.gapCeil||TARGET_GAP);S.maxPerTick=SAFE_MAX_PER_TICK;S.tuneReason='error_keep_profile';
        S.adapt.coolUntil=Date.now()+900;S.adapt.goodStreak=0;S.adapt.badStreak=1;
      }
      schedule(gen,depth+1,16);
    }
  }

  function applyOptions(options){
    if(!options||typeof options!=='object')return;
    if(options.gapFloor!=null){
      const f=Number(options.gapFloor);
      if(!Number.isFinite(f)||f<1||f>GAP_OPT_MAX)throw Error('gapFloor must be 1..'+GAP_OPT_MAX);
      S.gapFloor=Math.floor(f);
    }
    if(options.gapCeil!=null){
      const c=Number(options.gapCeil);
      if(!Number.isFinite(c)||c<1||c>GAP_OPT_MAX)throw Error('gapCeil must be 1..'+GAP_OPT_MAX);
      S.gapCeil=Math.floor(c);
    }
    if(S.gapFloor>S.gapCeil){
      const t=S.gapFloor;S.gapFloor=S.gapCeil;S.gapCeil=t;
    }
    if(options.adaptiveGap!=null){
      if(typeof options.adaptiveGap!=='boolean')throw Error('adaptiveGap must be boolean');
      S.adaptiveGap=options.adaptiveGap;
    }
    if(options.maxPerSec!=null){
      const n=Number(options.maxPerSec);
      if(!Number.isFinite(n)||n<1||n>100)throw Error('maxPerSec must be 1..100');
      S.rate.maxPerSec=Math.floor(n);
    }
    if(options.minGapMs!=null){
      const g=Number(options.minGapMs);
      if(!Number.isFinite(g)||g<1||g>5000)throw Error('minGapMs must be 1..5000');
      S.rate.minGapMs=Math.floor(g);
    }
    if(options.gapMs!=null){
      const g=Number(options.gapMs);
      if(!Number.isFinite(g)||g<1||g>GAP_OPT_MAX)throw Error('gapMs must be 1..'+GAP_OPT_MAX);
      S.gapMs=clampGap(g);
    }
    if(options.maxPerTick!=null){
      const n=Number(options.maxPerTick);
      if(!Number.isFinite(n)||n<1||n>20)throw Error('maxPerTick must be 1..20');
      S.maxPerTick=Math.min(SAFE_MAX_PER_TICK,Math.floor(n));
    }
    if(options.mode!=null){
      const mode=String(options.mode);
      if(!MODES.includes(mode))throw Error('mode must be all|tuyetHoc|basic|weave');
      S.mode=mode;
    }
    if(options.autoTune!=null){
      if(typeof options.autoTune!=='boolean')throw Error('autoTune must be boolean');
      S.autoTune=options.autoTune;
    }
    if(options.singularity!=null){
      if(typeof options.singularity!=='boolean')throw Error('singularity must be boolean');
      S.singularity=options.singularity;
    }
    if(options.hitRetarget!=null){
      if(typeof options.hitRetarget!=='boolean')throw Error('hitRetarget must be boolean');
      S.hitWin.enabled=options.hitRetarget;
    }
    if(options.hitWindowN!=null){
      const n=Number(options.hitWindowN);
      if(!Number.isFinite(n)||n<2||n>100)throw Error('hitWindowN must be 2..100');
      S.hitWin.n=Math.floor(n);
      S.hitWin.nLocked=true;
    }
    if(options.hitRetargetGapMs!=null){
      const g=Number(options.hitRetargetGapMs);
      if(!Number.isFinite(g)||g<200||g>60000)throw Error('hitRetargetGapMs must be 200..60000');
      S.hitWin.minGapMs=Math.floor(g);
    }
  }

  function start(options={}){
    if(W.__KVPV_UNIVERSAL_HALTED){S.reason='universal_halt';return status();}
    if(!ownActor)ownActor=actorId();
    // Fallback only (Abigail, 2026-12-16): the optimized skill package
    // (08 character + 50 companion) is the default cast owner. Desktop
    // control calls start() with no arguments for every profile-on module,
    // and that plain start must NOT arm singularity or 08/50 yield to 92.
    // Only an explicit singularity:true opt-in (configure/armSingularity/
    // agent cast.start) makes 92 the owner.
    if(options?.singularity!==true){
      if(S.enabled)stop('fallback_standby_package_owner');
      S.singularity=false;S.enabled=false;
      W.KVPV_RECURSIVE_CAST_RUNNING=false;W.KVPV_RECURSIVE_CAST_SENDING=false;
      S.reason='fallback_standby_package_owner';
      return status();
    }
    applyOptions(options);
    S.gapFloor=TARGET_GAP;S.gapCeil=TARGET_GAP;
    if(options?.gapMs==null)S.gapMs=TARGET_GAP;
    else S.gapMs=TARGET_GAP;
    if(options?.minGapMs==null)S.rate.minGapMs=rateFloorMs();
    S.maxPerTick=SAFE_MAX_PER_TICK;
    if(options?.mode==null)S.mode='weave';
    if(options?.autoTune==null)S.autoTune=true;
    if(options?.adaptiveGap==null)S.adaptiveGap=true;
    if(options?.maxPerSec==null)S.rate.maxPerSec=SAFE_MAX_PER_SEC;
    S.enabled=true;W.KVPV_RECURSIVE_CAST_RUNNING=true;
    S.reason='singularity_recursive';S.error='';S.tuneReason='singularity_92_100ms_box1';
    S.depth=0;S.maxDepth=0;S.tickDepth=0;S.maxTickDepth=0;
    S.casts=0;S.thCasts=0;S.basicCasts=0;S.ticks=0;S.tunes=0;
    S.lastSkill=0;S.thCursor=0;S.basicCursor=0;S.window.length=0;
    S.startedAt=Date.now();S.lastTuneAt=0;S.best={cps:0,gapMs:S.gapMs,maxPerTick:S.maxPerTick,mode:S.mode};
    S.ewma={fail:0,cps:0,init:false};
    S.adapt={score:0,goodStreak:0,badStreak:0,coolUntil:0,target:S.gapMs};
    S.rate.windowStart=0;S.rate.windowCount=0;S.rate.lastAt=0;S.rate.lastBasicAt=0;S.rate.skips=0;S.rate.trips=0;
    S.still={x:null,y:null,at:0,still:false};
    S.selfStill={x:null,y:null,at:0,still:false};
    S.pairStill=false;W.KVPV_RECURSIVE_CAST_STILL_PAIR=false;
    S.hitWin.hits.length=0;S.hitWin.pending=false;S.hitWin.retargets=0;S.hitWin.ok=0;S.hitWin.fail=0;S.hitWin.lastAt=0;S.hitWin.lastResult='';
    if(options?.hitRetarget==null)S.hitWin.enabled=false;
    if(options?.hitWindowN==null){S.hitWin.nLocked=false;S.hitWin.n=Math.max(2,rateCap());}
    S.agent.starts++;
    S.gen++;
    ensureArmWatch();
    clearTimer();
    step(S.gen,0);
    return status();
  }
  function stop(reason='stop'){
    // Manual/agent/reinit tắt singularity auto-rearm; chỉ rearm/agent_rearm giữ cờ để watch đá lại.
    if(reason!=='rearm'&&reason!=='agent_rearm')S.singularity=false;
    S.enabled=false;W.KVPV_RECURSIVE_CAST_RUNNING=false;W.KVPV_RECURSIVE_CAST_SENDING=false;
    W.KVPV_RECURSIVE_CAST_STILL_PAIR=false;S.pairStill=false;
    S.gen++;clearTimer();
    if(!S.singularity)clearArmTimer();
    S.reason=reason;return status();
  }
  function configure(config={}){
    applyOptions(config);
    if(S.singularity&&!S.enabled)armSingularity('configure');
    return status();
  }
  function status(){
    const st=windowStats();
    const elapsed=S.startedAt?Math.max(1,(S.lastAt||Date.now())-S.startedAt):0;
    const cps=elapsed>0?Math.round((S.casts*1000/elapsed)*100)/100:0;
    const coolLeft=Math.max(0,(S.adapt.coolUntil||0)-Date.now());
    return {
      enabled:S.enabled,singularity:S.singularity,autoTune:S.autoTune,adaptiveGap:S.adaptiveGap,
      mode:S.mode,gapMs:S.gapMs,gapFloor:S.gapFloor,gapCeil:S.gapCeil,gapTarget:S.adapt.target,
      effectiveFloor:effectiveFloor(),maxPerTick:S.maxPerTick,
      depth:S.depth,maxDepth:S.maxDepth,tickDepth:S.tickDepth,maxTickDepth:S.maxTickDepth,
      casts:S.casts,thCasts:S.thCasts,basicCasts:S.basicCasts,ticks:S.ticks,tunes:S.tunes,
      castsPerSec:cps,windowCps:Math.round(st.cps*100)/100,windowFail:st.fail,windowCasts:st.casts,
      ewmaFail:Math.round(S.ewma.fail*1000)/1000,ewmaCps:Math.round(S.ewma.cps*100)/100,
      adaptScore:S.adapt.score,goodStreak:S.adapt.goodStreak,badStreak:S.adapt.badStreak,coolMs:coolLeft,
      rateCap:rateCap(),rateCount:S.rate.windowCount,rateSkips:S.rate.skips,rateTrips:S.rate.trips,
      minGapMs:S.rate.minGapMs,minSendGap:minSendGap(),basicGapMs:BASIC_GAP_MS,basicPaceLeft:basicPaceLeft(),
      safeMaxPerTick:SAFE_MAX_PER_TICK,
      hitRetarget:S.hitWin.enabled,hitWindowN:hitWindowN(),hitWindowMs:hitWindowMs(),hitWinLocked:S.hitWin.nLocked,hitWinCount:S.hitWin.hits.length,
      hitRetargets:S.hitWin.retargets,hitRetargetOk:S.hitWin.ok,hitRetargetFail:S.hitWin.fail,hitWinLast:S.hitWin.lastResult,
      targetStill:S.still.still,selfStill:S.selfStill.still,pairStill:S.pairStill,
      pairStillBasicFills:Number(S.pairStillBasicFills)||0,
      best:S.best,tuneReason:S.tuneReason,agent:{...S.agent},
      lastSkill:S.lastSkill,lastAt:S.lastAt,distance:S.distance,
      targetType:S.targetType,lastTargetKind:S.lastTargetKind,
      farRing:S.farRing,validRange:S.validRange,reason:S.reason,error:S.error
    };
  }

  function armSingularity(why){
    if(!S.singularity)return status();
    if(S.enabled)return status();
    S.agent.rearms++;
    return start({mode:'weave',gapMs:S.gapCeil||TARGET_GAP,maxPerTick:SAFE_MAX_PER_TICK,autoTune:true,adaptiveGap:true,singularity:true,reason:why||'singularity'});
  }

  function handleAgent(task){
    S.agent.delegates++;
    const kind=String(task?.kind||'');
    if(kind==='cast.status'||kind==='singularity.status')return {ok:true,status:status()};
    if(kind==='cast.stop'||kind==='singularity.stop')return {ok:true,status:stop('agent_stop')};
    if(kind==='cast.start'||kind==='singularity.start'||kind==='cast.singularity'||kind==='singularity.recursive'){
      S.singularity=true;
      return {ok:true,status:armSingularity(kind)};
    }
    if(kind==='cast.tune'){
      tune(0);
      return {ok:true,status:status()};
    }
    return {ok:false,reason:'unknown-kind',kind};
  }

  function clearArmTimer(){
    if(S.armTimer==null)return;
    const clear=W.KVPV_V1?.timers?.clearInterval??W.clearInterval;
    try{clear?.(S.armTimer);}catch(_){}
    S.armTimer=null;
  }
  function ensureArmWatch(){
    if(S.armTimer!=null)return;
    const set=W.KVPV_V1?.timers?.setInterval??W.setInterval;
    if(typeof set!=='function')return;
    S.armTimer=set(()=>{
      if(!S.singularity)return;
      if(S.enabled){
        // Timer mất nhưng enabled còn: đá lại step, không reset counter.
        if(S.timer==null){
          S.agent.rearms++;
          S.reason='agent_kick';
          step(S.gen,S.depth||0);
        }
        return;
      }
      armSingularity('agent_rearm');
    },1000);
  }

  W.KVPV_RECURSIVE_CAST=Object.freeze({start,stop,status,configure,armSingularity});
  W.KVPV_BOT_MANAGER?.register?.({
    id:'singularity-cast',
    role:'singularity-cast',
    owns:['cast.status','cast.start','cast.stop','cast.tune','cast.singularity','singularity.status','singularity.start','singularity.stop','singularity.recursive'],
    capacity:1,
    minIntervalMs:0,
    handle:handleAgent
  });
  // Opt-in only: do not arm at boot. The optimized skill package (50/08)
  // is the default cast owner; 92 starts only via explicit singularity:true
  // (configure/armSingularity/agent cast.start). Plain start() is standby.
  ensureArmWatch();
  return W.KVPV_RECURSIVE_CAST;
}

export const api=Object.freeze({
  get KVPV_RECURSIVE_CAST(){return globalThis.KVPV_RECURSIVE_CAST;}
});
