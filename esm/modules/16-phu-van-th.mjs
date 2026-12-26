/* ===== KVPV SRC =====
 * Cấu hình đánh Phù Văn Tháp lúc nạp.
 * Nếu Skill Package có mặt: tắt basic-only, bật mpack Thiên Quan, bật tuyệt học, animation skill thường giữ mặc định (1), scan 1, interleaved đứng 305.
 * Gọi KVPV_MODE.armTianQuan() để mode map xa thức dậy. Không ép visual speed 99 vì nó dính sang map khác sau khi rời tháp.
 * Không tự vào map 2201. Thoát khi sự kiện mở nằm ở 25-rune-boss.mjs.
 */
import {getKVPV_MODE as __getKVPV0} from '../api.mjs';
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_5_1_0};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  const W = window;
  const PHU_KIND='PHU_VAN',STAGE_KIND='THIEN_QUAN';
  // Options gate dùng lại một object freeze sẵn: phía 43 chỉ đọc
  // kind/force, không sửa options.
  const GATE_OPTS=Object.freeze({kind:PHU_KIND});
  // Áp profile Skill Package theo goal đứng xa dùng chung (00/08/09/11/17;
  // cờ raw là fallback khi đứng một mình) rồi đánh thức mode map xa.
  // `KVPV_PHUVAN_TH` không tồn tại trong runtime nên không có cờ enabled
  // nào để bật ở đây — profile + arm là toàn bộ việc.
  function armProfile(kind){
    W.KVPV_SKILL_PACKAGE?.applyToScope?.(kind,
      Number(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??(W.__KVPV_FAR_STANDOFF_OFF===true?240:305)));
    __getKVPV0()?.armTianQuan();
  }
  // Guard quest-first đã gỡ (2026-12-24) nên gate không còn chặn profile
  // nữa, nhưng vẫn phải gọi gate của 43 mỗi lượt: nó gia hạn phiên manual
  // khi đang trong map far (43-context-brain), bỏ gọi là phiên hết hạn
  // giữa chừng. Kết quả chỉ còn để công bố trạng thái clear.
  function questFirstGate(){
    try{W.KVPV_CONTEXT_BRAIN?.farRingGate?.(GATE_OPTS);}catch(_){}
    W.__KVPV_PHUVAN_QUEST_FIRST={deferred:false,reason:'',decision:'clear',at:Date.now()};
  }
  let applyRetryTimer=null;
  function retryApply(){applyRetryTimer=null;applyProfile();}
  function scheduleApplyRetry(){
    if(applyRetryTimer!==null)return;
    const schedule=W.KVPV_V1?.timers?.setTimeout??W.setTimeout;
    if(typeof schedule!=='function')return;
    applyRetryTimer=schedule(retryApply,500);
  }
  function applyProfile(){
    questFirstGate();
    const blocked=W.KVPV_TQ_FOCUS?.blocks?.(PHU_KIND)===true;
    W.__KVPV_PHUVAN_FOCUS_SKIPPED=blocked;
    // Một snapshot scope cho cả lượt, đọc sau focus như trước.
    const scope=W.KVPV_FAR_SCOPE?.status?.();
    const kind=String(scope?.kind??'');
    if(blocked){
      // Phù Văn không vào, nhưng tab Thiên Quan đã nạp vẫn cần profile
      // vòng xa + watcher đã arm, không là đứng im không skill nào.
      // Idempotent với 11-auto-tianquan.start().
      if(kind===STAGE_KIND)armProfile(STAGE_KIND);
      return;
    }
    W.KVPV_PHUVAN_DIAGNOSIS=scope?.inside===true&&kind===PHU_KIND?'đang trong Phù Văn, đứng vòng 305':'chưa vào Phù Văn';
    if(scope?.inside!==true||kind!==PHU_KIND){
      // Chưa vào tháp: poll 500ms chờ vào thay vì chờ hook focus.
      scheduleApplyRetry();return;
    }
    armProfile(PHU_KIND);
  }
  const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:(W.__KVPV_TQ_FOCUS_ON_HOOKS=[]);
  applyProfile.__kvpvPhuVan=true;
  for(let i=hooks.length-1;i>=0;i--)if(hooks[i]?.__kvpvPhuVan)hooks.splice(i,1);
  hooks.push(applyProfile);
  applyProfile();
})),""))();
}
export const api=Object.freeze({
});
