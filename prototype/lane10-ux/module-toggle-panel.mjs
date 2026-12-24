// Pure model for module toggle panel (lane 10 design, lane 6 implements UI).
const LOCKED = new Set(['00-account-policy', '00-spending-policy']);
const MANUAL = new Set(['16-phu-van-th', '17-linh-lung-th']);
export function classifyModule(id, hasStartStop = true) {
  if (LOCKED.has(id)) return { id, kind: 'locked', canToggle: false, note: 'an toàn/anti-spend, không tắt được' };
  if (MANUAL.has(id)) return { id, kind: 'manual-only', canToggle: false, note: 'manual-overlay-only, chỉ bật bằng overlay' };
  if (!hasStartStop) return { id, kind: 'unsupported', canToggle: false, note: 'module chưa hỗ trợ start/stop' };
  return { id, kind: 'toggle', canToggle: true, note: 'áp dụng ngay, lưu bền' };
}
export function filterModules(modules, query = '') {
  const q = query.trim().toLowerCase();
  return modules.filter((m) => !q || m.id.toLowerCase().includes(q) || (m.label || '').toLowerCase().includes(q));
}
export function applyToggle(state, id, enabled, hasStartStop = true) {
  const c = classifyModule(id, hasStartStop);
  if (!c.canToggle) return { state, applied: false, reason: c.note };
  return { state: { ...state, [id]: enabled }, applied: true, reason: 'đã áp dụng ngay, đã lưu' };
}
