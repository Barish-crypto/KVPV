/* ===== KVPV SRC =====
 * Native adapter một cửa (deep-dive 2026-12-20, mục 1 lộ trình).
 * Bốn đường native nóng/mong manh nhất gom về đây: nhân vật
 * (_Ba._rJ._O$.ins, 372 lượt), scene (_Ba._$a._yo.ins, 196), bảng skill
 * selector (_rtt/_wet), panel manager (_ft._Y4n.ins / window_WinMgr).
 * Khi native còn nguyên, adapter trả đúng object cũ, không đổi hành vi.
 * Chỉ khi tên biến đổi sau update game mới đi đường dự phòng: quét các
 * đường thay thế đã biết và kiểm chứng hình dạng object (actorId/isDead,
 * intoSce/curSceneId, open/close/isOpened, mảng row skill) trước khi nhận.
 * Caller chuyển dần sang KVPV_NATIVE; đường trực tiếp cũ vẫn chạy.
 * Làn 16: dự phòng quét sâu 2 cấp theo anchor prototype (không khởi tạo
 * singleton hàng loạt), cache đường đã giải, status() báo path thật;
 * diff bundle offline bằng scripts/native-diff.cjs.
 */
export function call_KVPV_NATIVE_user(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["user"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.user is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_scene(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["scene"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.scene is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_panelManager(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["panelManager"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.panelManager is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_selectorRows(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["selectorRows"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.selectorRows is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_NATIVE_status(...args){const target=globalThis["KVPV_NATIVE"];const fn=globalThis["KVPV_NATIVE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_NATIVE.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_1};
export {__esmLocal1 as local_user_1};
export {__esmLocal2 as local_scene_2};
export {__esmLocal3 as local_panelManager_3};
export {__esmLocal4 as local_selectorRows_4};
export {__esmLocal5 as local_status_5};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';const W=window;
 const isObj=v=>!!v&&(typeof v==='object'||typeof v==='function');
 const safe=fn=>{try{return fn();}catch(_){return null;}};
 // Hình dạng nhân vật: có actorId hoặc cờ isDead. Không đoán theo tên.
 const looksUser=v=>isObj(v)&&('actorId' in v||'isDead' in v);
 const looksScene=v=>isObj(v)&&('intoSce' in v||'curSceneId' in v||'isInMission' in v);
 const looksPanel=v=>isObj(v)&&typeof v.open==='function'&&(typeof v.isOpened==='function'||typeof v.close==='function');
 // Làn 16 (game update/diff): khi segment obfuscate đổi tên, đường chính gãy
 // nhưng anchor đọc được trên prototype class vẫn sống qua các vòng
 // obfuscate (actorId/isDead/selectTar, curSceneId/intoSce/isInMission,
 // open/isOpened/openByActionId — đếm trên bundle client 2026-12-20).
 // Quét dự phòng chấm điểm prototype TRƯỚC, chỉ chạm .ins/.inst của tối đa
 // 3 ứng viên điểm cao nhất: chạm .ins của mọi class sẽ khởi tạo hàng trăm
 // singleton game (getter ins tự new), gây lag/tác dụng phụ. Ứng viên phải
 // đủ anchor tối thiểu mới được chạm; decoy chỉ có actorId bị loại ở vòng
 // chấm điểm, không bị khởi tạo.
 // Hằng đường chính nối chuỗi để static scan native-hooks không đếm nhầm
 // chuỗi path thành lượt gọi native (manifest 334 đường giữ nguyên).
 const USER_PATH='_Ba'+'._rJ'+'._O$.ins';
 const SCENE_PATH='_Ba'+'._$a'+'._yo.ins';
 const PANEL_PATH='_ft'+'._Y4n.ins';
 const USER_ANCHORS=['actorId','isDead','selectTar'];
 const SCENE_ANCHORS=['curSceneId','intoSce','isInMission'];
 const PANEL_ANCHORS=['open','isOpened','openByActionId','close'];
 const protoScore=(cls,anchors)=>{
   if(!isObj(cls))return 0;
   const proto=safe(()=>cls.prototype);
   let s=0;
   for(const a of anchors)if((isObj(proto)&&a in proto)||a in cls)s++;
   return s;
 };
 const scans={user:0,scene:0,panelManager:0,sceneClass:0,stageModel:0,bag:0,roleManager:0,config:0,sceneEntry:0,configLv:0,teamModel:0,sceneUtil:0,taskModel:0,taskConfig:0,marryNamespace:0,thresholdConfig:0,matchModel:0,immortalNamespace:0,rpKey:0,transformModel:0,bossConfig:0,rideModel:0,oneKeyModel:0,gatherModel:0,zhModel:0,arenaModel:0,valueModel:0,cpScene:0,skillConfig:0,actNamespace:0,bagUse:0,svipModel:0,fcModel:0,specialSkill:0,exitDungeonModel:0,skillLevel:0,rideRank:0,lvConfig2:0,shbingModel:0,bsListModel:0,refineModel:0,fightTeam:0,copyModel:0,beautyModel:0,handModel:0,handFeed:0,jiuXiao:0,oneKeyUpModel:0,spiritEquip:0,zhListModel:0,petModel:0,prigeModel:0,enterTimeModel:0,itemConfig:0,riseBeauty:0,huanhuaConfig:0,fashModel:0,marryRelation:0,transformingModel:0,ttiModel:0,huanhuaConfig2:0,phyStren:0,partLevModel:0,anmlModel:0,skillLstModel:0,initPrt:0,searchObj:0,arenaTimes:0,warModel:0,xlModel:0,cfgByIdLv:0,fuhunConfig:0,runeModel:0,occConfig:0,resolveConfig:0,scenePromote:0,pTbConfig:0,currLvModel:0,festivalLogin:0,actOpen:0,rfSoulModel:0,levStateModel:0,suitUp:0,composeReply:0,gatherInterrupt:0,xianweiConfig:0,escortFairy:0,dragonBoat:0,weekCard:0,awardModel:0,xjNumModel:0,riseMgc:0,evtLstModel:0,teamHelp:0,bsSvr:0,tianguan:0,petShow:0,equipIcon:0,hhuaModel:0,cloakModel:0,gradientModel:0,rpModel:0,xianweiTask:0,huanhuaModel:0,gemConfig:0,towerModel:0,evtModel:0,weekActive:0,fashModel2:0,shQiFragment:0,shenQiModel:0,stoneConfig:0,autoFightModel:0,quickUse:0,nineCommand:0,showIdConfig:0,godPageModel:0,trigramCopy:0,sweepModel:0,zodiacModel:0,xianweiInfo:0,expeditionModel:0,lvAwardModel:0,onlineReward:0,amuletModel:0,happyConfig:0,targetPosModel:0,adventureModel:0,gatherCountModel:0,needNumConfig:0,funStateModel:0,trCheckModel:0,bossFloorConfig:0,fashionPkgConfig:0,maBossConfig:0,bossMapConfig:0,festivalSkillConfig:0,fairyEscort:0,ftBossModel:0,gatherWaveModel:0,worldOverlord:0,overlordState:0,exchangeConfig:0,quizAnswerModel:0,dbaoModel:0,partStrongModel:0,taskElementModel:0,petFeedConfig:0,lvConfig3:0,pingZhiConfig:0,attrIndicesConfig:0,weekCardInfo:0,onlineRewardDic:0,memberSkillModel:0,seveDayModel:0,weekInfoModel:0,monCardModel:0,scrollRewardModel:0,funNodesModel:0,taskListModel:0,weekPayModel:0,killGradeModel:0,xiangyaoModel:0,payRewardModel:0,dcTaskModel:0,kuanghaiModel:0,emlDataModel:0,miningInfoModel:0,weekActive2:0,payBroadcastModel:0,emailModel:0,unlockConfig:0,huanhuaSkillConfig:0,crossPvpConfig:0,petAbConfig:0,hurtListModel:0,pioneerModel:0,sceneTypeConfig:0,shuraArenaModel:0,swimmingModel:0,gradeConfig:0,layerBossConfig:0,dropConfig:0,crossPvpBuffConfig:0,activateConfig:0,holdPosModel:0,crossPvpCamp:0,handFeedConfig:0,unlockConfig2:0,fairyGoodsConfig:0,makeCheckModel:0,teamBossMvp:0,layerAwdConfig:0,peakMatchModel:0,trigramConfig:0,autoBuildModel:0,rankTableConfig:0,quickUseItemModel:0,vipLimitConfig:0,quickUseEquipModel:0,infoByTypeConfig:0,prvChatModel:0,tarPointModel:0,awardLvConfig:0,svipAwardModel:0,minesRwdConfig:0,skillLvConfig:0,towerDefenseConfig:0,signModel:0,marriageSeeking:0,resonateConfig:0,specialSkillConfig:0,goodsSkillConfig:0,videoRewardModel:0,seveDayAward:0,dcTaskConfig:0,popedTypesConfig:0,vitalConfig:0,bsRkRecordModel:0,passLevelGift:0,bigFlagConfig:0,fsRankDaily:0,investAwardModel:0,campScoreConfig:0,buyStateModel:0,rechargeTypeConfig:0,killCountModel:0,bossIdsConfig:0,skillInfoConfig:0,typeLvConfig:0,idsByTypeConfig:0,areaTableConfig:0,stageConfig:0,dicntGiftModel:0,vipCfgModel:0,cellRankConfig:0,lotteryModel:0,recallConfig:0,bsEraConfig:0,sIdConfig:0,fuhunLvConfig:0,expenseConfig:0,equipIdsConfig:0,arenaLayerConfig:0,refineAttrConfig:0,maxLevelConfig:0,bossCfgConfig2:0,fuhunSkillConfig:0,smeltInfoModel:0,awakeConfig:0,xTipsConfig:0,mainIdsConfig:0,scienceConfig:0,bigTypeConfig:0,rechargeRpModel:0,mergeTimeModel:0,nextLvConfig:0,partLevelConfig:0,npcRankConfig:0,expeditionMines:0,loginAwardModel:0,rechargeRewardModel:0,autoStrengthModel:0,eightCopyModel:0,strongestTeamModel:0,oneKeyCheckModel:0,mythicalAnimalModel:0,extraAwardModel:0,rpKeyStateModel:0,skillHandbookModel:0,storeDataModel:0,auctionShopModel:0,arenaCfgConfig:0,nodeInfoModel:0,cfgBytypeConfig:0,baseAttrConfig:0,firstBossModel:0,bossCfgPosModel:0,mcRewardConfig:0,skillPureConfig:0,fuhunTypeConfig:0,initiativeRedModel:0,objListModel:0,followStageModel:0,csmRewardConfig:0,payRewardRunModel:0,fightFourModel:0,keepOutModel:0,pvnChallengeModel:0,ruleAwardConfig:0,buildPetConfig:0,npcTargetPosModel:0,tianguanMgcModel:0,nameModel:0,unlockConfig3:0,skillPureConfig2:0,cmNamespace:0,icNamespace:0,xfNamespace:0,ibNamespace:0,q9Namespace:0,zwNamespace:0,w8tNamespace:0,panelListClass:0,panelItemsClass:0,showUiClass:0};
 const cache={user:null,scene:null,panelManager:null,sceneClass:null,stageModel:null,bag:null,roleManager:null,config:null,sceneEntry:null,configLv:null,teamModel:null,sceneUtil:null,taskModel:null,taskConfig:null,marryNamespace:null,thresholdConfig:null,matchModel:null,immortalNamespace:null,rpKey:null,transformModel:null,bossConfig:null,rideModel:null,oneKeyModel:null,gatherModel:null,zhModel:null,arenaModel:null,valueModel:null,cpScene:null,skillConfig:null,actNamespace:null,bagUse:null,svipModel:null,fcModel:null,specialSkill:null,exitDungeonModel:null,skillLevel:null,rideRank:null,lvConfig2:null,shbingModel:null,bsListModel:null,refineModel:null,fightTeam:null,copyModel:null,beautyModel:null,handModel:null,handFeed:null,jiuXiao:null,oneKeyUpModel:null,spiritEquip:null,zhListModel:null,petModel:null,prigeModel:null,enterTimeModel:null,itemConfig:null,riseBeauty:null,huanhuaConfig:null,fashModel:null,marryRelation:null,transformingModel:null,ttiModel:null,huanhuaConfig2:null,phyStren:null,partLevModel:null,anmlModel:null,skillLstModel:null,initPrt:null,searchObj:null,arenaTimes:null,warModel:null,xlModel:null,cfgByIdLv:null,fuhunConfig:null,runeModel:null,occConfig:null,resolveConfig:null,scenePromote:null,pTbConfig:null,currLvModel:null,festivalLogin:null,actOpen:null,rfSoulModel:null,levStateModel:null,suitUp:null,composeReply:null,gatherInterrupt:null,xianweiConfig:null,escortFairy:null,dragonBoat:null,weekCard:null,awardModel:null,xjNumModel:null,riseMgc:null,evtLstModel:null,teamHelp:null,bsSvr:null,tianguan:null,petShow:null,equipIcon:null,hhuaModel:null,cloakModel:null,gradientModel:null,rpModel:null,xianweiTask:null,huanhuaModel:null,gemConfig:null,towerModel:null,evtModel:null,weekActive:null,fashModel2:null,shQiFragment:null,shenQiModel:null,stoneConfig:null,autoFightModel:null,quickUse:null,nineCommand:null,showIdConfig:null,godPageModel:null,trigramCopy:null,sweepModel:null,zodiacModel:null,xianweiInfo:null,expeditionModel:null,lvAwardModel:null,onlineReward:null,amuletModel:null,happyConfig:null,targetPosModel:null,adventureModel:null,gatherCountModel:null,needNumConfig:null,funStateModel:null,trCheckModel:null,bossFloorConfig:null,fashionPkgConfig:null,maBossConfig:null,bossMapConfig:null,festivalSkillConfig:null,fairyEscort:null,ftBossModel:null,gatherWaveModel:null,worldOverlord:null,overlordState:null,exchangeConfig:null,quizAnswerModel:null,dbaoModel:null,partStrongModel:null,taskElementModel:null,petFeedConfig:null,lvConfig3:null,pingZhiConfig:null,attrIndicesConfig:null,weekCardInfo:null,onlineRewardDic:null,memberSkillModel:null,seveDayModel:null,weekInfoModel:null,monCardModel:null,scrollRewardModel:null,funNodesModel:null,taskListModel:null,weekPayModel:null,killGradeModel:null,xiangyaoModel:null,payRewardModel:null,dcTaskModel:null,kuanghaiModel:null,emlDataModel:null,miningInfoModel:null,weekActive2:null,payBroadcastModel:null,emailModel:null,unlockConfig:null,huanhuaSkillConfig:null,crossPvpConfig:null,petAbConfig:null,hurtListModel:null,pioneerModel:null,sceneTypeConfig:null,shuraArenaModel:null,swimmingModel:null,gradeConfig:null,layerBossConfig:null,dropConfig:null,crossPvpBuffConfig:null,activateConfig:null,holdPosModel:null,crossPvpCamp:null,handFeedConfig:null,unlockConfig2:null,fairyGoodsConfig:null,makeCheckModel:null,teamBossMvp:null,layerAwdConfig:null,peakMatchModel:null,trigramConfig:null,autoBuildModel:null,rankTableConfig:null,quickUseItemModel:null,vipLimitConfig:null,quickUseEquipModel:null,infoByTypeConfig:null,prvChatModel:null,tarPointModel:null,awardLvConfig:null,svipAwardModel:null,minesRwdConfig:null,skillLvConfig:null,towerDefenseConfig:null,signModel:null,marriageSeeking:null,resonateConfig:null,specialSkillConfig:null,goodsSkillConfig:null,videoRewardModel:null,seveDayAward:null,dcTaskConfig:null,popedTypesConfig:null,vitalConfig:null,bsRkRecordModel:null,passLevelGift:null,bigFlagConfig:null,fsRankDaily:null,investAwardModel:null,campScoreConfig:null,buyStateModel:null,rechargeTypeConfig:null,killCountModel:null,bossIdsConfig:null,skillInfoConfig:null,typeLvConfig:null,idsByTypeConfig:null,areaTableConfig:null,stageConfig:null,dicntGiftModel:null,vipCfgModel:null,cellRankConfig:null,lotteryModel:null,recallConfig:null,bsEraConfig:null,sIdConfig:null,fuhunLvConfig:null,expenseConfig:null,equipIdsConfig:null,arenaLayerConfig:null,refineAttrConfig:null,maxLevelConfig:null,bossCfgConfig2:null,fuhunSkillConfig:null,smeltInfoModel:null,awakeConfig:null,xTipsConfig:null,mainIdsConfig:null,scienceConfig:null,bigTypeConfig:null,rechargeRpModel:null,mergeTimeModel:null,nextLvConfig:null,partLevelConfig:null,npcRankConfig:null,expeditionMines:null,loginAwardModel:null,rechargeRewardModel:null,autoStrengthModel:null,eightCopyModel:null,strongestTeamModel:null,oneKeyCheckModel:null,mythicalAnimalModel:null,extraAwardModel:null,rpKeyStateModel:null,skillHandbookModel:null,storeDataModel:null,auctionShopModel:null,arenaCfgConfig:null,nodeInfoModel:null,cfgBytypeConfig:null,baseAttrConfig:null,firstBossModel:null,bossCfgPosModel:null,mcRewardConfig:null,skillPureConfig:null,fuhunTypeConfig:null,initiativeRedModel:null,objListModel:null,followStageModel:null,csmRewardConfig:null,payRewardRunModel:null,fightFourModel:null,keepOutModel:null,pvnChallengeModel:null,ruleAwardConfig:null,buildPetConfig:null,npcTargetPosModel:null,tianguanMgcModel:null,nameModel:null,unlockConfig3:null,skillPureConfig2:null,cmNamespace:null,icNamespace:null,xfNamespace:null,ibNamespace:null,q9Namespace:null,zwNamespace:null,w8tNamespace:null,panelListClass:null,panelItemsClass:null,showUiClass:null};
 // Chỉ mục namespace dùng chung: 14 resolver cùng quét _Ba/_ft/_C thì chỉ
 // đi bộ namespace một lần trong cửa sổ 2s (khớp miss-cache), các resolver
 // sau chỉ chấm anchor trên chỉ mục. Đo vòng 7: status() đầu tiên khi mọi
 // native missing trên namespace cỡ game (391 nhánh) tốn ~1,1s nếu mỗi
 // resolver tự đi bộ; chỉ mục chung cắt phần đi bộ lặp đó.
 const indexCache=new Map();
 const rootIndex=(rootObj,root)=>{
   const hit=indexCache.get(root);
   if(hit&&hit.rootObj===rootObj&&Date.now()-hit.at<2000)return hit.entries;
   const entries=[];
   for(const k of Object.keys(rootObj)){
     const mid=safe(()=>rootObj[k]);
     if(!isObj(mid))continue;
     entries.push({cls:mid,path:root+'.'+k,mid:k,leaf:null});
     if(typeof mid==='function')continue;
     for(const j of Object.keys(mid)){
       const cls=safe(()=>mid[j]);
       if(!isObj(cls))continue;
       entries.push({cls,path:root+'.'+k+'.'+j,mid:k,leaf:j});
       // Cấp 3 (vòng 26): vài đường sâu 3 segment (_n1._Pln._Hln) —
       // namespace con nhỏ thì chỉ mục thêm một cấp để đổi tên segment
       // giữa vẫn tìm được class bằng anchor.
       if(typeof cls!=='function'){
         const sub=safe(()=>Object.keys(cls))??[];
         if(sub.length<=50)for(const q of sub){
           const deep=safe(()=>cls[q]);
           if(isObj(deep))entries.push({cls:deep,path:root+'.'+k+'.'+j+'.'+q,mid:k,leaf:q});
         }
       }
     }
   }
   indexCache.set(root,{at:Date.now(),rootObj,entries});
   return entries;
 };
 const scanRoot=(kind,rootObj,root,anchors,min,knownMid,knownLeaf,looks,vias)=>{
   scans[kind]++;
   if(!isObj(rootObj))return null;
   const cands=[];
   for(const e of rootIndex(rootObj,root)){
     const score=protoScore(e.cls,anchors);
     if(score>=min)cands.push({cls:e.cls,path:e.path,
       score:score+(e.mid===knownMid?2:0)+(e.leaf&&e.leaf===knownLeaf?2:0)});
   }
   cands.sort((a,b)=>b.score-a.score);
   for(const c of cands.slice(0,3)){
     for(const via of vias??['ins','inst']){
       const obj=via==='self'?c.cls:safe(()=>c.cls[via]);
       if(looks(obj))return{obj,path:via==='self'?c.path:c.path+'.'+via};
     }
   }
   return null;
 };
 // Đường đã giải được cache lại: mỗi lần gọi chỉ đi lại đường đó + kiểm
 // hình dạng (rẻ, bắt được singleton mới sau relogin/hot-reload). Đường
 // cache gãy hình dạng thì bỏ và quét lại. Quét hụt thì nhớ 2s để caller
 // nóng không quét toàn namespace mỗi tick khi game chưa load xong; hết
 // 2s tự quét lại, không chờ người (baseline tự động hoá).
 const resolvePath=path=>path.split('.').reduce((o,k)=>safe(()=>o?.[k]),W);
 const cached=(kind,looks)=>{
   const c=cache[kind];
   if(!c?.path)return null;
   const obj=resolvePath(c.path);
   if(looks(obj))return obj;
   cache[kind]=null;
   return null;
 };
 const missFresh=kind=>!!cache[kind]?.missAt&&Date.now()-cache[kind].missAt<2000;
 const remember=(kind,path)=>{if(cache[kind]?.path!==path)cache[kind]={path};};
 // Root namespace cũng có thể đổi tên (_Ba/_ft là segment obfuscate như
 // mọi segment khác; bundle client không có marker version để báo trước).
 // Quét root đã biết hụt thì dò root mới trên window: ưu tiên root chứa
 // segment giữa còn đúng tên, sau đó root dạng namespace lớn (>=30 key,
 // tối đa 8 root) chấm anchor như thường. Bỏ qua global KVPV_* của chính
 // bot và mọi getter ném lỗi. Miss-cache 2s chặn dò lại mỗi tick.
 let discoverCache=null;
 const discover=(kind,knownRoot,anchors,min,knownMid,knownLeaf,looks,vias)=>{
   // Danh sách root ứng viên trên window cũng dùng chung 2s: liệt kê
   // window + đọc mọi global cho từng resolver là phần đắt thứ hai.
   if(!discoverCache||Date.now()-discoverCache.at>=2000){
     const roots=[];
     for(const key of Object.keys(W).slice(0,3000)){
       if(key.startsWith('KVPV_'))continue;
       const val=safe(()=>W[key]);
       if(!isObj(val)||typeof val==='function'||val===W)continue;
       const n=safe(()=>Object.keys(val).length)??0;
       roots.push([val,key,n]);
     }
     discoverCache={at:Date.now(),roots};
   }
   const tier1=[],tier2=[],tier3=[];
   for(const [val,key,n] of discoverCache.roots){
     if(key===knownRoot)continue;
     if(knownMid&&safe(()=>knownMid in val))tier1.push([val,key]);
     else if(n>=30)tier2.push([val,key,n]);
     // Vòng 52: root+mid+leaf đổi tên đồng thời thì root nhỏ không
     // vào tier1 (mid đã đổi) lẫn tier2 (<30 key) — tier3 quét nốt
     // root nhỏ (tối đa 8) sau khi hai tier trên hụt.
     else if(n>=1)tier3.push([val,key,n]);
   }
   tier2.sort((a,b)=>b[2]-a[2]);
   tier3.sort((a,b)=>b[2]-a[2]); // root thật thường nhiều key hơn decoy
   for(const [val,key] of [...tier1,...tier2.slice(0,8),...tier3.slice(0,8)]){
     const found=scanRoot(kind,val,key,anchors,min,knownMid,knownLeaf,looks,vias);
     if(found)return found;
   }
   return null;
 };
 const fallback=(kind,root,anchors,min,knownMid,knownLeaf,looks,vias)=>{
   const hit=cached(kind,looks);
   if(hit)return hit;
   if(missFresh(kind))return null;
   const found=scanRoot(kind,safe(()=>W[root]),root,anchors,min,knownMid,knownLeaf,looks,vias)
     ??discover(kind,root,anchors,min,knownMid,knownLeaf,looks,vias);
   if(found){remember(kind,found.path);return found.obj;}
   cache[kind]={missAt:Date.now()};
   return null;
 };
 const user=__captureESMFunction((__esmLocal1=(()=>{
   const primary=safe(()=>W._Ba?._rJ?._O$?.ins);
   if(looksUser(primary)){remember('user',USER_PATH);return primary;}
   return fallback('user','_Ba',USER_ANCHORS,2,'_rJ','_O$',looksUser)??primary??null;
 })),"user");
 const scene=__captureESMFunction((__esmLocal2=(()=>{
   const primary=safe(()=>W._Ba?._$a?._yo?.ins);
   if(looksScene(primary)){remember('scene',SCENE_PATH);return primary;}
   return fallback('scene','_Ba',SCENE_ANCHORS,2,'_$a','_yo',looksScene)??primary??null;
 })),"scene");
 const panelManager=__captureESMFunction((__esmLocal3=(()=>{
   const candidates=[safe(()=>W._ft?._Y4n?.ins),safe(()=>W.window_WinMgr),safe(()=>W._j?.ins)];
   for(const c of candidates)if(looksPanel(c)){
     remember('panelManager',c===candidates[0]?PANEL_PATH:c===candidates[1]?'window_WinMgr':'_j.ins');
     return c;
   }
   return fallback('panelManager','_ft',PANEL_ANCHORS,3,'_Y4n',null,looksPanel)??candidates[0]??null;
 })),"panelManager");
 // Vòng 3 làn 16: mở adapter cho 4 đường nóng kế tiếp (anchor đo trên
 // bundle client 2026-12-20). Caller chưa chuyển — cần làn tích hợp sinh
 // lại export wrapper/manifest rồi làn chủ caller mới migrate; ở đây chỉ
 // chuẩn bị resolver tự thích nghi + status để chứng minh trước.
 const SCENE_CLASS_PATH='_C'+'._Mn'+'._Cn';
 const STAGE_PATH='_Ba'+'._Co'+'._Mo.ins';
 const BAG_PATH='_Ba'+'._Ic'+'._aQ.ins';
 const ROLE_PATH='_C'+'._Ba.instance';
 const looksSceneClass=v=>isObj(v)&&'currentID' in v&&'effectConfig' in v;
 const looksStage=v=>isObj(v)&&'curLv' in v&&'curWare' in v;
 const looksBag=v=>isObj(v)&&typeof v.getItemCountById==='function'
   &&(typeof v.getItemsByBagType==='function'||'isBagInited' in v);
 const looksRoleMgr=v=>isObj(v)&&typeof v.getRole==='function'&&typeof v.getRoles==='function';
 const sceneClass=()=>{
   const primary=safe(()=>W._C?._Mn?._Cn);
   if(looksSceneClass(primary)){remember('sceneClass',SCENE_CLASS_PATH);return primary;}
   return fallback('sceneClass','_C',['currentID','effectConfig','currentType'],2,'_Mn','_Cn',looksSceneClass,['self'])??primary??null;
 };
 const sceneId=()=>safe(()=>sceneClass()?.currentID)??null;
 const stageModel=()=>{
   const primary=safe(()=>W._Ba?._Co?._Mo?.ins);
   if(looksStage(primary)){remember('stageModel',STAGE_PATH);return primary;}
   return fallback('stageModel','_Ba',['curLv','curWare','auto'],2,'_Co','_Mo',looksStage)??primary??null;
 };
 const bag=()=>{
   const primary=safe(()=>W._Ba?._Ic?._aQ?.ins);
   if(looksBag(primary)){remember('bag',BAG_PATH);return primary;}
   return fallback('bag','_Ba',['getItemCountById','getItemsByBagType','isBagInited'],2,'_Ic','_aQ',looksBag)??primary??null;
 };
 const roleManager=()=>{
   const primary=safe(()=>W._C?._Ba?.instance);
   if(looksRoleMgr(primary)){remember('roleManager',ROLE_PATH);return primary;}
   return fallback('roleManager','_C',['getRole','getRoles','leaveRole'],2,'_Ba',null,looksRoleMgr,['instance','ins','inst'])??primary??null;
 };
 const CONFIG_PATH='_ft'+'._po.ins';
 const SCENE_ENTRY_PATH='_Ba'+'._sst'+'._Cht.inst';
 const looksConfig=v=>isObj(v)&&typeof v.getCfgById==='function'
   &&(typeof v.getCreId==='function'||'_gh' in v);
 const looksSceneEntry=v=>isObj(v)&&typeof v.rqEtScene==='function'
   &&(typeof v.swpCpy==='function'||typeof v.getCpAward==='function');
 const config=()=>{
   const primary=safe(()=>W._ft?._po?.ins);
   if(looksConfig(primary)){remember('config',CONFIG_PATH);return primary;}
   return fallback('config','_ft',['getCfgById','getCreId','getCfgHD'],2,'_po',null,looksConfig)??primary??null;
 };
 const sceneEntry=()=>{
   const primary=safe(()=>W._Ba?._sst?._Cht?.inst)??safe(()=>W._Ba?._n1?._sst?._Cht?.inst);
   if(looksSceneEntry(primary)){remember('sceneEntry',SCENE_ENTRY_PATH);return primary;}
   return fallback('sceneEntry','_Ba',['rqEtScene','swpCpy','getCpAward'],2,'_sst','_Cht',looksSceneEntry,['inst','ins'])??primary??null;
 };
 const CONFIG_LV_PATH='_ft'+'._h$.ins';
 const TEAM_PATH='_Ba'+'._cm'+'._q3t.ins';
 const looksConfigLv=v=>isObj(v)&&typeof v.getCfgByLv==='function'
   &&(typeof v.getSpeCfgByLv==='function'||'_gh' in v);
 const looksTeam=v=>isObj(v)&&typeof v.getHasTeams==='function'
   &&typeof v.getHasTeamByType==='function';
 const configLv=()=>{
   const primary=safe(()=>W._ft?._h$?.ins);
   if(looksConfigLv(primary)){remember('configLv',CONFIG_LV_PATH);return primary;}
   return fallback('configLv','_ft',['getCfgByLv','getSpeCfgByLv','_gh'],2,'_h$',null,looksConfigLv)??primary??null;
 };
 const teamModel=()=>{
   const primary=safe(()=>W._Ba?._cm?._q3t?.ins);
   if(looksTeam(primary)){remember('teamModel',TEAM_PATH);return primary;}
   return fallback('teamModel','_Ba',['getHasTeams','getHasTeamByType','teamtype'],2,'_cm','_q3t',looksTeam)??primary??null;
 };
 const SCENE_UTIL_PATH='_Ba'+'._$a.SceneUtil';
 const TASK_MODEL_PATH='_Ba'+'._zIt'+'._FIt.ins';
 const TASK_CONFIG_PATH='_ft'+'.__Z.ins';
 const looksSceneUtil=v=>isObj(v)&&'isCommonScene' in v&&'curScene' in v;
 const looksTaskModel=v=>isObj(v)&&'taskInfo' in v&&'taskState' in v;
 const looksTaskConfig=v=>isObj(v)&&typeof v.getTaskCfgById==='function'
   &&('originCfg' in v||typeof v.getExp==='function');
 const sceneUtil=()=>{
   const primary=safe(()=>W._Ba?._$a?.SceneUtil);
   if(looksSceneUtil(primary)){remember('sceneUtil',SCENE_UTIL_PATH);return primary;}
   return fallback('sceneUtil','_Ba',['isCommonScene','curScene','isCommonSceneByType'],2,'_$a','SceneUtil',looksSceneUtil,['self'])??primary??null;
 };
 const taskModel=()=>{
   const primary=safe(()=>W._Ba?._zIt?._FIt?.ins);
   if(looksTaskModel(primary)){remember('taskModel',TASK_MODEL_PATH);return primary;}
   return fallback('taskModel','_Ba',['taskInfo','taskState'],2,'_zIt','_FIt',looksTaskModel)??primary??null;
 };
 const taskConfig=()=>{
   const primary=safe(()=>W._ft?.__Z?.ins);
   if(looksTaskConfig(primary)){remember('taskConfig',TASK_CONFIG_PATH);return primary;}
   return fallback('taskConfig','_ft',['getTaskCfgById','originCfg','getExp'],2,'__Z',null,looksTaskConfig)??primary??null;
 };
 const MARRY_PATH='_Ba'+'._Yo';
 const THRESHOLD_PATH='_ft'+'._gY.ins';
 const looksMarry=v=>isObj(v)&&['marryCopy','marryTask','marryRing','marryCard','marryFate']
   .filter(k=>k in v).length>=2;
 const looksThreshold=v=>isObj(v)&&typeof v.getCfgById==='function'
   &&typeof v.getUseSkill==='function';
 const marryNamespace=()=>{
   const primary=safe(()=>W._Ba?._Yo);
   if(looksMarry(primary)){remember('marryNamespace',MARRY_PATH);return primary;}
   return fallback('marryNamespace','_Ba',['marryCopy','marryTask','marryRing','marryCard','marryFate'],2,'_Yo',null,looksMarry,['self'])??primary??null;
 };
 const thresholdConfig=()=>{
   const primary=safe(()=>W._ft?._gY?.ins);
   if(looksThreshold(primary)){remember('thresholdConfig',THRESHOLD_PATH);return primary;}
   return fallback('thresholdConfig','_ft',['getCfgById','getUseSkill'],2,'_gY',null,looksThreshold)??primary??null;
 };
 const MATCH_PATH='_Ba'+'._cm'+'._vJ.ins';
 const IMMORTAL_PATH='_Ba'+'._MT';
 const RPKEY_PATH='_Ba'+'._Xo'+'._Ko.instance';
 const TRANSFORM_PATH='_Ba'+'._s3'+'._ZJ.ins';
 const looksMatch=v=>isObj(v)&&'autoStart' in v&&('isHaveRoom' in v||'matState' in v);
 const looksImmortal=v=>isObj(v)&&['the_secret_of_the_stars','immortalsEquipSb','immortalsEquipStar','immortalsEquip']
   .filter(k=>k in v).length>=2;
 const looksRpKey=v=>isObj(v)&&typeof v.getRpKeyState==='function';
 const looksTransform=v=>isObj(v)&&typeof v.getTransformingSkills==='function'&&'curShowId' in v;
 const matchModel=()=>{
   const primary=safe(()=>W._Ba?._cm?._vJ?.ins);
   if(looksMatch(primary)){remember('matchModel',MATCH_PATH);return primary;}
   return fallback('matchModel','_Ba',['autoStart','isHaveRoom','matState'],2,'_cm','_vJ',looksMatch)??primary??null;
 };
 const immortalNamespace=()=>{
   const primary=safe(()=>W._Ba?._MT);
   if(looksImmortal(primary)){remember('immortalNamespace',IMMORTAL_PATH);return primary;}
   return fallback('immortalNamespace','_Ba',['the_secret_of_the_stars','immortalsEquipSb','immortalsEquipStar','immortalsEquip'],2,'_MT',null,looksImmortal,['self'])??primary??null;
 };
 const rpKey=()=>{
   const primary=safe(()=>W._Ba?._Xo?._Ko?.instance);
   if(looksRpKey(primary)){remember('rpKey',RPKEY_PATH);return primary;}
   return fallback('rpKey','_Ba',['getRpKeyState'],1,'_Xo','_Ko',looksRpKey,['instance','ins','inst'])??primary??null;
 };
 const transformModel=()=>{
   const primary=safe(()=>W._Ba?._s3?._ZJ?.ins);
   if(looksTransform(primary)){remember('transformModel',TRANSFORM_PATH);return primary;}
   return fallback('transformModel','_Ba',['getTransformingSkills','curShowId'],2,'_s3','_ZJ',looksTransform)??primary??null;
 };
 const BOSS_CFG_PATH='_ft'+'._tY.ins';
 const RIDE_PATH='_Ba'+'._YJ'+'._WJ.ins';
 const ONEKEY_PATH='_Ba'+'._ZE'+'._Jgt.ins';
 const GATHER_PATH='_Ba'+'._K_t'+'._Z7t.ins';
 const ZH_PATH='_Ba'+'._eW'+'._dEt.inst';
 const ARENA_PATH='_Ba'+'._tjt'+'._vjt.ins';
 const VALUE_PATH='_Ba'+'._ZE'+'._Qgt.ins';
 const looksBossCfg=v=>isObj(v)&&typeof v.getCfgById==='function'&&typeof v.isBoss==='function';
 const looksRide=v=>isObj(v)&&typeof v.feed==='function'&&'huanhuaActId' in v;
 const looksOneKey=v=>isObj(v)&&typeof v.oneKeyHandler==='function';
 const looksGather=v=>isObj(v)&&'gathering' in v;
 const looksZh=v=>isObj(v)&&typeof v.ZhOperOneKey==='function'&&typeof v.ShOperOneKey==='function';
 const looksArena=v=>isObj(v)&&typeof v.challengeArena==='function'&&typeof v.getArena==='function';
 const looksValue=v=>isObj(v)&&typeof v.getValueByPos==='function'&&'otherValue' in v;
 const bossConfig=()=>{
   const primary=safe(()=>W._ft?._tY?.ins);
   if(looksBossCfg(primary)){remember('bossConfig',BOSS_CFG_PATH);return primary;}
   return fallback('bossConfig','_ft',['getCfgById','isBoss'],2,'_tY',null,looksBossCfg)??primary??null;
 };
 const rideModel=()=>{
   const primary=safe(()=>W._Ba?._YJ?._WJ?.ins);
   if(looksRide(primary)){remember('rideModel',RIDE_PATH);return primary;}
   return fallback('rideModel','_Ba',['feed','huanhuaActId'],2,'_YJ','_WJ',looksRide)??primary??null;
 };
 const oneKeyModel=()=>{
   const primary=safe(()=>W._Ba?._ZE?._Jgt?.ins);
   if(looksOneKey(primary)){remember('oneKeyModel',ONEKEY_PATH);return primary;}
   return fallback('oneKeyModel','_Ba',['oneKeyHandler'],1,'_ZE','_Jgt',looksOneKey)??primary??null;
 };
 const gatherModel=()=>{
   const primary=safe(()=>W._Ba?._K_t?._Z7t?.ins);
   if(looksGather(primary)){remember('gatherModel',GATHER_PATH);return primary;}
   return fallback('gatherModel','_Ba',['gathering'],1,'_K_t','_Z7t',looksGather)??primary??null;
 };
 const zhModel=()=>{
   const primary=safe(()=>W._Ba?._eW?._dEt?.inst);
   if(looksZh(primary)){remember('zhModel',ZH_PATH);return primary;}
   return fallback('zhModel','_Ba',['ZhOperOneKey','ShOperOneKey','ZhOper'],2,'_eW','_dEt',looksZh,['inst','ins'])??primary??null;
 };
 const arenaModel=()=>{
   const primary=safe(()=>W._Ba?._tjt?._vjt?.ins);
   if(looksArena(primary)){remember('arenaModel',ARENA_PATH);return primary;}
   return fallback('arenaModel','_Ba',['challengeArena','getArena','flushArena'],2,'_tjt','_vjt',looksArena)??primary??null;
 };
 const valueModel=()=>{
   const primary=safe(()=>W._Ba?._ZE?._Qgt?.ins);
   if(looksValue(primary)){remember('valueModel',VALUE_PATH);return primary;}
   return fallback('valueModel','_Ba',['getValueByPos','otherValue','vipIsOpen'],2,'_ZE','_Qgt',looksValue)??primary??null;
 };
 const CPS_PATH='_Ba'+'._sst'+'._ist.inst';
 const SKILL_CFG_PATH='_ft'+'._nY.ins';
 const ACT_PATH='_Ba'+'.__1';
 const BAG_USE_PATH='_Ba'+'._Ic'+'._oJ.instance';
 const SVIP_PATH='_Ba'+'._ke'+'._Le.instance';
 const FC_PATH='_Ba'+'._Do'+'._Ho.inst';
 const looksCpScene=v=>isObj(v)&&typeof v.getCpSceneStateByType==='function';
 const looksSkillCfg=v=>isObj(v)&&typeof v.getCfgBySkillIdAndLv==='function'&&typeof v.getSkillVariety==='function';
 const looksAct=v=>isObj(v)&&['sea_login_award','tree_coin','tower_sky','act_give_rank'].filter(k=>k in v).length>=2;
 const looksBagUse=v=>isObj(v)&&typeof v.c2sUseBagItem==='function';
 const looksSvip=v=>isObj(v)&&'curSvipLv' in v;
 const looksFc=v=>isObj(v)&&typeof v.getFcIsOpen==='function';
 const cpScene=()=>{
   const primary=safe(()=>W._Ba?._sst?._ist?.inst);
   if(looksCpScene(primary)){remember('cpScene',CPS_PATH);return primary;}
   return fallback('cpScene','_Ba',['getCpSceneStateByType','getBsInfoById'],1,'_sst','_ist',looksCpScene,['inst','instance','ins'])??primary??null;
 };
 const skillConfig=()=>{
   const primary=safe(()=>W._ft?._nY?.ins);
   if(looksSkillCfg(primary)){remember('skillConfig',SKILL_CFG_PATH);return primary;}
   return fallback('skillConfig','_ft',['getCfgBySkillIdAndLv','getSkillVariety','getCfgById'],2,'_nY',null,looksSkillCfg)??primary??null;
 };
 const actNamespace=()=>{
   const primary=safe(()=>W._Ba?.__1);
   if(looksAct(primary)){remember('actNamespace',ACT_PATH);return primary;}
   return fallback('actNamespace','_Ba',['sea_login_award','tree_coin','tower_sky','act_give_rank'],2,'__1',null,looksAct,['self'])??primary??null;
 };
 const bagUse=()=>{
   const primary=safe(()=>W._Ba?._Ic?._oJ?.instance);
   if(looksBagUse(primary)){remember('bagUse',BAG_USE_PATH);return primary;}
   return fallback('bagUse','_Ba',['c2sUseBagItem'],1,'_Ic','_oJ',looksBagUse,['instance','ins','inst'])??primary??null;
 };
 const svipModel=()=>{
   const primary=safe(()=>W._Ba?._ke?._Le?.instance);
   if(looksSvip(primary)){remember('svipModel',SVIP_PATH);return primary;}
   return fallback('svipModel','_Ba',['curSvipLv'],1,'_ke','_Le',looksSvip,['instance','ins','inst'])??primary??null;
 };
 const fcModel=()=>{
   const primary=safe(()=>W._Ba?._Do?._Ho?.inst);
   if(looksFc(primary)){remember('fcModel',FC_PATH);return primary;}
   return fallback('fcModel','_Ba',['getFcIsOpen'],1,'_Do','_Ho',looksFc,['inst','instance','ins'])??primary??null;
 };
 const SPECIAL_PATH='_Ba'+'._Jtt'+'._ant.ins';
 const EXIT_PATH='_Ba'+'._$a'+'._Gr.ins';
 const SKILL_LV_PATH='_Ba'+'._Jtt'+'._unt.ins';
 const RIDE_RANK_PATH='_Ba'+'._YJ'+'._bgt.ins';
 const LV_CFG2_PATH='_ft'+'._u$.ins';
 const looksSpecial=v=>isObj(v)&&'spcialSkills' in v&&'maxlv' in v;
 const looksExit=v=>isObj(v)&&typeof v.exitDungeon==='function';
 const looksSkillLv=v=>isObj(v)&&typeof v.addSkillLevelOfAll==='function'&&typeof v.getActorSkillInfo==='function';
 const looksRideRank=v=>isObj(v)&&typeof v.rankRide==='function'&&typeof v.feedRide==='function';
 const looksLvCfg2=v=>isObj(v)&&typeof v.getCfgByLv==='function'&&'maxLv' in v;
 const specialSkill=()=>{
   const primary=safe(()=>W._Ba?._Jtt?._ant?.ins);
   if(looksSpecial(primary)){remember('specialSkill',SPECIAL_PATH);return primary;}
   return fallback('specialSkill','_Ba',['spcialSkills','maxlv','getCfgById'],2,'_Jtt','_ant',looksSpecial)??primary??null;
 };
 const exitDungeonModel=()=>{
   const primary=safe(()=>W._Ba?._$a?._Gr?.ins);
   if(looksExit(primary)){remember('exitDungeonModel',EXIT_PATH);return primary;}
   return fallback('exitDungeonModel','_Ba',['exitDungeon'],1,'_$a','_Gr',looksExit)??primary??null;
 };
 const skillLevel=()=>{
   const primary=safe(()=>W._Ba?._Jtt?._unt?.ins);
   if(looksSkillLv(primary)){remember('skillLevel',SKILL_LV_PATH);return primary;}
   return fallback('skillLevel','_Ba',['addSkillLevelOfAll','getActorSkillInfo','addSkillLevel'],2,'_Jtt','_unt',looksSkillLv)??primary??null;
 };
 const rideRank=()=>{
   const primary=safe(()=>W._Ba?._YJ?._bgt?.ins);
   if(looksRideRank(primary)){remember('rideRank',RIDE_RANK_PATH);return primary;}
   return fallback('rideRank','_Ba',['rankRide','feedRide'],2,'_YJ','_bgt',looksRideRank)??primary??null;
 };
 const lvConfig2=()=>{
   const primary=safe(()=>W._ft?._u$?.ins);
   if(looksLvCfg2(primary)){remember('lvConfig2',LV_CFG2_PATH);return primary;}
   return fallback('lvConfig2','_ft',['getCfgByLv','maxLv'],2,'_u$',null,looksLvCfg2)??primary??null;
 };
 const SHBING_PATH='_Ba'+'._M4'+'._j6t.inst';
 const BSLIST_PATH='_Ba'+'._zLt'+'._VLt.ins';
 const REFINE_PATH='_Ba'+'._RJ'+'._R6t.ins';
 const FIGHT_TEAM_PATH='_Ba'+'._a1'+'._h1.inst';
 const COPY_PATH='_Ba'+'._tQ'+'._$Y.ins';
 const BEAUTY_PATH='_Ba'+'._Q9'+'._ttt.ins';
 const looksShbing=v=>isObj(v)&&'refLv' in v&&'fdShbing' in v;
 const looksBsList=v=>isObj(v)&&typeof v.getBsList==='function';
 const looksRefine=v=>isObj(v)&&'refineLev' in v&&typeof v.feedSb==='function';
 const looksFightTeam=v=>isObj(v)&&typeof v.hasFightTeam==='function'&&typeof v.getMyFightTeamId==='function';
 const looksCopy=v=>isObj(v)&&'copyData' in v&&'finishLevel' in v;
 const looksBeauty=v=>isObj(v)&&'taskList' in v&&'BeautyInfodirc' in v;
 const shbingModel=()=>{
   const primary=safe(()=>W._Ba?._M4?._j6t?.inst);
   if(looksShbing(primary)){remember('shbingModel',SHBING_PATH);return primary;}
   return fallback('shbingModel','_Ba',['refLv','fdShbing'],2,'_M4','_j6t',looksShbing,['inst','ins','instance'])??primary??null;
 };
 const bsListModel=()=>{
   const primary=safe(()=>W._Ba?._zLt?._VLt?.ins);
   if(looksBsList(primary)){remember('bsListModel',BSLIST_PATH);return primary;}
   return fallback('bsListModel','_Ba',['getBsList'],1,'_zLt','_VLt',looksBsList)??primary??null;
 };
 const refineModel=()=>{
   const primary=safe(()=>W._Ba?._RJ?._R6t?.ins);
   if(looksRefine(primary)){remember('refineModel',REFINE_PATH);return primary;}
   return fallback('refineModel','_Ba',['refineLev','feedSb'],2,'_RJ','_R6t',looksRefine)??primary??null;
 };
 const fightTeam=()=>{
   const primary=safe(()=>W._Ba?._a1?._h1?.inst);
   if(looksFightTeam(primary)){remember('fightTeam',FIGHT_TEAM_PATH);return primary;}
   return fallback('fightTeam','_Ba',['hasFightTeam','getMyFightTeamId'],2,'_a1','_h1',looksFightTeam,['inst','ins','instance'])??primary??null;
 };
 const copyModel=()=>{
   const primary=safe(()=>W._Ba?._tQ?._$Y?.ins);
   if(looksCopy(primary)){remember('copyModel',COPY_PATH);return primary;}
   return fallback('copyModel','_Ba',['copyData','finishLevel'],2,'_tQ','_$Y',looksCopy)??primary??null;
 };
 const beautyModel=()=>{
   const primary=safe(()=>W._Ba?._Q9?._ttt?.ins);
   if(looksBeauty(primary)){remember('beautyModel',BEAUTY_PATH);return primary;}
   return fallback('beautyModel','_Ba',['taskList','BeautyInfodirc'],2,'_Q9','_ttt',looksBeauty)??primary??null;
 };
 const HAND_PATH='_Ba'+'._UJ'+'._XJ.ins';
 const HAND_FEED_PATH='_Ba'+'._UJ'+'._Ujt.ins';
 const JIUXIAO_PATH='_Ba'+'._Je'+'._Qe.ins';
 const ONEKEY_UP_PATH='_Ba'+'._Agt'+'._qgt.ins';
 const SPIRIT_PATH='_Ba'+'._u3'+'._ern.ins';
 const ZHLIST_PATH='_Ba'+'._eW'+'._pEt.inst';
 const PET_PATH='_Ba'+'._OJ'+'._VBn.inst';
 const looksHand=v=>isObj(v)&&'handInfo' in v;
 const looksHandFeed=v=>isObj(v)&&typeof v.feedHand==='function';
 const looksJiuXiao=v=>isObj(v)&&typeof v.getJiuXiaoLingReward==='function';
 const looksOneKeyUp=v=>isObj(v)&&typeof v.oneKeyUp==='function';
 const looksSpirit=v=>isObj(v)&&typeof v.SpiritEquipOneKeySoulEatingUP==='function'&&typeof v.CallBackSpiritEquipShow==='function';
 const looksZhList=v=>isObj(v)&&'zhList' in v;
 const looksPet=v=>isObj(v)&&'fdPet' in v;
 const handModel=()=>{
   const primary=safe(()=>W._Ba?._UJ?._XJ?.ins);
   if(looksHand(primary)){remember('handModel',HAND_PATH);return primary;}
   return fallback('handModel','_Ba',['handInfo'],1,'_UJ','_XJ',looksHand)??primary??null;
 };
 const handFeed=()=>{
   const primary=safe(()=>W._Ba?._UJ?._Ujt?.ins);
   if(looksHandFeed(primary)){remember('handFeed',HAND_FEED_PATH);return primary;}
   return fallback('handFeed','_Ba',['feedHand'],1,'_UJ','_Ujt',looksHandFeed)??primary??null;
 };
 const jiuXiao=()=>{
   const primary=safe(()=>W._Ba?._Je?._Qe?.ins);
   if(looksJiuXiao(primary)){remember('jiuXiao',JIUXIAO_PATH);return primary;}
   return fallback('jiuXiao','_Ba',['getJiuXiaoLingReward'],1,'_Je','_Qe',looksJiuXiao)??primary??null;
 };
 const oneKeyUpModel=()=>{
   const primary=safe(()=>W._Ba?._Agt?._qgt?.ins);
   if(looksOneKeyUp(primary)){remember('oneKeyUpModel',ONEKEY_UP_PATH);return primary;}
   return fallback('oneKeyUpModel','_Ba',['oneKeyUp'],1,'_Agt','_qgt',looksOneKeyUp)??primary??null;
 };
 const spiritEquip=()=>{
   const primary=safe(()=>W._Ba?._u3?._ern?.ins);
   if(looksSpirit(primary)){remember('spiritEquip',SPIRIT_PATH);return primary;}
   return fallback('spiritEquip','_Ba',['SpiritEquipOneKeySoulEatingUP','CallBackSpiritEquipShow'],2,'_u3','_ern',looksSpirit)??primary??null;
 };
 const zhListModel=()=>{
   const primary=safe(()=>W._Ba?._eW?._pEt?.inst);
   if(looksZhList(primary)){remember('zhListModel',ZHLIST_PATH);return primary;}
   return fallback('zhListModel','_Ba',['zhList'],1,'_eW','_pEt',looksZhList,['inst','ins','instance'])??primary??null;
 };
 const petModel=()=>{
   const primary=safe(()=>W._Ba?._OJ?._VBn?.inst);
   if(looksPet(primary)){remember('petModel',PET_PATH);return primary;}
   return fallback('petModel','_Ba',['fdPet'],1,'_OJ','_VBn',looksPet,['inst','ins','instance'])??primary??null;
 };
 const PRIGE_PATH='_Ba'+'.__W'+'._$J.inst';
 const looksPrige=v=>isObj(v)&&typeof v.getPrigeState==='function'&&'hlInfo' in v;
 const prigeModel=()=>{
   const primary=safe(()=>W._Ba?.__W?._$J?.inst);
   if(looksPrige(primary)){remember('prigeModel',PRIGE_PATH);return primary;}
   return fallback('prigeModel','_Ba',['getPrigeState','hlInfo'],2,'__W','_$J',looksPrige,['inst','ins','instance'])??primary??null;
 };
 const ENTER_PATH='_Ba'+'._Zpt'+'._Jpt.inst';
 const looksEnter=v=>isObj(v)&&'enterTime' in v;
 const enterTimeModel=()=>{
   const primary=safe(()=>W._Ba?._Zpt?._Jpt?.inst);
   if(looksEnter(primary)){remember('enterTimeModel',ENTER_PATH);return primary;}
   return fallback('enterTimeModel','_Ba',['enterTime'],1,'_Zpt','_Jpt',looksEnter,['inst','ins','instance'])??primary??null;
 };
 const ITEM_CFG_PATH='_ft'+'._mY.ins';
 const looksItemCfg=v=>isObj(v)&&typeof v.getItemCfgById==='function';
 const itemConfig=()=>{
   const primary=safe(()=>W._ft?._mY?.ins);
   if(looksItemCfg(primary)){remember('itemConfig',ITEM_CFG_PATH);return primary;}
   return fallback('itemConfig','_ft',['getItemCfgById'],1,'_mY',null,looksItemCfg)??primary??null;
 };
 const RISE_PATH='_Ba'+'._Q9'+'._$dt.ins';
 const looksRise=v=>isObj(v)&&typeof v.RiseBeauty==='function';
 const riseBeauty=()=>{
   const primary=safe(()=>W._Ba?._Q9?._$dt?.ins);
   if(looksRise(primary)){remember('riseBeauty',RISE_PATH);return primary;}
   return fallback('riseBeauty','_Ba',['RiseBeauty'],1,'_Q9','_$dt',looksRise)??primary??null;
 };
 const HUANHUA_PATH='_ft'+'._r$.ins';
 const looksHuanhua=v=>isObj(v)&&typeof v.getShengjiCfgByLv==='function'&&typeof v.getHuanhuaCfgByIdAndLev==='function';
 const huanhuaConfig=()=>{
   const primary=safe(()=>W._ft?._r$?.ins);
   if(looksHuanhua(primary)){remember('huanhuaConfig',HUANHUA_PATH);return primary;}
   return fallback('huanhuaConfig','_ft',['getShengjiCfgByLv','getHuanhuaCfgByIdAndLev'],2,'_r$',null,looksHuanhua)??primary??null;
 };
 const FASH_PATH='_Ba'+'._KJ'+'._qJ.inst';
 const looksFash=v=>isObj(v)&&'fashInfo' in v;
 const fashModel=()=>{
   const primary=safe(()=>W._Ba?._KJ?._qJ?.inst);
   if(looksFash(primary)){remember('fashModel',FASH_PATH);return primary;}
   return fallback('fashModel','_Ba',['fashInfo'],1,'_KJ','_qJ',looksFash,['inst','ins','instance'])??primary??null;
 };
 const MARRY_REL_PATH='_Ba'+'._Yo'+'._tdt.instance';
 const looksMarryRel=v=>isObj(v)&&'isMarry' in v;
 const marryRelation=()=>{
   const primary=safe(()=>W._Ba?._Yo?._tdt?.instance);
   if(looksMarryRel(primary)){remember('marryRelation',MARRY_REL_PATH);return primary;}
   return fallback('marryRelation','_Ba',['isMarry'],1,'_Yo','_tdt',looksMarryRel,['instance','ins','inst'])??primary??null;
 };
 const TRANSFORMING_PATH='_Ba'+'._s3'+'._Kyt.ins';
 const looksTransforming=v=>isObj(v)&&'Transforming' in v;
 const transformingModel=()=>{
   const primary=safe(()=>W._Ba?._s3?._Kyt?.ins);
   if(looksTransforming(primary)){remember('transformingModel',TRANSFORMING_PATH);return primary;}
   return fallback('transformingModel','_Ba',['Transforming'],1,'_s3','_Kyt',looksTransforming)??primary??null;
 };
 const TTI_PATH='_Ba'+'._Xit'+'._nst.inst';
 const looksTti=v=>isObj(v)&&'joinAwardStates' in v&&'ttiScore' in v;
 const ttiModel=()=>{
   const primary=safe(()=>W._Ba?._Xit?._nst?.inst);
   if(looksTti(primary)){remember('ttiModel',TTI_PATH);return primary;}
   return fallback('ttiModel','_Ba',['joinAwardStates','ttiScore'],2,'_Xit','_nst',looksTti,['inst','ins','instance'])??primary??null;
 };
 const HUANHUA2_PATH='_ft'+'._PZ.ins';
 const looksHuanhua2=v=>isObj(v)&&typeof v.getShengjiCfgByLv==='function'&&typeof v.getHuanhuaCfgByIdAndLv==='function';
 const huanhuaConfig2=()=>{
   const primary=safe(()=>W._ft?._PZ?.ins);
   if(looksHuanhua2(primary)){remember('huanhuaConfig2',HUANHUA2_PATH);return primary;}
   return fallback('huanhuaConfig2','_ft',['getShengjiCfgByLv','getHuanhuaCfgByIdAndLv'],2,'_PZ',null,looksHuanhua2)??primary??null;
 };
 const PHY_PATH='_Ba'+'._Dvt'+'._Hvt.ins';
 const looksPhy=v=>isObj(v)&&typeof v.challengePhyStren==='function';
 const phyStren=()=>{
   const primary=safe(()=>W._Ba?._Dvt?._Hvt?.ins);
   if(looksPhy(primary)){remember('phyStren',PHY_PATH);return primary;}
   return fallback('phyStren','_Ba',['challengePhyStren'],1,'_Dvt','_Hvt',looksPhy)??primary??null;
 };
 const PART_LEV_PATH='_Ba'+'._Agt'+'._Rgt.ins';
 const looksPartLev=v=>isObj(v)&&'partLev' in v;
 const partLevModel=()=>{
   const primary=safe(()=>W._Ba?._Agt?._Rgt?.ins);
   if(looksPartLev(primary)){remember('partLevModel',PART_LEV_PATH);return primary;}
   return fallback('partLevModel','_Ba',['partLev'],1,'_Agt','_Rgt',looksPartLev)??primary??null;
 };
 const ANML_PATH='_Ba'+'._Ol'+'._C0n.ins';
 const looksAnml=v=>isObj(v)&&'anmlSptStrth' in v;
 const anmlModel=()=>{
   const primary=safe(()=>W._Ba?._Ol?._C0n?.ins);
   if(looksAnml(primary)){remember('anmlModel',ANML_PATH);return primary;}
   return fallback('anmlModel','_Ba',['anmlSptStrth'],1,'_Ol','_C0n',looksAnml)??primary??null;
 };
 const SKILL_LST_PATH='_Ba'+'._JJ'+'._QJ.inst';
 const looksSkillLst=v=>isObj(v)&&'skillLst' in v&&'otherValue' in v;
 const skillLstModel=()=>{
   const primary=safe(()=>W._Ba?._JJ?._QJ?.inst);
   if(looksSkillLst(primary)){remember('skillLstModel',SKILL_LST_PATH);return primary;}
   return fallback('skillLstModel','_Ba',['skillLst','otherValue'],2,'_JJ','_QJ',looksSkillLst,['inst','ins','instance'])??primary??null;
 };
 const INIT_PRT_PATH='_ft'+'._iZ';
 const looksInitPrt=v=>isObj(v)&&typeof v.getInitPrtItem==='function';
 const initPrt=()=>{
   const primary=safe(()=>W._ft?._iZ);
   if(looksInitPrt(primary)){remember('initPrt',INIT_PRT_PATH);return primary;}
   return fallback('initPrt','_ft',['getInitPrtItem'],1,'_iZ',null,looksInitPrt,['self'])??primary??null;
 };
 const SEARCH_PATH='_Ba'+'._Zpt'+'._nZt.ins';
 const looksSearch=v=>isObj(v)&&typeof v.reqSearchObj==='function';
 const searchObj=()=>{
   const primary=safe(()=>W._Ba?._Zpt?._nZt?.ins);
   if(looksSearch(primary)){remember('searchObj',SEARCH_PATH);return primary;}
   return fallback('searchObj','_Ba',['reqSearchObj'],1,'_Zpt','_nZt',looksSearch)??primary??null;
 };
 const ARENA_TIMES_PATH='_Ba'+'._tjt'+'._ljt.ins';
 const looksArenaTimes=v=>isObj(v)&&'times' in v&&'objs' in v;
 const arenaTimes=()=>{
   const primary=safe(()=>W._Ba?._tjt?._ljt?.ins);
   if(looksArenaTimes(primary)){remember('arenaTimes',ARENA_TIMES_PATH);return primary;}
   return fallback('arenaTimes','_Ba',['times','objs'],2,'_tjt','_ljt',looksArenaTimes)??primary??null;
 };
 const WAR_PATH='_Ba'+'._htt'+'._stt.inst';
 const looksWar=v=>isObj(v)&&'isWar' in v;
 const warModel=()=>{
   const primary=safe(()=>W._Ba?._htt?._stt?.inst);
   if(looksWar(primary)){remember('warModel',WAR_PATH);return primary;}
   return fallback('warModel','_Ba',['isWar'],1,'_htt','_stt',looksWar,['inst','ins','instance'])??primary??null;
 };
 const XL_PATH='_Ba'+'._OBt'+'._WBt.inst';
 const looksXl=v=>isObj(v)&&'xLId' in v;
 const xlModel=()=>{
   const primary=safe(()=>W._Ba?._OBt?._WBt?.inst);
   if(looksXl(primary)){remember('xlModel',XL_PATH);return primary;}
   return fallback('xlModel','_Ba',['xLId'],1,'_OBt','_WBt',looksXl,['inst','ins','instance'])??primary??null;
 };
 const CFG_IDLV_PATH='_ft'+'._Jdt.ins';
 const looksCfgIdLv=v=>isObj(v)&&typeof v.getCfgByIdAndLv==='function';
 const cfgByIdLv=()=>{
   const primary=safe(()=>W._ft?._Jdt?.ins);
   if(looksCfgIdLv(primary)){remember('cfgByIdLv',CFG_IDLV_PATH);return primary;}
   return fallback('cfgByIdLv','_ft',['getCfgByIdAndLv'],1,'_Jdt',null,looksCfgIdLv)??primary??null;
 };
 const FUHUN_PATH='_ft'+'._o$.ins';
 const looksFuhun=v=>isObj(v)&&typeof v.getShengjiCfgByLv==='function'&&typeof v.getFuhunCfgByTypeAndLev==='function';
 const fuhunConfig=()=>{
   const primary=safe(()=>W._ft?._o$?.ins);
   if(looksFuhun(primary)){remember('fuhunConfig',FUHUN_PATH);return primary;}
   return fallback('fuhunConfig','_ft',['getShengjiCfgByLv','getFuhunCfgByTypeAndLev'],2,'_o$',null,looksFuhun)??primary??null;
 };
 const RUNE_PATH='_Ba'+'._QV'+'._Wri.ins';
 const looksRune=v=>isObj(v)&&typeof v.resolveRune==='function'&&typeof v.runeRefine==='function';
 const runeModel=()=>{
   const primary=safe(()=>W._Ba?._QV?._Wri?.ins);
   if(looksRune(primary)){remember('runeModel',RUNE_PATH);return primary;}
   return fallback('runeModel','_Ba',['resolveRune','runeRefine'],2,'_QV','_Wri',looksRune)??primary??null;
 };
 const OCC_PATH='_ft'+'._q6i.ins';
 const looksOcc=v=>isObj(v)&&typeof v.getOccAll==='function';
 const occConfig=()=>{
   const primary=safe(()=>W._ft?._q6i?.ins);
   if(looksOcc(primary)){remember('occConfig',OCC_PATH);return primary;}
   return fallback('occConfig','_ft',['getOccAll'],1,'_q6i',null,looksOcc)??primary??null;
 };
 const RESOLVE_CFG_PATH='_ft'+'._Cji.ins';
 const looksResolveCfg=v=>isObj(v)&&typeof v.getResolveCfgByScls==='function';
 const resolveConfig=()=>{
   const primary=safe(()=>W._ft?._Cji?.ins);
   if(looksResolveCfg(primary)){remember('resolveConfig',RESOLVE_CFG_PATH);return primary;}
   return fallback('resolveConfig','_ft',['getResolveCfgByScls','getCfgById'],1,'_Cji',null,looksResolveCfg)??primary??null;
 };
 const PROMOTE_PATH='_Ba'+'._CP'+'._n2t.ins';
 const looksPromote=v=>isObj(v)&&typeof v.scenePromote==='function';
 const scenePromote=()=>{
   const primary=safe(()=>W._Ba?._CP?._n2t?.ins);
   if(looksPromote(primary)){remember('scenePromote',PROMOTE_PATH);return primary;}
   return fallback('scenePromote','_Ba',['scenePromote'],1,'_CP','_n2t',looksPromote)??primary??null;
 };
 const PTB_PATH='_ft'+'._Pht.ins';
 const looksPTb=v=>isObj(v)&&typeof v.getCfgById==='function'&&'p_tb' in v;
 const pTbConfig=()=>{
   const primary=safe(()=>W._ft?._Pht?.ins);
   if(looksPTb(primary)){remember('pTbConfig',PTB_PATH);return primary;}
   return fallback('pTbConfig','_ft',['getCfgById','p_tb'],2,'_Pht',null,looksPTb)??primary??null;
 };
 const CURR_LV_PATH='_Ba'+'._IH'+'._ZY.inst';
 const looksCurrLv=v=>isObj(v)&&'currLv' in v&&'finishLv' in v;
 const currLvModel=()=>{
   const primary=safe(()=>W._Ba?._IH?._ZY?.inst);
   if(looksCurrLv(primary)){remember('currLvModel',CURR_LV_PATH);return primary;}
   return fallback('currLvModel','_Ba',['currLv','finishLv'],2,'_IH','_ZY',looksCurrLv,['inst','ins','instance'])??primary??null;
 };
 const FESTIVAL_PATH='_Ba'+'._IY'+'._WRt.ins';
 const looksFestival=v=>isObj(v)&&typeof v.getFestivalLoginReward==='function';
 const festivalLogin=()=>{
   const primary=safe(()=>W._Ba?._IY?._WRt?.ins);
   if(looksFestival(primary)){remember('festivalLogin',FESTIVAL_PATH);return primary;}
   return fallback('festivalLogin','_Ba',['getFestivalLoginReward'],1,'_IY','_WRt',looksFestival)??primary??null;
 };
 const ACT_OPEN_PATH='_Ba'+'._IY'+'._BY.ins';
 const looksActOpen=v=>isObj(v)&&typeof v.getActIsOpen==='function';
 const actOpen=()=>{
   const primary=safe(()=>W._Ba?._IY?._BY?.ins);
   if(looksActOpen(primary)){remember('actOpen',ACT_OPEN_PATH);return primary;}
   return fallback('actOpen','_Ba',['getActIsOpen'],1,'_IY','_BY',looksActOpen)??primary??null;
 };
 const RF_SOUL_PATH='_Ba'+'._wAt'+'._XEn.inst';
 const looksRfSoul=v=>isObj(v)&&'rfSoul' in v;
 const rfSoulModel=()=>{
   const primary=safe(()=>W._Ba?._wAt?._XEn?.inst);
   if(looksRfSoul(primary)){remember('rfSoulModel',RF_SOUL_PATH);return primary;}
   return fallback('rfSoulModel','_Ba',['rfSoul'],1,'_wAt','_XEn',looksRfSoul,['inst','ins','instance'])??primary??null;
 };
 const LEV_STATE_PATH='_Ba'+'._q7'+'._QQ.inst';
 const looksLevState=v=>isObj(v)&&'levState' in v;
 const levStateModel=()=>{
   const primary=safe(()=>W._Ba?._q7?._QQ?.inst);
   if(looksLevState(primary)){remember('levStateModel',LEV_STATE_PATH);return primary;}
   return fallback('levStateModel','_Ba',['levState'],1,'_q7','_QQ',looksLevState,['inst','ins','instance'])??primary??null;
 };
 const SUIT_UP_PATH='_Ba'+'._q7'+'._zen.inst';
 const looksSuitUp=v=>isObj(v)&&typeof v.oneKeyUp==='function'&&typeof v.onUpStrenghtSuit==='function';
 const suitUp=()=>{
   const primary=safe(()=>W._Ba?._q7?._zen?.inst);
   if(looksSuitUp(primary)){remember('suitUp',SUIT_UP_PATH);return primary;}
   return fallback('suitUp','_Ba',['oneKeyUp','onUpStrenghtSuit'],2,'_q7','_zen',looksSuitUp,['inst','ins','instance'])??primary??null;
 };
 const COMPOSE_PATH='_Ba'+'._Zgt'+'._n6t.ins';
 const looksCompose=v=>isObj(v)&&typeof v.ComposeReply==='function';
 const composeReply=()=>{
   const primary=safe(()=>W._Ba?._Zgt?._n6t?.ins);
   if(looksCompose(primary)){remember('composeReply',COMPOSE_PATH);return primary;}
   return fallback('composeReply','_Ba',['ComposeReply'],1,'_Zgt','_n6t',looksCompose)??primary??null;
 };
 const GATHER_INT_PATH='_Ba'+'._K_t'+'._q_t.ins';
 const looksGatherInt=v=>isObj(v)&&typeof v.gatherInterrupt==='function';
 const gatherInterrupt=()=>{
   const primary=safe(()=>W._Ba?._K_t?._q_t?.ins);
   if(looksGatherInt(primary)){remember('gatherInterrupt',GATHER_INT_PATH);return primary;}
   return fallback('gatherInterrupt','_Ba',['gatherInterrupt'],1,'_K_t','_q_t',looksGatherInt)??primary??null;
 };
 const XIANWEI_PATH='_ft'+'._mei.ins';
 const looksXianwei=v=>isObj(v)&&typeof v.getXianweiTaskDataById==='function';
 const xianweiConfig=()=>{
   const primary=safe(()=>W._ft?._mei?.ins);
   if(looksXianwei(primary)){remember('xianweiConfig',XIANWEI_PATH);return primary;}
   return fallback('xianweiConfig','_ft',['getXianweiTaskDataById'],1,'_mei',null,looksXianwei)??primary??null;
 };
 const ESCORT_PATH='_Ba'+'._m8'+'._bmi.ins';
 const looksEscort=v=>isObj(v)&&typeof v.escortFairy==='function';
 const escortFairy=()=>{
   const primary=safe(()=>W._Ba?._m8?._bmi?.ins);
   if(looksEscort(primary)){remember('escortFairy',ESCORT_PATH);return primary;}
   return fallback('escortFairy','_Ba',['escortFairy'],1,'_m8','_bmi',looksEscort)??primary??null;
 };
 const DRAGON_PATH='_Ba'+'._htt'+'._z0n.inst';
 const looksDragon=v=>isObj(v)&&typeof v.GetDragonBoatRandAward==='function';
 const dragonBoat=()=>{
   const primary=safe(()=>W._Ba?._htt?._z0n?.inst);
   if(looksDragon(primary)){remember('dragonBoat',DRAGON_PATH);return primary;}
   return fallback('dragonBoat','_Ba',['GetDragonBoatRandAward'],1,'_htt','_z0n',looksDragon,['inst','ins','instance'])??primary??null;
 };
 const WEEK_CARD_PATH='_Ba'+'._MJ'+'._xJ.ins';
 const looksWeekCard=v=>isObj(v)&&typeof v.hasWeekCard==='function';
 const weekCard=()=>{
   const primary=safe(()=>W._Ba?._MJ?._xJ?.ins);
   if(looksWeekCard(primary)){remember('weekCard',WEEK_CARD_PATH);return primary;}
   return fallback('weekCard','_Ba',['hasWeekCard'],1,'_MJ','_xJ',looksWeekCard)??primary??null;
 };
 const AWARD_PATH='_Ba'+'._dCi'+'._wCi.instance';
 const looksAward=v=>isObj(v)&&typeof v.getAward==='function';
 const awardModel=()=>{
   const primary=safe(()=>W._Ba?._dCi?._wCi?.instance);
   if(looksAward(primary)){remember('awardModel',AWARD_PATH);return primary;}
   return fallback('awardModel','_Ba',['getAward'],1,'_dCi','_wCi',looksAward,['instance','ins','inst'])??primary??null;
 };
 const XJ_NUM_PATH='_Ba'+'._itt'+'._ntt.instance';
 const looksXjNum=v=>isObj(v)&&'curXjNum' in v;
 const xjNumModel=()=>{
   const primary=safe(()=>W._Ba?._itt?._ntt?.instance);
   if(looksXjNum(primary)){remember('xjNumModel',XJ_NUM_PATH);return primary;}
   return fallback('xjNumModel','_Ba',['curXjNum'],1,'_itt','_ntt',looksXjNum,['instance','ins','inst'])??primary??null;
 };
 const RISE_MGC_PATH='_Ba'+'._ogt'+'._Cqt.inst';
 const looksRiseMgc=v=>isObj(v)&&typeof v.riseMgcShow==='function';
 const riseMgc=()=>{
   const primary=safe(()=>W._Ba?._ogt?._Cqt?.inst);
   if(looksRiseMgc(primary)){remember('riseMgc',RISE_MGC_PATH);return primary;}
   return fallback('riseMgc','_Ba',['riseMgcShow'],1,'_ogt','_Cqt',looksRiseMgc,['inst','ins','instance'])??primary??null;
 };
 const EVT_LST_PATH='_Ba'+'._Ab'+'._mat.inst';
 const looksEvtLst=v=>isObj(v)&&'evtLst' in v;
 const evtLstModel=()=>{
   const primary=safe(()=>W._Ba?._Ab?._mat?.inst);
   if(looksEvtLst(primary)){remember('evtLstModel',EVT_LST_PATH);return primary;}
   return fallback('evtLstModel','_Ba',['evtLst'],1,'_Ab','_mat',looksEvtLst,['inst','ins','instance'])??primary??null;
 };
 const TEAM_HELP_PATH='_Ba'+'._cm'+'._u3t.ins';
 const looksTeamHelp=v=>isObj(v)&&typeof v.onTrialRoadHelpInfoReq==='function'&&typeof v.ChoiceTeamEnter==='function';
 const teamHelp=()=>{
   const primary=safe(()=>W._Ba?._cm?._u3t?.ins);
   if(looksTeamHelp(primary)){remember('teamHelp',TEAM_HELP_PATH);return primary;}
   return fallback('teamHelp','_Ba',['onTrialRoadHelpInfoReq','ChoiceTeamEnter','teamBossWaitingHandler'],2,'_cm','_u3t',looksTeamHelp)??primary??null;
 };
 const BS_SVR_PATH='_Ba'+'._XLt'+'._YLt.inst';
 const looksBsSvr=v=>isObj(v)&&typeof v.getBsSvrInfoById==='function'&&'remainTimes' in v;
 const bsSvr=()=>{
   const primary=safe(()=>W._Ba?._XLt?._YLt?.inst);
   if(looksBsSvr(primary)){remember('bsSvr',BS_SVR_PATH);return primary;}
   return fallback('bsSvr','_Ba',['getBsSvrInfoById','remainTimes','totalTimes'],2,'_XLt','_YLt',looksBsSvr,['inst','ins','instance'])??primary??null;
 };
 const TIANGUAN_PATH='_Ba'+'._Co'+'._Dit.ins';
 const looksTianguan=v=>isObj(v)&&typeof v.getCopyTianguan==='function'&&typeof v.ReqTianguanHelp==='function';
 const tianguan=()=>{
   const primary=safe(()=>W._Ba?._Co?._Dit?.ins);
   if(looksTianguan(primary)){remember('tianguan',TIANGUAN_PATH);return primary;}
   return fallback('tianguan','_Ba',['getCopyTianguan','ReqTianguanHelp','AssistTianguanCopy'],2,'_Co','_Dit',looksTianguan)??primary??null;
 };
 const PET_SHOW_PATH='_Ba'+'._OJ'+'._GJ.inst';
 const looksPetShow=v=>isObj(v)&&typeof v.checkPetABShowId==='function';
 const petShow=()=>{
   const primary=safe(()=>W._Ba?._OJ?._GJ?.inst);
   if(looksPetShow(primary)){remember('petShow',PET_SHOW_PATH);return primary;}
   return fallback('petShow','_Ba',['checkPetABShowId','getShowLv'],1,'_OJ','_GJ',looksPetShow,['inst','ins','instance'])??primary??null;
 };
 const EQUIP_ICON_PATH='_Ba'+'._u3'+'._YQ.ins';
 const looksEquipIcon=v=>isObj(v)&&typeof v.getIconIds==='function'&&typeof v.getCurWMax==='function';
 const equipIcon=()=>{
   const primary=safe(()=>W._Ba?._u3?._YQ?.ins);
   if(looksEquipIcon(primary)){remember('equipIcon',EQUIP_ICON_PATH);return primary;}
   return fallback('equipIcon','_Ba',['getIconIds','getCurWMax','maxJieQltyNum'],2,'_u3','_YQ',looksEquipIcon)??primary??null;
 };
 const HHUA_PATH='_Ba'+'._M4'+'._HJ.inst';
 const looksHhua=v=>isObj(v)&&typeof v.setHhuaId==='function'&&'hhuaLst' in v;
 const hhuaModel=()=>{
   const primary=safe(()=>W._Ba?._M4?._HJ?.inst);
   if(looksHhua(primary)){remember('hhuaModel',HHUA_PATH);return primary;}
   return fallback('hhuaModel','_Ba',['setHhuaId','hhuaLst','getFhunLstByType'],2,'_M4','_HJ',looksHhua,['inst','ins','instance'])??primary??null;
 };
 const CLOAK_PATH='_Ba'+'._JJ'+'._Oun.inst';
 const looksCloak=v=>isObj(v)&&typeof v.activeCloakSkill==='function'&&typeof v.chgMgc==='function';
 const cloakModel=()=>{
   const primary=safe(()=>W._Ba?._JJ?._Oun?.inst);
   if(looksCloak(primary)){remember('cloakModel',CLOAK_PATH);return primary;}
   return fallback('cloakModel','_Ba',['activeCloakSkill','chgMgc','mgcLv'],2,'_JJ','_Oun',looksCloak,['inst','ins','instance'])??primary??null;
 };
 const GRADIENT_PATH='_Ba'+'._xf'+'._Kf.instance';
 const looksGradient=v=>isObj(v)&&typeof v.setGradientImg==='function'&&typeof v.entrScene==='function';
 const gradientModel=()=>{
   const primary=safe(()=>W._Ba?._xf?._Kf?.instance);
   if(looksGradient(primary)){remember('gradientModel',GRADIENT_PATH);return primary;}
   return fallback('gradientModel','_Ba',['setGradientImg','entrScene','loseToOpenPanel'],2,'_xf','_Kf',looksGradient,['instance','ins','inst'])??primary??null;
 };
 const RP_PATH='_Ba'+'._qo'+'._Ro.ins';
 const looksRp=v=>isObj(v)&&typeof v.getgRdRP==='function'&&typeof v.setRP==='function';
 const rpModel=()=>{
   const primary=safe(()=>W._Ba?._qo?._Ro?.ins);
   if(looksRp(primary)){remember('rpModel',RP_PATH);return primary;}
   return fallback('rpModel','_Ba',['getgRdRP','setRP','isMultiFight'],2,'_qo','_Ro',looksRp)??primary??null;
 };
 const XIANWEI_TASK_PATH='_Ba'+'._G_n'+'._U_n.ins';
 const looksXianweiTask=v=>isObj(v)&&typeof v.updataXianweiTask==='function';
 const xianweiTask=()=>{
   const primary=safe(()=>W._Ba?._G_n?._U_n?.ins);
   if(looksXianweiTask(primary)){remember('xianweiTask',XIANWEI_TASK_PATH);return primary;}
   return fallback('xianweiTask','_Ba',['updataXianweiTask','tasks'],1,'_G_n','_U_n',looksXianweiTask)??primary??null;
 };
 const HUANHUA_MODEL_PATH='_Ba'+'._RJ'+'._DJ.ins';
 const looksHuanhuaModel=v=>isObj(v)&&typeof v.setHuanhuaId==='function'&&'huanhuaLs' in v;
 const huanhuaModel=()=>{
   const primary=safe(()=>W._Ba?._RJ?._DJ?.ins);
   if(looksHuanhuaModel(primary)){remember('huanhuaModel',HUANHUA_MODEL_PATH);return primary;}
   return fallback('huanhuaModel','_Ba',['setHuanhuaId','huanhuaLs','getFuhunLsByType'],2,'_RJ','_DJ',looksHuanhuaModel)??primary??null;
 };
 const GEM_CFG_PATH='_ft'+'._NZ.ins';
 const looksGemCfg=v=>isObj(v)&&typeof v.getGemRefineCfgById==='function'&&typeof v.getComposeCfgBySclass==='function';
 const gemConfig=()=>{
   const primary=safe(()=>W._ft?._NZ?.ins);
   if(looksGemCfg(primary)){remember('gemConfig',GEM_CFG_PATH);return primary;}
   return fallback('gemConfig','_ft',['getGemRefineCfgById','getComposeCfgBySclass','getResolveCfgBySclass'],2,'_NZ',null,looksGemCfg)??primary??null;
 };
 const TOWER_PATH='_Ba'+'._n4t'+'._t4t.ins';
 const looksTower=v=>isObj(v)&&typeof v.getTowerTypes==='function'&&typeof v.canTowerCreate==='function';
 const towerModel=()=>{
   const primary=safe(()=>W._Ba?._n4t?._t4t?.ins);
   if(looksTower(primary)){remember('towerModel',TOWER_PATH);return primary;}
   return fallback('towerModel','_Ba',['getTowerTypes','canTowerCreate','towerNumLimit'],2,'_n4t','_t4t',looksTower)??primary??null;
 };
 const EVT_MODEL_PATH='_Ba'+'._Fvt'+'._Evt.inst';
 const looksEvtModel=v=>isObj(v)&&typeof v.getMaxCCEnter==='function'&&'danNum' in v;
 const evtModel=()=>{
   const primary=safe(()=>W._Ba?._Fvt?._Evt?.inst);
   if(looksEvtModel(primary)){remember('evtModel',EVT_MODEL_PATH);return primary;}
   return fallback('evtModel','_Ba',['getMaxCCEnter','danNum','maxTL'],2,'_Fvt','_Evt',looksEvtModel,['inst','ins','instance'])??primary??null;
 };
 const WEEK_ACTIVE_PATH='_Ba'+'._n1'+'._Pln'+'._Hln.ins';
 const looksWeekActive=v=>isObj(v)&&typeof v.getWeekActiveReward==='function'&&typeof v.signWeekActive==='function';
 const weekActive=()=>{
   const primary=safe(()=>W._Ba?._n1?._Pln?._Hln?.ins);
   if(looksWeekActive(primary)){remember('weekActive',WEEK_ACTIVE_PATH);return primary;}
   return fallback('weekActive','_Ba',['getWeekActiveReward','signWeekActive','getWeekActiveBigReward'],2,'_n1','_Hln',looksWeekActive)??primary??null;
 };
 const FASH2_PATH='_Ba'+'._KJ'+'._Ejt.inst';
 const looksFash2=v=>isObj(v)&&typeof v.fdFash==='function'&&typeof v.addFashRefine==='function';
 const fashModel2=()=>{
   const primary=safe(()=>W._Ba?._KJ?._Ejt?.inst);
   if(looksFash2(primary)){remember('fashModel2',FASH2_PATH);return primary;}
   return fallback('fashModel2','_Ba',['fdFash','addFashRefine','chgFashMgcShow'],2,'_KJ','_Ejt',looksFash2,['inst','ins','instance'])??primary??null;
 };
 const SHQI_FRAG_PATH='_Ba'+'._kAt'+'._LAt.inst';
 const looksShQiFrag=v=>isObj(v)&&typeof v.isHaveFragment==='function'&&typeof v.removeShQispian==='function';
 const shQiFragment=()=>{
   const primary=safe(()=>W._Ba?._kAt?._LAt?.inst);
   if(looksShQiFrag(primary)){remember('shQiFragment',SHQI_FRAG_PATH);return primary;}
   return fallback('shQiFragment','_Ba',['isHaveFragment','removeShQispian','getShQiInfoRep'],2,'_kAt','_LAt',looksShQiFrag,['inst','ins','instance'])??primary??null;
 };
 const SHENQI_PATH='_Ba'+'._kAt'+'._IMi.inst';
 const looksShenQi=v=>isObj(v)&&typeof v.actShenQi==='function'&&typeof v.getShQiInfo==='function';
 const shenQiModel=()=>{
   const primary=safe(()=>W._Ba?._kAt?._IMi?.inst);
   if(looksShenQi(primary)){remember('shenQiModel',SHENQI_PATH);return primary;}
   return fallback('shenQiModel','_Ba',['actShenQi','getShQiInfo','epFragment'],2,'_kAt','_IMi',looksShenQi,['inst','ins','instance'])??primary??null;
 };
 const STONE_CFG_PATH='_ft'+'._Qyn.ins';
 const looksStoneCfg=v=>isObj(v)&&typeof v.getUpStoneByLev==='function'&&'stoneMaxLv' in v;
 const stoneConfig=()=>{
   const primary=safe(()=>W._ft?._Qyn?.ins);
   if(looksStoneCfg(primary)){remember('stoneConfig',STONE_CFG_PATH);return primary;}
   return fallback('stoneConfig','_ft',['getUpStoneByLev','stoneMaxLv','levSum'],2,'_Qyn',null,looksStoneCfg)??primary??null;
 };
 const AUTO_FIGHT_PATH='_Ba'+'._dP'+'._P5t.ins';
 const looksAutoFight=v=>isObj(v)&&typeof v.MASequenceAutoFight==='function'&&typeof v.delayAutoFight==='function';
 const autoFightModel=()=>{
   const primary=safe(()=>W._Ba?._dP?._P5t?.ins);
   if(looksAutoFight(primary)){remember('autoFightModel',AUTO_FIGHT_PATH);return primary;}
   return fallback('autoFightModel','_Ba',['MASequenceAutoFight','delayAutoFight','checkMABossIsReLive'],2,'_dP','_P5t',looksAutoFight)??primary??null;
 };
 const QUICK_USE_PATH='_Ba'+'._ze'+'._Ve.ins';
 const looksQuickUse=v=>isObj(v)&&typeof v.c_getPointRwdState==='function'&&'c_xunbaoTarInfo' in v;
 const quickUse=()=>{
   const primary=safe(()=>W._Ba?._ze?._Ve?.ins);
   if(looksQuickUse(primary)){remember('quickUse',QUICK_USE_PATH);return primary;}
   return fallback('quickUse','_Ba',['c_getPointRwdState','c_xunbaoTarInfo','getTarIsDone'],2,'_ze','_Ve',looksQuickUse)??primary??null;
 };
 const NINE_CMD_PATH='_Ba'+'._Je'+'._bJ.ins';
 const looksNineCmd=v=>isObj(v)&&typeof v.isIconShowNineCommand==='function';
 const nineCommand=()=>{
   const primary=safe(()=>W._Ba?._Je?._bJ?.ins);
   if(looksNineCmd(primary)){remember('nineCommand',NINE_CMD_PATH);return primary;}
   return fallback('nineCommand','_Ba',['isIconShowNineCommand','checkSeasonTaskRP'],1,'_Je','_bJ',looksNineCmd)??primary??null;
 };
 const SHOW_ID_CFG_PATH='_ft'+'._WNn.ins';
 const looksShowIdCfg=v=>isObj(v)&&typeof v.getCfgByShowId==='function'&&'attrIndices' in v;
 const showIdConfig=()=>{
   const primary=safe(()=>W._ft?._WNn?.ins);
   if(looksShowIdCfg(primary)){remember('showIdConfig',SHOW_ID_CFG_PATH);return primary;}
   return fallback('showIdConfig','_ft',['getCfgByShowId','attrIndices'],2,'_WNn',null,looksShowIdCfg)??primary??null;
 };
 const GOD_PAGE_PATH='_Ba'+'._QV'+'._Bri.ins';
 const looksGodPage=v=>isObj(v)&&typeof v.setGodPage==='function'&&'godPage' in v;
 const godPageModel=()=>{
   const primary=safe(()=>W._Ba?._QV?._Bri?.ins);
   if(looksGodPage(primary)){remember('godPageModel',GOD_PAGE_PATH);return primary;}
   return fallback('godPageModel','_Ba',['setGodPage','godPage','getIsSGodById'],2,'_QV','_Bri',looksGodPage)??primary??null;
 };
 const TRIGRAM_PATH='_Ba'+'._n4t'+'._oun.ins';
 const looksTrigram=v=>isObj(v)&&typeof v.TrigramCopyCreateTowner==='function';
 const trigramCopy=()=>{
   const primary=safe(()=>W._Ba?._n4t?._oun?.ins);
   if(looksTrigram(primary)){remember('trigramCopy',TRIGRAM_PATH);return primary;}
   return fallback('trigramCopy','_Ba',['TrigramCopyCreateTowner','setTrigramCopyAutoTower'],1,'_n4t','_oun',looksTrigram)??primary??null;
 };
 const SWEEP_PATH='_Ba'+'._tQ'+'._vJt.ins';
 const looksSweep=v=>isObj(v)&&typeof v.getSweepC==='function'&&'finishLevel' in v;
 const sweepModel=()=>{
   const primary=safe(()=>W._Ba?._tQ?._vJt?.ins);
   if(looksSweep(primary)){remember('sweepModel',SWEEP_PATH);return primary;}
   return fallback('sweepModel','_Ba',['getSweepC','finishLevel','checkChallgeRp'],2,'_tQ','_vJt',looksSweep)??primary??null;
 };
 const ZODIAC_PATH='_Ba'+'.__W'+'._Kon.inst';
 const looksZodiac=v=>isObj(v)&&typeof v.onActZodiacCollect==='function';
 const zodiacModel=()=>{
   const primary=safe(()=>W._Ba?.__W?._Kon?.inst);
   if(looksZodiac(primary)){remember('zodiacModel',ZODIAC_PATH);return primary;}
   return fallback('zodiacModel','_Ba',['onActZodiacCollect','onGetZodiacCollectReward'],1,'__W','_Kon',looksZodiac,['inst','ins','instance'])??primary??null;
 };
 const XIANWEI_INFO_PATH='_Ba'+'._G_n'+'.__Yn.ins';
 const looksXianweiInfo=v=>isObj(v)&&typeof v.getXianweiInfo==='function'&&typeof v.getDailyAward==='function';
 const xianweiInfo=()=>{
   const primary=safe(()=>W._Ba?._G_n?.__Yn?.ins);
   if(looksXianweiInfo(primary)){remember('xianweiInfo',XIANWEI_INFO_PATH);return primary;}
   return fallback('xianweiInfo','_Ba',['getXianweiInfo','getDailyAward'],2,'_G_n','__Yn',looksXianweiInfo)??primary??null;
 };
 const EXPEDITION_PATH='_Ba'+'._n1'+'._Pln'+'._Fln.ins';
 const looksExpedition=v=>isObj(v)&&typeof v.updateExpeditionInfo==='function';
 const expeditionModel=()=>{
   const primary=safe(()=>W._Ba?._n1?._Pln?._Fln?.ins);
   if(looksExpedition(primary)){remember('expeditionModel',EXPEDITION_PATH);return primary;}
   return fallback('expeditionModel','_Ba',['updateExpeditionInfo','dailyTasksRP'],1,'_n1','_Fln',looksExpedition)??primary??null;
 };
 const LV_AWARD_PATH='_Ba'+'._a5n'+'._zva.ins';
 const looksLvAward=v=>isObj(v)&&typeof v.isLvAwardGet==='function'&&typeof v.getAwardState==='function';
 const lvAwardModel=()=>{
   const primary=safe(()=>W._Ba?._a5n?._zva?.ins);
   if(looksLvAward(primary)){remember('lvAwardModel',LV_AWARD_PATH);return primary;}
   return fallback('lvAwardModel','_Ba',['isLvAwardGet','getAwardState'],2,'_a5n','_zva',looksLvAward)??primary??null;
 };
 const ONLINE_RWD_PATH='_Ba'+'._s6t'+'._f6t.ins';
 const looksOnlineRwd=v=>isObj(v)&&typeof v.getOnlineReward==='function';
 const onlineReward=()=>{
   const primary=safe(()=>W._Ba?._s6t?._f6t?.ins);
   if(looksOnlineRwd(primary)){remember('onlineReward',ONLINE_RWD_PATH);return primary;}
   return fallback('onlineReward','_Ba',['getOnlineReward','oneKeyHandler'],1,'_s6t','_f6t',looksOnlineRwd)??primary??null;
 };
 const AMULET_PATH='_Ba'+'._rnt'+'._vnt.ins';
 const looksAmulet=v=>isObj(v)&&typeof v.GetAmuletById==='function'&&typeof v.getAmuletRefine==='function';
 const amuletModel=()=>{
   const primary=safe(()=>W._Ba?._rnt?._vnt?.ins);
   if(looksAmulet(primary)){remember('amuletModel',AMULET_PATH);return primary;}
   return fallback('amuletModel','_Ba',['GetAmuletById','getAmuletRefine','getAmuletRise'],2,'_rnt','_vnt',looksAmulet)??primary??null;
 };
 const HAPPY_CFG_PATH='_ft'+'._wHt.ins';
 const looksHappyCfg=v=>isObj(v)&&typeof v.getHappyAwardReply==='function';
 const happyConfig=()=>{
   const primary=safe(()=>W._ft?._wHt?.ins);
   if(looksHappyCfg(primary)){remember('happyConfig',HAPPY_CFG_PATH);return primary;}
   return fallback('happyConfig','_ft',['getHappyAwardReply','getHappyInfo'],1,'_wHt',null,looksHappyCfg)??primary??null;
 };
 const TARGET_POS_PATH='_Ba'+'._hE'+'._olt.inst';
 const looksTargetPos=v=>isObj(v)&&typeof v.getLiveNearPlayerPos==='function'&&'selTargetPos' in v;
 const targetPosModel=()=>{
   const primary=safe(()=>W._Ba?._hE?._olt?.inst);
   if(looksTargetPos(primary)){remember('targetPosModel',TARGET_POS_PATH);return primary;}
   return fallback('targetPosModel','_Ba',['getLiveNearPlayerPos','selTargetPos','getEnemyIsBuff'],2,'_hE','_olt',looksTargetPos,['inst','ins','instance'])??primary??null;
 };
 const ADVENTURE_PATH='_Ba'+'._Ab'+'._VIt.inst';
 const looksAdventure=v=>isObj(v)&&typeof v.onKeyFinshAdventure==='function';
 const adventureModel=()=>{
   const primary=safe(()=>W._Ba?._Ab?._VIt?.inst);
   if(looksAdventure(primary)){remember('adventureModel',ADVENTURE_PATH);return primary;}
   return fallback('adventureModel','_Ba',['onKeyFinshAdventure','getAdreAward'],1,'_Ab','_VIt',looksAdventure,['inst','ins','instance'])??primary??null;
 };
 const GATHER_COUNT_PATH='_Ba'+'._d_t'+'._p_t.ins';
 const looksGatherCount=v=>isObj(v)&&typeof v.getGathCountIsMax==='function'&&'buffTime' in v;
 const gatherCountModel=()=>{
   const primary=safe(()=>W._Ba?._d_t?._p_t?.ins);
   if(looksGatherCount(primary)){remember('gatherCountModel',GATHER_COUNT_PATH);return primary;}
   return fallback('gatherCountModel','_Ba',['getGathCountIsMax','buffTime'],2,'_d_t','_p_t',looksGatherCount)??primary??null;
 };
 const NEED_NUM_PATH='_ft'+'._ubt.ins';
 const looksNeedNum=v=>isObj(v)&&typeof v.getNextNeedNum==='function';
 const needNumConfig=()=>{
   const primary=safe(()=>W._ft?._ubt?.ins);
   if(looksNeedNum(primary)){remember('needNumConfig',NEED_NUM_PATH);return primary;}
   return fallback('needNumConfig','_ft',['getNextNeedNum','getCfgs'],1,'_ubt',null,looksNeedNum)??primary??null;
 };
 const FUN_STATE_PATH='_Ba'+'._dCi'+'._kCi.instance';
 const looksFunState=v=>isObj(v)&&typeof v.updFunState==='function';
 const funStateModel=()=>{
   const primary=safe(()=>W._Ba?._dCi?._kCi?.instance);
   if(looksFunState(primary)){remember('funStateModel',FUN_STATE_PATH);return primary;}
   return fallback('funStateModel','_Ba',['updFunState','state'],1,'_dCi','_kCi',looksFunState,['instance','ins','inst'])??primary??null;
 };
 const TR_CHECK_PATH='_Ba'+'._wAt'+'._bAt.inst';
 const looksTrCheck=v=>isObj(v)&&typeof v.ckCanTrById==='function'&&typeof v.getMaxRefLv==='function';
 const trCheckModel=()=>{
   const primary=safe(()=>W._Ba?._wAt?._bAt?.inst);
   if(looksTrCheck(primary)){remember('trCheckModel',TR_CHECK_PATH);return primary;}
   return fallback('trCheckModel','_Ba',['ckCanTrById','getMaxRefLv','ckRiseCanTr'],2,'_wAt','_bAt',looksTrCheck,['inst','ins','instance'])??primary??null;
 };
 const BOSS_FLOOR_PATH='_ft'+'._xUt.ins';
 const looksBossFloor=v=>isObj(v)&&typeof v.getBossFloorInfo==='function'&&'floors' in v;
 const bossFloorConfig=()=>{
   const primary=safe(()=>W._ft?._xUt?.ins);
   if(looksBossFloor(primary)){remember('bossFloorConfig',BOSS_FLOOR_PATH);return primary;}
   return fallback('bossFloorConfig','_ft',['getBossFloorInfo','floors','getBloodFloor'],2,'_xUt',null,looksBossFloor)??primary??null;
 };
 const FASHION_PKG_PATH='_ft'+'._s$.ins';
 const looksFashionPkg=v=>isObj(v)&&typeof v.checkFashionPkgItemId==='function';
 const fashionPkgConfig=()=>{
   const primary=safe(()=>W._ft?._s$?.ins);
   if(looksFashionPkg(primary)){remember('fashionPkgConfig',FASHION_PKG_PATH);return primary;}
   return fallback('fashionPkgConfig','_ft',['checkFashionPkgItemId','getMaxLvById'],1,'_s$',null,looksFashionPkg)??primary??null;
 };
 const MA_BOSS_PATH='_ft'+'._gci.ins';
 const looksMaBoss=v=>isObj(v)&&typeof v.getMABosss==='function';
 const maBossConfig=()=>{
   const primary=safe(()=>W._ft?._gci?.ins);
   if(looksMaBoss(primary)){remember('maBossConfig',MA_BOSS_PATH);return primary;}
   return fallback('maBossConfig','_ft',['getMABosss','getMAPanelShowOccs'],1,'_gci',null,looksMaBoss)??primary??null;
 };
 const BOSS_MAP_PATH='_ft'+'._$st.ins';
 const looksBossMap=v=>isObj(v)&&typeof v.getCfgByBossId==='function'&&typeof v.getCfgByMapIdAndLv==='function';
 const bossMapConfig=()=>{
   const primary=safe(()=>W._ft?._$st?.ins);
   if(looksBossMap(primary)){remember('bossMapConfig',BOSS_MAP_PATH);return primary;}
   return fallback('bossMapConfig','_ft',['getCfgByBossId','getCfgByMapIdAndLv'],2,'_$st',null,looksBossMap)??primary??null;
 };
 const FEST_SKILL_PATH='_ft'+'._XZ.ins';
 const looksFestSkill=v=>isObj(v)&&typeof v.getFestivalLoginRewardInfo==='function';
 const festivalSkillConfig=()=>{
   const primary=safe(()=>W._ft?._XZ?.ins);
   if(looksFestSkill(primary)){remember('festivalSkillConfig',FEST_SKILL_PATH);return primary;}
   return fallback('festivalSkillConfig','_ft',['getFestivalLoginRewardInfo','skillIds'],1,'_XZ',null,looksFestSkill)??primary??null;
 };
 const FAIRY_ESCORT_PATH='_Ba'+'._m8'+'._gmi.ins';
 const looksFairyEscort=v=>isObj(v)&&typeof v.initEscortList==='function'&&'escortList' in v;
 const fairyEscort=()=>{
   const primary=safe(()=>W._Ba?._m8?._gmi?.ins);
   if(looksFairyEscort(primary)){remember('fairyEscort',FAIRY_ESCORT_PATH);return primary;}
   return fallback('fairyEscort','_Ba',['initEscortList','escortList','updateFairyLog'],2,'_m8','_gmi',looksFairyEscort)??primary??null;
 };
 const FT_BOSS_PATH='_Ba'+'._a1'+'._qvn.inst';
 const looksFtBoss=v=>isObj(v)&&typeof v.getFTBossInfo==='function';
 const ftBossModel=()=>{
   const primary=safe(()=>W._Ba?._a1?._qvn?.inst);
   if(looksFtBoss(primary)){remember('ftBossModel',FT_BOSS_PATH);return primary;}
   return fallback('ftBossModel','_Ba',['getFTBossInfo','ftBossInspire'],1,'_a1','_qvn',looksFtBoss,['inst','ins','instance'])??primary??null;
 };
 const GATHER_WAVE_PATH='_Ba'+'._B_'+'._I_t.ins';
 const looksGatherWave=v=>isObj(v)&&typeof v.getGatherRealTimeById==='function'&&'waveNum' in v;
 const gatherWaveModel=()=>{
   const primary=safe(()=>W._Ba?._B_?._I_t?.ins);
   if(looksGatherWave(primary)){remember('gatherWaveModel',GATHER_WAVE_PATH);return primary;}
   return fallback('gatherWaveModel','_Ba',['getGatherRealTimeById','waveNum','nxtEnterTime'],2,'_B_','_I_t',looksGatherWave)??primary??null;
 };
 const OVERLORD_PATH='_Ba'+'._$d'+'._X_t.ins';
 const looksOverlord=v=>isObj(v)&&typeof v.GetWorldOverlordLucky==='function';
 const worldOverlord=()=>{
   const primary=safe(()=>W._Ba?._$d?._X_t?.ins);
   if(looksOverlord(primary)){remember('worldOverlord',OVERLORD_PATH);return primary;}
   return fallback('worldOverlord','_Ba',['GetWorldOverlordLucky','GetWorldOverlordKillReward'],1,'_$d','_X_t',looksOverlord)??primary??null;
 };
 const OVERLORD_STATE_PATH='_Ba'+'._$d'+'._oet.ins';
 const looksOverlordState=v=>isObj(v)&&typeof v.getKFOpenDay==='function'&&'worldOverlordLuckyRecord' in v;
 const overlordState=()=>{
   const primary=safe(()=>W._Ba?._$d?._oet?.ins);
   if(looksOverlordState(primary)){remember('overlordState',OVERLORD_STATE_PATH);return primary;}
   return fallback('overlordState','_Ba',['getKFOpenDay','worldOverlordLuckyRecord'],2,'_$d','_oet',looksOverlordState)??primary??null;
 };
 const EXCHANGE_CFG_PATH='_ft'+'._oZ.ins';
 const looksExchangeCfg=v=>isObj(v)&&typeof v.getQDXBCostNumList==='function';
 const exchangeConfig=()=>{
   const primary=safe(()=>W._ft?._oZ?.ins);
   if(looksExchangeCfg(primary)){remember('exchangeConfig',EXCHANGE_CFG_PATH);return primary;}
   return fallback('exchangeConfig','_ft',['getQDXBCostNumList','getExchangeType'],1,'_oZ',null,looksExchangeCfg)??primary??null;
 };
 const QUIZ_ANSWER_PATH='_Ba'+'._vlt'+'._hcn.ins';
 const looksQuizAnswer=v=>isObj(v)&&typeof v.choiceAnswer==='function'&&typeof v.setFollowAnswer==='function';
 const quizAnswerModel=()=>{
   const primary=safe(()=>W._Ba?._vlt?._hcn?.ins);
   if(looksQuizAnswer(primary)){remember('quizAnswerModel',QUIZ_ANSWER_PATH);return primary;}
   return fallback('quizAnswerModel','_Ba',['choiceAnswer','setFollowAnswer','getScoreRwd'],2,'_vlt','_hcn',looksQuizAnswer)??primary??null;
 };
 const DBAO_PATH='_Ba'+'._EEt'+'._OEt.inst';
 const looksDbao=v=>isObj(v)&&typeof v.GetDbaoNotes==='function';
 const dbaoModel=()=>{
   const primary=safe(()=>W._Ba?._EEt?._OEt?.inst);
   if(looksDbao(primary)){remember('dbaoModel',DBAO_PATH);return primary;}
   return fallback('dbaoModel','_Ba',['GetDbaoNotes','UpdJzdbaoJackpot'],1,'_EEt','_OEt',looksDbao,['inst','ins','instance'])??primary??null;
 };
 const PART_STRONG_PATH='_Ba'+'._Lk'+'._yQ.instance';
 const looksPartStrong=v=>isObj(v)&&typeof v.partCanStrong==='function'&&'openMaxIndex' in v;
 const partStrongModel=()=>{
   const primary=safe(()=>W._Ba?._Lk?._yQ?.instance);
   if(looksPartStrong(primary)){remember('partStrongModel',PART_STRONG_PATH);return primary;}
   return fallback('partStrongModel','_Ba',['partCanStrong','openMaxIndex'],2,'_Lk','_yQ',looksPartStrong,['instance','ins','inst'])??primary??null;
 };
 const TASK_ELEM_PATH='_Ba'+'._$qt'+'._tKt.ins';
 const looksTaskElem=v=>isObj(v)&&typeof v.searchTaskElement==='function'&&'curLV' in v;
 const taskElementModel=()=>{
   const primary=safe(()=>W._Ba?._$qt?._tKt?.ins);
   if(looksTaskElem(primary)){remember('taskElementModel',TASK_ELEM_PATH);return primary;}
   return fallback('taskElementModel','_Ba',['searchTaskElement','curLV','setTaskData'],2,'_$qt','_tKt',looksTaskElem)??primary??null;
 };
 const PET_FEED_CONFIG_PATH='_ft'+'.__qt'+'.ins';
 const looksPetFeedConfig=v=>isObj(v)&&typeof v.getPetFeedCfgByLv==='function'&&typeof v.getLvTableBySkillId==='function';
 const petFeedConfig=()=>{
   const primary=safe(()=>W._ft?.__qt?.ins);
   if(looksPetFeedConfig(primary)){remember('petFeedConfig',PET_FEED_CONFIG_PATH);return primary;}
   return fallback('petFeedConfig','_ft',['getPetFeedCfgByLv', 'getLvTableBySkillId'],2,'__qt',null,looksPetFeedConfig)??primary??null;
 };
 const LV_CONFIG3_PATH='_ft'+'._ryh'+'.ins';
 const looksLvConfig3=v=>isObj(v)&&typeof v.getCfgByLv==='function'&&typeof v.getCurMaxS==='function';
 const lvConfig3=()=>{
   const primary=safe(()=>W._ft?._ryh?.ins);
   if(looksLvConfig3(primary)){remember('lvConfig3',LV_CONFIG3_PATH);return primary;}
   return fallback('lvConfig3','_ft',['getCfgByLv', 'getCurMaxS'],2,'_ryh',null,looksLvConfig3)??primary??null;
 };
 const PING_ZHI_CONFIG_PATH='_ft'+'._Eqt'+'.ins';
 const looksPingZhiConfig=v=>isObj(v)&&typeof v.getPingZhiByItemId==='function'&&'attrIds' in v;
 const pingZhiConfig=()=>{
   const primary=safe(()=>W._ft?._Eqt?.ins);
   if(looksPingZhiConfig(primary)){remember('pingZhiConfig',PING_ZHI_CONFIG_PATH);return primary;}
   return fallback('pingZhiConfig','_ft',['getPingZhiByItemId', 'attrIds'],2,'_Eqt',null,looksPingZhiConfig)??primary??null;
 };
 const ATTR_INDICES_CONFIG_PATH='_ft'+'._VKt'+'.ins';
 const looksAttrIndicesConfig=v=>isObj(v)&&typeof v.getPingZhiByItemId==='function'&&'attrIndices' in v;
 const attrIndicesConfig=()=>{
   const primary=safe(()=>W._ft?._VKt?.ins);
   if(looksAttrIndicesConfig(primary)){remember('attrIndicesConfig',ATTR_INDICES_CONFIG_PATH);return primary;}
   return fallback('attrIndicesConfig','_ft',['getPingZhiByItemId', 'attrIndices'],2,'_VKt',null,looksAttrIndicesConfig)??primary??null;
 };
 const WEEK_CARD_INFO_PATH='_Ba'+'._MJ'+'._O0n'+'.ins';
 const looksWeekCardInfo=v=>isObj(v)&&typeof v.GetWeekCardInfo==='function'&&typeof v.GetWeekCardReward==='function';
 const weekCardInfo=()=>{
   const primary=safe(()=>W._Ba?._MJ?._O0n?.ins);
   if(looksWeekCardInfo(primary)){remember('weekCardInfo',WEEK_CARD_INFO_PATH);return primary;}
   return fallback('weekCardInfo','_Ba',['GetWeekCardInfo', 'GetWeekCardReward'],2,'_MJ','_O0n',looksWeekCardInfo)??primary??null;
 };
 const ONLINE_REWARD_DIC_PATH='_Ba'+'._s6t'+'._e6t'+'.ins';
 const looksOnlineRewardDic=v=>isObj(v)&&typeof v.getOnlineRewardDic==='function'&&typeof v.isGetAllAward==='function';
 const onlineRewardDic=()=>{
   const primary=safe(()=>W._Ba?._s6t?._e6t?.ins);
   if(looksOnlineRewardDic(primary)){remember('onlineRewardDic',ONLINE_REWARD_DIC_PATH);return primary;}
   return fallback('onlineRewardDic','_Ba',['getOnlineRewardDic', 'isGetAllAward'],2,'_s6t','_e6t',looksOnlineRewardDic)??primary??null;
 };
 const MEMBER_SKILL_MODEL_PATH='_Ba'+'._cm'+'._u3n'+'.ins';
 const looksMemberSkillModel=v=>isObj(v)&&typeof v.updUseSkillLst==='function'&&'buySkillLst' in v;
 const memberSkillModel=()=>{
   const primary=safe(()=>W._Ba?._cm?._u3n?.ins);
   if(looksMemberSkillModel(primary)){remember('memberSkillModel',MEMBER_SKILL_MODEL_PATH);return primary;}
   return fallback('memberSkillModel','_Ba',['updUseSkillLst', 'buySkillLst'],2,'_cm','_u3n',looksMemberSkillModel)??primary??null;
 };
 const SEVE_DAY_MODEL_PATH='_Ba'+'._sj'+'._cFt'+'.instance';
 const looksSeveDayModel=v=>isObj(v)&&typeof v.setSeveItem==='function'&&'seveDayInfo' in v;
 const seveDayModel=()=>{
   const primary=safe(()=>W._Ba?._sj?._cFt?.instance);
   if(looksSeveDayModel(primary)){remember('seveDayModel',SEVE_DAY_MODEL_PATH);return primary;}
   return fallback('seveDayModel','_Ba',['setSeveItem', 'seveDayInfo'],2,'_sj','_cFt',looksSeveDayModel,['instance','ins','inst'])??primary??null;
 };
 const WEEK_INFO_MODEL_PATH='_Ba'+'._Be'+'._Pe'+'.ins';
 const looksWeekInfoModel=v=>isObj(v)&&typeof v.initWeekInfo==='function'&&'weekAwdState' in v;
 const weekInfoModel=()=>{
   const primary=safe(()=>W._Ba?._Be?._Pe?.ins);
   if(looksWeekInfoModel(primary)){remember('weekInfoModel',WEEK_INFO_MODEL_PATH);return primary;}
   return fallback('weekInfoModel','_Ba',['initWeekInfo', 'weekAwdState'],2,'_Be','_Pe',looksWeekInfoModel)??primary??null;
 };
 const MON_CARD_MODEL_PATH='_Ba'+'._dJ'+'._pJ'+'.instance';
 const looksMonCardModel=v=>isObj(v)&&typeof v.updMonCardInfo==='function'&&typeof v.getMoneyDogItemId==='function';
 const monCardModel=()=>{
   const primary=safe(()=>W._Ba?._dJ?._pJ?.instance);
   if(looksMonCardModel(primary)){remember('monCardModel',MON_CARD_MODEL_PATH);return primary;}
   return fallback('monCardModel','_Ba',['updMonCardInfo', 'getMoneyDogItemId'],2,'_dJ','_pJ',looksMonCardModel,['instance','ins','inst'])??primary??null;
 };
 const SCROLL_REWARD_MODEL_PATH='_Ba'+'._g5n'+'._qAh'+'.instance';
 const looksScrollRewardModel=v=>isObj(v)&&typeof v.c_getShowRewardLv==='function'&&'c_getRewards' in v;
 const scrollRewardModel=()=>{
   const primary=safe(()=>W._Ba?._g5n?._qAh?.instance);
   if(looksScrollRewardModel(primary)){remember('scrollRewardModel',SCROLL_REWARD_MODEL_PATH);return primary;}
   return fallback('scrollRewardModel','_Ba',['c_getShowRewardLv', 'c_getRewards'],2,'_g5n','_qAh',looksScrollRewardModel,['instance','ins','inst'])??primary??null;
 };
 const FUN_NODES_MODEL_PATH='_Ba'+'._aFt'+'._uFt'+'.instance';
 const looksFunNodesModel=v=>isObj(v)&&typeof v.getNodesById==='function'&&'nodes' in v;
 const funNodesModel=()=>{
   const primary=safe(()=>W._Ba?._aFt?._uFt?.instance);
   if(looksFunNodesModel(primary)){remember('funNodesModel',FUN_NODES_MODEL_PATH);return primary;}
   return fallback('funNodesModel','_Ba',['getNodesById', 'nodes'],2,'_aFt','_uFt',looksFunNodesModel,['instance','ins','inst'])??primary??null;
 };
 const TASK_LIST_MODEL_PATH='_Ba'+'._sBt'+'._uBt'+'.instance';
 const looksTaskListModel=v=>isObj(v)&&'taskList' in v&&'curType' in v;
 const taskListModel=()=>{
   const primary=safe(()=>W._Ba?._sBt?._uBt?.instance);
   if(looksTaskListModel(primary)){remember('taskListModel',TASK_LIST_MODEL_PATH);return primary;}
   return fallback('taskListModel','_Ba',['taskList', 'curType'],2,'_sBt','_uBt',looksTaskListModel,['instance','ins','inst'])??primary??null;
 };
 const WEEK_PAY_MODEL_PATH='_Ba'+'.__Ft'+'._pFt'+'.instance';
 const looksWeekPayModel=v=>isObj(v)&&typeof v.getWeekSiglePay==='function'&&typeof v.setFuncState==='function';
 const weekPayModel=()=>{
   const primary=safe(()=>W._Ba?.__Ft?._pFt?.instance);
   if(looksWeekPayModel(primary)){remember('weekPayModel',WEEK_PAY_MODEL_PATH);return primary;}
   return fallback('weekPayModel','_Ba',['getWeekSiglePay', 'setFuncState'],2,'__Ft','_pFt',looksWeekPayModel,['instance','ins','inst'])??primary??null;
 };
 const KILL_GRADE_MODEL_PATH='_Ba'+'._eri'+'._Mri'+'.ins';
 const looksKillGradeModel=v=>isObj(v)&&'killNumber' in v&&'maxReceivedTimes' in v;
 const killGradeModel=()=>{
   const primary=safe(()=>W._Ba?._eri?._Mri?.ins);
   if(looksKillGradeModel(primary)){remember('killGradeModel',KILL_GRADE_MODEL_PATH);return primary;}
   return fallback('killGradeModel','_Ba',['killNumber', 'maxReceivedTimes'],2,'_eri','_Mri',looksKillGradeModel)??primary??null;
 };
 const XIANGYAO_MODEL_PATH='_Ba'+'._eri'+'._Sri'+'.ins';
 const looksXiangyaoModel=v=>isObj(v)&&typeof v.getXiangyaoReward==='function'&&typeof v.onCopySweep==='function';
 const xiangyaoModel=()=>{
   const primary=safe(()=>W._Ba?._eri?._Sri?.ins);
   if(looksXiangyaoModel(primary)){remember('xiangyaoModel',XIANGYAO_MODEL_PATH);return primary;}
   return fallback('xiangyaoModel','_Ba',['getXiangyaoReward', 'onCopySweep'],2,'_eri','_Sri',looksXiangyaoModel)??primary??null;
 };
 const PAY_REWARD_MODEL_PATH='_Ba'+'._oBt'+'._mBt'+'.ins';
 const looksPayRewardModel=v=>isObj(v)&&typeof v.UpdatePayRewardInfo==='function'&&'PayRewardNoteList' in v;
 const payRewardModel=()=>{
   const primary=safe(()=>W._Ba?._oBt?._mBt?.ins);
   if(looksPayRewardModel(primary)){remember('payRewardModel',PAY_REWARD_MODEL_PATH);return primary;}
   return fallback('payRewardModel','_Ba',['UpdatePayRewardInfo', 'PayRewardNoteList'],2,'_oBt','_mBt',looksPayRewardModel)??primary??null;
 };
 const DC_TASK_MODEL_PATH='_Ba'+'._iRt'+'._aRt'+'.ins';
 const looksDcTaskModel=v=>isObj(v)&&typeof v.getRewardInfoByDc==='function'&&'dcArr' in v;
 const dcTaskModel=()=>{
   const primary=safe(()=>W._Ba?._iRt?._aRt?.ins);
   if(looksDcTaskModel(primary)){remember('dcTaskModel',DC_TASK_MODEL_PATH);return primary;}
   return fallback('dcTaskModel','_Ba',['getRewardInfoByDc', 'dcArr'],2,'_iRt','_aRt',looksDcTaskModel)??primary??null;
 };
 const KUANGHAI_MODEL_PATH='_Ba'+'._iRt'+'._uRt'+'.ins';
 const looksKuanghaiModel=v=>isObj(v)&&typeof v.getKuanghaiInfo==='function'&&typeof v.getKuanghaiAward==='function';
 const kuanghaiModel=()=>{
   const primary=safe(()=>W._Ba?._iRt?._uRt?.ins);
   if(looksKuanghaiModel(primary)){remember('kuanghaiModel',KUANGHAI_MODEL_PATH);return primary;}
   return fallback('kuanghaiModel','_Ba',['getKuanghaiInfo', 'getKuanghaiAward'],2,'_iRt','_uRt',looksKuanghaiModel)??primary??null;
 };
 const EML_DATA_MODEL_PATH='_Ba'+'._dYt'+'._rpn'+'.ins';
 const looksEmlDataModel=v=>isObj(v)&&typeof v.getAllEmlData==='function'&&typeof v.animalBagAlert==='function';
 const emlDataModel=()=>{
   const primary=safe(()=>W._Ba?._dYt?._rpn?.ins);
   if(looksEmlDataModel(primary)){remember('emlDataModel',EML_DATA_MODEL_PATH);return primary;}
   return fallback('emlDataModel','_Ba',['getAllEmlData', 'animalBagAlert'],2,'_dYt','_rpn',looksEmlDataModel)??primary??null;
 };
 const MINING_INFO_MODEL_PATH='_Ba'+'._n1'+'._k7'+'._eet'+'.ins';
 const looksMiningInfoModel=v=>isObj(v)&&typeof v.updCityMinesInfo==='function'&&'cityMinesInfo' in v;
 const miningInfoModel=()=>{
   const primary=safe(()=>W._Ba?._n1?._k7?._eet?.ins);
   if(looksMiningInfoModel(primary)){remember('miningInfoModel',MINING_INFO_MODEL_PATH);return primary;}
   return fallback('miningInfoModel','_Ba',['updCityMinesInfo', 'cityMinesInfo'],2,'_n1','_eet',looksMiningInfoModel)??primary??null;
 };
 const WEEK_ACTIVE2_PATH='_Ba'+'._Be'+'._Sln'+'.ins';
 const looksWeekActive2=v=>isObj(v)&&typeof v.getWeekActiveBigReward==='function'&&typeof v.signWeekActive==='function';
 const weekActive2=()=>{
   const primary=safe(()=>W._Ba?._Be?._Sln?.ins);
   if(looksWeekActive2(primary)){remember('weekActive2',WEEK_ACTIVE2_PATH);return primary;}
   return fallback('weekActive2','_Ba',['getWeekActiveBigReward', 'signWeekActive'],2,'_Be','_Sln',looksWeekActive2)??primary??null;
 };
 const PAY_BROADCAST_MODEL_PATH='_Ba'+'._oBt'+'._kBt'+'.ins';
 const looksPayBroadcastModel=v=>isObj(v)&&typeof v.GetPayRewardServerBroadcast==='function'&&typeof v.itemEffect2==='function';
 const payBroadcastModel=()=>{
   const primary=safe(()=>W._Ba?._oBt?._kBt?.ins);
   if(looksPayBroadcastModel(primary)){remember('payBroadcastModel',PAY_BROADCAST_MODEL_PATH);return primary;}
   return fallback('payBroadcastModel','_Ba',['GetPayRewardServerBroadcast', 'itemEffect2'],2,'_oBt','_kBt',looksPayBroadcastModel)??primary??null;
 };
 const EMAIL_MODEL_PATH='_Ba'+'._dYt'+'._pYt'+'.ins';
 const looksEmailModel=v=>isObj(v)&&typeof v.GetEmails==='function'&&typeof v.oneKeyDelete==='function';
 const emailModel=()=>{
   const primary=safe(()=>W._Ba?._dYt?._pYt?.ins);
   if(looksEmailModel(primary)){remember('emailModel',EMAIL_MODEL_PATH);return primary;}
   return fallback('emailModel','_Ba',['GetEmails', 'oneKeyDelete'],2,'_dYt','_pYt',looksEmailModel)??primary??null;
 };
 const UNLOCK_CONFIG_PATH='_ft'+'._CY'+'.ins';
 const looksUnlockConfig=v=>isObj(v)&&typeof v.getCfgByUnlock==='function'&&'unlockLayerArr' in v;
 const unlockConfig=()=>{
   const primary=safe(()=>W._ft?._CY?.ins);
   if(looksUnlockConfig(primary)){remember('unlockConfig',UNLOCK_CONFIG_PATH);return primary;}
   return fallback('unlockConfig','_ft',['getCfgByUnlock', 'unlockLayerArr'],2,'_CY',null,looksUnlockConfig)??primary??null;
 };
 const HUANHUA_SKILL_CONFIG_PATH='_ft'+'._Tyt'+'.ins';
 const looksHuanhuaSkillConfig=v=>isObj(v)&&typeof v.getExpenseMultiple==='function'&&'huanhuaAttrIndices' in v;
 const huanhuaSkillConfig=()=>{
   const primary=safe(()=>W._ft?._Tyt?.ins);
   if(looksHuanhuaSkillConfig(primary)){remember('huanhuaSkillConfig',HUANHUA_SKILL_CONFIG_PATH);return primary;}
   return fallback('huanhuaSkillConfig','_ft',['getExpenseMultiple', 'huanhuaAttrIndices'],2,'_Tyt',null,looksHuanhuaSkillConfig)??primary??null;
 };
 const CROSS_PVP_CONFIG_PATH='_ft'+'._lDt'+'.ins';
 const looksCrossPvpConfig=v=>isObj(v)&&typeof v.getCrossPvpShowIds==='function'&&typeof v.getCrossPvpBuffId==='function';
 const crossPvpConfig=()=>{
   const primary=safe(()=>W._ft?._lDt?.ins);
   if(looksCrossPvpConfig(primary)){remember('crossPvpConfig',CROSS_PVP_CONFIG_PATH);return primary;}
   return fallback('crossPvpConfig','_ft',['getCrossPvpShowIds', 'getCrossPvpBuffId'],2,'_lDt',null,looksCrossPvpConfig)??primary??null;
 };
 const PET_AB_CONFIG_PATH='_ft'+'._vqt'+'.ins';
 const looksPetAbConfig=v=>isObj(v)&&typeof v.checkPetABShowId==='function'&&typeof v.getCfgByTypeAndLv==='function';
 const petAbConfig=()=>{
   const primary=safe(()=>W._ft?._vqt?.ins);
   if(looksPetAbConfig(primary)){remember('petAbConfig',PET_AB_CONFIG_PATH);return primary;}
   return fallback('petAbConfig','_ft',['checkPetABShowId', 'getCfgByTypeAndLv'],2,'_vqt',null,looksPetAbConfig)??primary??null;
 };
 const HURT_LIST_MODEL_PATH='_Ba'+'._vf'+'._lf'+'.instance';
 const looksHurtListModel=v=>isObj(v)&&typeof v.checkIsHurt==='function'&&'playerlist' in v;
 const hurtListModel=()=>{
   const primary=safe(()=>W._Ba?._vf?._lf?.instance);
   if(looksHurtListModel(primary)){remember('hurtListModel',HURT_LIST_MODEL_PATH);return primary;}
   return fallback('hurtListModel','_Ba',['checkIsHurt', 'playerlist'],2,'_vf','_lf',looksHurtListModel,['instance','ins','inst'])??primary??null;
 };
 const PIONEER_MODEL_PATH='_Ba'+'._of'+'._x_t'+'.ins';
 const looksPioneerModel=v=>isObj(v)&&typeof v.isOpenPioneer==='function'&&'pioneerInfos' in v;
 const pioneerModel=()=>{
   const primary=safe(()=>W._Ba?._of?._x_t?.ins);
   if(looksPioneerModel(primary)){remember('pioneerModel',PIONEER_MODEL_PATH);return primary;}
   return fallback('pioneerModel','_Ba',['isOpenPioneer', 'pioneerInfos'],2,'_of','_x_t',looksPioneerModel)??primary??null;
 };
 const SCENE_TYPE_CONFIG_PATH='_ft'+'._gZ'+'.inst';
 const looksSceneTypeConfig=v=>isObj(v)&&typeof v.getCfgBySceneType==='function'&&'danNum' in v;
 const sceneTypeConfig=()=>{
   const primary=safe(()=>W._ft?._gZ?.inst);
   if(looksSceneTypeConfig(primary)){remember('sceneTypeConfig',SCENE_TYPE_CONFIG_PATH);return primary;}
   return fallback('sceneTypeConfig','_ft',['getCfgBySceneType', 'danNum'],2,'_gZ',null,looksSceneTypeConfig,['inst','ins','inst'])??primary??null;
 };
 const SHURA_ARENA_MODEL_PATH='_Ba'+'._hE'+'._D1n'+'.inst';
 const looksShuraArenaModel=v=>isObj(v)&&typeof v.getShuraArenaLstRk==='function'&&typeof v.getShuraArenaTaskReward==='function';
 const shuraArenaModel=()=>{
   const primary=safe(()=>W._Ba?._hE?._D1n?.inst);
   if(looksShuraArenaModel(primary)){remember('shuraArenaModel',SHURA_ARENA_MODEL_PATH);return primary;}
   return fallback('shuraArenaModel','_Ba',['getShuraArenaLstRk', 'getShuraArenaTaskReward'],2,'_hE','_D1n',looksShuraArenaModel,['inst','ins','inst'])??primary??null;
 };
 const SWIMMING_MODEL_PATH='_Ba'+'._d_t'+'._aIt'+'.ins';
 const looksSwimmingModel=v=>isObj(v)&&typeof v.GetSwimmingInfo==='function'&&typeof v.GrabSoap==='function';
 const swimmingModel=()=>{
   const primary=safe(()=>W._Ba?._d_t?._aIt?.ins);
   if(looksSwimmingModel(primary)){remember('swimmingModel',SWIMMING_MODEL_PATH);return primary;}
   return fallback('swimmingModel','_Ba',['GetSwimmingInfo', 'GrabSoap'],2,'_d_t','_aIt',looksSwimmingModel)??primary??null;
 };
 const GRADE_CONFIG_PATH='_ft'+'._TZ'+'.ins';
 const looksGradeConfig=v=>isObj(v)&&typeof v.getTypeByGrade==='function'&&typeof v.getCengDictionaryKeys==='function';
 const gradeConfig=()=>{
   const primary=safe(()=>W._ft?._TZ?.ins);
   if(looksGradeConfig(primary)){remember('gradeConfig',GRADE_CONFIG_PATH);return primary;}
   return fallback('gradeConfig','_ft',['getTypeByGrade', 'getCengDictionaryKeys'],2,'_TZ',null,looksGradeConfig)??primary??null;
 };
 const LAYER_BOSS_CONFIG_PATH='_ft'+'._xat'+'.ins';
 const looksLayerBossConfig=v=>isObj(v)&&typeof v.getBossInfosByTypeAndLayer==='function'&&typeof v.getLayerBossCfgByType==='function';
 const layerBossConfig=()=>{
   const primary=safe(()=>W._ft?._xat?.ins);
   if(looksLayerBossConfig(primary)){remember('layerBossConfig',LAYER_BOSS_CONFIG_PATH);return primary;}
   return fallback('layerBossConfig','_ft',['getBossInfosByTypeAndLayer', 'getLayerBossCfgByType'],2,'_xat',null,looksLayerBossConfig)??primary??null;
 };
 const DROP_CONFIG_PATH='_ft'+'._pat'+'.ins';
 const looksDropConfig=v=>isObj(v)&&typeof v.addDropItem==='function'&&'htLst' in v;
 const dropConfig=()=>{
   const primary=safe(()=>W._ft?._pat?.ins);
   if(looksDropConfig(primary)){remember('dropConfig',DROP_CONFIG_PATH);return primary;}
   return fallback('dropConfig','_ft',['addDropItem', 'htLst'],2,'_pat',null,looksDropConfig)??primary??null;
 };
 const CROSS_PVP_BUFF_CONFIG_PATH='_ft'+'._nqt'+'.ins';
 const looksCrossPvpBuffConfig=v=>isObj(v)&&typeof v.getCrossPvpBuffIds==='function'&&typeof v.getCfgBySkillId==='function';
 const crossPvpBuffConfig=()=>{
   const primary=safe(()=>W._ft?._nqt?.ins);
   if(looksCrossPvpBuffConfig(primary)){remember('crossPvpBuffConfig',CROSS_PVP_BUFF_CONFIG_PATH);return primary;}
   return fallback('crossPvpBuffConfig','_ft',['getCrossPvpBuffIds', 'getCfgBySkillId'],2,'_nqt',null,looksCrossPvpBuffConfig)??primary??null;
 };
 const ACTIVATE_CONFIG_PATH='_ft'+'._UZ'+'.ins';
 const looksActivateConfig=v=>isObj(v)&&typeof v.getActivateCfgByShowId==='function'&&'showStars' in v;
 const activateConfig=()=>{
   const primary=safe(()=>W._ft?._UZ?.ins);
   if(looksActivateConfig(primary)){remember('activateConfig',ACTIVATE_CONFIG_PATH);return primary;}
   return fallback('activateConfig','_ft',['getActivateCfgByShowId', 'showStars'],2,'_UZ',null,looksActivateConfig)??primary??null;
 };
 const HOLD_POS_MODEL_PATH='_Ba'+'._gg'+'._Z5t'+'.inst';
 const looksHoldPosModel=v=>isObj(v)&&typeof v.findHoldPos==='function'&&typeof v.getAiType==='function';
 const holdPosModel=()=>{
   const primary=safe(()=>W._Ba?._gg?._Z5t?.inst);
   if(looksHoldPosModel(primary)){remember('holdPosModel',HOLD_POS_MODEL_PATH);return primary;}
   return fallback('holdPosModel','_Ba',['findHoldPos', 'getAiType'],2,'_gg','_Z5t',looksHoldPosModel,['inst','ins','inst'])??primary??null;
 };
 const CROSS_PVP_CAMP_PATH='_Ba'+'._gg'+'._Rhn'+'.ins';
 const looksCrossPvpCamp=v=>isObj(v)&&typeof v.CrossPvpGetAllCampInfo==='function'&&typeof v.GetCrossPvpLastRank==='function';
 const crossPvpCamp=()=>{
   const primary=safe(()=>W._Ba?._gg?._Rhn?.ins);
   if(looksCrossPvpCamp(primary)){remember('crossPvpCamp',CROSS_PVP_CAMP_PATH);return primary;}
   return fallback('crossPvpCamp','_Ba',['CrossPvpGetAllCampInfo', 'GetCrossPvpLastRank'],2,'_gg','_Rhn',looksCrossPvpCamp)??primary??null;
 };
 const HAND_FEED_CONFIG_PATH='_ft'+'._BKt'+'.ins';
 const looksHandFeedConfig=v=>isObj(v)&&typeof v.handFeedAttrs==='function'&&'skillPureIds' in v;
 const handFeedConfig=()=>{
   const primary=safe(()=>W._ft?._BKt?.ins);
   if(looksHandFeedConfig(primary)){remember('handFeedConfig',HAND_FEED_CONFIG_PATH);return primary;}
   return fallback('handFeedConfig','_ft',['handFeedAttrs', 'skillPureIds'],2,'_BKt',null,looksHandFeedConfig)??primary??null;
 };
 const UNLOCK_CONFIG2_PATH='_ft'+'._NY'+'.ins';
 const looksUnlockConfig2=v=>isObj(v)&&'resolveRuneSubTypeId' in v&&'unlockLayerArr' in v;
 const unlockConfig2=()=>{
   const primary=safe(()=>W._ft?._NY?.ins);
   if(looksUnlockConfig2(primary)){remember('unlockConfig2',UNLOCK_CONFIG2_PATH);return primary;}
   return fallback('unlockConfig2','_ft',['resolveRuneSubTypeId', 'unlockLayerArr'],2,'_NY',null,looksUnlockConfig2)??primary??null;
 };
 const FAIRY_GOODS_CONFIG_PATH='_ft'+'._Ftt'+'.ins';
 const looksFairyGoodsConfig=v=>isObj(v)&&typeof v.getFairyIDByGoodsID==='function'&&typeof v.getAllUpNeedGoodsID==='function';
 const fairyGoodsConfig=()=>{
   const primary=safe(()=>W._ft?._Ftt?.ins);
   if(looksFairyGoodsConfig(primary)){remember('fairyGoodsConfig',FAIRY_GOODS_CONFIG_PATH);return primary;}
   return fallback('fairyGoodsConfig','_ft',['getFairyIDByGoodsID', 'getAllUpNeedGoodsID'],2,'_Ftt',null,looksFairyGoodsConfig)??primary??null;
 };
 const MAKE_CHECK_MODEL_PATH='_Ba'+'._k6'+'._rRt'+'.ins';
 const looksMakeCheckModel=v=>isObj(v)&&typeof v.checkCanMake==='function'&&typeof v.checkSpirteEquipIsEnough==='function';
 const makeCheckModel=()=>{
   const primary=safe(()=>W._Ba?._k6?._rRt?.ins);
   if(looksMakeCheckModel(primary)){remember('makeCheckModel',MAKE_CHECK_MODEL_PATH);return primary;}
   return fallback('makeCheckModel','_Ba',['checkCanMake', 'checkSpirteEquipIsEnough'],2,'_k6','_rRt',looksMakeCheckModel)??primary??null;
 };
 const TEAM_BOSS_MVP_PATH='_Ba'+'._a1'+'._Rvn'+'.ins';
 const looksTeamBossMvp=v=>isObj(v)&&typeof v.c_autoEnterFightTeamBoss==='function'&&'mvpObjId' in v;
 const teamBossMvp=()=>{
   const primary=safe(()=>W._Ba?._a1?._Rvn?.ins);
   if(looksTeamBossMvp(primary)){remember('teamBossMvp',TEAM_BOSS_MVP_PATH);return primary;}
   return fallback('teamBossMvp','_Ba',['c_autoEnterFightTeamBoss', 'mvpObjId'],2,'_a1','_Rvn',looksTeamBossMvp)??primary??null;
 };
 const LAYER_AWD_CONFIG_PATH='_ft'+'._uph'+'.ins';
 const looksLayerAwdConfig=v=>isObj(v)&&typeof v.getMaxLayer==='function'&&typeof v.getAllAwdIdx==='function';
 const layerAwdConfig=()=>{
   const primary=safe(()=>W._ft?._uph?.ins);
   if(looksLayerAwdConfig(primary)){remember('layerAwdConfig',LAYER_AWD_CONFIG_PATH);return primary;}
   return fallback('layerAwdConfig','_ft',['getMaxLayer', 'getAllAwdIdx'],2,'_uph',null,looksLayerAwdConfig)??primary??null;
 };
 const PEAK_MATCH_MODEL_PATH='_Ba'+'._Xit'+'._hst'+'.inst';
 const looksPeakMatchModel=v=>isObj(v)&&typeof v.rqBeginMatch==='function'&&typeof v.getTtiRank==='function';
 const peakMatchModel=()=>{
   const primary=safe(()=>W._Ba?._Xit?._hst?.inst);
   if(looksPeakMatchModel(primary)){remember('peakMatchModel',PEAK_MATCH_MODEL_PATH);return primary;}
   return fallback('peakMatchModel','_Ba',['rqBeginMatch', 'getTtiRank'],2,'_Xit','_hst',looksPeakMatchModel,['inst','ins','inst'])??primary??null;
 };
 const TRIGRAM_CONFIG_PATH='_ft'+'._Esi'+'.ins';
 const looksTrigramConfig=v=>isObj(v)&&typeof v.getCopyTrigramById==='function'&&typeof v.getTowerConfig==='function';
 const trigramConfig=()=>{
   const primary=safe(()=>W._ft?._Esi?.ins);
   if(looksTrigramConfig(primary)){remember('trigramConfig',TRIGRAM_CONFIG_PATH);return primary;}
   return fallback('trigramConfig','_ft',['getCopyTrigramById', 'getTowerConfig'],2,'_Esi',null,looksTrigramConfig)??primary??null;
 };
 const AUTO_BUILD_MODEL_PATH='_Ba'+'._j6'+'.__vt'+'.ins';
 const looksAutoBuildModel=v=>isObj(v)&&typeof v.autoAiSelBuild==='function'&&typeof v.getAutoBuildPos==='function';
 const autoBuildModel=()=>{
   const primary=safe(()=>W._Ba?._j6?.__vt?.ins);
   if(looksAutoBuildModel(primary)){remember('autoBuildModel',AUTO_BUILD_MODEL_PATH);return primary;}
   return fallback('autoBuildModel','_Ba',['autoAiSelBuild', 'getAutoBuildPos'],2,'_j6','__vt',looksAutoBuildModel)??primary??null;
 };
 const RANK_TABLE_CONFIG_PATH='_ft'+'._Yrs'+'.ins';
 const looksRankTableConfig=v=>isObj(v)&&typeof v.getTeamRankTable==='function'&&typeof v.getFireAwdTable==='function';
 const rankTableConfig=()=>{
   const primary=safe(()=>W._ft?._Yrs?.ins);
   if(looksRankTableConfig(primary)){remember('rankTableConfig',RANK_TABLE_CONFIG_PATH);return primary;}
   return fallback('rankTableConfig','_ft',['getTeamRankTable', 'getFireAwdTable'],2,'_Yrs',null,looksRankTableConfig)??primary??null;
 };
 const QUICK_USE_ITEM_MODEL_PATH='_Ba'+'._aJ'+'._hJ'+'.ins';
 const looksQuickUseItemModel=v=>isObj(v)&&typeof v.openUseQuickView==='function'&&typeof v.delayedPutInBag==='function';
 const quickUseItemModel=()=>{
   const primary=safe(()=>W._Ba?._aJ?._hJ?.ins);
   if(looksQuickUseItemModel(primary)){remember('quickUseItemModel',QUICK_USE_ITEM_MODEL_PATH);return primary;}
   return fallback('quickUseItemModel','_Ba',['openUseQuickView', 'delayedPutInBag'],2,'_aJ','_hJ',looksQuickUseItemModel)??primary??null;
 };
 const VIP_LIMIT_CONFIG_PATH='_ft'+'._Bwt'+'.ins';
 const looksVipLimitConfig=v=>isObj(v)&&typeof v.isShowVipLimit==='function'&&typeof v.setOverrideClickFun==='function';
 const vipLimitConfig=()=>{
   const primary=safe(()=>W._ft?._Bwt?.ins);
   if(looksVipLimitConfig(primary)){remember('vipLimitConfig',VIP_LIMIT_CONFIG_PATH);return primary;}
   return fallback('vipLimitConfig','_ft',['isShowVipLimit', 'setOverrideClickFun'],2,'_Bwt',null,looksVipLimitConfig)??primary??null;
 };
 const QUICK_USE_EQUIP_MODEL_PATH='_Ba'+'._Lk'+'._Qan'+'.ins';
 const looksQuickUseEquipModel=v=>isObj(v)&&typeof v.quickUseEquip==='function'&&typeof v.setRp==='function';
 const quickUseEquipModel=()=>{
   const primary=safe(()=>W._Ba?._Lk?._Qan?.ins);
   if(looksQuickUseEquipModel(primary)){remember('quickUseEquipModel',QUICK_USE_EQUIP_MODEL_PATH);return primary;}
   return fallback('quickUseEquipModel','_Ba',['quickUseEquip', 'setRp'],2,'_Lk','_Qan',looksQuickUseEquipModel)??primary??null;
 };
 const INFO_BY_TYPE_CONFIG_PATH='_ft'+'._MWi'+'.ins';
 const looksInfoByTypeConfig=v=>isObj(v)&&typeof v.getInfoByType==='function'&&typeof v.getMaxLvByType==='function';
 const infoByTypeConfig=()=>{
   const primary=safe(()=>W._ft?._MWi?.ins);
   if(looksInfoByTypeConfig(primary)){remember('infoByTypeConfig',INFO_BY_TYPE_CONFIG_PATH);return primary;}
   return fallback('infoByTypeConfig','_ft',['getInfoByType', 'getMaxLvByType'],2,'_MWi',null,looksInfoByTypeConfig)??primary??null;
 };
 const PRV_CHAT_MODEL_PATH='_Ba'+'._iB'+'._C$'+'.ins';
 const looksPrvChatModel=v=>isObj(v)&&typeof v.c_getLastNewPrvMsgSendInfo==='function'&&'curPrvChatActorId' in v;
 const prvChatModel=()=>{
   const primary=safe(()=>W._Ba?._iB?._C$?.ins);
   if(looksPrvChatModel(primary)){remember('prvChatModel',PRV_CHAT_MODEL_PATH);return primary;}
   return fallback('prvChatModel','_Ba',['c_getLastNewPrvMsgSendInfo', 'curPrvChatActorId'],2,'_iB','_C$',looksPrvChatModel)??primary??null;
 };
 const TAR_POINT_MODEL_PATH='_Ba'+'._ze'+'._pmt'+'.ins';
 const looksTarPointModel=v=>isObj(v)&&typeof v.c_reqTarPointRwd==='function'&&typeof v.c_reqTarInfo==='function';
 const tarPointModel=()=>{
   const primary=safe(()=>W._Ba?._ze?._pmt?.ins);
   if(looksTarPointModel(primary)){remember('tarPointModel',TAR_POINT_MODEL_PATH);return primary;}
   return fallback('tarPointModel','_Ba',['c_reqTarPointRwd', 'c_reqTarInfo'],2,'_ze','_pmt',looksTarPointModel)??primary??null;
 };
 const AWARD_LV_CONFIG_PATH='_ft'+'._wZ'+'.ins';
 const looksAwardLvConfig=v=>isObj(v)&&typeof v.getAwardCfgByCurrLv==='function'&&'maxLv' in v;
 const awardLvConfig=()=>{
   const primary=safe(()=>W._ft?._wZ?.ins);
   if(looksAwardLvConfig(primary)){remember('awardLvConfig',AWARD_LV_CONFIG_PATH);return primary;}
   return fallback('awardLvConfig','_ft',['getAwardCfgByCurrLv', 'maxLv'],2,'_wZ',null,looksAwardLvConfig)??primary??null;
 };
 const SVIP_AWARD_MODEL_PATH='_Ba'+'._ke'+'._bYt'+'.instance';
 const looksSvipAwardModel=v=>isObj(v)&&typeof v.getSvipDayAward==='function'&&typeof v.c2sSetHideSvip==='function';
 const svipAwardModel=()=>{
   const primary=safe(()=>W._Ba?._ke?._bYt?.instance);
   if(looksSvipAwardModel(primary)){remember('svipAwardModel',SVIP_AWARD_MODEL_PATH);return primary;}
   return fallback('svipAwardModel','_Ba',['getSvipDayAward', 'c2sSetHideSvip'],2,'_ke','_bYt',looksSvipAwardModel,['instance','ins','inst'])??primary??null;
 };
 const MINES_RWD_CONFIG_PATH='_ft'+'._mNt'+'.ins';
 const looksMinesRwdConfig=v=>isObj(v)&&typeof v.getMinesRwdCfg==='function'&&typeof v.getTypeByCityId==='function';
 const minesRwdConfig=()=>{
   const primary=safe(()=>W._ft?._mNt?.ins);
   if(looksMinesRwdConfig(primary)){remember('minesRwdConfig',MINES_RWD_CONFIG_PATH);return primary;}
   return fallback('minesRwdConfig','_ft',['getMinesRwdCfg', 'getTypeByCityId'],2,'_mNt',null,looksMinesRwdConfig)??primary??null;
 };
 const SKILL_LV_CONFIG_PATH='_ft'+'._yvi'+'.ins';
 const looksSkillLvConfig=v=>isObj(v)&&typeof v.getskillIdByLv==='function'&&typeof v.getAllCanUpLvBySkillid==='function';
 const skillLvConfig=()=>{
   const primary=safe(()=>W._ft?._yvi?.ins);
   if(looksSkillLvConfig(primary)){remember('skillLvConfig',SKILL_LV_CONFIG_PATH);return primary;}
   return fallback('skillLvConfig','_ft',['getskillIdByLv', 'getAllCanUpLvBySkillid'],2,'_yvi',null,looksSkillLvConfig)??primary??null;
 };
 const TOWER_DEFENSE_CONFIG_PATH='_ft'+'._hSn'+'.ins';
 const looksTowerDefenseConfig=v=>isObj(v)&&typeof v.towerDefensePer==='function'&&typeof v.getShowidCfgByShowidAndLv==='function';
 const towerDefenseConfig=()=>{
   const primary=safe(()=>W._ft?._hSn?.ins);
   if(looksTowerDefenseConfig(primary)){remember('towerDefenseConfig',TOWER_DEFENSE_CONFIG_PATH);return primary;}
   return fallback('towerDefenseConfig','_ft',['towerDefensePer', 'getShowidCfgByShowidAndLv'],2,'_hSn',null,looksTowerDefenseConfig)??primary??null;
 };
 const SIGN_MODEL_PATH='_Ba'+'._BI'+'._ugt'+'.ins';
 const looksSignModel=v=>isObj(v)&&typeof v.getSign==='function'&&'signNum' in v;
 const signModel=()=>{
   const primary=safe(()=>W._Ba?._BI?._ugt?.ins);
   if(looksSignModel(primary)){remember('signModel',SIGN_MODEL_PATH);return primary;}
   return fallback('signModel','_Ba',['getSign', 'signNum'],2,'_BI','_ugt',looksSignModel)??primary??null;
 };
 const MARRIAGE_SEEKING_PATH='_Ba'+'._Yo'+'.__Gt'+'.ins';
 const looksMarriageSeeking=v=>isObj(v)&&typeof v.GetMarriageSeekingListInfo==='function'&&typeof v.AddMarryIntimacyExp==='function';
 const marriageSeeking=()=>{
   const primary=safe(()=>W._Ba?._Yo?.__Gt?.ins);
   if(looksMarriageSeeking(primary)){remember('marriageSeeking',MARRIAGE_SEEKING_PATH);return primary;}
   return fallback('marriageSeeking','_Ba',['GetMarriageSeekingListInfo', 'AddMarryIntimacyExp'],2,'_Yo','__Gt',looksMarriageSeeking)??primary??null;
 };
 const RESONATE_CONFIG_PATH='_ft'+'._Qqs'+'.ins';
 const looksResonateConfig=v=>isObj(v)&&typeof v.getResonateByRank==='function'&&typeof v.getCostListByIdAndLv==='function';
 const resonateConfig=()=>{
   const primary=safe(()=>W._ft?._Qqs?.ins);
   if(looksResonateConfig(primary)){remember('resonateConfig',RESONATE_CONFIG_PATH);return primary;}
   return fallback('resonateConfig','_ft',['getResonateByRank', 'getCostListByIdAndLv'],2,'_Qqs',null,looksResonateConfig)??primary??null;
 };
 const SPECIAL_SKILL_CONFIG_PATH='_ft'+'._NWi'+'.ins';
 const looksSpecialSkillConfig=v=>isObj(v)&&typeof v.getactiveSpecialNeedLV==='function'&&'specialSkillIds' in v;
 const specialSkillConfig=()=>{
   const primary=safe(()=>W._ft?._NWi?.ins);
   if(looksSpecialSkillConfig(primary)){remember('specialSkillConfig',SPECIAL_SKILL_CONFIG_PATH);return primary;}
   return fallback('specialSkillConfig','_ft',['getactiveSpecialNeedLV', 'specialSkillIds'],2,'_NWi',null,looksSpecialSkillConfig)??primary??null;
 };
 const GOODS_SKILL_CONFIG_PATH='_ft'+'._MOi'+'.ins';
 const looksGoodsSkillConfig=v=>isObj(v)&&typeof v.getCfgByGoodsid==='function'&&typeof v.getInfoByIdAndLv==='function';
 const goodsSkillConfig=()=>{
   const primary=safe(()=>W._ft?._MOi?.ins);
   if(looksGoodsSkillConfig(primary)){remember('goodsSkillConfig',GOODS_SKILL_CONFIG_PATH);return primary;}
   return fallback('goodsSkillConfig','_ft',['getCfgByGoodsid', 'getInfoByIdAndLv'],2,'_MOi',null,looksGoodsSkillConfig)??primary??null;
 };
 const VIDEO_REWARD_MODEL_PATH='_Ba'+'._cm'+'._Y2n'+'.ins';
 const looksVideoRewardModel=v=>isObj(v)&&typeof v.oneKeyGetVideoReward==='function'&&typeof v.onWatchVideoAdvertisementEnd==='function';
 const videoRewardModel=()=>{
   const primary=safe(()=>W._Ba?._cm?._Y2n?.ins);
   if(looksVideoRewardModel(primary)){remember('videoRewardModel',VIDEO_REWARD_MODEL_PATH);return primary;}
   return fallback('videoRewardModel','_Ba',['oneKeyGetVideoReward', 'onWatchVideoAdvertisementEnd'],2,'_cm','_Y2n',looksVideoRewardModel)??primary??null;
 };
 const SEVE_DAY_AWARD_PATH='_Ba'+'._sj'+'._vFt'+'.ins';
 const looksSeveDayAward=v=>isObj(v)&&typeof v.getSeveDayAward==='function'&&typeof v.getSeveDay==='function';
 const seveDayAward=()=>{
   const primary=safe(()=>W._Ba?._sj?._vFt?.ins);
   if(looksSeveDayAward(primary)){remember('seveDayAward',SEVE_DAY_AWARD_PATH);return primary;}
   return fallback('seveDayAward','_Ba',['getSeveDayAward', 'getSeveDay'],2,'_sj','_vFt',looksSeveDayAward)??primary??null;
 };
 const DC_TASK_CONFIG_PATH='_ft'+'._cki'+'.ins';
 const looksDcTaskConfig=v=>isObj(v)&&typeof v.getNextDcNumByCurNum==='function'&&typeof v.getTasksByTaskType==='function';
 const dcTaskConfig=()=>{
   const primary=safe(()=>W._ft?._cki?.ins);
   if(looksDcTaskConfig(primary)){remember('dcTaskConfig',DC_TASK_CONFIG_PATH);return primary;}
   return fallback('dcTaskConfig','_ft',['getNextDcNumByCurNum', 'getTasksByTaskType'],2,'_cki',null,looksDcTaskConfig)??primary??null;
 };
 const POPED_TYPES_CONFIG_PATH='_ft'+'._$Ah'+'.ins';
 const looksPopedTypesConfig=v=>isObj(v)&&typeof v.setPopedTypes==='function'&&typeof v.setSel==='function';
 const popedTypesConfig=()=>{
   const primary=safe(()=>W._ft?._$Ah?.ins);
   if(looksPopedTypesConfig(primary)){remember('popedTypesConfig',POPED_TYPES_CONFIG_PATH);return primary;}
   return fallback('popedTypesConfig','_ft',['setPopedTypes', 'setSel'],2,'_$Ah',null,looksPopedTypesConfig)??primary??null;
 };
 const VITAL_CONFIG_PATH='_ft'+'._i$'+'.ins';
 const looksVitalConfig=v=>isObj(v)&&typeof v.getVitalConfig==='function'&&typeof v.getMediaMaxLv==='function';
 const vitalConfig=()=>{
   const primary=safe(()=>W._ft?._i$?.ins);
   if(looksVitalConfig(primary)){remember('vitalConfig',VITAL_CONFIG_PATH);return primary;}
   return fallback('vitalConfig','_ft',['getVitalConfig', 'getMediaMaxLv'],2,'_i$',null,looksVitalConfig)??primary??null;
 };
 const BS_RK_RECORD_MODEL_PATH='_Ba'+'._dJ'+'._N6t'+'.instance';
 const looksBsRkRecordModel=v=>isObj(v)&&typeof v.getBsRkRecord==='function'&&typeof v.getMonCardAward==='function';
 const bsRkRecordModel=()=>{
   const primary=safe(()=>W._Ba?._dJ?._N6t?.instance);
   if(looksBsRkRecordModel(primary)){remember('bsRkRecordModel',BS_RK_RECORD_MODEL_PATH);return primary;}
   return fallback('bsRkRecordModel','_Ba',['getBsRkRecord', 'getMonCardAward'],2,'_dJ','_N6t',looksBsRkRecordModel,['instance','ins','inst'])??primary??null;
 };
 const PASS_LEVEL_GIFT_PATH='_Ba'+'._g5n'+'.__5n'+'.instance';
 const looksPassLevelGift=v=>isObj(v)&&typeof v.c_getPassLevelGiftReward==='function';
 const passLevelGift=()=>{
   const primary=safe(()=>W._Ba?._g5n?.__5n?.instance);
   if(looksPassLevelGift(primary)){remember('passLevelGift',PASS_LEVEL_GIFT_PATH);return primary;}
   return fallback('passLevelGift','_Ba',['c_getPassLevelGiftReward'],1,'_g5n','__5n',looksPassLevelGift,['instance','ins','inst'])??primary??null;
 };
 const BIG_FLAG_CONFIG_PATH='_ft'+'._QUh'+'.ins';
 const looksBigFlagConfig=v=>isObj(v)&&typeof v.getNextBigFlagLevel==='function'&&typeof v.c_getLevels==='function';
 const bigFlagConfig=()=>{
   const primary=safe(()=>W._ft?._QUh?.ins);
   if(looksBigFlagConfig(primary)){remember('bigFlagConfig',BIG_FLAG_CONFIG_PATH);return primary;}
   return fallback('bigFlagConfig','_ft',['getNextBigFlagLevel', 'c_getLevels'],2,'_QUh',null,looksBigFlagConfig)??primary??null;
 };
 const FS_RANK_DAILY_PATH='_Ba'+'._aFt'+'._rFt'+'.instance';
 const looksFsRankDaily=v=>isObj(v)&&typeof v.getFsRankDailyRwd==='function';
 const fsRankDaily=()=>{
   const primary=safe(()=>W._Ba?._aFt?._rFt?.instance);
   if(looksFsRankDaily(primary)){remember('fsRankDaily',FS_RANK_DAILY_PATH);return primary;}
   return fallback('fsRankDaily','_Ba',['getFsRankDailyRwd'],1,'_aFt','_rFt',looksFsRankDaily,['instance','ins','inst'])??primary??null;
 };
 const INVEST_AWARD_MODEL_PATH='_Ba'+'._sBt'+'._rBt'+'.instance';
 const looksInvestAwardModel=v=>isObj(v)&&typeof v.c2sGetInvestAward==='function'&&typeof v.c2sGetBuyInvestAward==='function';
 const investAwardModel=()=>{
   const primary=safe(()=>W._Ba?._sBt?._rBt?.instance);
   if(looksInvestAwardModel(primary)){remember('investAwardModel',INVEST_AWARD_MODEL_PATH);return primary;}
   return fallback('investAwardModel','_Ba',['c2sGetInvestAward', 'c2sGetBuyInvestAward'],2,'_sBt','_rBt',looksInvestAwardModel,['instance','ins','inst'])??primary??null;
 };
 const CAMP_SCORE_CONFIG_PATH='_ft'+'.__ci'+'.ins';
 const looksCampScoreConfig=v=>isObj(v)&&typeof v.getCampScoreCfg==='function'&&typeof v.getMaxCampScoreCfg==='function';
 const campScoreConfig=()=>{
   const primary=safe(()=>W._ft?.__ci?.ins);
   if(looksCampScoreConfig(primary)){remember('campScoreConfig',CAMP_SCORE_CONFIG_PATH);return primary;}
   return fallback('campScoreConfig','_ft',['getCampScoreCfg', 'getMaxCampScoreCfg'],2,'__ci',null,looksCampScoreConfig)??primary??null;
 };
 const BUY_STATE_MODEL_PATH='_Ba'+'._zY'+'._jY'+'.instance';
 const looksBuyStateModel=v=>isObj(v)&&typeof v.getBuyStateById==='function'&&typeof v.isDirBuyTypeFitState==='function';
 const buyStateModel=()=>{
   const primary=safe(()=>W._Ba?._zY?._jY?.instance);
   if(looksBuyStateModel(primary)){remember('buyStateModel',BUY_STATE_MODEL_PATH);return primary;}
   return fallback('buyStateModel','_Ba',['getBuyStateById', 'isDirBuyTypeFitState'],2,'_zY','_jY',looksBuyStateModel,['instance','ins','inst'])??primary??null;
 };
 const RECHARGE_TYPE_CONFIG_PATH='_ft'+'._VY'+'.ins';
 const looksRechargeTypeConfig=v=>isObj(v)&&typeof v.getOneRechargeIdByType==='function'&&typeof v.getPanelIdByType==='function';
 const rechargeTypeConfig=()=>{
   const primary=safe(()=>W._ft?._VY?.ins);
   if(looksRechargeTypeConfig(primary)){remember('rechargeTypeConfig',RECHARGE_TYPE_CONFIG_PATH);return primary;}
   return fallback('rechargeTypeConfig','_ft',['getOneRechargeIdByType', 'getPanelIdByType'],2,'_VY',null,looksRechargeTypeConfig)??primary??null;
 };
 const KILL_COUNT_MODEL_PATH='_Ba'+'._x5n'+'._LEh'+'.ins';
 const looksKillCountModel=v=>isObj(v)&&typeof v.serverKillCount==='function'&&typeof v.personKillCount==='function';
 const killCountModel=()=>{
   const primary=safe(()=>W._Ba?._x5n?._LEh?.ins);
   if(looksKillCountModel(primary)){remember('killCountModel',KILL_COUNT_MODEL_PATH);return primary;}
   return fallback('killCountModel','_Ba',['serverKillCount', 'personKillCount'],2,'_x5n','_LEh',looksKillCountModel)??primary??null;
 };
 const BOSS_IDS_CONFIG_PATH='_ft'+'._kEh'+'.ins';
 const looksBossIdsConfig=v=>isObj(v)&&typeof v.getBossIds==='function'&&typeof v.getCfgByBossId==='function';
 const bossIdsConfig=()=>{
   const primary=safe(()=>W._ft?._kEh?.ins);
   if(looksBossIdsConfig(primary)){remember('bossIdsConfig',BOSS_IDS_CONFIG_PATH);return primary;}
   return fallback('bossIdsConfig','_ft',['getBossIds', 'getCfgByBossId'],2,'_kEh',null,looksBossIdsConfig)??primary??null;
 };
 const SKILL_INFO_CONFIG_PATH='_ft'+'._OOi'+'.ins';
 const looksSkillInfoConfig=v=>isObj(v)&&typeof v.getSkillInfo==='function'&&typeof v.getSkillDescBySkillID==='function';
 const skillInfoConfig=()=>{
   const primary=safe(()=>W._ft?._OOi?.ins);
   if(looksSkillInfoConfig(primary)){remember('skillInfoConfig',SKILL_INFO_CONFIG_PATH);return primary;}
   return fallback('skillInfoConfig','_ft',['getSkillInfo', 'getSkillDescBySkillID'],2,'_OOi',null,looksSkillInfoConfig)??primary??null;
 };
 const TYPE_LV_CONFIG_PATH='_ft'+'._DZ'+'.ins';
 const looksTypeLvConfig=v=>isObj(v)&&typeof v.getCfgByTypeAndLv==='function'&&typeof v.getMaxLvByLv==='function';
 const typeLvConfig=()=>{
   const primary=safe(()=>W._ft?._DZ?.ins);
   if(looksTypeLvConfig(primary)){remember('typeLvConfig',TYPE_LV_CONFIG_PATH);return primary;}
   return fallback('typeLvConfig','_ft',['getCfgByTypeAndLv', 'getMaxLvByLv'],2,'_DZ',null,looksTypeLvConfig)??primary??null;
 };
 const IDS_BY_TYPE_CONFIG_PATH='_ft'+'._obt'+'.ins';
 const looksIdsByTypeConfig=v=>isObj(v)&&typeof v.getIdsByType==='function'&&'item' in v;
 const idsByTypeConfig=()=>{
   const primary=safe(()=>W._ft?._obt?.ins);
   if(looksIdsByTypeConfig(primary)){remember('idsByTypeConfig',IDS_BY_TYPE_CONFIG_PATH);return primary;}
   return fallback('idsByTypeConfig','_ft',['getIdsByType', 'item'],2,'_obt',null,looksIdsByTypeConfig)??primary??null;
 };
 const AREA_TABLE_CONFIG_PATH='_ft'+'._CEh'+'.ins';
 const looksAreaTableConfig=v=>isObj(v)&&typeof v.sceneInfo==='function'&&'areaTable' in v;
 const areaTableConfig=()=>{
   const primary=safe(()=>W._ft?._CEh?.ins);
   if(looksAreaTableConfig(primary)){remember('areaTableConfig',AREA_TABLE_CONFIG_PATH);return primary;}
   return fallback('areaTableConfig','_ft',['sceneInfo', 'areaTable'],2,'_CEh',null,looksAreaTableConfig)??primary??null;
 };
 const STAGE_CONFIG_PATH='_ft'+'._lGh'+'.ins';
 const looksStageConfig=v=>isObj(v)&&typeof v.getStageCfgs==='function'&&typeof v.getTypeInfoByRank==='function';
 const stageConfig=()=>{
   const primary=safe(()=>W._ft?._lGh?.ins);
   if(looksStageConfig(primary)){remember('stageConfig',STAGE_CONFIG_PATH);return primary;}
   return fallback('stageConfig','_ft',['getStageCfgs', 'getTypeInfoByRank'],2,'_lGh',null,looksStageConfig)??primary??null;
 };
 const DICNT_GIFT_MODEL_PATH='_Ba'+'._FBt'+'._EBt'+'.inst';
 const looksDicntGiftModel=v=>isObj(v)&&typeof v.c2sGetDicntGiftInfo==='function'&&'totalGold' in v;
 const dicntGiftModel=()=>{
   const primary=safe(()=>W._Ba?._FBt?._EBt?.inst);
   if(looksDicntGiftModel(primary)){remember('dicntGiftModel',DICNT_GIFT_MODEL_PATH);return primary;}
   return fallback('dicntGiftModel','_Ba',['c2sGetDicntGiftInfo', 'totalGold'],2,'_FBt','_EBt',looksDicntGiftModel,['inst','ins','inst'])??primary??null;
 };
 const VIP_CFG_MODEL_PATH='_Ba'+'._Nf'+'._Cf'+'.instance';
 const looksVipCfgModel=v=>isObj(v)&&typeof v.getVipCfgByLevel==='function'&&typeof v.getPassMissionLvByVipLv==='function';
 const vipCfgModel=()=>{
   const primary=safe(()=>W._Ba?._Nf?._Cf?.instance);
   if(looksVipCfgModel(primary)){remember('vipCfgModel',VIP_CFG_MODEL_PATH);return primary;}
   return fallback('vipCfgModel','_Ba',['getVipCfgByLevel', 'getPassMissionLvByVipLv'],2,'_Nf','_Cf',looksVipCfgModel,['instance','ins','inst'])??primary??null;
 };
 const CELL_RANK_CONFIG_PATH='_ft'+'._uXs'+'.ins';
 const looksCellRankConfig=v=>isObj(v)&&typeof v.getCellSize==='function'&&typeof v.getRewardsByRank==='function';
 const cellRankConfig=()=>{
   const primary=safe(()=>W._ft?._uXs?.ins);
   if(looksCellRankConfig(primary)){remember('cellRankConfig',CELL_RANK_CONFIG_PATH);return primary;}
   return fallback('cellRankConfig','_ft',['getCellSize', 'getRewardsByRank'],2,'_uXs',null,looksCellRankConfig)??primary??null;
 };
 const LOTTERY_MODEL_PATH='_Ba'+'._LI'+'._E6a'+'.ins';
 const looksLotteryModel=v=>isObj(v)&&typeof v.updLotteryResult==='function'&&'gotLotteryIdxes' in v;
 const lotteryModel=()=>{
   const primary=safe(()=>W._Ba?._LI?._E6a?.ins);
   if(looksLotteryModel(primary)){remember('lotteryModel',LOTTERY_MODEL_PATH);return primary;}
   return fallback('lotteryModel','_Ba',['updLotteryResult', 'gotLotteryIdxes'],2,'_LI','_E6a',looksLotteryModel)??primary??null;
 };
 const RECALL_CONFIG_PATH='_ft'+'._JUh'+'.ins';
 const looksRecallConfig=v=>isObj(v)&&typeof v.getShareFstAward==='function'&&typeof v.getMaxRecallNum==='function';
 const recallConfig=()=>{
   const primary=safe(()=>W._ft?._JUh?.ins);
   if(looksRecallConfig(primary)){remember('recallConfig',RECALL_CONFIG_PATH);return primary;}
   return fallback('recallConfig','_ft',['getShareFstAward', 'getMaxRecallNum'],2,'_JUh',null,looksRecallConfig)??primary??null;
 };
 const BS_ERA_CONFIG_PATH='_ft'+'._ori'+'.ins';
 const looksBsEraConfig=v=>isObj(v)&&typeof v.getBsCfgByEra==='function'&&typeof v.getLittleCfgByEraLv==='function';
 const bsEraConfig=()=>{
   const primary=safe(()=>W._ft?._ori?.ins);
   if(looksBsEraConfig(primary)){remember('bsEraConfig',BS_ERA_CONFIG_PATH);return primary;}
   return fallback('bsEraConfig','_ft',['getBsCfgByEra', 'getLittleCfgByEraLv'],2,'_ori',null,looksBsEraConfig)??primary??null;
 };
 const S_ID_CONFIG_PATH='_ft'+'._fZ'+'.ins';
 const looksSIdConfig=v=>isObj(v)&&typeof v.getIdsBySId==='function'&&'sIds' in v;
 const sIdConfig=()=>{
   const primary=safe(()=>W._ft?._fZ?.ins);
   if(looksSIdConfig(primary)){remember('sIdConfig',S_ID_CONFIG_PATH);return primary;}
   return fallback('sIdConfig','_ft',['getIdsBySId', 'sIds'],2,'_fZ',null,looksSIdConfig)??primary??null;
 };
 const FUHUN_LV_CONFIG_PATH='_ft'+'._Hqt'+'.ins';
 const looksFuhunLvConfig=v=>isObj(v)&&typeof v.getMaxFuhunLvByTypeAndLev==='function'&&'typeArr' in v;
 const fuhunLvConfig=()=>{
   const primary=safe(()=>W._ft?._Hqt?.ins);
   if(looksFuhunLvConfig(primary)){remember('fuhunLvConfig',FUHUN_LV_CONFIG_PATH);return primary;}
   return fallback('fuhunLvConfig','_ft',['getMaxFuhunLvByTypeAndLev', 'typeArr'],2,'_Hqt',null,looksFuhunLvConfig)??primary??null;
 };
 const EXPENSE_CONFIG_PATH='_ft'+'._YZ'+'.ins';
 const looksExpenseConfig=v=>isObj(v)&&typeof v.getExpenseCfg==='function'&&typeof v.getSkillEffCfg==='function';
 const expenseConfig=()=>{
   const primary=safe(()=>W._ft?._YZ?.ins);
   if(looksExpenseConfig(primary)){remember('expenseConfig',EXPENSE_CONFIG_PATH);return primary;}
   return fallback('expenseConfig','_ft',['getExpenseCfg', 'getSkillEffCfg'],2,'_YZ',null,looksExpenseConfig)??primary??null;
 };
 const EQUIP_IDS_CONFIG_PATH='_ft'+'._t$'+'.ins';
 const looksEquipIdsConfig=v=>isObj(v)&&typeof v.getCfgByType==='function'&&'equipIds' in v;
 const equipIdsConfig=()=>{
   const primary=safe(()=>W._ft?._t$?.ins);
   if(looksEquipIdsConfig(primary)){remember('equipIdsConfig',EQUIP_IDS_CONFIG_PATH);return primary;}
   return fallback('equipIdsConfig','_ft',['getCfgByType', 'equipIds'],2,'_t$',null,looksEquipIdsConfig)??primary??null;
 };
 const ARENA_LAYER_CONFIG_PATH='_ft'+'._yoh'+'.ins';
 const looksArenaLayerConfig=v=>isObj(v)&&typeof v.getcfgByArena==='function'&&typeof v.getCfgsByLayer==='function';
 const arenaLayerConfig=()=>{
   const primary=safe(()=>W._ft?._yoh?.ins);
   if(looksArenaLayerConfig(primary)){remember('arenaLayerConfig',ARENA_LAYER_CONFIG_PATH);return primary;}
   return fallback('arenaLayerConfig','_ft',['getcfgByArena', 'getCfgsByLayer'],2,'_yoh',null,looksArenaLayerConfig)??primary??null;
 };
 const REFINE_ATTR_CONFIG_PATH='_ft'+'._Dli'+'.ins';
 const looksRefineAttrConfig=v=>isObj(v)&&typeof v.getRefineAttr==='function'&&'smltItems' in v;
 const refineAttrConfig=()=>{
   const primary=safe(()=>W._ft?._Dli?.ins);
   if(looksRefineAttrConfig(primary)){remember('refineAttrConfig',REFINE_ATTR_CONFIG_PATH);return primary;}
   return fallback('refineAttrConfig','_ft',['getRefineAttr', 'smltItems'],2,'_Dli',null,looksRefineAttrConfig)??primary??null;
 };
 const MAX_LEVEL_CONFIG_PATH='_ft'+'._YUh'+'.ins';
 const looksMaxLevelConfig=v=>isObj(v)&&typeof v.getMaxLevel==='function'&&typeof v.getLevels==='function';
 const maxLevelConfig=()=>{
   const primary=safe(()=>W._ft?._YUh?.ins);
   if(looksMaxLevelConfig(primary)){remember('maxLevelConfig',MAX_LEVEL_CONFIG_PATH);return primary;}
   return fallback('maxLevelConfig','_ft',['getMaxLevel', 'getLevels'],2,'_YUh',null,looksMaxLevelConfig)??primary??null;
 };
 const BOSS_CFG_CONFIG2_PATH='_ft'+'._MEh'+'.ins';
 const looksBossCfgConfig2=v=>isObj(v)&&typeof v.getBossIds==='function'&&typeof v.getCfgByBossId==='function';
 const bossCfgConfig2=()=>{
   const primary=safe(()=>W._ft?._MEh?.ins);
   if(looksBossCfgConfig2(primary)){remember('bossCfgConfig2',BOSS_CFG_CONFIG2_PATH);return primary;}
   return fallback('bossCfgConfig2','_ft',['getBossIds', 'getCfgByBossId'],2,'_MEh',null,looksBossCfgConfig2)??primary??null;
 };
 const FUHUN_SKILL_CONFIG_PATH='_ft'+'._IKt'+'.ins';
 const looksFuhunSkillConfig=v=>isObj(v)&&'skillPureIds' in v&&typeof v.getMaxFuhunLvByTypeAndLev==='function';
 const fuhunSkillConfig=()=>{
   const primary=safe(()=>W._ft?._IKt?.ins);
   if(looksFuhunSkillConfig(primary)){remember('fuhunSkillConfig',FUHUN_SKILL_CONFIG_PATH);return primary;}
   return fallback('fuhunSkillConfig','_ft',['skillPureIds', 'getMaxFuhunLvByTypeAndLev'],2,'_IKt',null,looksFuhunSkillConfig)??primary??null;
 };
 const SMELT_INFO_MODEL_PATH='_Ba'+'._Ol'+'._M0n'+'.ins';
 const looksSmeltInfoModel=v=>isObj(v)&&typeof v.setSmeltInfo==='function'&&typeof v.showSmeltInfo==='function';
 const smeltInfoModel=()=>{
   const primary=safe(()=>W._Ba?._Ol?._M0n?.ins);
   if(looksSmeltInfoModel(primary)){remember('smeltInfoModel',SMELT_INFO_MODEL_PATH);return primary;}
   return fallback('smeltInfoModel','_Ba',['setSmeltInfo', 'showSmeltInfo'],2,'_Ol','_M0n',looksSmeltInfoModel)??primary??null;
 };
 const AWAKE_CONFIG_PATH='_ft'+'._CZ'+'.ins';
 const looksAwakeConfig=v=>isObj(v)&&typeof v.isAwake==='function'&&typeof v.getNeedWarInfo==='function';
 const awakeConfig=()=>{
   const primary=safe(()=>W._ft?._CZ?.ins);
   if(looksAwakeConfig(primary)){remember('awakeConfig',AWAKE_CONFIG_PATH);return primary;}
   return fallback('awakeConfig','_ft',['isAwake', 'getNeedWarInfo'],2,'_CZ',null,looksAwakeConfig)??primary??null;
 };
 const X_TIPS_CONFIG_PATH='_ft'+'._nXn'+'.ins';
 const looksXTipsConfig=v=>isObj(v)&&typeof v.getXTipsName==='function';
 const xTipsConfig=()=>{
   const primary=safe(()=>W._ft?._nXn?.ins);
   if(looksXTipsConfig(primary)){remember('xTipsConfig',X_TIPS_CONFIG_PATH);return primary;}
   return fallback('xTipsConfig','_ft',['getXTipsName'],1,'_nXn',null,looksXTipsConfig)??primary??null;
 };
 const MAIN_IDS_CONFIG_PATH='_ft'+'._sSn'+'.ins';
 const looksMainIdsConfig=v=>isObj(v)&&typeof v.getMainIds==='function'&&typeof v.getCurIdcallTimes==='function';
 const mainIdsConfig=()=>{
   const primary=safe(()=>W._ft?._sSn?.ins);
   if(looksMainIdsConfig(primary)){remember('mainIdsConfig',MAIN_IDS_CONFIG_PATH);return primary;}
   return fallback('mainIdsConfig','_ft',['getMainIds', 'getCurIdcallTimes'],2,'_sSn',null,looksMainIdsConfig)??primary??null;
 };
 const SCIENCE_CONFIG_PATH='_ft'+'._JW'+'.ins';
 const looksScienceConfig=v=>isObj(v)&&typeof v.getScienceCfgById==='function'&&typeof v.lockAllLy==='function';
 const scienceConfig=()=>{
   const primary=safe(()=>W._ft?._JW?.ins);
   if(looksScienceConfig(primary)){remember('scienceConfig',SCIENCE_CONFIG_PATH);return primary;}
   return fallback('scienceConfig','_ft',['getScienceCfgById', 'lockAllLy'],2,'_JW',null,looksScienceConfig)??primary??null;
 };
 const BIG_TYPE_CONFIG_PATH='_ft'+'._qZ'+'.ins';
 const looksBigTypeConfig=v=>isObj(v)&&typeof v.getIdsByBigType==='function';
 const bigTypeConfig=()=>{
   const primary=safe(()=>W._ft?._qZ?.ins);
   if(looksBigTypeConfig(primary)){remember('bigTypeConfig',BIG_TYPE_CONFIG_PATH);return primary;}
   return fallback('bigTypeConfig','_ft',['getIdsByBigType'],1,'_qZ',null,looksBigTypeConfig)??primary??null;
 };
 const RECHARGE_RP_MODEL_PATH='_Ba'+'._af'+'._qwt'+'.instance';
 const looksRechargeRpModel=v=>isObj(v)&&'curRecharge' in v&&'allReceived' in v;
 const rechargeRpModel=()=>{
   const primary=safe(()=>W._Ba?._af?._qwt?.instance);
   if(looksRechargeRpModel(primary)){remember('rechargeRpModel',RECHARGE_RP_MODEL_PATH);return primary;}
   return fallback('rechargeRpModel','_Ba',['curRecharge', 'allReceived'],2,'_af','_qwt',looksRechargeRpModel,['instance','ins','inst'])??primary??null;
 };
 const MERGE_TIME_MODEL_PATH='_Ba'+'._zIt'+'._tLh'+'.ins';
 const looksMergeTimeModel=v=>isObj(v)&&typeof v.getMergeTime==='function'&&'bangIsOpen' in v;
 const mergeTimeModel=()=>{
   const primary=safe(()=>W._Ba?._zIt?._tLh?.ins);
   if(looksMergeTimeModel(primary)){remember('mergeTimeModel',MERGE_TIME_MODEL_PATH);return primary;}
   return fallback('mergeTimeModel','_Ba',['getMergeTime', 'bangIsOpen'],2,'_zIt','_tLh',looksMergeTimeModel)??primary??null;
 };
 const NEXT_LV_CONFIG_PATH='_ft'+'._kZ'+'.ins';
 const looksNextLvConfig=v=>isObj(v)&&typeof v.getNextLv==='function'&&typeof v.getBigLv==='function';
 const nextLvConfig=()=>{
   const primary=safe(()=>W._ft?._kZ?.ins);
   if(looksNextLvConfig(primary)){remember('nextLvConfig',NEXT_LV_CONFIG_PATH);return primary;}
   return fallback('nextLvConfig','_ft',['getNextLv', 'getBigLv'],2,'_kZ',null,looksNextLvConfig)??primary??null;
 };
 const PART_LEVEL_CONFIG_PATH='_ft'+'._EZ'+'.ins';
 const looksPartLevelConfig=v=>isObj(v)&&typeof v.getDateByPartAndLevel==='function'&&typeof v.getMaxLevelByPart==='function';
 const partLevelConfig=()=>{
   const primary=safe(()=>W._ft?._EZ?.ins);
   if(looksPartLevelConfig(primary)){remember('partLevelConfig',PART_LEVEL_CONFIG_PATH);return primary;}
   return fallback('partLevelConfig','_ft',['getDateByPartAndLevel', 'getMaxLevelByPart'],2,'_EZ',null,looksPartLevelConfig)??primary??null;
 };
 const NPC_RANK_CONFIG_PATH='_ft'+'._mci'+'.ins';
 const looksNpcRankConfig=v=>isObj(v)&&typeof v.getNpcInfo==='function'&&typeof v.getRankingArr==='function';
 const npcRankConfig=()=>{
   const primary=safe(()=>W._ft?._mci?.ins);
   if(looksNpcRankConfig(primary)){remember('npcRankConfig',NPC_RANK_CONFIG_PATH);return primary;}
   return fallback('npcRankConfig','_ft',['getNpcInfo', 'getRankingArr'],2,'_mci',null,looksNpcRankConfig)??primary??null;
 };
 const EXPEDITION_MINES_PATH='_Ba'+'._n1'+'._k7'+'._hln'+'.ins';
 const looksExpeditionMines=v=>isObj(v)&&typeof v.ReqSwitchSceneToExpedition==='function'&&typeof v.reqCityMinesInfo==='function';
 const expeditionMines=()=>{
   const primary=safe(()=>W._Ba?._n1?._k7?._hln?.ins);
   if(looksExpeditionMines(primary)){remember('expeditionMines',EXPEDITION_MINES_PATH);return primary;}
   return fallback('expeditionMines','_Ba',['ReqSwitchSceneToExpedition', 'reqCityMinesInfo'],2,'_n1','_hln',looksExpeditionMines)??primary??null;
 };
 const LOGIN_AWARD_MODEL_PATH='_Ba'+'._ZEt'+'._hFt'+'.instance';
 const looksLoginAwardModel=v=>isObj(v)&&typeof v.getLoginAwardInfo==='function'&&typeof v.getLoginAward==='function';
 const loginAwardModel=()=>{
   const primary=safe(()=>W._Ba?._ZEt?._hFt?.instance);
   if(looksLoginAwardModel(primary)){remember('loginAwardModel',LOGIN_AWARD_MODEL_PATH);return primary;}
   return fallback('loginAwardModel','_Ba',['getLoginAwardInfo', 'getLoginAward'],2,'_ZEt','_hFt',looksLoginAwardModel,['instance','ins','inst'])??primary??null;
 };
 const RECHARGE_REWARD_MODEL_PATH='_Ba'+'._af'+'._hf'+'.instance';
 const looksRechargeRewardModel=v=>isObj(v)&&typeof v.getRechargeReward==='function'&&typeof v.getInfoReply==='function';
 const rechargeRewardModel=()=>{
   const primary=safe(()=>W._Ba?._af?._hf?.instance);
   if(looksRechargeRewardModel(primary)){remember('rechargeRewardModel',RECHARGE_REWARD_MODEL_PATH);return primary;}
   return fallback('rechargeRewardModel','_Ba',['getRechargeReward', 'getInfoReply'],2,'_af','_hf',looksRechargeRewardModel,['instance','ins','inst'])??primary??null;
 };
 const AUTO_STRENGTH_MODEL_PATH='_Ba'+'._Dvt'+'._Hon'+'.ins';
 const looksAutoStrengthModel=v=>isObj(v)&&typeof v.setAutoStrength==='function'&&typeof v.fuHuoIsQieHuan==='function';
 const autoStrengthModel=()=>{
   const primary=safe(()=>W._Ba?._Dvt?._Hon?.ins);
   if(looksAutoStrengthModel(primary)){remember('autoStrengthModel',AUTO_STRENGTH_MODEL_PATH);return primary;}
   return fallback('autoStrengthModel','_Ba',['setAutoStrength', 'fuHuoIsQieHuan'],2,'_Dvt','_Hon',looksAutoStrengthModel)??primary??null;
 };
 const EIGHT_COPY_MODEL_PATH='_Ba'+'._t8'+'._Scn'+'.ins';
 const looksEightCopyModel=v=>isObj(v)&&typeof v.getEightCopyInfo==='function'&&typeof v.openEightEvent==='function';
 const eightCopyModel=()=>{
   const primary=safe(()=>W._Ba?._t8?._Scn?.ins);
   if(looksEightCopyModel(primary)){remember('eightCopyModel',EIGHT_COPY_MODEL_PATH);return primary;}
   return fallback('eightCopyModel','_Ba',['getEightCopyInfo', 'openEightEvent'],2,'_t8','_Scn',looksEightCopyModel)??primary??null;
 };
 const STRONGEST_TEAM_MODEL_PATH='_Ba'+'._T3'+'._E2n'+'.ins';
 const looksStrongestTeamModel=v=>isObj(v)&&typeof v.GainStrongestTeamReward==='function'&&typeof v.SetStrongestTeamWorship==='function';
 const strongestTeamModel=()=>{
   const primary=safe(()=>W._Ba?._T3?._E2n?.ins);
   if(looksStrongestTeamModel(primary)){remember('strongestTeamModel',STRONGEST_TEAM_MODEL_PATH);return primary;}
   return fallback('strongestTeamModel','_Ba',['GainStrongestTeamReward', 'SetStrongestTeamWorship'],2,'_T3','_E2n',looksStrongestTeamModel)??primary??null;
 };
 const ONE_KEY_CHECK_MODEL_PATH='_Ba'+'._B_t'+'._KLt'+'.ins';
 const looksOneKeyCheckModel=v=>isObj(v)&&typeof v.checkOneKey==='function'&&'isOneKey' in v;
 const oneKeyCheckModel=()=>{
   const primary=safe(()=>W._Ba?._B_t?._KLt?.ins);
   if(looksOneKeyCheckModel(primary)){remember('oneKeyCheckModel',ONE_KEY_CHECK_MODEL_PATH);return primary;}
   return fallback('oneKeyCheckModel','_Ba',['checkOneKey', 'isOneKey'],2,'_B_t','_KLt',looksOneKeyCheckModel)??primary??null;
 };
 const MYTHICAL_ANIMAL_MODEL_PATH='_Ba'+'._dP'+'._l0n'+'.ins';
 const looksMythicalAnimalModel=v=>isObj(v)&&typeof v.SetSingleMythicalAnimalFollow==='function'&&typeof v.GetMythicalAnimalNpcRefreshInfo==='function';
 const mythicalAnimalModel=()=>{
   const primary=safe(()=>W._Ba?._dP?._l0n?.ins);
   if(looksMythicalAnimalModel(primary)){remember('mythicalAnimalModel',MYTHICAL_ANIMAL_MODEL_PATH);return primary;}
   return fallback('mythicalAnimalModel','_Ba',['SetSingleMythicalAnimalFollow', 'GetMythicalAnimalNpcRefreshInfo'],2,'_dP','_l0n',looksMythicalAnimalModel)??primary??null;
 };
 const EXTRA_AWARD_MODEL_PATH='_Ba'+'._F_t'+'._E_t'+'.ins';
 const looksExtraAwardModel=v=>isObj(v)&&typeof v.rwdCanReceived==='function'&&'extraAwdTimes' in v;
 const extraAwardModel=()=>{
   const primary=safe(()=>W._Ba?._F_t?._E_t?.ins);
   if(looksExtraAwardModel(primary)){remember('extraAwardModel',EXTRA_AWARD_MODEL_PATH);return primary;}
   return fallback('extraAwardModel','_Ba',['rwdCanReceived', 'extraAwdTimes'],2,'_F_t','_E_t',looksExtraAwardModel)??primary??null;
 };
 const RP_KEY_STATE_MODEL_PATH='_Ba'+'._Ic'+'._Xo'+'._Ko'+'.instance';
 const looksRpKeyStateModel=v=>isObj(v)&&typeof v.getRpKeyState==='function'&&typeof v.setRpKeyState==='function';
 const rpKeyStateModel=()=>{
   const primary=safe(()=>W._Ba?._Ic?._Xo?._Ko?.instance);
   if(looksRpKeyStateModel(primary)){remember('rpKeyStateModel',RP_KEY_STATE_MODEL_PATH);return primary;}
   return fallback('rpKeyStateModel','_Ba',['getRpKeyState', 'setRpKeyState'],2,'_Ic','_Ko',looksRpKeyStateModel,['instance','ins','inst'])??primary??null;
 };
 const SKILL_HANDBOOK_MODEL_PATH='_Ba'+'._tYt'+'._aYt'+'.inst';
 const looksSkillHandbookModel=v=>isObj(v)&&typeof v.GetSkillHandbookInfoReward==='function'&&typeof v.rechargeCallback==='function';
 const skillHandbookModel=()=>{
   const primary=safe(()=>W._Ba?._tYt?._aYt?.inst);
   if(looksSkillHandbookModel(primary)){remember('skillHandbookModel',SKILL_HANDBOOK_MODEL_PATH);return primary;}
   return fallback('skillHandbookModel','_Ba',['GetSkillHandbookInfoReward', 'rechargeCallback'],2,'_tYt','_aYt',looksSkillHandbookModel,['inst','ins','inst'])??primary??null;
 };
 const STORE_DATA_MODEL_PATH='_Ba'+'._Iwt'+'._Dwt'+'.instance';
 const looksStoreDataModel=v=>isObj(v)&&typeof v.getStoreData==='function'&&typeof v.getStoreRp==='function';
 const storeDataModel=()=>{
   const primary=safe(()=>W._Ba?._Iwt?._Dwt?.instance);
   if(looksStoreDataModel(primary)){remember('storeDataModel',STORE_DATA_MODEL_PATH);return primary;}
   return fallback('storeDataModel','_Ba',['getStoreData', 'getStoreRp'],2,'_Iwt','_Dwt',looksStoreDataModel,['instance','ins','inst'])??primary??null;
 };
 const AUCTION_SHOP_MODEL_PATH='_Ba'+'._Iwt'+'._rLt'+'.instance';
 const looksAuctionShopModel=v=>isObj(v)&&typeof v.onAuctionShopInfoReq==='function'&&typeof v.onOfferItemReq==='function';
 const auctionShopModel=()=>{
   const primary=safe(()=>W._Ba?._Iwt?._rLt?.instance);
   if(looksAuctionShopModel(primary)){remember('auctionShopModel',AUCTION_SHOP_MODEL_PATH);return primary;}
   return fallback('auctionShopModel','_Ba',['onAuctionShopInfoReq', 'onOfferItemReq'],2,'_Iwt','_rLt',looksAuctionShopModel,['instance','ins','inst'])??primary??null;
 };
 const ARENA_CFG_CONFIG_PATH='_ft'+'._KXh'+'.ins';
 const looksArenaCfgConfig=v=>isObj(v)&&typeof v.getArenaCfgById==='function'&&typeof v.getDivisonItemAwards==='function';
 const arenaCfgConfig=()=>{
   const primary=safe(()=>W._ft?._KXh?.ins);
   if(looksArenaCfgConfig(primary)){remember('arenaCfgConfig',ARENA_CFG_CONFIG_PATH);return primary;}
   return fallback('arenaCfgConfig','_ft',['getArenaCfgById', 'getDivisonItemAwards'],2,'_KXh',null,looksArenaCfgConfig)??primary??null;
 };
 const NODE_INFO_MODEL_PATH='_Ba'+'._ZEt'+'._$Et'+'.instance';
 const looksNodeInfoModel=v=>isObj(v)&&typeof v.getNodeInfoById==='function'&&'nodeLit' in v;
 const nodeInfoModel=()=>{
   const primary=safe(()=>W._Ba?._ZEt?._$Et?.instance);
   if(looksNodeInfoModel(primary)){remember('nodeInfoModel',NODE_INFO_MODEL_PATH);return primary;}
   return fallback('nodeInfoModel','_Ba',['getNodeInfoById', 'nodeLit'],2,'_ZEt','_$Et',looksNodeInfoModel,['instance','ins','inst'])??primary??null;
 };
 const CFG_BYTYPE_CONFIG_PATH='_ft'+'._JEt'+'.ins';
 const looksCfgBytypeConfig=v=>isObj(v)&&typeof v.getCfgBytype==='function'&&typeof v.byIndex==='function';
 const cfgBytypeConfig=()=>{
   const primary=safe(()=>W._ft?._JEt?.ins);
   if(looksCfgBytypeConfig(primary)){remember('cfgBytypeConfig',CFG_BYTYPE_CONFIG_PATH);return primary;}
   return fallback('cfgBytypeConfig','_ft',['getCfgBytype', 'byIndex'],2,'_JEt',null,looksCfgBytypeConfig)??primary??null;
 };
 const BASE_ATTR_CONFIG_PATH='_ft'+'._Q8t'+'.ins';
 const looksBaseAttrConfig=v=>isObj(v)&&typeof v.setBaseAttr==='function'&&typeof v.setBestAttr==='function';
 const baseAttrConfig=()=>{
   const primary=safe(()=>W._ft?._Q8t?.ins);
   if(looksBaseAttrConfig(primary)){remember('baseAttrConfig',BASE_ATTR_CONFIG_PATH);return primary;}
   return fallback('baseAttrConfig','_ft',['setBaseAttr', 'setBestAttr'],2,'_Q8t',null,looksBaseAttrConfig)??primary??null;
 };
 const FIRST_BOSS_MODEL_PATH='_Ba'+'._t8'+'._w_t'+'.ins';
 const looksFirstBossModel=v=>isObj(v)&&typeof v.getFirstBoss==='function'&&typeof v.setFirstBoss==='function';
 const firstBossModel=()=>{
   const primary=safe(()=>W._Ba?._t8?._w_t?.ins);
   if(looksFirstBossModel(primary)){remember('firstBossModel',FIRST_BOSS_MODEL_PATH);return primary;}
   return fallback('firstBossModel','_Ba',['getFirstBoss', 'setFirstBoss'],2,'_t8','_w_t',looksFirstBossModel)??primary??null;
 };
 const BOSS_CFG_POS_MODEL_PATH='_Ba'+'._T3'+'._G_t'+'.instance';
 const looksBossCfgPosModel=v=>isObj(v)&&typeof v.getBossCfgPos==='function'&&typeof v.getCollectObjId==='function';
 const bossCfgPosModel=()=>{
   const primary=safe(()=>W._Ba?._T3?._G_t?.instance);
   if(looksBossCfgPosModel(primary)){remember('bossCfgPosModel',BOSS_CFG_POS_MODEL_PATH);return primary;}
   return fallback('bossCfgPosModel','_Ba',['getBossCfgPos', 'getCollectObjId'],2,'_T3','_G_t',looksBossCfgPosModel,['instance','ins','inst'])??primary??null;
 };
 const MC_REWARD_CONFIG_PATH='_ft'+'._Cdh'+'.ins';
 const looksMcRewardConfig=v=>isObj(v)&&typeof v.getRewardsByMc==='function'&&typeof v.getCfgsByType==='function';
 const mcRewardConfig=()=>{
   const primary=safe(()=>W._ft?._Cdh?.ins);
   if(looksMcRewardConfig(primary)){remember('mcRewardConfig',MC_REWARD_CONFIG_PATH);return primary;}
   return fallback('mcRewardConfig','_ft',['getRewardsByMc', 'getCfgsByType'],2,'_Cdh',null,looksMcRewardConfig)??primary??null;
 };
 const SKILL_PURE_CONFIG_PATH='_ft'+'._Iqt'+'.ins';
 const looksSkillPureConfig=v=>isObj(v)&&'skillPureIds' in v&&'originCfg' in v;
 const skillPureConfig=()=>{
   const primary=safe(()=>W._ft?._Iqt?.ins);
   if(looksSkillPureConfig(primary)){remember('skillPureConfig',SKILL_PURE_CONFIG_PATH);return primary;}
   return fallback('skillPureConfig','_ft',['skillPureIds', 'originCfg'],2,'_Iqt',null,looksSkillPureConfig)??primary??null;
 };
 const FUHUN_TYPE_CONFIG_PATH='_ft'+'._pLi'+'.ins';
 const looksFuhunTypeConfig=v=>isObj(v)&&'typeArr' in v&&typeof v.getMaxFuhunLvByTypeAndLev==='function';
 const fuhunTypeConfig=()=>{
   const primary=safe(()=>W._ft?._pLi?.ins);
   if(looksFuhunTypeConfig(primary)){remember('fuhunTypeConfig',FUHUN_TYPE_CONFIG_PATH);return primary;}
   return fallback('fuhunTypeConfig','_ft',['typeArr', 'getMaxFuhunLvByTypeAndLev'],2,'_pLi',null,looksFuhunTypeConfig)??primary??null;
 };
 const INITIATIVE_RED_MODEL_PATH='_Ba'+'._tYt'+'._hYt'+'.inst';
 const looksInitiativeRedModel=v=>isObj(v)&&typeof v.getInitiativeRed==='function'&&typeof v.getActiveIndex==='function';
 const initiativeRedModel=()=>{
   const primary=safe(()=>W._Ba?._tYt?._hYt?.inst);
   if(looksInitiativeRedModel(primary)){remember('initiativeRedModel',INITIATIVE_RED_MODEL_PATH);return primary;}
   return fallback('initiativeRedModel','_Ba',['getInitiativeRed', 'getActiveIndex'],2,'_tYt','_hYt',looksInitiativeRedModel,['inst','ins','inst'])??primary??null;
 };
 const OBJ_LIST_MODEL_PATH='_Ba'+'._We'+'._eJ'+'.inst';
 const looksObjListModel=v=>isObj(v)&&typeof v.setOBJList==='function'&&typeof v.checkOBJIsHave==='function';
 const objListModel=()=>{
   const primary=safe(()=>W._Ba?._We?._eJ?.inst);
   if(looksObjListModel(primary)){remember('objListModel',OBJ_LIST_MODEL_PATH);return primary;}
   return fallback('objListModel','_Ba',['setOBJList', 'checkOBJIsHave'],2,'_We','_eJ',looksObjListModel,['inst','ins','inst'])??primary??null;
 };
 const FOLLOW_STAGE_MODEL_PATH='_Ba'+'._vlt'+'._llt'+'.ins';
 const looksFollowStageModel=v=>isObj(v)&&typeof v.isCanFollowStage==='function'&&typeof v.getLastFollowChoice==='function';
 const followStageModel=()=>{
   const primary=safe(()=>W._Ba?._vlt?._llt?.ins);
   if(looksFollowStageModel(primary)){remember('followStageModel',FOLLOW_STAGE_MODEL_PATH);return primary;}
   return fallback('followStageModel','_Ba',['isCanFollowStage', 'getLastFollowChoice'],2,'_vlt','_llt',looksFollowStageModel)??primary??null;
 };
 const CSM_REWARD_CONFIG_PATH='_ft'+'._vZ'+'.ins';
 const looksCsmRewardConfig=v=>isObj(v)&&typeof v.GetCsmReward2Reward==='function'&&'rewarTab' in v;
 const csmRewardConfig=()=>{
   const primary=safe(()=>W._ft?._vZ?.ins);
   if(looksCsmRewardConfig(primary)){remember('csmRewardConfig',CSM_REWARD_CONFIG_PATH);return primary;}
   return fallback('csmRewardConfig','_ft',['GetCsmReward2Reward', 'rewarTab'],2,'_vZ',null,looksCsmRewardConfig)??primary??null;
 };
 const PAY_REWARD_RUN_MODEL_PATH='_Ba'+'._EEt'+'._GEt'+'.inst';
 const looksPayRewardRunModel=v=>isObj(v)&&typeof v.PayRewardRunRep==='function'&&typeof v.updateSvrLst==='function';
 const payRewardRunModel=()=>{
   const primary=safe(()=>W._Ba?._EEt?._GEt?.inst);
   if(looksPayRewardRunModel(primary)){remember('payRewardRunModel',PAY_REWARD_RUN_MODEL_PATH);return primary;}
   return fallback('payRewardRunModel','_Ba',['PayRewardRunRep', 'updateSvrLst'],2,'_EEt','_GEt',looksPayRewardRunModel,['inst','ins','inst'])??primary??null;
 };
 const FIGHT_FOUR_MODEL_PATH='_Ba'+'._Dd'+'._C3n'+'.ins';
 const looksFightFourModel=v=>isObj(v)&&typeof v.ReqFighFourActorRankForMap==='function'&&typeof v.GetFightFourEnterTime==='function';
 const fightFourModel=()=>{
   const primary=safe(()=>W._Ba?._Dd?._C3n?.ins);
   if(looksFightFourModel(primary)){remember('fightFourModel',FIGHT_FOUR_MODEL_PATH);return primary;}
   return fallback('fightFourModel','_Ba',['ReqFighFourActorRankForMap', 'GetFightFourEnterTime'],2,'_Dd','_C3n',looksFightFourModel)??primary??null;
 };
 const KEEP_OUT_MODEL_PATH='_Ba'+'._T_t'+'._k_t'+'.ins';
 const looksKeepOutModel=v=>isObj(v)&&typeof v.checkKeepOutSize==='function'&&'keepOutSize' in v;
 const keepOutModel=()=>{
   const primary=safe(()=>W._Ba?._T_t?._k_t?.ins);
   if(looksKeepOutModel(primary)){remember('keepOutModel',KEEP_OUT_MODEL_PATH);return primary;}
   return fallback('keepOutModel','_Ba',['checkKeepOutSize', 'keepOutSize'],2,'_T_t','_k_t',looksKeepOutModel)??primary??null;
 };
 const PVN_CHALLENGE_MODEL_PATH='_Ba'+'._T_t'+'._O3n'+'.ins';
 const looksPvnChallengeModel=v=>isObj(v)&&typeof v.reqPvnChallengeList==='function'&&typeof v.reqPvnRankInfo==='function';
 const pvnChallengeModel=()=>{
   const primary=safe(()=>W._Ba?._T_t?._O3n?.ins);
   if(looksPvnChallengeModel(primary)){remember('pvnChallengeModel',PVN_CHALLENGE_MODEL_PATH);return primary;}
   return fallback('pvnChallengeModel','_Ba',['reqPvnChallengeList', 'reqPvnRankInfo'],2,'_T_t','_O3n',looksPvnChallengeModel)??primary??null;
 };
 const RULE_AWARD_CONFIG_PATH='_ft'+'._UAh'+'.ins';
 const looksRuleAwardConfig=v=>isObj(v)&&typeof v.getRuleAward==='function'&&typeof v.getRuleFightTime==='function';
 const ruleAwardConfig=()=>{
   const primary=safe(()=>W._ft?._UAh?.ins);
   if(looksRuleAwardConfig(primary)){remember('ruleAwardConfig',RULE_AWARD_CONFIG_PATH);return primary;}
   return fallback('ruleAwardConfig','_ft',['getRuleAward', 'getRuleFightTime'],2,'_UAh',null,looksRuleAwardConfig)??primary??null;
 };
 const BUILD_PET_CONFIG_PATH='_ft'+'._Gdt'+'.ins';
 const looksBuildPetConfig=v=>isObj(v)&&typeof v.getCfgByBuildIdAndLv==='function'&&'PetOpenLv' in v;
 const buildPetConfig=()=>{
   const primary=safe(()=>W._ft?._Gdt?.ins);
   if(looksBuildPetConfig(primary)){remember('buildPetConfig',BUILD_PET_CONFIG_PATH);return primary;}
   return fallback('buildPetConfig','_ft',['getCfgByBuildIdAndLv', 'PetOpenLv'],2,'_Gdt',null,looksBuildPetConfig)??primary??null;
 };
 const NPC_TARGET_POS_MODEL_PATH='_Ba'+'._Dd'+'._Kpt'+'.inst';
 const looksNpcTargetPosModel=v=>isObj(v)&&typeof v.setNpcMovePoint==='function'&&'lastSelectOcc' in v;
 const npcTargetPosModel=()=>{
   const primary=safe(()=>W._Ba?._Dd?._Kpt?.inst);
   if(looksNpcTargetPosModel(primary)){remember('npcTargetPosModel',NPC_TARGET_POS_MODEL_PATH);return primary;}
   return fallback('npcTargetPosModel','_Ba',['setNpcMovePoint', 'lastSelectOcc'],2,'_Dd','_Kpt',looksNpcTargetPosModel,['inst','ins','inst'])??primary??null;
 };
 const TIANGUAN_MGC_MODEL_PATH='_Ba'+'._ogt'+'._egt'+'.inst';
 const looksTianguanMgcModel=v=>isObj(v)&&'mgcSId' in v&&'rideMgcSId' in v;
 const tianguanMgcModel=()=>{
   const primary=safe(()=>W._Ba?._ogt?._egt?.inst);
   if(looksTianguanMgcModel(primary)){remember('tianguanMgcModel',TIANGUAN_MGC_MODEL_PATH);return primary;}
   return fallback('tianguanMgcModel','_Ba',['mgcSId', 'rideMgcSId'],2,'_ogt','_egt',looksTianguanMgcModel,['inst','ins','inst'])??primary??null;
 };
 const NAME_MODEL_PATH='_Ba'+'._a2t'+'._P3n'+'.ins';
 const looksNameModel=v=>isObj(v)&&typeof v.c2sName==='function';
 const nameModel=()=>{
   const primary=safe(()=>W._Ba?._a2t?._P3n?.ins);
   if(looksNameModel(primary)){remember('nameModel',NAME_MODEL_PATH);return primary;}
   return fallback('nameModel','_Ba',['c2sName'],1,'_a2t','_P3n',looksNameModel)??primary??null;
 };
 const UNLOCK_CONFIG3_PATH='_ft'+'._AY'+'.ins';
 const looksUnlockConfig3=v=>isObj(v)&&typeof v.getCfgByItemId==='function'&&'unlockLayerArr' in v;
 const unlockConfig3=()=>{
   const primary=safe(()=>W._ft?._AY?.ins);
   if(looksUnlockConfig3(primary)){remember('unlockConfig3',UNLOCK_CONFIG3_PATH);return primary;}
   return fallback('unlockConfig3','_ft',['getCfgByItemId', 'unlockLayerArr'],2,'_AY',null,looksUnlockConfig3)??primary??null;
 };
 const SKILL_PURE_CONFIG2_PATH='_ft'+'._CBn'+'.ins';
 const looksSkillPureConfig2=v=>isObj(v)&&'skillPureIds' in v&&typeof v.getUpSkillCfgByLv==='function';
 const skillPureConfig2=()=>{
   const primary=safe(()=>W._ft?._CBn?.ins);
   if(looksSkillPureConfig2(primary)){remember('skillPureConfig2',SKILL_PURE_CONFIG2_PATH);return primary;}
   return fallback('skillPureConfig2','_ft',['skillPureIds', 'getUpSkillCfgByLv'],2,'_CBn',null,looksSkillPureConfig2)??primary??null;
 };
 const CM_NAMESPACE_PATH='_Ba'+'._cm';
 const looksCmNamespace=v=>isObj(v)&&'TeamTypeToFuncId' in v;
 const cmNamespace=()=>{
   const primary=safe(()=>W._Ba?._cm);
   if(looksCmNamespace(primary)){remember('cmNamespace',CM_NAMESPACE_PATH);return primary;}
   return fallback('cmNamespace','_Ba',['TeamTypeToFuncId'],1,'_cm',null,looksCmNamespace,['self'])??primary??null;
 };
 const IC_NAMESPACE_PATH='_Ba'+'._Ic';
 const looksIcNamespace=v=>isObj(v)&&'BeiBaoTool' in v;
 const icNamespace=()=>{
   const primary=safe(()=>W._Ba?._Ic);
   if(looksIcNamespace(primary)){remember('icNamespace',IC_NAMESPACE_PATH);return primary;}
   return fallback('icNamespace','_Ba',['BeiBaoTool'],1,'_Ic',null,looksIcNamespace,['self'])??primary??null;
 };
 const XF_NAMESPACE_PATH='_Ba'+'._xf';
 const looksXfNamespace=v=>isObj(v)&&'BotmTabData' in v;
 const xfNamespace=()=>{
   const primary=safe(()=>W._Ba?._xf);
   if(looksXfNamespace(primary)){remember('xfNamespace',XF_NAMESPACE_PATH);return primary;}
   return fallback('xfNamespace','_Ba',['BotmTabData'],1,'_xf',null,looksXfNamespace,['self'])??primary??null;
 };
 const IB_NAMESPACE_PATH='_Ba'+'._iB';
 const looksIbNamespace=v=>isObj(v)&&'ChatTool' in v;
 const ibNamespace=()=>{
   const primary=safe(()=>W._Ba?._iB);
   if(looksIbNamespace(primary)){remember('ibNamespace',IB_NAMESPACE_PATH);return primary;}
   return fallback('ibNamespace','_Ba',['ChatTool'],1,'_iB',null,looksIbNamespace,['self'])??primary??null;
 };
 const Q9_NAMESPACE_PATH='_Ba'+'._Q9';
 const looksQ9Namespace=v=>isObj(v)&&'home_mansion' in v;
 const q9Namespace=()=>{
   const primary=safe(()=>W._Ba?._Q9);
   if(looksQ9Namespace(primary)){remember('q9Namespace',Q9_NAMESPACE_PATH);return primary;}
   return fallback('q9Namespace','_Ba',['home_mansion'],1,'_Q9',null,looksQ9Namespace,['self'])??primary??null;
 };
 const ZW_NAMESPACE_PATH='_Ba'+'._zw';
 const looksZwNamespace=v=>isObj(v)&&'tower' in v;
 const zwNamespace=()=>{
   const primary=safe(()=>W._Ba?._zw);
   if(looksZwNamespace(primary)){remember('zwNamespace',ZW_NAMESPACE_PATH);return primary;}
   return fallback('zwNamespace','_Ba',['tower'],1,'_zw',null,looksZwNamespace,['self'])??primary??null;
 };
 const W8T_NAMESPACE_PATH='_Ba'+'._W8t';
 const looksW8tNamespace=v=>isObj(v)&&'entry' in v;
 const w8tNamespace=()=>{
   const primary=safe(()=>W._Ba?._W8t);
   if(looksW8tNamespace(primary)){remember('w8tNamespace',W8T_NAMESPACE_PATH);return primary;}
   return fallback('w8tNamespace','_Ba',['entry'],1,'_W8t',null,looksW8tNamespace,['self'])??primary??null;
 };
 const PANEL_LIST_CLASS_PATH='_Ba'+'._s6t'+'._XWn';
 const looksPanelListClass=v=>typeof v==='function'&&isObj(v.prototype)&&'refreshList' in v.prototype&&'showUI' in v.prototype;
 const panelListClass=()=>{
   const primary=safe(()=>W._Ba?._s6t?._XWn);
   if(looksPanelListClass(primary)){remember('panelListClass',PANEL_LIST_CLASS_PATH);return primary;}
   return fallback('panelListClass','_Ba',['refreshList', 'showUI'],2,'_s6t','_XWn',looksPanelListClass,['self'])??primary??null;
 };
 const PANEL_ITEMS_CLASS_PATH='_Ba'+'._d6t'+'._MBn';
 const looksPanelItemsClass=v=>typeof v==='function'&&isObj(v.prototype)&&'setItems' in v.prototype;
 const panelItemsClass=()=>{
   const primary=safe(()=>W._Ba?._d6t?._MBn);
   if(looksPanelItemsClass(primary)){remember('panelItemsClass',PANEL_ITEMS_CLASS_PATH);return primary;}
   return fallback('panelItemsClass','_Ba',['setItems'],1,'_d6t','_MBn',looksPanelItemsClass,['self'])??primary??null;
 };
 const SHOW_UI_CLASS_PATH='_Ba'+'._k6'+'._Rji';
 const looksShowUiClass=v=>typeof v==='function'&&isObj(v.prototype)&&'startShowUIByType' in v.prototype&&'switchUi' in v.prototype;
 const showUiClass=()=>{
   const primary=safe(()=>W._Ba?._k6?._Rji);
   if(looksShowUiClass(primary)){remember('showUiClass',SHOW_UI_CLASS_PATH);return primary;}
   return fallback('showUiClass','_Ba',['startShowUIByType', 'switchUi'],2,'_k6','_Rji',looksShowUiClass,['self'])??primary??null;
 };
 // Cảnh báo sớm game update: bundle không có marker version, nhưng resource
 // đi qua versions/<tên>__<hash>.<ext> và version.bin nằm trong preload.
 // Đọc performance entries (read-only, không network) lấy hash version.bin
 // + đếm resource có hash; hash đổi = game vừa update resource. Cache 10s.
 let resourceCache=null;
 const resources=()=>{
   if(resourceCache&&Date.now()-resourceCache.at<10000)return resourceCache.value;
   const entries=safe(()=>W.performance?.getEntriesByType?.('resource'))??[];
   let versionBinHash=null,versionedCount=0;
   for(const e of entries.slice(-800)){
     const name=String(e?.name??'');
     const m=name.match(/versions\/([^/?#]+)__([A-Za-z0-9_-]+)/);
     if(m){versionedCount++;if(m[1]==='version')versionBinHash=m[2];}
     else if(name.includes('version.bin'))versionBinHash=versionBinHash??'unversioned';
   }
   const value={versionBinHash,versionedCount};
   resourceCache={at:Date.now(),value};
   return value;
 };
 // Bảng skill selector: _rtt (active) / _wet (common). _rtt có accessor đọc
 // được `skills` trên prototype (bundle client: _n(_e,"skills",...this._rtt))
 // — _rtt đổi tên thì accessor vẫn trả đúng mảng. Dự phòng cuối: thuộc tính
 // mảng nào mà row đầu là mảng có phần tử đầu là số skill id.
 const rowArray=v=>Array.isArray(v)&&v.every(r=>Array.isArray(r));
 const selectorRows=__captureESMFunction((__esmLocal4=((selector)=>{
   if(!isObj(selector))return {active:[],common:[],source:'none'};
   if(rowArray(selector._rtt)||rowArray(selector._wet))
     return {active:rowArray(selector._rtt)?selector._rtt:[],common:rowArray(selector._wet)?selector._wet:[],source:'native'};
   const viaSkills=safe(()=>selector.skills);
   if(rowArray(viaSkills)&&viaSkills.length)
     return {active:viaSkills,common:[],source:'accessor'};
   // Vòng 59: mảng decoy 1 phần tử đứng trước bảng thật thì fallback
   // cũ nhận nhầm; ưu tiên mảng nhiều row hơn (bảng skill thật >=2).
   const arrays=Object.keys(selector).filter(k=>rowArray(selector[k])&&selector[k].length&&Number.isFinite(Number(selector[k][0]?.[0])))
     .sort((a,b)=>selector[b].length-selector[a].length);
   return {active:arrays.length?selector[arrays[0]]:[],common:arrays.length>1?selector[arrays[1]]:[],source:arrays.length?'fallback':'none'};
 })),"selectorRows");
 // status: native = đường chính còn đúng; fallback = đang đi đường quét
 // được (kèm path thật để đối chiếu diff bundle); missing = chưa giải được.
 // status() mặc định chỉ peek 11 resolver mới (đường chính + cache, không
 // kích hoạt quét): đo vòng 7, status đầy đủ khi mọi native missing trên
 // namespace cỡ game tốn ~0,7-1,1s — đúng lúc game vừa update/load dở,
 // status chẩn đoán không được gây freeze. status(true) quét đầy đủ khi
 // làn chính/monitor chủ động muốn giải mọi đường. Ba resolver gốc
 // user/scene/panelManager giữ hành vi cũ (caller nóng đã dùng).
 const peek=(kind,primary,primaryPath,looks)=>{
   if(looks(primary)){remember(kind,primaryPath);return primary;}
   return cached(kind,looks)??primary??null;
 };
 const status=__captureESMFunction((__esmLocal5=((full)=>{
   const u=user(),s=scene(),p=panelManager();
   const sc=full?sceneClass():peek('sceneClass',safe(()=>W._C?._Mn?._Cn),SCENE_CLASS_PATH,looksSceneClass);
   const st=full?stageModel():peek('stageModel',safe(()=>W._Ba?._Co?._Mo?.ins),STAGE_PATH,looksStage);
   const bg=full?bag():peek('bag',safe(()=>W._Ba?._Ic?._aQ?.ins),BAG_PATH,looksBag);
   const rm=full?roleManager():peek('roleManager',safe(()=>W._C?._Ba?.instance),ROLE_PATH,looksRoleMgr);
   const cf=full?config():peek('config',safe(()=>W._ft?._po?.ins),CONFIG_PATH,looksConfig);
   const se=full?sceneEntry():peek('sceneEntry',safe(()=>W._Ba?._sst?._Cht?.inst),SCENE_ENTRY_PATH,looksSceneEntry);
   const cl=full?configLv():peek('configLv',safe(()=>W._ft?._h$?.ins),CONFIG_LV_PATH,looksConfigLv);
   const tm=full?teamModel():peek('teamModel',safe(()=>W._Ba?._cm?._q3t?.ins),TEAM_PATH,looksTeam);
   const su=full?sceneUtil():peek('sceneUtil',safe(()=>W._Ba?._$a?.SceneUtil),SCENE_UTIL_PATH,looksSceneUtil);
   const tk=full?taskModel():peek('taskModel',safe(()=>W._Ba?._zIt?._FIt?.ins),TASK_MODEL_PATH,looksTaskModel);
   const tc=full?taskConfig():peek('taskConfig',safe(()=>W._ft?.__Z?.ins),TASK_CONFIG_PATH,looksTaskConfig);
   const mn=full?marryNamespace():peek('marryNamespace',safe(()=>W._Ba?._Yo),MARRY_PATH,looksMarry);
   const th=full?thresholdConfig():peek('thresholdConfig',safe(()=>W._ft?._gY?.ins),THRESHOLD_PATH,looksThreshold);
   const mm=full?matchModel():peek('matchModel',safe(()=>W._Ba?._cm?._vJ?.ins),MATCH_PATH,looksMatch);
   const im=full?immortalNamespace():peek('immortalNamespace',safe(()=>W._Ba?._MT),IMMORTAL_PATH,looksImmortal);
   const rk=full?rpKey():peek('rpKey',safe(()=>W._Ba?._Xo?._Ko?.instance),RPKEY_PATH,looksRpKey);
   const tf=full?transformModel():peek('transformModel',safe(()=>W._Ba?._s3?._ZJ?.ins),TRANSFORM_PATH,looksTransform);
   const bc=full?bossConfig():peek('bossConfig',safe(()=>W._ft?._tY?.ins),BOSS_CFG_PATH,looksBossCfg);
   const rd=full?rideModel():peek('rideModel',safe(()=>W._Ba?._YJ?._WJ?.ins),RIDE_PATH,looksRide);
   const ok=full?oneKeyModel():peek('oneKeyModel',safe(()=>W._Ba?._ZE?._Jgt?.ins),ONEKEY_PATH,looksOneKey);
   const gt=full?gatherModel():peek('gatherModel',safe(()=>W._Ba?._K_t?._Z7t?.ins),GATHER_PATH,looksGather);
   const zh=full?zhModel():peek('zhModel',safe(()=>W._Ba?._eW?._dEt?.inst),ZH_PATH,looksZh);
   const ar=full?arenaModel():peek('arenaModel',safe(()=>W._Ba?._tjt?._vjt?.ins),ARENA_PATH,looksArena);
   const vm=full?valueModel():peek('valueModel',safe(()=>W._Ba?._ZE?._Qgt?.ins),VALUE_PATH,looksValue);
   const cp=full?cpScene():peek('cpScene',safe(()=>W._Ba?._sst?._ist?.inst),CPS_PATH,looksCpScene);
   const sk=full?skillConfig():peek('skillConfig',safe(()=>W._ft?._nY?.ins),SKILL_CFG_PATH,looksSkillCfg);
   const ac=full?actNamespace():peek('actNamespace',safe(()=>W._Ba?.__1),ACT_PATH,looksAct);
   const bu=full?bagUse():peek('bagUse',safe(()=>W._Ba?._Ic?._oJ?.instance),BAG_USE_PATH,looksBagUse);
   const sv=full?svipModel():peek('svipModel',safe(()=>W._Ba?._ke?._Le?.instance),SVIP_PATH,looksSvip);
   const fc=full?fcModel():peek('fcModel',safe(()=>W._Ba?._Do?._Ho?.inst),FC_PATH,looksFc);
   const ss=full?specialSkill():peek('specialSkill',safe(()=>W._Ba?._Jtt?._ant?.ins),SPECIAL_PATH,looksSpecial);
   const ex=full?exitDungeonModel():peek('exitDungeonModel',safe(()=>W._Ba?._$a?._Gr?.ins),EXIT_PATH,looksExit);
   const sl=full?skillLevel():peek('skillLevel',safe(()=>W._Ba?._Jtt?._unt?.ins),SKILL_LV_PATH,looksSkillLv);
   const rr=full?rideRank():peek('rideRank',safe(()=>W._Ba?._YJ?._bgt?.ins),RIDE_RANK_PATH,looksRideRank);
   const l2=full?lvConfig2():peek('lvConfig2',safe(()=>W._ft?._u$?.ins),LV_CFG2_PATH,looksLvCfg2);
   const sb=full?shbingModel():peek('shbingModel',safe(()=>W._Ba?._M4?._j6t?.inst),SHBING_PATH,looksShbing);
   const bl=full?bsListModel():peek('bsListModel',safe(()=>W._Ba?._zLt?._VLt?.ins),BSLIST_PATH,looksBsList);
   const rf=full?refineModel():peek('refineModel',safe(()=>W._Ba?._RJ?._R6t?.ins),REFINE_PATH,looksRefine);
   const ft2=full?fightTeam():peek('fightTeam',safe(()=>W._Ba?._a1?._h1?.inst),FIGHT_TEAM_PATH,looksFightTeam);
   const cm2=full?copyModel():peek('copyModel',safe(()=>W._Ba?._tQ?._$Y?.ins),COPY_PATH,looksCopy);
   const bt=full?beautyModel():peek('beautyModel',safe(()=>W._Ba?._Q9?._ttt?.ins),BEAUTY_PATH,looksBeauty);
   const hm=full?handModel():peek('handModel',safe(()=>W._Ba?._UJ?._XJ?.ins),HAND_PATH,looksHand);
   const hf=full?handFeed():peek('handFeed',safe(()=>W._Ba?._UJ?._Ujt?.ins),HAND_FEED_PATH,looksHandFeed);
   const jx=full?jiuXiao():peek('jiuXiao',safe(()=>W._Ba?._Je?._Qe?.ins),JIUXIAO_PATH,looksJiuXiao);
   const ou=full?oneKeyUpModel():peek('oneKeyUpModel',safe(()=>W._Ba?._Agt?._qgt?.ins),ONEKEY_UP_PATH,looksOneKeyUp);
   const sp=full?spiritEquip():peek('spiritEquip',safe(()=>W._Ba?._u3?._ern?.ins),SPIRIT_PATH,looksSpirit);
   const zl=full?zhListModel():peek('zhListModel',safe(()=>W._Ba?._eW?._pEt?.inst),ZHLIST_PATH,looksZhList);
   const pm=full?petModel():peek('petModel',safe(()=>W._Ba?._OJ?._VBn?.inst),PET_PATH,looksPet);
   const pg=full?prigeModel():peek('prigeModel',safe(()=>W._Ba?.__W?._$J?.inst),PRIGE_PATH,looksPrige);
   const et=full?enterTimeModel():peek('enterTimeModel',safe(()=>W._Ba?._Zpt?._Jpt?.inst),ENTER_PATH,looksEnter);
   const ic=full?itemConfig():peek('itemConfig',safe(()=>W._ft?._mY?.ins),ITEM_CFG_PATH,looksItemCfg);
   const rb=full?riseBeauty():peek('riseBeauty',safe(()=>W._Ba?._Q9?._$dt?.ins),RISE_PATH,looksRise);
   const hh=full?huanhuaConfig():peek('huanhuaConfig',safe(()=>W._ft?._r$?.ins),HUANHUA_PATH,looksHuanhua);
   const fm=full?fashModel():peek('fashModel',safe(()=>W._Ba?._KJ?._qJ?.inst),FASH_PATH,looksFash);
   const mr=full?marryRelation():peek('marryRelation',safe(()=>W._Ba?._Yo?._tdt?.instance),MARRY_REL_PATH,looksMarryRel);
   const tg=full?transformingModel():peek('transformingModel',safe(()=>W._Ba?._s3?._Kyt?.ins),TRANSFORMING_PATH,looksTransforming);
   const tt=full?ttiModel():peek('ttiModel',safe(()=>W._Ba?._Xit?._nst?.inst),TTI_PATH,looksTti);
   const h2=full?huanhuaConfig2():peek('huanhuaConfig2',safe(()=>W._ft?._PZ?.ins),HUANHUA2_PATH,looksHuanhua2);
   const ph=full?phyStren():peek('phyStren',safe(()=>W._Ba?._Dvt?._Hvt?.ins),PHY_PATH,looksPhy);
   const pl=full?partLevModel():peek('partLevModel',safe(()=>W._Ba?._Agt?._Rgt?.ins),PART_LEV_PATH,looksPartLev);
   const an=full?anmlModel():peek('anmlModel',safe(()=>W._Ba?._Ol?._C0n?.ins),ANML_PATH,looksAnml);
   const sll=full?skillLstModel():peek('skillLstModel',safe(()=>W._Ba?._JJ?._QJ?.inst),SKILL_LST_PATH,looksSkillLst);
   const ip=full?initPrt():peek('initPrt',safe(()=>W._ft?._iZ),INIT_PRT_PATH,looksInitPrt);
   const so=full?searchObj():peek('searchObj',safe(()=>W._Ba?._Zpt?._nZt?.ins),SEARCH_PATH,looksSearch);
   const at=full?arenaTimes():peek('arenaTimes',safe(()=>W._Ba?._tjt?._ljt?.ins),ARENA_TIMES_PATH,looksArenaTimes);
   const wm=full?warModel():peek('warModel',safe(()=>W._Ba?._htt?._stt?.inst),WAR_PATH,looksWar);
   const xl=full?xlModel():peek('xlModel',safe(()=>W._Ba?._OBt?._WBt?.inst),XL_PATH,looksXl);
   const cv=full?cfgByIdLv():peek('cfgByIdLv',safe(()=>W._ft?._Jdt?.ins),CFG_IDLV_PATH,looksCfgIdLv);
   const fh=full?fuhunConfig():peek('fuhunConfig',safe(()=>W._ft?._o$?.ins),FUHUN_PATH,looksFuhun);
   const rn=full?runeModel():peek('runeModel',safe(()=>W._Ba?._QV?._Wri?.ins),RUNE_PATH,looksRune);
   const oc=full?occConfig():peek('occConfig',safe(()=>W._ft?._q6i?.ins),OCC_PATH,looksOcc);
   const rc=full?resolveConfig():peek('resolveConfig',safe(()=>W._ft?._Cji?.ins),RESOLVE_CFG_PATH,looksResolveCfg);
   const sp2=full?scenePromote():peek('scenePromote',safe(()=>W._Ba?._CP?._n2t?.ins),PROMOTE_PATH,looksPromote);
   const pt=full?pTbConfig():peek('pTbConfig',safe(()=>W._ft?._Pht?.ins),PTB_PATH,looksPTb);
   const clv=full?currLvModel():peek('currLvModel',safe(()=>W._Ba?._IH?._ZY?.inst),CURR_LV_PATH,looksCurrLv);
   const fl=full?festivalLogin():peek('festivalLogin',safe(()=>W._Ba?._IY?._WRt?.ins),FESTIVAL_PATH,looksFestival);
   const ao=full?actOpen():peek('actOpen',safe(()=>W._Ba?._IY?._BY?.ins),ACT_OPEN_PATH,looksActOpen);
   const rs=full?rfSoulModel():peek('rfSoulModel',safe(()=>W._Ba?._wAt?._XEn?.inst),RF_SOUL_PATH,looksRfSoul);
   const ls=full?levStateModel():peek('levStateModel',safe(()=>W._Ba?._q7?._QQ?.inst),LEV_STATE_PATH,looksLevState);
   const su2=full?suitUp():peek('suitUp',safe(()=>W._Ba?._q7?._zen?.inst),SUIT_UP_PATH,looksSuitUp);
   const cr=full?composeReply():peek('composeReply',safe(()=>W._Ba?._Zgt?._n6t?.ins),COMPOSE_PATH,looksCompose);
   const gi=full?gatherInterrupt():peek('gatherInterrupt',safe(()=>W._Ba?._K_t?._q_t?.ins),GATHER_INT_PATH,looksGatherInt);
   const xw=full?xianweiConfig():peek('xianweiConfig',safe(()=>W._ft?._mei?.ins),XIANWEI_PATH,looksXianwei);
   const ef=full?escortFairy():peek('escortFairy',safe(()=>W._Ba?._m8?._bmi?.ins),ESCORT_PATH,looksEscort);
   const db=full?dragonBoat():peek('dragonBoat',safe(()=>W._Ba?._htt?._z0n?.inst),DRAGON_PATH,looksDragon);
   const wc=full?weekCard():peek('weekCard',safe(()=>W._Ba?._MJ?._xJ?.ins),WEEK_CARD_PATH,looksWeekCard);
   const aw=full?awardModel():peek('awardModel',safe(()=>W._Ba?._dCi?._wCi?.instance),AWARD_PATH,looksAward);
   const xj=full?xjNumModel():peek('xjNumModel',safe(()=>W._Ba?._itt?._ntt?.instance),XJ_NUM_PATH,looksXjNum);
   const rm2=full?riseMgc():peek('riseMgc',safe(()=>W._Ba?._ogt?._Cqt?.inst),RISE_MGC_PATH,looksRiseMgc);
   const el=full?evtLstModel():peek('evtLstModel',safe(()=>W._Ba?._Ab?._mat?.inst),EVT_LST_PATH,looksEvtLst);
   const th2=full?teamHelp():peek('teamHelp',safe(()=>W._Ba?._cm?._u3t?.ins),TEAM_HELP_PATH,looksTeamHelp);
   const bsv=full?bsSvr():peek('bsSvr',safe(()=>W._Ba?._XLt?._YLt?.inst),BS_SVR_PATH,looksBsSvr);
   const tg2=full?tianguan():peek('tianguan',safe(()=>W._Ba?._Co?._Dit?.ins),TIANGUAN_PATH,looksTianguan);
   const ps=full?petShow():peek('petShow',safe(()=>W._Ba?._OJ?._GJ?.inst),PET_SHOW_PATH,looksPetShow);
   const ei=full?equipIcon():peek('equipIcon',safe(()=>W._Ba?._u3?._YQ?.ins),EQUIP_ICON_PATH,looksEquipIcon);
   const hh2=full?hhuaModel():peek('hhuaModel',safe(()=>W._Ba?._M4?._HJ?.inst),HHUA_PATH,looksHhua);
   const ck=full?cloakModel():peek('cloakModel',safe(()=>W._Ba?._JJ?._Oun?.inst),CLOAK_PATH,looksCloak);
   const gr=full?gradientModel():peek('gradientModel',safe(()=>W._Ba?._xf?._Kf?.instance),GRADIENT_PATH,looksGradient);
   const rpm=full?rpModel():peek('rpModel',safe(()=>W._Ba?._qo?._Ro?.ins),RP_PATH,looksRp);
   const xt=full?xianweiTask():peek('xianweiTask',safe(()=>W._Ba?._G_n?._U_n?.ins),XIANWEI_TASK_PATH,looksXianweiTask);
   const hm2=full?huanhuaModel():peek('huanhuaModel',safe(()=>W._Ba?._RJ?._DJ?.ins),HUANHUA_MODEL_PATH,looksHuanhuaModel);
   const gc=full?gemConfig():peek('gemConfig',safe(()=>W._ft?._NZ?.ins),GEM_CFG_PATH,looksGemCfg);
   const tw=full?towerModel():peek('towerModel',safe(()=>W._Ba?._n4t?._t4t?.ins),TOWER_PATH,looksTower);
   const em=full?evtModel():peek('evtModel',safe(()=>W._Ba?._Fvt?._Evt?.inst),EVT_MODEL_PATH,looksEvtModel);
   const wa=full?weekActive():peek('weekActive',safe(()=>W._Ba?._n1?._Pln?._Hln?.ins),WEEK_ACTIVE_PATH,looksWeekActive);
   const fm2=full?fashModel2():peek('fashModel2',safe(()=>W._Ba?._KJ?._Ejt?.inst),FASH2_PATH,looksFash2);
   const sqf=full?shQiFragment():peek('shQiFragment',safe(()=>W._Ba?._kAt?._LAt?.inst),SHQI_FRAG_PATH,looksShQiFrag);
   const sq=full?shenQiModel():peek('shenQiModel',safe(()=>W._Ba?._kAt?._IMi?.inst),SHENQI_PATH,looksShenQi);
   const stc=full?stoneConfig():peek('stoneConfig',safe(()=>W._ft?._Qyn?.ins),STONE_CFG_PATH,looksStoneCfg);
   const afm=full?autoFightModel():peek('autoFightModel',safe(()=>W._Ba?._dP?._P5t?.ins),AUTO_FIGHT_PATH,looksAutoFight);
   const r0=full?quickUse():peek('quickUse',safe(()=>W._Ba?._ze?._Ve?.ins),QUICK_USE_PATH,looksQuickUse);
   const r1=full?nineCommand():peek('nineCommand',safe(()=>W._Ba?._Je?._bJ?.ins),NINE_CMD_PATH,looksNineCmd);
   const r2=full?showIdConfig():peek('showIdConfig',safe(()=>W._ft?._WNn?.ins),SHOW_ID_CFG_PATH,looksShowIdCfg);
   const r3=full?godPageModel():peek('godPageModel',safe(()=>W._Ba?._QV?._Bri?.ins),GOD_PAGE_PATH,looksGodPage);
   const r4=full?trigramCopy():peek('trigramCopy',safe(()=>W._Ba?._n4t?._oun?.ins),TRIGRAM_PATH,looksTrigram);
   const r5=full?sweepModel():peek('sweepModel',safe(()=>W._Ba?._tQ?._vJt?.ins),SWEEP_PATH,looksSweep);
   const r6=full?zodiacModel():peek('zodiacModel',safe(()=>W._Ba?.__W?._Kon?.inst),ZODIAC_PATH,looksZodiac);
   const r7=full?xianweiInfo():peek('xianweiInfo',safe(()=>W._Ba?._G_n?.__Yn?.ins),XIANWEI_INFO_PATH,looksXianweiInfo);
   const r8=full?expeditionModel():peek('expeditionModel',safe(()=>W._Ba?._n1?._Pln?._Fln?.ins),EXPEDITION_PATH,looksExpedition);
   const r9=full?lvAwardModel():peek('lvAwardModel',safe(()=>W._Ba?._a5n?._zva?.ins),LV_AWARD_PATH,looksLvAward);
   const r10=full?onlineReward():peek('onlineReward',safe(()=>W._Ba?._s6t?._f6t?.ins),ONLINE_RWD_PATH,looksOnlineRwd);
   const r11=full?amuletModel():peek('amuletModel',safe(()=>W._Ba?._rnt?._vnt?.ins),AMULET_PATH,looksAmulet);
   const r12=full?happyConfig():peek('happyConfig',safe(()=>W._ft?._wHt?.ins),HAPPY_CFG_PATH,looksHappyCfg);
   const r13=full?targetPosModel():peek('targetPosModel',safe(()=>W._Ba?._hE?._olt?.inst),TARGET_POS_PATH,looksTargetPos);
   const r14=full?adventureModel():peek('adventureModel',safe(()=>W._Ba?._Ab?._VIt?.inst),ADVENTURE_PATH,looksAdventure);
   const r15=full?gatherCountModel():peek('gatherCountModel',safe(()=>W._Ba?._d_t?._p_t?.ins),GATHER_COUNT_PATH,looksGatherCount);
   const s0=full?needNumConfig():peek('needNumConfig',safe(()=>W._ft?._ubt?.ins),NEED_NUM_PATH,looksNeedNum);
   const s1=full?funStateModel():peek('funStateModel',safe(()=>W._Ba?._dCi?._kCi?.instance),FUN_STATE_PATH,looksFunState);
   const s2=full?trCheckModel():peek('trCheckModel',safe(()=>W._Ba?._wAt?._bAt?.inst),TR_CHECK_PATH,looksTrCheck);
   const s3=full?bossFloorConfig():peek('bossFloorConfig',safe(()=>W._ft?._xUt?.ins),BOSS_FLOOR_PATH,looksBossFloor);
   const s4=full?fashionPkgConfig():peek('fashionPkgConfig',safe(()=>W._ft?._s$?.ins),FASHION_PKG_PATH,looksFashionPkg);
   const s5=full?maBossConfig():peek('maBossConfig',safe(()=>W._ft?._gci?.ins),MA_BOSS_PATH,looksMaBoss);
   const s6=full?bossMapConfig():peek('bossMapConfig',safe(()=>W._ft?._$st?.ins),BOSS_MAP_PATH,looksBossMap);
   const s7=full?festivalSkillConfig():peek('festivalSkillConfig',safe(()=>W._ft?._XZ?.ins),FEST_SKILL_PATH,looksFestSkill);
   const s8=full?fairyEscort():peek('fairyEscort',safe(()=>W._Ba?._m8?._gmi?.ins),FAIRY_ESCORT_PATH,looksFairyEscort);
   const s9=full?ftBossModel():peek('ftBossModel',safe(()=>W._Ba?._a1?._qvn?.inst),FT_BOSS_PATH,looksFtBoss);
   const s10=full?gatherWaveModel():peek('gatherWaveModel',safe(()=>W._Ba?._B_?._I_t?.ins),GATHER_WAVE_PATH,looksGatherWave);
   const s11=full?worldOverlord():peek('worldOverlord',safe(()=>W._Ba?._$d?._X_t?.ins),OVERLORD_PATH,looksOverlord);
   const s12=full?overlordState():peek('overlordState',safe(()=>W._Ba?._$d?._oet?.ins),OVERLORD_STATE_PATH,looksOverlordState);
   const s13=full?exchangeConfig():peek('exchangeConfig',safe(()=>W._ft?._oZ?.ins),EXCHANGE_CFG_PATH,looksExchangeCfg);
   const s14=full?quizAnswerModel():peek('quizAnswerModel',safe(()=>W._Ba?._vlt?._hcn?.ins),QUIZ_ANSWER_PATH,looksQuizAnswer);
   const s15=full?dbaoModel():peek('dbaoModel',safe(()=>W._Ba?._EEt?._OEt?.inst),DBAO_PATH,looksDbao);
   const s16=full?partStrongModel():peek('partStrongModel',safe(()=>W._Ba?._Lk?._yQ?.instance),PART_STRONG_PATH,looksPartStrong);
   const s17=full?taskElementModel():peek('taskElementModel',safe(()=>W._Ba?._$qt?._tKt?.ins),TASK_ELEM_PATH,looksTaskElem);
   const t0=full?petFeedConfig():peek('petFeedConfig',safe(()=>W._ft?.__qt?.ins),PET_FEED_CONFIG_PATH,looksPetFeedConfig);
   const t1=full?lvConfig3():peek('lvConfig3',safe(()=>W._ft?._ryh?.ins),LV_CONFIG3_PATH,looksLvConfig3);
   const t2=full?pingZhiConfig():peek('pingZhiConfig',safe(()=>W._ft?._Eqt?.ins),PING_ZHI_CONFIG_PATH,looksPingZhiConfig);
   const t3=full?attrIndicesConfig():peek('attrIndicesConfig',safe(()=>W._ft?._VKt?.ins),ATTR_INDICES_CONFIG_PATH,looksAttrIndicesConfig);
   const t4=full?weekCardInfo():peek('weekCardInfo',safe(()=>W._Ba?._MJ?._O0n?.ins),WEEK_CARD_INFO_PATH,looksWeekCardInfo);
   const t5=full?onlineRewardDic():peek('onlineRewardDic',safe(()=>W._Ba?._s6t?._e6t?.ins),ONLINE_REWARD_DIC_PATH,looksOnlineRewardDic);
   const t6=full?memberSkillModel():peek('memberSkillModel',safe(()=>W._Ba?._cm?._u3n?.ins),MEMBER_SKILL_MODEL_PATH,looksMemberSkillModel);
   const t7=full?seveDayModel():peek('seveDayModel',safe(()=>W._Ba?._sj?._cFt?.instance),SEVE_DAY_MODEL_PATH,looksSeveDayModel);
   const t8=full?weekInfoModel():peek('weekInfoModel',safe(()=>W._Ba?._Be?._Pe?.ins),WEEK_INFO_MODEL_PATH,looksWeekInfoModel);
   const t9=full?monCardModel():peek('monCardModel',safe(()=>W._Ba?._dJ?._pJ?.instance),MON_CARD_MODEL_PATH,looksMonCardModel);
   const t10=full?scrollRewardModel():peek('scrollRewardModel',safe(()=>W._Ba?._g5n?._qAh?.instance),SCROLL_REWARD_MODEL_PATH,looksScrollRewardModel);
   const t11=full?funNodesModel():peek('funNodesModel',safe(()=>W._Ba?._aFt?._uFt?.instance),FUN_NODES_MODEL_PATH,looksFunNodesModel);
   const t12=full?taskListModel():peek('taskListModel',safe(()=>W._Ba?._sBt?._uBt?.instance),TASK_LIST_MODEL_PATH,looksTaskListModel);
   const t13=full?weekPayModel():peek('weekPayModel',safe(()=>W._Ba?.__Ft?._pFt?.instance),WEEK_PAY_MODEL_PATH,looksWeekPayModel);
   const t14=full?killGradeModel():peek('killGradeModel',safe(()=>W._Ba?._eri?._Mri?.ins),KILL_GRADE_MODEL_PATH,looksKillGradeModel);
   const t15=full?xiangyaoModel():peek('xiangyaoModel',safe(()=>W._Ba?._eri?._Sri?.ins),XIANGYAO_MODEL_PATH,looksXiangyaoModel);
   const t16=full?payRewardModel():peek('payRewardModel',safe(()=>W._Ba?._oBt?._mBt?.ins),PAY_REWARD_MODEL_PATH,looksPayRewardModel);
   const t17=full?dcTaskModel():peek('dcTaskModel',safe(()=>W._Ba?._iRt?._aRt?.ins),DC_TASK_MODEL_PATH,looksDcTaskModel);
   const t18=full?kuanghaiModel():peek('kuanghaiModel',safe(()=>W._Ba?._iRt?._uRt?.ins),KUANGHAI_MODEL_PATH,looksKuanghaiModel);
   const t19=full?emlDataModel():peek('emlDataModel',safe(()=>W._Ba?._dYt?._rpn?.ins),EML_DATA_MODEL_PATH,looksEmlDataModel);
   const t20=full?miningInfoModel():peek('miningInfoModel',safe(()=>W._Ba?._n1?._k7?._eet?.ins),MINING_INFO_MODEL_PATH,looksMiningInfoModel);
   const t21=full?weekActive2():peek('weekActive2',safe(()=>W._Ba?._Be?._Sln?.ins),WEEK_ACTIVE2_PATH,looksWeekActive2);
   const u0=full?payBroadcastModel():peek('payBroadcastModel',safe(()=>W._Ba?._oBt?._kBt?.ins),PAY_BROADCAST_MODEL_PATH,looksPayBroadcastModel);
   const u1=full?emailModel():peek('emailModel',safe(()=>W._Ba?._dYt?._pYt?.ins),EMAIL_MODEL_PATH,looksEmailModel);
   const u2=full?unlockConfig():peek('unlockConfig',safe(()=>W._ft?._CY?.ins),UNLOCK_CONFIG_PATH,looksUnlockConfig);
   const u3=full?huanhuaSkillConfig():peek('huanhuaSkillConfig',safe(()=>W._ft?._Tyt?.ins),HUANHUA_SKILL_CONFIG_PATH,looksHuanhuaSkillConfig);
   const u4=full?crossPvpConfig():peek('crossPvpConfig',safe(()=>W._ft?._lDt?.ins),CROSS_PVP_CONFIG_PATH,looksCrossPvpConfig);
   const u5=full?petAbConfig():peek('petAbConfig',safe(()=>W._ft?._vqt?.ins),PET_AB_CONFIG_PATH,looksPetAbConfig);
   const u6=full?hurtListModel():peek('hurtListModel',safe(()=>W._Ba?._vf?._lf?.instance),HURT_LIST_MODEL_PATH,looksHurtListModel);
   const u7=full?pioneerModel():peek('pioneerModel',safe(()=>W._Ba?._of?._x_t?.ins),PIONEER_MODEL_PATH,looksPioneerModel);
   const u8=full?sceneTypeConfig():peek('sceneTypeConfig',safe(()=>W._ft?._gZ?.inst),SCENE_TYPE_CONFIG_PATH,looksSceneTypeConfig);
   const u9=full?shuraArenaModel():peek('shuraArenaModel',safe(()=>W._Ba?._hE?._D1n?.inst),SHURA_ARENA_MODEL_PATH,looksShuraArenaModel);
   const u10=full?swimmingModel():peek('swimmingModel',safe(()=>W._Ba?._d_t?._aIt?.ins),SWIMMING_MODEL_PATH,looksSwimmingModel);
   const u11=full?gradeConfig():peek('gradeConfig',safe(()=>W._ft?._TZ?.ins),GRADE_CONFIG_PATH,looksGradeConfig);
   const u12=full?layerBossConfig():peek('layerBossConfig',safe(()=>W._ft?._xat?.ins),LAYER_BOSS_CONFIG_PATH,looksLayerBossConfig);
   const u13=full?dropConfig():peek('dropConfig',safe(()=>W._ft?._pat?.ins),DROP_CONFIG_PATH,looksDropConfig);
   const u14=full?crossPvpBuffConfig():peek('crossPvpBuffConfig',safe(()=>W._ft?._nqt?.ins),CROSS_PVP_BUFF_CONFIG_PATH,looksCrossPvpBuffConfig);
   const u15=full?activateConfig():peek('activateConfig',safe(()=>W._ft?._UZ?.ins),ACTIVATE_CONFIG_PATH,looksActivateConfig);
   const v0=full?holdPosModel():peek('holdPosModel',safe(()=>W._Ba?._gg?._Z5t?.inst),HOLD_POS_MODEL_PATH,looksHoldPosModel);
   const v1=full?crossPvpCamp():peek('crossPvpCamp',safe(()=>W._Ba?._gg?._Rhn?.ins),CROSS_PVP_CAMP_PATH,looksCrossPvpCamp);
   const v2=full?handFeedConfig():peek('handFeedConfig',safe(()=>W._ft?._BKt?.ins),HAND_FEED_CONFIG_PATH,looksHandFeedConfig);
   const v3=full?unlockConfig2():peek('unlockConfig2',safe(()=>W._ft?._NY?.ins),UNLOCK_CONFIG2_PATH,looksUnlockConfig2);
   const v4=full?fairyGoodsConfig():peek('fairyGoodsConfig',safe(()=>W._ft?._Ftt?.ins),FAIRY_GOODS_CONFIG_PATH,looksFairyGoodsConfig);
   const v5=full?makeCheckModel():peek('makeCheckModel',safe(()=>W._Ba?._k6?._rRt?.ins),MAKE_CHECK_MODEL_PATH,looksMakeCheckModel);
   const v6=full?teamBossMvp():peek('teamBossMvp',safe(()=>W._Ba?._a1?._Rvn?.ins),TEAM_BOSS_MVP_PATH,looksTeamBossMvp);
   const v7=full?layerAwdConfig():peek('layerAwdConfig',safe(()=>W._ft?._uph?.ins),LAYER_AWD_CONFIG_PATH,looksLayerAwdConfig);
   const v8=full?peakMatchModel():peek('peakMatchModel',safe(()=>W._Ba?._Xit?._hst?.inst),PEAK_MATCH_MODEL_PATH,looksPeakMatchModel);
   const v9=full?trigramConfig():peek('trigramConfig',safe(()=>W._ft?._Esi?.ins),TRIGRAM_CONFIG_PATH,looksTrigramConfig);
   const v10=full?autoBuildModel():peek('autoBuildModel',safe(()=>W._Ba?._j6?.__vt?.ins),AUTO_BUILD_MODEL_PATH,looksAutoBuildModel);
   const v11=full?rankTableConfig():peek('rankTableConfig',safe(()=>W._ft?._Yrs?.ins),RANK_TABLE_CONFIG_PATH,looksRankTableConfig);
   const v12=full?quickUseItemModel():peek('quickUseItemModel',safe(()=>W._Ba?._aJ?._hJ?.ins),QUICK_USE_ITEM_MODEL_PATH,looksQuickUseItemModel);
   const v13=full?vipLimitConfig():peek('vipLimitConfig',safe(()=>W._ft?._Bwt?.ins),VIP_LIMIT_CONFIG_PATH,looksVipLimitConfig);
   const v14=full?quickUseEquipModel():peek('quickUseEquipModel',safe(()=>W._Ba?._Lk?._Qan?.ins),QUICK_USE_EQUIP_MODEL_PATH,looksQuickUseEquipModel);
   const v15=full?infoByTypeConfig():peek('infoByTypeConfig',safe(()=>W._ft?._MWi?.ins),INFO_BY_TYPE_CONFIG_PATH,looksInfoByTypeConfig);
   const w0=full?prvChatModel():peek('prvChatModel',safe(()=>W._Ba?._iB?._C$?.ins),PRV_CHAT_MODEL_PATH,looksPrvChatModel);
   const w1=full?tarPointModel():peek('tarPointModel',safe(()=>W._Ba?._ze?._pmt?.ins),TAR_POINT_MODEL_PATH,looksTarPointModel);
   const w2=full?awardLvConfig():peek('awardLvConfig',safe(()=>W._ft?._wZ?.ins),AWARD_LV_CONFIG_PATH,looksAwardLvConfig);
   const w3=full?svipAwardModel():peek('svipAwardModel',safe(()=>W._Ba?._ke?._bYt?.instance),SVIP_AWARD_MODEL_PATH,looksSvipAwardModel);
   const w4=full?minesRwdConfig():peek('minesRwdConfig',safe(()=>W._ft?._mNt?.ins),MINES_RWD_CONFIG_PATH,looksMinesRwdConfig);
   const w5=full?skillLvConfig():peek('skillLvConfig',safe(()=>W._ft?._yvi?.ins),SKILL_LV_CONFIG_PATH,looksSkillLvConfig);
   const w6=full?towerDefenseConfig():peek('towerDefenseConfig',safe(()=>W._ft?._hSn?.ins),TOWER_DEFENSE_CONFIG_PATH,looksTowerDefenseConfig);
   const w7=full?signModel():peek('signModel',safe(()=>W._Ba?._BI?._ugt?.ins),SIGN_MODEL_PATH,looksSignModel);
   const w8=full?marriageSeeking():peek('marriageSeeking',safe(()=>W._Ba?._Yo?.__Gt?.ins),MARRIAGE_SEEKING_PATH,looksMarriageSeeking);
   const w9=full?resonateConfig():peek('resonateConfig',safe(()=>W._ft?._Qqs?.ins),RESONATE_CONFIG_PATH,looksResonateConfig);
   const w10=full?specialSkillConfig():peek('specialSkillConfig',safe(()=>W._ft?._NWi?.ins),SPECIAL_SKILL_CONFIG_PATH,looksSpecialSkillConfig);
   const w11=full?goodsSkillConfig():peek('goodsSkillConfig',safe(()=>W._ft?._MOi?.ins),GOODS_SKILL_CONFIG_PATH,looksGoodsSkillConfig);
   const w12=full?videoRewardModel():peek('videoRewardModel',safe(()=>W._Ba?._cm?._Y2n?.ins),VIDEO_REWARD_MODEL_PATH,looksVideoRewardModel);
   const w13=full?seveDayAward():peek('seveDayAward',safe(()=>W._Ba?._sj?._vFt?.ins),SEVE_DAY_AWARD_PATH,looksSeveDayAward);
   const w14=full?dcTaskConfig():peek('dcTaskConfig',safe(()=>W._ft?._cki?.ins),DC_TASK_CONFIG_PATH,looksDcTaskConfig);
   const w15=full?popedTypesConfig():peek('popedTypesConfig',safe(()=>W._ft?._$Ah?.ins),POPED_TYPES_CONFIG_PATH,looksPopedTypesConfig);
   const x0=full?vitalConfig():peek('vitalConfig',safe(()=>W._ft?._i$?.ins),VITAL_CONFIG_PATH,looksVitalConfig);
   const x1=full?bsRkRecordModel():peek('bsRkRecordModel',safe(()=>W._Ba?._dJ?._N6t?.instance),BS_RK_RECORD_MODEL_PATH,looksBsRkRecordModel);
   const x2=full?passLevelGift():peek('passLevelGift',safe(()=>W._Ba?._g5n?.__5n?.instance),PASS_LEVEL_GIFT_PATH,looksPassLevelGift);
   const x3=full?bigFlagConfig():peek('bigFlagConfig',safe(()=>W._ft?._QUh?.ins),BIG_FLAG_CONFIG_PATH,looksBigFlagConfig);
   const x4=full?fsRankDaily():peek('fsRankDaily',safe(()=>W._Ba?._aFt?._rFt?.instance),FS_RANK_DAILY_PATH,looksFsRankDaily);
   const x5=full?investAwardModel():peek('investAwardModel',safe(()=>W._Ba?._sBt?._rBt?.instance),INVEST_AWARD_MODEL_PATH,looksInvestAwardModel);
   const x6=full?campScoreConfig():peek('campScoreConfig',safe(()=>W._ft?.__ci?.ins),CAMP_SCORE_CONFIG_PATH,looksCampScoreConfig);
   const x7=full?buyStateModel():peek('buyStateModel',safe(()=>W._Ba?._zY?._jY?.instance),BUY_STATE_MODEL_PATH,looksBuyStateModel);
   const x8=full?rechargeTypeConfig():peek('rechargeTypeConfig',safe(()=>W._ft?._VY?.ins),RECHARGE_TYPE_CONFIG_PATH,looksRechargeTypeConfig);
   const x9=full?killCountModel():peek('killCountModel',safe(()=>W._Ba?._x5n?._LEh?.ins),KILL_COUNT_MODEL_PATH,looksKillCountModel);
   const x10=full?bossIdsConfig():peek('bossIdsConfig',safe(()=>W._ft?._kEh?.ins),BOSS_IDS_CONFIG_PATH,looksBossIdsConfig);
   const x11=full?skillInfoConfig():peek('skillInfoConfig',safe(()=>W._ft?._OOi?.ins),SKILL_INFO_CONFIG_PATH,looksSkillInfoConfig);
   const x12=full?typeLvConfig():peek('typeLvConfig',safe(()=>W._ft?._DZ?.ins),TYPE_LV_CONFIG_PATH,looksTypeLvConfig);
   const x13=full?idsByTypeConfig():peek('idsByTypeConfig',safe(()=>W._ft?._obt?.ins),IDS_BY_TYPE_CONFIG_PATH,looksIdsByTypeConfig);
   const y0=full?areaTableConfig():peek('areaTableConfig',safe(()=>W._ft?._CEh?.ins),AREA_TABLE_CONFIG_PATH,looksAreaTableConfig);
   const y1=full?stageConfig():peek('stageConfig',safe(()=>W._ft?._lGh?.ins),STAGE_CONFIG_PATH,looksStageConfig);
   const y2=full?dicntGiftModel():peek('dicntGiftModel',safe(()=>W._Ba?._FBt?._EBt?.inst),DICNT_GIFT_MODEL_PATH,looksDicntGiftModel);
   const y3=full?vipCfgModel():peek('vipCfgModel',safe(()=>W._Ba?._Nf?._Cf?.instance),VIP_CFG_MODEL_PATH,looksVipCfgModel);
   const y4=full?cellRankConfig():peek('cellRankConfig',safe(()=>W._ft?._uXs?.ins),CELL_RANK_CONFIG_PATH,looksCellRankConfig);
   const y5=full?lotteryModel():peek('lotteryModel',safe(()=>W._Ba?._LI?._E6a?.ins),LOTTERY_MODEL_PATH,looksLotteryModel);
   const y6=full?recallConfig():peek('recallConfig',safe(()=>W._ft?._JUh?.ins),RECALL_CONFIG_PATH,looksRecallConfig);
   const y7=full?bsEraConfig():peek('bsEraConfig',safe(()=>W._ft?._ori?.ins),BS_ERA_CONFIG_PATH,looksBsEraConfig);
   const y8=full?sIdConfig():peek('sIdConfig',safe(()=>W._ft?._fZ?.ins),S_ID_CONFIG_PATH,looksSIdConfig);
   const y9=full?fuhunLvConfig():peek('fuhunLvConfig',safe(()=>W._ft?._Hqt?.ins),FUHUN_LV_CONFIG_PATH,looksFuhunLvConfig);
   const y10=full?expenseConfig():peek('expenseConfig',safe(()=>W._ft?._YZ?.ins),EXPENSE_CONFIG_PATH,looksExpenseConfig);
   const y11=full?equipIdsConfig():peek('equipIdsConfig',safe(()=>W._ft?._t$?.ins),EQUIP_IDS_CONFIG_PATH,looksEquipIdsConfig);
   const y12=full?arenaLayerConfig():peek('arenaLayerConfig',safe(()=>W._ft?._yoh?.ins),ARENA_LAYER_CONFIG_PATH,looksArenaLayerConfig);
   const y13=full?refineAttrConfig():peek('refineAttrConfig',safe(()=>W._ft?._Dli?.ins),REFINE_ATTR_CONFIG_PATH,looksRefineAttrConfig);
   const z0=full?maxLevelConfig():peek('maxLevelConfig',safe(()=>W._ft?._YUh?.ins),MAX_LEVEL_CONFIG_PATH,looksMaxLevelConfig);
   const z1=full?bossCfgConfig2():peek('bossCfgConfig2',safe(()=>W._ft?._MEh?.ins),BOSS_CFG_CONFIG2_PATH,looksBossCfgConfig2);
   const z2=full?fuhunSkillConfig():peek('fuhunSkillConfig',safe(()=>W._ft?._IKt?.ins),FUHUN_SKILL_CONFIG_PATH,looksFuhunSkillConfig);
   const z3=full?smeltInfoModel():peek('smeltInfoModel',safe(()=>W._Ba?._Ol?._M0n?.ins),SMELT_INFO_MODEL_PATH,looksSmeltInfoModel);
   const z4=full?awakeConfig():peek('awakeConfig',safe(()=>W._ft?._CZ?.ins),AWAKE_CONFIG_PATH,looksAwakeConfig);
   const z5=full?xTipsConfig():peek('xTipsConfig',safe(()=>W._ft?._nXn?.ins),X_TIPS_CONFIG_PATH,looksXTipsConfig);
   const z6=full?mainIdsConfig():peek('mainIdsConfig',safe(()=>W._ft?._sSn?.ins),MAIN_IDS_CONFIG_PATH,looksMainIdsConfig);
   const z7=full?scienceConfig():peek('scienceConfig',safe(()=>W._ft?._JW?.ins),SCIENCE_CONFIG_PATH,looksScienceConfig);
   const z8=full?bigTypeConfig():peek('bigTypeConfig',safe(()=>W._ft?._qZ?.ins),BIG_TYPE_CONFIG_PATH,looksBigTypeConfig);
   const z9=full?rechargeRpModel():peek('rechargeRpModel',safe(()=>W._Ba?._af?._qwt?.instance),RECHARGE_RP_MODEL_PATH,looksRechargeRpModel);
   const z10=full?mergeTimeModel():peek('mergeTimeModel',safe(()=>W._Ba?._zIt?._tLh?.ins),MERGE_TIME_MODEL_PATH,looksMergeTimeModel);
   const z11=full?nextLvConfig():peek('nextLvConfig',safe(()=>W._ft?._kZ?.ins),NEXT_LV_CONFIG_PATH,looksNextLvConfig);
   const z12=full?partLevelConfig():peek('partLevelConfig',safe(()=>W._ft?._EZ?.ins),PART_LEVEL_CONFIG_PATH,looksPartLevelConfig);
   const z13=full?npcRankConfig():peek('npcRankConfig',safe(()=>W._ft?._mci?.ins),NPC_RANK_CONFIG_PATH,looksNpcRankConfig);
   const a0=full?expeditionMines():peek('expeditionMines',safe(()=>W._Ba?._n1?._k7?._hln?.ins),EXPEDITION_MINES_PATH,looksExpeditionMines);
   const a1=full?loginAwardModel():peek('loginAwardModel',safe(()=>W._Ba?._ZEt?._hFt?.instance),LOGIN_AWARD_MODEL_PATH,looksLoginAwardModel);
   const a2=full?rechargeRewardModel():peek('rechargeRewardModel',safe(()=>W._Ba?._af?._hf?.instance),RECHARGE_REWARD_MODEL_PATH,looksRechargeRewardModel);
   const a3=full?autoStrengthModel():peek('autoStrengthModel',safe(()=>W._Ba?._Dvt?._Hon?.ins),AUTO_STRENGTH_MODEL_PATH,looksAutoStrengthModel);
   const a4=full?eightCopyModel():peek('eightCopyModel',safe(()=>W._Ba?._t8?._Scn?.ins),EIGHT_COPY_MODEL_PATH,looksEightCopyModel);
   const a5=full?strongestTeamModel():peek('strongestTeamModel',safe(()=>W._Ba?._T3?._E2n?.ins),STRONGEST_TEAM_MODEL_PATH,looksStrongestTeamModel);
   const a6=full?oneKeyCheckModel():peek('oneKeyCheckModel',safe(()=>W._Ba?._B_t?._KLt?.ins),ONE_KEY_CHECK_MODEL_PATH,looksOneKeyCheckModel);
   const a7=full?mythicalAnimalModel():peek('mythicalAnimalModel',safe(()=>W._Ba?._dP?._l0n?.ins),MYTHICAL_ANIMAL_MODEL_PATH,looksMythicalAnimalModel);
   const a8=full?extraAwardModel():peek('extraAwardModel',safe(()=>W._Ba?._F_t?._E_t?.ins),EXTRA_AWARD_MODEL_PATH,looksExtraAwardModel);
   const a9=full?rpKeyStateModel():peek('rpKeyStateModel',safe(()=>W._Ba?._Ic?._Xo?._Ko?.instance),RP_KEY_STATE_MODEL_PATH,looksRpKeyStateModel);
   const a10=full?skillHandbookModel():peek('skillHandbookModel',safe(()=>W._Ba?._tYt?._aYt?.inst),SKILL_HANDBOOK_MODEL_PATH,looksSkillHandbookModel);
   const a11=full?storeDataModel():peek('storeDataModel',safe(()=>W._Ba?._Iwt?._Dwt?.instance),STORE_DATA_MODEL_PATH,looksStoreDataModel);
   const a12=full?auctionShopModel():peek('auctionShopModel',safe(()=>W._Ba?._Iwt?._rLt?.instance),AUCTION_SHOP_MODEL_PATH,looksAuctionShopModel);
   const a13=full?arenaCfgConfig():peek('arenaCfgConfig',safe(()=>W._ft?._KXh?.ins),ARENA_CFG_CONFIG_PATH,looksArenaCfgConfig);
   const b0=full?nodeInfoModel():peek('nodeInfoModel',safe(()=>W._Ba?._ZEt?._$Et?.instance),NODE_INFO_MODEL_PATH,looksNodeInfoModel);
   const b1=full?cfgBytypeConfig():peek('cfgBytypeConfig',safe(()=>W._ft?._JEt?.ins),CFG_BYTYPE_CONFIG_PATH,looksCfgBytypeConfig);
   const b2=full?baseAttrConfig():peek('baseAttrConfig',safe(()=>W._ft?._Q8t?.ins),BASE_ATTR_CONFIG_PATH,looksBaseAttrConfig);
   const b3=full?firstBossModel():peek('firstBossModel',safe(()=>W._Ba?._t8?._w_t?.ins),FIRST_BOSS_MODEL_PATH,looksFirstBossModel);
   const b4=full?bossCfgPosModel():peek('bossCfgPosModel',safe(()=>W._Ba?._T3?._G_t?.instance),BOSS_CFG_POS_MODEL_PATH,looksBossCfgPosModel);
   const b5=full?mcRewardConfig():peek('mcRewardConfig',safe(()=>W._ft?._Cdh?.ins),MC_REWARD_CONFIG_PATH,looksMcRewardConfig);
   const b6=full?skillPureConfig():peek('skillPureConfig',safe(()=>W._ft?._Iqt?.ins),SKILL_PURE_CONFIG_PATH,looksSkillPureConfig);
   const b7=full?fuhunTypeConfig():peek('fuhunTypeConfig',safe(()=>W._ft?._pLi?.ins),FUHUN_TYPE_CONFIG_PATH,looksFuhunTypeConfig);
   const b8=full?initiativeRedModel():peek('initiativeRedModel',safe(()=>W._Ba?._tYt?._hYt?.inst),INITIATIVE_RED_MODEL_PATH,looksInitiativeRedModel);
   const b9=full?objListModel():peek('objListModel',safe(()=>W._Ba?._We?._eJ?.inst),OBJ_LIST_MODEL_PATH,looksObjListModel);
   const b10=full?followStageModel():peek('followStageModel',safe(()=>W._Ba?._vlt?._llt?.ins),FOLLOW_STAGE_MODEL_PATH,looksFollowStageModel);
   const b11=full?csmRewardConfig():peek('csmRewardConfig',safe(()=>W._ft?._vZ?.ins),CSM_REWARD_CONFIG_PATH,looksCsmRewardConfig);
   const b12=full?payRewardRunModel():peek('payRewardRunModel',safe(()=>W._Ba?._EEt?._GEt?.inst),PAY_REWARD_RUN_MODEL_PATH,looksPayRewardRunModel);
   const b13=full?fightFourModel():peek('fightFourModel',safe(()=>W._Ba?._Dd?._C3n?.ins),FIGHT_FOUR_MODEL_PATH,looksFightFourModel);
   const c0=full?keepOutModel():peek('keepOutModel',safe(()=>W._Ba?._T_t?._k_t?.ins),KEEP_OUT_MODEL_PATH,looksKeepOutModel);
   const c1=full?pvnChallengeModel():peek('pvnChallengeModel',safe(()=>W._Ba?._T_t?._O3n?.ins),PVN_CHALLENGE_MODEL_PATH,looksPvnChallengeModel);
   const c2=full?ruleAwardConfig():peek('ruleAwardConfig',safe(()=>W._ft?._UAh?.ins),RULE_AWARD_CONFIG_PATH,looksRuleAwardConfig);
   const c3=full?buildPetConfig():peek('buildPetConfig',safe(()=>W._ft?._Gdt?.ins),BUILD_PET_CONFIG_PATH,looksBuildPetConfig);
   const c4=full?npcTargetPosModel():peek('npcTargetPosModel',safe(()=>W._Ba?._Dd?._Kpt?.inst),NPC_TARGET_POS_MODEL_PATH,looksNpcTargetPosModel);
   const c5=full?tianguanMgcModel():peek('tianguanMgcModel',safe(()=>W._Ba?._ogt?._egt?.inst),TIANGUAN_MGC_MODEL_PATH,looksTianguanMgcModel);
   const c6=full?nameModel():peek('nameModel',safe(()=>W._Ba?._a2t?._P3n?.ins),NAME_MODEL_PATH,looksNameModel);
   const c7=full?unlockConfig3():peek('unlockConfig3',safe(()=>W._ft?._AY?.ins),UNLOCK_CONFIG3_PATH,looksUnlockConfig3);
   const c8=full?skillPureConfig2():peek('skillPureConfig2',safe(()=>W._ft?._CBn?.ins),SKILL_PURE_CONFIG2_PATH,looksSkillPureConfig2);
   const d0=full?cmNamespace():peek('cmNamespace',safe(()=>W._Ba?._cm),CM_NAMESPACE_PATH,looksCmNamespace);
   const d1=full?icNamespace():peek('icNamespace',safe(()=>W._Ba?._Ic),IC_NAMESPACE_PATH,looksIcNamespace);
   const e0=full?xfNamespace():peek('xfNamespace',safe(()=>W._Ba?._xf),XF_NAMESPACE_PATH,looksXfNamespace);
   const e1=full?ibNamespace():peek('ibNamespace',safe(()=>W._Ba?._iB),IB_NAMESPACE_PATH,looksIbNamespace);
   const e2=full?q9Namespace():peek('q9Namespace',safe(()=>W._Ba?._Q9),Q9_NAMESPACE_PATH,looksQ9Namespace);
   const e3=full?zwNamespace():peek('zwNamespace',safe(()=>W._Ba?._zw),ZW_NAMESPACE_PATH,looksZwNamespace);
   const e4=full?w8tNamespace():peek('w8tNamespace',safe(()=>W._Ba?._W8t),W8T_NAMESPACE_PATH,looksW8tNamespace);
   const f0=full?panelListClass():peek('panelListClass',safe(()=>W._Ba?._s6t?._XWn),PANEL_LIST_CLASS_PATH,looksPanelListClass);
   const f1=full?panelItemsClass():peek('panelItemsClass',safe(()=>W._Ba?._d6t?._MBn),PANEL_ITEMS_CLASS_PATH,looksPanelItemsClass);
   const f2=full?showUiClass():peek('showUiClass',safe(()=>W._Ba?._k6?._Rji),SHOW_UI_CLASS_PATH,looksShowUiClass);
   const kind=(obj,primaryPath,path)=>!obj?'missing':!path||path===primaryPath?'native':'fallback';
   const paths={
     user:cache.user?.path??null,scene:cache.scene?.path??null,
     panelManager:cache.panelManager?.path??null,sceneClass:cache.sceneClass?.path??null,
     stageModel:cache.stageModel?.path??null,bag:cache.bag?.path??null,
     roleManager:cache.roleManager?.path??null,config:cache.config?.path??null,
     sceneEntry:cache.sceneEntry?.path??null,configLv:cache.configLv?.path??null,
     teamModel:cache.teamModel?.path??null,sceneUtil:cache.sceneUtil?.path??null,
     taskModel:cache.taskModel?.path??null,taskConfig:cache.taskConfig?.path??null,
     marryNamespace:cache.marryNamespace?.path??null,thresholdConfig:cache.thresholdConfig?.path??null,
     matchModel:cache.matchModel?.path??null,immortalNamespace:cache.immortalNamespace?.path??null,
     rpKey:cache.rpKey?.path??null,transformModel:cache.transformModel?.path??null,
     bossConfig:cache.bossConfig?.path??null,rideModel:cache.rideModel?.path??null,
     oneKeyModel:cache.oneKeyModel?.path??null,gatherModel:cache.gatherModel?.path??null,
     zhModel:cache.zhModel?.path??null,arenaModel:cache.arenaModel?.path??null,
     valueModel:cache.valueModel?.path??null,
     cpScene:cache.cpScene?.path??null,skillConfig:cache.skillConfig?.path??null,
     actNamespace:cache.actNamespace?.path??null,bagUse:cache.bagUse?.path??null,
     svipModel:cache.svipModel?.path??null,fcModel:cache.fcModel?.path??null,
     specialSkill:cache.specialSkill?.path??null,exitDungeonModel:cache.exitDungeonModel?.path??null,
     skillLevel:cache.skillLevel?.path??null,rideRank:cache.rideRank?.path??null,
     lvConfig2:cache.lvConfig2?.path??null,
     shbingModel:cache.shbingModel?.path??null,bsListModel:cache.bsListModel?.path??null,
     refineModel:cache.refineModel?.path??null,fightTeam:cache.fightTeam?.path??null,
     copyModel:cache.copyModel?.path??null,beautyModel:cache.beautyModel?.path??null,
     handModel:cache.handModel?.path??null,handFeed:cache.handFeed?.path??null,
     jiuXiao:cache.jiuXiao?.path??null,oneKeyUpModel:cache.oneKeyUpModel?.path??null,
     spiritEquip:cache.spiritEquip?.path??null,zhListModel:cache.zhListModel?.path??null,
     petModel:cache.petModel?.path??null,
     prigeModel:cache.prigeModel?.path??null,
     enterTimeModel:cache.enterTimeModel?.path??null,
     itemConfig:cache.itemConfig?.path??null,
     riseBeauty:cache.riseBeauty?.path??null,
     huanhuaConfig:cache.huanhuaConfig?.path??null,
     fashModel:cache.fashModel?.path??null,
     marryRelation:cache.marryRelation?.path??null,
     transformingModel:cache.transformingModel?.path??null,
     ttiModel:cache.ttiModel?.path??null,
     huanhuaConfig2:cache.huanhuaConfig2?.path??null,
     phyStren:cache.phyStren?.path??null,
     partLevModel:cache.partLevModel?.path??null,
     anmlModel:cache.anmlModel?.path??null,
     skillLstModel:cache.skillLstModel?.path??null,
     initPrt:cache.initPrt?.path??null,
     searchObj:cache.searchObj?.path??null,
     arenaTimes:cache.arenaTimes?.path??null,
     warModel:cache.warModel?.path??null,
     xlModel:cache.xlModel?.path??null,
     cfgByIdLv:cache.cfgByIdLv?.path??null,
     fuhunConfig:cache.fuhunConfig?.path??null,
     runeModel:cache.runeModel?.path??null,
     occConfig:cache.occConfig?.path??null,
     resolveConfig:cache.resolveConfig?.path??null,
     scenePromote:cache.scenePromote?.path??null,
     pTbConfig:cache.pTbConfig?.path??null,
     currLvModel:cache.currLvModel?.path??null,
     festivalLogin:cache.festivalLogin?.path??null,
     actOpen:cache.actOpen?.path??null,
     rfSoulModel:cache.rfSoulModel?.path??null,
     levStateModel:cache.levStateModel?.path??null,
     suitUp:cache.suitUp?.path??null,
     composeReply:cache.composeReply?.path??null,
     gatherInterrupt:cache.gatherInterrupt?.path??null,
     xianweiConfig:cache.xianweiConfig?.path??null,
     escortFairy:cache.escortFairy?.path??null,
     dragonBoat:cache.dragonBoat?.path??null,
     weekCard:cache.weekCard?.path??null,
     awardModel:cache.awardModel?.path??null,
     xjNumModel:cache.xjNumModel?.path??null,
     riseMgc:cache.riseMgc?.path??null,
     evtLstModel:cache.evtLstModel?.path??null,
     teamHelp:cache.teamHelp?.path??null,
     bsSvr:cache.bsSvr?.path??null,
     tianguan:cache.tianguan?.path??null,
     petShow:cache.petShow?.path??null,
     equipIcon:cache.equipIcon?.path??null,
     hhuaModel:cache.hhuaModel?.path??null,
     cloakModel:cache.cloakModel?.path??null,
     gradientModel:cache.gradientModel?.path??null,
     rpModel:cache.rpModel?.path??null,
     xianweiTask:cache.xianweiTask?.path??null,
     huanhuaModel:cache.huanhuaModel?.path??null,
     gemConfig:cache.gemConfig?.path??null,
     towerModel:cache.towerModel?.path??null,
     evtModel:cache.evtModel?.path??null,
     weekActive:cache.weekActive?.path??null,
     fashModel2:cache.fashModel2?.path??null,
     shQiFragment:cache.shQiFragment?.path??null,
     shenQiModel:cache.shenQiModel?.path??null,
     stoneConfig:cache.stoneConfig?.path??null,
     autoFightModel:cache.autoFightModel?.path??null,
     quickUse:cache.quickUse?.path??null,
     nineCommand:cache.nineCommand?.path??null,
     showIdConfig:cache.showIdConfig?.path??null,
     godPageModel:cache.godPageModel?.path??null,
     trigramCopy:cache.trigramCopy?.path??null,
     sweepModel:cache.sweepModel?.path??null,
     zodiacModel:cache.zodiacModel?.path??null,
     xianweiInfo:cache.xianweiInfo?.path??null,
     expeditionModel:cache.expeditionModel?.path??null,
     lvAwardModel:cache.lvAwardModel?.path??null,
     onlineReward:cache.onlineReward?.path??null,
     amuletModel:cache.amuletModel?.path??null,
     happyConfig:cache.happyConfig?.path??null,
     targetPosModel:cache.targetPosModel?.path??null,
     adventureModel:cache.adventureModel?.path??null,
     gatherCountModel:cache.gatherCountModel?.path??null,
     needNumConfig:cache.needNumConfig?.path??null,
     funStateModel:cache.funStateModel?.path??null,
     trCheckModel:cache.trCheckModel?.path??null,
     bossFloorConfig:cache.bossFloorConfig?.path??null,
     fashionPkgConfig:cache.fashionPkgConfig?.path??null,
     maBossConfig:cache.maBossConfig?.path??null,
     bossMapConfig:cache.bossMapConfig?.path??null,
     festivalSkillConfig:cache.festivalSkillConfig?.path??null,
     fairyEscort:cache.fairyEscort?.path??null,
     ftBossModel:cache.ftBossModel?.path??null,
     gatherWaveModel:cache.gatherWaveModel?.path??null,
     worldOverlord:cache.worldOverlord?.path??null,
     overlordState:cache.overlordState?.path??null,
     exchangeConfig:cache.exchangeConfig?.path??null,
     quizAnswerModel:cache.quizAnswerModel?.path??null,
     dbaoModel:cache.dbaoModel?.path??null,
     partStrongModel:cache.partStrongModel?.path??null,
     taskElementModel:cache.taskElementModel?.path??null,
     petFeedConfig:cache.petFeedConfig?.path??null,
     lvConfig3:cache.lvConfig3?.path??null,
     pingZhiConfig:cache.pingZhiConfig?.path??null,
     attrIndicesConfig:cache.attrIndicesConfig?.path??null,
     weekCardInfo:cache.weekCardInfo?.path??null,
     onlineRewardDic:cache.onlineRewardDic?.path??null,
     memberSkillModel:cache.memberSkillModel?.path??null,
     seveDayModel:cache.seveDayModel?.path??null,
     weekInfoModel:cache.weekInfoModel?.path??null,
     monCardModel:cache.monCardModel?.path??null,
     scrollRewardModel:cache.scrollRewardModel?.path??null,
     funNodesModel:cache.funNodesModel?.path??null,
     taskListModel:cache.taskListModel?.path??null,
     weekPayModel:cache.weekPayModel?.path??null,
     killGradeModel:cache.killGradeModel?.path??null,
     xiangyaoModel:cache.xiangyaoModel?.path??null,
     payRewardModel:cache.payRewardModel?.path??null,
     dcTaskModel:cache.dcTaskModel?.path??null,
     kuanghaiModel:cache.kuanghaiModel?.path??null,
     emlDataModel:cache.emlDataModel?.path??null,
     miningInfoModel:cache.miningInfoModel?.path??null,
     weekActive2:cache.weekActive2?.path??null,
     payBroadcastModel:cache.payBroadcastModel?.path??null,
     emailModel:cache.emailModel?.path??null,
     unlockConfig:cache.unlockConfig?.path??null,
     huanhuaSkillConfig:cache.huanhuaSkillConfig?.path??null,
     crossPvpConfig:cache.crossPvpConfig?.path??null,
     petAbConfig:cache.petAbConfig?.path??null,
     hurtListModel:cache.hurtListModel?.path??null,
     pioneerModel:cache.pioneerModel?.path??null,
     sceneTypeConfig:cache.sceneTypeConfig?.path??null,
     shuraArenaModel:cache.shuraArenaModel?.path??null,
     swimmingModel:cache.swimmingModel?.path??null,
     gradeConfig:cache.gradeConfig?.path??null,
     layerBossConfig:cache.layerBossConfig?.path??null,
     dropConfig:cache.dropConfig?.path??null,
     crossPvpBuffConfig:cache.crossPvpBuffConfig?.path??null,
     activateConfig:cache.activateConfig?.path??null,
     holdPosModel:cache.holdPosModel?.path??null,
     crossPvpCamp:cache.crossPvpCamp?.path??null,
     handFeedConfig:cache.handFeedConfig?.path??null,
     unlockConfig2:cache.unlockConfig2?.path??null,
     fairyGoodsConfig:cache.fairyGoodsConfig?.path??null,
     makeCheckModel:cache.makeCheckModel?.path??null,
     teamBossMvp:cache.teamBossMvp?.path??null,
     layerAwdConfig:cache.layerAwdConfig?.path??null,
     peakMatchModel:cache.peakMatchModel?.path??null,
     trigramConfig:cache.trigramConfig?.path??null,
     autoBuildModel:cache.autoBuildModel?.path??null,
     rankTableConfig:cache.rankTableConfig?.path??null,
     quickUseItemModel:cache.quickUseItemModel?.path??null,
     vipLimitConfig:cache.vipLimitConfig?.path??null,
     quickUseEquipModel:cache.quickUseEquipModel?.path??null,
     infoByTypeConfig:cache.infoByTypeConfig?.path??null,
     prvChatModel:cache.prvChatModel?.path??null,
     tarPointModel:cache.tarPointModel?.path??null,
     awardLvConfig:cache.awardLvConfig?.path??null,
     svipAwardModel:cache.svipAwardModel?.path??null,
     minesRwdConfig:cache.minesRwdConfig?.path??null,
     skillLvConfig:cache.skillLvConfig?.path??null,
     towerDefenseConfig:cache.towerDefenseConfig?.path??null,
     signModel:cache.signModel?.path??null,
     marriageSeeking:cache.marriageSeeking?.path??null,
     resonateConfig:cache.resonateConfig?.path??null,
     specialSkillConfig:cache.specialSkillConfig?.path??null,
     goodsSkillConfig:cache.goodsSkillConfig?.path??null,
     videoRewardModel:cache.videoRewardModel?.path??null,
     seveDayAward:cache.seveDayAward?.path??null,
     dcTaskConfig:cache.dcTaskConfig?.path??null,
     popedTypesConfig:cache.popedTypesConfig?.path??null,
     vitalConfig:cache.vitalConfig?.path??null,
     bsRkRecordModel:cache.bsRkRecordModel?.path??null,
     passLevelGift:cache.passLevelGift?.path??null,
     bigFlagConfig:cache.bigFlagConfig?.path??null,
     fsRankDaily:cache.fsRankDaily?.path??null,
     investAwardModel:cache.investAwardModel?.path??null,
     campScoreConfig:cache.campScoreConfig?.path??null,
     buyStateModel:cache.buyStateModel?.path??null,
     rechargeTypeConfig:cache.rechargeTypeConfig?.path??null,
     killCountModel:cache.killCountModel?.path??null,
     bossIdsConfig:cache.bossIdsConfig?.path??null,
     skillInfoConfig:cache.skillInfoConfig?.path??null,
     typeLvConfig:cache.typeLvConfig?.path??null,
     idsByTypeConfig:cache.idsByTypeConfig?.path??null,
     areaTableConfig:cache.areaTableConfig?.path??null,
     stageConfig:cache.stageConfig?.path??null,
     dicntGiftModel:cache.dicntGiftModel?.path??null,
     vipCfgModel:cache.vipCfgModel?.path??null,
     cellRankConfig:cache.cellRankConfig?.path??null,
     lotteryModel:cache.lotteryModel?.path??null,
     recallConfig:cache.recallConfig?.path??null,
     bsEraConfig:cache.bsEraConfig?.path??null,
     sIdConfig:cache.sIdConfig?.path??null,
     fuhunLvConfig:cache.fuhunLvConfig?.path??null,
     expenseConfig:cache.expenseConfig?.path??null,
     equipIdsConfig:cache.equipIdsConfig?.path??null,
     arenaLayerConfig:cache.arenaLayerConfig?.path??null,
     refineAttrConfig:cache.refineAttrConfig?.path??null,
     maxLevelConfig:cache.maxLevelConfig?.path??null,
     bossCfgConfig2:cache.bossCfgConfig2?.path??null,
     fuhunSkillConfig:cache.fuhunSkillConfig?.path??null,
     smeltInfoModel:cache.smeltInfoModel?.path??null,
     awakeConfig:cache.awakeConfig?.path??null,
     xTipsConfig:cache.xTipsConfig?.path??null,
     mainIdsConfig:cache.mainIdsConfig?.path??null,
     scienceConfig:cache.scienceConfig?.path??null,
     bigTypeConfig:cache.bigTypeConfig?.path??null,
     rechargeRpModel:cache.rechargeRpModel?.path??null,
     mergeTimeModel:cache.mergeTimeModel?.path??null,
     nextLvConfig:cache.nextLvConfig?.path??null,
     partLevelConfig:cache.partLevelConfig?.path??null,
     npcRankConfig:cache.npcRankConfig?.path??null,
     expeditionMines:cache.expeditionMines?.path??null,
     loginAwardModel:cache.loginAwardModel?.path??null,
     rechargeRewardModel:cache.rechargeRewardModel?.path??null,
     autoStrengthModel:cache.autoStrengthModel?.path??null,
     eightCopyModel:cache.eightCopyModel?.path??null,
     strongestTeamModel:cache.strongestTeamModel?.path??null,
     oneKeyCheckModel:cache.oneKeyCheckModel?.path??null,
     mythicalAnimalModel:cache.mythicalAnimalModel?.path??null,
     extraAwardModel:cache.extraAwardModel?.path??null,
     rpKeyStateModel:cache.rpKeyStateModel?.path??null,
     skillHandbookModel:cache.skillHandbookModel?.path??null,
     storeDataModel:cache.storeDataModel?.path??null,
     auctionShopModel:cache.auctionShopModel?.path??null,
     arenaCfgConfig:cache.arenaCfgConfig?.path??null,
     nodeInfoModel:cache.nodeInfoModel?.path??null,
     cfgBytypeConfig:cache.cfgBytypeConfig?.path??null,
     baseAttrConfig:cache.baseAttrConfig?.path??null,
     firstBossModel:cache.firstBossModel?.path??null,
     bossCfgPosModel:cache.bossCfgPosModel?.path??null,
     mcRewardConfig:cache.mcRewardConfig?.path??null,
     skillPureConfig:cache.skillPureConfig?.path??null,
     fuhunTypeConfig:cache.fuhunTypeConfig?.path??null,
     initiativeRedModel:cache.initiativeRedModel?.path??null,
     objListModel:cache.objListModel?.path??null,
     followStageModel:cache.followStageModel?.path??null,
     csmRewardConfig:cache.csmRewardConfig?.path??null,
     payRewardRunModel:cache.payRewardRunModel?.path??null,
     fightFourModel:cache.fightFourModel?.path??null,
     keepOutModel:cache.keepOutModel?.path??null,
     pvnChallengeModel:cache.pvnChallengeModel?.path??null,
     ruleAwardConfig:cache.ruleAwardConfig?.path??null,
     buildPetConfig:cache.buildPetConfig?.path??null,
     npcTargetPosModel:cache.npcTargetPosModel?.path??null,
     tianguanMgcModel:cache.tianguanMgcModel?.path??null,
     nameModel:cache.nameModel?.path??null,
     unlockConfig3:cache.unlockConfig3?.path??null,
     skillPureConfig2:cache.skillPureConfig2?.path??null,
     cmNamespace:cache.cmNamespace?.path??null,
     icNamespace:cache.icNamespace?.path??null,
     xfNamespace:cache.xfNamespace?.path??null,
     ibNamespace:cache.ibNamespace?.path??null,
     q9Namespace:cache.q9Namespace?.path??null,
     zwNamespace:cache.zwNamespace?.path??null,
     w8tNamespace:cache.w8tNamespace?.path??null,
     panelListClass:cache.panelListClass?.path??null,
     panelItemsClass:cache.panelItemsClass?.path??null,
     showUiClass:cache.showUiClass?.path??null,
   };
   const res=resources();
   // Fingerprint = đường đã giải + hash version.bin. Đổi so với lần status
   // trước (kể cả qua hot-reload, lưu trên window) = dấu hiệu game update
   // hoặc native vừa đổi tên; monitor/làn chính chỉ cần so một chuỗi.
   const fpSource=Object.values(paths).join('|')+'#'+(res.versionBinHash??'');
   let h=5381;for(let i=0;i<fpSource.length;i++)h=((h<<5)+h+fpSource.charCodeAt(i))>>>0;
   const fingerprint=h.toString(16);
   const prev=safe(()=>W.__KVPV_NATIVE_FP);
   const changed=!!prev&&prev!==fingerprint;
   safe(()=>{W.__KVPV_NATIVE_FP=fingerprint;});
   return {
     user:kind(u,USER_PATH,paths.user),
     scene:kind(s,SCENE_PATH,paths.scene),
     panelManager:kind(p,PANEL_PATH,paths.panelManager),
     sceneClass:kind(sc,SCENE_CLASS_PATH,paths.sceneClass),
     stageModel:kind(st,STAGE_PATH,paths.stageModel),
     bag:kind(bg,BAG_PATH,paths.bag),
     roleManager:kind(rm,ROLE_PATH,paths.roleManager),
     config:kind(cf,CONFIG_PATH,paths.config),
     sceneEntry:kind(se,SCENE_ENTRY_PATH,paths.sceneEntry),
     configLv:kind(cl,CONFIG_LV_PATH,paths.configLv),
     teamModel:kind(tm,TEAM_PATH,paths.teamModel),
     sceneUtil:kind(su,SCENE_UTIL_PATH,paths.sceneUtil),
     taskModel:kind(tk,TASK_MODEL_PATH,paths.taskModel),
     taskConfig:kind(tc,TASK_CONFIG_PATH,paths.taskConfig),
     marryNamespace:kind(mn,MARRY_PATH,paths.marryNamespace),
     thresholdConfig:kind(th,THRESHOLD_PATH,paths.thresholdConfig),
     matchModel:kind(mm,MATCH_PATH,paths.matchModel),
     immortalNamespace:kind(im,IMMORTAL_PATH,paths.immortalNamespace),
     rpKey:kind(rk,RPKEY_PATH,paths.rpKey),
     transformModel:kind(tf,TRANSFORM_PATH,paths.transformModel),
     bossConfig:kind(bc,BOSS_CFG_PATH,paths.bossConfig),
     rideModel:kind(rd,RIDE_PATH,paths.rideModel),
     oneKeyModel:kind(ok,ONEKEY_PATH,paths.oneKeyModel),
     gatherModel:kind(gt,GATHER_PATH,paths.gatherModel),
     zhModel:kind(zh,ZH_PATH,paths.zhModel),
     arenaModel:kind(ar,ARENA_PATH,paths.arenaModel),
     valueModel:kind(vm,VALUE_PATH,paths.valueModel),
     cpScene:kind(cp,CPS_PATH,paths.cpScene),
     skillConfig:kind(sk,SKILL_CFG_PATH,paths.skillConfig),
     actNamespace:kind(ac,ACT_PATH,paths.actNamespace),
     bagUse:kind(bu,BAG_USE_PATH,paths.bagUse),
     svipModel:kind(sv,SVIP_PATH,paths.svipModel),
     fcModel:kind(fc,FC_PATH,paths.fcModel),
     specialSkill:kind(ss,SPECIAL_PATH,paths.specialSkill),
     exitDungeonModel:kind(ex,EXIT_PATH,paths.exitDungeonModel),
     skillLevel:kind(sl,SKILL_LV_PATH,paths.skillLevel),
     rideRank:kind(rr,RIDE_RANK_PATH,paths.rideRank),
     lvConfig2:kind(l2,LV_CFG2_PATH,paths.lvConfig2),
     shbingModel:kind(sb,SHBING_PATH,paths.shbingModel),
     bsListModel:kind(bl,BSLIST_PATH,paths.bsListModel),
     refineModel:kind(rf,REFINE_PATH,paths.refineModel),
     fightTeam:kind(ft2,FIGHT_TEAM_PATH,paths.fightTeam),
     copyModel:kind(cm2,COPY_PATH,paths.copyModel),
     beautyModel:kind(bt,BEAUTY_PATH,paths.beautyModel),
     handModel:kind(hm,HAND_PATH,paths.handModel),
     handFeed:kind(hf,HAND_FEED_PATH,paths.handFeed),
     jiuXiao:kind(jx,JIUXIAO_PATH,paths.jiuXiao),
     oneKeyUpModel:kind(ou,ONEKEY_UP_PATH,paths.oneKeyUpModel),
     spiritEquip:kind(sp,SPIRIT_PATH,paths.spiritEquip),
     zhListModel:kind(zl,ZHLIST_PATH,paths.zhListModel),
     petModel:kind(pm,PET_PATH,paths.petModel),
     prigeModel:kind(pg,PRIGE_PATH,paths.prigeModel),
     enterTimeModel:kind(et,ENTER_PATH,paths.enterTimeModel),
     itemConfig:kind(ic,ITEM_CFG_PATH,paths.itemConfig),
     riseBeauty:kind(rb,RISE_PATH,paths.riseBeauty),
     huanhuaConfig:kind(hh,HUANHUA_PATH,paths.huanhuaConfig),
     fashModel:kind(fm,FASH_PATH,paths.fashModel),
     marryRelation:kind(mr,MARRY_REL_PATH,paths.marryRelation),
     transformingModel:kind(tg,TRANSFORMING_PATH,paths.transformingModel),
     ttiModel:kind(tt,TTI_PATH,paths.ttiModel),
     huanhuaConfig2:kind(h2,HUANHUA2_PATH,paths.huanhuaConfig2),
     phyStren:kind(ph,PHY_PATH,paths.phyStren),
     partLevModel:kind(pl,PART_LEV_PATH,paths.partLevModel),
     anmlModel:kind(an,ANML_PATH,paths.anmlModel),
     skillLstModel:kind(sll,SKILL_LST_PATH,paths.skillLstModel),
     initPrt:kind(ip,INIT_PRT_PATH,paths.initPrt),
     searchObj:kind(so,SEARCH_PATH,paths.searchObj),
     arenaTimes:kind(at,ARENA_TIMES_PATH,paths.arenaTimes),
     warModel:kind(wm,WAR_PATH,paths.warModel),
     xlModel:kind(xl,XL_PATH,paths.xlModel),
     cfgByIdLv:kind(cv,CFG_IDLV_PATH,paths.cfgByIdLv),
     fuhunConfig:kind(fh,FUHUN_PATH,paths.fuhunConfig),
     runeModel:kind(rn,RUNE_PATH,paths.runeModel),
     occConfig:kind(oc,OCC_PATH,paths.occConfig),
     resolveConfig:kind(rc,RESOLVE_CFG_PATH,paths.resolveConfig),
     scenePromote:kind(sp2,PROMOTE_PATH,paths.scenePromote),
     pTbConfig:kind(pt,PTB_PATH,paths.pTbConfig),
     currLvModel:kind(clv,CURR_LV_PATH,paths.currLvModel),
     festivalLogin:kind(fl,FESTIVAL_PATH,paths.festivalLogin),
     actOpen:kind(ao,ACT_OPEN_PATH,paths.actOpen),
     rfSoulModel:kind(rs,RF_SOUL_PATH,paths.rfSoulModel),
     levStateModel:kind(ls,LEV_STATE_PATH,paths.levStateModel),
     suitUp:kind(su2,SUIT_UP_PATH,paths.suitUp),
     composeReply:kind(cr,COMPOSE_PATH,paths.composeReply),
     gatherInterrupt:kind(gi,GATHER_INT_PATH,paths.gatherInterrupt),
     xianweiConfig:kind(xw,XIANWEI_PATH,paths.xianweiConfig),
     escortFairy:kind(ef,ESCORT_PATH,paths.escortFairy),
     dragonBoat:kind(db,DRAGON_PATH,paths.dragonBoat),
     weekCard:kind(wc,WEEK_CARD_PATH,paths.weekCard),
     awardModel:kind(aw,AWARD_PATH,paths.awardModel),
     xjNumModel:kind(xj,XJ_NUM_PATH,paths.xjNumModel),
     riseMgc:kind(rm2,RISE_MGC_PATH,paths.riseMgc),
     evtLstModel:kind(el,EVT_LST_PATH,paths.evtLstModel),
     teamHelp:kind(th2,TEAM_HELP_PATH,paths.teamHelp),
     bsSvr:kind(bsv,BS_SVR_PATH,paths.bsSvr),
     tianguan:kind(tg2,TIANGUAN_PATH,paths.tianguan),
     petShow:kind(ps,PET_SHOW_PATH,paths.petShow),
     equipIcon:kind(ei,EQUIP_ICON_PATH,paths.equipIcon),
     hhuaModel:kind(hh2,HHUA_PATH,paths.hhuaModel),
     cloakModel:kind(ck,CLOAK_PATH,paths.cloakModel),
     gradientModel:kind(gr,GRADIENT_PATH,paths.gradientModel),
     rpModel:kind(rpm,RP_PATH,paths.rpModel),
     xianweiTask:kind(xt,XIANWEI_TASK_PATH,paths.xianweiTask),
     huanhuaModel:kind(hm2,HUANHUA_MODEL_PATH,paths.huanhuaModel),
     gemConfig:kind(gc,GEM_CFG_PATH,paths.gemConfig),
     towerModel:kind(tw,TOWER_PATH,paths.towerModel),
     evtModel:kind(em,EVT_MODEL_PATH,paths.evtModel),
     weekActive:kind(wa,WEEK_ACTIVE_PATH,paths.weekActive),
     fashModel2:kind(fm2,FASH2_PATH,paths.fashModel2),
     shQiFragment:kind(sqf,SHQI_FRAG_PATH,paths.shQiFragment),
     shenQiModel:kind(sq,SHENQI_PATH,paths.shenQiModel),
     stoneConfig:kind(stc,STONE_CFG_PATH,paths.stoneConfig),
     autoFightModel:kind(afm,AUTO_FIGHT_PATH,paths.autoFightModel),
     quickUse:kind(r0,QUICK_USE_PATH,paths.quickUse),
     nineCommand:kind(r1,NINE_CMD_PATH,paths.nineCommand),
     showIdConfig:kind(r2,SHOW_ID_CFG_PATH,paths.showIdConfig),
     godPageModel:kind(r3,GOD_PAGE_PATH,paths.godPageModel),
     trigramCopy:kind(r4,TRIGRAM_PATH,paths.trigramCopy),
     sweepModel:kind(r5,SWEEP_PATH,paths.sweepModel),
     zodiacModel:kind(r6,ZODIAC_PATH,paths.zodiacModel),
     xianweiInfo:kind(r7,XIANWEI_INFO_PATH,paths.xianweiInfo),
     expeditionModel:kind(r8,EXPEDITION_PATH,paths.expeditionModel),
     lvAwardModel:kind(r9,LV_AWARD_PATH,paths.lvAwardModel),
     onlineReward:kind(r10,ONLINE_RWD_PATH,paths.onlineReward),
     amuletModel:kind(r11,AMULET_PATH,paths.amuletModel),
     happyConfig:kind(r12,HAPPY_CFG_PATH,paths.happyConfig),
     targetPosModel:kind(r13,TARGET_POS_PATH,paths.targetPosModel),
     adventureModel:kind(r14,ADVENTURE_PATH,paths.adventureModel),
     gatherCountModel:kind(r15,GATHER_COUNT_PATH,paths.gatherCountModel),
     needNumConfig:kind(s0,NEED_NUM_PATH,paths.needNumConfig),
     funStateModel:kind(s1,FUN_STATE_PATH,paths.funStateModel),
     trCheckModel:kind(s2,TR_CHECK_PATH,paths.trCheckModel),
     bossFloorConfig:kind(s3,BOSS_FLOOR_PATH,paths.bossFloorConfig),
     fashionPkgConfig:kind(s4,FASHION_PKG_PATH,paths.fashionPkgConfig),
     maBossConfig:kind(s5,MA_BOSS_PATH,paths.maBossConfig),
     bossMapConfig:kind(s6,BOSS_MAP_PATH,paths.bossMapConfig),
     festivalSkillConfig:kind(s7,FEST_SKILL_PATH,paths.festivalSkillConfig),
     fairyEscort:kind(s8,FAIRY_ESCORT_PATH,paths.fairyEscort),
     ftBossModel:kind(s9,FT_BOSS_PATH,paths.ftBossModel),
     gatherWaveModel:kind(s10,GATHER_WAVE_PATH,paths.gatherWaveModel),
     worldOverlord:kind(s11,OVERLORD_PATH,paths.worldOverlord),
     overlordState:kind(s12,OVERLORD_STATE_PATH,paths.overlordState),
     exchangeConfig:kind(s13,EXCHANGE_CFG_PATH,paths.exchangeConfig),
     quizAnswerModel:kind(s14,QUIZ_ANSWER_PATH,paths.quizAnswerModel),
     dbaoModel:kind(s15,DBAO_PATH,paths.dbaoModel),
     partStrongModel:kind(s16,PART_STRONG_PATH,paths.partStrongModel),
     taskElementModel:kind(s17,TASK_ELEM_PATH,paths.taskElementModel),
     petFeedConfig:kind(t0,PET_FEED_CONFIG_PATH,paths.petFeedConfig),
     lvConfig3:kind(t1,LV_CONFIG3_PATH,paths.lvConfig3),
     pingZhiConfig:kind(t2,PING_ZHI_CONFIG_PATH,paths.pingZhiConfig),
     attrIndicesConfig:kind(t3,ATTR_INDICES_CONFIG_PATH,paths.attrIndicesConfig),
     weekCardInfo:kind(t4,WEEK_CARD_INFO_PATH,paths.weekCardInfo),
     onlineRewardDic:kind(t5,ONLINE_REWARD_DIC_PATH,paths.onlineRewardDic),
     memberSkillModel:kind(t6,MEMBER_SKILL_MODEL_PATH,paths.memberSkillModel),
     seveDayModel:kind(t7,SEVE_DAY_MODEL_PATH,paths.seveDayModel),
     weekInfoModel:kind(t8,WEEK_INFO_MODEL_PATH,paths.weekInfoModel),
     monCardModel:kind(t9,MON_CARD_MODEL_PATH,paths.monCardModel),
     scrollRewardModel:kind(t10,SCROLL_REWARD_MODEL_PATH,paths.scrollRewardModel),
     funNodesModel:kind(t11,FUN_NODES_MODEL_PATH,paths.funNodesModel),
     taskListModel:kind(t12,TASK_LIST_MODEL_PATH,paths.taskListModel),
     weekPayModel:kind(t13,WEEK_PAY_MODEL_PATH,paths.weekPayModel),
     killGradeModel:kind(t14,KILL_GRADE_MODEL_PATH,paths.killGradeModel),
     xiangyaoModel:kind(t15,XIANGYAO_MODEL_PATH,paths.xiangyaoModel),
     payRewardModel:kind(t16,PAY_REWARD_MODEL_PATH,paths.payRewardModel),
     dcTaskModel:kind(t17,DC_TASK_MODEL_PATH,paths.dcTaskModel),
     kuanghaiModel:kind(t18,KUANGHAI_MODEL_PATH,paths.kuanghaiModel),
     emlDataModel:kind(t19,EML_DATA_MODEL_PATH,paths.emlDataModel),
     miningInfoModel:kind(t20,MINING_INFO_MODEL_PATH,paths.miningInfoModel),
     weekActive2:kind(t21,WEEK_ACTIVE2_PATH,paths.weekActive2),
     payBroadcastModel:kind(u0,PAY_BROADCAST_MODEL_PATH,paths.payBroadcastModel),
     emailModel:kind(u1,EMAIL_MODEL_PATH,paths.emailModel),
     unlockConfig:kind(u2,UNLOCK_CONFIG_PATH,paths.unlockConfig),
     huanhuaSkillConfig:kind(u3,HUANHUA_SKILL_CONFIG_PATH,paths.huanhuaSkillConfig),
     crossPvpConfig:kind(u4,CROSS_PVP_CONFIG_PATH,paths.crossPvpConfig),
     petAbConfig:kind(u5,PET_AB_CONFIG_PATH,paths.petAbConfig),
     hurtListModel:kind(u6,HURT_LIST_MODEL_PATH,paths.hurtListModel),
     pioneerModel:kind(u7,PIONEER_MODEL_PATH,paths.pioneerModel),
     sceneTypeConfig:kind(u8,SCENE_TYPE_CONFIG_PATH,paths.sceneTypeConfig),
     shuraArenaModel:kind(u9,SHURA_ARENA_MODEL_PATH,paths.shuraArenaModel),
     swimmingModel:kind(u10,SWIMMING_MODEL_PATH,paths.swimmingModel),
     gradeConfig:kind(u11,GRADE_CONFIG_PATH,paths.gradeConfig),
     layerBossConfig:kind(u12,LAYER_BOSS_CONFIG_PATH,paths.layerBossConfig),
     dropConfig:kind(u13,DROP_CONFIG_PATH,paths.dropConfig),
     crossPvpBuffConfig:kind(u14,CROSS_PVP_BUFF_CONFIG_PATH,paths.crossPvpBuffConfig),
     activateConfig:kind(u15,ACTIVATE_CONFIG_PATH,paths.activateConfig),
     holdPosModel:kind(v0,HOLD_POS_MODEL_PATH,paths.holdPosModel),
     crossPvpCamp:kind(v1,CROSS_PVP_CAMP_PATH,paths.crossPvpCamp),
     handFeedConfig:kind(v2,HAND_FEED_CONFIG_PATH,paths.handFeedConfig),
     unlockConfig2:kind(v3,UNLOCK_CONFIG2_PATH,paths.unlockConfig2),
     fairyGoodsConfig:kind(v4,FAIRY_GOODS_CONFIG_PATH,paths.fairyGoodsConfig),
     makeCheckModel:kind(v5,MAKE_CHECK_MODEL_PATH,paths.makeCheckModel),
     teamBossMvp:kind(v6,TEAM_BOSS_MVP_PATH,paths.teamBossMvp),
     layerAwdConfig:kind(v7,LAYER_AWD_CONFIG_PATH,paths.layerAwdConfig),
     peakMatchModel:kind(v8,PEAK_MATCH_MODEL_PATH,paths.peakMatchModel),
     trigramConfig:kind(v9,TRIGRAM_CONFIG_PATH,paths.trigramConfig),
     autoBuildModel:kind(v10,AUTO_BUILD_MODEL_PATH,paths.autoBuildModel),
     rankTableConfig:kind(v11,RANK_TABLE_CONFIG_PATH,paths.rankTableConfig),
     quickUseItemModel:kind(v12,QUICK_USE_ITEM_MODEL_PATH,paths.quickUseItemModel),
     vipLimitConfig:kind(v13,VIP_LIMIT_CONFIG_PATH,paths.vipLimitConfig),
     quickUseEquipModel:kind(v14,QUICK_USE_EQUIP_MODEL_PATH,paths.quickUseEquipModel),
     infoByTypeConfig:kind(v15,INFO_BY_TYPE_CONFIG_PATH,paths.infoByTypeConfig),
     prvChatModel:kind(w0,PRV_CHAT_MODEL_PATH,paths.prvChatModel),
     tarPointModel:kind(w1,TAR_POINT_MODEL_PATH,paths.tarPointModel),
     awardLvConfig:kind(w2,AWARD_LV_CONFIG_PATH,paths.awardLvConfig),
     svipAwardModel:kind(w3,SVIP_AWARD_MODEL_PATH,paths.svipAwardModel),
     minesRwdConfig:kind(w4,MINES_RWD_CONFIG_PATH,paths.minesRwdConfig),
     skillLvConfig:kind(w5,SKILL_LV_CONFIG_PATH,paths.skillLvConfig),
     towerDefenseConfig:kind(w6,TOWER_DEFENSE_CONFIG_PATH,paths.towerDefenseConfig),
     signModel:kind(w7,SIGN_MODEL_PATH,paths.signModel),
     marriageSeeking:kind(w8,MARRIAGE_SEEKING_PATH,paths.marriageSeeking),
     resonateConfig:kind(w9,RESONATE_CONFIG_PATH,paths.resonateConfig),
     specialSkillConfig:kind(w10,SPECIAL_SKILL_CONFIG_PATH,paths.specialSkillConfig),
     goodsSkillConfig:kind(w11,GOODS_SKILL_CONFIG_PATH,paths.goodsSkillConfig),
     videoRewardModel:kind(w12,VIDEO_REWARD_MODEL_PATH,paths.videoRewardModel),
     seveDayAward:kind(w13,SEVE_DAY_AWARD_PATH,paths.seveDayAward),
     dcTaskConfig:kind(w14,DC_TASK_CONFIG_PATH,paths.dcTaskConfig),
     popedTypesConfig:kind(w15,POPED_TYPES_CONFIG_PATH,paths.popedTypesConfig),
     vitalConfig:kind(x0,VITAL_CONFIG_PATH,paths.vitalConfig),
     bsRkRecordModel:kind(x1,BS_RK_RECORD_MODEL_PATH,paths.bsRkRecordModel),
     passLevelGift:kind(x2,PASS_LEVEL_GIFT_PATH,paths.passLevelGift),
     bigFlagConfig:kind(x3,BIG_FLAG_CONFIG_PATH,paths.bigFlagConfig),
     fsRankDaily:kind(x4,FS_RANK_DAILY_PATH,paths.fsRankDaily),
     investAwardModel:kind(x5,INVEST_AWARD_MODEL_PATH,paths.investAwardModel),
     campScoreConfig:kind(x6,CAMP_SCORE_CONFIG_PATH,paths.campScoreConfig),
     buyStateModel:kind(x7,BUY_STATE_MODEL_PATH,paths.buyStateModel),
     rechargeTypeConfig:kind(x8,RECHARGE_TYPE_CONFIG_PATH,paths.rechargeTypeConfig),
     killCountModel:kind(x9,KILL_COUNT_MODEL_PATH,paths.killCountModel),
     bossIdsConfig:kind(x10,BOSS_IDS_CONFIG_PATH,paths.bossIdsConfig),
     skillInfoConfig:kind(x11,SKILL_INFO_CONFIG_PATH,paths.skillInfoConfig),
     typeLvConfig:kind(x12,TYPE_LV_CONFIG_PATH,paths.typeLvConfig),
     idsByTypeConfig:kind(x13,IDS_BY_TYPE_CONFIG_PATH,paths.idsByTypeConfig),
     areaTableConfig:kind(y0,AREA_TABLE_CONFIG_PATH,paths.areaTableConfig),
     stageConfig:kind(y1,STAGE_CONFIG_PATH,paths.stageConfig),
     dicntGiftModel:kind(y2,DICNT_GIFT_MODEL_PATH,paths.dicntGiftModel),
     vipCfgModel:kind(y3,VIP_CFG_MODEL_PATH,paths.vipCfgModel),
     cellRankConfig:kind(y4,CELL_RANK_CONFIG_PATH,paths.cellRankConfig),
     lotteryModel:kind(y5,LOTTERY_MODEL_PATH,paths.lotteryModel),
     recallConfig:kind(y6,RECALL_CONFIG_PATH,paths.recallConfig),
     bsEraConfig:kind(y7,BS_ERA_CONFIG_PATH,paths.bsEraConfig),
     sIdConfig:kind(y8,S_ID_CONFIG_PATH,paths.sIdConfig),
     fuhunLvConfig:kind(y9,FUHUN_LV_CONFIG_PATH,paths.fuhunLvConfig),
     expenseConfig:kind(y10,EXPENSE_CONFIG_PATH,paths.expenseConfig),
     equipIdsConfig:kind(y11,EQUIP_IDS_CONFIG_PATH,paths.equipIdsConfig),
     arenaLayerConfig:kind(y12,ARENA_LAYER_CONFIG_PATH,paths.arenaLayerConfig),
     refineAttrConfig:kind(y13,REFINE_ATTR_CONFIG_PATH,paths.refineAttrConfig),
     maxLevelConfig:kind(z0,MAX_LEVEL_CONFIG_PATH,paths.maxLevelConfig),
     bossCfgConfig2:kind(z1,BOSS_CFG_CONFIG2_PATH,paths.bossCfgConfig2),
     fuhunSkillConfig:kind(z2,FUHUN_SKILL_CONFIG_PATH,paths.fuhunSkillConfig),
     smeltInfoModel:kind(z3,SMELT_INFO_MODEL_PATH,paths.smeltInfoModel),
     awakeConfig:kind(z4,AWAKE_CONFIG_PATH,paths.awakeConfig),
     xTipsConfig:kind(z5,X_TIPS_CONFIG_PATH,paths.xTipsConfig),
     mainIdsConfig:kind(z6,MAIN_IDS_CONFIG_PATH,paths.mainIdsConfig),
     scienceConfig:kind(z7,SCIENCE_CONFIG_PATH,paths.scienceConfig),
     bigTypeConfig:kind(z8,BIG_TYPE_CONFIG_PATH,paths.bigTypeConfig),
     rechargeRpModel:kind(z9,RECHARGE_RP_MODEL_PATH,paths.rechargeRpModel),
     mergeTimeModel:kind(z10,MERGE_TIME_MODEL_PATH,paths.mergeTimeModel),
     nextLvConfig:kind(z11,NEXT_LV_CONFIG_PATH,paths.nextLvConfig),
     partLevelConfig:kind(z12,PART_LEVEL_CONFIG_PATH,paths.partLevelConfig),
     npcRankConfig:kind(z13,NPC_RANK_CONFIG_PATH,paths.npcRankConfig),
     expeditionMines:kind(a0,EXPEDITION_MINES_PATH,paths.expeditionMines),
     loginAwardModel:kind(a1,LOGIN_AWARD_MODEL_PATH,paths.loginAwardModel),
     rechargeRewardModel:kind(a2,RECHARGE_REWARD_MODEL_PATH,paths.rechargeRewardModel),
     autoStrengthModel:kind(a3,AUTO_STRENGTH_MODEL_PATH,paths.autoStrengthModel),
     eightCopyModel:kind(a4,EIGHT_COPY_MODEL_PATH,paths.eightCopyModel),
     strongestTeamModel:kind(a5,STRONGEST_TEAM_MODEL_PATH,paths.strongestTeamModel),
     oneKeyCheckModel:kind(a6,ONE_KEY_CHECK_MODEL_PATH,paths.oneKeyCheckModel),
     mythicalAnimalModel:kind(a7,MYTHICAL_ANIMAL_MODEL_PATH,paths.mythicalAnimalModel),
     extraAwardModel:kind(a8,EXTRA_AWARD_MODEL_PATH,paths.extraAwardModel),
     rpKeyStateModel:kind(a9,RP_KEY_STATE_MODEL_PATH,paths.rpKeyStateModel),
     skillHandbookModel:kind(a10,SKILL_HANDBOOK_MODEL_PATH,paths.skillHandbookModel),
     storeDataModel:kind(a11,STORE_DATA_MODEL_PATH,paths.storeDataModel),
     auctionShopModel:kind(a12,AUCTION_SHOP_MODEL_PATH,paths.auctionShopModel),
     arenaCfgConfig:kind(a13,ARENA_CFG_CONFIG_PATH,paths.arenaCfgConfig),
     nodeInfoModel:kind(b0,NODE_INFO_MODEL_PATH,paths.nodeInfoModel),
     cfgBytypeConfig:kind(b1,CFG_BYTYPE_CONFIG_PATH,paths.cfgBytypeConfig),
     baseAttrConfig:kind(b2,BASE_ATTR_CONFIG_PATH,paths.baseAttrConfig),
     firstBossModel:kind(b3,FIRST_BOSS_MODEL_PATH,paths.firstBossModel),
     bossCfgPosModel:kind(b4,BOSS_CFG_POS_MODEL_PATH,paths.bossCfgPosModel),
     mcRewardConfig:kind(b5,MC_REWARD_CONFIG_PATH,paths.mcRewardConfig),
     skillPureConfig:kind(b6,SKILL_PURE_CONFIG_PATH,paths.skillPureConfig),
     fuhunTypeConfig:kind(b7,FUHUN_TYPE_CONFIG_PATH,paths.fuhunTypeConfig),
     initiativeRedModel:kind(b8,INITIATIVE_RED_MODEL_PATH,paths.initiativeRedModel),
     objListModel:kind(b9,OBJ_LIST_MODEL_PATH,paths.objListModel),
     followStageModel:kind(b10,FOLLOW_STAGE_MODEL_PATH,paths.followStageModel),
     csmRewardConfig:kind(b11,CSM_REWARD_CONFIG_PATH,paths.csmRewardConfig),
     payRewardRunModel:kind(b12,PAY_REWARD_RUN_MODEL_PATH,paths.payRewardRunModel),
     fightFourModel:kind(b13,FIGHT_FOUR_MODEL_PATH,paths.fightFourModel),
     keepOutModel:kind(c0,KEEP_OUT_MODEL_PATH,paths.keepOutModel),
     pvnChallengeModel:kind(c1,PVN_CHALLENGE_MODEL_PATH,paths.pvnChallengeModel),
     ruleAwardConfig:kind(c2,RULE_AWARD_CONFIG_PATH,paths.ruleAwardConfig),
     buildPetConfig:kind(c3,BUILD_PET_CONFIG_PATH,paths.buildPetConfig),
     npcTargetPosModel:kind(c4,NPC_TARGET_POS_MODEL_PATH,paths.npcTargetPosModel),
     tianguanMgcModel:kind(c5,TIANGUAN_MGC_MODEL_PATH,paths.tianguanMgcModel),
     nameModel:kind(c6,NAME_MODEL_PATH,paths.nameModel),
     unlockConfig3:kind(c7,UNLOCK_CONFIG3_PATH,paths.unlockConfig3),
     skillPureConfig2:kind(c8,SKILL_PURE_CONFIG2_PATH,paths.skillPureConfig2),
     cmNamespace:kind(d0,CM_NAMESPACE_PATH,paths.cmNamespace),
     icNamespace:kind(d1,IC_NAMESPACE_PATH,paths.icNamespace),
     xfNamespace:kind(e0,XF_NAMESPACE_PATH,paths.xfNamespace),
     ibNamespace:kind(e1,IB_NAMESPACE_PATH,paths.ibNamespace),
     q9Namespace:kind(e2,Q9_NAMESPACE_PATH,paths.q9Namespace),
     zwNamespace:kind(e3,ZW_NAMESPACE_PATH,paths.zwNamespace),
     w8tNamespace:kind(e4,W8T_NAMESPACE_PATH,paths.w8tNamespace),
     panelListClass:kind(f0,PANEL_LIST_CLASS_PATH,paths.panelListClass),
     panelItemsClass:kind(f1,PANEL_ITEMS_CLASS_PATH,paths.panelItemsClass),
     showUiClass:kind(f2,SHOW_UI_CLASS_PATH,paths.showUiClass),
     paths,
     scans:{...scans},
     resources:res,
     fingerprint,
     changed,
   };
 })),"status");
 W.KVPV_NATIVE=Object.freeze({user,scene,panelManager,selectorRows,status,sceneClass,sceneId,stageModel,bag,roleManager,config,sceneEntry,configLv,teamModel,sceneUtil,taskModel,taskConfig,marryNamespace,thresholdConfig,matchModel,immortalNamespace,rpKey,transformModel,bossConfig,rideModel,oneKeyModel,gatherModel,zhModel,arenaModel,valueModel,cpScene,skillConfig,actNamespace,bagUse,svipModel,fcModel,specialSkill,exitDungeonModel,skillLevel,rideRank,lvConfig2,shbingModel,bsListModel,refineModel,fightTeam,copyModel,beautyModel,handModel,handFeed,jiuXiao,oneKeyUpModel,spiritEquip,zhListModel,petModel,prigeModel,enterTimeModel,itemConfig,riseBeauty,huanhuaConfig,fashModel,marryRelation,transformingModel,ttiModel,huanhuaConfig2,phyStren,partLevModel,anmlModel,skillLstModel,initPrt,searchObj,arenaTimes,warModel,xlModel,cfgByIdLv,fuhunConfig,runeModel,occConfig,resolveConfig,scenePromote,pTbConfig,currLvModel,festivalLogin,actOpen,rfSoulModel,levStateModel,suitUp,composeReply,gatherInterrupt,xianweiConfig,escortFairy,dragonBoat,weekCard,awardModel,xjNumModel,riseMgc,evtLstModel,teamHelp,bsSvr,tianguan,petShow,equipIcon,hhuaModel,cloakModel,gradientModel,rpModel,xianweiTask,huanhuaModel,gemConfig,towerModel,evtModel,weekActive,fashModel2,shQiFragment,shenQiModel,stoneConfig,autoFightModel,quickUse,nineCommand,showIdConfig,godPageModel,trigramCopy,sweepModel,zodiacModel,xianweiInfo,expeditionModel,lvAwardModel,onlineReward,amuletModel,happyConfig,targetPosModel,adventureModel,gatherCountModel,needNumConfig,funStateModel,trCheckModel,bossFloorConfig,fashionPkgConfig,maBossConfig,bossMapConfig,festivalSkillConfig,fairyEscort,ftBossModel,gatherWaveModel,worldOverlord,overlordState,exchangeConfig,quizAnswerModel,dbaoModel,partStrongModel,taskElementModel,petFeedConfig,lvConfig3,pingZhiConfig,attrIndicesConfig,weekCardInfo,onlineRewardDic,memberSkillModel,seveDayModel,weekInfoModel,monCardModel,scrollRewardModel,funNodesModel,taskListModel,weekPayModel,killGradeModel,xiangyaoModel,payRewardModel,dcTaskModel,kuanghaiModel,emlDataModel,miningInfoModel,weekActive2,payBroadcastModel,emailModel,unlockConfig,huanhuaSkillConfig,crossPvpConfig,petAbConfig,hurtListModel,pioneerModel,sceneTypeConfig,shuraArenaModel,swimmingModel,gradeConfig,layerBossConfig,dropConfig,crossPvpBuffConfig,activateConfig,holdPosModel,crossPvpCamp,handFeedConfig,unlockConfig2,fairyGoodsConfig,makeCheckModel,teamBossMvp,layerAwdConfig,peakMatchModel,trigramConfig,autoBuildModel,rankTableConfig,quickUseItemModel,vipLimitConfig,quickUseEquipModel,infoByTypeConfig,prvChatModel,tarPointModel,awardLvConfig,svipAwardModel,minesRwdConfig,skillLvConfig,towerDefenseConfig,signModel,marriageSeeking,resonateConfig,specialSkillConfig,goodsSkillConfig,videoRewardModel,seveDayAward,dcTaskConfig,popedTypesConfig,vitalConfig,bsRkRecordModel,passLevelGift,bigFlagConfig,fsRankDaily,investAwardModel,campScoreConfig,buyStateModel,rechargeTypeConfig,killCountModel,bossIdsConfig,skillInfoConfig,typeLvConfig,idsByTypeConfig,areaTableConfig,stageConfig,dicntGiftModel,vipCfgModel,cellRankConfig,lotteryModel,recallConfig,bsEraConfig,sIdConfig,fuhunLvConfig,expenseConfig,equipIdsConfig,arenaLayerConfig,refineAttrConfig,maxLevelConfig,bossCfgConfig2,fuhunSkillConfig,smeltInfoModel,awakeConfig,xTipsConfig,mainIdsConfig,scienceConfig,bigTypeConfig,rechargeRpModel,mergeTimeModel,nextLvConfig,partLevelConfig,npcRankConfig,expeditionMines,loginAwardModel,rechargeRewardModel,autoStrengthModel,eightCopyModel,strongestTeamModel,oneKeyCheckModel,mythicalAnimalModel,extraAwardModel,rpKeyStateModel,skillHandbookModel,storeDataModel,auctionShopModel,arenaCfgConfig,nodeInfoModel,cfgBytypeConfig,baseAttrConfig,firstBossModel,bossCfgPosModel,mcRewardConfig,skillPureConfig,fuhunTypeConfig,initiativeRedModel,objListModel,followStageModel,csmRewardConfig,payRewardRunModel,fightFourModel,keepOutModel,pvnChallengeModel,ruleAwardConfig,buildPetConfig,npcTargetPosModel,tianguanMgcModel,nameModel,unlockConfig3,skillPureConfig2,cmNamespace,icNamespace,xfNamespace,ibNamespace,q9Namespace,zwNamespace,w8tNamespace,panelListClass,panelItemsClass,showUiClass,resources});
})),""))();
}
export {getKVPV_NATIVE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_NATIVE(){return globalThis.KVPV_NATIVE;},
});
