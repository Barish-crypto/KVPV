'use strict';

// Bounded undo/baseline store for the standalone module dashboard.
// Snapshots contain only the projection the dashboard owns (module switches and
// scopeLock). Actor-specific controls such as companionRole, comboPolicy,
// redDots and distance are deliberately left untouched when restoring.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const controls = require('./desktop-controls.cjs');

const HISTORY_FILE = 'dashboard-history.json';
const MAX_ENTRIES = 20;
const MAX_BYTES = 512 * 1024;

function historyPath(root) {
  return path.join(root, '.kvpv-live', HISTORY_FILE);
}

function emptyHistory() {
  return { version: 1, entries: [], good: null };
}

function readHistory(root) {
  try {
    const file = historyPath(root);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MAX_BYTES) return emptyHistory();
    const doc = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (doc?.version !== 1 || !Array.isArray(doc.entries)) return emptyHistory();
    return {
      version: 1,
      entries: doc.entries.slice(-MAX_ENTRIES),
      good: doc.good && typeof doc.good === 'object' ? doc.good : null
    };
  } catch (_) {
    return emptyHistory();
  }
}

function writeHistory(root, doc) {
  const dir = path.join(root, '.kvpv-live');
  fs.mkdirSync(dir, { recursive: true });
  const output = {
    version: 1,
    entries: (doc.entries || []).slice(-MAX_ENTRIES),
    good: doc.good || null
  };
  const json = JSON.stringify(output);
  if (Buffer.byteLength(json, 'utf8') > MAX_BYTES) throw Error('Dashboard history exceeds size limit');
  const file = historyPath(root);
  const temp = file + '.' + process.pid + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  try {
    fs.writeFileSync(temp, json + '\n', { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(temp, file);
  } finally {
    try { fs.unlinkSync(temp); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return output;
}

function capture(root, catalog) {
  const doc = controls.readControlDocument(root);
  const files = catalog.selectableOrder;
  const actors = {};
  for (const [actor, profile] of Object.entries(doc.actors)) {
    actors[actor] = {
      modules: Object.fromEntries(files.map(file => [file, profile.modules?.[file] !== false])),
      scopeLock: profile.scopeLock === 'THIEN_QUAN' ? 'THIEN_QUAN' : 'ALL'
    };
  }
  return { at: new Date().toISOString(), actors };
}

function push(root, snapshot, label) {
  if (!snapshot || !snapshot.actors || typeof snapshot.actors !== 'object') throw Error('Invalid profile snapshot');
  const doc = readHistory(root);
  doc.entries.push({ ...snapshot, label: String(label || 'thay đổi').slice(0, 80) });
  writeHistory(root, doc);
  return status(root);
}

function record(root, catalog, label) {
  return push(root, capture(root, catalog), label);
}

function restoreSnapshot(root, catalog, snapshot) {
  if (!snapshot || !snapshot.actors || typeof snapshot.actors !== 'object') throw Error('Invalid profile snapshot');
  const doc = controls.readControlDocument(root);
  const files = catalog.selectableOrder;
  for (const [actor, item] of Object.entries(snapshot.actors)) {
    if (!Object.hasOwn(doc.actors, actor) || !item?.modules) continue;
    const modules = Object.fromEntries(files.map(file => [file, item.modules[file] !== false]));
    controls.writeModuleControls(root, actor, modules, undefined, undefined, undefined, item.scopeLock);
  }
  return true;
}

function undo(root, catalog) {
  const doc = readHistory(root);
  if (!doc.entries.length) throw Error('Nothing to undo');
  const entry = doc.entries.pop();
  restoreSnapshot(root, catalog, entry);
  writeHistory(root, doc);
  return { label: entry.label || 'thay đổi', at: entry.at, status: status(root) };
}

function saveGood(root, catalog, label) {
  const doc = readHistory(root);
  doc.good = { ...capture(root, catalog), label: String(label || 'bản tốt').slice(0, 80) };
  writeHistory(root, doc);
  return status(root);
}

function restoreGood(root, catalog) {
  const doc = readHistory(root);
  if (!doc.good) throw Error('No saved good profile');
  restoreSnapshot(root, catalog, doc.good);
  return { label: doc.good.label || 'bản tốt', at: doc.good.at, status: status(root) };
}

function status(root) {
  const doc = readHistory(root);
  const last = doc.entries.at(-1) || null;
  return {
    canUndo: doc.entries.length > 0,
    entries: doc.entries.length,
    lastLabel: last?.label || null,
    lastAt: last?.at || null,
    good: doc.good ? { label: doc.good.label || 'bản tốt', at: doc.good.at || null } : null
  };
}

module.exports = {
  readHistory, writeHistory, capture, push, record,
  undo, saveGood, restoreGood, status,
  MAX_ENTRIES
};
