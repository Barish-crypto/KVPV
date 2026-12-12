/* ===== KVPV SRC =====
 * Singularity recursive cast (opt-in). KVPV_RECURSIVE_CAST.
 * Đứng xa 310 (keeper riêng). Cast qua native selector/combat.
 * Tự đo (cửa sổ trượt) → tự sửa gapMs / maxPerTick / mode bằng đệ quy tune.
 * Mặc định: mode weave, gap 1ms, maxPerTick 20, autoTune bật khi start.
 */
import {getKVPV_RECURSIVE_CAST as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_RECURSIVE_CAST_start(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_stop(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_status(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_configure(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["configure"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.configure is not available");return Reflect.apply(fn,target,args);}

export function initialize(){
  const W=globalThis;
  const FAR=Object.freeze(['THIEN_QUAN','LINH_LUNG','PHU_VAN']);
  const MODES=Object.freeze(['all','tuyetHoc','basic','weave']);
  const WIN=40;
  const S={
    enabled:false,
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
    gapMs:1,
    maxPerTick:20,
    gen:0,
    distance:null,
    farRing:false,
    validRange:null,
    thCursor:0,
    basicCursor:0,
    window:[],
    lastTuneAt:0,
    best:{cps:0,gapMs:1,maxPerTick:20,mode:'weave'}
  };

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
  function rosterIds(selector,pred,cursorKey){
    const ids=[];const seen=new Set();
    const push=row=>{
      const id=Number(Array.isArray(row)?row[0]:row);
      if(!pred(id)||seen.has(id))return;
      seen.add(id);ids.push(id);
    };
    for(const row of filterRows(selector._rtt,pred))push(row);
    for(const row of filterRows(selector._wet,pred))push(row);
    const learned=W._vX?.ins?.skills??W._Ba?._rJ?._O$?.ins?.skills??[];
    for(const row of (Array.isArray(learned)?learned:[]))push(row);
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
        const chosen=Number(selector._f7t(active,common,1));
        if(pred(chosen)){
          const roster=rosterIds(selector,pred,cursorKey);
          advanceCursor(cursorKey,chosen,roster);
          return chosen;
        }
      }catch(_){}
    }
    const roster=rosterIds(selector,pred,cursorKey);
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

  // Đệ quy tự sửa: đo cửa sổ → chỉnh 1 thông số → nếu xấu thì tune sâu hơn (giới hạn).
  function tune(depth){
    if(!S.autoTune||depth>4)return;
    const now=Date.now();
    if(now-S.lastTuneAt<400)return;
    const st=windowStats();
    if(st.samples<8)return;
    S.lastTuneAt=now;
    const before={gapMs:S.gapMs,maxPerTick:S.maxPerTick,mode:S.mode,cps:st.cps};
    let changed=false;

    if(st.fail>st.casts*2&&S.gapMs<40){
      S.gapMs=Math.min(40,S.gapMs+Math.max(1,Math.floor(S.gapMs||1)));
      S.tuneReason='backoff_fail';changed=true;
    }else if(st.readyMiss>=6&&st.casts<=1){
      if(S.mode==='tuyetHoc'){S.mode='weave';S.tuneReason='th_starved_to_weave';changed=true;}
      else if(S.gapMs<25){S.gapMs=Math.min(25,S.gapMs+2);S.tuneReason='backoff_no_ready';changed=true;}
    }else if(st.cps>=S.best.cps&&st.casts>=4){
      S.best={cps:st.cps,gapMs:S.gapMs,maxPerTick:S.maxPerTick,mode:S.mode};
      if(st.firedSum/Math.max(st.samples,1)>=S.maxPerTick*0.7&&S.maxPerTick<20){
        S.maxPerTick=Math.min(20,S.maxPerTick+2);S.tuneReason='raise_box';changed=true;
      }else if(S.gapMs>1&&st.fail<=2){
        S.gapMs=Math.max(1,S.gapMs-1);S.tuneReason='tighten_gap';changed=true;
      }
    }else if(st.cps+0.5<S.best.cps&&S.best.cps>0){
      S.gapMs=S.best.gapMs;S.maxPerTick=S.best.maxPerTick;S.mode=S.best.mode;
      S.tuneReason='restore_best';changed=true;
    }else if(S.farRing&&S.mode==='basic'&&st.th===0&&st.casts>0){
      S.mode='weave';S.tuneReason='far_prefer_weave';changed=true;
    }

    if(changed){
      S.tunes++;
      note('tune',{skill:0,fired:0});
      // Đệ quy: nếu sau chỉnh mà cửa sổ vẫn xấu, tune thêm một lớp.
      if(depth<3&&(st.fail>st.casts||st.cps<0.2))tune(depth+1);
    }
    void before;
  }

  function castOnce(combat,selector,target){
    const skill=Number(pickSkill(selector));
    if(!(skill>0)){
      const reason=S.mode==='tuyetHoc'?'no_ready_tuyet_hoc':S.mode==='basic'?'no_ready_basic':'no_ready_skill';
      return {ok:false,reason};
    }
    if(S.mode==='tuyetHoc'&&!isTh(skill))return {ok:false,reason:'skip_non_th_'+skill};
    if(S.mode==='basic'&&!isBasic(skill))return {ok:false,reason:'skip_non_basic_'+skill};
    if(combat.target!==target)return {ok:false,reason:'target_changed'};
    if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'92-recursive-cast');
    else combat.combat(skill);
    S.casts++;S.lastSkill=skill;S.lastAt=Date.now();
    if(isTh(skill))S.thCasts++;
    if(isBasic(skill))S.basicCasts++;
    S.reason='cast_'+skill+(isTh(skill)?'_th':'')+(isBasic(skill)?'_basic':'')+(S.farRing?'_far':'');
    note('cast',{skill,fired:1});
    return {ok:true,skill};
  }

  function burstTick(combat,selector,target,n){
    S.tickDepth=n;
    if(n>S.maxTickDepth)S.maxTickDepth=n;
    if(n>=S.maxPerTick)return n;
    const result=castOnce(combat,selector,target);
    if(!result.ok){
      if(n===0){S.reason=result.reason;note('fail',{skill:result.reason,fired:0});}
      return n;
    }
    return burstTick(combat,selector,target,n+1);
  }

  function step(gen,depth){
    if(gen!==S.gen||!S.enabled){S.reason=S.enabled?'stale_gen':'off';return;}
    S.depth=depth;
    if(depth>S.maxDepth)S.maxDepth=depth;
    S.ticks++;
    try{
      if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';schedule(gen,depth+1,200);return;}
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='manual_ui';schedule(gen,depth+1,200);return;}
      const r=role();
      const combat=component(r,'_Het');
      const selector=component(r,'_Eet');
      if(!r||typeof combat?.combat!=='function'||!selector){
        S.reason='waiting_native';schedule(gen,depth+1,100);return;
      }
      const target=combat.target;
      const kind=Number(target?.property?.get?.('type'));
      if(!target||target.isValid===false||kind!==1){S.reason='waiting_monster';S.distance=null;schedule(gen,depth+1,80);return;}
      const hp=target.property?.get?.('hp');
      if(Array.isArray(hp)&&Number(hp[0])<=0){S.reason='target_dead';schedule(gen,depth+1,80);return;}
      const a=pos(r),b=pos(target);
      const d=a&&b?Math.hypot(a.x-b.x,a.y-b.y):NaN;
      S.distance=Number.isFinite(d)?Math.round(d*100)/100:null;
      S.farRing=!!scopeKind();
      if(!canCastRange(combat,d,S.farRing)){
        S.reason='out_of_range';note('fail',{skill:'out_of_range',fired:0});
        if(S.autoTune)tune(0);
        schedule(gen,depth+1,60);return;
      }
      const fired=burstTick(combat,selector,target,0);
      if(fired>0)note('cast',{skill:S.lastSkill,fired});
      if(S.autoTune)tune(0);
      const wait=fired>0?S.gapMs:Math.max(S.gapMs,S.mode==='tuyetHoc'?20:8);
      schedule(gen,depth+1,wait);
    }catch(e){
      S.error=String(e?.message??e);S.reason='error';
      note('fail',{skill:'error',fired:0});
      if(S.autoTune){S.gapMs=Math.min(40,Math.max(S.gapMs,5));S.tuneReason='error_backoff';}
      schedule(gen,depth+1,200);
    }
  }

  function applyOptions(options){
    if(!options||typeof options!=='object')return;
    if(options.gapMs!=null){
      const g=Number(options.gapMs);
      if(!Number.isFinite(g)||g<1||g>5000)throw Error('gapMs must be 1..5000');
      S.gapMs=g;
    }
    if(options.maxPerTick!=null){
      const n=Number(options.maxPerTick);
      if(!Number.isFinite(n)||n<1||n>20)throw Error('maxPerTick must be 1..20');
      S.maxPerTick=Math.floor(n);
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
  }

  function start(options={}){
    applyOptions(options);
    S.enabled=true;S.reason='running';S.error='';S.tuneReason='';
    S.depth=0;S.maxDepth=0;S.tickDepth=0;S.maxTickDepth=0;
    S.casts=0;S.thCasts=0;S.basicCasts=0;S.ticks=0;S.tunes=0;
    S.lastSkill=0;S.thCursor=0;S.basicCursor=0;S.window.length=0;
    S.startedAt=Date.now();S.lastTuneAt=0;S.best={cps:0,gapMs:S.gapMs,maxPerTick:S.maxPerTick,mode:S.mode};
    S.gen++;
    clearTimer();
    step(S.gen,0);
    return status();
  }
  function stop(reason='stop'){
    S.enabled=false;S.gen++;clearTimer();S.reason=reason;return status();
  }
  function configure(config={}){
    applyOptions(config);
    return status();
  }
  function status(){
    const st=windowStats();
    const elapsed=S.startedAt?Math.max(1,(S.lastAt||Date.now())-S.startedAt):0;
    const cps=elapsed>0?Math.round((S.casts*1000/elapsed)*100)/100:0;
    return {
      enabled:S.enabled,autoTune:S.autoTune,mode:S.mode,gapMs:S.gapMs,maxPerTick:S.maxPerTick,
      depth:S.depth,maxDepth:S.maxDepth,tickDepth:S.tickDepth,maxTickDepth:S.maxTickDepth,
      casts:S.casts,thCasts:S.thCasts,basicCasts:S.basicCasts,ticks:S.ticks,tunes:S.tunes,
      castsPerSec:cps,windowCps:Math.round(st.cps*100)/100,windowFail:st.fail,windowCasts:st.casts,
      best:S.best,tuneReason:S.tuneReason,
      lastSkill:S.lastSkill,lastAt:S.lastAt,distance:S.distance,
      farRing:S.farRing,validRange:S.validRange,reason:S.reason,error:S.error
    };
  }

  W.KVPV_RECURSIVE_CAST=Object.freeze({start,stop,status,configure});
  return W.KVPV_RECURSIVE_CAST;
}

export const api=Object.freeze({
  get KVPV_RECURSIVE_CAST(){return globalThis.KVPV_RECURSIVE_CAST;}
});
