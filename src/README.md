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

**Đánh giá lệch nguồn (2026-12-14, cleanup):** `src/` có 101 file, 95 tên trùng module `esm/` (124 module), 5 file chỉ có ở `src/` (`01-identity`, `07-skill-system`, `36-fast-actions`, `75-pvp-luofeng`, `78-tula-pvp`) đều đã được thay thế ở `esm/`. Không build/test/runtime nào đọc `src/` (kiểm chứng grep build.cjs, tests/, live/, edge-addon/). Giữ làm reference lịch sử; xóa hẳn cần quyết định riêng vì mất bản đối chiếu tiền-refactor, và hành vi cũ trong `src/` (kể cả đường tiêu KNB cũ) **không** được khôi phục.
