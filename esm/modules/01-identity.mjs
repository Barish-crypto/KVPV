/* ===== KVPV SRC =====
 * Khóa đúng nhân vật đang đăng nhập.
 * Đọc actorId từ _Ba._rJ._O$.ins.actorId. Chỉ nhận id số dài 5 đến 25 chữ số, và chỉ khi _ft cùng _Sa đã có.
 * Id hợp lệ được các module sau so với __KVPV_OWN_ACTOR_ID. Sai nhân vật thì module việc ngày và chấm đỏ không chạy.
 */
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_6_1_0};
export function initialize(){





(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  // Actor đang đăng nhập. Rỗng nếu client game chưa có.
  const id=(typeof _Ba==='undefined')?'':String(_Ba?._rJ?._O$?.ins?.actorId??'');

  // Từ chối khi chưa vào nhân vật, id không phải số 5–25 chữ số, hoặc sai frame game.
  if(!/^[1-9]\d{4,24}$/.test(id) || typeof _ft==='undefined' || typeof _Sa==='undefined'){

    console.error('[UNIVERSAL35] Chưa vào nhân vật hoặc chọn sai context. Chọn game-frame, đợi tải game rồi chạy lại Snippet.');

    return;

  }

  // Khóa dùng chung. Module việc ngày và chấm đỏ chỉ chạy khi actor trùng khóa này.
  const key='__KVPV_OWN_ACTOR_ID';

  const existing=Object.getOwnPropertyDescriptor(window,key);

  // Phiên đã khóa nhân vật khác thì dừng, không đổi nhân vật giữa chừng.
  if(existing && existing.value!==id){

    console.error('[UNIVERSAL35] Không đổi nhân vật trong phiên. F5 game rồi chạy lại Snippet.');

    return;

  }

  // Ghi khóa một lần, không cho ghi đè và không hiện khi duyệt thuộc tính window.
  if(!existing)Object.defineProperty(window,key,{value:id,enumerable:false,writable:false,configurable:false});

  console.info('[UNIVERSAL35] Nhận diện nhân vật hiện tại; không dùng ID cố định.',id);

})),""))();


}
export const api=Object.freeze({
});