# Tích hợp native adapter (làn 16 chuẩn bị, làn chính quyết)

Trạng thái đo 2026-12-20 trên branch `lane16-update`: adapter
`esm/modules/00-native-adapter.mjs` có 14 resolver tự thích nghi
(user, scene, panelManager, sceneClass/sceneId, stageModel, bag,
roleManager, config, sceneEntry, configLv, teamModel, sceneUtil,
taskModel, taskConfig) + selectorRows + status/fingerprint.
Độ phủ theo lượt gọi đường chính: **1310/2508 = 52,2%** (14 đường;
manifest hiện tại 334 đường / 2519 lượt sau khi cộng đường peek của
status). Bundle client hiện tại: 0/334 đường gãy, 23/23 anchor sống,
mất 0 opcode/event/panel contract (`scripts/native-diff.cjs`).

## Việc làn tích hợp cần làm (theo thứ tự)

1. Sinh lại export wrapper cho method mới: `call_KVPV_NATIVE_*` trong
   module, `esm/manifest.json` (`functions`/`localFunctions`),
   `esm/index.mjs`, `esm/api.mjs`. Method mới hiện chỉ gọi được qua
   global `window.KVPV_NATIVE.*` — caller runtime dùng global thì chạy
   ngay, importer ESM thì chưa.
2. Migrate caller theo độ phủ giảm dần, mỗi caller kèm fallback đường
   trực tiếp như mẫu vòng adapter đầu
   (`W.KVPV_NATIVE?.user() ?? W._Ba?._rJ?._O$?.ins`):
   sceneUtil (147 lượt SceneUtil), sceneId (77), stageModel (82),
   bag (78), roleManager (73), sceneEntry (51), config (47),
   configLv (36), teamModel (29), taskModel (24), taskConfig (22).
   04-engine là miếng lớn nhất cho user/scene.
3. Monitor/popup hiển thị `KVPV_NATIVE.status()`:
   `fingerprint`/`changed` (game update sớm qua hash version.bin),
   `paths` khi có `fallback` (tên mới sau đổi tên), `missing` kéo dài.
   `status()` mặc định peek (rẻ); chỉ gọi `status(true)` khi chủ động
   chẩn đoán — quét đầy đủ khi mọi native missing tốn ~0,2-0,7s trên
   namespace cỡ game.
4. Khi Abigail gửi bundle client mới: chạy
   `node scripts/native-diff.cjs <mới> <cũ> --fail-on-missing` trước
   khi tích hợp bất cứ thứ gì; báo số đường/lượt gãy + ứng viên đổi tên
   đã xếp theo ngữ cảnh cấu trúc.

## Rủi ro / giới hạn đã biết

- Chưa live-verified: mọi resolver mới chỉ pin test synthetic
  native + đổi tên. Cần một vòng live sau tích hợp: status 14/14
  `native`, fingerprint ổn định qua reload thường, `changed` chỉ nổ
  khi resource/path thật sự đổi.
- Fallback quét chạm `.ins`/`.inst` của tối đa 3 ứng viên điểm anchor
  cao nhất mỗi resolver; decoy thiếu anchor bị loại trước khi chạm.
- Đuôi dài 320 đường nhỏ ngoài adapter: diff offline che; mở resolver
  cho từng đường không đáng chi phí bảo trì.
- `status()` peek: resolver mới chưa từng được gọi thì `paths` của nó
  là null dù native còn nguyên ở đường chính — peek có đọc đường chính
  nên `native` vẫn đúng, chỉ fallback path mới cần resolver chạy trước
  hoặc `status(true)`.
