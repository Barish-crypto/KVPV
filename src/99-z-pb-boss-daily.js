/* ===== KVPV SRC =====
 * Profile boss phó bản hằng ngày đã nghỉ. KVPV_PB_BOSS_DAILY.
 * status enabled false, reason red-dot-only. Chấm đỏ là nơi chọn việc tự động.
 * File không xếp job và không vào phó bản.
 */
/* Retired progression profile. Red-dot is the only automatic task selector. */
(() => {
  'use strict';
  window.KVPV_PB_BOSS_DAILY=Object.freeze({
    status:()=>({enabled:false,reason:'red-dot-only; legacy daily profile disabled',allowKNB:false})
  });
})();
