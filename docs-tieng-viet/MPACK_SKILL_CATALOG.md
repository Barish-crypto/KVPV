# Catalog skill trong mpack

Nguồn: `client-files-game/configs_yuenan.mpacks` → entry `res` → config `skill` / `skill_id` / `skill_effect`.

Đây là catalog đọc từ file client, không phải config tự tạo. Mục đích: đối chiếu toàn bộ skill chủ động lẫn nội tại. Catalog **không** tự thêm passive/proc vào rotation đánh tay.

## Chỗ cần đọc khi thêm skill

| Config | Key trong mpack | Số bản ghi | Vai trò |
| --- | --- | ---: | --- |
| `skill` | `713dd4d0b2e842c08da62ddeec872331` | 4,172 | định nghĩa row skill: tên, type, cooldown, damage, effect, variety; 7701-7712 là Thần Thú |
| `skill_id` | `d38d4c395846ba5367acc27e08bc248d` | 35,903 | whitelist cfgId theo từng level; `getCfgById()` trả null nếu cfgId không nằm ở đây |
| `skill_effect` | `1df88ce5de6a23abe79eddfd35dbc818` | 662 | row hiệu ứng/animation phía client |
| `fuwa_inmmortal_skill` | `bf019fc079e29164c3a222231e6ea8d0` | 50 | Tiên KỹPhúc Oa: 4 skill đồng hành, KHÔNG phải Tuyệt Học người chơi |

Client đọc bằng `getCfg('skill')`, sort theo `cfgId / 10000` rồi `maxLevel` ở cột 3. `skill_id` chỉ là whitelist ID; nó không chứa tên hay damage.

## Ý nghĩa cột trong `skill`

| Cột | Ý nghĩa |
| --- | --- |
| `0` | `cfgId` |
| `1` | `skillId` |
| `2` | `name` |
| `3` | `maxLevel` |
| `4` | `type` |
| `5` | `action` |
| `6` | `cooldownMs` |
| `7` | `damageMultiplier` |
| `8` | `effects` |
| `9` | `description` |
| `10` | `icon` |
| `11` | `fightPowerFormula` |
| `12` | `flag12` |
| `13` | `variety` |
| `14` | `callSkills` |
| `15` | `flag15` |
| `16` | `flag16` |
| `17` | `flag17` |
| `18` | `flag18` |
| `19` | `restriction` |

## Tổng hợp

- Tổng row skill: **4,172**
- Skill ID duy nhất: **1,278**
- Whitelist `skill_id`: **35,903** cfgId, trong đó 31,731 cfgId level không nằm riêng trong bảng `skill` (client tự map level về row gốc).
- `skill_effect`: **662** cfgId.
- Cặp nội tại → skill con kiểu `-Chủ Động`: **36** row-level, gồm 14 skill cha và 14 skill con.
- Ứng viên đánh tay (type 0/1, variety không phải 2/3, không phải proc child): **489** skill ID. Đây chỉ là bộ lọc sơ bộ, không phải danh sách tự bật trong runtime.
- Skill Thần Thú (`7701-7712`): **12** ID. Chủ động vẫn nằm trong active roster; nội tại/support nằm ngoài danh sách đánh tay.

### Theo type

| type | Nhóm | Row | Skill ID |
| ---: | --- | ---: | ---: |
| 0 | Đánh thường / basic | 185 | 183 |
| 1 | Chủ động / active | 915 | 352 |
| 2 | Nội tại hiệu ứng | 2,513 | 555 |
| 3 | Hồi phục / hỗ trợ | 8 | 3 |
| 4 | Nội tại thuần | 551 | 186 |

### Theo variety

| variety | Row | Ghi chú |
| ---: | ---: | --- |
| 0 | 3,914 | mặc định |
| 1 | 139 | skill thiên phú / đặc thù |
| 2 | 33 | skill con `-Chủ Động` do nội tại kích hoạt |
| 3 | 29 | skill đặc thù khác; bộ lọc combo hiện tại cũng loại |
| 4 | 33 | skillBOSS/event |
| 5 | 24 | skill đặc thù |

## Cặp nội tại → skill con

Mọi hàng có effect `[62, <cfgId>]` đều được liệt kê. Đây là nhóm skill con cần đếm riêng nếu muốn quan sát proc; không nên đưa vào combo đánh tay.

| Skill cha | Cfg cha | Skill con | Cfg con | Level | type con | variety | CD | Damage |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 3011 Thiên Tru Địa Diệt Lv1 | 30110001 | 3012 Thiên Tru Địa Diệt Lv1-Chủ Động | 30120001 | 1 | 1 | 2 | 0 | 2.7 |
| 3011 Thiên Tru Địa Diệt Lv2 | 30110002 | 3012 Thiên Tru Địa Diệt Lv2-Chủ Động | 30120002 | 2 | 1 | 2 | 0 | 3.4 |
| 3011 Thiên Tru Địa Diệt Lv3 | 30110003 | 3012 Thiên Tru Địa Diệt Lv3-Chủ Động | 30120003 | 3 | 1 | 2 | 0 | 3.8 |
| 3021 Bát Hoang Phá Thế Lv1 | 30210001 | 3022 Bát Hoang Phá Thế Lv1-Chủ Động | 30220001 | 1 | 1 | 2 | 0 | 2.65 |
| 3021 Bát Hoang Phá Thế Lv2 | 30210002 | 3022 Bát Hoang Phá Thế Lv2-Chủ Động | 30220002 | 2 | 1 | 2 | 0 | 3.35 |
| 3021 Bát Hoang Phá Thế Lv3 | 30210003 | 3022 Bát Hoang Phá Thế Lv3-Chủ Động | 30220003 | 3 | 1 | 2 | 0 | 3.75 |
| 3031 Xá Mệnh Nhất Kích Lv1 | 30310001 | 3032 Xá Mệnh Nhất Kích Lv1-Chủ Động | 30320001 | 1 | 1 | 2 | 0 | 2.6 |
| 3031 Xá Mệnh Nhất Kích Lv2 | 30310002 | 3032 Xá Mệnh Nhất Kích Lv2-Chủ Động | 30320002 | 2 | 1 | 2 | 0 | 3.3 |
| 3031 Xá Mệnh Nhất Kích Lv3 | 30310003 | 3032 Xá Mệnh Nhất Kích Lv3-Chủ Động | 30320003 | 3 | 1 | 2 | 0 | 3.7 |
| 3201 Trường Hồng-Thần Quyền | 32010001 | 3202 Bắc Đấu Thần Quyền Chủ Động | 32020001 | 1 | 2 | 0 | 0 | 2.3 |
| 3221 Thần Chiếu-Thiên Ma | 32210001 | 3222 Hoành Tảo Thiên Ma Chủ Động | 32220001 | 1 | 1 | 0 | 0 | 0.85 |
| 3261 Võ Thần-Lâm Thế | 32610001 | 3262 Võ Thần Lâm Thế Chủ Động | 32620001 | 1 | 1 | 0 | 0 | 3.6 |
| 3381 Ngũ Độc Xích Diệm Lv1 | 33810001 | 3382 Ngũ Độc Xích Diệm Lv1-Chủ Động | 33820001 | 1 | 1 | 2 | 0 | 1 |
| 3381 Ngũ Độc Xích Diệm Lv2 | 33810002 | 3382 Ngũ Độc Xích Diệm Lv2-Chủ Động | 33820002 | 2 | 1 | 2 | 0 | 1 |
| 3381 Ngũ Độc Xích Diệm Lv3 | 33810003 | 3382 Ngũ Độc Xích Diệm Lv3-Chủ Động | 33820003 | 3 | 1 | 2 | 0 | 1 |
| 3391 Thần Tông Thất Sát Lv1 | 33910001 | 3392 Thần Tông Thất Sát Lv1-Chủ Động | 33920001 | 1 | 1 | 2 | 0 | 2.75 |
| 3391 Thần Tông Thất Sát Lv2 | 33910002 | 3392 Thần Tông Thất Sát Lv2-Chủ Động | 33920002 | 2 | 1 | 2 | 0 | 3.35 |
| 3391 Thần Tông Thất Sát Lv3 | 33910003 | 3392 Thần Tông Thất Sát Lv3-Chủ Động | 33920003 | 3 | 1 | 2 | 0 | 4 |
| 3401 Thần Quỷ Dạ Khốc Lv1 | 34010001 | 3402 Thần Quỷ Dạ Khốc Lv1-Chủ Động | 34020001 | 1 | 1 | 2 | 0 | 2.65 |
| 3401 Thần Quỷ Dạ Khốc Lv2 | 34010002 | 3402 Thần Quỷ Dạ Khốc Lv2-Chủ Động | 34020002 | 2 | 1 | 2 | 0 | 3.25 |
| 3401 Thần Quỷ Dạ Khốc Lv3 | 34010003 | 3402 Thần Quỷ Dạ Khốc Lv3-Chủ Động | 34020003 | 3 | 1 | 2 | 0 | 3.8 |
| 3411 Hồi Phong Lạc Nhạn Lv1 | 34110001 | 3412 Hồi Phong Lạc Nhạn Lv1-Chủ Động | 34120001 | 1 | 1 | 2 | 0 | 2.5 |
| 3411 Hồi Phong Lạc Nhạn Lv2 | 34110002 | 3412 Hồi Phong Lạc Nhạn Lv2-Chủ Động | 34120002 | 2 | 1 | 2 | 0 | 3 |
| 3411 Hồi Phong Lạc Nhạn Lv3 | 34110003 | 3412 Hồi Phong Lạc Nhạn Lv3-Chủ Động | 34120003 | 3 | 1 | 2 | 0 | 3.55 |
| 3421 Vô Ngấn Kiếm Ý Lv1 | 34210001 | 3422 Vô Ngấn Kiếm Ý Lv1-Chủ Động | 34220001 | 1 | 1 | 2 | 0 | 2.5 |
| 3421 Vô Ngấn Kiếm Ý Lv2 | 34210002 | 3422 Vô Ngấn Kiếm Ý Lv2-Chủ Động | 34220002 | 2 | 1 | 2 | 0 | 3 |
| 3421 Vô Ngấn Kiếm Ý Lv3 | 34210003 | 3422 Vô Ngấn Kiếm Ý Lv3-Chủ Động | 34220003 | 3 | 1 | 2 | 0 | 3.55 |
| 3461 Ngũ Vận Chiêu Hoa Lv1 | 34610001 | 3462 Ngũ Vận Chiêu Hoa Lv1-Chủ Động | 34620001 | 1 | 1 | 2 | 40000 | 0.5 |
| 3461 Ngũ Vận Chiêu Hoa Lv2 | 34610002 | 3462 Ngũ Vận Chiêu Hoa Lv2-Chủ Động | 34620002 | 2 | 1 | 2 | 35000 | 0.55 |
| 3461 Ngũ Vận Chiêu Hoa Lv3 | 34610003 | 3462 Ngũ Vận Chiêu Hoa Lv3-Chủ Động | 34620003 | 3 | 1 | 2 | 30000 | 0.6 |
| 3471 Thiên Ma Giáng Thế Lv1 | 34710001 | 3472 Thiên Ma Giáng Thế Lv1-Chủ Động | 34720001 | 1 | 1 | 2 | 0 | 0 |
| 3471 Thiên Ma Giáng Thế Lv2 | 34710002 | 3472 Thiên Ma Giáng Thế Lv2-Chủ Động | 34720002 | 2 | 1 | 2 | 0 | 0 |
| 3471 Thiên Ma Giáng Thế Lv3 | 34710003 | 3472 Thiên Ma Giáng Thế Lv3-Chủ Động | 34720003 | 3 | 1 | 2 | 0 | 0 |
| 3481 Thiên Ma Hộ Chủ Lv1 | 34810001 | 3482 Thiên Ma Hộ Chủ Lv1-Chủ Động | 34820001 | 1 | 1 | 2 | 0 | 1.5 |
| 3481 Thiên Ma Hộ Chủ Lv2 | 34810002 | 3482 Thiên Ma Hộ Chủ Lv2-Chủ Động | 34820002 | 2 | 1 | 2 | 0 | 2.1 |
| 3481 Thiên Ma Hộ Chủ Lv3 | 34810003 | 3482 Thiên Ma Hộ Chủ Lv3-Chủ Động | 34820003 | 3 | 1 | 2 | 0 | 2.8 |

## File dữ liệu

- `mpack-skill-catalog.json`: toàn bộ row, kèm raw array và các field suy ra.
- `mpack-skill-ids.json`: mảng ID theo nhóm để đối chiếu/profile.
- `../esm/data/skill-catalog.generated.mjs`: constant tĩnh runtime cho rotation mở rộng.
- `../esm/data/skill-catalog-api.mjs`: API dùng chung (`KVPV_SKILL_CATALOG`) được cài sớm qua `../esm/api.mjs`; đã áp dụng cho sweep PvE và mọi controller PvP.

Tạo lại bằng `python scripts/export-skill-catalog.py` (cần `msgpack` cho Python).
