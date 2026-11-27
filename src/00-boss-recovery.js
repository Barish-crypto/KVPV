/* ===== KVPV SRC =====
 * Tính vòng né khi boss đánh. Không còn luật rời vòng lúc 35% hay chờ hồi đầy 100%.
 * Bắt buộc có Rust/WASM: bossRecoveryRange, bossRecoveryRangeKnown, bossRecoveryRing.
 * Module combat đọc kết quả. File này không tự chọn skill và không tự gửi đòn.
 */


(() => {
  'use strict';
  const W=window,policy=Object.freeze({margin:80,minRing:360,fallbackRange:350});
  const rustCore=W.__KVPV_RUST_CORE;
  if(typeof rustCore?.bossRecoveryRange!=='function'||typeof rustCore?.bossRecoveryRangeKnown!=='function'||
     typeof rustCore?.bossRecoveryRing!=='function')
    throw Error('Rust/WASM boss recovery geometry unavailable');

  function geometry(nativeRange) {
    const value=Number(nativeRange);
    const range=rustCore.bossRecoveryRange(value,policy.fallbackRange);
    return {range,known:rustCore.bossRecoveryRangeKnown(value)===1,
      ring:rustCore.bossRecoveryRing(value,policy.fallbackRange,policy.margin,policy.minRing)};
  }
  W.KVPV_BOSS_RECOVERY=Object.freeze({version:'1.0.0',policy,geometry});
})();
