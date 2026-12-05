# ⚠️ KVPV LEGACY SOURCE — DO NOT USE FOR BUILDS OR CHANGES

**Folder này là snapshot legacy. Không dùng làm nguồn cho build hoặc code mới.**

- **Source chính:** `esm/modules/*.mjs` — mọi sửa đổi code phải làm ở đây
- **Build:** `node build.cjs` (từ `esm/`, không phải `src/`)
- **Runtime:** Extension load `KVPV_V1_FULL.js` (generated), không load `src/`
- **Không import:** Không module trong `esm/` nào import từ `src/`

**Vì sao còn giữ?**
- `01-red-dot-module.mjs` dùng `src/*.js` làm **label metadata** trong catalog (trên UI/debug) — chỉ là string, không phải import
- Dùng làm reference khi cần xem source gốc trước refactor

**Khi đọc code:**
- Nếu thấy hành vi trong `src/` không khớp `esm/` → `esm/` là đúng, `src/` đã stale
- Mọi TODO/bug fix phải vào `esm/`, không phải `src/`
