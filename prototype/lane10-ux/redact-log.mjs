// Lane 10 (tính năng mới/UX) — prototype an toàn, CHỈ ĐỌC.
//
// Xuất log che ID tự động: log console live chứa account/distinct/
// device ID của analytics (ThinkingData/GTM) và tham số phiên trong
// URL. Abigail gửi log báo bug phải xoá tay từng ID — prototype này
// che tự động, giữ nguyên nội dung chẩn đoán ([KVPV ...], mã lý do,
// panel id, build id ngắn), và đếm số chỗ đã che để kiểm chứng.
//
// Không nối runtime. Khi tích hợp: nút "Xuất log" trong monitor chạy
// hàm này trước khi copy/tải file; log gốc không rời máy.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Trường định danh trong JSON analytics / query string / cặp key=value.
const ID_KEYS = [
  '#account_id', '#distinct_id', '#device_id', 'account_id', 'distinct_id',
  'device_id', 'gg_id', 'session_id', 'sessionId', 'token', 'access_token',
  'auth', 'uid', 'user_id', 'userId', 'openid', 'open_id',
];

// Vòng 28: gộp 17 khoá thành 2 regex biên dịch một lần ở module
// (trước: 34 lượt quét toàn văn bản mỗi lần gọi). Regex hợp nhất
// một lượt đã đo thử vòng 29: chậm hơn (200ms vs 164ms) nên bỏ.
const KEY_ALT = ID_KEYS
  .map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');
const JSON_ID_RE = new RegExp(`("(?:${KEY_ALT})"\\s*:\\s*")[^"]*(")`, 'g');
const KV_ID_RE = new RegExp(`\\b((?:${KEY_ALT})=)[^&\\s"']+`, 'g');

export function redactLog(text) {
  let out = String(text ?? '');
  let redactions = 0;
  const sub = (pattern, replacement) => {
    out = out.replace(pattern, (...args) => {
      redactions += 1;
      return typeof replacement === 'function' ? replacement(...args) : replacement;
    });
  };

  // "key": "value" và key=value cho các trường định danh.
  sub(JSON_ID_RE, (m, a, b) => `${a}<redacted>${b}`);
  sub(KV_ID_RE, (m, a) => `${a}<redacted>`);

  // UUID dạng distinct/device id.
  sub(/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g, '<uuid>');
  // Chuỗi số rất dài (>=15 chữ số) là account id; giữ số ngắn như
  // panel id, scene id, cấp nhân vật, build số.
  sub(/\b\d{15,}\b/g, '<long-id>');
  // Email.
  sub(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '<email>');

  return { text: out, redactions };
}

export function demoLog() {
  return [
    '[ThinkingData] {"#account_id": "123456789012345678", "#distinct_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", "#event_name": "ta_page_show"}',
    'url https://play.choingay.vn/1046?platform=pc&gg_id=abcdef0123456789&mode=google',
    '[KVPV QUEST-FIRST] Thiên Quan deferred: quest_first_unknown_remaining_work',
    '[KVPV CONTEXT] Map: unknown_scene_2412_type_64 #2412 · Quest: Cấp nhân vật đạt Lv980',
  ].join('\n');
}

function main(argv) {
  const file = argv.find((arg) => !arg.startsWith('--'));
  const raw = argv.includes('--demo') || !file ? demoLog() : readFileSync(file, 'utf8');
  const { text, redactions } = redactLog(raw);
  process.stdout.write(`${text}\n`);
  process.stderr.write(`Đã che ${redactions} chỗ định danh.\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
