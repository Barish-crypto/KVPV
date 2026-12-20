'use strict';
/* Console bridge (Abigail, 2026-12-20: "setup extension sao cho khi mở
 * extension là Muse ở đây vẫn check được console ingame").
 *
 * The extension already holds a chrome.debugger (CDP) attachment on the
 * game tab, so it can subscribe to the Runtime/Log domains on the page
 * AND the game iframe session — no in-page console hook, no DevTools.
 * background.js enables those domains and forwards formatted entries in
 * batches to the native host, which appends them to
 * .kvpv-live/console.jsonl; bridge/server.cjs serves them to Muse at
 * GET /api/console (tailnet + bearer token, same gate as every route).
 *
 * This file is pure formatting/bounding so it can be unit-tested in Node
 * (tests/logic/console-bridge.test.mjs) and importScripts'd by the SW.
 * Bounds are hard: game console spam (s2c rank updates etc.) must never
 * flood native messaging or the disk. */
(function (root) {
  const MAX_TEXT = 600, MAX_ARGS = 8, MAX_BUFFER = 1000, MAX_BATCH = 50;

  function clip(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  // CDP RemoteObject -> short human text. Objects use the preview
  // properties CDP already sent; never evaluate anything in the page.
  function formatArg(arg) {
    if (!arg || typeof arg !== 'object') return '';
    if (arg.type === 'string') return clip(arg.value, MAX_TEXT);
    if (arg.type === 'number' || arg.type === 'boolean' || arg.type === 'bigint')
      return String(arg.value != null ? arg.value : arg.description || '');
    if (arg.type === 'undefined') return 'undefined';
    if (arg.subtype === 'null') return 'null';
    const props = arg.preview && Array.isArray(arg.preview.properties)
      ? arg.preview.properties.slice(0, 12) : [];
    if (props.length) {
      const body = props.map(p => p.name + ': ' + clip(p.value, 80)).join(', ');
      const head = arg.preview.description || arg.description || arg.className || 'Object';
      return clip(head + ' {' + body + (arg.preview.overflow ? ', …' : '') + '}', MAX_TEXT);
    }
    return clip(arg.description || arg.className || arg.type || '', MAX_TEXT);
  }

  // One CDP event -> one bounded entry, or null for events we do not ship.
  function formatConsoleEvent(method, params, tabId, now) {
    const at = Number(now) || Date.now();
    if (method === 'Runtime.consoleAPICalled' && params) {
      const args = Array.isArray(params.args) ? params.args.slice(0, MAX_ARGS) : [];
      const text = clip(args.map(formatArg).filter(Boolean).join(' '), MAX_TEXT);
      if (!text) return null;
      const frame = params.stackTrace && params.stackTrace.callFrames
        && params.stackTrace.callFrames[0];
      return {
        at, tabId, level: String(params.type || 'log').slice(0, 16), text,
        url: frame ? clip(frame.url, 200) : '', line: frame ? frame.lineNumber + 1 : 0
      };
    }
    if (method === 'Runtime.exceptionThrown' && params && params.exceptionDetails) {
      const d = params.exceptionDetails;
      const text = clip(
        (d.exception && (d.exception.description || d.exception.value)) || d.text || 'exception',
        MAX_TEXT);
      return {
        at, tabId, level: 'exception', text,
        url: clip(d.url || '', 200), line: Number(d.lineNumber || 0) + 1
      };
    }
    if (method === 'Log.entryAdded' && params && params.entry) {
      const e = params.entry;
      // console.* already arrives via Runtime; Log is for network/browser
      // entries (failed loads, CSP, deprecations) the console hook misses.
      if (e.source === 'console-api') return null;
      const text = clip(e.text, MAX_TEXT);
      if (!text) return null;
      return {
        at, tabId, level: String(e.level || 'info').slice(0, 16), text,
        url: clip(e.url || '', 200), line: Number(e.lineNumber || 0)
      };
    }
    return null;
  }

  /* Bounded ring + consecutive-duplicate collapse. Game spam repeats the
   * same line many times a second; collapse within 1 s into one entry
   * with a repeat count instead of shipping every copy. */
  function createConsoleBuffer(maxBuffer) {
    const cap = Math.max(10, Number(maxBuffer) || MAX_BUFFER);
    let entries = [], dropped = 0, sent = 0;
    return {
      push(entry) {
        if (!entry) return false;
        const last = entries[entries.length - 1];
        if (last && last.level === entry.level && last.text === entry.text
          && entry.at - last.at < 1000) {
          last.repeat = (last.repeat || 1) + 1;
          last.at = entry.at;
          return true;
        }
        entries.push(entry);
        if (entries.length > cap) {
          const over = entries.length - cap;
          entries.splice(0, over);
          dropped += over;
        }
        return true;
      },
      // Take up to MAX_BATCH entries for one native-messaging packet.
      drain() {
        const batch = entries.slice(0, MAX_BATCH);
        entries = entries.slice(batch.length);
        sent += batch.length;
        return batch;
      },
      status() { return { buffered: entries.length, dropped, sent }; }
    };
  }

  root.KVPV_CONSOLE_BRIDGE = { formatConsoleEvent, formatArg, createConsoleBuffer, MAX_BATCH };
})(typeof self !== 'undefined' ? self : globalThis);
