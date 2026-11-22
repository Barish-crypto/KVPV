/* ===== KVPV SRC =====
 * Cờ cho phép tự vào map.
 * Gán window.KVPV_ENTRY_POLICY = { manual:false, idleDaily:false }.
 * manual=true thì module sự kiện và boss phải dừng tự vào. idleDaily=false nghĩa là lịch ngày rảnh không phải cửa vào chính.
 * File chỉ đặt cờ, không gửi lệnh game.
 */

/* User requested all Auto Daily and dungeon/boss automation resumed. */

window.KVPV_ENTRY_POLICY=Object.freeze({manual:false,idleDaily:false});

