import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
/* Deep-dive mục (3): cấm bọc tay native ngoài KVPV_HOOK_CHAIN/__KVPV_ORIGINAL.
 * Danh sách dưới là ngoại lệ hiện có (2026-12-20) kèm số điểm bọc tối đa;
 * thêm điểm bọc mới hoặc file mới bọc tay sẽ làm test đỏ. Muốn bọc mới:
 * dùng KVPV_HOOK_CHAIN (02-scene) hoặc khai __KVPV_ORIGINAL + kiểm tra chuỗi
 * như 22-confirm-popups, rồi cập nhật allowlist có lý do. */
const ALLOW = {
  '02-scene.mjs': 4,        // chủ KVPV_HOOK_CHAIN + no-touch guard, có __KVPV_ORIGINAL
  '04-engine.mjs': 2,       // isValidRange qua chain, có __KVPV_ORIGINAL
  '07-tuyet-hoc.mjs': 2,    // qua chain
  '08-range-evidence.mjs': 2, // getActionTween tạm thời, khôi phục trong finally
  '10-experimental-boost.mjs': 1, // thử nghiệm, chờ gỡ
  '12-basic-outside.mjs': 2, // qua chain
  '18-supervisors.mjs': 2,  // giám sát, khôi phục khi stop
  '43-context-brain.mjs': 2, // probe, khôi phục khi stop
  '59-road-cadence.mjs': 2, // nhịp road, khôi phục khi stop
  '84-basic310-universal.mjs': 3, // qua chain
  '85-le-hoi-khu-thu-boss.mjs': 3, // qua chain
  '86-dinh-cao-basic-combo.mjs': 2, // qua chain
  '86-tien-duyen-dai-chien.mjs': 2, // qua chain
};
const RE = /\.(open|close|send|selectTar|rqEtScene|swpCpy|openByActionId|getActionTween|_f7t|combat|selectSkill)\s*=[^=]/g;
test('no new hand-rolled native wrappers outside the allowlist', () => {
  const dir = new URL('../../esm/modules/', import.meta.url);
  for (const name of readdirSync(dir).filter(n => n.endsWith('.mjs'))) {
    const src = readFileSync(new URL(name, dir), 'utf8');
    const count = [...src.matchAll(RE)].length;
    if (!count) continue;
    assert.ok(name in ALLOW, `${name}: ${count} wrapper site(s) not in allowlist — use KVPV_HOOK_CHAIN or __KVPV_ORIGINAL`);
    assert.ok(count <= ALLOW[name], `${name}: wrapper sites grew ${ALLOW[name]} -> ${count}`);
  }
});
