'use strict';
/* Chii websocket relay (Abigail live 2026-12-25: panel reported
 * chii:on_check_target_list but the Chii page showed 0 Target).
 *
 * The HTTPS game page cannot open ws://127.0.0.1:8080 itself: Chrome
 * Local Network Access blocks public->loopback websockets unless the
 * user grants the site permission. The extension service worker is not
 * a public initiator, so the page-side debug module shims WebSocket for
 * loopback URLs only and forwards frames here via DOM CustomEvents
 * (NOT window.postMessage: the game iframe logs every postMessage it
 * receives, so relay frames echoed through the console forever —
 * live 2026-12-25, 3605 frames/7.7MB in 1.26s); this
 * content script bridges them to the service worker over a runtime
 * port, and the worker owns the real WebSocket to the local Chii
 * server. The bundle/panel run in the game iframe
 * (kvpv-tjqy-center.choingay.vn/client/main), so the manifest matches
 * that origin with all_frames — matching only the top
 * play.choingay.vn/1046 frame left the ping unanswered (live
 * 2026-12-25, code_loaded_ws_unverified). Idle until the page pings:
 * nothing connects while the
 * DEBUG_TOOLS module is off. Loopback-only is enforced again in the
 * service worker, so the page can never use this as an open proxy. */
(function () {
  var TAG = '__kvpvChiiRelay';
  var PAGE_EVT = 'kvpv-chii-relay-page', EXT_EVT = 'kvpv-chii-relay-ext';
  var port = null;
  function postExt(m) {
    try {
      document.dispatchEvent(new CustomEvent(EXT_EVT, {
        detail: JSON.stringify(Object.assign({ [TAG]: 1, dir: 'ext' }, m)),
      }));
    } catch (_) {}
  }
  function ensurePort() {
    if (port) return port;
    try {
      port = chrome.runtime.connect({ name: 'kvpv-chii-relay' });
    } catch (_) { return null; }
    port.onMessage.addListener(postExt);
    port.onDisconnect.addListener(function () {
      port = null;
      postExt({ type: 'relay_down' });
    });
    return port;
  }
  document.addEventListener(PAGE_EVT, function (e) {
    var d = null;
    try { d = JSON.parse(e.detail); } catch (_) { return; }
    if (!d || d[TAG] !== 1 || d.dir !== 'page') return;
    if (d.type === 'ping') {
      postExt({ type: 'pong', id: d.id });
      return;
    }
    var p = ensurePort();
    if (!p) {
      postExt({ type: 'error', sock: d.sock, error: 'relay_unavailable' });
      return;
    }
    try { p.postMessage(d); } catch (_) { port = null; }
  });
})();
