# Tích hợp native adapter (làn 16 chuẩn bị, làn chính quyết)

> **Snapshot lịch sử (2026-12-20):** tham chiếu `04-engine` và số liệu làn cũ chỉ có giá trị lịch sử; kiến trúc hiện hành xem `AGENTS.md` + `esm/manifest.json`.

Trạng thái đo 2026-12-20 trên branch `lane16-update` (vòng 43):
adapter `esm/modules/00-native-adapter.mjs` có **303 resolver** tự
thích nghi + selectorRows + status/fingerprint. Độ phủ theo lượt gọi
đường chính: **3051/3097 = 98,5%** (303 đường; manifest 334 đường /
3097 lượt). Bundle client hiện tại: VERDICT OK — 0/334 đường gãy,
23/23 anchor sống, mất 0 opcode/event/panel contract
(`scripts/native-diff.cjs`). Fuzz đổi tên đồng loạt 20 segment trên
bundle thật (vòng 40, độ phủ 97,8%): verdict phân loại 197 đường
gãy có resolver che / 33 không resolver (vòng 29: 120/107), ứng
viên đổi tên top1 14/20 trên tập khó hơn (pingZhi trùng, _Cht
trùng hai đường). Anchor resolver đào từ prototype class trong
bundle client + anchor đọc được cho namespace (_cm/_Ic/xf/iB/Q9/
zw/W8t). `native-diff --aux <file>` kiểm tra 6 anchor Laya của
bundle phụ (đủ 6/6 trên bundle thật).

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
   `status()` mặc định peek (rẻ, ~0,7ms/lần); chỉ gọi `status(true)`
   khi chủ động chẩn đoán — quét đầy đủ khi mọi native missing +
   decoy tốn ~536ms trên namespace cỡ game (đo vòng 27, 113 resolver).
4. Khi Abigail gửi bundle client mới: chạy
   `node scripts/native-diff.cjs <mới> <cũ> --fail-on-missing` trước
   khi tích hợp bất cứ thứ gì. Dòng đầu là verdict một dòng
   (OK/WARN/BROKEN + lý do + ứng viên đổi tên hạng nhất cho đường
   không resolver); đường gãy đã có resolver che chỉ warn kèm tên
   resolver. Manifest lệch scan thật cũng warn.

## Rủi ro / giới hạn đã biết

- Chưa live-verified: mọi resolver mới chỉ pin test synthetic
  native + đổi tên. Cần một vòng live sau tích hợp: status 303/303
  `native`, fingerprint ổn định qua reload thường, `changed` chỉ nổ
  khi resource/path thật sự đổi.
- Fallback quét chạm `.ins`/`.inst` của tối đa 3 ứng viên điểm anchor
  cao nhất mỗi resolver; decoy thiếu anchor bị loại trước khi chạm.
- Đuôi còn lại 31 đường/46 lượt ngoài adapter: namespace/panel
  class/anchor generic-trùng-rỗng (_HZ/_RZ/_GZ/_FZ pingZhi,
  _kRn/_yeh rỗng); diff offline che, mở thêm lợi ích biên thấp.
- `status()` peek: resolver mới chưa từng được gọi thì `paths` của nó
  là null dù native còn nguyên ở đường chính — peek có đọc đường chính
  nên `native` vẫn đúng, chỉ fallback path mới cần resolver chạy trước
  hoặc `status(true)`.

## Tổng kết làn 16 (vòng 46)

- 306 resolver, độ phủ 98,7% (3062/3103 lượt, 306/334 đường).
- Đuôi 28 đường/41 lượt chưa phủ, phân loại: anchor rỗng
  (_tQ._kRn, _j6._yeh, _rnt._GDn, _LJ._eBi/_fBi, _Ytt._yti),
  prototype trùng (_HZ/_RZ/_GZ/_FZ pingZhi, _JZ equipIds,
  _iSn pingZhi), panel class generic (_ze._rui, _We._p9i,
  _CP._K1i._E1i), namespace không anchor đọc được
  (_$qt, _sst, _T3), đường sâu trùng segment (_n1._sst._Cht).
  Mở thêm các đường này rủi ro decoy lẫn nhau cao hơn lợi ích;
  diff offline + verdict che.
- status() peek không kích hoạt quét mới ở 306 resolver (pin
  test vòng 46); status(true) chỉ khi chẩn đoán chủ động.
- Chưa live-verified toàn bộ; tích hợp xong cần vòng live xác
  nhận status 306/306 native.
- Vòng 57 rà đuôi 28 đường với file aux (Laya/libs/ThinkingData/
  GTM): 23 segment đuôi kiểm tra đều 0 lần xuất hiện trong mọi
  file aux — không có anchor phụ để tách thêm, kết luận vòng 47
  đứng vững bằng số liệu.

## Cập nhật vòng 49–59

- Opcode presence dạng literal có ngoặc (chống dương tính giả
  substring); event/panel id trong số dài hơn/hex không tính.
- Discover tier3 root nhỏ + sắp theo số key: đổi tên
  root+mid+leaf đồng thời vẫn giải được, kể cả 12 root decoy.
- Verdict broken khi: mất anchor/bare từng sống, mất >=3
  event/panel từng sống, mất opcode, đường không resolver gãy.
- Fingerprint ổn định/changed qua hot-reload đã pin; selectorRows
  fallback ưu tiên mảng nhiều row (chống decoy 1 phần tử).
- Trạng thái: 306 resolver, 98,7%, test 640/640, chưa
  live-verified, khoan push.

## Cập nhật vòng 60–69

- Manifest lệch kèm độ lớn; aux mất >=3/6 anchor Laya = broken;
  coveredBroken kèm lượt; verdict reasons khử trùng lặp.
- Scan contract mở rộng: opcode backtick, event/panel id hex,
  bare contracts thêm prop sau .ins/.inst
  (_huanhuaActId/_mgcSelId/_curLv); optional chaining chuẩn hoá
  về đường chấm đã pin.
- Trạng thái: 306 resolver, 98,7%, test 647/647, bundle thật
  VERDICT OK, chưa live-verified, khoan push.

## Cập nhật vòng 70–79

- ANCHORS 26 (thêm getCfgById/openPanelByPanelId/getStageById),
  bare 6; auxCheck pin đúng 6 anchor Laya.
- Contract presence nhận opcode backtick + id hex; indexBundle
  bắt prop nháy đơn/backtick, freq đếm quoted, bare/anchor/cooccur
  đếm theo biên định danh [\w$].
- Trạng thái: 306 resolver, 98,7%, test 654/654, bundle thật
  VERDICT OK, chưa live-verified, khoan push.

## Cập nhật vòng 80–89

- countLit/anchorWindows/affinity theo biên định danh; fuzz đột
  biến anchor+opcode+panel verdict broken; driftScore tổng hợp
  in ở CLI (bundle thật 0).
- COVERED mở namespace cha + lá cùng mid: độ phủ 98,7% →
  99,36% (319/334 đường, 3083/3103 lượt); đuôi còn 15 đường/
  20 lượt đã pin.
- Trạng thái: test 661/661, bundle thật VERDICT OK, chưa
  live-verified, khoan push (làn chính tự push bản test xanh).

## Cập nhật vòng 90–99

- Fuzz đuôi 15 đường + drift tăng dần; driftLevel
  none/minor/major/critical in ở CLI.
- BARE_CONTRACTS 11 (thêm _curExp/_mtItemID/_curtimes/_bollZD/
  _curprogress); TAIL_REASONS phân loại đủ 15 đường đuôi cố ý bỏ.
- Trạng thái: 319/334 đường covered, 99,36%, test 667/667,
  bundle thật VERDICT OK driftScore=0 (none), chưa
  live-verified, khoan push (làn chính tự push bản test xanh).

## Cập nhật vòng 100–109

- Sensitivity đủ anchor/bare/opcode/event/panel; manifestCheck
  kiểm chéo từng topHook + files tồn tại/chứa segment lá.
- Report topHooks kèm covered theo resolver.
- Trạng thái: 319/334 đường covered, 99,36%, test 674/674,
  bundle thật VERDICT OK, chưa live-verified, khoan push.

## Cập nhật vòng 110–119

- TAIL_RISK/ANCHOR_GROUPS/TAIL_EVIDENCE (không chấp kiến: đào
  lại pingZhi, decoy cao nên chưa mở resolver).
- auxCheck sensitivity, driftLevelOf pin biên.
- Trạng thái: 319/334 đường covered, 99,36%, test 681/681,
  chưa live-verified, khoan push.

## Cập nhật vòng 120–129

- Phân bố root/độ sâu/refs/segment/mid namespace pin test;
  rủi ro tập trung _Ba._rJ._O$ 375 lượt, top10 38,7%.
- Trạng thái: 319/334 đường covered, 99,36%, test 690/690,
  chưa live-verified, khoan push.

## Cập nhật vòng 130–139

- Segment/contract/anchor frequency pin test; ANCHOR_FREQ
  bundle chuẩn, window_WinMgr hiếm nhất 1 lần.
- Trạng thái: 319/334 đường covered, 99,36%, test 699/699,
  chưa live-verified, khoan push.

## Cập nhật vòng 140–149

- plannerReadiness/plannerDriftWarning cho planner làn 21 live.
- BARE_FREQ/ANCHOR_FREQ bundle chuẩn; aux file phân biệt Laya.
- Trạng thái: test 708/708, chưa live-verified, khoan push.

## Cập nhật vòng 150–159

- Tình huống anchor/bare/tail/manifest/signature/RPC pin test.
- Trạng thái: test 717/717, chưa live-verified, khoan push.

## Cập nhật vòng 160–169

- Tình huống config/aux/drift/planner/tail/Laya timer pin test.
- Trạng thái: test 726/726, chưa live-verified, khoan push.

## Cập nhật vòng 170–179

- Manifest/topHooks/unknown_scene pin test.
- Trạng thái: test 735/735, chưa live-verified, khoan push.

## Cập nhật vòng 180–189

- Anchor scene/user/panel pin test.
- Trạng thái: test 744/744, chưa live-verified, khoan push.

## Cập nhật vòng 190–199

- Anchor/bare/aux/covered/tail unique pin test.
- Trạng thái: test 753/753, chưa live-verified, khoan push.

## Cập nhật vòng 200–209

- Disjoint/subset/aux pin test.
- Trạng thái: test 762/762, chưa live-verified, khoan push.

## Cập nhật vòng 210–219

- Aux/bare/anchor naming pin test.
- Trạng thái: test 771/771, chưa live-verified, khoan push.

## Cập nhật vòng 220–229

- Values/roots pin test.
- Trạng thái: test 780/780, chưa live-verified, khoan push.

## Cập nhật vòng 230–239

- Resolver/identifier pin test.
- Trạng thái: test 789/789, chưa live-verified, khoan push.

## Cập nhật vòng 240–249

- Identifier/length pin test.
- Trạng thái: test 798/798, chưa live-verified, khoan push.

## Cập nhật vòng 250–259

- Endpoint/export pin test.
- Trạng thái: test 807/807, chưa live-verified, khoan push.

## Cập nhật vòng 260–269

- Export naming pin test.
- Trạng thái: test 816/816, chưa live-verified, khoan push.

## Cập nhật vòng 270–279

- Arity pin test.
- Trạng thái: test 825/825, chưa live-verified, khoan push.

## Cập nhật vòng 280–289

- Tên/kích thước dữ liệu pin test.
- Trạng thái: test 834/834, chưa live-verified, khoan push.

## Cập nhật vòng 290–299

- Tổng phần tử dữ liệu pin test.
- Trạng thái: test 843/843, chưa live-verified, khoan push.

## Cập nhật vòng 300–309

- Tỉ lệ dữ liệu pin test.
- Trạng thái: test 852/852, chưa live-verified, khoan push.
