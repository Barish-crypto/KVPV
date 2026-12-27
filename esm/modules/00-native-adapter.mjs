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
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Dò native: protoScore, rootIndex, scanRoot, cache, discover
 *   2. Dự phòng + đăng ký: fallback, register, define
 *   3. Hàm đọc native (sceneId, ...)
 *   4. resources()
 *   5. peek()
 *   6. api + KVPV_NATIVE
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
 // Điểm anchor trên prototype/class, không chạm .ins (tránh khởi tạo
 // singleton hàng loạt). min cho phép dừng sớm khi phần còn lại không
 // đủ kéo điểm lên ngưỡng; ứng viên đạt ngưỡng vẫn được chấm đủ để xếp hạng.
/* ---- [1] Dò native: protoScore, rootIndex, scanRoot, cache, discover ---- */
 const protoScore=(cls,anchors,min)=>{
   if(!isObj(cls))return 0;
   const proto=safe(()=>cls.prototype);
   const hasProto=isObj(proto);
   let s=0;
   for(let i=0;i<anchors.length;i++){
     const a=anchors[i];
     if((hasProto&&a in proto)||a in cls)s++;
     else if(s+anchors.length-i-1<min)return s;
   }
   return s;
 };
 // Registry resolver: define() đăng ký kind theo thứ tự khai báo, thứ tự
 // đó là thứ tự của scans/cache, status().paths và KVPV_NATIVE.
 const scans={},cache={},defs=[];
 // Chỉ mục namespace dùng chung: nhiều resolver cùng quét _Ba/_ft/_C thì chỉ
 // đi bộ namespace một lần trong cửa sổ 2s (khớp miss-cache), các resolver
 // sau chỉ chấm anchor trên chỉ mục. Đo vòng 7: status() đầu tiên khi mọi
 // native missing trên namespace cỡ game (391 nhánh) tốn ~1,1s nếu mỗi
 // resolver tự đi bộ; chỉ mục chung cắt phần đi bộ lặp đó.
 const indexCache=new Map();
 const rootIndex=(rootObj,root)=>{
   const now=Date.now();
   const hit=indexCache.get(root);
   if(hit&&hit.rootObj===rootObj&&now-hit.at<2000)return hit.entries;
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
   indexCache.set(root,{at:now,rootObj,entries});
   return entries;
 };
 const scanRoot=(kind,rootObj,root,anchors,min,knownMid,knownLeaf,looks,vias)=>{
   scans[kind]++;
   if(!isObj(rootObj))return null;
   // Chỉ giữ tối đa 3 ứng viên điểm cao nhất (chèn ổn định: điểm bằng nhau
   // giữ thứ tự chỉ mục như sort ổn định trước đây), không sort toàn bộ.
   const top=[];
   for(const e of rootIndex(rootObj,root)){
     let score=protoScore(e.cls,anchors,min);
     if(score<min)continue;
     score+=(e.mid===knownMid?2:0)+(e.leaf&&e.leaf===knownLeaf?2:0);
     if(top.length===3&&score<=top[2].score)continue;
     const cand={cls:e.cls,path:e.path,score};
     let at=top.length;
     while(at>0&&top[at-1].score<score)at--;
     top.splice(at,0,cand);
     if(top.length>3)top.pop();
   }
   for(const c of top){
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
 const resolvePath=path=>{
   let obj=W;
   try{for(const k of path.split('.'))obj=obj?.[k];}catch(_){return null;}
   return obj;
 };
 // Mỗi kind một entry cache cố định {path,missAt} sửa tại chỗ: path đã giải
 // và mốc quét hụt loại trừ nhau như trước (remember xoá missAt, quét hụt
 // xoá path), không cấp phát object mới trên đường nóng.
 const cached=(kind,looks)=>{
   const c=cache[kind];
   if(!c.path)return null;
   const obj=resolvePath(c.path);
   if(looks(obj))return obj;
   c.path=null;
   return null;
 };
 const missFresh=kind=>!!cache[kind].missAt&&Date.now()-cache[kind].missAt<2000;
 const remember=(kind,path)=>{
   const c=cache[kind];
   if(c.path!==path){c.path=path;c.missAt=0;}
 };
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
   const now=Date.now();
   if(!discoverCache||now-discoverCache.at>=2000){
     const roots=[];
     for(const key of Object.keys(W).slice(0,3000)){
       if(key.startsWith('KVPV_'))continue;
       const val=safe(()=>W[key]);
       if(!isObj(val)||typeof val==='function'||val===W)continue;
       const n=safe(()=>Object.keys(val).length)??0;
       roots.push([val,key,n]);
     }
     discoverCache={at:now,roots};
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
   // Quét theo tier, chỉ sort tier khi tier trước đã hụt.
   for(const tier of [tier1,tier2,tier3]){
     if(tier!==tier1)tier.sort((a,b)=>b[2]-a[2]); // root thật thường nhiều key hơn decoy
     for(const [val,key] of tier.slice(0,tier===tier1?tier.length:8)){
       const found=scanRoot(kind,val,key,anchors,min,knownMid,knownLeaf,looks,vias);
       if(found)return found;
     }
   }
   return null;
 };
/* ---- [2] Dự phòng + đăng ký: fallback, register, define ---- */
 const fallback=(kind,root,anchors,min,knownMid,knownLeaf,looks,vias)=>{
   const hit=cached(kind,looks);
   if(hit)return hit;
   if(missFresh(kind))return null;
   const found=scanRoot(kind,safe(()=>W[root]),root,anchors,min,knownMid,knownLeaf,looks,vias)
     ??discover(kind,root,anchors,min,knownMid,knownLeaf,looks,vias);
   if(found){remember(kind,found.path);return found.obj;}
   const c=cache[kind];c.path=null;c.missAt=Date.now();
   return null;
 };
 const register=(kind,path,looks,resolve)=>{
   scans[kind]=0;cache[kind]={path:null,missAt:0};
   if(resolve.name!==kind)Object.defineProperty(resolve,'name',{value:kind,configurable:true});
   const def={kind,path,looks,resolve};
   defs.push(def);
   return resolve;
 };
 // Một dòng cho mỗi resolver: kind, đường chính (nối chuỗi, xem trên),
 // kiểm hình dạng, đọc đường chính, rồi root/anchor/ngưỡng/segment đã biết
 // cho quét dự phòng và vias (mặc định ins/inst). Đường chính còn đúng thì
 // trả đúng object cũ; gãy thì fallback quét anchor, cuối cùng trả primary
 // (có thể null) như hành vi cũ.
 const define=(kind,path,looks,getPrimary,root,anchors,min,mid,leaf,vias)=>
   register(kind,path,looks,()=>{
     let primary=null;
     try{primary=getPrimary();}catch(_){}
     if(looks(primary)){
       if(cache[kind].path!==path)remember(kind,path);
       return primary;
     }
     return fallback(kind,root,anchors,min,mid,leaf,looks,vias)??primary??null;
   });
 // Ba resolver gốc là đường nóng nhất (caller gọi mỗi tick) nên giữ thân
 // viết thẳng như cũ thay vì đi qua define(), rồi đăng ký vào registry.
 const user=__captureESMFunction((__esmLocal1=(()=>{
   const primary=safe(()=>W._Ba?._rJ?._O$?.ins);
   if(looksUser(primary)){remember('user',USER_PATH);return primary;}
   return fallback('user','_Ba',USER_ANCHORS,2,'_rJ','_O$',looksUser)??primary??null;
 })),"user");
 register('user',USER_PATH,looksUser,user);
 const scene=__captureESMFunction((__esmLocal2=(()=>{
   const primary=safe(()=>W._Ba?._$a?._yo?.ins);
   if(looksScene(primary)){remember('scene',SCENE_PATH);return primary;}
   return fallback('scene','_Ba',SCENE_ANCHORS,2,'_$a','_yo',looksScene)??primary??null;
 })),"scene");
 register('scene',SCENE_PATH,looksScene,scene);
 const panelManager=__captureESMFunction((__esmLocal3=(()=>{
   const candidates=[safe(()=>W._ft?._Y4n?.ins),safe(()=>W.window_WinMgr),safe(()=>W._j?.ins)];
   for(const c of candidates)if(looksPanel(c)){
     remember('panelManager',c===candidates[0]?PANEL_PATH:c===candidates[1]?'window_WinMgr':'_j.ins');
     return c;
   }
   return fallback('panelManager','_ft',PANEL_ANCHORS,3,'_Y4n',null,looksPanel)??candidates[0]??null;
 })),"panelManager");
 register('panelManager',PANEL_PATH,looksPanel,panelManager);
 const sceneClass=define('sceneClass','_C'+'._Mn'+'._Cn',v=>isObj(v)&&'currentID' in v&&'effectConfig' in v,()=>W._C?._Mn?._Cn,'_C',['currentID','effectConfig','currentType'],2,'_Mn','_Cn',['self']);
/* ---- [3] Hàm đọc native (sceneId, ...) ---- */
 const sceneId=()=>safe(()=>sceneClass()?.currentID)??null;
 const stageModel=define('stageModel','_Ba'+'._Co'+'._Mo.ins',v=>isObj(v)&&'curLv' in v&&'curWare' in v,()=>W._Ba?._Co?._Mo?.ins,'_Ba',['curLv','curWare','auto'],2,'_Co','_Mo');
 const bag=define('bag','_Ba'+'._Ic'+'._aQ.ins',v=>isObj(v)&&typeof v.getItemCountById==='function'&&(typeof v.getItemsByBagType==='function'||'isBagInited' in v),()=>W._Ba?._Ic?._aQ?.ins,'_Ba',['getItemCountById','getItemsByBagType','isBagInited'],2,'_Ic','_aQ');
 const roleManager=define('roleManager','_C'+'._Ba.instance',v=>isObj(v)&&typeof v.getRole==='function'&&typeof v.getRoles==='function',()=>W._C?._Ba?.instance,'_C',['getRole','getRoles','leaveRole'],2,'_Ba',null,['instance','ins','inst']);
 const config=define('config','_ft'+'._po.ins',v=>isObj(v)&&typeof v.getCfgById==='function'&&(typeof v.getCreId==='function'||'_gh' in v),()=>W._ft?._po?.ins,'_ft',['getCfgById','getCreId','getCfgHD'],2,'_po',null);
 const sceneEntry=define('sceneEntry','_Ba'+'._sst'+'._Cht.inst',v=>isObj(v)&&typeof v.rqEtScene==='function'&&(typeof v.swpCpy==='function'||typeof v.getCpAward==='function'),()=>safe(()=>W._Ba?._sst?._Cht?.inst)??safe(()=>W._Ba?._n1?._sst?._Cht?.inst),'_Ba',['rqEtScene','swpCpy','getCpAward'],2,'_sst','_Cht',['inst','ins']);
 const configLv=define('configLv','_ft'+'._h$.ins',v=>isObj(v)&&typeof v.getCfgByLv==='function'&&(typeof v.getSpeCfgByLv==='function'||'_gh' in v),()=>W._ft?._h$?.ins,'_ft',['getCfgByLv','getSpeCfgByLv','_gh'],2,'_h$',null);
 const teamModel=define('teamModel','_Ba'+'._cm'+'._q3t.ins',v=>isObj(v)&&typeof v.getHasTeams==='function'&&typeof v.getHasTeamByType==='function',()=>W._Ba?._cm?._q3t?.ins,'_Ba',['getHasTeams','getHasTeamByType','teamtype'],2,'_cm','_q3t');
 const sceneUtil=define('sceneUtil','_Ba'+'._$a.SceneUtil',v=>isObj(v)&&'isCommonScene' in v&&'curScene' in v,()=>W._Ba?._$a?.SceneUtil,'_Ba',['isCommonScene','curScene','isCommonSceneByType'],2,'_$a','SceneUtil',['self']);
 const taskModel=define('taskModel','_Ba'+'._zIt'+'._FIt.ins',v=>isObj(v)&&'taskInfo' in v&&'taskState' in v,()=>W._Ba?._zIt?._FIt?.ins,'_Ba',['taskInfo','taskState'],2,'_zIt','_FIt');
 const taskConfig=define('taskConfig','_ft'+'.__Z.ins',v=>isObj(v)&&typeof v.getTaskCfgById==='function'&&('originCfg' in v||typeof v.getExp==='function'),()=>W._ft?.__Z?.ins,'_ft',['getTaskCfgById','originCfg','getExp'],2,'__Z',null);
 const marryNamespace=define('marryNamespace','_Ba'+'._Yo',v=>isObj(v)&&['marryCopy','marryTask','marryRing','marryCard','marryFate'].filter(k=>k in v).length>=2,()=>W._Ba?._Yo,'_Ba',['marryCopy','marryTask','marryRing','marryCard','marryFate'],2,'_Yo',null,['self']);
 const thresholdConfig=define('thresholdConfig','_ft'+'._gY.ins',v=>isObj(v)&&typeof v.getCfgById==='function'&&typeof v.getUseSkill==='function',()=>W._ft?._gY?.ins,'_ft',['getCfgById','getUseSkill'],2,'_gY',null);
 const matchModel=define('matchModel','_Ba'+'._cm'+'._vJ.ins',v=>isObj(v)&&'autoStart' in v&&('isHaveRoom' in v||'matState' in v),()=>W._Ba?._cm?._vJ?.ins,'_Ba',['autoStart','isHaveRoom','matState'],2,'_cm','_vJ');
 const immortalNamespace=define('immortalNamespace','_Ba'+'._MT',v=>isObj(v)&&['the_secret_of_the_stars','immortalsEquipSb','immortalsEquipStar','immortalsEquip'].filter(k=>k in v).length>=2,()=>W._Ba?._MT,'_Ba',['the_secret_of_the_stars','immortalsEquipSb','immortalsEquipStar','immortalsEquip'],2,'_MT',null,['self']);
 const rpKey=define('rpKey','_Ba'+'._Xo'+'._Ko.instance',v=>isObj(v)&&typeof v.getRpKeyState==='function',()=>W._Ba?._Xo?._Ko?.instance,'_Ba',['getRpKeyState'],1,'_Xo','_Ko',['instance','ins','inst']);
 const transformModel=define('transformModel','_Ba'+'._s3'+'._ZJ.ins',v=>isObj(v)&&typeof v.getTransformingSkills==='function'&&'curShowId' in v,()=>W._Ba?._s3?._ZJ?.ins,'_Ba',['getTransformingSkills','curShowId'],2,'_s3','_ZJ');
 const bossConfig=define('bossConfig','_ft'+'._tY.ins',v=>isObj(v)&&typeof v.getCfgById==='function'&&typeof v.isBoss==='function',()=>W._ft?._tY?.ins,'_ft',['getCfgById','isBoss'],2,'_tY',null);
 const rideModel=define('rideModel','_Ba'+'._YJ'+'._WJ.ins',v=>isObj(v)&&typeof v.feed==='function'&&'huanhuaActId' in v,()=>W._Ba?._YJ?._WJ?.ins,'_Ba',['feed','huanhuaActId'],2,'_YJ','_WJ');
 const oneKeyModel=define('oneKeyModel','_Ba'+'._ZE'+'._Jgt.ins',v=>isObj(v)&&typeof v.oneKeyHandler==='function',()=>W._Ba?._ZE?._Jgt?.ins,'_Ba',['oneKeyHandler'],1,'_ZE','_Jgt');
 const gatherModel=define('gatherModel','_Ba'+'._K_t'+'._Z7t.ins',v=>isObj(v)&&'gathering' in v,()=>W._Ba?._K_t?._Z7t?.ins,'_Ba',['gathering'],1,'_K_t','_Z7t');
 const zhModel=define('zhModel','_Ba'+'._eW'+'._dEt.inst',v=>isObj(v)&&typeof v.ZhOperOneKey==='function'&&typeof v.ShOperOneKey==='function',()=>W._Ba?._eW?._dEt?.inst,'_Ba',['ZhOperOneKey','ShOperOneKey','ZhOper'],2,'_eW','_dEt',['inst','ins']);
 const arenaModel=define('arenaModel','_Ba'+'._tjt'+'._vjt.ins',v=>isObj(v)&&typeof v.challengeArena==='function'&&typeof v.getArena==='function',()=>W._Ba?._tjt?._vjt?.ins,'_Ba',['challengeArena','getArena','flushArena'],2,'_tjt','_vjt');
 const valueModel=define('valueModel','_Ba'+'._ZE'+'._Qgt.ins',v=>isObj(v)&&typeof v.getValueByPos==='function'&&'otherValue' in v,()=>W._Ba?._ZE?._Qgt?.ins,'_Ba',['getValueByPos','otherValue','vipIsOpen'],2,'_ZE','_Qgt');
 const cpScene=define('cpScene','_Ba'+'._sst'+'._ist.inst',v=>isObj(v)&&typeof v.getCpSceneStateByType==='function',()=>W._Ba?._sst?._ist?.inst,'_Ba',['getCpSceneStateByType','getBsInfoById'],1,'_sst','_ist',['inst','instance','ins']);
 const skillConfig=define('skillConfig','_ft'+'._nY.ins',v=>isObj(v)&&typeof v.getCfgBySkillIdAndLv==='function'&&typeof v.getSkillVariety==='function',()=>W._ft?._nY?.ins,'_ft',['getCfgBySkillIdAndLv','getSkillVariety','getCfgById'],2,'_nY',null);
 const actNamespace=define('actNamespace','_Ba'+'.__1',v=>isObj(v)&&['sea_login_award','tree_coin','tower_sky','act_give_rank'].filter(k=>k in v).length>=2,()=>W._Ba?.__1,'_Ba',['sea_login_award','tree_coin','tower_sky','act_give_rank'],2,'__1',null,['self']);
 const bagUse=define('bagUse','_Ba'+'._Ic'+'._oJ.instance',v=>isObj(v)&&typeof v.c2sUseBagItem==='function',()=>W._Ba?._Ic?._oJ?.instance,'_Ba',['c2sUseBagItem'],1,'_Ic','_oJ',['instance','ins','inst']);
 const svipModel=define('svipModel','_Ba'+'._ke'+'._Le.instance',v=>isObj(v)&&'curSvipLv' in v,()=>W._Ba?._ke?._Le?.instance,'_Ba',['curSvipLv'],1,'_ke','_Le',['instance','ins','inst']);
 const fcModel=define('fcModel','_Ba'+'._Do'+'._Ho.inst',v=>isObj(v)&&typeof v.getFcIsOpen==='function',()=>W._Ba?._Do?._Ho?.inst,'_Ba',['getFcIsOpen'],1,'_Do','_Ho',['inst','instance','ins']);
 const specialSkill=define('specialSkill','_Ba'+'._Jtt'+'._ant.ins',v=>isObj(v)&&'spcialSkills' in v&&'maxlv' in v,()=>W._Ba?._Jtt?._ant?.ins,'_Ba',['spcialSkills','maxlv','getCfgById'],2,'_Jtt','_ant');
 const exitDungeonModel=define('exitDungeonModel','_Ba'+'._$a'+'._Gr.ins',v=>isObj(v)&&typeof v.exitDungeon==='function',()=>W._Ba?._$a?._Gr?.ins,'_Ba',['exitDungeon'],1,'_$a','_Gr');
 const skillLevel=define('skillLevel','_Ba'+'._Jtt'+'._unt.ins',v=>isObj(v)&&typeof v.addSkillLevelOfAll==='function'&&typeof v.getActorSkillInfo==='function',()=>W._Ba?._Jtt?._unt?.ins,'_Ba',['addSkillLevelOfAll','getActorSkillInfo','addSkillLevel'],2,'_Jtt','_unt');
 const rideRank=define('rideRank','_Ba'+'._YJ'+'._bgt.ins',v=>isObj(v)&&typeof v.rankRide==='function'&&typeof v.feedRide==='function',()=>W._Ba?._YJ?._bgt?.ins,'_Ba',['rankRide','feedRide'],2,'_YJ','_bgt');
 const lvConfig2=define('lvConfig2','_ft'+'._u$.ins',v=>isObj(v)&&typeof v.getCfgByLv==='function'&&'maxLv' in v,()=>W._ft?._u$?.ins,'_ft',['getCfgByLv','maxLv'],2,'_u$',null);
 const shbingModel=define('shbingModel','_Ba'+'._M4'+'._j6t.inst',v=>isObj(v)&&'refLv' in v&&'fdShbing' in v,()=>W._Ba?._M4?._j6t?.inst,'_Ba',['refLv','fdShbing'],2,'_M4','_j6t',['inst','ins','instance']);
 const bsListModel=define('bsListModel','_Ba'+'._zLt'+'._VLt.ins',v=>isObj(v)&&typeof v.getBsList==='function',()=>W._Ba?._zLt?._VLt?.ins,'_Ba',['getBsList'],1,'_zLt','_VLt');
 const refineModel=define('refineModel','_Ba'+'._RJ'+'._R6t.ins',v=>isObj(v)&&'refineLev' in v&&typeof v.feedSb==='function',()=>W._Ba?._RJ?._R6t?.ins,'_Ba',['refineLev','feedSb'],2,'_RJ','_R6t');
 const fightTeam=define('fightTeam','_Ba'+'._a1'+'._h1.inst',v=>isObj(v)&&typeof v.hasFightTeam==='function'&&typeof v.getMyFightTeamId==='function',()=>W._Ba?._a1?._h1?.inst,'_Ba',['hasFightTeam','getMyFightTeamId'],2,'_a1','_h1',['inst','ins','instance']);
 const copyModel=define('copyModel','_Ba'+'._tQ'+'._$Y.ins',v=>isObj(v)&&'copyData' in v&&'finishLevel' in v,()=>W._Ba?._tQ?._$Y?.ins,'_Ba',['copyData','finishLevel'],2,'_tQ','_$Y');
 const beautyModel=define('beautyModel','_Ba'+'._Q9'+'._ttt.ins',v=>isObj(v)&&'taskList' in v&&'BeautyInfodirc' in v,()=>W._Ba?._Q9?._ttt?.ins,'_Ba',['taskList','BeautyInfodirc'],2,'_Q9','_ttt');
 const handModel=define('handModel','_Ba'+'._UJ'+'._XJ.ins',v=>isObj(v)&&'handInfo' in v,()=>W._Ba?._UJ?._XJ?.ins,'_Ba',['handInfo'],1,'_UJ','_XJ');
 const handFeed=define('handFeed','_Ba'+'._UJ'+'._Ujt.ins',v=>isObj(v)&&typeof v.feedHand==='function',()=>W._Ba?._UJ?._Ujt?.ins,'_Ba',['feedHand'],1,'_UJ','_Ujt');
 const jiuXiao=define('jiuXiao','_Ba'+'._Je'+'._Qe.ins',v=>isObj(v)&&typeof v.getJiuXiaoLingReward==='function',()=>W._Ba?._Je?._Qe?.ins,'_Ba',['getJiuXiaoLingReward'],1,'_Je','_Qe');
 const oneKeyUpModel=define('oneKeyUpModel','_Ba'+'._Agt'+'._qgt.ins',v=>isObj(v)&&typeof v.oneKeyUp==='function',()=>W._Ba?._Agt?._qgt?.ins,'_Ba',['oneKeyUp'],1,'_Agt','_qgt');
 const spiritEquip=define('spiritEquip','_Ba'+'._u3'+'._ern.ins',v=>isObj(v)&&typeof v.SpiritEquipOneKeySoulEatingUP==='function'&&typeof v.CallBackSpiritEquipShow==='function',()=>W._Ba?._u3?._ern?.ins,'_Ba',['SpiritEquipOneKeySoulEatingUP','CallBackSpiritEquipShow'],2,'_u3','_ern');
 const zhListModel=define('zhListModel','_Ba'+'._eW'+'._pEt.inst',v=>isObj(v)&&'zhList' in v,()=>W._Ba?._eW?._pEt?.inst,'_Ba',['zhList'],1,'_eW','_pEt',['inst','ins','instance']);
 const petModel=define('petModel','_Ba'+'._OJ'+'._VBn.inst',v=>isObj(v)&&'fdPet' in v,()=>W._Ba?._OJ?._VBn?.inst,'_Ba',['fdPet'],1,'_OJ','_VBn',['inst','ins','instance']);
 const prigeModel=define('prigeModel','_Ba'+'.__W'+'._$J.inst',v=>isObj(v)&&typeof v.getPrigeState==='function'&&'hlInfo' in v,()=>W._Ba?.__W?._$J?.inst,'_Ba',['getPrigeState','hlInfo'],2,'__W','_$J',['inst','ins','instance']);
 const enterTimeModel=define('enterTimeModel','_Ba'+'._Zpt'+'._Jpt.inst',v=>isObj(v)&&'enterTime' in v,()=>W._Ba?._Zpt?._Jpt?.inst,'_Ba',['enterTime'],1,'_Zpt','_Jpt',['inst','ins','instance']);
 const itemConfig=define('itemConfig','_ft'+'._mY.ins',v=>isObj(v)&&typeof v.getItemCfgById==='function',()=>W._ft?._mY?.ins,'_ft',['getItemCfgById'],1,'_mY',null);
 const riseBeauty=define('riseBeauty','_Ba'+'._Q9'+'._$dt.ins',v=>isObj(v)&&typeof v.RiseBeauty==='function',()=>W._Ba?._Q9?._$dt?.ins,'_Ba',['RiseBeauty'],1,'_Q9','_$dt');
 const huanhuaConfig=define('huanhuaConfig','_ft'+'._r$.ins',v=>isObj(v)&&typeof v.getShengjiCfgByLv==='function'&&typeof v.getHuanhuaCfgByIdAndLev==='function',()=>W._ft?._r$?.ins,'_ft',['getShengjiCfgByLv','getHuanhuaCfgByIdAndLev'],2,'_r$',null);
 const fashModel=define('fashModel','_Ba'+'._KJ'+'._qJ.inst',v=>isObj(v)&&'fashInfo' in v,()=>W._Ba?._KJ?._qJ?.inst,'_Ba',['fashInfo'],1,'_KJ','_qJ',['inst','ins','instance']);
 const marryRelation=define('marryRelation','_Ba'+'._Yo'+'._tdt.instance',v=>isObj(v)&&'isMarry' in v,()=>W._Ba?._Yo?._tdt?.instance,'_Ba',['isMarry'],1,'_Yo','_tdt',['instance','ins','inst']);
 const transformingModel=define('transformingModel','_Ba'+'._s3'+'._Kyt.ins',v=>isObj(v)&&'Transforming' in v,()=>W._Ba?._s3?._Kyt?.ins,'_Ba',['Transforming'],1,'_s3','_Kyt');
 const ttiModel=define('ttiModel','_Ba'+'._Xit'+'._nst.inst',v=>isObj(v)&&'joinAwardStates' in v&&'ttiScore' in v,()=>W._Ba?._Xit?._nst?.inst,'_Ba',['joinAwardStates','ttiScore'],2,'_Xit','_nst',['inst','ins','instance']);
 const huanhuaConfig2=define('huanhuaConfig2','_ft'+'._PZ.ins',v=>isObj(v)&&typeof v.getShengjiCfgByLv==='function'&&typeof v.getHuanhuaCfgByIdAndLv==='function',()=>W._ft?._PZ?.ins,'_ft',['getShengjiCfgByLv','getHuanhuaCfgByIdAndLv'],2,'_PZ',null);
 const phyStren=define('phyStren','_Ba'+'._Dvt'+'._Hvt.ins',v=>isObj(v)&&typeof v.challengePhyStren==='function',()=>W._Ba?._Dvt?._Hvt?.ins,'_Ba',['challengePhyStren'],1,'_Dvt','_Hvt');
 const partLevModel=define('partLevModel','_Ba'+'._Agt'+'._Rgt.ins',v=>isObj(v)&&'partLev' in v,()=>W._Ba?._Agt?._Rgt?.ins,'_Ba',['partLev'],1,'_Agt','_Rgt');
 const anmlModel=define('anmlModel','_Ba'+'._Ol'+'._C0n.ins',v=>isObj(v)&&'anmlSptStrth' in v,()=>W._Ba?._Ol?._C0n?.ins,'_Ba',['anmlSptStrth'],1,'_Ol','_C0n');
 const skillLstModel=define('skillLstModel','_Ba'+'._JJ'+'._QJ.inst',v=>isObj(v)&&'skillLst' in v&&'otherValue' in v,()=>W._Ba?._JJ?._QJ?.inst,'_Ba',['skillLst','otherValue'],2,'_JJ','_QJ',['inst','ins','instance']);
 const initPrt=define('initPrt','_ft'+'._iZ',v=>isObj(v)&&typeof v.getInitPrtItem==='function',()=>W._ft?._iZ,'_ft',['getInitPrtItem'],1,'_iZ',null,['self']);
 const searchObj=define('searchObj','_Ba'+'._Zpt'+'._nZt.ins',v=>isObj(v)&&typeof v.reqSearchObj==='function',()=>W._Ba?._Zpt?._nZt?.ins,'_Ba',['reqSearchObj'],1,'_Zpt','_nZt');
 const arenaTimes=define('arenaTimes','_Ba'+'._tjt'+'._ljt.ins',v=>isObj(v)&&'times' in v&&'objs' in v,()=>W._Ba?._tjt?._ljt?.ins,'_Ba',['times','objs'],2,'_tjt','_ljt');
 const warModel=define('warModel','_Ba'+'._htt'+'._stt.inst',v=>isObj(v)&&'isWar' in v,()=>W._Ba?._htt?._stt?.inst,'_Ba',['isWar'],1,'_htt','_stt',['inst','ins','instance']);
 const xlModel=define('xlModel','_Ba'+'._OBt'+'._WBt.inst',v=>isObj(v)&&'xLId' in v,()=>W._Ba?._OBt?._WBt?.inst,'_Ba',['xLId'],1,'_OBt','_WBt',['inst','ins','instance']);
 const cfgByIdLv=define('cfgByIdLv','_ft'+'._Jdt.ins',v=>isObj(v)&&typeof v.getCfgByIdAndLv==='function',()=>W._ft?._Jdt?.ins,'_ft',['getCfgByIdAndLv'],1,'_Jdt',null);
 const fuhunConfig=define('fuhunConfig','_ft'+'._o$.ins',v=>isObj(v)&&typeof v.getShengjiCfgByLv==='function'&&typeof v.getFuhunCfgByTypeAndLev==='function',()=>W._ft?._o$?.ins,'_ft',['getShengjiCfgByLv','getFuhunCfgByTypeAndLev'],2,'_o$',null);
 const runeModel=define('runeModel','_Ba'+'._QV'+'._Wri.ins',v=>isObj(v)&&typeof v.resolveRune==='function'&&typeof v.runeRefine==='function',()=>W._Ba?._QV?._Wri?.ins,'_Ba',['resolveRune','runeRefine'],2,'_QV','_Wri');
 const occConfig=define('occConfig','_ft'+'._q6i.ins',v=>isObj(v)&&typeof v.getOccAll==='function',()=>W._ft?._q6i?.ins,'_ft',['getOccAll'],1,'_q6i',null);
 const resolveConfig=define('resolveConfig','_ft'+'._Cji.ins',v=>isObj(v)&&typeof v.getResolveCfgByScls==='function',()=>W._ft?._Cji?.ins,'_ft',['getResolveCfgByScls','getCfgById'],1,'_Cji',null);
 const scenePromote=define('scenePromote','_Ba'+'._CP'+'._n2t.ins',v=>isObj(v)&&typeof v.scenePromote==='function',()=>W._Ba?._CP?._n2t?.ins,'_Ba',['scenePromote'],1,'_CP','_n2t');
 const pTbConfig=define('pTbConfig','_ft'+'._Pht.ins',v=>isObj(v)&&typeof v.getCfgById==='function'&&'p_tb' in v,()=>W._ft?._Pht?.ins,'_ft',['getCfgById','p_tb'],2,'_Pht',null);
 const currLvModel=define('currLvModel','_Ba'+'._IH'+'._ZY.inst',v=>isObj(v)&&'currLv' in v&&'finishLv' in v,()=>W._Ba?._IH?._ZY?.inst,'_Ba',['currLv','finishLv'],2,'_IH','_ZY',['inst','ins','instance']);
 const festivalLogin=define('festivalLogin','_Ba'+'._IY'+'._WRt.ins',v=>isObj(v)&&typeof v.getFestivalLoginReward==='function',()=>W._Ba?._IY?._WRt?.ins,'_Ba',['getFestivalLoginReward'],1,'_IY','_WRt');
 const actOpen=define('actOpen','_Ba'+'._IY'+'._BY.ins',v=>isObj(v)&&typeof v.getActIsOpen==='function',()=>W._Ba?._IY?._BY?.ins,'_Ba',['getActIsOpen'],1,'_IY','_BY');
 const rfSoulModel=define('rfSoulModel','_Ba'+'._wAt'+'._XEn.inst',v=>isObj(v)&&'rfSoul' in v,()=>W._Ba?._wAt?._XEn?.inst,'_Ba',['rfSoul'],1,'_wAt','_XEn',['inst','ins','instance']);
 const levStateModel=define('levStateModel','_Ba'+'._q7'+'._QQ.inst',v=>isObj(v)&&'levState' in v,()=>W._Ba?._q7?._QQ?.inst,'_Ba',['levState'],1,'_q7','_QQ',['inst','ins','instance']);
 const suitUp=define('suitUp','_Ba'+'._q7'+'._zen.inst',v=>isObj(v)&&typeof v.oneKeyUp==='function'&&typeof v.onUpStrenghtSuit==='function',()=>W._Ba?._q7?._zen?.inst,'_Ba',['oneKeyUp','onUpStrenghtSuit'],2,'_q7','_zen',['inst','ins','instance']);
 const composeReply=define('composeReply','_Ba'+'._Zgt'+'._n6t.ins',v=>isObj(v)&&typeof v.ComposeReply==='function',()=>W._Ba?._Zgt?._n6t?.ins,'_Ba',['ComposeReply'],1,'_Zgt','_n6t');
 const gatherInterrupt=define('gatherInterrupt','_Ba'+'._K_t'+'._q_t.ins',v=>isObj(v)&&typeof v.gatherInterrupt==='function',()=>W._Ba?._K_t?._q_t?.ins,'_Ba',['gatherInterrupt'],1,'_K_t','_q_t');
 const xianweiConfig=define('xianweiConfig','_ft'+'._mei.ins',v=>isObj(v)&&typeof v.getXianweiTaskDataById==='function',()=>W._ft?._mei?.ins,'_ft',['getXianweiTaskDataById'],1,'_mei',null);
 const escortFairy=define('escortFairy','_Ba'+'._m8'+'._bmi.ins',v=>isObj(v)&&typeof v.escortFairy==='function',()=>W._Ba?._m8?._bmi?.ins,'_Ba',['escortFairy'],1,'_m8','_bmi');
 const dragonBoat=define('dragonBoat','_Ba'+'._htt'+'._z0n.inst',v=>isObj(v)&&typeof v.GetDragonBoatRandAward==='function',()=>W._Ba?._htt?._z0n?.inst,'_Ba',['GetDragonBoatRandAward'],1,'_htt','_z0n',['inst','ins','instance']);
 const weekCard=define('weekCard','_Ba'+'._MJ'+'._xJ.ins',v=>isObj(v)&&typeof v.hasWeekCard==='function',()=>W._Ba?._MJ?._xJ?.ins,'_Ba',['hasWeekCard'],1,'_MJ','_xJ');
 const awardModel=define('awardModel','_Ba'+'._dCi'+'._wCi.instance',v=>isObj(v)&&typeof v.getAward==='function',()=>W._Ba?._dCi?._wCi?.instance,'_Ba',['getAward'],1,'_dCi','_wCi',['instance','ins','inst']);
 const xjNumModel=define('xjNumModel','_Ba'+'._itt'+'._ntt.instance',v=>isObj(v)&&'curXjNum' in v,()=>W._Ba?._itt?._ntt?.instance,'_Ba',['curXjNum'],1,'_itt','_ntt',['instance','ins','inst']);
 const riseMgc=define('riseMgc','_Ba'+'._ogt'+'._Cqt.inst',v=>isObj(v)&&typeof v.riseMgcShow==='function',()=>W._Ba?._ogt?._Cqt?.inst,'_Ba',['riseMgcShow'],1,'_ogt','_Cqt',['inst','ins','instance']);
 const evtLstModel=define('evtLstModel','_Ba'+'._Ab'+'._mat.inst',v=>isObj(v)&&'evtLst' in v,()=>W._Ba?._Ab?._mat?.inst,'_Ba',['evtLst'],1,'_Ab','_mat',['inst','ins','instance']);
 const teamHelp=define('teamHelp','_Ba'+'._cm'+'._u3t.ins',v=>isObj(v)&&typeof v.onTrialRoadHelpInfoReq==='function'&&typeof v.ChoiceTeamEnter==='function',()=>W._Ba?._cm?._u3t?.ins,'_Ba',['onTrialRoadHelpInfoReq','ChoiceTeamEnter','teamBossWaitingHandler'],2,'_cm','_u3t');
 const bsSvr=define('bsSvr','_Ba'+'._XLt'+'._YLt.inst',v=>isObj(v)&&typeof v.getBsSvrInfoById==='function'&&'remainTimes' in v,()=>W._Ba?._XLt?._YLt?.inst,'_Ba',['getBsSvrInfoById','remainTimes','totalTimes'],2,'_XLt','_YLt',['inst','ins','instance']);
 const tianguan=define('tianguan','_Ba'+'._Co'+'._Dit.ins',v=>isObj(v)&&typeof v.getCopyTianguan==='function'&&typeof v.ReqTianguanHelp==='function',()=>W._Ba?._Co?._Dit?.ins,'_Ba',['getCopyTianguan','ReqTianguanHelp','AssistTianguanCopy'],2,'_Co','_Dit');
 const petShow=define('petShow','_Ba'+'._OJ'+'._GJ.inst',v=>isObj(v)&&typeof v.checkPetABShowId==='function',()=>W._Ba?._OJ?._GJ?.inst,'_Ba',['checkPetABShowId','getShowLv'],1,'_OJ','_GJ',['inst','ins','instance']);
 const equipIcon=define('equipIcon','_Ba'+'._u3'+'._YQ.ins',v=>isObj(v)&&typeof v.getIconIds==='function'&&typeof v.getCurWMax==='function',()=>W._Ba?._u3?._YQ?.ins,'_Ba',['getIconIds','getCurWMax','maxJieQltyNum'],2,'_u3','_YQ');
 const hhuaModel=define('hhuaModel','_Ba'+'._M4'+'._HJ.inst',v=>isObj(v)&&typeof v.setHhuaId==='function'&&'hhuaLst' in v,()=>W._Ba?._M4?._HJ?.inst,'_Ba',['setHhuaId','hhuaLst','getFhunLstByType'],2,'_M4','_HJ',['inst','ins','instance']);
 const cloakModel=define('cloakModel','_Ba'+'._JJ'+'._Oun.inst',v=>isObj(v)&&typeof v.activeCloakSkill==='function'&&typeof v.chgMgc==='function',()=>W._Ba?._JJ?._Oun?.inst,'_Ba',['activeCloakSkill','chgMgc','mgcLv'],2,'_JJ','_Oun',['inst','ins','instance']);
 const gradientModel=define('gradientModel','_Ba'+'._xf'+'._Kf.instance',v=>isObj(v)&&typeof v.setGradientImg==='function'&&typeof v.entrScene==='function',()=>W._Ba?._xf?._Kf?.instance,'_Ba',['setGradientImg','entrScene','loseToOpenPanel'],2,'_xf','_Kf',['instance','ins','inst']);
 const rpModel=define('rpModel','_Ba'+'._qo'+'._Ro.ins',v=>isObj(v)&&typeof v.getgRdRP==='function'&&typeof v.setRP==='function',()=>W._Ba?._qo?._Ro?.ins,'_Ba',['getgRdRP','setRP','isMultiFight'],2,'_qo','_Ro');
 const xianweiTask=define('xianweiTask','_Ba'+'._G_n'+'._U_n.ins',v=>isObj(v)&&typeof v.updataXianweiTask==='function',()=>W._Ba?._G_n?._U_n?.ins,'_Ba',['updataXianweiTask','tasks'],1,'_G_n','_U_n');
 const huanhuaModel=define('huanhuaModel','_Ba'+'._RJ'+'._DJ.ins',v=>isObj(v)&&typeof v.setHuanhuaId==='function'&&'huanhuaLs' in v,()=>W._Ba?._RJ?._DJ?.ins,'_Ba',['setHuanhuaId','huanhuaLs','getFuhunLsByType'],2,'_RJ','_DJ');
 const gemConfig=define('gemConfig','_ft'+'._NZ.ins',v=>isObj(v)&&typeof v.getGemRefineCfgById==='function'&&typeof v.getComposeCfgBySclass==='function',()=>W._ft?._NZ?.ins,'_ft',['getGemRefineCfgById','getComposeCfgBySclass','getResolveCfgBySclass'],2,'_NZ',null);
 const towerModel=define('towerModel','_Ba'+'._n4t'+'._t4t.ins',v=>isObj(v)&&typeof v.getTowerTypes==='function'&&typeof v.canTowerCreate==='function',()=>W._Ba?._n4t?._t4t?.ins,'_Ba',['getTowerTypes','canTowerCreate','towerNumLimit'],2,'_n4t','_t4t');
 const evtModel=define('evtModel','_Ba'+'._Fvt'+'._Evt.inst',v=>isObj(v)&&typeof v.getMaxCCEnter==='function'&&'danNum' in v,()=>W._Ba?._Fvt?._Evt?.inst,'_Ba',['getMaxCCEnter','danNum','maxTL'],2,'_Fvt','_Evt',['inst','ins','instance']);
 const weekActive=define('weekActive','_Ba'+'._n1'+'._Pln'+'._Hln.ins',v=>isObj(v)&&typeof v.getWeekActiveReward==='function'&&typeof v.signWeekActive==='function',()=>W._Ba?._n1?._Pln?._Hln?.ins,'_Ba',['getWeekActiveReward','signWeekActive','getWeekActiveBigReward'],2,'_n1','_Hln');
 const fashModel2=define('fashModel2','_Ba'+'._KJ'+'._Ejt.inst',v=>isObj(v)&&typeof v.fdFash==='function'&&typeof v.addFashRefine==='function',()=>W._Ba?._KJ?._Ejt?.inst,'_Ba',['fdFash','addFashRefine','chgFashMgcShow'],2,'_KJ','_Ejt',['inst','ins','instance']);
 const shQiFragment=define('shQiFragment','_Ba'+'._kAt'+'._LAt.inst',v=>isObj(v)&&typeof v.isHaveFragment==='function'&&typeof v.removeShQispian==='function',()=>W._Ba?._kAt?._LAt?.inst,'_Ba',['isHaveFragment','removeShQispian','getShQiInfoRep'],2,'_kAt','_LAt',['inst','ins','instance']);
 const shenQiModel=define('shenQiModel','_Ba'+'._kAt'+'._IMi.inst',v=>isObj(v)&&typeof v.actShenQi==='function'&&typeof v.getShQiInfo==='function',()=>W._Ba?._kAt?._IMi?.inst,'_Ba',['actShenQi','getShQiInfo','epFragment'],2,'_kAt','_IMi',['inst','ins','instance']);
 const stoneConfig=define('stoneConfig','_ft'+'._Qyn.ins',v=>isObj(v)&&typeof v.getUpStoneByLev==='function'&&'stoneMaxLv' in v,()=>W._ft?._Qyn?.ins,'_ft',['getUpStoneByLev','stoneMaxLv','levSum'],2,'_Qyn',null);
 const autoFightModel=define('autoFightModel','_Ba'+'._dP'+'._P5t.ins',v=>isObj(v)&&typeof v.MASequenceAutoFight==='function'&&typeof v.delayAutoFight==='function',()=>W._Ba?._dP?._P5t?.ins,'_Ba',['MASequenceAutoFight','delayAutoFight','checkMABossIsReLive'],2,'_dP','_P5t');
 const quickUse=define('quickUse','_Ba'+'._ze'+'._Ve.ins',v=>isObj(v)&&typeof v.c_getPointRwdState==='function'&&'c_xunbaoTarInfo' in v,()=>W._Ba?._ze?._Ve?.ins,'_Ba',['c_getPointRwdState','c_xunbaoTarInfo','getTarIsDone'],2,'_ze','_Ve');
 const nineCommand=define('nineCommand','_Ba'+'._Je'+'._bJ.ins',v=>isObj(v)&&typeof v.isIconShowNineCommand==='function',()=>W._Ba?._Je?._bJ?.ins,'_Ba',['isIconShowNineCommand','checkSeasonTaskRP'],1,'_Je','_bJ');
 const showIdConfig=define('showIdConfig','_ft'+'._WNn.ins',v=>isObj(v)&&typeof v.getCfgByShowId==='function'&&'attrIndices' in v,()=>W._ft?._WNn?.ins,'_ft',['getCfgByShowId','attrIndices'],2,'_WNn',null);
 const godPageModel=define('godPageModel','_Ba'+'._QV'+'._Bri.ins',v=>isObj(v)&&typeof v.setGodPage==='function'&&'godPage' in v,()=>W._Ba?._QV?._Bri?.ins,'_Ba',['setGodPage','godPage','getIsSGodById'],2,'_QV','_Bri');
 const trigramCopy=define('trigramCopy','_Ba'+'._n4t'+'._oun.ins',v=>isObj(v)&&typeof v.TrigramCopyCreateTowner==='function',()=>W._Ba?._n4t?._oun?.ins,'_Ba',['TrigramCopyCreateTowner','setTrigramCopyAutoTower'],1,'_n4t','_oun');
 const sweepModel=define('sweepModel','_Ba'+'._tQ'+'._vJt.ins',v=>isObj(v)&&typeof v.getSweepC==='function'&&'finishLevel' in v,()=>W._Ba?._tQ?._vJt?.ins,'_Ba',['getSweepC','finishLevel','checkChallgeRp'],2,'_tQ','_vJt');
 const zodiacModel=define('zodiacModel','_Ba'+'.__W'+'._Kon.inst',v=>isObj(v)&&typeof v.onActZodiacCollect==='function',()=>W._Ba?.__W?._Kon?.inst,'_Ba',['onActZodiacCollect','onGetZodiacCollectReward'],1,'__W','_Kon',['inst','ins','instance']);
 const xianweiInfo=define('xianweiInfo','_Ba'+'._G_n'+'.__Yn.ins',v=>isObj(v)&&typeof v.getXianweiInfo==='function'&&typeof v.getDailyAward==='function',()=>W._Ba?._G_n?.__Yn?.ins,'_Ba',['getXianweiInfo','getDailyAward'],2,'_G_n','__Yn');
 const expeditionModel=define('expeditionModel','_Ba'+'._n1'+'._Pln'+'._Fln.ins',v=>isObj(v)&&typeof v.updateExpeditionInfo==='function',()=>W._Ba?._n1?._Pln?._Fln?.ins,'_Ba',['updateExpeditionInfo','dailyTasksRP'],1,'_n1','_Fln');
 const lvAwardModel=define('lvAwardModel','_Ba'+'._a5n'+'._zva.ins',v=>isObj(v)&&typeof v.isLvAwardGet==='function'&&typeof v.getAwardState==='function',()=>W._Ba?._a5n?._zva?.ins,'_Ba',['isLvAwardGet','getAwardState'],2,'_a5n','_zva');
 const onlineReward=define('onlineReward','_Ba'+'._s6t'+'._f6t.ins',v=>isObj(v)&&typeof v.getOnlineReward==='function',()=>W._Ba?._s6t?._f6t?.ins,'_Ba',['getOnlineReward','oneKeyHandler'],1,'_s6t','_f6t');
 const amuletModel=define('amuletModel','_Ba'+'._rnt'+'._vnt.ins',v=>isObj(v)&&typeof v.GetAmuletById==='function'&&typeof v.getAmuletRefine==='function',()=>W._Ba?._rnt?._vnt?.ins,'_Ba',['GetAmuletById','getAmuletRefine','getAmuletRise'],2,'_rnt','_vnt');
 const happyConfig=define('happyConfig','_ft'+'._wHt.ins',v=>isObj(v)&&typeof v.getHappyAwardReply==='function',()=>W._ft?._wHt?.ins,'_ft',['getHappyAwardReply','getHappyInfo'],1,'_wHt',null);
 const targetPosModel=define('targetPosModel','_Ba'+'._hE'+'._olt.inst',v=>isObj(v)&&typeof v.getLiveNearPlayerPos==='function'&&'selTargetPos' in v,()=>W._Ba?._hE?._olt?.inst,'_Ba',['getLiveNearPlayerPos','selTargetPos','getEnemyIsBuff'],2,'_hE','_olt',['inst','ins','instance']);
 const adventureModel=define('adventureModel','_Ba'+'._Ab'+'._VIt.inst',v=>isObj(v)&&typeof v.onKeyFinshAdventure==='function',()=>W._Ba?._Ab?._VIt?.inst,'_Ba',['onKeyFinshAdventure','getAdreAward'],1,'_Ab','_VIt',['inst','ins','instance']);
 const gatherCountModel=define('gatherCountModel','_Ba'+'._d_t'+'._p_t.ins',v=>isObj(v)&&typeof v.getGathCountIsMax==='function'&&'buffTime' in v,()=>W._Ba?._d_t?._p_t?.ins,'_Ba',['getGathCountIsMax','buffTime'],2,'_d_t','_p_t');
 const needNumConfig=define('needNumConfig','_ft'+'._ubt.ins',v=>isObj(v)&&typeof v.getNextNeedNum==='function',()=>W._ft?._ubt?.ins,'_ft',['getNextNeedNum','getCfgs'],1,'_ubt',null);
 const funStateModel=define('funStateModel','_Ba'+'._dCi'+'._kCi.instance',v=>isObj(v)&&typeof v.updFunState==='function',()=>W._Ba?._dCi?._kCi?.instance,'_Ba',['updFunState','state'],1,'_dCi','_kCi',['instance','ins','inst']);
 const trCheckModel=define('trCheckModel','_Ba'+'._wAt'+'._bAt.inst',v=>isObj(v)&&typeof v.ckCanTrById==='function'&&typeof v.getMaxRefLv==='function',()=>W._Ba?._wAt?._bAt?.inst,'_Ba',['ckCanTrById','getMaxRefLv','ckRiseCanTr'],2,'_wAt','_bAt',['inst','ins','instance']);
 const bossFloorConfig=define('bossFloorConfig','_ft'+'._xUt.ins',v=>isObj(v)&&typeof v.getBossFloorInfo==='function'&&'floors' in v,()=>W._ft?._xUt?.ins,'_ft',['getBossFloorInfo','floors','getBloodFloor'],2,'_xUt',null);
 const fashionPkgConfig=define('fashionPkgConfig','_ft'+'._s$.ins',v=>isObj(v)&&typeof v.checkFashionPkgItemId==='function',()=>W._ft?._s$?.ins,'_ft',['checkFashionPkgItemId','getMaxLvById'],1,'_s$',null);
 const maBossConfig=define('maBossConfig','_ft'+'._gci.ins',v=>isObj(v)&&typeof v.getMABosss==='function',()=>W._ft?._gci?.ins,'_ft',['getMABosss','getMAPanelShowOccs'],1,'_gci',null);
 const bossMapConfig=define('bossMapConfig','_ft'+'._$st.ins',v=>isObj(v)&&typeof v.getCfgByBossId==='function'&&typeof v.getCfgByMapIdAndLv==='function',()=>W._ft?._$st?.ins,'_ft',['getCfgByBossId','getCfgByMapIdAndLv'],2,'_$st',null);
 const festivalSkillConfig=define('festivalSkillConfig','_ft'+'._XZ.ins',v=>isObj(v)&&typeof v.getFestivalLoginRewardInfo==='function',()=>W._ft?._XZ?.ins,'_ft',['getFestivalLoginRewardInfo','skillIds'],1,'_XZ',null);
 const fairyEscort=define('fairyEscort','_Ba'+'._m8'+'._gmi.ins',v=>isObj(v)&&typeof v.initEscortList==='function'&&'escortList' in v,()=>W._Ba?._m8?._gmi?.ins,'_Ba',['initEscortList','escortList','updateFairyLog'],2,'_m8','_gmi');
 const ftBossModel=define('ftBossModel','_Ba'+'._a1'+'._qvn.inst',v=>isObj(v)&&typeof v.getFTBossInfo==='function',()=>W._Ba?._a1?._qvn?.inst,'_Ba',['getFTBossInfo','ftBossInspire'],1,'_a1','_qvn',['inst','ins','instance']);
 const gatherWaveModel=define('gatherWaveModel','_Ba'+'._B_'+'._I_t.ins',v=>isObj(v)&&typeof v.getGatherRealTimeById==='function'&&'waveNum' in v,()=>W._Ba?._B_?._I_t?.ins,'_Ba',['getGatherRealTimeById','waveNum','nxtEnterTime'],2,'_B_','_I_t');
 const worldOverlord=define('worldOverlord','_Ba'+'._$d'+'._X_t.ins',v=>isObj(v)&&typeof v.GetWorldOverlordLucky==='function',()=>W._Ba?._$d?._X_t?.ins,'_Ba',['GetWorldOverlordLucky','GetWorldOverlordKillReward'],1,'_$d','_X_t');
 const overlordState=define('overlordState','_Ba'+'._$d'+'._oet.ins',v=>isObj(v)&&typeof v.getKFOpenDay==='function'&&'worldOverlordLuckyRecord' in v,()=>W._Ba?._$d?._oet?.ins,'_Ba',['getKFOpenDay','worldOverlordLuckyRecord'],2,'_$d','_oet');
 const exchangeConfig=define('exchangeConfig','_ft'+'._oZ.ins',v=>isObj(v)&&typeof v.getQDXBCostNumList==='function',()=>W._ft?._oZ?.ins,'_ft',['getQDXBCostNumList','getExchangeType'],1,'_oZ',null);
 const quizAnswerModel=define('quizAnswerModel','_Ba'+'._vlt'+'._hcn.ins',v=>isObj(v)&&typeof v.choiceAnswer==='function'&&typeof v.setFollowAnswer==='function',()=>W._Ba?._vlt?._hcn?.ins,'_Ba',['choiceAnswer','setFollowAnswer','getScoreRwd'],2,'_vlt','_hcn');
 const dbaoModel=define('dbaoModel','_Ba'+'._EEt'+'._OEt.inst',v=>isObj(v)&&typeof v.GetDbaoNotes==='function',()=>W._Ba?._EEt?._OEt?.inst,'_Ba',['GetDbaoNotes','UpdJzdbaoJackpot'],1,'_EEt','_OEt',['inst','ins','instance']);
 const partStrongModel=define('partStrongModel','_Ba'+'._Lk'+'._yQ.instance',v=>isObj(v)&&typeof v.partCanStrong==='function'&&'openMaxIndex' in v,()=>W._Ba?._Lk?._yQ?.instance,'_Ba',['partCanStrong','openMaxIndex'],2,'_Lk','_yQ',['instance','ins','inst']);
 const taskElementModel=define('taskElementModel','_Ba'+'._$qt'+'._tKt.ins',v=>isObj(v)&&typeof v.searchTaskElement==='function'&&'curLV' in v,()=>W._Ba?._$qt?._tKt?.ins,'_Ba',['searchTaskElement','curLV','setTaskData'],2,'_$qt','_tKt');
 const petFeedConfig=define('petFeedConfig','_ft'+'.__qt'+'.ins',v=>isObj(v)&&typeof v.getPetFeedCfgByLv==='function'&&typeof v.getLvTableBySkillId==='function',()=>W._ft?.__qt?.ins,'_ft',['getPetFeedCfgByLv', 'getLvTableBySkillId'],2,'__qt',null);
 const lvConfig3=define('lvConfig3','_ft'+'._ryh'+'.ins',v=>isObj(v)&&typeof v.getCfgByLv==='function'&&typeof v.getCurMaxS==='function',()=>W._ft?._ryh?.ins,'_ft',['getCfgByLv', 'getCurMaxS'],2,'_ryh',null);
 const pingZhiConfig=define('pingZhiConfig','_ft'+'._Eqt'+'.ins',v=>isObj(v)&&typeof v.getPingZhiByItemId==='function'&&'attrIds' in v,()=>W._ft?._Eqt?.ins,'_ft',['getPingZhiByItemId', 'attrIds'],2,'_Eqt',null);
 const attrIndicesConfig=define('attrIndicesConfig','_ft'+'._VKt'+'.ins',v=>isObj(v)&&typeof v.getPingZhiByItemId==='function'&&'attrIndices' in v,()=>W._ft?._VKt?.ins,'_ft',['getPingZhiByItemId', 'attrIndices'],2,'_VKt',null);
 const weekCardInfo=define('weekCardInfo','_Ba'+'._MJ'+'._O0n'+'.ins',v=>isObj(v)&&typeof v.GetWeekCardInfo==='function'&&typeof v.GetWeekCardReward==='function',()=>W._Ba?._MJ?._O0n?.ins,'_Ba',['GetWeekCardInfo', 'GetWeekCardReward'],2,'_MJ','_O0n');
 const onlineRewardDic=define('onlineRewardDic','_Ba'+'._s6t'+'._e6t'+'.ins',v=>isObj(v)&&typeof v.getOnlineRewardDic==='function'&&typeof v.isGetAllAward==='function',()=>W._Ba?._s6t?._e6t?.ins,'_Ba',['getOnlineRewardDic', 'isGetAllAward'],2,'_s6t','_e6t');
 const memberSkillModel=define('memberSkillModel','_Ba'+'._cm'+'._u3n'+'.ins',v=>isObj(v)&&typeof v.updUseSkillLst==='function'&&'buySkillLst' in v,()=>W._Ba?._cm?._u3n?.ins,'_Ba',['updUseSkillLst', 'buySkillLst'],2,'_cm','_u3n');
 const seveDayModel=define('seveDayModel','_Ba'+'._sj'+'._cFt'+'.instance',v=>isObj(v)&&typeof v.setSeveItem==='function'&&'seveDayInfo' in v,()=>W._Ba?._sj?._cFt?.instance,'_Ba',['setSeveItem', 'seveDayInfo'],2,'_sj','_cFt',['instance','ins','inst']);
 const weekInfoModel=define('weekInfoModel','_Ba'+'._Be'+'._Pe'+'.ins',v=>isObj(v)&&typeof v.initWeekInfo==='function'&&'weekAwdState' in v,()=>W._Ba?._Be?._Pe?.ins,'_Ba',['initWeekInfo', 'weekAwdState'],2,'_Be','_Pe');
 const monCardModel=define('monCardModel','_Ba'+'._dJ'+'._pJ'+'.instance',v=>isObj(v)&&typeof v.updMonCardInfo==='function'&&typeof v.getMoneyDogItemId==='function',()=>W._Ba?._dJ?._pJ?.instance,'_Ba',['updMonCardInfo', 'getMoneyDogItemId'],2,'_dJ','_pJ',['instance','ins','inst']);
 const scrollRewardModel=define('scrollRewardModel','_Ba'+'._g5n'+'._qAh'+'.instance',v=>isObj(v)&&typeof v.c_getShowRewardLv==='function'&&'c_getRewards' in v,()=>W._Ba?._g5n?._qAh?.instance,'_Ba',['c_getShowRewardLv', 'c_getRewards'],2,'_g5n','_qAh',['instance','ins','inst']);
 const funNodesModel=define('funNodesModel','_Ba'+'._aFt'+'._uFt'+'.instance',v=>isObj(v)&&typeof v.getNodesById==='function'&&'nodes' in v,()=>W._Ba?._aFt?._uFt?.instance,'_Ba',['getNodesById', 'nodes'],2,'_aFt','_uFt',['instance','ins','inst']);
 const taskListModel=define('taskListModel','_Ba'+'._sBt'+'._uBt'+'.instance',v=>isObj(v)&&'taskList' in v&&'curType' in v,()=>W._Ba?._sBt?._uBt?.instance,'_Ba',['taskList', 'curType'],2,'_sBt','_uBt',['instance','ins','inst']);
 const weekPayModel=define('weekPayModel','_Ba'+'.__Ft'+'._pFt'+'.instance',v=>isObj(v)&&typeof v.getWeekSiglePay==='function'&&typeof v.setFuncState==='function',()=>W._Ba?.__Ft?._pFt?.instance,'_Ba',['getWeekSiglePay', 'setFuncState'],2,'__Ft','_pFt',['instance','ins','inst']);
 const killGradeModel=define('killGradeModel','_Ba'+'._eri'+'._Mri'+'.ins',v=>isObj(v)&&'killNumber' in v&&'maxReceivedTimes' in v,()=>W._Ba?._eri?._Mri?.ins,'_Ba',['killNumber', 'maxReceivedTimes'],2,'_eri','_Mri');
 const xiangyaoModel=define('xiangyaoModel','_Ba'+'._eri'+'._Sri'+'.ins',v=>isObj(v)&&typeof v.getXiangyaoReward==='function'&&typeof v.onCopySweep==='function',()=>W._Ba?._eri?._Sri?.ins,'_Ba',['getXiangyaoReward', 'onCopySweep'],2,'_eri','_Sri');
 const payRewardModel=define('payRewardModel','_Ba'+'._oBt'+'._mBt'+'.ins',v=>isObj(v)&&typeof v.UpdatePayRewardInfo==='function'&&'PayRewardNoteList' in v,()=>W._Ba?._oBt?._mBt?.ins,'_Ba',['UpdatePayRewardInfo', 'PayRewardNoteList'],2,'_oBt','_mBt');
 const dcTaskModel=define('dcTaskModel','_Ba'+'._iRt'+'._aRt'+'.ins',v=>isObj(v)&&typeof v.getRewardInfoByDc==='function'&&'dcArr' in v,()=>W._Ba?._iRt?._aRt?.ins,'_Ba',['getRewardInfoByDc', 'dcArr'],2,'_iRt','_aRt');
 const kuanghaiModel=define('kuanghaiModel','_Ba'+'._iRt'+'._uRt'+'.ins',v=>isObj(v)&&typeof v.getKuanghaiInfo==='function'&&typeof v.getKuanghaiAward==='function',()=>W._Ba?._iRt?._uRt?.ins,'_Ba',['getKuanghaiInfo', 'getKuanghaiAward'],2,'_iRt','_uRt');
 const emlDataModel=define('emlDataModel','_Ba'+'._dYt'+'._rpn'+'.ins',v=>isObj(v)&&typeof v.getAllEmlData==='function'&&typeof v.animalBagAlert==='function',()=>W._Ba?._dYt?._rpn?.ins,'_Ba',['getAllEmlData', 'animalBagAlert'],2,'_dYt','_rpn');
 const miningInfoModel=define('miningInfoModel','_Ba'+'._n1'+'._k7'+'._eet'+'.ins',v=>isObj(v)&&typeof v.updCityMinesInfo==='function'&&'cityMinesInfo' in v,()=>W._Ba?._n1?._k7?._eet?.ins,'_Ba',['updCityMinesInfo', 'cityMinesInfo'],2,'_n1','_eet');
 const weekActive2=define('weekActive2','_Ba'+'._Be'+'._Sln'+'.ins',v=>isObj(v)&&typeof v.getWeekActiveBigReward==='function'&&typeof v.signWeekActive==='function',()=>W._Ba?._Be?._Sln?.ins,'_Ba',['getWeekActiveBigReward', 'signWeekActive'],2,'_Be','_Sln');
 const payBroadcastModel=define('payBroadcastModel','_Ba'+'._oBt'+'._kBt'+'.ins',v=>isObj(v)&&typeof v.GetPayRewardServerBroadcast==='function'&&typeof v.itemEffect2==='function',()=>W._Ba?._oBt?._kBt?.ins,'_Ba',['GetPayRewardServerBroadcast', 'itemEffect2'],2,'_oBt','_kBt');
 const emailModel=define('emailModel','_Ba'+'._dYt'+'._pYt'+'.ins',v=>isObj(v)&&typeof v.GetEmails==='function'&&typeof v.oneKeyDelete==='function',()=>W._Ba?._dYt?._pYt?.ins,'_Ba',['GetEmails', 'oneKeyDelete'],2,'_dYt','_pYt');
 const unlockConfig=define('unlockConfig','_ft'+'._CY'+'.ins',v=>isObj(v)&&typeof v.getCfgByUnlock==='function'&&'unlockLayerArr' in v,()=>W._ft?._CY?.ins,'_ft',['getCfgByUnlock', 'unlockLayerArr'],2,'_CY',null);
 const huanhuaSkillConfig=define('huanhuaSkillConfig','_ft'+'._Tyt'+'.ins',v=>isObj(v)&&typeof v.getExpenseMultiple==='function'&&'huanhuaAttrIndices' in v,()=>W._ft?._Tyt?.ins,'_ft',['getExpenseMultiple', 'huanhuaAttrIndices'],2,'_Tyt',null);
 const crossPvpConfig=define('crossPvpConfig','_ft'+'._lDt'+'.ins',v=>isObj(v)&&typeof v.getCrossPvpShowIds==='function'&&typeof v.getCrossPvpBuffId==='function',()=>W._ft?._lDt?.ins,'_ft',['getCrossPvpShowIds', 'getCrossPvpBuffId'],2,'_lDt',null);
 const petAbConfig=define('petAbConfig','_ft'+'._vqt'+'.ins',v=>isObj(v)&&typeof v.checkPetABShowId==='function'&&typeof v.getCfgByTypeAndLv==='function',()=>W._ft?._vqt?.ins,'_ft',['checkPetABShowId', 'getCfgByTypeAndLv'],2,'_vqt',null);
 const hurtListModel=define('hurtListModel','_Ba'+'._vf'+'._lf'+'.instance',v=>isObj(v)&&typeof v.checkIsHurt==='function'&&'playerlist' in v,()=>W._Ba?._vf?._lf?.instance,'_Ba',['checkIsHurt', 'playerlist'],2,'_vf','_lf',['instance','ins','inst']);
 const pioneerModel=define('pioneerModel','_Ba'+'._of'+'._x_t'+'.ins',v=>isObj(v)&&typeof v.isOpenPioneer==='function'&&'pioneerInfos' in v,()=>W._Ba?._of?._x_t?.ins,'_Ba',['isOpenPioneer', 'pioneerInfos'],2,'_of','_x_t');
 const sceneTypeConfig=define('sceneTypeConfig','_ft'+'._gZ'+'.inst',v=>isObj(v)&&typeof v.getCfgBySceneType==='function'&&'danNum' in v,()=>W._ft?._gZ?.inst,'_ft',['getCfgBySceneType', 'danNum'],2,'_gZ',null,['inst','ins','inst']);
 const shuraArenaModel=define('shuraArenaModel','_Ba'+'._hE'+'._D1n'+'.inst',v=>isObj(v)&&typeof v.getShuraArenaLstRk==='function'&&typeof v.getShuraArenaTaskReward==='function',()=>W._Ba?._hE?._D1n?.inst,'_Ba',['getShuraArenaLstRk', 'getShuraArenaTaskReward'],2,'_hE','_D1n',['inst','ins','inst']);
 const swimmingModel=define('swimmingModel','_Ba'+'._d_t'+'._aIt'+'.ins',v=>isObj(v)&&typeof v.GetSwimmingInfo==='function'&&typeof v.GrabSoap==='function',()=>W._Ba?._d_t?._aIt?.ins,'_Ba',['GetSwimmingInfo', 'GrabSoap'],2,'_d_t','_aIt');
 const gradeConfig=define('gradeConfig','_ft'+'._TZ'+'.ins',v=>isObj(v)&&typeof v.getTypeByGrade==='function'&&typeof v.getCengDictionaryKeys==='function',()=>W._ft?._TZ?.ins,'_ft',['getTypeByGrade', 'getCengDictionaryKeys'],2,'_TZ',null);
 const layerBossConfig=define('layerBossConfig','_ft'+'._xat'+'.ins',v=>isObj(v)&&typeof v.getBossInfosByTypeAndLayer==='function'&&typeof v.getLayerBossCfgByType==='function',()=>W._ft?._xat?.ins,'_ft',['getBossInfosByTypeAndLayer', 'getLayerBossCfgByType'],2,'_xat',null);
 const dropConfig=define('dropConfig','_ft'+'._pat'+'.ins',v=>isObj(v)&&typeof v.addDropItem==='function'&&'htLst' in v,()=>W._ft?._pat?.ins,'_ft',['addDropItem', 'htLst'],2,'_pat',null);
 const crossPvpBuffConfig=define('crossPvpBuffConfig','_ft'+'._nqt'+'.ins',v=>isObj(v)&&typeof v.getCrossPvpBuffIds==='function'&&typeof v.getCfgBySkillId==='function',()=>W._ft?._nqt?.ins,'_ft',['getCrossPvpBuffIds', 'getCfgBySkillId'],2,'_nqt',null);
 const activateConfig=define('activateConfig','_ft'+'._UZ'+'.ins',v=>isObj(v)&&typeof v.getActivateCfgByShowId==='function'&&'showStars' in v,()=>W._ft?._UZ?.ins,'_ft',['getActivateCfgByShowId', 'showStars'],2,'_UZ',null);
 const holdPosModel=define('holdPosModel','_Ba'+'._gg'+'._Z5t'+'.inst',v=>isObj(v)&&typeof v.findHoldPos==='function'&&typeof v.getAiType==='function',()=>W._Ba?._gg?._Z5t?.inst,'_Ba',['findHoldPos', 'getAiType'],2,'_gg','_Z5t',['inst','ins','inst']);
 const crossPvpCamp=define('crossPvpCamp','_Ba'+'._gg'+'._Rhn'+'.ins',v=>isObj(v)&&typeof v.CrossPvpGetAllCampInfo==='function'&&typeof v.GetCrossPvpLastRank==='function',()=>W._Ba?._gg?._Rhn?.ins,'_Ba',['CrossPvpGetAllCampInfo', 'GetCrossPvpLastRank'],2,'_gg','_Rhn');
 const handFeedConfig=define('handFeedConfig','_ft'+'._BKt'+'.ins',v=>isObj(v)&&typeof v.handFeedAttrs==='function'&&'skillPureIds' in v,()=>W._ft?._BKt?.ins,'_ft',['handFeedAttrs', 'skillPureIds'],2,'_BKt',null);
 const unlockConfig2=define('unlockConfig2','_ft'+'._NY'+'.ins',v=>isObj(v)&&'resolveRuneSubTypeId' in v&&'unlockLayerArr' in v,()=>W._ft?._NY?.ins,'_ft',['resolveRuneSubTypeId', 'unlockLayerArr'],2,'_NY',null);
 const fairyGoodsConfig=define('fairyGoodsConfig','_ft'+'._Ftt'+'.ins',v=>isObj(v)&&typeof v.getFairyIDByGoodsID==='function'&&typeof v.getAllUpNeedGoodsID==='function',()=>W._ft?._Ftt?.ins,'_ft',['getFairyIDByGoodsID', 'getAllUpNeedGoodsID'],2,'_Ftt',null);
 const makeCheckModel=define('makeCheckModel','_Ba'+'._k6'+'._rRt'+'.ins',v=>isObj(v)&&typeof v.checkCanMake==='function'&&typeof v.checkSpirteEquipIsEnough==='function',()=>W._Ba?._k6?._rRt?.ins,'_Ba',['checkCanMake', 'checkSpirteEquipIsEnough'],2,'_k6','_rRt');
 const teamBossMvp=define('teamBossMvp','_Ba'+'._a1'+'._Rvn'+'.ins',v=>isObj(v)&&typeof v.c_autoEnterFightTeamBoss==='function'&&'mvpObjId' in v,()=>W._Ba?._a1?._Rvn?.ins,'_Ba',['c_autoEnterFightTeamBoss', 'mvpObjId'],2,'_a1','_Rvn');
 const layerAwdConfig=define('layerAwdConfig','_ft'+'._uph'+'.ins',v=>isObj(v)&&typeof v.getMaxLayer==='function'&&typeof v.getAllAwdIdx==='function',()=>W._ft?._uph?.ins,'_ft',['getMaxLayer', 'getAllAwdIdx'],2,'_uph',null);
 const peakMatchModel=define('peakMatchModel','_Ba'+'._Xit'+'._hst'+'.inst',v=>isObj(v)&&typeof v.rqBeginMatch==='function'&&typeof v.getTtiRank==='function',()=>W._Ba?._Xit?._hst?.inst,'_Ba',['rqBeginMatch', 'getTtiRank'],2,'_Xit','_hst',['inst','ins','inst']);
 const trigramConfig=define('trigramConfig','_ft'+'._Esi'+'.ins',v=>isObj(v)&&typeof v.getCopyTrigramById==='function'&&typeof v.getTowerConfig==='function',()=>W._ft?._Esi?.ins,'_ft',['getCopyTrigramById', 'getTowerConfig'],2,'_Esi',null);
 const autoBuildModel=define('autoBuildModel','_Ba'+'._j6'+'.__vt'+'.ins',v=>isObj(v)&&typeof v.autoAiSelBuild==='function'&&typeof v.getAutoBuildPos==='function',()=>W._Ba?._j6?.__vt?.ins,'_Ba',['autoAiSelBuild', 'getAutoBuildPos'],2,'_j6','__vt');
 const rankTableConfig=define('rankTableConfig','_ft'+'._Yrs'+'.ins',v=>isObj(v)&&typeof v.getTeamRankTable==='function'&&typeof v.getFireAwdTable==='function',()=>W._ft?._Yrs?.ins,'_ft',['getTeamRankTable', 'getFireAwdTable'],2,'_Yrs',null);
 const quickUseItemModel=define('quickUseItemModel','_Ba'+'._aJ'+'._hJ'+'.ins',v=>isObj(v)&&typeof v.openUseQuickView==='function'&&typeof v.delayedPutInBag==='function',()=>W._Ba?._aJ?._hJ?.ins,'_Ba',['openUseQuickView', 'delayedPutInBag'],2,'_aJ','_hJ');
 const vipLimitConfig=define('vipLimitConfig','_ft'+'._Bwt'+'.ins',v=>isObj(v)&&typeof v.isShowVipLimit==='function'&&typeof v.setOverrideClickFun==='function',()=>W._ft?._Bwt?.ins,'_ft',['isShowVipLimit', 'setOverrideClickFun'],2,'_Bwt',null);
 const quickUseEquipModel=define('quickUseEquipModel','_Ba'+'._Lk'+'._Qan'+'.ins',v=>isObj(v)&&typeof v.quickUseEquip==='function'&&typeof v.setRp==='function',()=>W._Ba?._Lk?._Qan?.ins,'_Ba',['quickUseEquip', 'setRp'],2,'_Lk','_Qan');
 const infoByTypeConfig=define('infoByTypeConfig','_ft'+'._MWi'+'.ins',v=>isObj(v)&&typeof v.getInfoByType==='function'&&typeof v.getMaxLvByType==='function',()=>W._ft?._MWi?.ins,'_ft',['getInfoByType', 'getMaxLvByType'],2,'_MWi',null);
 const prvChatModel=define('prvChatModel','_Ba'+'._iB'+'._C$'+'.ins',v=>isObj(v)&&typeof v.c_getLastNewPrvMsgSendInfo==='function'&&'curPrvChatActorId' in v,()=>W._Ba?._iB?._C$?.ins,'_Ba',['c_getLastNewPrvMsgSendInfo', 'curPrvChatActorId'],2,'_iB','_C$');
 const tarPointModel=define('tarPointModel','_Ba'+'._ze'+'._pmt'+'.ins',v=>isObj(v)&&typeof v.c_reqTarPointRwd==='function'&&typeof v.c_reqTarInfo==='function',()=>W._Ba?._ze?._pmt?.ins,'_Ba',['c_reqTarPointRwd', 'c_reqTarInfo'],2,'_ze','_pmt');
 const awardLvConfig=define('awardLvConfig','_ft'+'._wZ'+'.ins',v=>isObj(v)&&typeof v.getAwardCfgByCurrLv==='function'&&'maxLv' in v,()=>W._ft?._wZ?.ins,'_ft',['getAwardCfgByCurrLv', 'maxLv'],2,'_wZ',null);
 const svipAwardModel=define('svipAwardModel','_Ba'+'._ke'+'._bYt'+'.instance',v=>isObj(v)&&typeof v.getSvipDayAward==='function'&&typeof v.c2sSetHideSvip==='function',()=>W._Ba?._ke?._bYt?.instance,'_Ba',['getSvipDayAward', 'c2sSetHideSvip'],2,'_ke','_bYt',['instance','ins','inst']);
 const minesRwdConfig=define('minesRwdConfig','_ft'+'._mNt'+'.ins',v=>isObj(v)&&typeof v.getMinesRwdCfg==='function'&&typeof v.getTypeByCityId==='function',()=>W._ft?._mNt?.ins,'_ft',['getMinesRwdCfg', 'getTypeByCityId'],2,'_mNt',null);
 const skillLvConfig=define('skillLvConfig','_ft'+'._yvi'+'.ins',v=>isObj(v)&&typeof v.getskillIdByLv==='function'&&typeof v.getAllCanUpLvBySkillid==='function',()=>W._ft?._yvi?.ins,'_ft',['getskillIdByLv', 'getAllCanUpLvBySkillid'],2,'_yvi',null);
 const towerDefenseConfig=define('towerDefenseConfig','_ft'+'._hSn'+'.ins',v=>isObj(v)&&typeof v.towerDefensePer==='function'&&typeof v.getShowidCfgByShowidAndLv==='function',()=>W._ft?._hSn?.ins,'_ft',['towerDefensePer', 'getShowidCfgByShowidAndLv'],2,'_hSn',null);
 const signModel=define('signModel','_Ba'+'._BI'+'._ugt'+'.ins',v=>isObj(v)&&typeof v.getSign==='function'&&'signNum' in v,()=>W._Ba?._BI?._ugt?.ins,'_Ba',['getSign', 'signNum'],2,'_BI','_ugt');
 const marriageSeeking=define('marriageSeeking','_Ba'+'._Yo'+'.__Gt'+'.ins',v=>isObj(v)&&typeof v.GetMarriageSeekingListInfo==='function'&&typeof v.AddMarryIntimacyExp==='function',()=>W._Ba?._Yo?.__Gt?.ins,'_Ba',['GetMarriageSeekingListInfo', 'AddMarryIntimacyExp'],2,'_Yo','__Gt');
 const resonateConfig=define('resonateConfig','_ft'+'._Qqs'+'.ins',v=>isObj(v)&&typeof v.getResonateByRank==='function'&&typeof v.getCostListByIdAndLv==='function',()=>W._ft?._Qqs?.ins,'_ft',['getResonateByRank', 'getCostListByIdAndLv'],2,'_Qqs',null);
 const specialSkillConfig=define('specialSkillConfig','_ft'+'._NWi'+'.ins',v=>isObj(v)&&typeof v.getactiveSpecialNeedLV==='function'&&'specialSkillIds' in v,()=>W._ft?._NWi?.ins,'_ft',['getactiveSpecialNeedLV', 'specialSkillIds'],2,'_NWi',null);
 const goodsSkillConfig=define('goodsSkillConfig','_ft'+'._MOi'+'.ins',v=>isObj(v)&&typeof v.getCfgByGoodsid==='function'&&typeof v.getInfoByIdAndLv==='function',()=>W._ft?._MOi?.ins,'_ft',['getCfgByGoodsid', 'getInfoByIdAndLv'],2,'_MOi',null);
 const videoRewardModel=define('videoRewardModel','_Ba'+'._cm'+'._Y2n'+'.ins',v=>isObj(v)&&typeof v.oneKeyGetVideoReward==='function'&&typeof v.onWatchVideoAdvertisementEnd==='function',()=>W._Ba?._cm?._Y2n?.ins,'_Ba',['oneKeyGetVideoReward', 'onWatchVideoAdvertisementEnd'],2,'_cm','_Y2n');
 const seveDayAward=define('seveDayAward','_Ba'+'._sj'+'._vFt'+'.ins',v=>isObj(v)&&typeof v.getSeveDayAward==='function'&&typeof v.getSeveDay==='function',()=>W._Ba?._sj?._vFt?.ins,'_Ba',['getSeveDayAward', 'getSeveDay'],2,'_sj','_vFt');
 const dcTaskConfig=define('dcTaskConfig','_ft'+'._cki'+'.ins',v=>isObj(v)&&typeof v.getNextDcNumByCurNum==='function'&&typeof v.getTasksByTaskType==='function',()=>W._ft?._cki?.ins,'_ft',['getNextDcNumByCurNum', 'getTasksByTaskType'],2,'_cki',null);
 const popedTypesConfig=define('popedTypesConfig','_ft'+'._$Ah'+'.ins',v=>isObj(v)&&typeof v.setPopedTypes==='function'&&typeof v.setSel==='function',()=>W._ft?._$Ah?.ins,'_ft',['setPopedTypes', 'setSel'],2,'_$Ah',null);
 const vitalConfig=define('vitalConfig','_ft'+'._i$'+'.ins',v=>isObj(v)&&typeof v.getVitalConfig==='function'&&typeof v.getMediaMaxLv==='function',()=>W._ft?._i$?.ins,'_ft',['getVitalConfig', 'getMediaMaxLv'],2,'_i$',null);
 const bsRkRecordModel=define('bsRkRecordModel','_Ba'+'._dJ'+'._N6t'+'.instance',v=>isObj(v)&&typeof v.getBsRkRecord==='function'&&typeof v.getMonCardAward==='function',()=>W._Ba?._dJ?._N6t?.instance,'_Ba',['getBsRkRecord', 'getMonCardAward'],2,'_dJ','_N6t',['instance','ins','inst']);
 const passLevelGift=define('passLevelGift','_Ba'+'._g5n'+'.__5n'+'.instance',v=>isObj(v)&&typeof v.c_getPassLevelGiftReward==='function',()=>W._Ba?._g5n?.__5n?.instance,'_Ba',['c_getPassLevelGiftReward'],1,'_g5n','__5n',['instance','ins','inst']);
 const bigFlagConfig=define('bigFlagConfig','_ft'+'._QUh'+'.ins',v=>isObj(v)&&typeof v.getNextBigFlagLevel==='function'&&typeof v.c_getLevels==='function',()=>W._ft?._QUh?.ins,'_ft',['getNextBigFlagLevel', 'c_getLevels'],2,'_QUh',null);
 const fsRankDaily=define('fsRankDaily','_Ba'+'._aFt'+'._rFt'+'.instance',v=>isObj(v)&&typeof v.getFsRankDailyRwd==='function',()=>W._Ba?._aFt?._rFt?.instance,'_Ba',['getFsRankDailyRwd'],1,'_aFt','_rFt',['instance','ins','inst']);
 const investAwardModel=define('investAwardModel','_Ba'+'._sBt'+'._rBt'+'.instance',v=>isObj(v)&&typeof v.c2sGetInvestAward==='function'&&typeof v.c2sGetBuyInvestAward==='function',()=>W._Ba?._sBt?._rBt?.instance,'_Ba',['c2sGetInvestAward', 'c2sGetBuyInvestAward'],2,'_sBt','_rBt',['instance','ins','inst']);
 const campScoreConfig=define('campScoreConfig','_ft'+'.__ci'+'.ins',v=>isObj(v)&&typeof v.getCampScoreCfg==='function'&&typeof v.getMaxCampScoreCfg==='function',()=>W._ft?.__ci?.ins,'_ft',['getCampScoreCfg', 'getMaxCampScoreCfg'],2,'__ci',null);
 const buyStateModel=define('buyStateModel','_Ba'+'._zY'+'._jY'+'.instance',v=>isObj(v)&&typeof v.getBuyStateById==='function'&&typeof v.isDirBuyTypeFitState==='function',()=>W._Ba?._zY?._jY?.instance,'_Ba',['getBuyStateById', 'isDirBuyTypeFitState'],2,'_zY','_jY',['instance','ins','inst']);
 const rechargeTypeConfig=define('rechargeTypeConfig','_ft'+'._VY'+'.ins',v=>isObj(v)&&typeof v.getOneRechargeIdByType==='function'&&typeof v.getPanelIdByType==='function',()=>W._ft?._VY?.ins,'_ft',['getOneRechargeIdByType', 'getPanelIdByType'],2,'_VY',null);
 const killCountModel=define('killCountModel','_Ba'+'._x5n'+'._LEh'+'.ins',v=>isObj(v)&&typeof v.serverKillCount==='function'&&typeof v.personKillCount==='function',()=>W._Ba?._x5n?._LEh?.ins,'_Ba',['serverKillCount', 'personKillCount'],2,'_x5n','_LEh');
 const bossIdsConfig=define('bossIdsConfig','_ft'+'._kEh'+'.ins',v=>isObj(v)&&typeof v.getBossIds==='function'&&typeof v.getCfgByBossId==='function',()=>W._ft?._kEh?.ins,'_ft',['getBossIds', 'getCfgByBossId'],2,'_kEh',null);
 const skillInfoConfig=define('skillInfoConfig','_ft'+'._OOi'+'.ins',v=>isObj(v)&&typeof v.getSkillInfo==='function'&&typeof v.getSkillDescBySkillID==='function',()=>W._ft?._OOi?.ins,'_ft',['getSkillInfo', 'getSkillDescBySkillID'],2,'_OOi',null);
 const typeLvConfig=define('typeLvConfig','_ft'+'._DZ'+'.ins',v=>isObj(v)&&typeof v.getCfgByTypeAndLv==='function'&&typeof v.getMaxLvByLv==='function',()=>W._ft?._DZ?.ins,'_ft',['getCfgByTypeAndLv', 'getMaxLvByLv'],2,'_DZ',null);
 const idsByTypeConfig=define('idsByTypeConfig','_ft'+'._obt'+'.ins',v=>isObj(v)&&typeof v.getIdsByType==='function'&&'item' in v,()=>W._ft?._obt?.ins,'_ft',['getIdsByType', 'item'],2,'_obt',null);
 const areaTableConfig=define('areaTableConfig','_ft'+'._CEh'+'.ins',v=>isObj(v)&&typeof v.sceneInfo==='function'&&'areaTable' in v,()=>W._ft?._CEh?.ins,'_ft',['sceneInfo', 'areaTable'],2,'_CEh',null);
 const stageConfig=define('stageConfig','_ft'+'._lGh'+'.ins',v=>isObj(v)&&typeof v.getStageCfgs==='function'&&typeof v.getTypeInfoByRank==='function',()=>W._ft?._lGh?.ins,'_ft',['getStageCfgs', 'getTypeInfoByRank'],2,'_lGh',null);
 const dicntGiftModel=define('dicntGiftModel','_Ba'+'._FBt'+'._EBt'+'.inst',v=>isObj(v)&&typeof v.c2sGetDicntGiftInfo==='function'&&'totalGold' in v,()=>W._Ba?._FBt?._EBt?.inst,'_Ba',['c2sGetDicntGiftInfo', 'totalGold'],2,'_FBt','_EBt',['inst','ins','inst']);
 const vipCfgModel=define('vipCfgModel','_Ba'+'._Nf'+'._Cf'+'.instance',v=>isObj(v)&&typeof v.getVipCfgByLevel==='function'&&typeof v.getPassMissionLvByVipLv==='function',()=>W._Ba?._Nf?._Cf?.instance,'_Ba',['getVipCfgByLevel', 'getPassMissionLvByVipLv'],2,'_Nf','_Cf',['instance','ins','inst']);
 const cellRankConfig=define('cellRankConfig','_ft'+'._uXs'+'.ins',v=>isObj(v)&&typeof v.getCellSize==='function'&&typeof v.getRewardsByRank==='function',()=>W._ft?._uXs?.ins,'_ft',['getCellSize', 'getRewardsByRank'],2,'_uXs',null);
 const lotteryModel=define('lotteryModel','_Ba'+'._LI'+'._E6a'+'.ins',v=>isObj(v)&&typeof v.updLotteryResult==='function'&&'gotLotteryIdxes' in v,()=>W._Ba?._LI?._E6a?.ins,'_Ba',['updLotteryResult', 'gotLotteryIdxes'],2,'_LI','_E6a');
 const recallConfig=define('recallConfig','_ft'+'._JUh'+'.ins',v=>isObj(v)&&typeof v.getShareFstAward==='function'&&typeof v.getMaxRecallNum==='function',()=>W._ft?._JUh?.ins,'_ft',['getShareFstAward', 'getMaxRecallNum'],2,'_JUh',null);
 const bsEraConfig=define('bsEraConfig','_ft'+'._ori'+'.ins',v=>isObj(v)&&typeof v.getBsCfgByEra==='function'&&typeof v.getLittleCfgByEraLv==='function',()=>W._ft?._ori?.ins,'_ft',['getBsCfgByEra', 'getLittleCfgByEraLv'],2,'_ori',null);
 const sIdConfig=define('sIdConfig','_ft'+'._fZ'+'.ins',v=>isObj(v)&&typeof v.getIdsBySId==='function'&&'sIds' in v,()=>W._ft?._fZ?.ins,'_ft',['getIdsBySId', 'sIds'],2,'_fZ',null);
 const fuhunLvConfig=define('fuhunLvConfig','_ft'+'._Hqt'+'.ins',v=>isObj(v)&&typeof v.getMaxFuhunLvByTypeAndLev==='function'&&'typeArr' in v,()=>W._ft?._Hqt?.ins,'_ft',['getMaxFuhunLvByTypeAndLev', 'typeArr'],2,'_Hqt',null);
 const expenseConfig=define('expenseConfig','_ft'+'._YZ'+'.ins',v=>isObj(v)&&typeof v.getExpenseCfg==='function'&&typeof v.getSkillEffCfg==='function',()=>W._ft?._YZ?.ins,'_ft',['getExpenseCfg', 'getSkillEffCfg'],2,'_YZ',null);
 const equipIdsConfig=define('equipIdsConfig','_ft'+'._t$'+'.ins',v=>isObj(v)&&typeof v.getCfgByType==='function'&&'equipIds' in v,()=>W._ft?._t$?.ins,'_ft',['getCfgByType', 'equipIds'],2,'_t$',null);
 const arenaLayerConfig=define('arenaLayerConfig','_ft'+'._yoh'+'.ins',v=>isObj(v)&&typeof v.getcfgByArena==='function'&&typeof v.getCfgsByLayer==='function',()=>W._ft?._yoh?.ins,'_ft',['getcfgByArena', 'getCfgsByLayer'],2,'_yoh',null);
 const refineAttrConfig=define('refineAttrConfig','_ft'+'._Dli'+'.ins',v=>isObj(v)&&typeof v.getRefineAttr==='function'&&'smltItems' in v,()=>W._ft?._Dli?.ins,'_ft',['getRefineAttr', 'smltItems'],2,'_Dli',null);
 const maxLevelConfig=define('maxLevelConfig','_ft'+'._YUh'+'.ins',v=>isObj(v)&&typeof v.getMaxLevel==='function'&&typeof v.getLevels==='function',()=>W._ft?._YUh?.ins,'_ft',['getMaxLevel', 'getLevels'],2,'_YUh',null);
 const bossCfgConfig2=define('bossCfgConfig2','_ft'+'._MEh'+'.ins',v=>isObj(v)&&typeof v.getBossIds==='function'&&typeof v.getCfgByBossId==='function',()=>W._ft?._MEh?.ins,'_ft',['getBossIds', 'getCfgByBossId'],2,'_MEh',null);
 const fuhunSkillConfig=define('fuhunSkillConfig','_ft'+'._IKt'+'.ins',v=>isObj(v)&&'skillPureIds' in v&&typeof v.getMaxFuhunLvByTypeAndLev==='function',()=>W._ft?._IKt?.ins,'_ft',['skillPureIds', 'getMaxFuhunLvByTypeAndLev'],2,'_IKt',null);
 const smeltInfoModel=define('smeltInfoModel','_Ba'+'._Ol'+'._M0n'+'.ins',v=>isObj(v)&&typeof v.setSmeltInfo==='function'&&typeof v.showSmeltInfo==='function',()=>W._Ba?._Ol?._M0n?.ins,'_Ba',['setSmeltInfo', 'showSmeltInfo'],2,'_Ol','_M0n');
 const awakeConfig=define('awakeConfig','_ft'+'._CZ'+'.ins',v=>isObj(v)&&typeof v.isAwake==='function'&&typeof v.getNeedWarInfo==='function',()=>W._ft?._CZ?.ins,'_ft',['isAwake', 'getNeedWarInfo'],2,'_CZ',null);
 const xTipsConfig=define('xTipsConfig','_ft'+'._nXn'+'.ins',v=>isObj(v)&&typeof v.getXTipsName==='function',()=>W._ft?._nXn?.ins,'_ft',['getXTipsName'],1,'_nXn',null);
 const mainIdsConfig=define('mainIdsConfig','_ft'+'._sSn'+'.ins',v=>isObj(v)&&typeof v.getMainIds==='function'&&typeof v.getCurIdcallTimes==='function',()=>W._ft?._sSn?.ins,'_ft',['getMainIds', 'getCurIdcallTimes'],2,'_sSn',null);
 const scienceConfig=define('scienceConfig','_ft'+'._JW'+'.ins',v=>isObj(v)&&typeof v.getScienceCfgById==='function'&&typeof v.lockAllLy==='function',()=>W._ft?._JW?.ins,'_ft',['getScienceCfgById', 'lockAllLy'],2,'_JW',null);
 const bigTypeConfig=define('bigTypeConfig','_ft'+'._qZ'+'.ins',v=>isObj(v)&&typeof v.getIdsByBigType==='function',()=>W._ft?._qZ?.ins,'_ft',['getIdsByBigType'],1,'_qZ',null);
 const rechargeRpModel=define('rechargeRpModel','_Ba'+'._af'+'._qwt'+'.instance',v=>isObj(v)&&'curRecharge' in v&&'allReceived' in v,()=>W._Ba?._af?._qwt?.instance,'_Ba',['curRecharge', 'allReceived'],2,'_af','_qwt',['instance','ins','inst']);
 const mergeTimeModel=define('mergeTimeModel','_Ba'+'._zIt'+'._tLh'+'.ins',v=>isObj(v)&&typeof v.getMergeTime==='function'&&'bangIsOpen' in v,()=>W._Ba?._zIt?._tLh?.ins,'_Ba',['getMergeTime', 'bangIsOpen'],2,'_zIt','_tLh');
 const nextLvConfig=define('nextLvConfig','_ft'+'._kZ'+'.ins',v=>isObj(v)&&typeof v.getNextLv==='function'&&typeof v.getBigLv==='function',()=>W._ft?._kZ?.ins,'_ft',['getNextLv', 'getBigLv'],2,'_kZ',null);
 const partLevelConfig=define('partLevelConfig','_ft'+'._EZ'+'.ins',v=>isObj(v)&&typeof v.getDateByPartAndLevel==='function'&&typeof v.getMaxLevelByPart==='function',()=>W._ft?._EZ?.ins,'_ft',['getDateByPartAndLevel', 'getMaxLevelByPart'],2,'_EZ',null);
 const npcRankConfig=define('npcRankConfig','_ft'+'._mci'+'.ins',v=>isObj(v)&&typeof v.getNpcInfo==='function'&&typeof v.getRankingArr==='function',()=>W._ft?._mci?.ins,'_ft',['getNpcInfo', 'getRankingArr'],2,'_mci',null);
 const expeditionMines=define('expeditionMines','_Ba'+'._n1'+'._k7'+'._hln'+'.ins',v=>isObj(v)&&typeof v.ReqSwitchSceneToExpedition==='function'&&typeof v.reqCityMinesInfo==='function',()=>W._Ba?._n1?._k7?._hln?.ins,'_Ba',['ReqSwitchSceneToExpedition', 'reqCityMinesInfo'],2,'_n1','_hln');
 const loginAwardModel=define('loginAwardModel','_Ba'+'._ZEt'+'._hFt'+'.instance',v=>isObj(v)&&typeof v.getLoginAwardInfo==='function'&&typeof v.getLoginAward==='function',()=>W._Ba?._ZEt?._hFt?.instance,'_Ba',['getLoginAwardInfo', 'getLoginAward'],2,'_ZEt','_hFt',['instance','ins','inst']);
 const rechargeRewardModel=define('rechargeRewardModel','_Ba'+'._af'+'._hf'+'.instance',v=>isObj(v)&&typeof v.getRechargeReward==='function'&&typeof v.getInfoReply==='function',()=>W._Ba?._af?._hf?.instance,'_Ba',['getRechargeReward', 'getInfoReply'],2,'_af','_hf',['instance','ins','inst']);
 const autoStrengthModel=define('autoStrengthModel','_Ba'+'._Dvt'+'._Hon'+'.ins',v=>isObj(v)&&typeof v.setAutoStrength==='function'&&typeof v.fuHuoIsQieHuan==='function',()=>W._Ba?._Dvt?._Hon?.ins,'_Ba',['setAutoStrength', 'fuHuoIsQieHuan'],2,'_Dvt','_Hon');
 const eightCopyModel=define('eightCopyModel','_Ba'+'._t8'+'._Scn'+'.ins',v=>isObj(v)&&typeof v.getEightCopyInfo==='function'&&typeof v.openEightEvent==='function',()=>W._Ba?._t8?._Scn?.ins,'_Ba',['getEightCopyInfo', 'openEightEvent'],2,'_t8','_Scn');
 const strongestTeamModel=define('strongestTeamModel','_Ba'+'._T3'+'._E2n'+'.ins',v=>isObj(v)&&typeof v.GainStrongestTeamReward==='function'&&typeof v.SetStrongestTeamWorship==='function',()=>W._Ba?._T3?._E2n?.ins,'_Ba',['GainStrongestTeamReward', 'SetStrongestTeamWorship'],2,'_T3','_E2n');
 const oneKeyCheckModel=define('oneKeyCheckModel','_Ba'+'._B_t'+'._KLt'+'.ins',v=>isObj(v)&&typeof v.checkOneKey==='function'&&'isOneKey' in v,()=>W._Ba?._B_t?._KLt?.ins,'_Ba',['checkOneKey', 'isOneKey'],2,'_B_t','_KLt');
 const mythicalAnimalModel=define('mythicalAnimalModel','_Ba'+'._dP'+'._l0n'+'.ins',v=>isObj(v)&&typeof v.SetSingleMythicalAnimalFollow==='function'&&typeof v.GetMythicalAnimalNpcRefreshInfo==='function',()=>W._Ba?._dP?._l0n?.ins,'_Ba',['SetSingleMythicalAnimalFollow', 'GetMythicalAnimalNpcRefreshInfo'],2,'_dP','_l0n');
 const extraAwardModel=define('extraAwardModel','_Ba'+'._F_t'+'._E_t'+'.ins',v=>isObj(v)&&typeof v.rwdCanReceived==='function'&&'extraAwdTimes' in v,()=>W._Ba?._F_t?._E_t?.ins,'_Ba',['rwdCanReceived', 'extraAwdTimes'],2,'_F_t','_E_t');
 const rpKeyStateModel=define('rpKeyStateModel','_Ba'+'._Ic'+'._Xo'+'._Ko'+'.instance',v=>isObj(v)&&typeof v.getRpKeyState==='function'&&typeof v.setRpKeyState==='function',()=>W._Ba?._Ic?._Xo?._Ko?.instance,'_Ba',['getRpKeyState', 'setRpKeyState'],2,'_Ic','_Ko',['instance','ins','inst']);
 const skillHandbookModel=define('skillHandbookModel','_Ba'+'._tYt'+'._aYt'+'.inst',v=>isObj(v)&&typeof v.GetSkillHandbookInfoReward==='function'&&typeof v.rechargeCallback==='function',()=>W._Ba?._tYt?._aYt?.inst,'_Ba',['GetSkillHandbookInfoReward', 'rechargeCallback'],2,'_tYt','_aYt',['inst','ins','inst']);
 const storeDataModel=define('storeDataModel','_Ba'+'._Iwt'+'._Dwt'+'.instance',v=>isObj(v)&&typeof v.getStoreData==='function'&&typeof v.getStoreRp==='function',()=>W._Ba?._Iwt?._Dwt?.instance,'_Ba',['getStoreData', 'getStoreRp'],2,'_Iwt','_Dwt',['instance','ins','inst']);
 const auctionShopModel=define('auctionShopModel','_Ba'+'._Iwt'+'._rLt'+'.instance',v=>isObj(v)&&typeof v.onAuctionShopInfoReq==='function'&&typeof v.onOfferItemReq==='function',()=>W._Ba?._Iwt?._rLt?.instance,'_Ba',['onAuctionShopInfoReq', 'onOfferItemReq'],2,'_Iwt','_rLt',['instance','ins','inst']);
 const arenaCfgConfig=define('arenaCfgConfig','_ft'+'._KXh'+'.ins',v=>isObj(v)&&typeof v.getArenaCfgById==='function'&&typeof v.getDivisonItemAwards==='function',()=>W._ft?._KXh?.ins,'_ft',['getArenaCfgById', 'getDivisonItemAwards'],2,'_KXh',null);
 const nodeInfoModel=define('nodeInfoModel','_Ba'+'._ZEt'+'._$Et'+'.instance',v=>isObj(v)&&typeof v.getNodeInfoById==='function'&&'nodeLit' in v,()=>W._Ba?._ZEt?._$Et?.instance,'_Ba',['getNodeInfoById', 'nodeLit'],2,'_ZEt','_$Et',['instance','ins','inst']);
 const cfgBytypeConfig=define('cfgBytypeConfig','_ft'+'._JEt'+'.ins',v=>isObj(v)&&typeof v.getCfgBytype==='function'&&typeof v.byIndex==='function',()=>W._ft?._JEt?.ins,'_ft',['getCfgBytype', 'byIndex'],2,'_JEt',null);
 const baseAttrConfig=define('baseAttrConfig','_ft'+'._Q8t'+'.ins',v=>isObj(v)&&typeof v.setBaseAttr==='function'&&typeof v.setBestAttr==='function',()=>W._ft?._Q8t?.ins,'_ft',['setBaseAttr', 'setBestAttr'],2,'_Q8t',null);
 const firstBossModel=define('firstBossModel','_Ba'+'._t8'+'._w_t'+'.ins',v=>isObj(v)&&typeof v.getFirstBoss==='function'&&typeof v.setFirstBoss==='function',()=>W._Ba?._t8?._w_t?.ins,'_Ba',['getFirstBoss', 'setFirstBoss'],2,'_t8','_w_t');
 const bossCfgPosModel=define('bossCfgPosModel','_Ba'+'._T3'+'._G_t'+'.instance',v=>isObj(v)&&typeof v.getBossCfgPos==='function'&&typeof v.getCollectObjId==='function',()=>W._Ba?._T3?._G_t?.instance,'_Ba',['getBossCfgPos', 'getCollectObjId'],2,'_T3','_G_t',['instance','ins','inst']);
 const mcRewardConfig=define('mcRewardConfig','_ft'+'._Cdh'+'.ins',v=>isObj(v)&&typeof v.getRewardsByMc==='function'&&typeof v.getCfgsByType==='function',()=>W._ft?._Cdh?.ins,'_ft',['getRewardsByMc', 'getCfgsByType'],2,'_Cdh',null);
 const skillPureConfig=define('skillPureConfig','_ft'+'._Iqt'+'.ins',v=>isObj(v)&&'skillPureIds' in v&&'originCfg' in v,()=>W._ft?._Iqt?.ins,'_ft',['skillPureIds', 'originCfg'],2,'_Iqt',null);
 const fuhunTypeConfig=define('fuhunTypeConfig','_ft'+'._pLi'+'.ins',v=>isObj(v)&&'typeArr' in v&&typeof v.getMaxFuhunLvByTypeAndLev==='function',()=>W._ft?._pLi?.ins,'_ft',['typeArr', 'getMaxFuhunLvByTypeAndLev'],2,'_pLi',null);
 const initiativeRedModel=define('initiativeRedModel','_Ba'+'._tYt'+'._hYt'+'.inst',v=>isObj(v)&&typeof v.getInitiativeRed==='function'&&typeof v.getActiveIndex==='function',()=>W._Ba?._tYt?._hYt?.inst,'_Ba',['getInitiativeRed', 'getActiveIndex'],2,'_tYt','_hYt',['inst','ins','inst']);
 const objListModel=define('objListModel','_Ba'+'._We'+'._eJ'+'.inst',v=>isObj(v)&&typeof v.setOBJList==='function'&&typeof v.checkOBJIsHave==='function',()=>W._Ba?._We?._eJ?.inst,'_Ba',['setOBJList', 'checkOBJIsHave'],2,'_We','_eJ',['inst','ins','inst']);
 const followStageModel=define('followStageModel','_Ba'+'._vlt'+'._llt'+'.ins',v=>isObj(v)&&typeof v.isCanFollowStage==='function'&&typeof v.getLastFollowChoice==='function',()=>W._Ba?._vlt?._llt?.ins,'_Ba',['isCanFollowStage', 'getLastFollowChoice'],2,'_vlt','_llt');
 const csmRewardConfig=define('csmRewardConfig','_ft'+'._vZ'+'.ins',v=>isObj(v)&&typeof v.GetCsmReward2Reward==='function'&&'rewarTab' in v,()=>W._ft?._vZ?.ins,'_ft',['GetCsmReward2Reward', 'rewarTab'],2,'_vZ',null);
 const payRewardRunModel=define('payRewardRunModel','_Ba'+'._EEt'+'._GEt'+'.inst',v=>isObj(v)&&typeof v.PayRewardRunRep==='function'&&typeof v.updateSvrLst==='function',()=>W._Ba?._EEt?._GEt?.inst,'_Ba',['PayRewardRunRep', 'updateSvrLst'],2,'_EEt','_GEt',['inst','ins','inst']);
 const fightFourModel=define('fightFourModel','_Ba'+'._Dd'+'._C3n'+'.ins',v=>isObj(v)&&typeof v.ReqFighFourActorRankForMap==='function'&&typeof v.GetFightFourEnterTime==='function',()=>W._Ba?._Dd?._C3n?.ins,'_Ba',['ReqFighFourActorRankForMap', 'GetFightFourEnterTime'],2,'_Dd','_C3n');
 const keepOutModel=define('keepOutModel','_Ba'+'._T_t'+'._k_t'+'.ins',v=>isObj(v)&&typeof v.checkKeepOutSize==='function'&&'keepOutSize' in v,()=>W._Ba?._T_t?._k_t?.ins,'_Ba',['checkKeepOutSize', 'keepOutSize'],2,'_T_t','_k_t');
 const pvnChallengeModel=define('pvnChallengeModel','_Ba'+'._T_t'+'._O3n'+'.ins',v=>isObj(v)&&typeof v.reqPvnChallengeList==='function'&&typeof v.reqPvnRankInfo==='function',()=>W._Ba?._T_t?._O3n?.ins,'_Ba',['reqPvnChallengeList', 'reqPvnRankInfo'],2,'_T_t','_O3n');
 const ruleAwardConfig=define('ruleAwardConfig','_ft'+'._UAh'+'.ins',v=>isObj(v)&&typeof v.getRuleAward==='function'&&typeof v.getRuleFightTime==='function',()=>W._ft?._UAh?.ins,'_ft',['getRuleAward', 'getRuleFightTime'],2,'_UAh',null);
 const buildPetConfig=define('buildPetConfig','_ft'+'._Gdt'+'.ins',v=>isObj(v)&&typeof v.getCfgByBuildIdAndLv==='function'&&'PetOpenLv' in v,()=>W._ft?._Gdt?.ins,'_ft',['getCfgByBuildIdAndLv', 'PetOpenLv'],2,'_Gdt',null);
 const npcTargetPosModel=define('npcTargetPosModel','_Ba'+'._Dd'+'._Kpt'+'.inst',v=>isObj(v)&&typeof v.setNpcMovePoint==='function'&&'lastSelectOcc' in v,()=>W._Ba?._Dd?._Kpt?.inst,'_Ba',['setNpcMovePoint', 'lastSelectOcc'],2,'_Dd','_Kpt',['inst','ins','inst']);
 const tianguanMgcModel=define('tianguanMgcModel','_Ba'+'._ogt'+'._egt'+'.inst',v=>isObj(v)&&'mgcSId' in v&&'rideMgcSId' in v,()=>W._Ba?._ogt?._egt?.inst,'_Ba',['mgcSId', 'rideMgcSId'],2,'_ogt','_egt',['inst','ins','inst']);
 const nameModel=define('nameModel','_Ba'+'._a2t'+'._P3n'+'.ins',v=>isObj(v)&&typeof v.c2sName==='function',()=>W._Ba?._a2t?._P3n?.ins,'_Ba',['c2sName'],1,'_a2t','_P3n');
 const unlockConfig3=define('unlockConfig3','_ft'+'._AY'+'.ins',v=>isObj(v)&&typeof v.getCfgByItemId==='function'&&'unlockLayerArr' in v,()=>W._ft?._AY?.ins,'_ft',['getCfgByItemId', 'unlockLayerArr'],2,'_AY',null);
 const skillPureConfig2=define('skillPureConfig2','_ft'+'._CBn'+'.ins',v=>isObj(v)&&'skillPureIds' in v&&typeof v.getUpSkillCfgByLv==='function',()=>W._ft?._CBn?.ins,'_ft',['skillPureIds', 'getUpSkillCfgByLv'],2,'_CBn',null);
 const cmNamespace=define('cmNamespace','_Ba'+'._cm',v=>isObj(v)&&'TeamTypeToFuncId' in v,()=>W._Ba?._cm,'_Ba',['TeamTypeToFuncId'],1,'_cm',null,['self']);
 const icNamespace=define('icNamespace','_Ba'+'._Ic',v=>isObj(v)&&'BeiBaoTool' in v,()=>W._Ba?._Ic,'_Ba',['BeiBaoTool'],1,'_Ic',null,['self']);
 const xfNamespace=define('xfNamespace','_Ba'+'._xf',v=>isObj(v)&&'BotmTabData' in v,()=>W._Ba?._xf,'_Ba',['BotmTabData'],1,'_xf',null,['self']);
 const ibNamespace=define('ibNamespace','_Ba'+'._iB',v=>isObj(v)&&'ChatTool' in v,()=>W._Ba?._iB,'_Ba',['ChatTool'],1,'_iB',null,['self']);
 const q9Namespace=define('q9Namespace','_Ba'+'._Q9',v=>isObj(v)&&'home_mansion' in v,()=>W._Ba?._Q9,'_Ba',['home_mansion'],1,'_Q9',null,['self']);
 const zwNamespace=define('zwNamespace','_Ba'+'._zw',v=>isObj(v)&&'tower' in v,()=>W._Ba?._zw,'_Ba',['tower'],1,'_zw',null,['self']);
 const w8tNamespace=define('w8tNamespace','_Ba'+'._W8t',v=>isObj(v)&&'entry' in v,()=>W._Ba?._W8t,'_Ba',['entry'],1,'_W8t',null,['self']);
 const panelListClass=define('panelListClass','_Ba'+'._s6t'+'._XWn',v=>typeof v==='function'&&isObj(v.prototype)&&'refreshList' in v.prototype&&'showUI' in v.prototype,()=>W._Ba?._s6t?._XWn,'_Ba',['refreshList', 'showUI'],2,'_s6t','_XWn',['self']);
 const panelItemsClass=define('panelItemsClass','_Ba'+'._d6t'+'._MBn',v=>typeof v==='function'&&isObj(v.prototype)&&'setItems' in v.prototype,()=>W._Ba?._d6t?._MBn,'_Ba',['setItems'],1,'_d6t','_MBn',['self']);
 const showUiClass=define('showUiClass','_Ba'+'._k6'+'._Rji',v=>typeof v==='function'&&isObj(v.prototype)&&'startShowUIByType' in v.prototype&&'switchUi' in v.prototype,()=>W._Ba?._k6?._Rji,'_Ba',['startShowUIByType', 'switchUi'],2,'_k6','_Rji',['self']);
 // Cảnh báo sớm game update: bundle không có marker version, nhưng resource
 // đi qua versions/<tên>__<hash>.<ext> và version.bin nằm trong preload.
 // Đọc performance entries (read-only, không network) lấy hash version.bin
 // + đếm resource có hash; hash đổi = game vừa update resource. Cache 10s.
 let resourceCache=null;
/* ---- [4] resources() ---- */
 const resources=()=>{
   const now=Date.now();
   if(resourceCache&&now-resourceCache.at<10000)return resourceCache.value;
   const entries=safe(()=>W.performance?.getEntriesByType?.('resource'))??[];
   let versionBinHash=null,versionedCount=0;
   for(let i=Math.max(0,entries.length-800);i<entries.length;i++){
     const name=String(entries[i]?.name??'');
     const m=name.includes('versions/')?name.match(/versions\/([^/?#]+)__([A-Za-z0-9_-]+)/):null;
     if(m){versionedCount++;if(m[1]==='version')versionBinHash=m[2];}
     else if(name.includes('version.bin'))versionBinHash=versionBinHash??'unversioned';
   }
   const value={versionBinHash,versionedCount};
   resourceCache={at:now,value};
   return value;
 };
 // Bảng skill selector: _rtt (active) / _wet (common). _rtt có accessor đọc
 // được `skills` trên prototype (bundle client: _n(_e,"skills",...this._rtt))
 // — _rtt đổi tên thì accessor vẫn trả đúng mảng. Dự phòng cuối: thuộc tính
 // mảng nào mà row đầu là mảng có phần tử đầu là số skill id.
 const rowArray=v=>Array.isArray(v)&&v.every(r=>Array.isArray(r));
 const selectorRows=__captureESMFunction((__esmLocal4=((selector)=>{
   if(!isObj(selector))return {active:[],common:[],source:'none'};
   const rtt=selector._rtt,wet=selector._wet;
   if(rowArray(rtt)||rowArray(wet))
     return {active:rowArray(rtt)?rtt:[],common:rowArray(wet)?wet:[],source:'native'};
   const viaSkills=safe(()=>selector.skills);
   if(rowArray(viaSkills)&&viaSkills.length)
     return {active:viaSkills,common:[],source:'accessor'};
   // Vòng 59: mảng decoy 1 phần tử đứng trước bảng thật thì fallback
   // cũ nhận nhầm; ưu tiên mảng nhiều row hơn (bảng skill thật >=2).
   const arrays=[];
   for(const k of Object.keys(selector)){
     const v=selector[k];
     if(rowArray(v)&&v.length&&Number.isFinite(Number(v[0]?.[0])))arrays.push(v);
   }
   arrays.sort((a,b)=>b.length-a.length);
   return {active:arrays[0]??[],common:arrays[1]??[],source:arrays.length?'fallback':'none'};
 })),"selectorRows");
 // status: native = đường chính còn đúng; fallback = đang đi đường quét
 // được (kèm path thật để đối chiếu diff bundle); missing = chưa giải được.
 // status() mặc định chỉ peek các resolver sau ba resolver gốc (đường chính
 // + cache, không kích hoạt quét): đo vòng 7, status đầy đủ khi mọi native
 // missing trên namespace cỡ game tốn ~0,7-1,1s — đúng lúc game vừa
 // update/load dở, status chẩn đoán không được gây freeze. status(true)
 // quét đầy đủ khi monitor chủ động muốn giải mọi đường. Ba resolver gốc
 // user/scene/panelManager giữ hành vi cũ (caller nóng đã dùng). Đường
 // chính viết thẳng ở từng dòng probe để census native-hooks thấy đúng
 // lượt đọc này, không giấu sau thunk dùng chung.
/* ---- [5] peek() ---- */
 const peek=(def,primary)=>{
   if(def.looks(primary)){remember(def.kind,def.path);return primary;}
   return cached(def.kind,def.looks)??primary??null;
 };
 const status=__captureESMFunction((__esmLocal5=((full)=>{
   const objs=[user(),scene(),panelManager()];
   const probe=obj=>{objs.push(obj);};
   probe(full?sceneClass():peek(defs[3],safe(()=>W._C?._Mn?._Cn)));
   probe(full?stageModel():peek(defs[4],safe(()=>W._Ba?._Co?._Mo?.ins)));
   probe(full?bag():peek(defs[5],safe(()=>W._Ba?._Ic?._aQ?.ins)));
   probe(full?roleManager():peek(defs[6],safe(()=>W._C?._Ba?.instance)));
   probe(full?config():peek(defs[7],safe(()=>W._ft?._po?.ins)));
   probe(full?sceneEntry():peek(defs[8],safe(()=>W._Ba?._sst?._Cht?.inst)));
   probe(full?configLv():peek(defs[9],safe(()=>W._ft?._h$?.ins)));
   probe(full?teamModel():peek(defs[10],safe(()=>W._Ba?._cm?._q3t?.ins)));
   probe(full?sceneUtil():peek(defs[11],safe(()=>W._Ba?._$a?.SceneUtil)));
   probe(full?taskModel():peek(defs[12],safe(()=>W._Ba?._zIt?._FIt?.ins)));
   probe(full?taskConfig():peek(defs[13],safe(()=>W._ft?.__Z?.ins)));
   probe(full?marryNamespace():peek(defs[14],safe(()=>W._Ba?._Yo)));
   probe(full?thresholdConfig():peek(defs[15],safe(()=>W._ft?._gY?.ins)));
   probe(full?matchModel():peek(defs[16],safe(()=>W._Ba?._cm?._vJ?.ins)));
   probe(full?immortalNamespace():peek(defs[17],safe(()=>W._Ba?._MT)));
   probe(full?rpKey():peek(defs[18],safe(()=>W._Ba?._Xo?._Ko?.instance)));
   probe(full?transformModel():peek(defs[19],safe(()=>W._Ba?._s3?._ZJ?.ins)));
   probe(full?bossConfig():peek(defs[20],safe(()=>W._ft?._tY?.ins)));
   probe(full?rideModel():peek(defs[21],safe(()=>W._Ba?._YJ?._WJ?.ins)));
   probe(full?oneKeyModel():peek(defs[22],safe(()=>W._Ba?._ZE?._Jgt?.ins)));
   probe(full?gatherModel():peek(defs[23],safe(()=>W._Ba?._K_t?._Z7t?.ins)));
   probe(full?zhModel():peek(defs[24],safe(()=>W._Ba?._eW?._dEt?.inst)));
   probe(full?arenaModel():peek(defs[25],safe(()=>W._Ba?._tjt?._vjt?.ins)));
   probe(full?valueModel():peek(defs[26],safe(()=>W._Ba?._ZE?._Qgt?.ins)));
   probe(full?cpScene():peek(defs[27],safe(()=>W._Ba?._sst?._ist?.inst)));
   probe(full?skillConfig():peek(defs[28],safe(()=>W._ft?._nY?.ins)));
   probe(full?actNamespace():peek(defs[29],safe(()=>W._Ba?.__1)));
   probe(full?bagUse():peek(defs[30],safe(()=>W._Ba?._Ic?._oJ?.instance)));
   probe(full?svipModel():peek(defs[31],safe(()=>W._Ba?._ke?._Le?.instance)));
   probe(full?fcModel():peek(defs[32],safe(()=>W._Ba?._Do?._Ho?.inst)));
   probe(full?specialSkill():peek(defs[33],safe(()=>W._Ba?._Jtt?._ant?.ins)));
   probe(full?exitDungeonModel():peek(defs[34],safe(()=>W._Ba?._$a?._Gr?.ins)));
   probe(full?skillLevel():peek(defs[35],safe(()=>W._Ba?._Jtt?._unt?.ins)));
   probe(full?rideRank():peek(defs[36],safe(()=>W._Ba?._YJ?._bgt?.ins)));
   probe(full?lvConfig2():peek(defs[37],safe(()=>W._ft?._u$?.ins)));
   probe(full?shbingModel():peek(defs[38],safe(()=>W._Ba?._M4?._j6t?.inst)));
   probe(full?bsListModel():peek(defs[39],safe(()=>W._Ba?._zLt?._VLt?.ins)));
   probe(full?refineModel():peek(defs[40],safe(()=>W._Ba?._RJ?._R6t?.ins)));
   probe(full?fightTeam():peek(defs[41],safe(()=>W._Ba?._a1?._h1?.inst)));
   probe(full?copyModel():peek(defs[42],safe(()=>W._Ba?._tQ?._$Y?.ins)));
   probe(full?beautyModel():peek(defs[43],safe(()=>W._Ba?._Q9?._ttt?.ins)));
   probe(full?handModel():peek(defs[44],safe(()=>W._Ba?._UJ?._XJ?.ins)));
   probe(full?handFeed():peek(defs[45],safe(()=>W._Ba?._UJ?._Ujt?.ins)));
   probe(full?jiuXiao():peek(defs[46],safe(()=>W._Ba?._Je?._Qe?.ins)));
   probe(full?oneKeyUpModel():peek(defs[47],safe(()=>W._Ba?._Agt?._qgt?.ins)));
   probe(full?spiritEquip():peek(defs[48],safe(()=>W._Ba?._u3?._ern?.ins)));
   probe(full?zhListModel():peek(defs[49],safe(()=>W._Ba?._eW?._pEt?.inst)));
   probe(full?petModel():peek(defs[50],safe(()=>W._Ba?._OJ?._VBn?.inst)));
   probe(full?prigeModel():peek(defs[51],safe(()=>W._Ba?.__W?._$J?.inst)));
   probe(full?enterTimeModel():peek(defs[52],safe(()=>W._Ba?._Zpt?._Jpt?.inst)));
   probe(full?itemConfig():peek(defs[53],safe(()=>W._ft?._mY?.ins)));
   probe(full?riseBeauty():peek(defs[54],safe(()=>W._Ba?._Q9?._$dt?.ins)));
   probe(full?huanhuaConfig():peek(defs[55],safe(()=>W._ft?._r$?.ins)));
   probe(full?fashModel():peek(defs[56],safe(()=>W._Ba?._KJ?._qJ?.inst)));
   probe(full?marryRelation():peek(defs[57],safe(()=>W._Ba?._Yo?._tdt?.instance)));
   probe(full?transformingModel():peek(defs[58],safe(()=>W._Ba?._s3?._Kyt?.ins)));
   probe(full?ttiModel():peek(defs[59],safe(()=>W._Ba?._Xit?._nst?.inst)));
   probe(full?huanhuaConfig2():peek(defs[60],safe(()=>W._ft?._PZ?.ins)));
   probe(full?phyStren():peek(defs[61],safe(()=>W._Ba?._Dvt?._Hvt?.ins)));
   probe(full?partLevModel():peek(defs[62],safe(()=>W._Ba?._Agt?._Rgt?.ins)));
   probe(full?anmlModel():peek(defs[63],safe(()=>W._Ba?._Ol?._C0n?.ins)));
   probe(full?skillLstModel():peek(defs[64],safe(()=>W._Ba?._JJ?._QJ?.inst)));
   probe(full?initPrt():peek(defs[65],safe(()=>W._ft?._iZ)));
   probe(full?searchObj():peek(defs[66],safe(()=>W._Ba?._Zpt?._nZt?.ins)));
   probe(full?arenaTimes():peek(defs[67],safe(()=>W._Ba?._tjt?._ljt?.ins)));
   probe(full?warModel():peek(defs[68],safe(()=>W._Ba?._htt?._stt?.inst)));
   probe(full?xlModel():peek(defs[69],safe(()=>W._Ba?._OBt?._WBt?.inst)));
   probe(full?cfgByIdLv():peek(defs[70],safe(()=>W._ft?._Jdt?.ins)));
   probe(full?fuhunConfig():peek(defs[71],safe(()=>W._ft?._o$?.ins)));
   probe(full?runeModel():peek(defs[72],safe(()=>W._Ba?._QV?._Wri?.ins)));
   probe(full?occConfig():peek(defs[73],safe(()=>W._ft?._q6i?.ins)));
   probe(full?resolveConfig():peek(defs[74],safe(()=>W._ft?._Cji?.ins)));
   probe(full?scenePromote():peek(defs[75],safe(()=>W._Ba?._CP?._n2t?.ins)));
   probe(full?pTbConfig():peek(defs[76],safe(()=>W._ft?._Pht?.ins)));
   probe(full?currLvModel():peek(defs[77],safe(()=>W._Ba?._IH?._ZY?.inst)));
   probe(full?festivalLogin():peek(defs[78],safe(()=>W._Ba?._IY?._WRt?.ins)));
   probe(full?actOpen():peek(defs[79],safe(()=>W._Ba?._IY?._BY?.ins)));
   probe(full?rfSoulModel():peek(defs[80],safe(()=>W._Ba?._wAt?._XEn?.inst)));
   probe(full?levStateModel():peek(defs[81],safe(()=>W._Ba?._q7?._QQ?.inst)));
   probe(full?suitUp():peek(defs[82],safe(()=>W._Ba?._q7?._zen?.inst)));
   probe(full?composeReply():peek(defs[83],safe(()=>W._Ba?._Zgt?._n6t?.ins)));
   probe(full?gatherInterrupt():peek(defs[84],safe(()=>W._Ba?._K_t?._q_t?.ins)));
   probe(full?xianweiConfig():peek(defs[85],safe(()=>W._ft?._mei?.ins)));
   probe(full?escortFairy():peek(defs[86],safe(()=>W._Ba?._m8?._bmi?.ins)));
   probe(full?dragonBoat():peek(defs[87],safe(()=>W._Ba?._htt?._z0n?.inst)));
   probe(full?weekCard():peek(defs[88],safe(()=>W._Ba?._MJ?._xJ?.ins)));
   probe(full?awardModel():peek(defs[89],safe(()=>W._Ba?._dCi?._wCi?.instance)));
   probe(full?xjNumModel():peek(defs[90],safe(()=>W._Ba?._itt?._ntt?.instance)));
   probe(full?riseMgc():peek(defs[91],safe(()=>W._Ba?._ogt?._Cqt?.inst)));
   probe(full?evtLstModel():peek(defs[92],safe(()=>W._Ba?._Ab?._mat?.inst)));
   probe(full?teamHelp():peek(defs[93],safe(()=>W._Ba?._cm?._u3t?.ins)));
   probe(full?bsSvr():peek(defs[94],safe(()=>W._Ba?._XLt?._YLt?.inst)));
   probe(full?tianguan():peek(defs[95],safe(()=>W._Ba?._Co?._Dit?.ins)));
   probe(full?petShow():peek(defs[96],safe(()=>W._Ba?._OJ?._GJ?.inst)));
   probe(full?equipIcon():peek(defs[97],safe(()=>W._Ba?._u3?._YQ?.ins)));
   probe(full?hhuaModel():peek(defs[98],safe(()=>W._Ba?._M4?._HJ?.inst)));
   probe(full?cloakModel():peek(defs[99],safe(()=>W._Ba?._JJ?._Oun?.inst)));
   probe(full?gradientModel():peek(defs[100],safe(()=>W._Ba?._xf?._Kf?.instance)));
   probe(full?rpModel():peek(defs[101],safe(()=>W._Ba?._qo?._Ro?.ins)));
   probe(full?xianweiTask():peek(defs[102],safe(()=>W._Ba?._G_n?._U_n?.ins)));
   probe(full?huanhuaModel():peek(defs[103],safe(()=>W._Ba?._RJ?._DJ?.ins)));
   probe(full?gemConfig():peek(defs[104],safe(()=>W._ft?._NZ?.ins)));
   probe(full?towerModel():peek(defs[105],safe(()=>W._Ba?._n4t?._t4t?.ins)));
   probe(full?evtModel():peek(defs[106],safe(()=>W._Ba?._Fvt?._Evt?.inst)));
   probe(full?weekActive():peek(defs[107],safe(()=>W._Ba?._n1?._Pln?._Hln?.ins)));
   probe(full?fashModel2():peek(defs[108],safe(()=>W._Ba?._KJ?._Ejt?.inst)));
   probe(full?shQiFragment():peek(defs[109],safe(()=>W._Ba?._kAt?._LAt?.inst)));
   probe(full?shenQiModel():peek(defs[110],safe(()=>W._Ba?._kAt?._IMi?.inst)));
   probe(full?stoneConfig():peek(defs[111],safe(()=>W._ft?._Qyn?.ins)));
   probe(full?autoFightModel():peek(defs[112],safe(()=>W._Ba?._dP?._P5t?.ins)));
   probe(full?quickUse():peek(defs[113],safe(()=>W._Ba?._ze?._Ve?.ins)));
   probe(full?nineCommand():peek(defs[114],safe(()=>W._Ba?._Je?._bJ?.ins)));
   probe(full?showIdConfig():peek(defs[115],safe(()=>W._ft?._WNn?.ins)));
   probe(full?godPageModel():peek(defs[116],safe(()=>W._Ba?._QV?._Bri?.ins)));
   probe(full?trigramCopy():peek(defs[117],safe(()=>W._Ba?._n4t?._oun?.ins)));
   probe(full?sweepModel():peek(defs[118],safe(()=>W._Ba?._tQ?._vJt?.ins)));
   probe(full?zodiacModel():peek(defs[119],safe(()=>W._Ba?.__W?._Kon?.inst)));
   probe(full?xianweiInfo():peek(defs[120],safe(()=>W._Ba?._G_n?.__Yn?.ins)));
   probe(full?expeditionModel():peek(defs[121],safe(()=>W._Ba?._n1?._Pln?._Fln?.ins)));
   probe(full?lvAwardModel():peek(defs[122],safe(()=>W._Ba?._a5n?._zva?.ins)));
   probe(full?onlineReward():peek(defs[123],safe(()=>W._Ba?._s6t?._f6t?.ins)));
   probe(full?amuletModel():peek(defs[124],safe(()=>W._Ba?._rnt?._vnt?.ins)));
   probe(full?happyConfig():peek(defs[125],safe(()=>W._ft?._wHt?.ins)));
   probe(full?targetPosModel():peek(defs[126],safe(()=>W._Ba?._hE?._olt?.inst)));
   probe(full?adventureModel():peek(defs[127],safe(()=>W._Ba?._Ab?._VIt?.inst)));
   probe(full?gatherCountModel():peek(defs[128],safe(()=>W._Ba?._d_t?._p_t?.ins)));
   probe(full?needNumConfig():peek(defs[129],safe(()=>W._ft?._ubt?.ins)));
   probe(full?funStateModel():peek(defs[130],safe(()=>W._Ba?._dCi?._kCi?.instance)));
   probe(full?trCheckModel():peek(defs[131],safe(()=>W._Ba?._wAt?._bAt?.inst)));
   probe(full?bossFloorConfig():peek(defs[132],safe(()=>W._ft?._xUt?.ins)));
   probe(full?fashionPkgConfig():peek(defs[133],safe(()=>W._ft?._s$?.ins)));
   probe(full?maBossConfig():peek(defs[134],safe(()=>W._ft?._gci?.ins)));
   probe(full?bossMapConfig():peek(defs[135],safe(()=>W._ft?._$st?.ins)));
   probe(full?festivalSkillConfig():peek(defs[136],safe(()=>W._ft?._XZ?.ins)));
   probe(full?fairyEscort():peek(defs[137],safe(()=>W._Ba?._m8?._gmi?.ins)));
   probe(full?ftBossModel():peek(defs[138],safe(()=>W._Ba?._a1?._qvn?.inst)));
   probe(full?gatherWaveModel():peek(defs[139],safe(()=>W._Ba?._B_?._I_t?.ins)));
   probe(full?worldOverlord():peek(defs[140],safe(()=>W._Ba?._$d?._X_t?.ins)));
   probe(full?overlordState():peek(defs[141],safe(()=>W._Ba?._$d?._oet?.ins)));
   probe(full?exchangeConfig():peek(defs[142],safe(()=>W._ft?._oZ?.ins)));
   probe(full?quizAnswerModel():peek(defs[143],safe(()=>W._Ba?._vlt?._hcn?.ins)));
   probe(full?dbaoModel():peek(defs[144],safe(()=>W._Ba?._EEt?._OEt?.inst)));
   probe(full?partStrongModel():peek(defs[145],safe(()=>W._Ba?._Lk?._yQ?.instance)));
   probe(full?taskElementModel():peek(defs[146],safe(()=>W._Ba?._$qt?._tKt?.ins)));
   probe(full?petFeedConfig():peek(defs[147],safe(()=>W._ft?.__qt?.ins)));
   probe(full?lvConfig3():peek(defs[148],safe(()=>W._ft?._ryh?.ins)));
   probe(full?pingZhiConfig():peek(defs[149],safe(()=>W._ft?._Eqt?.ins)));
   probe(full?attrIndicesConfig():peek(defs[150],safe(()=>W._ft?._VKt?.ins)));
   probe(full?weekCardInfo():peek(defs[151],safe(()=>W._Ba?._MJ?._O0n?.ins)));
   probe(full?onlineRewardDic():peek(defs[152],safe(()=>W._Ba?._s6t?._e6t?.ins)));
   probe(full?memberSkillModel():peek(defs[153],safe(()=>W._Ba?._cm?._u3n?.ins)));
   probe(full?seveDayModel():peek(defs[154],safe(()=>W._Ba?._sj?._cFt?.instance)));
   probe(full?weekInfoModel():peek(defs[155],safe(()=>W._Ba?._Be?._Pe?.ins)));
   probe(full?monCardModel():peek(defs[156],safe(()=>W._Ba?._dJ?._pJ?.instance)));
   probe(full?scrollRewardModel():peek(defs[157],safe(()=>W._Ba?._g5n?._qAh?.instance)));
   probe(full?funNodesModel():peek(defs[158],safe(()=>W._Ba?._aFt?._uFt?.instance)));
   probe(full?taskListModel():peek(defs[159],safe(()=>W._Ba?._sBt?._uBt?.instance)));
   probe(full?weekPayModel():peek(defs[160],safe(()=>W._Ba?.__Ft?._pFt?.instance)));
   probe(full?killGradeModel():peek(defs[161],safe(()=>W._Ba?._eri?._Mri?.ins)));
   probe(full?xiangyaoModel():peek(defs[162],safe(()=>W._Ba?._eri?._Sri?.ins)));
   probe(full?payRewardModel():peek(defs[163],safe(()=>W._Ba?._oBt?._mBt?.ins)));
   probe(full?dcTaskModel():peek(defs[164],safe(()=>W._Ba?._iRt?._aRt?.ins)));
   probe(full?kuanghaiModel():peek(defs[165],safe(()=>W._Ba?._iRt?._uRt?.ins)));
   probe(full?emlDataModel():peek(defs[166],safe(()=>W._Ba?._dYt?._rpn?.ins)));
   probe(full?miningInfoModel():peek(defs[167],safe(()=>W._Ba?._n1?._k7?._eet?.ins)));
   probe(full?weekActive2():peek(defs[168],safe(()=>W._Ba?._Be?._Sln?.ins)));
   probe(full?payBroadcastModel():peek(defs[169],safe(()=>W._Ba?._oBt?._kBt?.ins)));
   probe(full?emailModel():peek(defs[170],safe(()=>W._Ba?._dYt?._pYt?.ins)));
   probe(full?unlockConfig():peek(defs[171],safe(()=>W._ft?._CY?.ins)));
   probe(full?huanhuaSkillConfig():peek(defs[172],safe(()=>W._ft?._Tyt?.ins)));
   probe(full?crossPvpConfig():peek(defs[173],safe(()=>W._ft?._lDt?.ins)));
   probe(full?petAbConfig():peek(defs[174],safe(()=>W._ft?._vqt?.ins)));
   probe(full?hurtListModel():peek(defs[175],safe(()=>W._Ba?._vf?._lf?.instance)));
   probe(full?pioneerModel():peek(defs[176],safe(()=>W._Ba?._of?._x_t?.ins)));
   probe(full?sceneTypeConfig():peek(defs[177],safe(()=>W._ft?._gZ?.inst)));
   probe(full?shuraArenaModel():peek(defs[178],safe(()=>W._Ba?._hE?._D1n?.inst)));
   probe(full?swimmingModel():peek(defs[179],safe(()=>W._Ba?._d_t?._aIt?.ins)));
   probe(full?gradeConfig():peek(defs[180],safe(()=>W._ft?._TZ?.ins)));
   probe(full?layerBossConfig():peek(defs[181],safe(()=>W._ft?._xat?.ins)));
   probe(full?dropConfig():peek(defs[182],safe(()=>W._ft?._pat?.ins)));
   probe(full?crossPvpBuffConfig():peek(defs[183],safe(()=>W._ft?._nqt?.ins)));
   probe(full?activateConfig():peek(defs[184],safe(()=>W._ft?._UZ?.ins)));
   probe(full?holdPosModel():peek(defs[185],safe(()=>W._Ba?._gg?._Z5t?.inst)));
   probe(full?crossPvpCamp():peek(defs[186],safe(()=>W._Ba?._gg?._Rhn?.ins)));
   probe(full?handFeedConfig():peek(defs[187],safe(()=>W._ft?._BKt?.ins)));
   probe(full?unlockConfig2():peek(defs[188],safe(()=>W._ft?._NY?.ins)));
   probe(full?fairyGoodsConfig():peek(defs[189],safe(()=>W._ft?._Ftt?.ins)));
   probe(full?makeCheckModel():peek(defs[190],safe(()=>W._Ba?._k6?._rRt?.ins)));
   probe(full?teamBossMvp():peek(defs[191],safe(()=>W._Ba?._a1?._Rvn?.ins)));
   probe(full?layerAwdConfig():peek(defs[192],safe(()=>W._ft?._uph?.ins)));
   probe(full?peakMatchModel():peek(defs[193],safe(()=>W._Ba?._Xit?._hst?.inst)));
   probe(full?trigramConfig():peek(defs[194],safe(()=>W._ft?._Esi?.ins)));
   probe(full?autoBuildModel():peek(defs[195],safe(()=>W._Ba?._j6?.__vt?.ins)));
   probe(full?rankTableConfig():peek(defs[196],safe(()=>W._ft?._Yrs?.ins)));
   probe(full?quickUseItemModel():peek(defs[197],safe(()=>W._Ba?._aJ?._hJ?.ins)));
   probe(full?vipLimitConfig():peek(defs[198],safe(()=>W._ft?._Bwt?.ins)));
   probe(full?quickUseEquipModel():peek(defs[199],safe(()=>W._Ba?._Lk?._Qan?.ins)));
   probe(full?infoByTypeConfig():peek(defs[200],safe(()=>W._ft?._MWi?.ins)));
   probe(full?prvChatModel():peek(defs[201],safe(()=>W._Ba?._iB?._C$?.ins)));
   probe(full?tarPointModel():peek(defs[202],safe(()=>W._Ba?._ze?._pmt?.ins)));
   probe(full?awardLvConfig():peek(defs[203],safe(()=>W._ft?._wZ?.ins)));
   probe(full?svipAwardModel():peek(defs[204],safe(()=>W._Ba?._ke?._bYt?.instance)));
   probe(full?minesRwdConfig():peek(defs[205],safe(()=>W._ft?._mNt?.ins)));
   probe(full?skillLvConfig():peek(defs[206],safe(()=>W._ft?._yvi?.ins)));
   probe(full?towerDefenseConfig():peek(defs[207],safe(()=>W._ft?._hSn?.ins)));
   probe(full?signModel():peek(defs[208],safe(()=>W._Ba?._BI?._ugt?.ins)));
   probe(full?marriageSeeking():peek(defs[209],safe(()=>W._Ba?._Yo?.__Gt?.ins)));
   probe(full?resonateConfig():peek(defs[210],safe(()=>W._ft?._Qqs?.ins)));
   probe(full?specialSkillConfig():peek(defs[211],safe(()=>W._ft?._NWi?.ins)));
   probe(full?goodsSkillConfig():peek(defs[212],safe(()=>W._ft?._MOi?.ins)));
   probe(full?videoRewardModel():peek(defs[213],safe(()=>W._Ba?._cm?._Y2n?.ins)));
   probe(full?seveDayAward():peek(defs[214],safe(()=>W._Ba?._sj?._vFt?.ins)));
   probe(full?dcTaskConfig():peek(defs[215],safe(()=>W._ft?._cki?.ins)));
   probe(full?popedTypesConfig():peek(defs[216],safe(()=>W._ft?._$Ah?.ins)));
   probe(full?vitalConfig():peek(defs[217],safe(()=>W._ft?._i$?.ins)));
   probe(full?bsRkRecordModel():peek(defs[218],safe(()=>W._Ba?._dJ?._N6t?.instance)));
   probe(full?passLevelGift():peek(defs[219],safe(()=>W._Ba?._g5n?.__5n?.instance)));
   probe(full?bigFlagConfig():peek(defs[220],safe(()=>W._ft?._QUh?.ins)));
   probe(full?fsRankDaily():peek(defs[221],safe(()=>W._Ba?._aFt?._rFt?.instance)));
   probe(full?investAwardModel():peek(defs[222],safe(()=>W._Ba?._sBt?._rBt?.instance)));
   probe(full?campScoreConfig():peek(defs[223],safe(()=>W._ft?.__ci?.ins)));
   probe(full?buyStateModel():peek(defs[224],safe(()=>W._Ba?._zY?._jY?.instance)));
   probe(full?rechargeTypeConfig():peek(defs[225],safe(()=>W._ft?._VY?.ins)));
   probe(full?killCountModel():peek(defs[226],safe(()=>W._Ba?._x5n?._LEh?.ins)));
   probe(full?bossIdsConfig():peek(defs[227],safe(()=>W._ft?._kEh?.ins)));
   probe(full?skillInfoConfig():peek(defs[228],safe(()=>W._ft?._OOi?.ins)));
   probe(full?typeLvConfig():peek(defs[229],safe(()=>W._ft?._DZ?.ins)));
   probe(full?idsByTypeConfig():peek(defs[230],safe(()=>W._ft?._obt?.ins)));
   probe(full?areaTableConfig():peek(defs[231],safe(()=>W._ft?._CEh?.ins)));
   probe(full?stageConfig():peek(defs[232],safe(()=>W._ft?._lGh?.ins)));
   probe(full?dicntGiftModel():peek(defs[233],safe(()=>W._Ba?._FBt?._EBt?.inst)));
   probe(full?vipCfgModel():peek(defs[234],safe(()=>W._Ba?._Nf?._Cf?.instance)));
   probe(full?cellRankConfig():peek(defs[235],safe(()=>W._ft?._uXs?.ins)));
   probe(full?lotteryModel():peek(defs[236],safe(()=>W._Ba?._LI?._E6a?.ins)));
   probe(full?recallConfig():peek(defs[237],safe(()=>W._ft?._JUh?.ins)));
   probe(full?bsEraConfig():peek(defs[238],safe(()=>W._ft?._ori?.ins)));
   probe(full?sIdConfig():peek(defs[239],safe(()=>W._ft?._fZ?.ins)));
   probe(full?fuhunLvConfig():peek(defs[240],safe(()=>W._ft?._Hqt?.ins)));
   probe(full?expenseConfig():peek(defs[241],safe(()=>W._ft?._YZ?.ins)));
   probe(full?equipIdsConfig():peek(defs[242],safe(()=>W._ft?._t$?.ins)));
   probe(full?arenaLayerConfig():peek(defs[243],safe(()=>W._ft?._yoh?.ins)));
   probe(full?refineAttrConfig():peek(defs[244],safe(()=>W._ft?._Dli?.ins)));
   probe(full?maxLevelConfig():peek(defs[245],safe(()=>W._ft?._YUh?.ins)));
   probe(full?bossCfgConfig2():peek(defs[246],safe(()=>W._ft?._MEh?.ins)));
   probe(full?fuhunSkillConfig():peek(defs[247],safe(()=>W._ft?._IKt?.ins)));
   probe(full?smeltInfoModel():peek(defs[248],safe(()=>W._Ba?._Ol?._M0n?.ins)));
   probe(full?awakeConfig():peek(defs[249],safe(()=>W._ft?._CZ?.ins)));
   probe(full?xTipsConfig():peek(defs[250],safe(()=>W._ft?._nXn?.ins)));
   probe(full?mainIdsConfig():peek(defs[251],safe(()=>W._ft?._sSn?.ins)));
   probe(full?scienceConfig():peek(defs[252],safe(()=>W._ft?._JW?.ins)));
   probe(full?bigTypeConfig():peek(defs[253],safe(()=>W._ft?._qZ?.ins)));
   probe(full?rechargeRpModel():peek(defs[254],safe(()=>W._Ba?._af?._qwt?.instance)));
   probe(full?mergeTimeModel():peek(defs[255],safe(()=>W._Ba?._zIt?._tLh?.ins)));
   probe(full?nextLvConfig():peek(defs[256],safe(()=>W._ft?._kZ?.ins)));
   probe(full?partLevelConfig():peek(defs[257],safe(()=>W._ft?._EZ?.ins)));
   probe(full?npcRankConfig():peek(defs[258],safe(()=>W._ft?._mci?.ins)));
   probe(full?expeditionMines():peek(defs[259],safe(()=>W._Ba?._n1?._k7?._hln?.ins)));
   probe(full?loginAwardModel():peek(defs[260],safe(()=>W._Ba?._ZEt?._hFt?.instance)));
   probe(full?rechargeRewardModel():peek(defs[261],safe(()=>W._Ba?._af?._hf?.instance)));
   probe(full?autoStrengthModel():peek(defs[262],safe(()=>W._Ba?._Dvt?._Hon?.ins)));
   probe(full?eightCopyModel():peek(defs[263],safe(()=>W._Ba?._t8?._Scn?.ins)));
   probe(full?strongestTeamModel():peek(defs[264],safe(()=>W._Ba?._T3?._E2n?.ins)));
   probe(full?oneKeyCheckModel():peek(defs[265],safe(()=>W._Ba?._B_t?._KLt?.ins)));
   probe(full?mythicalAnimalModel():peek(defs[266],safe(()=>W._Ba?._dP?._l0n?.ins)));
   probe(full?extraAwardModel():peek(defs[267],safe(()=>W._Ba?._F_t?._E_t?.ins)));
   probe(full?rpKeyStateModel():peek(defs[268],safe(()=>W._Ba?._Ic?._Xo?._Ko?.instance)));
   probe(full?skillHandbookModel():peek(defs[269],safe(()=>W._Ba?._tYt?._aYt?.inst)));
   probe(full?storeDataModel():peek(defs[270],safe(()=>W._Ba?._Iwt?._Dwt?.instance)));
   probe(full?auctionShopModel():peek(defs[271],safe(()=>W._Ba?._Iwt?._rLt?.instance)));
   probe(full?arenaCfgConfig():peek(defs[272],safe(()=>W._ft?._KXh?.ins)));
   probe(full?nodeInfoModel():peek(defs[273],safe(()=>W._Ba?._ZEt?._$Et?.instance)));
   probe(full?cfgBytypeConfig():peek(defs[274],safe(()=>W._ft?._JEt?.ins)));
   probe(full?baseAttrConfig():peek(defs[275],safe(()=>W._ft?._Q8t?.ins)));
   probe(full?firstBossModel():peek(defs[276],safe(()=>W._Ba?._t8?._w_t?.ins)));
   probe(full?bossCfgPosModel():peek(defs[277],safe(()=>W._Ba?._T3?._G_t?.instance)));
   probe(full?mcRewardConfig():peek(defs[278],safe(()=>W._ft?._Cdh?.ins)));
   probe(full?skillPureConfig():peek(defs[279],safe(()=>W._ft?._Iqt?.ins)));
   probe(full?fuhunTypeConfig():peek(defs[280],safe(()=>W._ft?._pLi?.ins)));
   probe(full?initiativeRedModel():peek(defs[281],safe(()=>W._Ba?._tYt?._hYt?.inst)));
   probe(full?objListModel():peek(defs[282],safe(()=>W._Ba?._We?._eJ?.inst)));
   probe(full?followStageModel():peek(defs[283],safe(()=>W._Ba?._vlt?._llt?.ins)));
   probe(full?csmRewardConfig():peek(defs[284],safe(()=>W._ft?._vZ?.ins)));
   probe(full?payRewardRunModel():peek(defs[285],safe(()=>W._Ba?._EEt?._GEt?.inst)));
   probe(full?fightFourModel():peek(defs[286],safe(()=>W._Ba?._Dd?._C3n?.ins)));
   probe(full?keepOutModel():peek(defs[287],safe(()=>W._Ba?._T_t?._k_t?.ins)));
   probe(full?pvnChallengeModel():peek(defs[288],safe(()=>W._Ba?._T_t?._O3n?.ins)));
   probe(full?ruleAwardConfig():peek(defs[289],safe(()=>W._ft?._UAh?.ins)));
   probe(full?buildPetConfig():peek(defs[290],safe(()=>W._ft?._Gdt?.ins)));
   probe(full?npcTargetPosModel():peek(defs[291],safe(()=>W._Ba?._Dd?._Kpt?.inst)));
   probe(full?tianguanMgcModel():peek(defs[292],safe(()=>W._Ba?._ogt?._egt?.inst)));
   probe(full?nameModel():peek(defs[293],safe(()=>W._Ba?._a2t?._P3n?.ins)));
   probe(full?unlockConfig3():peek(defs[294],safe(()=>W._ft?._AY?.ins)));
   probe(full?skillPureConfig2():peek(defs[295],safe(()=>W._ft?._CBn?.ins)));
   probe(full?cmNamespace():peek(defs[296],safe(()=>W._Ba?._cm)));
   probe(full?icNamespace():peek(defs[297],safe(()=>W._Ba?._Ic)));
   probe(full?xfNamespace():peek(defs[298],safe(()=>W._Ba?._xf)));
   probe(full?ibNamespace():peek(defs[299],safe(()=>W._Ba?._iB)));
   probe(full?q9Namespace():peek(defs[300],safe(()=>W._Ba?._Q9)));
   probe(full?zwNamespace():peek(defs[301],safe(()=>W._Ba?._zw)));
   probe(full?w8tNamespace():peek(defs[302],safe(()=>W._Ba?._W8t)));
   probe(full?panelListClass():peek(defs[303],safe(()=>W._Ba?._s6t?._XWn)));
   probe(full?panelItemsClass():peek(defs[304],safe(()=>W._Ba?._d6t?._MBn)));
   probe(full?showUiClass():peek(defs[305],safe(()=>W._Ba?._k6?._Rji)));
   const paths={},out={};
   for(let i=0;i<defs.length;i++){
     const def=defs[i],path=cache[def.kind].path,obj=objs[i];
     paths[def.kind]=path;
     out[def.kind]=!obj?'missing':!path||path===def.path?'native':'fallback';
   }
   const res=resources();
   // Fingerprint = đường đã giải + hash version.bin. Đổi so với lần status
   // trước (kể cả qua hot-reload, lưu trên window) = dấu hiệu game update
   // hoặc native vừa đổi tên; monitor chỉ cần so một chuỗi.
   const fpSource=Object.values(paths).join('|')+'#'+(res.versionBinHash??'');
   let h=5381;for(let i=0;i<fpSource.length;i++)h=((h<<5)+h+fpSource.charCodeAt(i))>>>0;
   const fingerprint=h.toString(16);
   const prev=safe(()=>W.__KVPV_NATIVE_FP);
   const changed=!!prev&&prev!==fingerprint;
   safe(()=>{W.__KVPV_NATIVE_FP=fingerprint;});
   out.paths=paths;
   out.scans={...scans};
   out.resources=res;
   out.fingerprint=fingerprint;
   out.changed=changed;
   return out;
 })),"status");
 // Thứ tự key KVPV_NATIVE giữ nguyên như trước: ba resolver gốc,
 // selectorRows/status, sceneClass/sceneId, phần còn lại theo registry.
/* ---- [6] api + KVPV_NATIVE ---- */
 const api={};
 for(const def of defs){
   api[def.kind]=def.resolve;
   if(def.kind==='panelManager'){api.selectorRows=selectorRows;api.status=status;}
   if(def.kind==='sceneClass')api.sceneId=sceneId;
 }
 api.resources=resources;
 W.KVPV_NATIVE=Object.freeze(api);
})),""))();
}
export {getKVPV_NATIVE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_NATIVE(){return globalThis.KVPV_NATIVE;},
});
