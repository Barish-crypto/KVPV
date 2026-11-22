/* ===== KVPV SRC =====
 * Cờ cho phép tự vào map.
 * Gán window.KVPV_ENTRY_POLICY = { manual:false, idleDaily:false }.
 * manual=true thì module sự kiện và boss phải dừng tự vào. idleDaily=false nghĩa là lịch ngày rảnh không phải cửa vào chính.
 * File chỉ đặt cờ, không gửi lệnh game.
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0} from '../api.mjs';
export function initialize(){

/* User requested all Auto Daily and dungeon/boss automation resumed. */

// manual=false: sự kiện và boss được tự vào. idleDaily=false: lịch ngày rảnh không phải cửa vào chính.
window.KVPV_ENTRY_POLICY=Object.freeze({manual:false,idleDaily:false});


}
export {getKVPV_ENTRY_POLICY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_ENTRY_POLICY(){return globalThis.KVPV_ENTRY_POLICY;},
});