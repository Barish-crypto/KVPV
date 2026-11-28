/* KVPV V1 - internal manager bot.
 * Chuyên gia đăng ký vai trò hẹp; manager chỉ phân việc và chống quá tải.
 * Không gọi combat(), selectSkill(), moveTo(), RPC, không chọn target, không giữ lane.
 * Không tạo timer; hết hạn được dọn lazily khi delegate/status/finish được gọi.
 */
'use strict';

const W = globalThis;
const MAX_ROLES = 24;
const MAX_HISTORY = 24;
const STALE_MS = 30000;
const MAX_OWNS = 12;
const MAX_KIND = 160;

const registry = new Map();
const inflight = new Map();
const counters = {accepted: 0, rejected: 0, completed: 0, failed: 0, stale: 0};
let seq = 0;
let history = [];

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}
function kindOf(task) {
  const kind = typeof task === 'string' ? task : task?.kind;
  return typeof kind === 'string' && kind.trim() ? kind.trim().slice(0, MAX_KIND) : '';
}
function ownsOf(spec) {
  if (!Array.isArray(spec.owns)) return [];
  return spec.owns.filter(value => typeof value === 'string' && value.trim())
    .slice(0, MAX_OWNS).map(value => value.trim().slice(0, MAX_KIND));
}
function snapshot(spec) {
  return {id: spec.id, role: spec.role, owns: [...spec.owns], capacity: spec.capacity,
    minIntervalMs: spec.minIntervalMs, active: spec.active, done: spec.done,
    failed: spec.failed, rejected: spec.rejected, registeredAt: spec.registeredAt};
}
function record(entry) {
  history.push({at: Date.now(), ...entry});
  if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
}
function expireStale(now) {
  for (const [taskId, item] of inflight) {
    if (now - item.startedAt < STALE_MS) continue;
    const spec = registry.get(item.id);
    if (spec) spec.active = Math.max(0, spec.active - 1);
    inflight.delete(taskId);
    counters.stale++;
    record({taskId, by: item.id, role: item.role, kind: item.kind, ok: false, reason: 'stale'});
  }
}

function register(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return {ok: false, reason: 'invalid-spec'};
  const id = String(spec.id ?? '').trim().slice(0, 80);
  const role = String(spec.role ?? '').trim().slice(0, 80);
  if (!id || !role || typeof spec.handle !== 'function') return {ok: false, reason: 'invalid-spec'};
  const existing = registry.get(id);
  if (!existing && registry.size >= MAX_ROLES) return {ok: false, reason: 'role-limit'};
  registry.set(id, {
    id, role, owns: ownsOf(spec),
    capacity: clampInt(spec.capacity, 1, 4, 1),
    minIntervalMs: clampInt(spec.minIntervalMs, 0, 60000, 0),
    handle: spec.handle,
    registeredAt: existing?.registeredAt ?? Date.now(),
    lastStartAt: existing?.lastStartAt ?? -Infinity,
    active: existing?.active ?? 0,
    done: existing?.done ?? 0,
    failed: existing?.failed ?? 0,
    rejected: existing?.rejected ?? 0
  });
  return {ok: true, updated: Boolean(existing), id, role};
}

function delegate(roleOrId, task) {
  const now = Date.now();
  expireStale(now);
  const kind = kindOf(task);
  if (!kind) {
    counters.rejected++;
    return {ok: false, reason: 'missing-kind'};
  }
  const role = String(roleOrId ?? '').trim();
  const candidates = [...registry.values()].filter(spec => spec.id === role || spec.role === role);
  if (!candidates.length) {
    counters.rejected++;
    record({by: null, role, kind, ok: false, reason: 'no-specialist'});
    return {ok: false, reason: 'no-specialist', role};
  }
  const eligible = candidates.filter(spec => !spec.owns.length || spec.owns.includes(kind));
  if (!eligible.length) {
    counters.rejected++;
    record({by: null, role, kind, ok: false, reason: 'out-of-role'});
    return {ok: false, reason: 'out-of-role', role};
  }
  eligible.sort((a, b) => (a.active / a.capacity) - (b.active / b.capacity) || a.lastStartAt - b.lastStartAt);
  let chosen = null;
  for (const spec of eligible) {
    if (spec.active >= spec.capacity) continue;
    if (now - spec.lastStartAt < spec.minIntervalMs) continue;
    chosen = spec;
    break;
  }
  if (!chosen) {
    for (const spec of eligible) spec.rejected++;
    counters.rejected++;
    record({by: null, role, kind, ok: false, reason: 'specialist-busy'});
    return {ok: false, reason: 'specialist-busy', role};
  }
  const taskId = ++seq;
  chosen.lastStartAt = now;
  let result;
  try {
    result = chosen.handle(task);
  } catch (error) {
    chosen.failed++;
    counters.failed++;
    record({taskId, by: chosen.id, role: chosen.role, kind, ok: false, reason: 'handler-error'});
    return {ok: false, reason: 'handler-error', role: chosen.role, by: chosen.id,
      error: String(error?.message ?? error)};
  }
  counters.accepted++;
  if (result && typeof result === 'object' && result.deferred === true) {
    chosen.active++;
    inflight.set(taskId, {id: chosen.id, role: chosen.role, kind, startedAt: now});
    record({taskId, by: chosen.id, role: chosen.role, kind, deferred: true, ok: true});
    return {ok: true, accepted: true, deferred: true, by: chosen.id, role: chosen.role, kind, taskId};
  }
  chosen.done++;
  counters.completed++;
  record({taskId, by: chosen.id, role: chosen.role, kind, deferred: false, ok: result?.ok !== false});
  return {ok: true, accepted: true, deferred: false, by: chosen.id, role: chosen.role,
    kind, taskId, result};
}

function finish(taskId, result) {
  expireStale(Date.now());
  const item = inflight.get(taskId);
  if (!item) return {ok: false, reason: 'unknown-task'};
  const spec = registry.get(item.id);
  if (spec) spec.active = Math.max(0, spec.active - 1);
  inflight.delete(taskId);
  const ok = result?.ok !== false;
  if (spec) {
    if (ok) spec.done++; else spec.failed++;
  }
  if (ok) counters.completed++; else counters.failed++;
  record({taskId, by: item.id, role: item.role, kind: item.kind, deferred: false, ok});
  return {ok: true, by: item.id, role: item.role, kind: item.kind, result};
}

function revoke(id) {
  const spec = registry.get(String(id ?? ''));
  if (!spec) return {ok: false, reason: 'unknown-specialist'};
  for (const [taskId, item] of inflight) {
    if (item.id !== spec.id) continue;
    inflight.delete(taskId);
    counters.stale++;
  }
  registry.delete(spec.id);
  return {ok: true, id: spec.id};
}

function status() {
  expireStale(Date.now());
  return {registered: [...registry.values()].map(snapshot), activeTasks: inflight.size,
    counters: {...counters}, history: history.map(entry => ({...entry})),
    limits: {maxRoles: MAX_ROLES, maxHistory: MAX_HISTORY, staleMs: STALE_MS}};
}

function stop() {
  for (const taskId of inflight.keys()) {
    const item = inflight.get(taskId);
    const spec = registry.get(item.id);
    if (spec) spec.active = Math.max(0, spec.active - 1);
    counters.stale++;
  }
  inflight.clear();
  history = [];
  return status();
}

export function initialize() {
  if (W.KVPV_BOT_MANAGER) return;
  W.KVPV_BOT_MANAGER = Object.freeze({register, delegate, finish, revoke, status, stop});
}
export {getKVPV_BOT_MANAGER} from '../api.mjs';
export const api = Object.freeze({
  get KVPV_BOT_MANAGER() { return globalThis.KVPV_BOT_MANAGER; },
});
