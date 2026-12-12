/* ===== KVPV SRC =====
 * Singularity recursive cast agent. KVPV_RECURSIVE_CAST.
 * Bot: id=singularity-cast, role=singularity-cast.
 * Tự start mode đệ quy ngay khi initialize (gap baseline 100ms, box 1, weave, autoTune).
 * Chống disconnect: 1 cast/tick (không burst đồng bộ), minGap≥100ms, trần ≤10/s,
 * không setTarget lại nếu đã đúng đích; autoTune không được đẩy box lên 20.
 * Hit-window baseline: server giới hạn n hit / n giây (n = rateCap, mặc định 12).
 * Đủ n cast trong cửa sổ n giây → clear target rồi setTarget lại, thử reset cửa sổ.
 * Target nhiều loại: entity type 0/1 (PvE); skill targetKind từ cfg[15] (0 địch, 1 tự).
 * Đứng xa 310 do keeper; agent chỉ cast + tự đo/tự sửa.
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
    singularity:true,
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
    gapMs:100,
    gapFloor:50,
    gapCeil:100,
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
    best:{cps:0,gapMs:100,maxPerTick:1,mode:'weave'},
    ewma:{fail:0,cps:0,init:false},
    adapt:{score:0,goodStreak:0,badStreak:0,coolUntil:0,target:100},
    // Safe send budget: 1 cast/tick + minGap + trần/s — tránh burst 0ms gây drop socket.
    rate:{maxPerSec:10,minGapMs:100,windowStart:0,windowCount:0,lastAt:0,skips:0,trips:0},
    // Hit-window: n hit / n s; retarget thưa để khỏi spam setTarget.
    hitWin:{enabled:true,n:10,nLocked:false,hits:[],pending:false,retargets:0,ok:0,fail:0,lastAt:0,minGapMs:5000,lastResult:''},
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
        if(pred(chosen)){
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

  // Baseline gap 100ms; 1 cast/tick; EWMA + trần cast chống disconnect.
  const TARGET_GAP=100;
  const EWMA_A=0.28;
  const SAFE_MAX_PER_SEC=10;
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
    return Math.max(100,Number(S.rate.minGapMs)||100,rateFloorMs(),TARGET_GAP);
  }
  function effectiveFloor(){
    const cfg=Math.max(1,Number(S.gapFloor)||50);
    return Math.max(cfg,minSendGap());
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
    // lastAt có thể được cộng giả lập sau cast đồng bộ — chặn burst cùng ms.
    if(S.rate.lastAt>0&&now-S.rate.lastAt<minGap){S.rate.skips++;return false;}
    if(S.rate.windowCount>=rateCap()){S.rate.skips++;return false;}
    return true;
  }
  function noteCastSend(){
    const now=Date.now();
    const minGap=minSendGap();
    if(!S.rate.windowStart||now-S.rate.windowStart>=1000){
      S.rate.windowStart=now;S.rate.windowCount=0;S.rate.skips=0;
    }
    S.rate.windowCount++;
    // Đặt lastAt tối thiểu now, và ≥ previous+minGap để cùng tick không lách budget.
    S.rate.lastAt=Math.max(now, (S.rate.lastAt||0)+minGap);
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
  function nextReadyWait(selector){
    const now=Date.now();
    let best=Infinity;
    const rows=[...(Array.isArray(selector?._rtt)?selector._rtt:[]),...(Array.isArray(selector?._wet)?selector._wet:[])];
    for(const row of rows){
      const id=Number(row?.[0]);
      if(!isTh(id)&&!isBasic(id))continue;
      const readyAt=Number(row?.[1]);
      if(!Number.isFinite(readyAt))continue;
      const wait=readyAt-now;
      if(wait>0&&wait<best)best=wait;
    }
    return Number.isFinite(best)?best:null;
  }
  function adaptGap(st){
    const floor=effectiveFloor();
    const ceil=Math.max(floor,Number(S.gapCeil)||TARGET_GAP);
    if(S.adaptiveGap===false){
      S.adapt.target=ceil;S.adapt.score=0;
      return {gap:ceil,reason:'adapt_off_ceil'};
    }
    updateEwma(st);
    const score=healthScore(st);
    S.adapt.score=Math.round(score*1000)/1000;
    let ideal=targetFromScore(score,floor,ceil);
    const now=Date.now();
    const cap=rateCap();
    let reason='adapt_hold';

    if(score>=0.62){S.adapt.goodStreak++;S.adapt.badStreak=0;}
    else if(score<=0.38){S.adapt.badStreak++;S.adapt.goodStreak=0;}
    else{S.adapt.goodStreak=0;S.adapt.badStreak=0;}

    let gap=S.gapMs;
    // Ưu tiên chống disconnect: gần trần cast/s → nới gap + cool dài.
    if(S.rate.windowCount>=cap||S.rate.skips>0&&S.rate.windowCount>=Math.max(1,cap-1)){
      gap=Math.max(gap,rateFloorMs()*1.25,ideal,S.gapMs);
      gap=Math.min(ceil,Math.max(gap,S.gapMs*1.35+40));
      S.adapt.coolUntil=now+1500;
      S.adapt.goodStreak=0;S.adapt.badStreak=Math.max(S.adapt.badStreak,1);
      S.rate.trips++;
      reason='adapt_widen_rate';
    }else if(S.adapt.badStreak>=1||st.readyMiss>=3||S.ewma.fail>=0.48){
      gap=Math.min(ceil,Math.max(ideal,S.gapMs*1.4+50));
      S.adapt.coolUntil=now+1100;
      reason=st.readyMiss>=3?'adapt_widen_ready':S.ewma.fail>=0.48?'adapt_widen_fail':'adapt_widen_score';
    }else if(now<S.adapt.coolUntil){
      gap=Math.max(S.gapMs,Math.min(ceil,ideal));
      reason='adapt_cool_hold';
    }else if(S.adapt.goodStreak>=3){
      // Thu chậm hơn (cần 3 streak) để khỏi lao về floor gây drop socket.
      gap=S.gapMs*0.78+ideal*0.22;
      reason=S.ewma.cps>=(S.best.cps||0)?'adapt_shrink_cps':'adapt_shrink_smart';
    }else if(S.best.cps>0&&st.cps+2<S.best.cps&&S.best.gapMs>0){
      gap=S.gapMs*0.75+clampGap(S.best.gapMs)*0.25;
      reason='adapt_restore_best_gap';
    }else{
      gap=S.gapMs*0.9+ideal*0.1;
      reason='adapt_drift';
    }

    gap=clampGap(gap);
    S.adapt.target=gap;
    if(Math.abs(gap-S.gapMs)<8)return {gap:S.gapMs,reason:reason==='adapt_cool_hold'||reason==='adapt_widen_rate'?reason:'adapt_hold'};
    return {gap,reason};
  }
  function tune(depth){
    if(!S.autoTune||depth>4)return;
    const now=Date.now();
    if(now-S.lastTuneAt<280)return;
    const st=windowStats();
    if(st.samples<6)return;
    S.lastTuneAt=now;
    let changed=false;

    // Không bao giờ đẩy box > 1 — burst đồng bộ là nguyên nhân disconnect.
    if(S.maxPerTick!==SAFE_MAX_PER_TICK){S.maxPerTick=SAFE_MAX_PER_TICK;S.tuneReason='force_box_safe_1';changed=true;}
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
    const skill=Number(pickSkill(selector));
    if(!(skill>0)){
      const reason=S.mode==='tuyetHoc'?'no_ready_tuyet_hoc':S.mode==='basic'?'no_ready_basic':'no_ready_skill';
      return {ok:false,reason};
    }
    if(S.mode==='tuyetHoc'&&!isTh(skill))return {ok:false,reason:'skip_non_th_'+skill};
    if(S.mode==='basic'&&!isBasic(skill))return {ok:false,reason:'skip_non_basic_'+skill};
    const aim=applySkillTarget(combat,selfRole,target,skill);
    if(!aim.ok)return {ok:false,reason:'target_kind_'+aim.tk};
    if(aim.tk!==SKILL_SELF&&combat.target!==target&&combat.target!==aim.dest){
      return {ok:false,reason:'target_changed'};
    }
    if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,aim.dest||target,combat,'92-recursive-cast');
    else{
      try{combat.combat(skill,0,aim.tk);}catch(_){combat.combat(skill);}
    }
    noteCastSend();
    noteHitCast();
    S.casts++;S.lastSkill=skill;S.lastAt=Date.now();
    if(isTh(skill))S.thCasts++;
    if(isBasic(skill))S.basicCasts++;
    S.reason='cast_'+skill+(isTh(skill)?'_th':'')+(isBasic(skill)?'_basic':'')+'_tk'+aim.tk+(S.farRing?'_far':'');
    note('cast',{skill,fired:1});
    return {ok:true,skill};
  }

  function burstTick(combat,selector,target,selfRole,n){
    S.tickDepth=n;
    if(n>S.maxTickDepth)S.maxTickDepth=n;
    if(n>=S.maxPerTick)return n;
    const result=castOnce(combat,selector,target,selfRole);
    if(!result.ok){
      if(n===0){S.reason=result.reason;note('fail',{skill:result.reason,fired:0});}
      return n;
    }
    return burstTick(combat,selector,target,selfRole,n+1);
  }

  function step(gen,depth){
    if(gen!==S.gen||!S.enabled){S.reason=S.enabled?'stale_gen':'off';return;}
    S.depth=depth;
    if(depth>S.maxDepth)S.maxDepth=depth;
    S.ticks++;
    try{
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
      S.farRing=!!scopeKind();
      if(!canCastRange(combat,d,S.farRing)){
        S.reason='out_of_range';note('fail',{skill:'out_of_range',fired:0});
        if(S.autoTune)tune(0);
        schedule(gen,depth+1,Math.min(120,Math.max(16,S.gapMs)));return;
      }
      const fired=burstTick(combat,selector,target,r,0);
      // castOnce đã note từng cast — không note lại cả burst (tránh lệch windowCps/autoTune).
      if(S.autoTune)tune(0);
      // Đủ n hit trong n giây (baseline) → bỏ target rồi gắn lại, thử reset cửa sổ.
      if(maybeRetarget(combat,target,r)){
        schedule(gen,depth+1,Math.max(40,Math.min(120,S.gapMs)));
        return;
      }
      // Poll ≥ minSendGap sau mọi cast — không bao giờ hỏi lại sớm hơn budget an toàn.
      let poll=Math.max(minSendGap(),S.gapMs);
      if(fired===0&&S.reason==='rate_cap'){
        const since=Date.now()-(S.rate.lastAt||0);
        const wait=Math.max(0,minSendGap()-since);
        poll=Math.max(minSendGap(),wait||minSendGap(),S.gapMs);
        S.adapt.coolUntil=Math.max(S.adapt.coolUntil,Date.now()+1500);
      }else if(fired===0&&/no_ready/.test(String(S.reason||''))){
        const wait=nextReadyWait(selector);
        if(wait!=null)poll=Math.max(minSendGap(),Math.min(S.gapMs,Math.max(8,wait+2)));
      }
      schedule(gen,depth+1,poll);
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
      if(!Number.isFinite(f)||f<1||f>5000)throw Error('gapFloor must be 1..5000');
      S.gapFloor=Math.floor(f);
    }
    if(options.gapCeil!=null){
      const c=Number(options.gapCeil);
      if(!Number.isFinite(c)||c<1||c>5000)throw Error('gapCeil must be 1..5000');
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
      if(!Number.isFinite(g)||g<1||g>5000)throw Error('gapMs must be 1..5000');
      S.gapMs=clampGap(g);
    }
    if(options.maxPerTick!=null){
      const n=Number(options.maxPerTick);
      // Trần cứng 1 để chống disconnect; configure >1 bị kẹp về 1.
      if(!Number.isFinite(n)||n<1||n>20)throw Error('maxPerTick must be 1..20');
      S.maxPerTick=SAFE_MAX_PER_TICK;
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
    applyOptions(options);
    if(options?.gapMs==null)S.gapMs=clampGap(S.gapCeil||TARGET_GAP);
    S.maxPerTick=SAFE_MAX_PER_TICK;
    if(options?.mode==null)S.mode='weave';
    if(options?.autoTune==null)S.autoTune=true;
    if(options?.singularity==null)S.singularity=true;
    if(options?.adaptiveGap==null)S.adaptiveGap=true;
    if(options?.minGapMs==null)S.rate.minGapMs=Math.max(100,Number(S.rate.minGapMs)||100);
    if(options?.maxPerSec==null)S.rate.maxPerSec=SAFE_MAX_PER_SEC;
    S.enabled=true;S.reason='singularity_recursive';S.error='';S.tuneReason='disconnect_safe_profile';
    S.depth=0;S.maxDepth=0;S.tickDepth=0;S.maxTickDepth=0;
    S.casts=0;S.thCasts=0;S.basicCasts=0;S.ticks=0;S.tunes=0;
    S.lastSkill=0;S.thCursor=0;S.basicCursor=0;S.window.length=0;
    S.startedAt=Date.now();S.lastTuneAt=0;S.best={cps:0,gapMs:S.gapMs,maxPerTick:S.maxPerTick,mode:S.mode};
    S.ewma={fail:0,cps:0,init:false};
    S.adapt={score:0,goodStreak:0,badStreak:0,coolUntil:0,target:S.gapMs};
    S.rate.windowStart=0;S.rate.windowCount=0;S.rate.lastAt=0;S.rate.skips=0;S.rate.trips=0;
    S.hitWin.hits.length=0;S.hitWin.pending=false;S.hitWin.retargets=0;S.hitWin.ok=0;S.hitWin.fail=0;S.hitWin.lastAt=0;S.hitWin.lastResult='';
    if(options?.hitRetarget==null)S.hitWin.enabled=true;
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
    S.enabled=false;S.gen++;clearTimer();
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
      minGapMs:S.rate.minGapMs,minSendGap:minSendGap(),safeMaxPerTick:SAFE_MAX_PER_TICK,
      hitRetarget:S.hitWin.enabled,hitWindowN:hitWindowN(),hitWindowMs:hitWindowMs(),hitWinLocked:S.hitWin.nLocked,hitWinCount:S.hitWin.hits.length,
      hitRetargets:S.hitWin.retargets,hitRetargetOk:S.hitWin.ok,hitRetargetFail:S.hitWin.fail,hitWinLast:S.hitWin.lastResult,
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
  // Singularity: gắn agent và chạy đệ quy ngay.
  armSingularity('boot');
  ensureArmWatch();
  W.KVPV_BOT_MANAGER?.delegate?.('singularity-cast',{kind:'cast.singularity'});
  return W.KVPV_RECURSIVE_CAST;
}

export const api=Object.freeze({
  get KVPV_RECURSIVE_CAST(){return globalThis.KVPV_RECURSIVE_CAST;}
});
