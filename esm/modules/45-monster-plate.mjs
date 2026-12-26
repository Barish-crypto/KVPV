/* ===== KVPV SRC =====
 * Bảng cường hóa quái bàn. KVPV_MONSTER_PLATE, model _Lk._yQ.
 * Quét tab 1..openMaxIndex+1 và 8 vị trí mỗi tab; ô đầu tiên còn bậc kế
 * (getCfg lv+1), partCanStrong và đủ item cost trong túi thì trả một ô để
 * nâng một bậc qua strongEquip. Chỉ tiêu nguyên liệu sẵn có
 * (spend:'materials', allowKNB:false), không mua nguyên liệu/KNB.
 * Pending giữ tới khi level ô tăng mới tính confirmed; trong lúc pending,
 * disabled, sai actor, halted hoặc user đang dùng UI thì probe không ready.
 * Hot-reload mang pending/confirmed theo actor qua _handoff; wrapper đăng
 * ký với V8 luôn delegate qua global hiện tại để bản mới thay bản cũ.
 * Dọn 2026-12-26: plan dùng một snapshot model cho cả vòng quét (trước
 * đây level() probe lại model từng ô), kiểm tra bậc kế trước row/cost và
 * validate id/need trước khi probe túi, probe thoát sớm bằng state local
 * trước khi đọc actor native, {ready:false} là object đóng băng dùng
 * chung, status/_handoff dựng tường minh thay spread. Signature giữ
 * nguyên JSON cũ để probe/run so khớp qua hot-reload.
 */
import {getKVPV_MONSTER_PLATE as __getKVPV0,getKVPV_V8 as __getKVPV1} from '../api.mjs';
function callMonsterPlate(method,args){
  const target=globalThis.KVPV_MONSTER_PLATE;
  const fn=target?.[method];
  if(typeof fn!=='function')throw Error(`KVPV_MONSTER_PLATE.${method} is not available`);
  return Reflect.apply(fn,target,args);
}
export function call_KVPV_MONSTER_PLATE_probe(...args){return callMonsterPlate('probe',args);}
export function call_KVPV_MONSTER_PLATE_run(...args){return callMonsterPlate('run',args);}
export function call_KVPV_MONSTER_PLATE_stop(...args){return callMonsterPlate('stop',args);}
export function call_KVPV_MONSTER_PLATE_status(...args){return callMonsterPlate('status',args);}
export function call_KVPV_MONSTER_PLATE__handoff(...args){return callMonsterPlate('_handoff',args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_level_2};
export {__esmLocal3 as local_plan_3};
export {__esmLocal4 as local_probe_4};
export {__esmLocal5 as local_run_5};
export {__esmLocal6 as local_stop_6};
export {__esmLocal7 as local_status_7};
export {__esmLocal8 as local__handoff_8};
export {__esmLocal9 as local_probe_9};
export {__esmLocal10 as local_run_10};
export function initialize(){

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';

 const W=window,old=__getKVPV0(),carry=old?._handoff?.();old?.stop?.();

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),carried=carry?.actor===actor;

 let enabled=true,pending=carried?carry.pending:null,confirmed=carried?carry.confirmed:0;

 const NOT_READY=Object.freeze({ready:false});

 const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._Lk?._yQ?.instance)),"model");

 const levelOf=(m,t,p)=>{const n=m?.getEupByPart?.(t,p)?.[7]?.[3];return Number.isSafeInteger(n)&&n>=0?n:null;};

 const level=__captureESMFunction((__esmLocal2=((t,p)=>levelOf(model(),t,p))),"level");

 function plan(){

  const m=model(),max=Number(m?.openMaxIndex);

  if(!Number.isInteger(max)||max<0||max>4)return null;

  const cfg=W._ft?.trgStrongCfg?.ins,bag=W._Ba?._Ic?._aQ?.ins;

  // Thiếu cfg hoặc túi thì không ô nào qua được next/have; khỏi quét 40 ô.
  if(!cfg||!bag)return null;

  for(let t=1;t<=max+1;t++)for(let p=1;p<=8;p++){

   const lv=levelOf(m,t,p);if(lv===null)continue;

   // Bậc kế trước: ô đã max khỏi probe row/cost/túi/partCanStrong.
   if(!cfg.getCfg?.(t,p,lv+1))continue;

   const cost=cfg.items?.(cfg.getCfg(t,p,lv),lv);

   const id=Number(cost?.[0]),need=Number(cost?.[1]);

   if(!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(need)||need<=0)continue;

   const have=Number(bag.getItemCountById?.(id));

   if(!(have>=need)||m.partCanStrong?.(t,p)!==true)continue;

   return {t,p,lv,id,need,signature:JSON.stringify([t,p,lv,id,need,have])};

  }return null;

 }
__esmLocal3=plan;


 function probe(){

  if(pending){const lv=level(pending.t,pending.p);if(lv!==null&&lv>pending.lv){pending=null;confirmed++;}}

  if(!enabled||pending||!actor||W.__KVPV_UNIVERSAL_HALTED)return NOT_READY;

  const cur=W._Ba?._rJ?._O$?.ins?.actorId;

  if((typeof cur==='string'?cur:String(cur??''))!==actor||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return NOT_READY;

  const p=plan();

  return p?{ready:typeof W._Ba?._Lk?._Qan?.ins?.strongEquip==='function',t:p.t,p:p.p,lv:p.lv,id:p.id,need:p.need,signature:p.signature}:NOT_READY;

 }
__esmLocal4=probe;


 function run(before){const p=probe();if(!p.ready||p.signature!==before.signature)throw Error('Quai Ban native state changed');

  pending={t:p.t,p:p.p,lv:p.lv};W._Ba._Lk._Qan.ins.strongEquip(p.t,p.p);

 }
__esmLocal5=run;


 function stop(){enabled=false;__getKVPV1()?.toggle?.('monster_plate_strength',false);}
__esmLocal6=stop;


 W.KVPV_MONSTER_PLATE=Object.freeze({probe,run,stop,status:__captureESMFunction((__esmLocal7=(()=>({enabled,pending,confirmed,allowKNB:false}))),"status"),_handoff:__captureESMFunction((__esmLocal8=(()=>({actor,enabled,pending,confirmed}))),"_handoff")});

 const v8=__getKVPV1();

 try{v8?.register?.({id:'monster_plate_strength',name:'Cường hóa Quái Bàn',kind:'work',spend:'materials',verified:true,enabled:true,background:true,directDuringPve:true,redIds:[217,218,219,220,221,228],

  probe:__captureESMFunction((__esmLocal9=(()=>__getKVPV0().probe())),"probe"),run:__captureESMFunction((__esmLocal10=(p=>__getKVPV0().run(p))),"run")});}catch(e){if(!/Trung module ID|already exists/i.test(String(e)))throw e;}

 v8?.toggle?.('monster_plate_strength',true);

})),""))();


}
export {getKVPV_MONSTER_PLATE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MONSTER_PLATE(){return globalThis.KVPV_MONSTER_PLATE;},
});
