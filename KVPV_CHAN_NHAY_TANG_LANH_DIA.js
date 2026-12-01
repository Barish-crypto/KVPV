;(() => {
  'use strict';
  // Dán vào Console đúng game-frame đang đăng nhập. Chặn tự nhảy tầng trong Lãnh Địa (map 2164).
  // Đường native tăng tầng: _Ba._sst._Cht.inst.rqEnterNextLvl() -> send("ToCh").
  // Lớp 2: chặn _Ba._zLt._VLt.ins.setCurLv(tangMoi) khi server đẩy tầng cao hơn.
  // Không kéo nhân vật từ tầng cao về tầng thấp; muốn farm tầng 9 thì vào lại phòng tầng 9.
  // Dùng: KVPV_CHAN_NHAY_TANG_LANH_DIA.status() / .enable(false) (tạm mở) / .stop() (gỡ patch).
  const W = window;
  W.KVPV_CHAN_NHAY_TANG_LANH_DIA?.stop?.();
  const actor = String(W.__KVPV_OWN_ACTOR_ID || W._Ba?._rJ?._O$?.ins?.actorId || '');
  if (!actor) throw Error('Chạy trong đúng game-frame đã đăng nhập.');
  const ctl = W._Ba?._sst?._Cht?.inst;
  const nativeNext = ctl?.rqEnterNextLvl;
  const model = W._Ba?._zLt?._VLt?.ins;
  const nativeGetLv = model?.getCurLv;
  const nativeSetLv = model?.setCurLv;
  if (typeof nativeNext !== 'function' || typeof nativeSetLv !== 'function' || typeof nativeGetLv !== 'function')
    throw Error('Chưa thấy rqEnterNextLvl/setCurLv của game. Đợi game tải xong rồi chạy lại.');

  let running = true, armed = true;
  let blockedRequest = 0, blockedServer = 0, allowed = 0, lastBlockedAt = 0, lastLogAt = 0, lastError = '';
  const recent = [];

  const safe = fn => { try { return fn(); } catch (e) { lastError = String(e?.message || e).slice(0, 200); return null; } };
  const map = () => Number(W._C?._Mn?._Cn?.currentID) || 0;
  const floor = () => Number(safe(() => nativeGetLv.call(model)));
  const sceneType = () => Number(safe(() => W._ft?._po?.ins?.getCfgById?.(map())?.[7]));
  const liveActor = () => String(W._Ba?._rJ?._O$?.ins?.actorId || '');
  const inTerritory = () => map() === 2164 && W._Ba?._$a?.SceneUtil?.isCommonScene !== true;
  function log(reason, value) {
    const now = Date.now();
    if (lastLogAt && now - lastLogAt < 30000) return;
    lastLogAt = now;
    W.console.info('[KVPV Lãnh Địa] Đã chặn ' + reason + ': ' + value + '. ' +
      'Xem: KVPV_CHAN_NHAY_TANG_LANH_DIA.status(); mở tạm: .enable(false); gỡ: .stop()');
  }
  function note(reason, next) {
    const at = Date.now();
    lastBlockedAt = at;
    recent.push({ at, reason, map: map(), sceneType: sceneType(), floor: floor(), next });
    if (recent.length > 12) recent.shift();
    log(reason, next);
  }
  function release() {
    if (!running) return;
    running = false;
    if (ctl.rqEnterNextLvl === nextLv) { try { ctl.rqEnterNextLvl = nativeNext; } catch (e) { lastError = String(e?.message || e); } }
    if (model.setCurLv === setLv) { try { model.setCurLv = nativeSetLv; } catch (e) { lastError = String(e?.message || e); } }
  }
  function nextLv(...args) {
    if (!running) return Reflect.apply(nativeNext, this, args);
    const live = liveActor();
    if (live && live !== actor) { release(); return Reflect.apply(nativeNext, this, args); }
    if (armed && inTerritory()) { blockedRequest++; note('rqEnterNextLvl (ToCh)', floor()); return undefined; }
    allowed++;
    return Reflect.apply(nativeNext, this, args);
  }
  function setLv(next) {
    if (!running) return Reflect.apply(nativeSetLv, this, arguments);
    const live = liveActor();
    if (live && live !== actor) { release(); return Reflect.apply(nativeSetLv, this, arguments); }
    if (armed && inTerritory()) {
      const current = floor(), target = Number(next);
      if (Number.isFinite(target) && target > current) { blockedServer++; note('setCurLv', target); return undefined; }
    }
    return Reflect.apply(nativeSetLv, this, arguments);
  }
  function status() {
    return {
      version: 1, running, armed, actor,
      installed: running && ctl.rqEnterNextLvl === nextLv && model.setCurLv === setLv,
      map: map(), sceneType: sceneType(), inside: inTerritory(), floor: floor(),
      blockedRequest, blockedServer, allowed, lastBlockedAt,
      recent: recent.slice(), lastError
    };
  }
  function enable(on = true) { armed = !!on; W.console.info('[KVPV Lãnh Địa] ' + (armed ? 'đang chặn nhảy tầng' : 'tạm cho nhảy tầng')); return status(); }
  try {
    ctl.rqEnterNextLvl = nextLv;
    model.setCurLv = setLv;
    if (ctl.rqEnterNextLvl !== nextLv || model.setCurLv !== setLv) throw Error('Cài patch không thành công.');
    W.KVPV_CHAN_NHAY_TANG_LANH_DIA = Object.freeze({ status, enable, stop: release });
    W.console.info('[KVPV Lãnh Địa] Đang giữ tầng ' + floor() + ' (map ' + map() + '). ' +
      'status: KVPV_CHAN_NHAY_TANG_LANH_DIA.status(); stop: KVPV_CHAN_NHAY_TANG_LANH_DIA.stop()');
  } catch (e) {
    release();
    W.console.warn('[KVPV Lãnh Địa]', String(e?.message || e));
    throw e;
  }
})();
