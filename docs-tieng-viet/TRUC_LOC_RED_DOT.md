# Quần Hùng Trục Lộc qua Red-Dot

Handler nằm trong `esm/modules/01-red-dot-module.mjs` và chỉ được dispatch khi red dot `892` đang hoạt động. Chiếm giữ và đào mỏ không có red dot riêng trong client, nên chúng chỉ được xử lý trong cùng lượt dispatch `892`, không tạo tín hiệu red dot mới.

Thứ tự xử lý:

1. Dùng một lượt chiếm giữ còn sẵn để chọn ô trống thuộc phe mình, nếu đã hoàn tất hướng dẫn và state phe/ô đã được tải.
2. Bắt đầu đào ở thành chính/thành phụ của nhân vật nếu server còn thời gian đào, thành có hố trống và hiện không có mỏ đang đào.
3. Vào thành địch đủ điều kiện bằng native `rqEtScene(7401, mapId)` khi còn lượt khiêu chiến.

Mỗi thao tác chờ state server xác nhận trước khi tiếp tục. Nếu timeout hoặc lỗi gửi, handler không gửi lại trên cùng state. Lượt khiêu chiến chỉ dùng khi red dot `892` active; hồi lượt tự nhiên theo timer client, không mua/hồi lượt. Handler không thu hồi mỏ, không dùng hiệu ứng đào đôi, không gọi thao tác nhận thưởng `895/896`, và không điều khiển combat.

## Nhận thưởng miễn phí bổ sung

`01-red-dot-module.mjs` dùng một runner chung cho các red dot đã đối chiếu trực tiếp với client. Mỗi handler chỉ gửi một lượt khi state native báo claimable, so sánh snapshot trước/sau để xác nhận server, khóa cùng state sau 30 giây, và không gọi RPC mua, nạp, xem quảng cáo hay tiêu KNB.

| Red dot | Hệ thống | RPC gốc / opcode | Điều kiện native |
| --- | --- | --- | --- |
| 1052 | Tháp Ma | `reqGetDemonTowerLevelReward(1)` / `TbEW` | `canReceiveRwd === true` |
| 256 | Đăng nhập 7 ngày | `getSeveDayAward(day)` / `TqKP` | ngày đã tới, state `0` |
| 875, 908 | Cây Tiền | `GetTreeCoinLevelReward` / `Trwf`, `FinishTreeCoinTask` / `TmGG` | cấp chưa nhận hoặc task state `1`; không dùng lượt grow có phí |
| 956, 957, 958 | Hoạt động tuần | `signWeekActive`, `getWeekActiveBigReward`, `getWeekActiveReward` / `TMUT`, `TuNU`, `TafP` | dòng thưởng đang mở, mốc tuần state `1` |
| 899 | Tháp Thiên | `c2sGetPoint` / `TuNm` | `taskInfo` state `1` trong sự kiện 147 |
| 1492 | Lật Thẻ | `c_getPassLevelGiftReward` / `TXhU` | `c_getLevelState(level) === 1` |
| 1493 | Parkour | `getParkourLevelReward` / `TzbR` | quà free state `1`; bỏ qua nhánh nạp |
| 258, 410, 523… | Nhiệm vụ điểm sự kiện | `GetFestivalActivityScoreTaskReward` / `Tznq` | task state `1` |
| 320 | Mốc phần thưởng | `getAward` / `Tmee` | node claimable và đủ SVIP nếu node yêu cầu |
| 288–294, 296 | Quà loại hiện tại | `getAward` / `Tqjm` | `taskList[curType][2] === 1`, chưa hết hạn |

Ngoài ra, bốn điểm lệch với client đã được sửa: mọi map scene type `35` dùng tầm đánh gốc thay vì chỉ map 2992; `getAnmlFusions(850)` clear đúng red dot Thần Thú; `getBuildProduceAward([id], rewardItems)` truyền đúng danh sách item cho popup thưởng; `checkEnterScene(2171, false)` bỏ toast khi poll Tiên Tôn.
