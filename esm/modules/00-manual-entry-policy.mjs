/* ===== KVPV SRC =====
 * Cờ cho phép tự vào map: KVPV_ENTRY_POLICY = {manual, idleDaily:false}.
 * manual=true thì module sự kiện và boss phải dừng tự vào; mặc định false.
 * idleDaily luôn false: lịch ngày rảnh không phải cửa vào chính.
 * File chỉ đặt cờ, không gửi lệnh game.
 */

// Chỉ có hai trạng thái, freeze sẵn một lần: initialize() kể cả hot reload
// chỉ gán lại object có sẵn, không cấp phát/freeze mới mỗi lần.
const AUTO_ENTRY = Object.freeze({ manual: false, idleDaily: false });
const MANUAL_ENTRY = Object.freeze({ manual: true, idleDaily: false });

export function initialize() {
  // Giữ manual=true qua hot reload; boot mới mặc định tự vào.
  globalThis.KVPV_ENTRY_POLICY =
    globalThis.KVPV_ENTRY_POLICY?.manual === true ? MANUAL_ENTRY : AUTO_ENTRY;
}

export { getKVPV_ENTRY_POLICY } from '../api.mjs';
export const api = Object.freeze({
  get KVPV_ENTRY_POLICY() { return globalThis.KVPV_ENTRY_POLICY; },
});
