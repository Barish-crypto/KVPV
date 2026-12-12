/* ===== KVPV SRC =====
 * Thử nghiệm đệ quy tung skill (opt-in). KVPV_RECURSIVE_CAST.
 * mode: 'all' | 'tuyetHoc' | 'basic' | 'weave'
 *   weave = mỗi nhịp ưu tiên TH 1001..1008, không có thì skill thường 8001..8005
 * maxPerTick: đệ quy đồng bộ trong 1 nhịp (nhiều skill sẵn thì bắn liên tiếp)
 * Far-ring vẫn cast khi isValidRange=false. Mặc định TẮT.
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
  const S={
    enabled:false,
    mode:'weave',
    depth:0,
    maxDepth:0,
    tickDepth:0,
    maxTickDepth:0,
    casts:0,
    thCasts:0,
    basicCasts:0,
    ticks:0,
    lastSkill:0,
    lastAt:0,
    startedAt:0,
    reason:'off',
    error:'',
    timer:null,
    gapMs:1,
    maxPerTick:20,
    gen:0,
    distance:null,
    farRing:false,
    validRange:null,
    thCursor:0,
    basicCursor:0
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

  function castOnce(combat,selector,target){
    const skill=Number(pickSkill(selector));
    if(!(skill>0))return {ok:false,reason:S.mode==='tuyetHoc'?'no_ready_tuyet_hoc':S.mode==='basic'?'no_ready_basic':'no_ready_skill'};
    if(S.mode==='tuyetHoc'&&!isTh(skill))return {ok:false,reason:'skip_non_th_'+skill};
    if(S.mode==='basic'&&!isBasic(skill))return {ok:false,reason:'skip_non_basic_'+skill};
    if(combat.target!==target)return {ok:false,reason:'target_changed'};
    if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'92-recursive-cast');
    else combat.combat(skill);
    S.casts++;S.lastSkill=skill;S.lastAt=Date.now();
    if(isTh(skill))S.thCasts++;
    if(isBasic(skill))S.basicCasts++;
    S.reason='cast_'+skill+(isTh(skill)?'_th':'')+(isBasic(skill)?'_basic':'')+(S.farRing?'_far':'');
    return {ok:true,skill};
  }

  // Đệ quy trong nhịp: cast tối đa maxPerTick skill sẵn sàng, rồi schedule nhịp sau.
  function burstTick(combat,selector,target,n){
    S.tickDepth=n;
    if(n>S.maxTickDepth)S.maxTickDepth=n;
    if(n>=S.maxPerTick)return n;
    const result=castOnce(combat,selector,target);
    if(!result.ok){
      if(n===0)S.reason=result.reason;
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
        S.reason='out_of_range';schedule(gen,depth+1,60);return;
      }
      const fired=burstTick(combat,selector,target,0);
      const wait=fired>0?S.gapMs:(S.mode==='tuyetHoc'?Math.max(S.gapMs,20):Math.max(S.gapMs,8));
      schedule(gen,depth+1,wait);
    }catch(e){
      S.error=String(e?.message??e);S.reason='error';
      schedule(gen,depth+1,200);
    }
  }

  function applyOptions(options){
    if(!options||typeof options!=='object')return;
    if(options.gapMs!=null){
      const g=Number(options.gapMs);
      if(Number.isFinite(g)&&g>=1&&g<=5000)S.gapMs=g;
      else throw Error('gapMs must be 1..5000');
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
  }

  function start(options={}){
    applyOptions(options);
    S.enabled=true;S.reason='running';S.error='';
    S.depth=0;S.maxDepth=0;S.tickDepth=0;S.maxTickDepth=0;
    S.casts=0;S.thCasts=0;S.basicCasts=0;S.ticks=0;
    S.lastSkill=0;S.thCursor=0;S.basicCursor=0;S.startedAt=Date.now();S.gen++;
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
    const elapsed=S.startedAt?Math.max(1,(S.lastAt||Date.now())-S.startedAt):0;
    const cps=elapsed>0?Math.round((S.casts*1000/elapsed)*100)/100:0;
    return {
      enabled:S.enabled,mode:S.mode,gapMs:S.gapMs,maxPerTick:S.maxPerTick,
      depth:S.depth,maxDepth:S.maxDepth,tickDepth:S.tickDepth,maxTickDepth:S.maxTickDepth,
      casts:S.casts,thCasts:S.thCasts,basicCasts:S.basicCasts,ticks:S.ticks,castsPerSec:cps,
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
