/* ===== KVPV SRC =====
 * Thử nghiệm đệ quy tung skill (opt-in). KVPV_RECURSIVE_CAST.
 * Mặc định TẮT. start() mới chạy. Mỗi bước: native selectSkill → combat →
 * setTimeout gọi lại step (đệ quy đuôi async, tránh nổ call stack).
 * Không claim movement. Nhường UI tay / chết / thiếu target / thiếu tầm.
 * Singularity: đây là thí nghiệm tạm; tắt bằng stop() hoặc dashboard.
 */
import {getKVPV_RECURSIVE_CAST as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_RECURSIVE_CAST_start(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_stop(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_status(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RECURSIVE_CAST_configure(...args){const target=globalThis["KVPV_RECURSIVE_CAST"];const fn=globalThis["KVPV_RECURSIVE_CAST"]?.["configure"];if(typeof fn!=='function')throw Error("KVPV_RECURSIVE_CAST.configure is not available");return Reflect.apply(fn,target,args);}

export function initialize(){
  const W=globalThis;
  const FAR=Object.freeze(['THIEN_QUAN','LINH_LUNG','PHU_VAN']);
  const S={
    enabled:false,
    depth:0,
    maxDepth:0,
    casts:0,
    lastSkill:0,
    lastAt:0,
    reason:'off',
    error:'',
    timer:null,
    gapMs:50,
    gen:0,
    distance:null,
    farRing:false,
    validRange:null
  };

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

  // Far-ring đứng 310: isValidRange() thường false (tầm cận chiến).
  // Cho cast khi native in-range, hoặc đang far-ring (kể cả chưa đọc được pos),
  // hoặc khoảng cách trong band 300..320.
  function canCastRange(combat,d,far){
    S.validRange=combat.isValidRange?.()===true;
    if(S.validRange)return true;
    // Far-ring: luôn thử cast (đứng 310, native range thường false).
    if(far)return true;
    if(Number.isFinite(d)&&d>=300&&d<=320)return true;
    if(W.KVPV_RANGE_KEEP310?.status?.()?.enabled===true&&Number.isFinite(d)&&d>=280&&d<=330)return true;
    return false;
  }

  // Đệ quy đuôi: step(depth) → cast → schedule(step(depth+1)).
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
      if(!r||typeof combat?.combat!=='function'||typeof selector?.selectSkill!=='function'){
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
      // Ưu tiên selectSkill native; sweep chỉ dùng khi có và trả id hợp lệ.
      let skill=-1;
      if(typeof W.KVPV_MAP_SKILL_SWEEP==='function'){
        skill=Number(W.KVPV_MAP_SKILL_SWEEP(selector)??-1);
      }
      if(!(skill>0))skill=Number(selector.selectSkill());
      if(!(skill>0)){S.reason='no_ready_skill';schedule(gen,depth+1,S.gapMs);return;}
      if(combat.target!==target){S.reason='target_changed';schedule(gen,depth+1,S.gapMs);return;}
      if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'92-recursive-cast');
      else combat.combat(skill);
      S.casts++;S.lastSkill=skill;S.lastAt=Date.now();S.reason='cast_'+skill+(S.farRing?'_far':'');
      schedule(gen,depth+1,S.gapMs);
    }catch(e){
      S.error=String(e?.message??e);S.reason='error';
      schedule(gen,depth+1,200);
    }
  }

  function start(options={}){
    if(options&&typeof options==='object'&&options.gapMs!=null){
      const g=Number(options.gapMs);
      if(Number.isFinite(g)&&g>=1&&g<=5000)S.gapMs=g;
    }
    S.enabled=true;S.reason='running';S.error='';S.depth=0;S.maxDepth=0;S.casts=0;S.lastSkill=0;S.gen++;
    clearTimer();
    step(S.gen,0);
    return status();
  }
  function stop(reason='stop'){
    S.enabled=false;S.gen++;clearTimer();S.reason=reason;return status();
  }
  function configure(config={}){
    if(config.gapMs!=null){
      const g=Number(config.gapMs);
      if(!Number.isFinite(g)||g<1||g>5000)throw Error('gapMs must be 1..5000');
      S.gapMs=g;
    }
    return status();
  }
  function status(){
    return {
      enabled:S.enabled,depth:S.depth,maxDepth:S.maxDepth,casts:S.casts,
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
