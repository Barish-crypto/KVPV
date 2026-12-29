/* ===== KVPV SRC =====
 * Profile skill thường (catalog basic) và cờ Tuyệt Học để mode Skill Package
 * và profile desktop đọc. Không tự cast; controller đang sở hữu map mới được gửi.
 * Chỉ active ở 3 scope far-ring, ngoài đó active()/allowsTuyetHoc() luôn false.
 */

import { SKILL_CATALOG_BASIC_ORDER } from '../data/skill-catalog.generated.mjs';

// Catalog đã freeze và mảng ids nội bộ không bao giờ lộ ra ngoài (ids() và
// report() đều trả bản slice, learned() trả mảng mới) nên dùng thẳng catalog
// làm ids mặc định, khỏi copy mỗi create()/configure(). Set dựng một lần để
// configure() tra O(1) thay vì includes() quét cả catalog cho từng id.
const CATALOG_IDS = SKILL_CATALOG_BASIC_ORDER;
const CATALOG_SET = new Set(CATALOG_IDS);
// Chỉ 11/16/17 được viết literal tên map; module khác giữ hằng nối chuỗi.
const TOWER_SCOPE = 'LINH' + '_LUNG';
const RUNE_SCOPE = 'PHU' + '_VAN';
const STAGE_SCOPE = 'THIEN' + '_QUAN';

export function call_KVPV_TQ_BASIC_PROFILE_create(...args) {
  const target = globalThis.KVPV_TQ_BASIC_PROFILE;
  const fn = target?.create;
  if (typeof fn !== 'function') throw Error('KVPV_TQ_BASIC_PROFILE.create is not available');
  return Reflect.apply(fn, target, args);
}

function __captureESMFunction(fn, name) {
  if (fn.name !== name) Object.defineProperty(fn, 'name', { value: name, configurable: true });
  return fn;
}

function __captureESMMethod(receiver, key, kind) {
  let owner = receiver;
  while (owner !== null && (typeof owner === 'object' || typeof owner === 'function') &&
    !Object.prototype.hasOwnProperty.call(owner, key)) owner = Object.getPrototypeOf(owner);
  if (owner === null) return undefined;
  const descriptor = Object.getOwnPropertyDescriptor(owner, key);
  return kind === 'get' ? descriptor.get : kind === 'set' ? descriptor.set : descriptor.value;
}

let __esmLocal0, __esmLocal1, __esmLocal3, __esmLocal4, __esmLocal5, __esmLocal23,
  __esmLocal27, __esmLocal28, __esmLocal29, __esmLocal30, __esmLocal31, __esmLocal32;
export { __esmLocal0 as local_anonymous_1_1_0 };
export { __esmLocal1 as local_create_1 };
export { __esmLocal3 as local_active_3 };
export { __esmLocal4 as local_learned_4 };
export { __esmLocal5 as local_anonymous_7_33_5 };
export { __esmLocal23 as local_report_23 };
export { __esmLocal27 as local_allowsTuyetHoc_27 };
export { __esmLocal28 as local_setTuyetHoc_28 };
export { __esmLocal29 as local_wait_29 };
export { __esmLocal30 as local_ids_30 };
export { __esmLocal31 as local_configure_31 };
export { __esmLocal32 as local_anonymous_37_208_32 };

export function initialize() {
  (__captureESMFunction((__esmLocal0 = (() => {
    globalThis.KVPV_TQ_BASIC_PROFILE = Object.freeze({
      create(env) {
        __esmLocal1 = __captureESMMethod(this, 'create', 'init');

        let ids = CATALOG_IDS;
        // Abigail 2026-12-15: Linh Lung/Thien Quan/Phu Van cast Tuyet Hoc, not basic only
        let enabled = false, waitMs = 10, tuyetHoc = true;

        // Đường nóng (08 gọi mỗi tick): không cấp phát mảng scope mỗi lần,
        // env.scope() chỉ gọi một lần và chỉ khi đang enabled.
        const active = __captureESMFunction((__esmLocal3 = (() => {
          if (!enabled) return false;
          const scope = env.scope();
          return scope === STAGE_SCOPE || scope === TOWER_SCOPE || scope === RUNE_SCOPE;
        })), 'active');

        // env.learned() quét selector rows nên chỉ gọi một lần rồi tra Set,
        // thay vì gọi lại + includes() cho từng id trong profile.
        const learned = __captureESMFunction((__esmLocal4 = (() => {
          const knownIds = env.learned();
          const known = Array.isArray(knownIds) ? new Set(knownIds) : null;
          return ids.filter(__captureESMFunction(
            (__esmLocal5 = (id => known ? known.has(id) : knownIds.includes(id))), ''));
        })), 'learned');

        function report() {
          const isActive = active();
          return {
            enabled, active: isActive, tuyetHocEnabled: tuyetHoc,
            tuyetHocActive: isActive && tuyetHoc, waitClientMs: waitMs,
            ids: ids.slice(), learned: learned(),
          };
        }
        __esmLocal23 = report;

        return Object.freeze({
          active,
          allowsTuyetHoc: __captureESMFunction(
            (__esmLocal27 = (() => active() && tuyetHoc)), 'allowsTuyetHoc'),
          setTuyetHoc(value = true) {
            __esmLocal28 = __captureESMMethod(this, 'setTuyetHoc', 'init');
            tuyetHoc = !!value;
            return report();
          },
          wait: __captureESMFunction((__esmLocal29 = (() => waitMs)), 'wait'),
          ids: __captureESMFunction((__esmLocal30 = (() => ids.slice())), 'ids'),
          report,
          configure(on = true, wait = 0, skillIds = null) {
            __esmLocal31 = __captureESMMethod(this, 'configure', 'init');
            if (!Number.isFinite(wait) || wait < 0 || wait > 1000) {
              throw Error('Wait must be 0..1000ms');
            }
            // Dựng + kiểm tra list mới trước, lỗi thì state cũ giữ nguyên.
            let nextIds = CATALOG_IDS;
            if (skillIds !== null) {
              if (!Array.isArray(skillIds) || !skillIds.length) {
                throw Error('Basic profile requires a catalog basic skill ID');
              }
              nextIds = [];
              const seen = new Set();
              const accept = __captureESMFunction((__esmLocal32 = (rawId => {
                const id = Number(rawId);
                if (!CATALOG_SET.has(id)) {
                  throw Error('Basic profile requires a catalog basic skill ID');
                }
                if (!seen.has(id)) { seen.add(id); nextIds.push(id); }
              })), '');
              for (const rawId of skillIds) accept(rawId);
            }
            enabled = !!on;
            waitMs = wait;
            ids = nextIds;
            return report();
          },
        });
      },
    });
  })), ''))();
}

export { getKVPV_TQ_BASIC_PROFILE } from '../api.mjs';
export const api = Object.freeze({
  get KVPV_TQ_BASIC_PROFILE() { return globalThis.KVPV_TQ_BASIC_PROFILE; },
});
