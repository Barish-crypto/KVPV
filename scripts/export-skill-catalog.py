#!/usr/bin/env python3
"""Export the complete skill catalog from configs_yuenan.mpacks.

Read-only against the game client files. Outputs:
  docs-tieng-viet/mpack-skill-catalog.json  - every skill row with derived fields
  docs-tieng-viet/mpack-skill-ids.json      - flat ID maps for automation/profile use
  docs-tieng-viet/MPACK_SKILL_CATALOG.md    - Vietnamese summary and proc table
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

import msgpack

CONFIG_NAMES = ("skill", "skill_id", "skill_effect", "fuwa_inmmortal_skill")
SKILL_KEY = hashlib.md5(b"skill").hexdigest()
FUWA_CONFIG_NAME = "fuwa_inmmortal_skill"
# Verified in the checked-in client `skill` config: the 77xx block is the
# Thần Thú (divine beast) skill family, not ordinary Tuyệt Học.
THAN_THU_SKILL_IDS = tuple(range(7701, 7713))
THAN_THU_EXPECTED_NAMES = {
    7701: "Pháo Hồng Võ",
    7702: "Thần Thú Nộ Hống",
    7703: "Vô Hạn Hồi Thiên Thuật",
    7708: "Thí Thần Lực",
}

COLUMN_MAP = [
    "cfgId",
    "skillId",
    "name",
    "maxLevel",
    "type",
    "action",
    "cooldownMs",
    "damageMultiplier",
    "effects",
    "description",
    "icon",
    "fightPowerFormula",
    "flag12",
    "variety",
    "callSkills",
    "flag15",
    "flag16",
    "flag17",
    "flag18",
    "restriction",
]

TYPE_CLASS = {
    0: "basic",
    1: "active",
    2: "passive_effect",
    3: "support",
    4: "passive",
}

TYPE_LABEL_VI = {
    "basic": "Đánh thường / basic",
    "active": "Chủ động / active",
    "passive_effect": "Nội tại hiệu ứng",
    "support": "Hồi phục / hỗ trợ",
    "passive": "Nội tại thuần",
    "unknown": "Khác / chưa phân loại",
}


def md5_hex(value: str) -> str:
    return hashlib.md5(value.encode("utf-8")).hexdigest()


def write_text_lf(path: Path, content: str) -> None:
    """Write LF-only files even when Python opens text files in CRLF mode."""
    with path.open("wb") as handle:
        handle.write(content.replace("\r\n", "\n").encode("utf-8"))


def load_configs(mpack_path: Path):
    with zipfile.ZipFile(mpack_path) as archive:
        payload = archive.read("res")
    top = msgpack.unpackb(payload, raw=False, strict_map_key=False)
    configs = {}
    for name in CONFIG_NAMES:
        key = md5_hex(name)
        if key not in top:
            raise KeyError(f"missing config {name!r} ({key})")
        configs[name] = msgpack.unpackb(top[key], raw=False, strict_map_key=False)
    return top, configs


def normalize_whitelist(rows):
    by_skill = defaultdict(set)
    cfg_ids = set()
    for row in rows:
        cfg_id = int(row[0] if isinstance(row, (list, tuple)) else row)
        cfg_ids.add(cfg_id)
        by_skill[cfg_id // 10000].add(cfg_id % 10000)
    return cfg_ids, {skill_id: sorted(levels) for skill_id, levels in by_skill.items()}


def build_level_ranges(rows):
    grouped = defaultdict(list)
    for row in rows:
        grouped[int(row[1])].append(row)

    ranges = {}
    for skill_id, skill_rows in grouped.items():
        previous = 0
        for row in sorted(skill_rows, key=lambda item: (int(item[3]), int(item[0]))):
            end = int(row[3])
            start = previous + 1
            if end < start:
                start = max(1, int(row[0]) % 10000)
                end = max(end, start)
            ranges[int(row[0])] = (start, end)
            previous = max(previous, end)
    return ranges


def build_proc_links(rows):
    by_cfg = {int(row[0]): row for row in rows}
    pairs = []
    parent_by_child = {}
    children_by_parent = defaultdict(list)

    for row in rows:
        effects = row[8] if isinstance(row[8], list) else []
        if len(effects) < 2 or str(effects[0]) != "62":
            continue
        try:
            child_cfg = int(effects[1])
        except (TypeError, ValueError):
            continue
        child = by_cfg.get(child_cfg)
        pair = {
            "parentCfgId": int(row[0]),
            "parentSkillId": int(row[1]),
            "parentName": row[2],
            "parentLevel": int(row[3]),
            "parentType": int(row[4]),
            "parentVariety": int(row[13]),
            "childCfgId": child_cfg,
            "childSkillId": int(child[1]) if child else None,
            "childName": child[2] if child else None,
            "childLevel": int(child[3]) if child else None,
            "childType": int(child[4]) if child else None,
            "childVariety": int(child[13]) if child else None,
            "childCooldownMs": child[6] if child else None,
            "childDamageMultiplier": child[7] if child else None,
            "missingChildConfig": child is None,
        }
        pairs.append(pair)
        parent_by_child[child_cfg] = int(row[0])
        children_by_parent[int(row[0])].append(child_cfg)

    pairs.sort(key=lambda item: (item["parentCfgId"], item["childCfgId"]))
    return pairs, parent_by_child, children_by_parent


def fuwa_immortal_skill_ids(configs) -> list[int]:
    """IDs Tiên Kỹ Phúc Oa lấy từ config `fuwa_inmmortal_skill` của client."""
    rows = configs[FUWA_CONFIG_NAME]
    cfg_ids = set()
    for row in rows:
        requirements = row[1] if len(row) > 1 and isinstance(row[1], list) else []
        for requirement in requirements:
            if isinstance(requirement, (list, tuple)) and len(requirement) >= 1:
                cfg_ids.add(int(requirement[0]))
    return sorted({cfg_id // 10000 for cfg_id in cfg_ids})


def build_catalog(mpack_path: Path):
    top, configs = load_configs(mpack_path)
    skill_rows = configs["skill"]
    fuwa_ids = set(fuwa_immortal_skill_ids(configs))
    whitelist_cfg_ids, whitelist_levels = normalize_whitelist(configs["skill_id"])
    level_ranges = build_level_ranges(skill_rows)
    proc_pairs, parent_by_child, children_by_parent = build_proc_links(skill_rows)

    skill_effect_by_cfg = {}
    for row in configs["skill_effect"]:
        key = row[0] if isinstance(row, (list, tuple)) else row
        skill_effect_by_cfg[str(key)] = row
        skill_effect_by_cfg[int(key)] = row

    proc_parent_skill_ids = sorted({item["parentSkillId"] for item in proc_pairs})
    proc_child_skill_ids = sorted(
        {item["childSkillId"] for item in proc_pairs if item["childSkillId"] is not None}
    )
    proc_child_cfg_ids = set(parent_by_child)

    catalog_rows = []
    for raw in skill_rows:
        cfg_id = int(raw[0])
        skill_id = int(raw[1])
        name = raw[2]
        skill_type = int(raw[4])
        variety = int(raw[13])
        start, end = level_ranges[cfg_id]
        levels = [level for level in whitelist_levels.get(skill_id, []) if start <= level <= end]
        is_proc_child = cfg_id in proc_child_cfg_ids
        is_proc_parent = cfg_id in children_by_parent
        has_proc_marker = "Chủ Động" in name
        type_class = TYPE_CLASS.get(skill_type, "unknown")

        catalog_rows.append(
            {
                "cfgId": cfg_id,
                "skillId": skill_id,
                "name": name,
                "levelRange": [start, end],
                "maxLevel": int(raw[3]),
                "type": skill_type,
                "typeClass": type_class,
                "typeLabelVi": TYPE_LABEL_VI.get(type_class, TYPE_LABEL_VI["unknown"]),
                "action": raw[5],
                "cooldownMs": raw[6],
                "damageMultiplier": raw[7],
                "effects": raw[8],
                "description": raw[9],
                "icon": raw[10],
                "fightPowerFormula": raw[11],
                "variety": variety,
                "callSkills": raw[14],
                "restriction": raw[19],
                "whitelistLevels": levels,
                "hasSkillEffect": str(cfg_id) in skill_effect_by_cfg,
                "isProcParent": is_proc_parent,
                "isProcChild": is_proc_child,
                "procParentCfgId": parent_by_child.get(cfg_id),
                "procChildCfgIds": children_by_parent.get(cfg_id, []),
                "owner": "phuc_oa" if skill_id in fuwa_ids else ("than_thu" if skill_id in THAN_THU_SKILL_IDS else "player"),
                "manualComboCandidate": (
                    skill_type in (0, 1)
                    and skill_id not in fuwa_ids
                    and variety not in (2, 3)
                    and not is_proc_child
                    and not has_proc_marker
                ),
                "raw": list(raw),
            }
        )

    catalog_rows.sort(key=lambda item: (item["skillId"], item["levelRange"][0], item["cfgId"]))

    for skill_id, expected_name in THAN_THU_EXPECTED_NAMES.items():
        if not any(row["skillId"] == skill_id and row["name"] == expected_name for row in catalog_rows):
            raise ValueError(f"Thần Thú skill {skill_id} no longer matches client name {expected_name!r}")

    by_type = Counter(row["type"] for row in catalog_rows)
    by_type_class = Counter(row["typeClass"] for row in catalog_rows)
    by_variety = Counter(row["variety"] for row in catalog_rows)
    unique_by_type_class = {
        key: sorted({row["skillId"] for row in catalog_rows if row["typeClass"] == key})
        for key in by_type_class
    }
    manual_candidates = sorted(
        {row["skillId"] for row in catalog_rows if row["manualComboCandidate"]}
    )

    source_hash = hashlib.sha256(mpack_path.read_bytes()).hexdigest()[:16]
    catalog = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "source": {
            "archive": str(mpack_path),
            "sourceHash": source_hash,
            "entry": "res",
            "configKeys": {
                name: {"md5": md5_hex(name), "count": len(configs[name])}
                for name in CONFIG_NAMES
            },
            "topLevelConfigCount": len(top),
            "columnMap": {str(index): name for index, name in enumerate(COLUMN_MAP)},
            "notes": [
                "client doc _Sa.getCfg('skill') lay mang hang skill; getCfgById() chi nhan cfgId co trong skill_id.",
                "cot [3] la maxLevel cua row; client map moi level den row tuong ung qua khoang level.",
                "cot [13] la variety; client getSkillVariety() doc truc tiep gia tri nay.",
                "effect [62, <cfgId>] la lien ket noi tai -> skill con kieu Chủ Động.",
            ],
        },
        "summary": {
            "rowCount": len(catalog_rows),
            "uniqueSkillIdCount": len({row["skillId"] for row in catalog_rows}),
            "whitelistCfgIdCount": len(whitelist_cfg_ids),
            "whitelistOnlyCfgIdCount": len(whitelist_cfg_ids - {row["cfgId"] for row in catalog_rows}),
            "skillEffectCount": len({key for key in skill_effect_by_cfg if isinstance(key, str)}),
            "byType": dict(sorted(by_type.items())),
            "byTypeClass": dict(sorted(by_type_class.items())),
            "byVariety": dict(sorted(by_variety.items())),
            "uniqueSkillIdsByTypeClass": unique_by_type_class,
            "procParentSkillIds": proc_parent_skill_ids,
            "procChildSkillIds": proc_child_skill_ids,
            "procPairCount": len(proc_pairs),
            "manualComboCandidateCount": len(manual_candidates),
            "phucOaImmortalSkillIds": sorted(fuwa_ids),
            "thanThuSkillIds": sorted(THAN_THU_SKILL_IDS),
        },
        "procPairs": proc_pairs,
        "rows": catalog_rows,
    }

    id_map = {
        "generatedAt": catalog["generatedAt"],
        "all": sorted({row["skillId"] for row in catalog_rows}),
        "byTypeClass": unique_by_type_class,
        "byVariety": {
            str(variety): sorted(
                {row["skillId"] for row in catalog_rows if row["variety"] == variety}
            )
            for variety in sorted(by_variety)
        },
        "procParents": proc_parent_skill_ids,
        "procChildren": proc_child_skill_ids,
        "manualComboCandidates": manual_candidates,
        "phucOaImmortal": sorted(fuwa_ids),
        "thanThu": sorted(THAN_THU_SKILL_IDS),
        "manualBasic": sorted({
            row["skillId"] for row in catalog_rows
            if row["typeClass"] == "basic" and row["manualComboCandidate"]
        }),
        "manualActive": sorted({
            row["skillId"] for row in catalog_rows
            if row["typeClass"] == "active" and row["manualComboCandidate"]
        }),
    }
    return catalog, id_map


def render_markdown(catalog) -> str:
    summary = catalog["summary"]
    source = catalog["source"]
    lines = [
        "# Catalog skill trong mpack",
        "",
        "Nguồn: `client-files-game/configs_yuenan.mpacks` → entry `res` → "
        "config `skill` / `skill_id` / `skill_effect`.",
        "",
        "Đây là catalog đọc từ file client, không phải config tự tạo. Mục đích: đối chiếu "
        "toàn bộ skill chủ động lẫn nội tại. Catalog **không** tự thêm passive/proc vào rotation đánh tay.",
        "",
        "## Chỗ cần đọc khi thêm skill",
        "",
        "| Config | Key trong mpack | Số bản ghi | Vai trò |",
        "| --- | --- | ---: | --- |",
    ]
    roles = {
        "skill": "định nghĩa row skill: tên, type, cooldown, damage, effect, variety; 7701-7712 là Thần Thú",
        "skill_id": "whitelist cfgId theo từng level; `getCfgById()` trả null nếu cfgId không nằm ở đây",
        "skill_effect": "row hiệu ứng/animation phía client",
        "fuwa_inmmortal_skill": "Tiên KỹPhúc Oa: 4 skill đồng hành, KHÔNG phải Tuyệt Học người chơi",
    }
    for name in CONFIG_NAMES:
        info = source["configKeys"][name]
        lines.append(
            f"| `{name}` | `{info['md5']}` | {info['count']:,} | {roles[name]} |"
        )

    lines += [
        "",
        "Client đọc bằng `getCfg('skill')`, sort theo `cfgId / 10000` rồi `maxLevel` ở cột 3. "
        "`skill_id` chỉ là whitelist ID; nó không chứa tên hay damage.",
        "",
        "## Ý nghĩa cột trong `skill`",
        "",
        "| Cột | Ý nghĩa |",
        "| --- | --- |",
    ]
    for index, name in enumerate(COLUMN_MAP):
        lines.append(f"| `{index}` | `{name}` |")

    lines += [
        "",
        "## Tổng hợp",
        "",
        f"- Tổng row skill: **{summary['rowCount']:,}**",
        f"- Skill ID duy nhất: **{summary['uniqueSkillIdCount']:,}**",
        f"- Whitelist `skill_id`: **{summary['whitelistCfgIdCount']:,}** cfgId, "
        f"trong đó {summary['whitelistOnlyCfgIdCount']:,} cfgId level không nằm riêng trong bảng `skill` "
        "(client tự map level về row gốc).",
        f"- `skill_effect`: **{summary['skillEffectCount']:,}** cfgId.",
        f"- Cặp nội tại → skill con kiểu `-Chủ Động`: **{summary['procPairCount']}** row-level, "
        f"gồm {len(summary['procParentSkillIds'])} skill cha và {len(summary['procChildSkillIds'])} skill con.",
        f"- Ứng viên đánh tay (type 0/1, variety không phải 2/3, không phải proc child): "
        f"**{summary['manualComboCandidateCount']:,}** skill ID. Đây chỉ là bộ lọc sơ bộ, "
        "không phải danh sách tự bật trong runtime.",
        f"- Skill Thần Thú (`7701-7712`): **{len(summary['thanThuSkillIds'])}** ID. "
        "Chủ động vẫn nằm trong active roster; nội tại/support nằm ngoài danh sách đánh tay.",
        "",
        "### Theo type",
        "",
        "| type | Nhóm | Row | Skill ID |",
        "| ---: | --- | ---: | ---: |",
    ]
    for type_value, count in summary["byType"].items():
        key = TYPE_CLASS.get(int(type_value), "unknown")
        ids = summary["uniqueSkillIdsByTypeClass"].get(key, [])
        lines.append(
            f"| {type_value} | {TYPE_LABEL_VI.get(key, key)} | {count:,} | {len(ids):,} |"
        )

    lines += ["", "### Theo variety", "", "| variety | Row | Ghi chú |", "| ---: | ---: | --- |"]
    variety_notes = {
        0: "mặc định",
        1: "skill thiên phú / đặc thù",
        2: "skill con `-Chủ Động` do nội tại kích hoạt",
        3: "skill đặc thù khác; bộ lọc combo hiện tại cũng loại",
        4: "skillBOSS/event",
        5: "skill đặc thù",
    }
    for variety, count in summary["byVariety"].items():
        lines.append(f"| {variety} | {count:,} | {variety_notes.get(int(variety), '—')} |")

    lines += [
        "",
        "## Cặp nội tại → skill con",
        "",
        "Mọi hàng có effect `[62, <cfgId>]` đều được liệt kê. Đây là nhóm skill con cần đếm "
        "riêng nếu muốn quan sát proc; không nên đưa vào combo đánh tay.",
        "",
        "| Skill cha | Cfg cha | Skill con | Cfg con | Level | type con | variety | CD | Damage |",
        "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for pair in catalog["procPairs"]:
        child = "—" if pair["missingChildConfig"] else pair["childSkillId"]
        child_name = pair["childName"] or "thiếu config"
        lines.append(
            f"| {pair['parentSkillId']} {pair['parentName']} | {pair['parentCfgId']} | "
            f"{child} {child_name} | {pair['childCfgId']} | {pair['parentLevel']} | "
            f"{pair['childType'] if pair['childType'] is not None else '—'} | "
            f"{pair['childVariety'] if pair['childVariety'] is not None else '—'} | "
            f"{pair['childCooldownMs'] if pair['childCooldownMs'] is not None else '—'} | "
            f"{pair['childDamageMultiplier'] if pair['childDamageMultiplier'] is not None else '—'} |"
        )

    lines += [
        "",
        "## File dữ liệu",
        "",
        "- `mpack-skill-catalog.json`: toàn bộ row, kèm raw array và các field suy ra.",
        "- `mpack-skill-ids.json`: mảng ID theo nhóm để đối chiếu/profile.",
        "- `../esm/data/skill-catalog.generated.mjs`: constant tĩnh runtime cho rotation mở rộng.",
        "- `../esm/data/skill-catalog-api.mjs`: API dùng chung (`KVPV_SKILL_CATALOG`) được cài sớm qua `../esm/api.mjs`; đã áp dụng cho sweep PvE và mọi controller PvP.",
        "",
        "Tạo lại bằng `python scripts/export-skill-catalog.py` (cần `msgpack` cho Python).",
        "",
    ]
    return "\n".join(lines)


def build_runtime_module(catalog) -> str:
    rows = catalog["rows"]
    basic_ids = sorted({row["skillId"] for row in rows if row["typeClass"] == "basic" and row["manualComboCandidate"]})
    active_ids = sorted({row["skillId"] for row in rows if row["typeClass"] == "active" and row["manualComboCandidate"]})
    all_ids = sorted({row["skillId"] for row in rows})
    proc_parent_ids = sorted(catalog["summary"]["procParentSkillIds"])
    proc_child_ids = sorted(catalog["summary"]["procChildSkillIds"])
    phuc_oa_ids = sorted(catalog["summary"]["phucOaImmortalSkillIds"])
    than_thu_ids = sorted(catalog["summary"]["thanThuSkillIds"])
    excluded_ids = sorted(set(all_ids) - set(basic_ids) - set(active_ids))

    damage = {}
    for row in rows:
        value = row["damageMultiplier"]
        if not row["manualComboCandidate"] or not isinstance(value, (int, float)) or value <= 0:
            continue
        skill_id = row["skillId"]
        damage[skill_id] = max(damage.get(skill_id, 0), float(value))

    # 8001-8032 audit from configs_yuenan.mpacks skill rows:
    # - player 0ms basics: 8001-8005 + 8007-8009 (names contain "nhân vật")
    # - boss 0ms basics:  8016-8020 (names contain "BOSS"), never in player rotation
    # - 8006 is a 10000ms jump; 8010-8015 are monster/pet/siege rows with real cooldowns
    # - 8021-8028 are type-1 active boss skills with real cooldowns; 8029-8032 absent
    audit_ids = range(8001, 8033)
    zero_ms_basic = sorted({
        row["skillId"] for row in rows
        if row["skillId"] in audit_ids and row["typeClass"] == "basic" and row["manualComboCandidate"]
        and not (row.get("cooldownMs") or 0) and not (row.get("variety") or 0)
    })
    player_zero_ms_basic = sorted({
        skill_id for skill_id in zero_ms_basic
        for row in rows if row["skillId"] == skill_id and "nhân vật" in str(row.get("name") or "").lower()
    })
    boss_zero_ms_basic = sorted(set(zero_ms_basic) - set(player_zero_ms_basic))
    nonzero_basic = sorted({
        row["skillId"] for row in rows
        if row["skillId"] in audit_ids and row["typeClass"] == "basic" and row["manualComboCandidate"] and (row.get("cooldownMs") or 0) > 0
    })
    boss_active = sorted({
        row["skillId"] for row in rows
        if row["skillId"] in audit_ids and row["typeClass"] == "active" and row["manualComboCandidate"] and "BOSS" in str(row.get("name") or "").upper()
    })
    default_basic = [
        skill_id for skill_id in [8005, 8007, 8008, 8009, 8004, 8002, 8003, 8001, 8006]
        if skill_id in basic_ids
    ]
    default_active = [skill_id for skill_id in [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001] if skill_id in active_ids]
    damage_order = lambda ids: sorted(ids, key=lambda skill_id: (-damage.get(skill_id, 0), skill_id))
    basic_order = default_basic + damage_order([skill_id for skill_id in basic_ids if skill_id not in default_basic])
    active_order = default_active + damage_order([skill_id for skill_id in active_ids if skill_id not in default_active])

    meta = {
        "sourceHash": catalog["source"]["sourceHash"],
        "rowCount": catalog["summary"]["rowCount"],
        "basicCount": len(basic_ids),
        "activeCount": len(active_ids),
        "excludedCount": len(excluded_ids),
        "phucOaImmortalCount": len(phuc_oa_ids),
        "thanThuCount": len(than_thu_ids),
    }
    proc_pairs = [
        [item["parentSkillId"], item["childSkillId"]]
        for item in catalog["procPairs"]
        if item["childSkillId"] is not None
    ]
    lines = [
        "/* GENERATED from configs_yuenan.mpacks by scripts/export-skill-catalog.py. Do not edit by hand. */",
        f"export const SKILL_CATALOG_META=Object.freeze({json.dumps(meta, sort_keys=True)});",
        f"export const SKILL_CATALOG_ALL_IDS=Object.freeze({json.dumps(all_ids)});",
        f"export const SKILL_CATALOG_BASIC_IDS=Object.freeze({json.dumps(basic_ids)});",
        f"export const SKILL_CATALOG_ACTIVE_IDS=Object.freeze({json.dumps(active_ids)});",
        f"export const SKILL_CATALOG_EXCLUDED_IDS=Object.freeze({json.dumps(excluded_ids)});",
        f"export const SKILL_CATALOG_PROC_PARENT_IDS=Object.freeze({json.dumps(proc_parent_ids)});",
        f"export const SKILL_CATALOG_PROC_CHILD_IDS=Object.freeze({json.dumps(proc_child_ids)});",
        f"export const SKILL_CATALOG_PHUCOA_IMMORTAL_IDS=Object.freeze({json.dumps(phuc_oa_ids)});",
        f"export const SKILL_CATALOG_THAN_THU_IDS=Object.freeze({json.dumps(than_thu_ids)});",
        f"export const SKILL_CATALOG_PROC_PAIRS=Object.freeze({json.dumps(proc_pairs)});",
        f"export const SKILL_CATALOG_DAMAGE=Object.freeze({json.dumps({str(k): v for k, v in sorted(damage.items())}, sort_keys=True)});",
        f"export const SKILL_CATALOG_BASIC_ORDER=Object.freeze({json.dumps(basic_order)});",
        f"export const SKILL_CATALOG_ACTIVE_ORDER=Object.freeze({json.dumps(active_order)});",
        f"export const SKILL_CATALOG_DEFAULT_BASIC_ORDER=Object.freeze({json.dumps(default_basic)});",
        f"export const SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS=Object.freeze({json.dumps(player_zero_ms_basic)});",
        f"export const SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS=Object.freeze({json.dumps(boss_zero_ms_basic)});",
        f"export const SKILL_CATALOG_NONZERO_BASIC_IDS=Object.freeze({json.dumps(nonzero_basic)});",
        f"export const SKILL_CATALOG_BOSS_ACTIVE_IDS=Object.freeze({json.dumps(boss_active)});",
        "",
    ]
    return "\n".join(lines)


def main() -> None:
    project_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--mpack",
        type=Path,
        default=project_root / "client-files-game" / "configs_yuenan.mpacks",
    )
    parser.add_argument("--out-dir", type=Path, default=project_root / "docs-tieng-viet")
    args = parser.parse_args()

    catalog, id_map = build_catalog(args.mpack)
    args.out_dir.mkdir(parents=True, exist_ok=True)

    catalog_path = args.out_dir / "mpack-skill-catalog.json"
    ids_path = args.out_dir / "mpack-skill-ids.json"
    markdown_path = args.out_dir / "MPACK_SKILL_CATALOG.md"
    runtime_path = project_root / "esm" / "data" / "skill-catalog.generated.mjs"

    write_text_lf(
        catalog_path,
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n"
    )
    write_text_lf(
        ids_path,
        json.dumps(id_map, ensure_ascii=False, indent=2) + "\n"
    )
    write_text_lf(markdown_path, render_markdown(catalog))
    runtime_path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(runtime_path, build_runtime_module(catalog))

    summary = catalog["summary"]
    print(f"rows={summary['rowCount']} skillIds={summary['uniqueSkillIdCount']}")
    print(f"whitelist={summary['whitelistCfgIdCount']} procPairs={summary['procPairCount']}")
    print(f"wrote {catalog_path}")
    print(f"wrote {ids_path}")
    print(f"wrote {markdown_path}")
    print(f"wrote {runtime_path}")


if __name__ == "__main__":
    main()
