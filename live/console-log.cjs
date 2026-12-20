'use strict';
/* Console bridge storage (Abigail, 2026-12-20).
 *
 * The extension forwards in-game console entries to the native host,
 * which appends them here: <root>/.kvpv-live/console.jsonl (rotated at
 * 5 MB to console.jsonl.old). bridge/server.cjs reads the same file for
 * GET /api/console so Muse can check the live console without Abigail
 * pasting logs. Everything is re-validated and truncated on write: the
 * extension is trusted, but a wedged/spamming page must not fill the
 * disk or smuggle unbounded payloads into the bridge response. */
const fs = require('node:fs');
const path = require('node:path');

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ENTRIES_PER_BATCH = 100;
const LEVELS = new Set(['log', 'info', 'warning', 'warn', 'error', 'debug',
  'trace', 'exception', 'assert', 'dir', 'table', 'count', 'timeEnd', 'verbose']);

function consoleFile(root) {
  return path.join(root, '.kvpv-live', 'console.jsonl');
}

function clip(s, n) {
  s = String(s == null ? '' : s);
  return s.length > n ? s.slice(0, n) + '…' : s;
}

// Strip credential-shaped substrings before anything reaches disk/bridge:
// game URLs and SDK logs can carry session params. The bridge scrubber
// also runs on read; this is the first line.
function scrubText(text) {
  return String(text || '')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [redacted]')
    .replace(/([?&](?:token|access_token|session|sign|sig|auth)=)[^&\s"']+/gi, '$1[redacted]')
    .replace(/\b[0-9a-f]{64}\b/gi, '[redacted-hex64]');
}

function normalizeEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = clip(scrubText(raw.text), 600);
  if (!text) return null;
  const level = LEVELS.has(String(raw.level)) ? String(raw.level) : 'log';
  const at = Number(raw.at);
  return {
    at: Number.isFinite(at) && at > 0 ? at : Date.now(),
    tabId: Number.isInteger(raw.tabId) ? raw.tabId : 0,
    level,
    text,
    url: clip(scrubText(raw.url), 200),
    line: Number.isInteger(raw.line) ? raw.line : 0,
    ...(Number.isInteger(raw.repeat) && raw.repeat > 1 ? { repeat: raw.repeat } : {})
  };
}

function appendConsoleEntries(root, rawEntries) {
  if (!Array.isArray(rawEntries)) return 0;
  const entries = rawEntries.slice(0, MAX_ENTRIES_PER_BATCH)
    .map(normalizeEntry).filter(Boolean);
  if (!entries.length) return 0;
  const file = consoleFile(root);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    if (fs.statSync(file).size > MAX_BYTES) fs.renameSync(file, file + '.old');
  } catch (_) {}
  fs.appendFileSync(file, entries.map(e => JSON.stringify(e)).join('\n') + '\n');
  return entries.length;
}

function readConsoleEntries(root, options = {}) {
  const since = Number(options.since) || 0;
  const limit = Math.min(500, Math.max(1, Number(options.limit) || 200));
  const level = options.level ? String(options.level) : '';
  let lines = [];
  // .old first so a just-rotated log still answers `since` queries.
  for (const file of [consoleFile(root) + '.old', consoleFile(root)]) {
    try { lines = lines.concat(fs.readFileSync(file, 'utf8').split('\n')); } catch (_) {}
  }
  const entries = [];
  for (const line of lines) {
    if (!line) continue;
    let e = null;
    try { e = JSON.parse(line); } catch (_) { continue; }
    if (!e || Number(e.at) < since) continue;
    if (level && e.level !== level) continue;
    entries.push(e);
  }
  return entries.slice(-limit);
}

module.exports = {
  consoleFile, normalizeEntry, appendConsoleEntries, readConsoleEntries, scrubText
};
