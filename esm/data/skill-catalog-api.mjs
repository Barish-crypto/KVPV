import {SKILL_CATALOG_META,SKILL_CATALOG_ALL_IDS,SKILL_CATALOG_BASIC_IDS,SKILL_CATALOG_ACTIVE_IDS,
  SKILL_CATALOG_EXCLUDED_IDS,SKILL_CATALOG_PROC_PARENT_IDS,SKILL_CATALOG_PROC_CHILD_IDS,
  SKILL_CATALOG_DAMAGE,SKILL_CATALOG_BASIC_ORDER,SKILL_CATALOG_ACTIVE_ORDER,
  SKILL_CATALOG_DEFAULT_BASIC_ORDER,SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS,
  SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS,SKILL_CATALOG_NONZERO_BASIC_IDS,
  SKILL_CATALOG_BOSS_ACTIVE_IDS,SKILL_CATALOG_PHUCOA_IMMORTAL_IDS,SKILL_CATALOG_THAN_THU_IDS} from './skill-catalog.generated.mjs';

const basicSet=new Set(SKILL_CATALOG_BASIC_IDS.map(Number));
const activeSet=new Set(SKILL_CATALOG_ACTIVE_IDS.map(Number));
const phucOaSet=new Set(SKILL_CATALOG_PHUCOA_IMMORTAL_IDS.map(Number));
const thanThuSet=new Set(SKILL_CATALOG_THAN_THU_IDS.map(Number));
const isBasic=id=>basicSet.has(Number(id));
const isActive=id=>activeSet.has(Number(id));
const isPhucOa=id=>phucOaSet.has(Number(id));
const isThanThu=id=>thanThuSet.has(Number(id));
const isCombo=id=>isBasic(id)||isActive(id);
const damageOf=id=>Number(SKILL_CATALOG_DAMAGE[String(Number(id))])||0;

export const SKILL_CATALOG_API=Object.freeze({
  meta:SKILL_CATALOG_META,
  allIds:SKILL_CATALOG_ALL_IDS,
  basicIds:SKILL_CATALOG_BASIC_IDS,
  activeIds:SKILL_CATALOG_ACTIVE_IDS,
  excludedIds:SKILL_CATALOG_EXCLUDED_IDS,
  procParentIds:SKILL_CATALOG_PROC_PARENT_IDS,
  procChildIds:SKILL_CATALOG_PROC_CHILD_IDS,
  basicOrder:SKILL_CATALOG_BASIC_ORDER,
  activeOrder:SKILL_CATALOG_ACTIVE_ORDER,
  defaultBasicOrder:SKILL_CATALOG_DEFAULT_BASIC_ORDER,
  playerZeroMsBasicIds:SKILL_CATALOG_PLAYER_ZERO_MS_BASIC_IDS,
  bossZeroMsBasicIds:SKILL_CATALOG_BOSS_ZERO_MS_BASIC_IDS,
  nonzeroBasicIds:SKILL_CATALOG_NONZERO_BASIC_IDS,
  bossActiveIds:SKILL_CATALOG_BOSS_ACTIVE_IDS,
  phucOaImmortalIds:SKILL_CATALOG_PHUCOA_IMMORTAL_IDS,
  thanThuIds:SKILL_CATALOG_THAN_THU_IDS,
  damageOf,
  isBasic,
  isActive,
  isPhucOa,
  isThanThu,
  isCombo
});

export function installSkillCatalog(target=globalThis){
  if(!target.KVPV_SKILL_CATALOG)target.KVPV_SKILL_CATALOG=SKILL_CATALOG_API;
  return target.KVPV_SKILL_CATALOG;
}
