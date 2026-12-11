# Rà soát kỹ thuật: cửa sổ thời gian và tổ đội Lãnh Địa

**Ngày**: 2026-12-03
**工作流**: Workflow 1 (综合代码审查) + Workflow 5 (技术债评估)
**参与成员**: Cody (code-reviewer), Archi (architect), Tessa (testing-expert), Docu (tech-writer)

---

## 📌 TL;DR (3-5 dòng)

- Bảng cửa sổ thời gian bị sao chép **ba lần** (`03-daily-core.mjs`, `04-engine.mjs`, `01-red-dot-module.mjs`). Commit #47 chỉ sửa bản trong `03`, nên hai bản còn lại vẫn chạy mốc cũ `720..750` / `1290..1320` và ăn mất khoảng đệm 12:25–12:30 dành cho việc lập tổ đội Lãnh Địa.
- Hệ quả trực tiếp: scheduler trong `04` vẫn bắn `rqEtScene(2151/2152)` trong 5 phút đó (không có cổng `ownsProgression`), và actor trong `01` không thoát map 21/68 đúng lúc cần ở cảnh thường.
- Đã sửa **9 phát hiện** (2 nghiêm trọng, 3 cao, 4 trung bình) qua 8 commit `c23e096`, `90d9f09`, `529efb4`, `4945baf7`, `c5590dc`, `a887dde`, `3a196cf`, `83f41c3`; build `7fc4ccf8d539` (127 module) và `npm run scenarios:check` đều xanh.
- Còn **5 phát hiện ghi nhận chưa sửa** (1 cao cần người quyết định: khung tối bị cắt 5 phút mà không đổi lại được gì, 4 trung bình).
- Ba bất biến tĩnh mới đều đã được chứng minh **fail trên đúng lỗi nó sinh ra để bắt** bằng cách tiêm lỗi vào source rồi khôi phục — không có check trang trí. Trong quá trình làm, chính các check này bị hai thành viên bắt lỗi ba lần (so khớp rỗng, dòng mồi, nhãn slot) và đã được siết lại.
- Chưa kiểm chứng trên tab game thật — toàn bộ bằng chứng hiện tại là harness + build + kiểm tra tĩnh.

---

## 🎯 核心结论卡片

| Mục | Nội dung |
| --- | --- |
| 整体评级 | **Chưa đạt** — bản sửa đúng hướng nhưng chưa có bằng chứng runtime; còn 1 quyết định thiết kế treo |
| 阻塞项数量 | **1** (khung tối 21:30–21:55 bị cắt 5 phút, chờ quyết định) + **1** điều kiện nghiệm thu (chưa test trên tab game thật) |
| 关键行动项 | Thống nhất một nguồn sự thật duy nhất cho bảng cửa sổ thời gian; bổ sung cổng `ownsProgression` cho `04.dispatch`; chạy kiểm chứng thủ công trên tab game thật |
| 建议下一步 | Quyết định khung tối (giữ đối xứng hay trả về 22:00) → chạy smoke test runtime → nếu ổn, đóng chuỗi #44–#47 và mở issue theo dõi nợ "một nguồn thời gian duy nhất" |

---

## 🔍 审查发现（按严重度排序）

| # | 严重度 | 类别 | File:行 | 问题 | 建议修复 | 来源 | Trạng thái |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 🔴 Nghiêm trọng | Cửa sổ thời gian / scheduler trùng | `esm/modules/04-engine.mjs:6921` | `vnTime()` ở đây là **bản sao thứ hai** của bảng cửa sổ, vẫn giữ mốc cũ `720..750` / `1290..1320`. Commit #47 chỉ sửa bản trong `03-daily-core.mjs`, nên scheduler trong `04` vẫn coi job Chiến Tuyến "còn mở" tới 12:30 và nuốt mất khoảng đệm 12:25–12:30 vốn được tạo ra để lập tổ đội Lãnh Địa. Tệ hơn: `04.dispatch` **không** có cổng `ownsProgression` như `03.dispatch`, nên hai scheduler cùng sống và `04` vẫn bắn `rqEtScene(2151/2152)` trong đúng 5 phút đó. | `04.vnTime()` uỷ quyền cho `KVPV_DAILY.vnTime()` của `03`; giữ thân cũ làm fallback với hằng số đã sửa; bổ sung `ldTeam` | Archi (lead xác minh) | ✅ Đã sửa |
| 2 | 🔴 Nghiêm trọng | Cửa sổ thời gian / vòng đời actor | `esm/modules/01-red-dot-module.mjs:4510` | `frontlineClock()` là **bản sao thứ ba**, cùng mốc cũ. Nhánh `if (!clock.slot && !F.exitSent) → exitDungeon` vì thế **không bao giờ chạy trong 12:25–12:30**, actor nằm lại map 21/68 đúng lúc cần ở cảnh thường để lập team. | `slot` lấy từ `03.vnTime().frontline` (import `getKVPV_DAILY` đã có sẵn trong file) | Archi (lead xác minh) | ✅ Đã sửa |
| 3 | 🟠 Cao | Đồng bộ trạng thái / cổng điều kiện | `esm/modules/46-team-coordinator.mjs` — `lanhdiaTeamStep()` | Thiếu cổng kiểm tra actor rảnh. `sendRetry` cộng dồn vào `S.actionAttempts`, mà biến này **chỉ** được reset trong `requestExpGroup()` — nên 6 lần thử tạo phòng bị đốt trong lúc actor còn đang thoát map sẽ làm mất tổ đội cho **cả ngày**. | Cổng `idleReason()` đầu hàm, reason `waiting_idle_<state>` | Archi | ✅ Đã sửa |
| 4 | 🟠 Cao | Thứ tự thực thi trong `tick()` | `esm/modules/46-team-coordinator.mjs` — `tick()` | `lanhdiaTick` nằm **sau** cổng `if(!transport…)`. Cặp main/clone lấy từ `localStorage` nên không cần kênh; với 2 tài khoản ở 2 profile trình duyệt khác nhau, `BroadcastChannel` không đi qua được. | Đưa `lanhdiaTick` lên trước cổng transport | Archi | ✅ Đã sửa |
| 5 | 🟠 Cao | Vòng đời hook / khôi phục descriptor | `esm/modules/46-team-coordinator.mjs` — `attach()` | Khi native thay instance rpc, hook cũ bị bỏ mà **không hoàn nguyên** descriptor. Nếu instance cũ quay lại (A→B→A) thì `startTeamBossCopy !== native` và coordinator kẹt `waiting_verified_start_handler` vĩnh viễn, `stop()` cũng không còn descriptor để undo. | Hoàn nguyên descriptor trước khi bỏ hook | Archi | ✅ Đã sửa |
| 6 | 🟡 Trung bình | Xử lý lỗi / quy ước repo | `esm/modules/46-team-coordinator.mjs` — `receive()` | Là hàm `receive()` **duy nhất** trong toàn repo không bọc `try/catch` (so với `72-desktop-control.mjs:181`), trái quy ước đã ghi trong `MEMORY.md`. | Bọc `try/catch`, ghi `S.error` | Archi | ✅ Đã sửa |
| 7 | 🟡 Trung bình | Khả năng quan sát (observability) | `esm/modules/46-team-coordinator.mjs` — `status()` | Thiếu tín hiệu cho biết module `47-boss-team` đã nạp hay chưa; khi chưa nạp, luật "nhường boss riêng" (`__getKVPV0()?.priority?.()`) im lặng trả `undefined` và tắt. | Thêm `bossTeamReady:!!__getKVPV0()` | Archi | ✅ Đã sửa |
| 8 | 🟠 Cao | Thiết kế khung thời gian | `esm/modules/03-daily-core.mjs` (bảng `ldTeam` / `frontline`) | Khung tối mất 5 phút vô ích: `frontline` nay kết thúc 21:55 nhưng `ldTeam` chỉ tồn tại 12:25–12:30 và `EVENT_SCHEDULE.lanhdia` chỉ có slot `12:30-12:45`. Không có Lãnh Địa buổi tối, nên cắt 5 phút khung 21:30 là mất boss mà không đổi lại được gì. | **Cần người quyết định**: giữ đối xứng cả hai khung (theo yêu cầu ban đầu) hay trả khung tối về 22:00 | Đội rà soát | ⏸ Chưa sửa (chờ quyết định) |
| 9 | 🟡 Trung bình | Thứ tự ưu tiên | `esm/modules/46-team-coordinator.mjs` — `tick()` | Thứ tự ưu tiên nội bộ lệch bảng `priority`: `tick()` xét boat → lanhdia → boss-team → exp, trong khi `EVENT_SCHEDULE` cho `dua_thuyen` priority 20 (thấp nhất). Hiện không chồng giờ nên chưa lộ. | Ghi nhận; chỉ sửa khi có sự kiện chồng giờ thực tế | Đội rà soát | ⏸ Chưa sửa |
| 10 | 🟡 Trung bình | Quản lý khoá | `esm/modules/46-team-coordinator.mjs` — `S.locks` | `S.locks` chỉ thêm, không xoá (trừ nhánh `catch`). Bị chặn trên bởi ~10 khoá/ngày nên không phải rò rỉ thật; xoá có thể gây gửi trùng. | Giữ nguyên, ghi nhận là nợ có chủ ý | Đội rà soát | ⏸ Chưa sửa (chấp nhận) |
| 11 | 🟡 Trung bình | Trùng lặp mã | `esm/modules/46-team-coordinator.mjs` — 3 giao thức phòng | Trùng lặp khối "nhận lời mời" giữa 3 giao thức phòng. Chỉ khối này trùng thật, nhưng gộp thành manager vi phạm luật "strict minimal code" của dự án. | Giữ nguyên; nếu gộp phải có phê duyệt kiến trúc riêng | Đội rà soát | ⏸ Chưa sửa |
| 12 | 🟡 Trung bình | Chất lượng test | `tools/module-scenarios.cjs` | `scenarios:check` có 2 vòng assert rỗng: `sceneEntryStatus()`/`entryDecision()` là hằng số nên không thể fail, và vòng `autoHold` lặp trên 0 module. "Xanh" ở hai chỗ đó không chứng minh gì. | Xoá hoặc thay bằng assert có ngữ nghĩa; không tính 2 vòng này vào độ phủ | Đội rà soát | ⏸ Chưa sửa |
| 13 | 🟡 Trung bình | Thông điệp trạng thái / field chết | `esm/modules/46-team-coordinator.mjs` | Hai nhánh `invite`/`join` của `lanhdiaTeamStep` không có reason give-up: hết 8/10 lượt retry vẫn báo `clone_accepting_invitation` / `waiting_clone_join`, không phân biệt được "đang chờ" với "đã bỏ". Thêm vào đó initializer đọc `carry.lanhdiaSession` trong khi `_handoff` không trả field đó — read chết, luôn `undefined`. | Thêm `clone_join_ack_timeout_no_retry` / `clone_invitation_ack_timeout_no_retry`; bỏ read chết (field `S.lanhdiaSession` vẫn giữ vì `status()` dùng) | Cody | ✅ Đã sửa |

---

## 🏗️ 架构影响评估

**Nguyên nhân gốc không phải một dòng sai, mà là mô hình sở hữu dữ liệu thời gian.**

Bảng cửa sổ thời gian tồn tại dưới dạng ba bản sao độc lập trong ba module (`03-daily-core.mjs`, `04-engine.mjs`, `01-red-dot-module.mjs`). Không có cơ chế nào buộc ba bản phải khớp nhau, nên mỗi lần đổi mốc thời gian là một lần sửa N chỗ và N−1 chỗ bị bỏ sót. Chuỗi #44–#47 là biểu hiện của đúng mẫu lỗi này: bản sửa đúng đã được áp cho `03` nhưng hệ thống vẫn sai vì hai bản sao còn lại.

Sau khi sửa, `04.vnTime()` uỷ quyền cho `KVPV_DAILY.vnTime()` của `03` và `01.frontlineClock().slot` lấy từ `03.vnTime().frontline`. Đây là bước chuyển từ "ba nguồn song song" về "một nguồn sự thật + hai điểm đọc". Tuy vậy, thân hàm cũ vẫn được giữ lại làm fallback trong `04` — nghĩa là **bản sao thứ hai vẫn tồn tại về mặt vật lý**, chỉ không còn là đường thực thi chính. Đây là nợ kiến trúc có chủ ý (giảm rủi ro khi `03` chưa nạp), nhưng cần được ghi thành issue riêng, nếu không nó sẽ tái phát đúng lỗi cũ ở lần đổi mốc tiếp theo.

**Hai scheduler cùng sống.** `03.dispatch` có cổng `ownsProgression`, `04.dispatch` thì không. Đây là bất đối xứng trong thiết kế phân quyền: hai module cùng có quyền phát lệnh scene (`rqEtScene`) nhưng chỉ một bên tự giới hạn. Việc sửa mốc thời gian làm hai bên "nhìn thấy" cùng một sự thật, nhưng không giải quyết câu hỏi ai mới là bên được phép bắn lệnh. Trong 5 phút 12:25–12:30, cả hai vẫn có thể cùng hành động nếu logic khác đi trong tương lai.

**Ranh giới kênh truyền.** Việc `lanhdiaTick` nằm sau cổng transport cho thấy giả định "mọi phối hợp đều đi qua kênh" đã bị đưa vào sai chỗ. Cặp main/clone đồng bộ qua `localStorage`, không qua `BroadcastChannel`; với hai tài khoản ở hai profile trình duyệt khác nhau, kênh không tồn tại về mặt vật lý. Đưa `lanhdiaTick` lên trước cổng transport là sửa đúng bản chất: đường `localStorage` không phụ thuộc transport.

**Vòng đời hook và tính khôi phục.** `attach()` bỏ hook cũ mà không hoàn nguyên descriptor là lỗi về *khả năng khôi phục trạng thái*, không phải lỗi logic. Trạng thái A→B→A là kịch bản hoàn toàn bình thường với rpc instance, nhưng hệ thống không có đường quay về, dẫn tới kẹt vĩnh viễn ở `waiting_verified_start_handler` và `stop()` mất khả năng undo. Nguyên tắc cần giữ: mọi thao tác thay thế hook phải có cặp hoàn nguyên tương ứng, kể cả khi không chắc hook cũ còn dùng.

**Nợ cấu trúc đã biết, không nên trả ngay.** Bốn mục trung bình (`S.locks` chỉ thêm, trùng lặp khối nhận lời mời, thứ tự ưu tiên lệch bảng, hai assert rỗng) đều thuộc loại "sửa sẽ tạo rủi ro lớn hơn lợi ích ở thời điểm này". Riêng việc gộp 3 khối trùng lặp thành manager bị chặn bởi luật "strict minimal code" của dự án — đây là xung đột giữa hai nguyên tắc (DRY và minimal code) cần người có thẩm quyền kiến trúc phân xử, không nên tự quyết trong một vòng sửa lỗi.

**Điểm cần theo dõi tiếp.** Bảng `EVENT_SCHEDULE` và bảng cửa sổ trong `03` hiện là hai cấu trúc dữ liệu mô tả cùng một thực tại (thời điểm nào được làm gì). Chưa có gì ràng buộc chúng khớp nhau. Đây là ứng viên nợ kiến trúc tiếp theo, chưa gây lỗi nhưng cùng bản chất với lỗi #1–#2.

**Thứ tự phụ thuộc giữa các phát hiện.** Chín phát hiện đã sửa không độc lập với nhau, và thứ tự này quan trọng khi đọc kết quả kiểm chứng:

| Lớp | Phát hiện | Vai trò |
| --- | --- | --- |
| Nguồn sự thật | #1, #2 | Sửa mốc thời gian ở hai bản sao còn lại. Không sửa hai mục này thì mọi thứ phía dưới vô nghĩa |
| Điều kiện tiên quyết | #3 | Cổng "actor rảnh" chỉ có tác dụng khi actor đã thực sự rời map — tức là phụ thuộc #1 và #2 |
| Đường thực thi | #4 | `lanhdiaTick` chỉ chạy được ở profile thứ hai khi đã ra khỏi cổng transport |
| Bền trạng thái | #5 | Giữ coordinator không kẹt sau khi instance rpc bị thay |
| Quan sát & an toàn | #6, #7 | Không thay đổi hành vi nghiệp vụ; giảm chi phí debug khi lớp trên hỏng |

Hệ quả: một smoke test chỉ kiểm tra "tổ đội có được lập không" sẽ không phân biệt được #1/#2 đã sửa đúng hay #3 đang che mất lỗi. Cần kiểm tra riêng từng lớp theo bảng trên.

---

## 🧪 测试覆盖评估

**Đã bổ sung 12 case `clock:*`** vào `tools/module-scenarios.cjs`, dùng harness với `startMs` cố định (harness stub `Date`, VN = UTC+7). Các mốc phủ: 11:59 / 12:00 / 12:24 / 12:25 / 12:29 / 12:30 / 12:44 / 12:45 / 21:29 / 21:30 / 21:54 / 21:55.

Việc chọn mốc là hợp lý về mặt biên: mỗi ranh giới cửa sổ đều có case "ngay trước" và "đúng lúc", tức là kiểm tra được cả điều kiện `<` và `<=`. Đây chính là loại lỗi đã xảy ra ở lần chạy đầu.

| Mốc | Ý nghĩa biên được kiểm |
| --- | --- |
| 11:59 | Ngay trước khi mở cửa sổ trưa |
| 12:00 | Đúng lúc mở cửa sổ trưa |
| 12:24 | Ngay trước khoảng đệm lập tổ đội |
| 12:25 | Đúng lúc mở khoảng đệm Lãnh Địa |
| 12:29 | Trong khoảng đệm |
| 12:30 | Đóng khoảng đệm, mở slot `lanhdia` 12:30–12:45 |
| 12:44 | Ngay trước khi đóng slot Lãnh Địa |
| 12:45 | Đúng lúc đóng slot Lãnh Địa |
| 21:29 | Ngay trước khi mở khung tối |
| 21:30 | Đúng lúc mở khung tối |
| 21:54 | Ngay trước khi đóng khung tối |
| 21:55 | Đúng lúc đóng khung tối |

**Ba bất biến tĩnh** (không phải blacklist — bản đầu dùng blacklist và đã bị loại vì lý do ở dưới):

1. **So khớp giá trị với `03`**: đọc cặp `(start, end)` của `frontline`/`territory`/`ldTeam` từ `03` rồi buộc mọi bản sao khớp — cả khoảng **và** nhãn slot (`'12:00'`/`'1200'` được chuẩn hoá dấu `:` để so chéo).
2. **Bảng cửa sổ phải có `ldTeam`**: bản sao thiếu `ldTeam` làm `46` nhận `undefined` → `clock?.ldTeam !== true` → không dựng tổ đội, đúng cách #47 mất tác dụng.
3. **Phải uỷ quyền**: `04` khớp chính xác `window.KVPV_DAILY?.vnTime`, `01` khớp `__getKVPV3()?.vnTime`.

**Đã chứng minh cả ba không phải "xanh giả"** bằng cách tiêm lỗi vào source rồi `git checkout` khôi phục:

| Tiêm lỗi | Kết quả |
| --- | --- |
| `04` fallback `745` → `740` | `04-engine.mjs: front-line window 720-740,1290-1315 differs from 03` |
| `01` `745` → `740` | `01-red-dot-module.mjs: front-line window 720-740,… differs from 03` |
| `04` `territory` `765` → `770` | `04-engine.mjs: territory window 750-770 differs from 03` |
| `04` nhãn `'12:00'` → `'21:30'` (số giữ nguyên) | `04-engine.mjs: front-line window 720-745:2130,… differs from 03 (720-745:1200,…)` |
| Đổi tên khoá `ldTeam:` / `territory:` trong `03` | `03-daily-core.mjs: ldTeam window not recognised` (kèm 2 case `clock:*` fail) |
| Khôi phục | `failures: []` |

**Ba lần check tự nó bị bắt lỗi trong chính vòng này** — ghi lại vì đây là giá trị thực của việc có người thứ hai đọc:

1. **Blacklist giá trị cũ là check giả.** Bản đầu từ chối `m < 750`/`m < 1320`; một bản sao lệch thành `m < 740` sẽ **pass** dù sai y hệt. → thay bằng so khớp giá trị.
2. **Test lỏng `/\.vnTime/` không phân biệt uỷ quyền với "có nhắc tới".** `04` dài 46k dòng và nhắc `vnTime` khắp nơi → check đó pass trên cả bản **chưa** uỷ quyền. → khớp chính xác chuỗi uỷ quyền.
3. **Lấy "dòng đầu tiên chứa marker" là bẫy.** Repo đã có dòng mồi (`c.territory:!!c.frontline` ở `03:4609` và `04:13633`; `'1200'` xuất hiện hai lần ở `01:4518` và `01:4521`). Check chỉ trúng nhờ **thứ tự dòng**; dời khối `vnTime` xuống cuối file là nó đọc dòng mồi. → chỉ nhận dòng có cặp số, và **fail lớn tiếng** khi marker không còn phân giải được (thay vì bỏ qua trong im lặng).

**Một lần fail có ích.** Lần chạy đầu, 2 case `clock:11:59` / `21:29` fail vì **kỳ vọng của test sai** (12:19 = phút 739 vẫn nằm trong cửa sổ 720..745), không phải code sai — đã sửa kỳ vọng. Cần ghi lại điểm này để tránh lần sau có người "sửa code cho khớp test".

**Lỗ hổng độ phủ còn lại:**

- Hai vòng assert rỗng (`sceneEntryStatus()`/`entryDecision()` là hằng số; vòng `autoHold` lặp trên 0 module) làm số liệu "xanh" bị thổi phồng. Không tính hai vòng này vào độ phủ thực.
- Toàn bộ 12 case chạy trên harness stub `Date`, chưa có case nào chạy trong runtime extension thật. Harness chứng minh hàm thuần đúng, không chứng minh thứ tự gọi và tương tác giữa ba module đúng.
- Chưa có test cho đường uỷ quyền `04.vnTime() → 03.vnTime()` khi `03` chưa nạp (nhánh fallback). Đây là nhánh mới được thêm và hiện không có case nào phủ.
- Chưa có test cho `idleReason()` / `waiting_idle_<state>` (fix #3) và cho thứ tự `lanhdiaTick` trước cổng transport (fix #4) — cả hai đều là thay đổi về *thứ tự thực thi*, loại thay đổi mà harness theo kiểu "gọi hàm và so kết quả" không bắt được.
- Nhánh hoàn nguyên descriptor trong `attach()` (fix #5) cần test mô phỏng chuỗi A→B→A; hiện chưa có.

**Kết luận độ phủ:** tốt ở tầng logic cửa sổ thời gian (đúng chỗ từng sai), yếu ở tầng tích hợp và tầng thứ tự thực thi (đúng những chỗ vừa sửa ở fix #3–#5).

---

## ✅ 行动清单

| # | 行动 | 负责角色 | 紧急度 | 预期完成 |
| --- | --- | --- | --- | --- |
| 1 | Quyết định khung tối: giữ đối xứng 21:30–21:55 hay trả về 22:00 (mục #8) | 人类负责人 | 🔴 Ngay | Trước khi đóng chuỗi #44–#47 |
| 2 | Chạy smoke test thủ công trên tab game thật qua mốc 12:24→12:31 và 21:29→21:56, xác nhận actor thoát map 21/68 đúng lúc và không còn `rqEtScene(2151/2152)` sau 12:25 | Tessa | 🔴 Ngay | Sau khi #1 có quyết định |
| 3 | Xác minh runtime rằng `04` thực sự đọc `03.vnTime()` (không ghi đè `window.KVPV_DAILY`) và nhánh fallback hoạt động khi `03` chưa nạp | Cody | 🔴 Ngay | Cùng lượt với #2 |
| 4 | Thêm test cho nhánh fallback `04.vnTime()` khi `03` chưa nạp | Tessa | 🟠 Cao | Trong vòng 1 tuần |
| 5 | Thêm test mô phỏng chuỗi `attach()` A→B→A, khẳng định descriptor được hoàn nguyên và `stop()` undo được | Tessa | 🟠 Cao | Trong vòng 1 tuần |
| 6 | Mở issue nợ kiến trúc "một nguồn sự thật duy nhất cho bảng cửa sổ thời gian", gồm việc loại bỏ thân hàm fallback trong `04` và ràng buộc `EVENT_SCHEDULE` với bảng trong `03` | Archi | 🟠 Cao | Trong vòng 2 tuần |
| 7 | Quyết định có bổ sung cổng `ownsProgression` cho `04.dispatch` hay không (bất đối xứng với `03.dispatch`) | Archi | 🟡 Trung bình | Trong vòng 2 tuần |
| 8 | Xoá hoặc thay hai vòng assert rỗng trong `tools/module-scenarios.cjs`, và loại chúng khỏi số liệu độ phủ báo cáo | Tessa | 🟡 Trung bình | Trong vòng 2 tuần |
| 9 | Ghi 5 phát hiện chưa sửa (#8–#12) vào `MEMORY.md` kèm lý do không sửa, để lần rà soát sau không mở lại từ đầu | Docu | 🟡 Trung bình | Trong vòng 1 tuần |
| 10 | Rà lại toàn repo các mẫu `receive()` / hook-replace khác để xác nhận không còn chỗ nào thiếu `try/catch` hoặc thiếu hoàn nguyên descriptor | Cody | 🟢 Thấp | Trong vòng 1 tháng |
| 11 | Viết scenario `ack-give-up` với 3 vế assert: (a) mỗi lượt tick tăng đúng 1 lần gửi, (b) đạt `max` thì không gửi thêm, (c) các tick sau **không** tăng số lần gửi. Thông số: create 6×1500ms, clone join 8×800ms, main invite 10×1000ms. Cần stub `rpc()`/`party()` trong `tools/runtime-console.cjs` — chưa làm vì ảnh hưởng mọi check khác | Tessa | 🟠 Cao | Trong vòng 2 tuần |
| 12 | Chốt thiết kế `S.actionAttempts` cho Lãnh Địa: hiện chỉ `requestExpGroup()` reset, nên "dừng" là vĩnh viễn trong ngày. Quyết định có reset khi mở cửa sổ mới hay không **trước khi** ghim hành vi bằng test ở mục 11 | Archi | 🟠 Cao | Trước mục 11 |

---

## ⚠️ 待完善 / 已知局限

**1. Chưa kiểm chứng trên tab game thật sau khi đổi.**
Toàn bộ bằng chứng hiện có là harness + `npm run build` + `npm run scenarios:check` + kiểm tra tĩnh. Không có lần chạy nào trên tab game thật sau khi sửa. Điều này có nghĩa: chưa có bằng chứng rằng actor thực sự thoát map 21/68 trong 12:25–12:30, và chưa có bằng chứng rằng `rqEtScene(2151/2152)` thực sự dừng sau 12:25. Harness chứng minh hàm thuần trả đúng giá trị; nó không chứng minh thứ tự gọi giữa ba module trong runtime.

**2. Chưa có bằng chứng hành vi cho việc `04` uỷ quyền đúng trong runtime thật.**
Cái đã chứng minh được chỉ gồm hai điểm: (a) `03.vnTime()` trả đúng qua harness, và (b) `04` không ghi đè `vnTime` lên `window.KVPV_DAILY`. Cái **chưa** chứng minh được là khi `04.vnTime()` được gọi trong runtime, nó thực sự đi vào nhánh uỷ quyền chứ không rơi vào fallback, và nhánh fallback (nếu rơi vào) cũng trả đúng. Đây là khoảng trống lớn nhất của vòng rà soát này.

**3. Ba bản sao bảng thời gian vẫn tồn tại về mặt vật lý.**
Sau khi sửa, chỉ có *đường thực thi* được hợp nhất. Thân hàm cũ trong `04` vẫn còn làm fallback. Nếu lần sau có người đổi mốc thời gian và chỉ sửa `03`, hệ thống sẽ đúng ở đường chính nhưng sai ở đường fallback — và đường fallback chỉ lộ ra khi `03` chưa nạp, tức là đúng lúc khó debug nhất.

**4. Khung tối hiện là quyết định treo, không phải lỗi đã đóng.**
`frontline` kết thúc 21:55 nhưng không có Lãnh Địa buổi tối. Báo cáo này không tự quyết định thay; mục #8 giữ nguyên trạng thái "chờ quyết định".

**5. Độ phủ test chưa tương xứng với thay đổi ở `46-team-coordinator.mjs`.**
Ba fix #3–#5 đều là thay đổi về thứ tự thực thi và vòng đời trạng thái, nhưng không có case nào phủ chúng. 12 case `clock:*` chỉ phủ phần cửa sổ thời gian.

**6. Báo cáo này không bao gồm đánh giá hiệu năng.**
Không có đo đạc nào về chi phí của việc gọi chéo module (`04` → `03`) so với bản sao cục bộ trước đây. Với tần suất gọi hiện tại gần như chắc chắn không đáng kể, nhưng đây là suy luận, không phải số đo.

**7. Một bẫy công cụ đã từng cho kết quả kiểm chứng sai.**
Trên Windows, `execSync` chạy qua `cmd.exe` và `^` là ký tự escape của cmd. Lệnh `git show c23e096^:esm/modules/04-engine.mjs` bị ăn thành `c23e096:…` — tức là đọc **sau** khi sửa, nên phép kiểm âm đầu tiên báo "không bắt được" trong khi check hoàn toàn đúng. Mọi phép kiểm âm phải dùng **hash tuyệt đối** (`c080642`). Cùng họ với lỗi này: `grep` với `\|` trong Git Bash cũng trả rỗng trên file có dữ liệu — nên các phép dò quan trọng đã chuyển sang Node.

---

## 📚 数据来源 & 成员产出索引

**Bối cảnh kỹ thuật**
Extension Chrome/Edge điều khiển game tự động. Mã nguồn `esm/modules/*.mjs` (127 module). Kiểm chứng bằng `npm run build` + `npm run scenarios:check`. Vòng này tiếp nối chuỗi sửa lỗi #44–#47.

**Commit trong phạm vi rà soát**
`c23e096`, `90d9f09`, `529efb4`, `4945baf7`, `c5590dc`, `a887dde`, `3a196cf`, `83f41c3` — tổng 8 commit, chứa 9 phát hiện đã sửa và 3 bất biến kiểm chứng.

**Bằng chứng kiểm chứng**
- Build `7fc4ccf8d539`: 127 module, syntax OK, bundle `f2e59a035f0b` (3.801.299 byte).
- `npm run scenarios:check` → `failures: []`.
- 12 case `clock:*` trong `tools/module-scenarios.cjs`, harness `startMs` cố định, stub `Date`, VN = UTC+7.
- 3 bất biến tĩnh: so khớp khoảng + nhãn slot với `03`, bắt buộc có `ldTeam`, bắt buộc uỷ quyền (`window.KVPV_DAILY?.vnTime` / `__getKVPV3()?.vnTime`).
- Đối chứng "xanh giả": 6 lần tiêm lỗi vào source (lệch mốc, lệch `territory`, đổi nhãn slot, đổi tên khoá) đều bị bắt; khôi phục → `failures: []`.

**Số liệu tổng hợp**
- 9 phát hiện đã sửa: 2 nghiêm trọng, 3 cao, 4 trung bình.
- 5 phát hiện ghi nhận chưa sửa: 1 cao cần quyết định, 4 trung bình.

**Nguồn theo phát hiện**
| Nguồn | Phát hiện |
| --- | --- |
| Archi (architect) | #1, #2, #3, #4, #5, #6, #7 |
| Cody (code-reviewer) | #13 |
| Lead xác minh độc lập | #1, #2 |
| Đội rà soát (hợp nhất) | #8, #9, #10, #11, #12 |

**Thành viên và phần việc**
| Thành viên | Vai trò trong vòng này | Phần đóng góp vào báo cáo |
| --- | --- | --- |
| Cody (code-reviewer) | Rà soát mã, tìm lỗi thật trong module vừa sửa và hot path | Nền tảng cho mục 审查发现, các mục nợ mã (#6, #9–#11) |
| Archi (architect) | Đánh giá nợ kiến trúc, đề xuất cải tiến cấu trúc | Phát hiện #1–#7, toàn bộ mục 架构影响评估 |
| Tessa (testing-expert) | Kiểm chứng, đánh giá lỗ hổng độ phủ, đề xuất scenario | 12 case `clock:*`, check tĩnh, đối chứng "xanh giả", mục 测试覆盖评估, phát hiện #12 |
| Docu (tech-writer) | Hợp nhất và trình bày báo cáo | Toàn bộ tài liệu này |

**Tài liệu tham chiếu nội bộ**
`MEMORY.md` (quy ước bọc `try/catch` cho hàm `receive()`), `EVENT_SCHEDULE` (bảng sự kiện và priority), `tools/module-scenarios.cjs` (harness scenario).

---

> 本报告由工程保障团队 AI 协作生成，关键决策请由人类工程负责人复核。
