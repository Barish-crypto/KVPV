// Lane 10 vòng 11 — công cụ đo độ phủ mã lý do, chỉ đọc.
// Vòng 40: audit cũ chỉ quét nháy đơn, sót mã nháy kép
// (waiting_schedule) — nay quét cả hai; mã ghép template động
// vẫn ngoài tầm quét tĩnh, panel gắn cờ [mã lạ] khi chạy.
// Tiến hoá đo được: mỗi vòng chạy audit này trên esm/modules để biết
// % lượt + % mã phân biệt có bản dịch và danh sách unknown còn lại,
// thay vì ước lượng. Dùng: node coverage-audit.mjs [thư-mục-modules]

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { explainReason } from './why-panel.mjs';

export function auditCoverage(texts) {
  const codes = new Map();
  for (const text of texts) {
    for (const match of String(text).matchAll(/['\"](waiting_[a-z0-9_]+|quest_first_[a-z_]+)['\"]/g)) {
      codes.set(match[1], (codes.get(match[1]) ?? 0) + 1);
    }
  }
  let refs = 0;
  let coveredRefs = 0;
  let coveredDistinct = 0;
  const unknown = [];
  for (const [code, count] of codes) {
    refs += count;
    if (explainReason(code).category !== 'unknown') {
      coveredRefs += count;
      coveredDistinct += 1;
    } else {
      unknown.push({ code, count });
    }
  }
  unknown.sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  return {
    distinct: codes.size,
    refs,
    coveredDistinct,
    coveredRefs,
    distinctPct: codes.size ? Math.round((coveredDistinct / codes.size) * 100) : 0,
    refsPct: refs ? Math.round((coveredRefs / refs) * 100) : 0,
    unknown,
  };
}

function main(argv) {
  const dir = argv.find((arg) => !arg.startsWith('--')) ?? 'esm/modules';
  const texts = readdirSync(dir)
    .filter((name) => name.endsWith('.mjs'))
    .map((name) => readFileSync(join(dir, name), 'utf8'));
  const audit = auditCoverage(texts);
  process.stdout.write(
    `Mã phân biệt: ${audit.coveredDistinct}/${audit.distinct} (${audit.distinctPct}%) · `
    + `Lượt: ${audit.coveredRefs}/${audit.refs} (${audit.refsPct}%) · `
    + `Unknown còn ${audit.unknown.length} mã\n`,
  );
  for (const row of audit.unknown.slice(0, 20)) {
    process.stdout.write(`- ${row.count} ${row.code}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
