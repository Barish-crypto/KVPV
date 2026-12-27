/* ===== KVPV SRC =====
 * Ảo hóa và tiến cấp ngoại hình bản cũ. KVPV appearance.
 * Hàng tiến cấp gốc cho trang bị, thú cưỡi và linh thú được duyệt. Một pending chung chặn gửi trùng. Cấp và EXP server là ACK. Pending sống qua hot reload.
 * Thần Binh, Linh Dực, Thời Trang, Linh Tí, Phi Phong và đá nuôi thú cưỡi hoặc linh thú bị loại khỏi hàng tự nâng cấp.
 * Chấm đỏ ảo hóa mới nằm ở 01-red-dot-module.js. Sender nuôi cũ chỉ tắt sau khi pending cũ xả hết.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S
 *   2. Đọc dữ liệu: arrayIllusions, soulLevel, skillRows, skillLevel, illusion
 *   3. snapshot + observe
 *   4. takeover
 *   5. safe / probe / run
 *   6. tick
 *   7. stop / start
 *   8. KVPV_APPEARANCE_AUTO
 */
import {getKVPV_APPEARANCE_AUTO as __getKVPV0,getKVPV_BG_RESOURCES as __getKVPV1,getKVPV_CONFIRM_POPUPS as __getKVPV2,getKVPV_DAILY as __getKVPV3,getKVPV_FABAO_FAST as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_PARALLEL_ACTIONS as __getKVPV6,getKVPV_RED_DOT as __getKVPV7,getKVPV_UPGRADES as __getKVPV8,getKVPV_V1 as __getKVPV9,getKVPV_V8 as __getKVPV10,getKVPV_V875 as __getKVPV11,getKVPV_V877 as __getKVPV12,getKVPV_V880 as __getKVPV13} from '../api.mjs';
export function call_KVPV_APPEARANCE_AUTO_start(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_APPEARANCE_AUTO_stop(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_APPEARANCE_AUTO_sync(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_APPEARANCE_AUTO__probe(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["_probe"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO._probe is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_APPEARANCE_AUTO__run(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["_run"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO._run is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_APPEARANCE_AUTO_status(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_APPEARANCE_AUTO__handoff(...args){const target=globalThis["KVPV_APPEARANCE_AUTO"];const fn=globalThis["KVPV_APPEARANCE_AUTO"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_APPEARANCE_AUTO._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
let __esmLocal6;
let __esmLocal7;
let __esmLocal8;
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
let __esmLocal16;
let __esmLocal17;
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
let __esmLocal36;
let __esmLocal37;
let __esmLocal38;
let __esmLocal39;
let __esmLocal40;
let __esmLocal41;
let __esmLocal42;
let __esmLocal43;
let __esmLocal44;
let __esmLocal45;
let __esmLocal46;
let __esmLocal47;
let __esmLocal48;
let __esmLocal49;
let __esmLocal50;
let __esmLocal51;
let __esmLocal52;
let __esmLocal53;
let __esmLocal54;
let __esmLocal55;
let __esmLocal56;
let __esmLocal57;
let __esmLocal58;
let __esmLocal59;
let __esmLocal60;
let __esmLocal61;
let __esmLocal62;
let __esmLocal63;
let __esmLocal64;
let __esmLocal65;
let __esmLocal66;
let __esmLocal67;
let __esmLocal68;
let __esmLocal69;
let __esmLocal70;
let __esmLocal71;
let __esmLocal72;
let __esmLocal73;
let __esmLocal74;
let __esmLocal75;
let __esmLocal76;
let __esmLocal77;
let __esmLocal78;
let __esmLocal79;
let __esmLocal80;
let __esmLocal81;
let __esmLocal82;
let __esmLocal83;
let __esmLocal84;
let __esmLocal85;
let __esmLocal86;
let __esmLocal87;
let __esmLocal88;
let __esmLocal89;
let __esmLocal90;
let __esmLocal91;
let __esmLocal92;
let __esmLocal93;
let __esmLocal94;
let __esmLocal95;
let __esmLocal96;
let __esmLocal97;
let __esmLocal98;
let __esmLocal99;
let __esmLocal100;
let __esmLocal101;
let __esmLocal102;
let __esmLocal103;
let __esmLocal104;
let __esmLocal105;
let __esmLocal106;
let __esmLocal107;
let __esmLocal108;
let __esmLocal109;
let __esmLocal110;
let __esmLocal111;
let __esmLocal112;
let __esmLocal113;
let __esmLocal114;
let __esmLocal115;
let __esmLocal116;
let __esmLocal117;
let __esmLocal118;
let __esmLocal119;
let __esmLocal120;
export {__esmLocal0 as local_anonymous_9_1_0};
export {__esmLocal1 as local_missingQueueModule_1};
export {__esmLocal2 as local_level_2};
export {__esmLocal3 as local_cfg_3};
export {__esmLocal4 as local_rpc_4};
export {__esmLocal5 as local_level_5};
export {__esmLocal6 as local_cfg_6};
export {__esmLocal7 as local_rpc_7};
export {__esmLocal8 as local_level_8};
export {__esmLocal9 as local_cfg_9};
export {__esmLocal10 as local_rpc_10};
export {__esmLocal11 as local_level_11};
export {__esmLocal12 as local_cfg_12};
export {__esmLocal13 as local_rpc_13};
export {__esmLocal14 as local_level_14};
export {__esmLocal15 as local_cfg_15};
export {__esmLocal16 as local_rpc_16};
export {__esmLocal17 as local_level_17};
export {__esmLocal18 as local_exp_18};
export {__esmLocal19 as local_cfg_19};
export {__esmLocal20 as local_cost_20};
export {__esmLocal21 as local_rpc_21};
export {__esmLocal22 as local_level_22};
export {__esmLocal23 as local_exp_23};
export {__esmLocal24 as local_cfg_24};
export {__esmLocal25 as local_rpc_25};
export {__esmLocal26 as local_model_26};
export {__esmLocal27 as local_list_27};
export {__esmLocal28 as local_cfg_28};
export {__esmLocal29 as local_rpc_29};
export {__esmLocal30 as local_model_30};
export {__esmLocal31 as local_list_31};
export {__esmLocal32 as local_cfg_32};
export {__esmLocal33 as local_rpc_33};
export {__esmLocal34 as local_model_34};
export {__esmLocal35 as local_list_35};
export {__esmLocal36 as local_rpc_36};
export {__esmLocal37 as local_model_37};
export {__esmLocal38 as local_list_38};
export {__esmLocal39 as local_rpc_39};
export {__esmLocal40 as local_model_40};
export {__esmLocal41 as local_list_41};
export {__esmLocal42 as local_rpc_42};
export {__esmLocal43 as local_model_43};
export {__esmLocal44 as local_list_44};
export {__esmLocal45 as local_rpc_45};
export {__esmLocal46 as local_model_46};
export {__esmLocal47 as local_list_47};
export {__esmLocal48 as local_rpc_48};
export {__esmLocal49 as local_model_49};
export {__esmLocal50 as local_list_50};
export {__esmLocal51 as local_rpc_51};
export {__esmLocal52 as local_model_52};
export {__esmLocal53 as local_level_53};
export {__esmLocal54 as local_cfg_54};
export {__esmLocal55 as local_rpc_55};
export {__esmLocal56 as local_model_56};
export {__esmLocal57 as local_list_57};
export {__esmLocal58 as local_rpc_58};
export {__esmLocal59 as local_model_59};
export {__esmLocal60 as local_list_60};
export {__esmLocal61 as local_rpc_61};
export {__esmLocal62 as local_arrayIllusions_62};
export {__esmLocal63 as local_anonymous_105_74_63};
export {__esmLocal64 as local_get_64};
export {__esmLocal65 as local_anonymous_105_101_65};
export {__esmLocal66 as local_anonymous_107_36_66};
export {__esmLocal67 as local_ids_67};
export {__esmLocal68 as local_config_68};
export {__esmLocal69 as local_model_69};
export {__esmLocal70 as local_list_70};
export {__esmLocal71 as local_ids_71};
export {__esmLocal72 as local_cfg_72};
export {__esmLocal73 as local_anonymous_129_20_73};
export {__esmLocal74 as local_rpc_74};
export {__esmLocal75 as local_level_75};
export {__esmLocal76 as local_exp_76};
export {__esmLocal77 as local_cfg_77};
export {__esmLocal78 as local_rpc_78};
export {__esmLocal79 as local_model_79};
export {__esmLocal80 as local_rpc_80};
export {__esmLocal81 as local_level_81};
export {__esmLocal82 as local_exp_82};
export {__esmLocal83 as local_allowed_83};
export {__esmLocal84 as local_cfg_84};
export {__esmLocal85 as local_level_85};
export {__esmLocal86 as local_cfg_86};
export {__esmLocal87 as local_cfg_87};
export {__esmLocal88 as local_list_88};
export {__esmLocal89 as local_ids_89};
export {__esmLocal90 as local_cfg_90};
export {__esmLocal91 as local_rpc_91};
export {__esmLocal92 as local_list_92};
export {__esmLocal93 as local_soulLevel_93};
export {__esmLocal94 as local_anonymous_192_41_94};
export {__esmLocal95 as local_skillRows_95};
export {__esmLocal96 as local_anonymous_196_121_96};
export {__esmLocal97 as local_skillLevel_97};
export {__esmLocal98 as local_anonymous_198_75_98};
export {__esmLocal99 as local_skill_99};
export {__esmLocal100 as local_illusion_100};
export {__esmLocal101 as local_anonymous_228_28_101};
export {__esmLocal102 as local_owned_102};
export {__esmLocal103 as local_snapshot_103};
export {__esmLocal104 as local_anonymous_248_47_104};
export {__esmLocal105 as local_observe_105};
export {__esmLocal106 as local_anonymous_274_29_106};
export {__esmLocal107 as local_takeover_107};
export {__esmLocal108 as local_anonymous_288_19_108};
export {__esmLocal109 as local_safe_109};
export {__esmLocal110 as local_probe_110};
export {__esmLocal111 as local_anonymous_344_29_111};
export {__esmLocal112 as local_run_112};
export {__esmLocal113 as local_anonymous_352_29_113};
export {__esmLocal114 as local_tick_114};
export {__esmLocal115 as local_stop_115};
export {__esmLocal116 as local_start_116};
export {__esmLocal117 as local_probe_117};
export {__esmLocal118 as local_run_118};
export {__esmLocal119 as local_status_119};
export {__esmLocal120 as local__handoff_120};
export function initialize(){

/* Native progression for approved equipment, mount and pet categories.
 * Shared parallel dispatcher; a single module pending latch prevents duplicate sends.
 * Server level/EXP acknowledges progress; pending survives hot reload.
 * Divine Weapon, Wings, Fashion, Arm, Cloak and mount/pet feed stones are
 * excluded by policy; remaining eligible progression uses owned materials.
 * Legacy feed senders are suspended only after their pending work drains. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV0(),carry=old?._handoff?.();
  // A previous live version can stop against a newly reset V8 registry.
  // Ignore only missing module IDs; other teardown errors still abort reload.
  const missingQueueRe=/Khong tim thay module|Không tìm thấy module|module not found|module does not exist/i,duplicateModuleRe=/Trung module ID|already exists/i;
  const missingQueueModule=__captureESMFunction((__esmLocal1=(e=>missingQueueRe.test(String(e?.message??e)))),"missingQueueModule");
  try{old?.stop?.('reload');}catch(e){if(!missingQueueModule(e))throw e;}

  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;

/* ---- [1] Trạng thái S ---- */
  const S={enabled:true,timer:null,pending:same?carry.pending:null,saved:same?carry.saved:null,savedPet:same?(carry.savedPet??null):null,savedMount:same?(carry.savedMount??null):null,

    requests:same?carry.requests:0,confirmed:same?carry.confirmed:0,reason:'waiting',lastError:'',registered:false,lastMountRefresh:-Infinity};

  const definitions=[

    {key:'weapon',label:'Thần Binh',level:__captureESMFunction((__esmLocal2=(()=>W._Ba?._M4?._HJ?.inst?.otherValue?.['Tăng cấp'])),"level"),

      cfg:__captureESMFunction((__esmLocal3=(n=>W._ft?._r$?.ins?.getShengjiCfgByLv?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal4=(()=>W._Ba?._M4?._j6t?.inst)),"rpc"),method:'fdShbing'},

    {key:'wing',label:'Linh Dực',level:__captureESMFunction((__esmLocal5=(()=>W._Ba?._RJ?._DJ?.ins?.otherValue?.['Tăng cấp'])),"level"),

      cfg:__captureESMFunction((__esmLocal6=(n=>W._ft?._PZ?.ins?.getShengjiCfgByLv?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal7=(()=>W._Ba?._RJ?._R6t?.ins)),"rpc"),method:'feedSb'},

    {key:'fashion',label:'Thời Trang',level:__captureESMFunction((__esmLocal8=(()=>W._Ba?._KJ?._qJ?.inst?.fashInfo?.[0])),"level"),

      cfg:__captureESMFunction((__esmLocal9=(n=>W._ft?._Iqt?.ins?.getCfgByLevel?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal10=(()=>W._Ba?._KJ?._Ejt?.inst)),"rpc"),method:'fdFash'},

    {key:'arm',label:'Linh Tí',level:__captureESMFunction((__esmLocal11=(()=>W._Ba?._UJ?._XJ?.ins?.handInfo?.[0])),"level"),

      cfg:__captureESMFunction((__esmLocal12=(n=>W._ft?._BKt?.ins?.getCfgByLevel?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal13=(()=>W._Ba?._UJ?._Ujt?.ins)),"rpc"),method:'feedHand'},

    {key:'cloak',label:'Tăng cấp Phi Phong',level:__captureESMFunction((__esmLocal14=(()=>W._Ba?._JJ?._QJ?.inst?.otherValue?.['Tăng cấp'])),"level"),

      cfg:__captureESMFunction((__esmLocal15=(n=>W._ft?._o$?.ins?.getShengjiCfgByLv?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal16=(()=>W._Ba?._JJ?._Oun?.inst)),"rpc"),method:'fdShbing'},

    {key:'jewelry',label:'Tăng cấp Trang Sức',level:__captureESMFunction((__esmLocal17=(()=>W._Ba?.__W?._$J?.inst?.hlInfo?.[0])),"level"),exp:__captureESMFunction((__esmLocal18=(()=>W._Ba?.__W?._$J?.inst?.hlInfo?.[1])),"exp"),

      cfg:__captureESMFunction((__esmLocal19=(n=>W._ft?._CBn?.ins?.getCfgByLevel?.(n))),"cfg"),cost:__captureESMFunction((__esmLocal20=(()=>{const c=W._ft?._gY?.ins?.getCfgById?.(242001)?.[2];return c?[c[0],1,c[1]]:null;})),"cost"),

      rpc:__captureESMFunction((__esmLocal21=(()=>W._Ba?.__W?._Kon?.inst)),"rpc"),method:'fdHl'},

    {key:'mount',label:'Bồi dưỡng Thú Cưỡi',level:__captureESMFunction((__esmLocal22=(()=>W._Ba?._YJ?._WJ?.ins?.feed?.[0])),"level"),

      exp:__captureESMFunction((__esmLocal23=(()=>W._Ba?._YJ?._WJ?.ins?.feed?.[1])),"exp"),costIndex:2,

      cfg:__captureESMFunction((__esmLocal24=(n=>W._ft?.__qt?.ins?.getPetFeedCfgByLv?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal25=(()=>W._Ba?._YJ?._bgt?.ins)),"rpc"),method:'feedRide'}

  ];

  definitions.push(

    {key:'weapon_illusion',label:'Ảo Hóa Thần Binh',illusion:true,redPointKeys:[23,24,25,26,872,642,643,644,645,955],model:__captureESMFunction((__esmLocal26=(()=>W._Ba?._M4?._HJ?.inst)),"model"),

      list:__captureESMFunction((__esmLocal27=(m=>m?.hhuaLst)),"list"),cfg:__captureESMFunction((__esmLocal28=((id,lv)=>W._ft?._r$?.ins?.getHuanhuaCfgByIdAndLev?.(id,lv))),"cfg"),rpc:__captureESMFunction((__esmLocal29=(()=>W._Ba?._M4?._j6t?.inst)),"rpc"),method:'mgcLv'},

    {key:'wing_illusion',label:'Ảo Hóa Linh Dực',illusion:true,redPointKeys:[29,30,31,32,871],model:__captureESMFunction((__esmLocal30=(()=>W._Ba?._RJ?._DJ?.ins)),"model"),

      list:__captureESMFunction((__esmLocal31=(m=>m?.huanhuaLs)),"list"),cfg:__captureESMFunction((__esmLocal32=((id,lv)=>W._ft?._PZ?.ins?.getHuanhuaCfgByIdAndLv?.(id,lv))),"cfg"),rpc:__captureESMFunction((__esmLocal33=(()=>W._Ba?._RJ?._R6t?.ins)),"rpc"),method:'magicLev'},

    {key:'weapon_skill',label:'Kỹ năng Thần Binh',skill:true,feed:true,model:__captureESMFunction((__esmLocal34=(()=>W._Ba?._M4?._HJ?.inst)),"model"),list:__captureESMFunction((__esmLocal35=(m=>m?.skillLst)),"list"),rpc:__captureESMFunction((__esmLocal36=(()=>W._Ba?._M4?._j6t?.inst)),"rpc"),method:'skillLv'},

    {key:'wing_skill',label:'Kỹ năng Linh Dực',skill:true,feed:true,model:__captureESMFunction((__esmLocal37=(()=>W._Ba?._RJ?._DJ?.ins)),"model"),list:__captureESMFunction((__esmLocal38=(m=>m?.skillLs)),"list"),rpc:__captureESMFunction((__esmLocal39=(()=>W._Ba?._RJ?._R6t?.ins)),"rpc"),method:'skillLev'},

    {key:'fashion_skill',label:'Kỹ năng Thời Trang',skill:true,model:__captureESMFunction((__esmLocal40=(()=>W._Ba?._KJ?._qJ?.inst)),"model"),list:__captureESMFunction((__esmLocal41=(m=>m?.fashInfo?.[1])),"list"),rpc:__captureESMFunction((__esmLocal42=(()=>W._Ba?._KJ?._Ejt?.inst)),"rpc"),method:'addFashSkillLvl',scalar:true},

    {key:'arm_skill',label:'Kỹ năng Linh Tí',skill:true,model:__captureESMFunction((__esmLocal43=(()=>W._Ba?._UJ?._XJ?.ins)),"model"),list:__captureESMFunction((__esmLocal44=(m=>m?.handInfo?.[1])),"list"),rpc:__captureESMFunction((__esmLocal45=(()=>W._Ba?._UJ?._Ujt?.ins)),"rpc"),method:'addHandSkillLev',scalar:true},

    {key:'mount_skill',label:'Kỹ năng Thú Cưỡi',skill:true,model:__captureESMFunction((__esmLocal46=(()=>W._Ba?._YJ?._WJ?.ins)),"model"),list:__captureESMFunction((__esmLocal47=(m=>m?.feed?.[2])),"list"),rpc:__captureESMFunction((__esmLocal48=(()=>W._Ba?._YJ?._bgt?.ins)),"rpc"),method:'addRideSkillLevel',mountSkill:true},

    {key:'pet_skill',label:'Kỹ năng Linh Thú',skill:true,model:__captureESMFunction((__esmLocal49=(()=>W._Ba?._OJ?._GJ?.inst)),"model"),list:__captureESMFunction((__esmLocal50=(m=>m?.fdSkills)),"list"),rpc:__captureESMFunction((__esmLocal51=(()=>W._Ba?._OJ?._VBn?.inst)),"rpc"),method:'skillUp',mountSkill:true});

  for(const group of ['jewelry'])for(let type=0;type<4;type++){

    const cloak=group==='cloak',model=__captureESMFunction((__esmLocal52=(()=>cloak?W._Ba?._JJ?._QJ?.inst:W._Ba?.__W?._$J?.inst)),"model");

    definitions.push({key:group+'_soul_'+type,label:'Phụ Hồn '+(cloak?'Phi Phong':'Trang Sức')+' '+(type+1),soulType:type,requireActorLevel:true,costIndex:2,

      level:__captureESMFunction((__esmLocal53=(()=>{const m=model();if(cloak)return m?._kat&&typeof m.getFhunLstByType==='function'?m.getFhunLstByType(type)?.[1]??0:undefined;

        const rows=m?.hlInfo?.[8];return soulLevel(rows,type);})),"level"),

      cfg:__captureESMFunction((__esmLocal54=(n=>cloak?W._ft?._o$?.ins?.getFuhunCfgByTypeAndLev?.(type,n):W._ft?._pLi?.ins?.getCfgByTypeAndLv?.(type,n))),"cfg"),

      rpc:__captureESMFunction((__esmLocal55=(()=>cloak?W._Ba?._JJ?._Oun?.inst:W._Ba?.__W?._Kon?.inst)),"rpc"),method:cloak?'refLv':'addHlRefine'});

  }

  definitions.push(

    {key:'cloak_skill',label:'Kỹ năng Phi Phong',skill:true,model:__captureESMFunction((__esmLocal56=(()=>W._Ba?._JJ?._QJ?.inst)),"model"),list:__captureESMFunction((__esmLocal57=(m=>m?.skillLst)),"list"),rpc:__captureESMFunction((__esmLocal58=(()=>W._Ba?._JJ?._Oun?.inst)),"rpc"),method:'skillLv'},

    {key:'jewelry_skill',label:'Kỹ năng Trang Sức',skill:true,model:__captureESMFunction((__esmLocal59=(()=>W._Ba?.__W?._$J?.inst)),"model"),list:__captureESMFunction((__esmLocal60=(m=>m?.hlInfo?.[2])),"list"),rpc:__captureESMFunction((__esmLocal61=(()=>W._Ba?.__W?._Kon?.inst)),"rpc"),method:'addHlSkillLv',scalar:true});

/* ---- [2] Đọc dữ liệu: arrayIllusions, soulLevel, skillRows, illusion ---- */
  function arrayIllusions(rows){return Array.isArray(rows)?{keys:rows.map(__captureESMFunction((__esmLocal63=(r=>r[0])),"")),get:__captureESMFunction((__esmLocal64=(id=>rows.find(__captureESMFunction((__esmLocal65=(r=>Number(r?.[0])===Number(id))),"")))),"get")}:null;}
__esmLocal62=arrayIllusions;


  for(const d of definitions.filter(__captureESMFunction((__esmLocal66=(d=>d.illusion)),""))){

    const wing=d.key==='wing_illusion';d.ids=__captureESMFunction((__esmLocal67=(()=>{const c=wing?W._ft?._PZ?.ins:W._ft?._r$?.ins;return c?.getHuanhuaShowIds?.()??c?.getShowIds?.()??[];})),"ids");

  }

  for(const group of ['fashion','arm','jewelry','cloak']){

    const fashion=group==='fashion',arm=group==='arm',jewelry=group==='jewelry';

    const config=__captureESMFunction((__esmLocal68=(()=>fashion?W._ft?._Eqt?.ins:arm?W._ft?._VKt?.ins:jewelry?W._ft?._iSn?.ins:W._ft?._o$?.ins)),"config");

    const model=__captureESMFunction((__esmLocal69=(()=>fashion?W._Ba?._KJ?._qJ?.inst:arm?W._Ba?._UJ?._XJ?.ins:jewelry?W._Ba?.__W?._$J?.inst:W._Ba?._JJ?._QJ?.inst)),"model");

    definitions.push({key:group+'_illusion',label:'Ảo Hóa '+({fashion:'Thời Trang',arm:'Linh Tí',jewelry:'Trang Sức',cloak:'Phi Phong'}[group]),illusion:true,redPointKeys:fashion?[145,144,146,147,873]:arm?[152,151,153,154,874]:undefined,model,

      list:__captureESMFunction((__esmLocal70=(m=>fashion?arrayIllusions(m?.fashInfo?.[4]):arm?arrayIllusions(m?.handInfo?.[4]):jewelry?arrayIllusions(m?.hlInfo?.[5]):m?.hhuaLst)),"list"),

      ids:__captureESMFunction((__esmLocal71=(()=>{const c=config();return c?.getShowIds?.()??c?.getHuanhuaShowIds?.()??[];})),"ids"),

      cfg:__captureESMFunction((__esmLocal72=((id,lv)=>jewelry?config()?.getCfgByIdAndLv?.(id,lv):fashion||arm?config()?.getCfgByShowIdAndLevel?.(id,lv):config()?.getHuanhuaCfgByIdAndLev?.(id,lv))),"cfg"),

      costs:fashion?__captureESMFunction((__esmLocal73=(row=>{const c=model()?.getActLst?.(row);return c?[c]:[];})),""):null,

      rpc:__captureESMFunction((__esmLocal74=(()=>fashion?W._Ba?._KJ?._Ejt?.inst:arm?W._Ba?._UJ?._Ujt?.ins:jewelry?W._Ba?.__W?._Kon?.inst:W._Ba?._JJ?._Oun?.inst)),"rpc"),

      method:fashion?'addFashMgcShow':arm?'addHandMagShow':jewelry?'addHlMgcShow':'mgcLv',scalar:fashion||arm||jewelry});

  }

  definitions.push({key:'pet',label:'Bồi dưỡng Linh Thú',level:__captureESMFunction((__esmLocal75=(()=>W._Ba?._OJ?._GJ?.inst?.fd?.[0])),"level"),exp:__captureESMFunction((__esmLocal76=(()=>W._Ba?._OJ?._GJ?.inst?.fd?.[1])),"exp"),costIndex:2,

    cfg:__captureESMFunction((__esmLocal77=(n=>W._ft?._XZ?.ins?.getPetFeedCfgByLv?.(n))),"cfg"),rpc:__captureESMFunction((__esmLocal78=(()=>W._Ba?._OJ?._VBn?.inst)),"rpc"),method:'fdPet'});

  for(const pet of [false,true]){

    const prefix=pet?'pet':'mount',model=__captureESMFunction((__esmLocal79=(()=>pet?W._Ba?._OJ?._GJ?.inst:W._Ba?._YJ?._WJ?.ins)),"model");

    const rpc=__captureESMFunction((__esmLocal80=(()=>pet?W._Ba?._OJ?._VBn?.inst:W._Ba?._YJ?._bgt?.ins)),"rpc");

    definitions.push({key:prefix+'_rank',label:'Tiến cấp '+(pet?'Linh Thú':'Thú Cưỡi'),level:__captureESMFunction((__esmLocal81=(()=>model()?.rank?.[0])),"level"),exp:__captureESMFunction((__esmLocal82=(()=>model()?.rank?.[1])),"exp"),costIndex:2,

      allowed:__captureESMFunction((__esmLocal83=(()=>pet?model()?._bolZD===false:model()?.bollZiDong===false)),"allowed"),

      cfg:__captureESMFunction((__esmLocal84=(n=>(pet?W._ft?._nqt?.ins:W._ft?._lDt?.ins)?.getPetRankCfgBySt?.(n))),"cfg"),rpc,method:pet?'rankPet':'rankRide'});

    for(let type=0;type<4;type++)definitions.push({key:prefix+'_refine_'+type,label:'Tu luyện '+(pet?'Linh Thú':'Thú Cưỡi')+' '+(type+1),soulType:type,requireActorLevel:true,costIndex:2,

      level:__captureESMFunction((__esmLocal85=(()=>{const rows=(pet?model()?._ref:model()?.refine)?.[0];return soulLevel(rows,type);})),"level"),

      cfg:__captureESMFunction((__esmLocal86=(n=>(pet?W._ft?._UZ?.ins:W._ft?._vqt?.ins)?.getCfgByTypeAndLv?.(type,n))),"cfg"),rpc,method:pet?'riseRefet':'riseRideRefine'});

    for(const formation of [false,true]){

      const cfg=__captureESMFunction((__esmLocal87=(()=>formation?(pet?W._ft?._FZ?.ins:W._ft?._RZ?.ins):(pet?W._ft?._GZ?.ins:W._ft?._HZ?.ins))),"cfg");

      definitions.push({key:prefix+(formation?'_formation':'_illusion'),label:(formation?'Pháp trận ':'Ảo Hóa ')+(pet?'Linh Thú':'Thú Cưỡi'),illusion:!formation,redPointKeys:formation?undefined:pet?[10]:[8],model,

        list:__captureESMFunction((__esmLocal88=(m=>formation?(pet?m?.hhuaLst:m?.huanhuaList):arrayIllusions((pet?m?.mgcShow:m?.magicShow)?.[0]))),"list"),

        ids:__captureESMFunction((__esmLocal89=(()=>{const c=cfg();return c?.getShowIds?.()??c?.getHuanhuaShowIds?.()??[];})),"ids"),cfg:__captureESMFunction((__esmLocal90=((id,lv)=>formation?cfg()?.getHuanhuaCfgByIdAndLev?.(id,lv):cfg()?.getCfgByIdAndLv?.(id,lv))),"cfg"),

        rpc:__captureESMFunction((__esmLocal91=(()=>formation?rpc():W._Ba?._ogt?._Cqt?.inst)),"rpc"),method:formation?(pet?'mgcLv':'magicLev'):(pet?'riseMgcShow':'riseRideMgcShow'),scalar:formation});

    }

    definitions.push({key:prefix+'_rank_skill',label:'Kỹ năng Tiến cấp '+(pet?'Linh Thú':'Thú Cưỡi'),skill:true,model,list:__captureESMFunction((__esmLocal92=(m=>pet?m?.upSkills:m?.rank?.[3])),"list"),rpc,

      method:pet?'skillUp':'addRideSkillLevel',mountSkill:true,skillType:2});

  }

  // Automatic progression stays off unless explicitly requested: the
  // allow-list is empty, so every definition is toggled off and dropped.
  // Only an explicit per-category allow-list edit may re-enable one.
  const allowedRedPointKeys=new Set([]);
  const queue=__getKVPV10();
  // Reverse order preserves the toggle-off sequence; compaction below is a
  // single in-place pass instead of one splice per excluded definition.
  for(let i=definitions.length-1;i>=0;i--){
    const key=String(definitions[i]?.key||'');
    if(!allowedRedPointKeys.has(key))try{queue?.toggle?.('appearance_auto_'+key,false);}catch{}
  }
  if(allowedRedPointKeys.size===0)definitions.length=0;
  else{let w=0;for(const d of definitions)if(allowedRedPointKeys.has(String(d?.key||'')))definitions[w++]=d;definitions.length=w;}
  const definitionByKey=new Map();
  for(const d of definitions)if(!definitionByKey.has(d.key))definitionByKey.set(d.key,d);
  function soulLevel(rows,type){

    return Array.isArray(rows)?rows.find(__captureESMFunction((__esmLocal94=(row=>row?.[0]===type)),""))?.[1]??0:undefined;

  }
__esmLocal93=soulLevel;


  function skillRows(d){const m=d.model(),list=d.list(m),mapped=!Array.isArray(list),rows=mapped?(list?.keys??[]).slice(0,100).map(__captureESMFunction((__esmLocal96=(id=>list.get(id))),"")):list,feed=d.feed&&Array.isArray(m?.feedSkills)?m.feedSkills:null;
    if(!feed?.length)return mapped?rows:rows.slice(0,100);
    const out=[];for(const row of feed){if(out.length>=100)break;out.push(row);}
    for(const row of rows){if(out.length>=100)break;out.push(row);}return out;}
__esmLocal95=skillRows;


  function skillLevel(d,id){const base=W._et?._KQ;return skillRows(d).find(__captureESMFunction((__esmLocal98=(r=>Number(r?.[0])===id||typeof base==='function'&&base(r?.[0])===base(id))),""))?.[1];}
__esmLocal97=skillLevel;


  function skill(d){let methodFn;

    for(const row of skillRows(d)){const id=Number(row?.[0]),level=Number(row?.[1]),cost=Number(row?.[2]);

      if(!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(level)||level<0||cost<=0||!Number.isFinite(cost))continue;

      if(methodFn===undefined)methodFn=d.rpc()?.[d.method];

      if(typeof methodFn!=='function')continue;

      return {key:d.key,label:d.label,id,level,ready:true,signature:JSON.stringify([id,level,row[2]])};

    }return {key:d.key,label:d.label,ready:false};

  }
__esmLocal99=skill;


  function illusion(d){const list=d.list(d.model()),bag=W._Ba?._Ic?._aQ?.ins;

    if(!list)return {key:d.key,label:d.label,ready:false};

    const seen=new Set(),counts=new Map();let scanned=0,svip,methodFn;

    const countOf=rawItem=>{const key=Number(rawItem);let n=counts.get(key);

      if(n===undefined){n=Number(bag?.getItemCountById?.(rawItem));counts.set(key,n);}return n;};

    outer:for(const source of [list.keys??[],d.ids?.()??[]])for(const raw of source){

      if(seen.has(raw))continue;seen.add(raw);if(++scanned>200)break outer;

      const id=Number(raw),entry=list.get(raw),level=entry?Number(entry[1]):0;

      // Timed forms have extra expiry fields; leave activation/renewal manual.

      if(!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(level)||level<0||entry?.[2]||Number(entry?.[3])>0)continue;

      const row=d.cfg(id,level);if(!row||!d.cfg(id,level+1))continue;

      const costs=d.costs?d.costs(row):row[2];if(!Array.isArray(costs)||!costs.length)continue;

      const cost=costs.find(__captureESMFunction((__esmLocal101=(p=>countOf(p?.[0])>0)),""))??costs[0];

      const item=Number(cost?.[0]),need=Number(cost?.[1]),have=countOf(item);

      if(svip===undefined)svip=Number(W._Ba?._ke?._Le?.instance?.curSvipLv);

      const limit=W._et?.getSvipLimit?.(item);

      if(!Number.isSafeInteger(item)||item<=0||!Number.isSafeInteger(need)||need<=0||!Number.isFinite(have)||have<need||

        !Number.isFinite(limit)||!Number.isFinite(svip)||svip<limit||typeof (methodFn??=d.rpc()?.[d.method])!=='function')continue;

      return {key:d.key,label:d.label,id,level,item,need,have,ready:true,signature:JSON.stringify([id,level,item,need,have])};

    }return {key:d.key,label:d.label,ready:false};

  }
__esmLocal100=illusion;


  const owned=__captureESMFunction((__esmLocal102=(()=>{const id=W._Ba?._rJ?._O$?.ins?.actorId;return actor!==''&&(id===actor||String(id??'')===actor)&&!W.__KVPV_UNIVERSAL_HALTED;})),"owned");

/* ---- [3] snapshot + observe ---- */
  function snapshot(d){
    const redPointKeys=d.redPointKeys??(d.redPointKey===undefined?null:[d.redPointKey]);
    if(redPointKeys?.length){const redApi=__getKVPV7(),rpA=W._Ba?._Ic?._Xo?._Ko?.instance,rpB=W._Ba?._Xo?._Ko?.instance;
      if(!redPointKeys.some(__captureESMFunction((__esmLocal104=(id=>redApi?.isActive?.(id)===true||rpA?.getRpKeyState?.(id)===true||rpB?.getRpKeyState?.(id)===true)),"")))return {key:d.key,label:d.label,ready:false,redPoint:false};}

    if(d.skill)return skill(d);

    if(d.illusion)return illusion(d);

    const raw=d.level(),level=Number(raw),row=raw==null?null:d.cfg(level),next=raw==null?null:d.cfg(level+1);

    const cost=d.cost?d.cost():row?.[d.costIndex??1],item=Number(cost?.[0]),need=Number(cost?.[1]);

    const exp=d.exp?Number(d.exp()):null;

    const have=Number(W._Ba?._Ic?._aQ?.ins?.getItemCountById?.(item));

    let actorOk=true;
    if(d.requireActorLevel){const req=Number(row?.[3]),lvl=Number(W._Ba?._rJ?._O$?.ins?.level);
      actorOk=Number.isFinite(req)&&Number.isFinite(lvl)&&lvl>=req;}

    const ready=raw!=null&&Number.isSafeInteger(level)&&level>=0&&!!row&&!!next&&

      Number.isSafeInteger(item)&&item>0&&Number.isSafeInteger(need)&&need>0&&Number.isFinite(have)&&have>=need&&

      typeof d.rpc()?.[d.method]==='function'&&(!d.allowed||d.allowed())&&actorOk&&(!d.exp||Number.isFinite(exp)&&exp>=0&&Number(cost?.[2])>0);

    return {key:d.key,label:d.label,level,exp,item,need,have,ready,signature:JSON.stringify([d.key,level,exp,item,need,have])};

  }
__esmLocal103=snapshot;


  function observe(){if(!S.pending)return;

    const d=definitionByKey.get(S.pending.key),level=Number(d?.skill?skillLevel(d,S.pending.id):d?.illusion?d.list(d.model())?.get(S.pending.id)?.[1]:d?.level());

    const exp=d?.exp?Number(d.exp()):null;

    if(Number.isFinite(level)&&(level>S.pending.level||level===S.pending.level&&Number.isFinite(S.pending.exp)&&Number.isFinite(exp)&&exp>S.pending.exp)){S.confirmed++;S.pending=null;S.reason='server_level_increased';}

    else S.reason=Date.now()-S.pending.at>30000?'waiting_level_ack_no_retry':'waiting_level_ack';

  }
__esmLocal105=observe;


  const groupBusy=__captureESMFunction((__esmLocal108=(g=>g.pending||g.blocked)),"");

/* ---- [4] takeover ---- */
  function takeover(){

    const legacy=__getKVPV13(),groups=legacy?.status?.(false)?.groups;

    if(groups?.some(groupBusy)){S.reason='waiting_old_quest_executor_ack';return false;}

    const pet=__getKVPV11()?.config;

    if(pet){if(S.savedPet===null){if(__getKVPV6()?.legacyBusy?.()===true||__getKVPV8()?.busy?.()===true){S.reason='waiting_old_pet_feed_ack';return false;}S.savedPet={autoFeed:pet.autoFeed};}if(pet.autoFeed!==false)pet.autoFeed=false;}

    const mount=__getKVPV12()?.config;

    if(mount){

      if(S.savedMount===null){

        if(__getKVPV8()?.busy?.()===true){S.reason='waiting_shared_upgrade_queue';return false;}

        S.savedMount={autoFeed:mount.autoFeed};

      }

      if(mount.autoFeed!==false)mount.autoFeed=false;

    }

    const cfg=legacy?.config;

    if(cfg){if(S.saved===null)S.saved={autoWeapon:cfg.autoWeapon,autoWing:cfg.autoWing,autoArm:cfg.autoArm};

      if(cfg.autoWeapon!==false)cfg.autoWeapon=false;if(cfg.autoWing!==false)cfg.autoWing=false;if(cfg.autoArm!==false)cfg.autoArm=false;}

    return true;

  }
__esmLocal107=takeover;


/* ---- [5] safe / probe / run ---- */
  function safe(){

    if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)||!owned()||W._Ba?._rJ?._O$?.ins?.isDead===true)return false;

    const q=__getKVPV3()?.quickState?.(),parallel=__getKVPV6();

    if(q?.running===true&&parallel?.independent===true&&(q.step==='fighting'||parallel.canDirectDuringPve?.(q)===true))return true;

    const scene=W.KVPV?.core?.scene,lease=scene?.statusLite?.()??scene?.status?.(),hitrun=__getKVPV5();

    return W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true&&

      (!q?.job||q.job==='rảnh'||q.job==='ranh')&&!lease?.owner&&

      !(hitrun?.statusLite?.()??hitrun?.status?.(false))?.running&&(parallel?.independent===true||

      !__getKVPV1()?.status?.()?.busy&&!__getKVPV4()?.status?.()?.pending);

  }
__esmLocal109=safe;


  const levelUpOff=new Set(['weapon','wing','fashion','arm','cloak','pet','mount']);

  function probe(key){

    if(levelUpOff.has(key)||!S.enabled||!owned())return {ready:false};observe();

    if(S.pending||!safe()||__getKVPV2()?.beforeTask?.()===true||!takeover())return {ready:false};

    const d=definitionByKey.get(key);return d?snapshot(d):{ready:false};

  }
__esmLocal110=probe;


  function run(key,before){

    const current=probe(key);if(!current.ready||current.signature!==before.signature)throw Error('Upgrade state changed');

    const d=definitionByKey.get(key),rpc=d.rpc();

    S.pending={key,id:current.id,level:current.level,exp:current.exp,at:Date.now()};S.requests++;S.reason='native_upgrade_sent';

    try{if(d.soulType!=null)rpc[d.method]([d.soulType,0]);else if(d.typeZero)rpc[d.method](0);else if(d.typeFirst)rpc[d.method](1,current.id);else if(d.mountSkill)rpc[d.method](current.id,d.skillType??1);else if(d.scalar)rpc[d.method](current.id);else if(d.illusion||d.skill)rpc[d.method]([current.id]);else rpc[d.method]();}catch(e){S.lastError=String(e);throw e;}

  }
__esmLocal112=run;


/* ---- [6] tick ---- */
  function tick(){try{

    if(!S.enabled)return;if(!owned()){stop();return;}

    const yj=W._Ba?._YJ,mount=yj?._bgt?.ins;

    if(!Array.isArray(yj?._WJ?.ins?.feed)&&typeof mount?.getRideInfo==='function'){

      const now=Date.now();if(now-S.lastMountRefresh>=30000){S.lastMountRefresh=now;mount.getRideInfo();}

    }

    observe();

    if(!S.pending)takeover();

  }catch(e){S.lastError=String(e);__getKVPV9()?.diagnostics?.record?.(e);}}
__esmLocal114=tick;


/* ---- [7] stop / start ---- */
  function stop(reason='manual'){

    S.enabled=false;if(S.timer!==null)(__getKVPV9()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;

    // The shared V8 queue may have been replaced or partially registered
    // between builds. Missing IDs are already disabled; continue teardown.
    const queue=__getKVPV10();
    for(const d of definitions)try{queue?.toggle?.('appearance_auto_'+d.key,false);}
      catch(e){if(!missingQueueModule(e))throw e;}

    if(reason!=='reload'&&!S.pending){

      const legacyCfg=S.saved?__getKVPV13()?.config:null;if(legacyCfg)Object.assign(legacyCfg,S.saved);

      const mountCfg=S.savedMount?__getKVPV12()?.config:null;if(mountCfg)Object.assign(mountCfg,S.savedMount);

      const petCfg=S.savedPet?__getKVPV11()?.config:null;if(petCfg)Object.assign(petCfg,S.savedPet);

    }

  }
__esmLocal115=stop;


  function start(){

    const queue=__getKVPV10();if(!queue?.register||!queue?.toggle){S.reason='waiting_shared_queue';return;}

    S.enabled=true;

    for(const d of definitions){const id='appearance_auto_'+d.key,off=levelUpOff.has(d.key),redIds=d.redPointKeys??(d.redPointKey===undefined?[]:[d.redPointKey]);

      try{queue.register({id,name:'Tự tăng cấp '+d.label,kind:'work',verified:true,enabled:!off,spend:'materials',

        background:true,directDuringPve:true,redIds,hourlyLimit:60,cooldownMs:2000,

        probe:__captureESMFunction((__esmLocal117=(()=>__getKVPV0()?._probe(d.key)??{ready:false})),"probe"),

        run:__captureESMFunction((__esmLocal118=(before=>__getKVPV0()?._run(d.key,before))),"run")});

      }catch(e){if(!duplicateModuleRe.test(String(e)))throw e;}

      queue.toggle(id,!off);

    }

    S.registered=true;if(S.timer===null)S.timer=(__getKVPV9()?.timers?.setInterval??W.setInterval)(tick,1000);tick();

  }
__esmLocal116=start;


/* ---- [8] KVPV_APPEARANCE_AUTO ---- */
  W.KVPV_APPEARANCE_AUTO=Object.freeze({start,stop,sync:tick,_probe:probe,_run:run,

    status:__captureESMFunction((__esmLocal119=(()=>({enabled:S.enabled,actor,registered:S.registered,reason:S.reason,requests:S.requests,confirmed:S.confirmed,

      pending:S.pending?{...S.pending}:null,groups:definitions.map(snapshot),excluded:['Thần Binh','Linh Dực','Thời Trang','Linh Tí','Phi Phong','đá bồi dưỡng Thú Cưỡi','đá bồi dưỡng Linh Thú'],lastError:S.lastError,allowKNB:false}))),"status"),

    _handoff:__captureESMFunction((__esmLocal120=(()=>({actor,pending:S.pending?{...S.pending}:null,saved:S.saved,savedMount:S.savedMount,savedPet:S.savedPet,requests:S.requests,confirmed:S.confirmed}))),"_handoff")});

  start();

})),""))();


}
export {getKVPV_APPEARANCE_AUTO} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_APPEARANCE_AUTO(){return globalThis.KVPV_APPEARANCE_AUTO;},
});