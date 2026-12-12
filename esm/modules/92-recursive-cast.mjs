/* ===== KVPV SRC =====
 * Thử nghiệm đệ quy tung skill (opt-in). KVPV_RECURSIVE_CAST.
 * mode: 'all' | 'tuyetHoc' | 'basic'
 *   tuyetHoc = chỉ 1001..1008 qua _f7t(pool đã lọc), đệ quy đuôi theo timer.
 * Mặc định TẮT. Far-ring vẫn cast khi isValidRange=false.
 */
import {getKVPV_RECURSIVE_CAST as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_RECURSIVE_CAST_start(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_stop(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_status(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_configure(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["configure"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.configure is not available");return Reflect.apply(fn,target,args);}

export function initialize(){
  const W=globalThis;
  const FAR=Object.freeze(['THIEN_QUAN','LINH_LUNG','PHU_VAN']);
  const MODES=Object.freeze(['all','tuyetHoc','basic']);
  const S={
    enabled:false,
    mode:'tuyetHoc',
    depth:0,
    maxDepth:0,
    casts:0,
    thCasts:0,
    basicCasts:0,
    lastSkill:0,
    lastAt:0,
    reason:'off',
    error:'',
    timer:null,
    gapMs:50,
    gen:0,
    distance:null,
    farRing:false,
    validRange:null,
    cursor:0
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

  function thRows(list){
    return (Array.isArray(list)?list:[]).filter(r=>isTh(r?.[0]));
  }
  function basicRows(list){
    return (Array.isArray(list)?list:[]).filter(r=>isBasic(r?.[0]));
  }
  function thRoster(selector){
    const ids=[];
    const seen=new Set();
    const push=row=>{
      const id=Number(row?.[0]);
      if(!isTh(id)||seen.has(id))return;
      seen.add(id);ids.push(id);
    };
    for(const row of thRows(selector._rtt))push(row);
    for(const row of thRows(selector._wet))push(row);
    const learned=W._vX?.ins?.skills??W._Ba?._rJ?._O$?.ins?.skills??[];
    for(const row of (Array.isArray(learned)?learned:[]))push(Array.isArray(row)?row:[row]);
    return ids;
  }

  // Chọn Tuyệt Học: lọc pool 1001..1008 rồi gọi native _f7t (giống 07-tuyet-hoc).
  // Đệ quy trong roster: xoay cursor nếu lần chọn trùng skill vừa cast / không sẵn.
  function pickTuyetHoc(selector){
    const active=thRows(selector._rtt);
    const common=thRows(selector._wet);
    if(!active.length&&!common.length)return -1;
    if(typeof selector._f7t==='function'){
      try{
        const chosen=Number(selector._f7t(active,common,1));
        if(isTh(chosen))return chosen;
      }catch(_){}
    }
    // Fallback: xoay roster đã học, thử cast id trực tiếp qua combat sau này.
    const roster=thRoster(selector);
    if(!roster.length)return -1;
    const start=S.cursor%roster.length;
    for(let i=0;i<roster.length;i++){
      const id=roster[(start+i)%roster.length];
      S.cursor=(start+i+1)%roster.length;
      if(id!==S.lastSkill||roster.length===1)return id;
    }
    return roster[start];
  }

  function pickBasic(selector){
    const active=basicRows(selector._rtt);
    const common=basicRows(selector._wet);
    if(typeof selector._f7t==='function'&&(active.length||common.length)){
      try{
        const chosen=Number(selector._f7t(active,common,1));
        if(isBasic(chosen))return chosen;
      }catch(_){}
    }
    const skill=Number(selector.selectSkill?.());
    return isBasic(skill)?skill:-1;
  }

  function pickAll(selector){
    if(typeof W.KVPV_MAP_SKILL_SWEEP==='function'){
      const sweep=Number(W.KVPV_MAP_SKILL_SWEEP(selector)??-1);
      if(sweep>0)return sweep;
    }
    return Number(selector.selectSkill?.());
  }

  function pickSkill(selector){
    if(S.mode==='tuyetHoc')return pickTuyetHoc(selector);
    if(S.mode==='basic')return pickBasic(selector);
    return pickAll(selector);
  }

  function step(gen,depth){
    if(gen!==S.gen||!S.enabled){S.reason=S.enabled?'stale_gen':'off';return;}
    S.depth=depth;
    if(depth>S.maxDepth)S.maxDepth=depth;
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
      const skill=Number(pickSkill(selector));
      if(!(skill>0)){
        S.reason=S.mode==='tuyetHoc'?'no_ready_tuyet_hoc':'no_ready_skill';
        schedule(gen,depth+1,S.mode==='tuyetHoc'?Math.max(S.gapMs,80):S.gapMs);
        return;
      }
      if(S.mode==='tuyetHoc'&&!isTh(skill)){S.reason='skip_non_th_'+skill;schedule(gen,depth+1,S.gapMs);return;}
      if(S.mode==='basic'&&!isBasic(skill)){S.reason='skip_non_basic_'+skill;schedule(gen,depth+1,S.gapMs);return;}
      if(combat.target!==target){S.reason='target_changed';schedule(gen,depth+1,S.gapMs);return;}
      if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'92-recursive-cast');
      else combat.combat(skill);
      S.casts++;S.lastSkill=skill;S.lastAt=Date.now();
      if(isTh(skill))S.thCasts++;
      if(isBasic(skill))S.basicCasts++;
      S.reason='cast_'+skill+(isTh(skill)?'_th':'')+(S.farRing?'_far':'');
      schedule(gen,depth+1,S.gapMs);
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
    }
    if(options.mode!=null){
      const mode=String(options.mode);
      if(!MODES.includes(mode))throw Error('mode must be all|tuyetHoc|basic');
      S.mode=mode;
    }
  }

  function start(options={}){
    applyOptions(options);
    S.enabled=true;S.reason='running';S.error='';S.depth=0;S.maxDepth=0;
    S.casts=0;S.thCasts=0;S.basicCasts=0;S.lastSkill=0;S.cursor=0;S.gen++;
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
    return {
      enabled:S.enabled,mode:S.mode,depth:S.depth,maxDepth:S.maxDepth,
      casts:S.casts,thCasts:S.thCasts,basicCasts:S.basicCasts,
      lastSkill:S.lastSkill,lastAt:S.lastAt,gapMs:S.gapMs,distance:S.distance,
      farRing:S.farRing,validRange:S.validRange,reason:S.reason,error:S.error
    };
  }

  W.KVPV_RECURSIVE_CAST=Object.freeze({start,stop,status,configure});
  return W.KVPV_RECURSIVE_CAST;
}

export const api=Object.freeze({
  get KVPV_RECURSIVE_CAST(){return globalThis.KVPV_RECURSIVE_CAST;}
});
