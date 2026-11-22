/* ===== KVPV SRC =====
 * Vỏ Kỳ Ngộ. Nếu KVPV_ADVENTURE đã có thì giữ nguyên.
 * Chưa có thì đặt stub sync/stop rỗng, reason red_dot_module_unavailable, allowKNB false.
 * Việc thám hiểm thật là chấm đỏ 141 trong 01-red-dot-module.js: chỉ workflow danh sách sự kiện đã kiểm, nhận và đi lượt miễn phí, chờ ACK trạng thái sự kiện, không mua.
 */
(() => {
  'use strict';
  const W = window;
  if (W.KVPV_ADVENTURE) return;
  W.KVPV_ADVENTURE = Object.freeze({
    sync() {},
    stop() {},
    status: () => ({ enabled: false, reason: 'red_dot_module_unavailable', allowKNB: false })
  });
})();
