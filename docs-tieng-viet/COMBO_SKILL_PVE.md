# Combo skill PvE theo bằng chứng từng map

## Cách xếp hạng

- Combo chỉ được xếp hạng trong controller KVPV đang sở hữu lựa chọn skill; PvP, map dùng native selector thuần và các controller đường riêng không bị chiếm quyền.
- Mẫu được tách theo map và mục tiêu. Chỉ damage trực tiếp ghép được với cast cùng skill mới được dùng; không ghép được hit không bị xem là miss.
- Cần ít nhất hai matched hit để dùng damage trung bình xếp hạng. Mỗi bảy cast, controller có thể ưu tiên skill ít mẫu hơn để thu thập thêm bằng chứng; nếu chưa có dữ liệu, thứ tự gốc vẫn là fallback.
- Nếu cùng skill có nhiều cast đang chờ trên cùng mục tiêu nên một hit không thể ghép duy nhất, hit đó bị loại khỏi ranking và được đếm riêng trong `ambiguousHits`.
- Chỉ đổi thứ tự giữa các skill native đang sẵn sàng. Không sửa cooldown/timestamp, tầm đánh, animation hay gửi RPC.
- Profile map/đối thủ của combo ngoài tháp được lưu cục bộ theo actor, tối đa 16 context gần nhất; dữ liệu damage chỉ được ghi sau matched hit xác nhận và được gộp ghi trễ để tránh chặn nhịp đánh. Đổi mục tiêu không trộn damage giữa hai mục tiêu.
- Có thể xem trạng thái lưu tại `KVPV_BASIC10.status().adaptiveCombo.persistence`; xóa profile bằng `KVPV_BASIC10.clearAdaptiveProfile()`. Profile lưu lỗi hoặc sai schema sẽ tự reset về profile trắng, xóa key hỏng và báo lý do qua `recoveredFrom`; persistence tiếp tục ở tick sau.

## Combo mạnh nhất dùng chung (KVPV_COMBO_POLICY)

`08-range-evidence.mjs` cung cấp `KVPV_COMBO_POLICY` cho **mọi map**. PvE dùng chung `KVPV_MAP_SKILL_SWEEP` (combat engine, Basic310, event boss, beast island, Road…); PvP giữ quyền chọn mục tiêu riêng và gọi native `_f7t(pool)` nhưng cùng dùng `fallbackOrder()` và `captureRows(selector)` để dashboard theo đúng map đang đánh. Các controller PvP gọi trực tiếp `combat.combat()` cũng đi qua `KVPV_SKILL_CAST_VERIFY` và `chainArm()` như sweep. Mặc định:

- **Nguồn mặc định `source:'native'`**: thứ tự nền được đọc trực tiếp từ `_rtt`/`_wet` native lúc chạy (client sort `_rtt` giảm theo ID), rồi mới “tune nhẹ” bằng damage đã xác minh **trong cùng nhóm skill**. `basicOrder`/`thOrder` bên dưới là fallback khi chưa thấy row native hoặc khi đổi `source:'custom'`.
- Fallback custom cho skill thường bắt đầu bằng `8005 → 8007 → 8008 → 8009 → 8004 → 8002 → 8003 → 8001 → 8006` rồi tiếp tục theo catalog (183 id thường đã lọc). Năm đòn đầu dùng bằng chứng matched-hit Boss 4100; `8006` là skill nhảy theo config client (`Nhân vật nhảy tấn công`) và luôn đứng cuối nhóm khởi tạo. Khi có đủ 2 matched hit confirmed trên map/đối thủ hiện tại, damage robust (trimmed mean trên cửa sổ recent, fallback là mean) sẽ xếp lại; fallback preference chỉ dùng khi chưa có bằng chứng. Hit trùng nhiều cast cùng id còn pending sẽ bị loại khỏi ranking và đếm ở `thGapBasics.ambiguousHits`.
- Fallback custom cho Tuyệt Học bắt đầu bằng `1008 → 1007 → 1006 → 1005 → 1004 → 1003 → 1002 → 1001` rồi tiếp tục theo catalog (310 id chủ động đã lọc), xếp theo hệ số damage trực tiếp đọc từ config client `skill` (`713dd4d0b2e842c08da62ddeec872331`, cột 7: 1008=3.0 … 1001=1.6). Đây là thứ tự đơn mục tiêu; nếu cần AoE tổng (mult × số mục tiêu) thì truyền `thOrder` riêng. Ở chế độ native, `_rtt` thắng `thOrder` cho đến khi có bằng chứng xếp hạng lại. Mọi ID vẫn phải có native row sẵn sàng, variety cho phép và vượt qua cooldown/range/target gốc.
- Nhịp mặc định đã đổi thành **ưu tiên đánh thường**: `cadence:12` và thêm policy chung `KVPV_TH_POLICY` — Tuyệt Học chỉ được đưa vào pool khi đã có ít nhất 12 đòn thường kể từ TH trước **và** đã qua 5000 ms. Nghĩa là TH chỉ xuất hiện lâu lâu, mọi đòn vẫn phải có native ready row. Bộ burst 30s là opt-in riêng (A/B): nó **không bỏ hẳn** nhịp thường nữa mà thay luật "12 thường + 5000 ms" bằng sàn `burstThGapMs` (mặc định 1500 ms) — xem mục Burst 30s bên dưới. Skill nhảy `8006` chỉ được hỏi khi native row sẵn sàng; sau cast PvE, `KVPV_GAP_SKILL_RETREAT` giữ combo tối đa 2.5 giây cho tới khi actor đứng lại trên vòng 310. PvP Tu La / Tiên Ma / Tranh Bá / Liên Đấu cũng đổi pool sang **basic-first** và cùng đọc policy này.
- Xem/chỉnh: `KVPV_TH_POLICY.status()` báo `basicSinceTh`, `lastThAt`, `thCasts`, `skippedTh`, `allowed`. `KVPV_TH_POLICY.configure({minGapMs,basicStreak})` đổi ngưỡng; `configure({enabled:false})` trả về nhịp cũ. `KVPV_COMBO_POLICY.configure({cadence})` giờ nhận 1..60 (mặc định 12).
- Chỉ đưa skill thường có native ready row (`row[1] < now`) vào lượt hỏi; skill đang cooldown không chiếm cửa sổ hỏi chung. Sàn hỏi mặc định giờ là **50 ms** (`window.KVPV_ASK_GAP_MS`) để skill đánh liên tục; nguy cơ disconnect được kìm bằng ngân sách companion đã hạ (chính 12/s, clone 5/s). Có thể đặt `window.KVPV_ASK_GAP_MS=2000` trong console nếu vẫn disconnect, hoặc `=8` để về bản nhanh cũ (clamp 1..5000 ms). `KVPV_COMBO_POLICY.status().askGapMs`, `KVPV_COMBAT_ENGINE.status().askGapMs` và `KVPV_SKILL_PACING.create().status().askGapMs` đều báo giá trị đang dùng. Row thật được truyền cho selector dạng copy, timestamp cooldown gốc không bị ghi lại.
- Tuyệt Học vẫn dùng bản sao `[id,0,0]` và không chờ `combat.isCooldown()` đúng chính sách trong AGENTS.md.
- Không đổi cooldown, tầm đánh, animation, RPC hay ưu tiên PvP.

Tinh chỉnh trong phiên hiện tại: `KVPV_COMBO_POLICY.configure({source:'native', cadence:12})`; xem `KVPV_COMBO_POLICY.status()` để lấy `basicOrder`/`thOrder` đang dùng. `source` nhận `native` (mặc định) hoặc `custom` (quay lại bộ đã cấu hình để so sánh A/B); `cadence` nhận 1..60; `basicOrder` nhận danh sách id duy nhất bất kỳ trong catalog thường (bản cũ 5/6 id `8001..8006` vẫn hợp lệ; mặc định mới đã thêm `8007/8008/8009`); `thOrder` nhận danh sách id duy nhất trong catalog chủ động. `status().catalog` báo số lượng và toàn bộ id thường/chủ động/bị loại; `status().nativeBase` cho thấy `basic`/`th`, thời điểm capture, map đã capture và cờ `fallback`. Một lần capture với selector rỗng chỉ bật cờ `fallback`, không xóa thứ tự native đã biết gần nhất. Dashboard chiếu thêm `comboPolicy.catalogCounts`, `comboPolicy.source`, `comboPolicy.nativeBase` và `comboPolicy.jumpSkillIds`, có ô chọn **Native (tắt custom) / Custom (A/B)**.

Kiểm tra config `skill` cho dải `8001..8032`: đòn thường **0ms của nhân vật** là `8001-8005` và `8007-8009` (tên chứa “nhân vật”); `8006` là nhảy với hồi chiêu 10 giây nên luôn đứng cuối. `8016-8020` cũng có cooldown 0 nhưng là kỹ năng Boss mở server, chỉ xuất hiện trong telemetry `status().catalog.bossZeroMsBasicIds`, **không bao giờ** đưa vào rotation của người chơi. `8010-8015` là quái/thú cưng/pháo đài/tháp có hồi chiêu 1-4 giây; `8021-8028` là active Boss có hồi chiêu 7-30 giây; `8029-8032` không tồn tại trong config. Tất cả ID vẫn phải có native ready row, variety hợp lệ và đi qua selector/cooldown/range/target như cũ — việc thêm vào rotation không tạo đòn, không sửa timestamp cooldown và không tăng hệ số sát thương server.

Khi để nguồn `native`, `status().nativeHoly` và dòng dashboard **“Thánh Trang trong native”** quan sát riêng `3022/3032` trong `_rtt/_wet` mà không thêm chúng vào combo: `children` là row đang thấy, `seen[skillId].count` là số lần row xuất hiện trở lại, `parents` là nội tại `3021/3031/3061` đi kèm, `transform` báo đang biến thân Ma Thần hay dạng thường. Telemetry được chụp **trước** nhánh return sớm của transform, nên Tự Vượt/Linh Lung/Phù Văn vẫn hiển thị trạng thái proc thay vì bị trống. Gọi `KVPV_COMBO_POLICY.resetNativeHoly()` để bắt đầu một đợt theo dõi mới. Đây là chế độ quan sát, không ép proc row thành skill đánh tay và không mở panel 724 ngoài ý muốn.

Nếu muốn proc thực sự có cơ hội sinh ra mà vẫn không ép variety 2/3, bật **Holy proc tag** (mặc định tắt). Trên dashboard chỉ cần tick ô **Thánh Trang: bật tag 1 đòn thật rồi lùi lại vòng 310** rồi Apply; profile lưu `comboPolicy.holyProcTag:{enabled:true,request:true}`, agent trong game sẽ gọi `configureHolyProcTag()` và `requestHolyProcTag()` đúng một lần cho mỗi lần bật. Có thể làm trực tiếp trong console bằng `KVPV_COMBO_POLICY.configureHolyProcTag({enabled:true})` rồi `KVPV_COMBO_POLICY.requestHolyProcTag()` trên từng map. Combat engine và range keeper 310 dùng chung một goal bị giới hạn (`step:40`, `minGoal:90`, `timeoutMs:9000`), tiến vào gần hơn theo từng bước, chờ native range/target/cooldown, đúng **một đòn thường thật** thì `holyProcTagCast()` clear tag và keeper đưa actor về lại vòng 310. Cooldown mặc định 35 giây tránh lặp vô hạn; proc vẫn chỉ theo xác suất 4/8/12% của nội tại. Không gọi trực tiếp `3022/3032`, không bypass range, không đổi cooldown, không chiếm quyền target. `status()` là heartbeat lấy mẫu khoảng cách actor/target ngay cả khi combat engine và range keeper đang bị scope/target/mover chặn, nên `goal` không còn nằm `null` vô hạn với lý do mơ hồ. Trạng thái xem ở `KVPV_COMBO_POLICY.status().holyProcTag`: `reason` là `waiting_actor` / `waiting_target` / `waiting_positions` / `waiting_distance_sample` / `approach` / `tagged` / `expired` / `cooldown`, kèm `samples`, `lastDistance`, `lastSampleAt`. Dashboard dịch các lý do đó trên dòng **Thánh Trang trong native** thay vì chỉ hiện `tag: đang vào tầm`.

Catalog đầy đủ từ client nằm ở [`MPACK_SKILL_CATALOG.md`](MPACK_SKILL_CATALOG.md), [`mpack-skill-catalog.json`](mpack-skill-catalog.json) và [`mpack-skill-ids.json`](mpack-skill-ids.json): 4.172 row `skill`, 35.903 cfgId trong `skill_id`, 662 row `skill_effect`, kèm 14 cặp nội tại → skill con `-Chủ Động`. Catalog đã được phát hành runtime qua `esm/data/skill-catalog.generated.mjs` và `esm/data/skill-catalog-api.mjs`: **183 skill thường**, **310 skill chủ động**, **785 id bị loại**. API được cài sớm qua `api.mjs`, nên mọi controller (kể cả import đơn lẻ) đều thấy `KVPV_SKILL_CATALOG`; `08-range-evidence.mjs` đồng bộ API này và expose `KVPV_COMBO_POLICY.catalog`, `isBasicSkill`, `isActiveSkill`, `isComboSkill`. Chỉ id trong hai nhóm manual được đưa vào rotation; passive/proc vẫn bị loại.

## Burst 30s cho Boss (BẬT MẶC ĐỊNH — mọi map)

> **Trạng thái hiện tại: BẬT THEO MẶC ĐỊNH TRÊN MỌI MAP.** `burstEnabled=true`, `burstManual=true`, `burstThGapMs=1000`. Các installer (`17`, `11`, `applyToScope()`) không còn ép tắt, nên cấu hình sống qua đổi map/tầng. Đây là lựa chọn mới của user, đảo lại quyết định "tắt tự động" cũ (bản đó từng bắn ~7–8 TH/giây gây lag). Nếu client giật, nâng `thGapMs` hoặc gõ lệnh tắt ở dưới.

`KVPV_COMBO_POLICY` có cửa sổ burst **mở ngay khi vào trận, không cần gõ lệnh**. `windowMs=30000` là độ dài cửa sổ; `thGapMs=1000` là sàn giữa hai Tuyệt Học. Lệnh dưới đây chỉ dùng để **chỉnh lại hoặc tắt**:

```js
// Chỉnh lại (không bắt buộc — đây là giá trị mặc định hiện tại):
KVPV_COMBO_POLICY.configure({
  thOrder: [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001],
  burst: {
    enabled: true,
    windowMs: 30000,   // 5000..300000
    thGapMs: 1000,     // 200..30000 — sàn thời gian giữa hai TH trong burst
    activeOrder: [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001]
  }
});

// Tắt hẳn (sống qua cả đổi map cho tới khi bật lại tay):
KVPV_COMBO_POLICY.configure({ burst: { enabled: false } });
```

`activeOrder` là danh sách id chủ động hợp lệ trong catalog, không trùng; có thể bỏ qua để dùng thứ tự mặc định. Trong 30 giây đầu của một trận (khoá theo `scene/occ/target`), burst **chỉ sắp xếp lại các row Tuyệt Học đang sẵn sàng** theo hệ số damage trực tiếp của catalog; khi bằng nhau thì ưu tiên thứ tự cấu hình/native rồi id. Skill thường, cadence, selector gốc và `strictChain` giữ nguyên. Hàm thuần `KVPV_COMBO_POLICY.burstOrder(ids, order, damageOf)` có thể dùng để xem trước thứ tự. Thứ tự này được tính **một lần cho mỗi cửa sổ burst** (`burstOrderCache`), không sắp lại ở mỗi lần hỏi skill.

`thGapMs` là phần sửa lỗi **burst gây lag**. Bản cũ trong burst đặt `thAllowed = burstActive || ...`, tức bỏ hẳn `KVPV_TH_POLICY`. Thường 8001-8009 có hồi chiêu 0 ms và sàn hỏi 10 ms, nên 12 đòn thường chỉ mất ~120 ms → **~7-8 TH/giây**, mỗi TH là một animation nặng chồng lên nhau và client giật. Nay burst thay luật "12 thường + 5 giây" bằng sàn thật `thGapMs` (mặc định **1000 ms** ⇒ ~1 TH/giây, gấp ~4 lần luật thường). Trong lúc chờ sàn, `pace.weave` được giữ nguyên: vừa đánh thường vừa chờ, và hễ sàn mở là TH bắn ngay chứ không phải cày lại 12 đòn thường. Nếu client giật, nâng lên `1500` rồi `2500`; không nên hạ dưới `800` (dưới ~500 ms là quay lại đúng vấn đề cũ).

Đây là tối ưu thứ tự, không phải ép hit: vẫn giữ cooldown, tầm đánh, target, animation và mọi kiểm tra native; không đưa proc `variety 2/3` vào combo; không đổi RPC hay progress server. Burst không thể bảo đảm trúng hay bảo đảm giết Boss trong 30s — nó chỉ ưu tiên đòn có hệ số damage cao hơn trong các row mà game cho phép bắn lúc đó.

Telemetry: `KVPV_COMBO_POLICY.status().burst30s`, `KVPV_LINHLUNG_TH.status().burst30s` và `KVPV_COMBAT_METRICS` đều có block `burst30s` gồm `enabled`, `manual`, `active`, `windowMs`, `startedAt/endsAt`, `casts`, `thCasts`, `thGapMs`, `thGapLeftMs`, `thSkips`, `matchedDamage`, `matchedDps`, `complete`, `bySkill`, `activeOrderTop`. Dashboard có dòng **Burst 30s** ngay panel Chiến đấu & combo (hiện cả `cast (TH n)` và `giãn TH`). `matchedDamage` chỉ tính direct hit server ghép được trong cửa sổ `[startedAt, startedAt + windowMs)`; event đúng tại điểm kết thúc không được tính. `thSkips` đếm **một lần cho mỗi lần phải chờ sàn**, không phải mỗi tick, nên không bị thổi phồng bởi vòng hỏi 10 ms. Control profile vẫn là version 10 — burst là cấu hình runtime/status, không thêm field profile mới.

### Đo A/B burst thật trong console

Có thể tự đo từng trận mà không cần dashboard. Ngay trước khi vào Boss:

```js
KVPV_COMBO_POLICY.measureStart('native-1', { mode: 'native' });
// đánh đủ 30 giây rồi:
KVPV_COMBO_POLICY.measureStop();

KVPV_COMBO_POLICY.measureStart('burst-1', { mode: 'burst' });
// đánh đủ 30 giây rồi:
KVPV_COMBO_POLICY.measureStop();

KVPV_COMBO_POLICY.measurements();   // các phiên đã lưu
KVPV_COMBO_POLICY.measureCompare(); // so sánh native vs burst
```

`measureStart` chỉ gọi `configure({burst:{enabled,windowMs}})` của chính policy hiện có; helper **không cast, không di chuyển, không sửa cooldown/range/target/RPC và không đụng proc**. Mỗi run lưu `matchedDamage`, `matchedDps`, `casts`, `bySkill`, `lateStartMs`, `complete`, `comparable`. Một run chỉ dùng để so sánh khi bắt đầu trong vòng 1 giây kể từ lúc encounter mở **và** kết thúc sau đúng 30 giây. Bắt đầu trễ hoặc dừng sớm vẫn được lưu nhưng `comparable:false`, nên không làm ô nhiễm phép so sánh. Tối đa 20 run gần nhất được giữ trong bộ nhớ. `measureCompare()` chỉ tạo `comparison` khi có ít nhất một run comparable ở cả hai chế độ; winner được tính theo `bestMatchedDamage` của 30s đầu.

## Chuỗi xác nhận từng đòn (strict chain, thử nghiệm)

Mặc định `strictChain:false` để giữ DPS. Khi bật, `KVPV_MAP_SKILL_SWEEP` và các controller PvP gọi cast trực tiếp (Tru Tiên, mạnh nhất team, Tula, Tiên Ma, tranh bá) đều **không xả skill tiếp theo** cho đến khi đòn trước có bằng chứng damage thật duy nhất từ `1012/Trts` khớp `skillId + target`. Đây là cơ chế chờ xác nhận, không phải cơ chế ép server phải trúng.

Bật nhanh trong phiên hiện tại:

```js
KVPV_COMBO_POLICY.configure({
  strictChain: true,
  chainTimeoutMs: 500,   // 100..3000
  chainMaxMisses: 2,     // 1..5
  chainBackoffMs: 1500   // 100..10000
});
```

Dashboard có ô **“Chờ xác nhận server trước khi xả skill tiếp theo”** trong phần *Chẩn đoán → Chiến đấu & combo*. Khi bật/tắt ô này, dashboard ghi `comboPolicy.strictChain` vào control profile; runtime áp qua `KVPV_COMBO_POLICY.configure()` rồi hiển thị trạng thái `chain` ngay dòng combo. Cần bundle có `__KVPV_CONTROL_PROFILE_VERSION=7` (đã có sau `npm run build`).

Hành vi khi không có bằng chứng trúng:

- Hết `chainTimeoutMs` mà không có damage事件 khớp → dừng combo trong `chainBackoffMs`, `misses++`.
- Đạt `chainMaxMisses` → tự fallback về cadence thường trong một cửa sổ backoff, rồi thử lại strict; tránh kẹt vĩnh viễn.
- Damage events bị filter, sai source/id/target hoặc nhiều cast cùng id gây `serverAmbiguous` → **không được tính là xác nhận**.
- Xem chi tiết tại `KVPV_COMBO_POLICY.status().chain` và `KVPV_SKILL_ASYNC_OBSERVER.status().castVerification.strictChain`.

Giới hạn quan trọng: miss, miễn nhiễm hoặc skill không gây damage trực tiếp không phát `1012`. Strict chain vì thế chỉ đảm bảo **không xả đòn tiếp theo khi đòn trước chưa có bằng chứng trúng**; nó không thể đảm bảo 100% đòn nào cũng trúng và sẽ làm DPS thấp hơn cadence thường.

Controller ngoài tháp (`12-basic-outside.mjs`) có hồ sơ damage EWMA riêng theo map/đối thủ. Từ bản này nó truyền ranking đó vào `KVPV_MAP_SKILL_SWEEP` qua tuỳ chọn `rankBasic`, nên bằng chứng matched-hit ngoài tháp cuối cùng cũng được áp; ranking chỉ đổi thứ tự các row native đã sẵn sàng, không sửa row cooldown thật.

## Kiểm chứng skill đã ra (client-side)

`00-skill-async-observer.mjs` cung cấp `KVPV_SKILL_CAST_VERIFY`. Trước mỗi lần gọi native `combat(id)`, controller đăng ký ID mong đợi; event 1039 của chính actor phải trả đúng ID đó trong 1500 ms thì mới tính `confirmed`. ID khác tính `mismatch`, hết hạn không có event tính `expired`. Xem `KVPV_SKILL_ASYNC_OBSERVER.status().castVerification` (`emissionAccuracyPct`, `confirmed`, `mismatch`, `expired`, `ambiguous`, `recent`).

Ngoài 1039, observer còn lắng nghe damage broadcast thật từ server: opcode `Trts` → event `1012`, chữ ký `(source, marker, damage, flags, receiver)` với `marker = skillId × 10000`. Chỉ tăng `serverDamageConfirmed` khi `source` là chính actor, damage > 0, flag phụ bị loại, marker khớp đúng skill đã đăng ký, receiver khớp target và **chỉ có đúng một** cast pending cùng ID/target. Nhiều cast cùng ID → `serverAmbiguous`, không tự nhậnconfirmed. Các scene remap 3102/7301/2403 chấp nhận marker `8014` tương đương basic 8001-8009.

`KVPV_SKILL_ASYNC_OBSERVER.status().castVerification` vì thế có thêm `serverDamageConfirmed`, `serverDamageRatePct`, `unverifiedByServer`, `serverAmbiguous`, `serverFilteredHits`, `serverRecent`.

Đây là độ chính xác **client phát đúng skill** và **server trả về đúng hit trực tiếp**. Một cast được server chấp nhận nhưng miss/không gây damage thì không có event 1012, nên vẫn nằm ở `unverifiedByServer`. Không có ACK riêng cho từng skill-use trong client (`combat()` không gửi packet; cooldown 5212/5213/5825 chỉ đồng bộ danh sách), nên không thể khẳng định 100% server hit — số liệu luôn báo kèm phần unverified.

## Phạm vi và chẩn đoán

- [08-range-evidence.mjs](../esm/modules/08-range-evidence.mjs): Cosmic ranking hoạt động khi TQ Five Basics đang bật trong các scope PvE tháp được hỗ trợ: `THIEN_QUAN`, `LINH_LUNG`, `PHU_VAN`. Dữ liệu được reset khi đổi mục tiêu.
- [12-basic-outside.mjs](../esm/modules/12-basic-outside.mjs): combo PvE ngoài các scope tháp ghi nhận matched hit theo map/đối thủ và xếp hạng cơ bản/Tuyệt Học trong selector hook do controller này sở hữu.
- [86-dinh-cao-basic-combo.mjs](../esm/modules/86-dinh-cao-basic-combo.mjs): các event PvE có combo nhiều đòn thường được xếp hạng riêng theo đối thủ; event chỉ có mục tiêu người chơi không bật ranking.
- [71-kiem-khieu-basic.mjs](../esm/modules/71-kiem-khieu-basic.mjs): ranking chỉ áp dụng ở scene 84 khi mục tiêu là quái PvE, bên trong từng nhóm skill mà controller đã ưu tiên.
- Xem trạng thái/tắt ranking ngoài tháp: `KVPV_BASIC10.status().adaptiveCombo` / `KVPV_BASIC10.setAdaptiveRanking(false)`. Xóa dữ liệu học lưu cục bộ: `KVPV_BASIC10.clearAdaptiveProfile()`.
- Xem/tắt ranking event: `KVPV_DINH_CAO_BASIC_COMBO.status().adaptiveCombo` / `KVPV_DINH_CAO_BASIC_COMBO.setAdaptiveRanking(false)`; scene 84 dùng `KVPV_KIEM_KHIEU_BASIC.status().adaptiveCombo` / `KVPV_KIEM_KHIEU_BASIC.setAdaptiveRanking(false)`.
- Xem trạng thái/tắt Cosmic ở các scope tháp: `KVPV_TH300.status(false).cosmic` / `KVPV_TH300.setTianQuanCosmic(false)`.
- Controller chỉ dùng một skill cố định, companion combat và chế độ chỉ preview rồi gọi selector native đúng một lần tiếp tục giữ nguyên chính sách hiện có. Không có bằng chứng cục bộ thì không áp dữ liệu từ map khác.
- Theo yêu cầu "chỗ nào có combo thì thêm skill nhảy", `8006` nằm trong catalog thường và có mặt trong mọi roster/combo canonical, gồm PvE (09/12/84/86/71/23/85, TH300 và Road) và PvP (76/77/78/80/81). Catalog mở rộng rotation nhưng không bỏ qua điều kiện native; PvP giữ nguyên ownership/chase rule riêng; riêng PvE dùng gate quay về vòng 310 sau nhảy.
- Skill Thánh Trang không nằm trong danh sách đánh tay. Config client xác nhận `3021/3031/3061` là nội tại type 4; effect `[62,30220001]`/`[62,30320001]` sinh `3022/3032` dạng type 1, cooldown 0, variety 2 (`-Chủ Động`) khi nội tại kích hoạt theo đòn đánh. Native có thể hiển thị các hàng này, nhưng `combat()` mở panel 724 cho variety 2 nên ép vào combo không tạo thêm đòn và có thể chiếm UI. Xem `KVPV_COMBO_POLICY.status().holyRelicProcs` hoặc dòng **Thánh Trang** trên dashboard; bộ lọc `variety===2||3` và `tqMpackExtraAllowed` tiếp tục loại chúng.
- Pet (Linh Thú) dùng chung cơ chế bỏ animation wait với Ngự Thú/Thần Thú, nhưng có van riêng `petMinGapMs=200` (đúng độ dài row native 8012) áp cho cả 4 slot của một poll. Nhịp pet tăng từ ~1 cast/s lên ~5 cast/s; selector, cooldown, target/range và budget gửi chung vẫn giữ nguyên. Xem `KVPV_COMPANION_COMBAT.status().castRate.petMinGapMs` / `perCompanion.pet`. Nếu client giật, chỉnh `KVPV_COMPANION_COMBAT.configure({rate:{petMinGapMs:300}})`. Số cast tăng không có nghĩa số hit tăng — damage vẫn do server trả qua `Trts`.
- Xếp hạng Tuyệt Học dùng điểm **UCB**: `damage/attempts` được trộn với prior từ hệ số damage catalog và damage/hit đo được của cả roster, cộng thêm bonus khám phá `0.7 × max(mean,prior) × sqrt(log(N+2)/(n+7))`. Skill đã tiêu `thAttemptBudget()` mà chưa có hit bị đẩy cuối hàng. Xem `KVPV_TH300.report().tuyetHocCalibration.ucb` (`score`, `mean`, `prior`, `attempts`, `exhausted`). Điểm này chỉ đổi **thứ tự row native đã sẵn sàng**; cooldown/variety/target/range và server damage vẫn giữ nguyên. Khi SCAN kết thúc, skill khoá sang `STRICT` cũng chọn theo `ucbBest` trong số row đã `hits>=minHits && verified && distance>=300`; `tuyetHocCalibration.best` vẫn giữ cách xếp `damagePerAttempt` cũ để so sánh A/B. Xem thêm `ucbBest`, `selectedSkillId` và `reason=locked_ucb_best_confirmed_skill`.
- Ngân sách companion tự học: `KVPV_SKILL_ASYNC_OBSERVER.status().companionLanes` gán damage `1012` theo pet/fuwa/ride/thần thú (cờ nguồn `4`/`16`, context id và skill id), tính EWMA damage/cast. `KVPV_COMPANION_COMBAT.status().adaptiveLanes` dịch gap từng lane trong biên (`pet/ride 120..320ms`, `fuwa/than_thú 20..200ms`) theo damage/cast tương đối, mỗi bước 20ms; `configure({adaptiveLanes:false})` trả gap về preset. Package drift bỏ qua 4 khoá gap này nên không bị reset mỗi 2s. Đây là telemetry + rate cap, không đổi ability hay packet nào.
- UCB cho **skill companion**: cùng event `1012` giờ còn gộp theo `skillId` trong từng lane (`companionLanes.skills`). `50-companion-combat` đếm cast được chấp nhận theo lane/skill, lấy `damage/cast` EWMA làm `mean`, trộn với prior từ thứ tự catalog đã chọn và hồi chiêu native, cộng bonus khám phá `0.35 × max(mean,prior) × √(ln(N+2)/(n+5))`. UCB chỉ bật sau khi một skill có ít nhất 2 cast được đo; trước đó vòng xoay cursor cũ giữ nguyên. Áp cho Ngự Thú (`5402..5422`), Thần Thú (`7701/7702/7703/7708`), Tiên Kỹ Phúc Oa (`5611..5614`) và generic rotation; **pet vẫn giữ `8012` cố định**. Xem `KVPV_COMPANION_COMBAT.status().skillUcb` (`enabled`, `lastReason`, `scores`, `casts`, `rank`) và `KVPV_SKILL_ASYNC_OBSERVER.status().companionLanes.skills`. Tắt bằng `KVPV_COMPANION_COMBAT.configure({skillUcb:false})` để về cursor xoay thuần. Chỉ đổi thứ tự row native đang sẵn sàng; vẫn giữ cooldown, targetKind, range, variety, animation gate và server damage.
- Tự sửa kẹt Thiên Quan: `09-modes` mở rộng `frozenStageExit()` ra ba trạng thái — `far_stage_frozen` (đã đủ wave mà scene trống), `tq_no_boss` (không có target hợp lệ quá `blindExitMs=30000`) và `tq_no_cast_stuck` (có target nhưng main actor không cast sau `>=2` lượt sửa và `exitAfterMs=30000` ở TQ, 60000 ở LL/PV). Exit đi qua `KVPV_SCENE_ENTRY_GUARD.exit()` với mọi gate cũ, rồi `11-auto-tianquan` tự vào lại; verify 3s/cap 2 lần mỗi cấp/3 lần map không đổi → `recover()`. Trạng thái xem ở `KVPV_MODE.status(false).farWatchdog`; chi tiết trong [`AI_DIEU_PHOI_PVE.md`](AI_DIEU_PHOI_PVE.md).
- Đập tâm boss rồi bật ra vòng xa cho **Thiên Quan / Linh Lung / Phù Văn**: `08-range-evidence.centreTapTick()` được phép chạy trên cả 3 map; hai lệnh `moveTo` native vẫn đi qua movement lane và whitelist waypoint cũ, nhưng pha vào `8ms` / pha ra `12ms` thay vì `1800/2200ms`, stall guard `60ms`. Probe vẫn giới hạn 1 lần/wave, cooldown 6000ms, không bắn khi đang biến hình/Ma Thần, không RPC/packet/target/cooldown mới. Xem `KVPV_TH300.status(false).centreTap` và `centreTapMs` (`inMs/outMs/stallMs/radius/scopes`).
