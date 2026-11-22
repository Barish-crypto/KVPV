/* ===== KVPV SRC =====
 * Cấu hình đánh Phù Văn Tháp lúc nạp.
 * Nếu TH300 có mặt: tắt basic-only, bật mpack Thiên Quan, bật tuyệt học, tốc độ animation skill thường phía client = 99, scan 1, interleaved đứng 310.
 * Gọi KVPV_MODE.armTianQuan() để mode map xa thức dậy. Tốc độ 99 chỉ là hình client, hồi chiêu server và sát thương không đổi.
 * Việc vào map 2201 và thoát khi sự kiện mở nằm ở 25-rune-boss.js.
 */




(() => {
  const W = window;
  
  
  if (W.KVPV_TH300) {
    
    W.KVPV_TH300.setBasicOnly?.(false);
    W.KVPV_TH300.setTianQuanMpackExtras?.(true);
    W.KVPV_TH300.setTianQuanTuyetHoc?.(true);
    
    W.KVPV_TH300.setBasicAnimationSpeed?.(99);
    W.KVPV_TH300.setScanInterval?.(1);
    
    W.KVPV_TH300.setInterleaved?.(true, 310);
    W.KVPV_TH300.setSkillPriority?.('interleaved');
  }
  
  
  if (W.KVPV_PHUVAN_TH) {
    
    W.KVPV_PHUVAN_TH.enabled = true;
  }
  
  // Register for map changes to ensure settings are applied
  if (W.KVPV_MODE) {
    W.KVPV_MODE.armTianQuan(); // Ensure Tian Quan mode is active for tower combat
  }
})();
