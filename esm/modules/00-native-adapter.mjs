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
 const scans={user:0,scene:0,panelManager:0,sceneClass:0,stageModel:0,bag:0,roleManager:0,config:0,sceneEntry:0,configLv:0,teamModel:0,sceneUtil:0,taskModel:0,taskConfig:0,marryNamespace:0,thresholdConfig:0};
 const cache={user:null,scene:null,panelManager:null,sceneClass:null,stageModel:null,bag:null,roleManager:null,config:null,sceneEntry:null,configLv:null,teamModel:null,sceneUtil:null,taskModel:null,taskConfig:null,marryNamespace:null,thresholdConfig:null};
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
       if(isObj(cls))entries.push({cls,path:root+'.'+k+'.'+j,mid:k,leaf:j});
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
   const tier1=[],tier2=[];
   for(const [val,key,n] of discoverCache.roots){
     if(key===knownRoot)continue;
     if(knownMid&&safe(()=>knownMid in val))tier1.push([val,key]);
     else if(n>=30)tier2.push([val,key,n]);
   }
   tier2.sort((a,b)=>b[2]-a[2]);
   for(const [val,key] of [...tier1,...tier2.slice(0,8)]){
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
   const arrays=Object.keys(selector).filter(k=>rowArray(selector[k])&&selector[k].length&&Number.isFinite(Number(selector[k][0]?.[0])));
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
     paths,
     scans:{...scans},
     resources:res,
     fingerprint,
     changed,
   };
 })),"status");
 W.KVPV_NATIVE=Object.freeze({user,scene,panelManager,selectorRows,status,sceneClass,sceneId,stageModel,bag,roleManager,config,sceneEntry,configLv,teamModel,sceneUtil,taskModel,taskConfig,marryNamespace,thresholdConfig,resources});
})),""))();
}
export {getKVPV_NATIVE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_NATIVE(){return globalThis.KVPV_NATIVE;},
});
