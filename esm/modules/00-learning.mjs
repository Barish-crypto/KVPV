/* ===== KVPV SRC =====
 * Lõi tự học/thích nghi (làn 14, 2026-12-20). KVPV_LEARNING.
 * Không phải AGI: một bandit UCB dùng chung + nhật ký chẩn đoán kẹt +
 * học lịch sự kiện + lập kế hoạch ngày, học CHỈ từ kết quả server xác
 * nhận (confirmed===true). Mầm đã có: TH_UCB/BASIC_UCB ở 08,
 * SKILL_UCB ở 50 — module này gom cơ chế thành một cửa để companion,
 * vị trí đứng, thứ tự daily dùng chung và nhớ qua phiên (IndexedDB
 * kvpv.learning.v1 như quiz 60, localStorage dự phòng).
 * An toàn: domain allowlist (không học tiêu tiền/mở đồ hiếm), reward
 * kẹp biên, bonus khám phá có trần, arm lạ không bao giờ được chọn,
 * snapshot/restore/reset để quay lui, không guard chặn ai.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo: LIMITS, trạng thái S, đồng hồ server
 *   2. Thống kê nhánh (armStats, journalStats, discoveryCounts)
 *   3. Journal + armKey
 *   4. Tiến độ mục tiêu (goalProgress)
 *   5. Nhận thức native + autoGoal
 *   6. So sánh bóng (shadowCompare) + ingestReasons
 *   7. Nhịp não (brainTick)
 *   8. Báo cáo lệch + goalReport + summary
 *   9. Xuất journal + plannerFeed
 *   10. Tự kiểm (selfTest)
 *   11. Lưu / tải + KVPV_LEARNING
 *   12. api công khai
 */
export function call_KVPV_LEARNING_observe(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["observe"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.observe is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_rank(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["rank"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.rank is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_pick(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["pick"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.pick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_noteReason(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["noteReason"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.noteReason is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_diagnose(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["diagnose"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.diagnose is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_observeEvent(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["observeEvent"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.observeEvent is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_predictEvent(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["predictEvent"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.predictEvent is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_planDay(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["planDay"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.planDay is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_status(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_snapshot(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["snapshot"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.snapshot is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_restore(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["restore"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.restore is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_reset(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["reset"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.reset is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_perceive(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["perceive"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.perceive is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_setGoal(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["setGoal"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.setGoal is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_planGoal(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["planGoal"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.planGoal is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_discover(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["discover"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.discover is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LEARNING_selfEvaluate(...args){const target=globalThis["KVPV_LEARNING"];const fn=globalThis["KVPV_LEARNING"]?.["selfEvaluate"];if(typeof fn!=='function')throw Error("KVPV_LEARNING.selfEvaluate is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;let __esmLocal1;let __esmLocal2;let __esmLocal3;let __esmLocal4;
let __esmLocal5;let __esmLocal6;let __esmLocal7;let __esmLocal8;let __esmLocal9;
let __esmLocal10;let __esmLocal11;let __esmLocal12;let __esmLocal13;let __esmLocal14;let __esmLocal15;let __esmLocal16;let __esmLocal17;
export {__esmLocal0 as local_anonymous_1};
export {__esmLocal1 as local_observe_1};
export {__esmLocal2 as local_rank_2};
export {__esmLocal3 as local_pick_3};
export {__esmLocal4 as local_noteReason_4};
export {__esmLocal5 as local_diagnose_5};
export {__esmLocal6 as local_observeEvent_6};
export {__esmLocal7 as local_predictEvent_7};
export {__esmLocal8 as local_planDay_8};
export {__esmLocal9 as local_status_9};
export {__esmLocal10 as local_snapshot_10};
export {__esmLocal11 as local_restore_11};
export {__esmLocal12 as local_reset_12};
export {__esmLocal13 as local_perceive_13};
export {__esmLocal14 as local_setGoal_14};
export {__esmLocal15 as local_planGoal_15};
export {__esmLocal16 as local_discover_16};
export {__esmLocal17 as local_selfEvaluate_17};
/* ---- [1] Khởi tạo: LIMITS, trạng thái S, đồng hồ server ---- */
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';const W=window;
 const DOMAINS=new Set(['skill','companion','position','daily-order','event','strategy']);
 const LIMITS={reward:1e9,arms:4000,journal:200,reasons:500,events:200,exploreCap:1,halfLifeDays:14};
 const STRATEGIES=['retry_alternate_path','reset_module_state','switch_target_or_scene','backoff_then_resume','escalate_priority'];
 const DAY_MS=86400000;
 const S={enabled:true,arms:Object.create(null),armCount:0,reasons:Object.create(null),events:Object.create(null),
   journal:[],observed:0,rejected:0,networkSkips:0,diagnoses:0,persist:'none',lastError:'',loaded:false,
   perception:null,perceptionHistory:[],goals:Object.create(null),discoveries:Object.create(null),shadow:Object.create(null),
   brainTicks:0,lastBrainTickAt:0,brainTickLastMs:0,brainTickMaxMs:0,brainTickTotalMs:0,
   eventSeen:Object.create(null),dailyJob:null,posPrev:null,
   plannerReadySeen:undefined,trustSeen:undefined,evQualitySeen:undefined,
   perceptionStaleSeen:undefined,evStaleSeen:undefined};
 const keyOf=v=>String(v??'').trim().slice(0,80);
 // Client bundle: _Sa.svrTime = server epoch + RTT/2, refreshed every 60s
 // (Laya.timer.once(6e4)). Event schedules/decay/day plans must run on
 // server clock, not the tab clock, or a skewed PC clock poisons lessons.
 const serverNow=()=>{const sv=Number(W._Sa?.svrTime);return Number.isFinite(sv)&&sv>0?sv:Date.now();};
 const clockSkewMs=()=>{const sv=Number(W._Sa?.svrTime);return Number.isFinite(sv)&&sv>0?sv-Date.now():null;};
 const perceptionStaleNow=()=>S.perception?.at==null||serverNow()-S.perception.at>180000;
 const contradictionNow=()=>(S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved');
 const signalHealthNow=()=>{const total=S.observed+S.rejected;if(!total)return 'unknown';
   const ratio=S.observed/total;return ratio>=0.9?'clean':ratio>=0.5?'mixed':'noisy';};
 const brainHealthNow=()=>{if(!S.brainTicks)return 'unknown';
   const avg=S.brainTickTotalMs/S.brainTicks;return avg>50?'heavy':avg>10?'ok':'light';};
 const cleanRatioNow=fb=>S.observed+S.rejected?S.observed/(S.observed+S.rejected):fb;
 const armsCount=()=>S.armCount;
 const trustLabelOf=t=>t>=0.8?'high':t>=0.5?'medium':'low';
 // Thống kê arm/journal/discovery trong MỘT vòng quét: trước đây
 // plannerFeed/summary/selfTest gọi hàng chục helper, mỗi helper lại
 // quét toàn bộ arms (tới 4000) + journal — chẩn đoán tự nó thành tải.
/* ---- [2] Thống kê nhánh (armStats, journalStats, discoveryCounts) ---- */
 function armStats(now){
   const st={count:0,volatile:0,byDomain:{},newestAt:0,
     stale14:0,expired30:0,fresh1:0,ageDaysSum:0,dailyOrder:false};
   for(const a of Object.values(S.arms)){
     st.count++;
     st.byDomain[a.domain]=(st.byDomain[a.domain]||0)+1;
     if(a.domain==='daily-order')st.dailyOrder=true;
     if((a.vol||0)>=1)st.volatile++;
     const lastAt=a.lastAt||0;if(lastAt>st.newestAt)st.newestAt=lastAt;
     const ageMs=now-lastAt;
     if(ageMs>14*DAY_MS)st.stale14++;
     if(ageMs>30*DAY_MS)st.expired30++;
     if(ageMs<=DAY_MS)st.fresh1++;
     st.ageDaysSum+=Math.max(0,ageMs/DAY_MS);
   }
   st.activeDomains=Object.keys(st.byDomain).length;
   st.evStale=st.count>0&&st.stale14/st.count>0.5;
   st.metaShift=st.count>0&&st.volatile/st.count>0.3;
   st.staleLearning=st.count>0&&now-st.newestAt>7*DAY_MS;
   return st;
 }
 function journalStats(now){
   const counts=Object.create(null),recent=Object.create(null);
   for(const j of S.journal){
     counts[j.kind]=(counts[j.kind]||0)+1;
     if(now-(j.at||0)<3600000)recent[j.kind]=(recent[j.kind]||0)+1;
   }
   const last=S.journal[S.journal.length-1]||null;
   return {counts,flap:kind=>(recent[kind]||0)>=3,kinds:Object.keys(counts).length,
     size:S.journal.length,last,
     ageDays:S.journal.length?Math.max(0,(now-(S.journal[0].at||now))/DAY_MS):0,
     lastAgeMs:last?Math.max(0,now-(last.at||now)):null};
 }
 function discoveryCounts(){
   let total=0,unknown=0,frequentUnknown=0;
   for(const d of Object.values(S.discoveries)){
     total++;if(!d.classified){unknown++;if((d.seen||0)>=20)frequentUnknown++;}
   }
   return {total,unknown,frequentUnknown};
 }
 // Currency ids seen in client getMoneyById calls: 90140001 gold
 // (goldNotEnghAlert), 90530001 skill-up currency.
 const CURRENCY_IDS={'90140001':'gold','90530001':'skillCurrency'};
 const clampReward=v=>Math.max(-LIMITS.reward,Math.min(LIMITS.reward,v));
/* ---- [3] Journal + armKey ---- */
 const armKey=(d,c,a)=>d+'|'+c+'|'+a;
 function journal(kind,detail){
   S.journal.push({at:Date.now(),kind,...detail});
   if(S.journal.length>LIMITS.journal)S.journal.splice(0,S.journal.length-LIMITS.journal);
 }
 // Chỉ học từ kết quả server xác nhận. Đoán/chat/log chưa xác nhận bị từ
 // chối và đếm riêng để đo được tỉ lệ tín hiệu sạch.
 const observe=__captureESMFunction((__esmLocal1=((input)=>{
   const domain=keyOf(input?.domain),context=keyOf(input?.context)||'default',arm=keyOf(input?.arm);
   const reward=Number(input?.reward);
   // Fail mạng (vòng 83): disconnect không phải lỗi cơ chế,
   // không học reward đó. Caller gắn cause:'network'.
   if(input?.cause==='network'){S.networkSkips++;return {ok:false,reason:'network_cause'};}
   if(!S.enabled||input?.confirmed!==true||!DOMAINS.has(domain)||!arm||!Number.isFinite(reward)){
     S.rejected++;return {ok:false,reason:!S.enabled?'disabled':input?.confirmed!==true?'unconfirmed':!DOMAINS.has(domain)?'domain_not_allowed':'invalid'};
   }
   const k=armKey(domain,context,arm);
   let row=S.arms[k];
   if(!row){
     if(S.armCount>=LIMITS.arms){
       // Trần bộ nhớ: bỏ arm cũ nhất chưa dùng lâu nhất, không chặn học mới.
       let oldestKey=null,oldestAt=Infinity;
       for(const [kk,v] of Object.entries(S.arms))if(v.lastAt<oldestAt){oldestAt=v.lastAt;oldestKey=kk;}
       if(oldestKey){delete S.arms[oldestKey];S.armCount--;}
     }
     row=S.arms[k]={domain,context,arm,n:0,sum:0,ema:0,lastAt:0};S.armCount++;
   }
   const r=clampReward(reward);
   row.n++;row.sum+=r;row.lastAt=Number(input?.at)||serverNow();
   const alpha=Math.max(0.05,Math.min(0.5,1/row.n));
   const prevEma=row.ema;
   row.ema=row.n===1?r:row.ema+alpha*(r-row.ema);
   // Độ biến động reward (vòng 29): meta càng nhảy, bài cũ càng nhanh
   // hết hạn — half-life thích nghi thay hằng số 14 ngày.
   const dev=row.n===1?0:Math.abs(r-prevEma)/Math.max(1,Math.abs(prevEma));
   row.vol=row.n===1?0:(row.vol||0)+alpha*(dev-(row.vol||0));
   S.observed++;scheduleSave();
   return {ok:true,n:row.n,ema:row.ema};
 })),"observe");
 // UCB như 08/50: mean co về prior bằng pseudo-count, bonus sqrt(log N/n)
 // có trần exploreCap*max(|mean|,|prior|,1). Mẫu cũ decay theo half-life
 // để meta đổi (update game) không bị bài học cũ khoá chặt.
 const rank=__captureESMFunction((__esmLocal2=((domain,context,arms,opts)=>{
   const d=keyOf(domain),c=keyOf(context)||'default';
   const list=(Array.isArray(arms)?arms:[]).map(a=>typeof a==='object'?{arm:keyOf(a.arm??a.id),prior:Number(a.prior)||0}:{arm:keyOf(a),prior:0}).filter(a=>a.arm);
   // Explore thích nghi (vòng 25, không chấp kiến hằng số 0.35):
   // arm càng phân tán/khó phân biệt thì khám phá nhiều, đã rõ thắng
   // thua thì giảm — đo từ chính dữ liệu context này.
   let explore=opts?.explore===undefined?null:Math.max(0,Math.min(2,Number(opts.explore)||0));
   // Pseudo thích nghi (vòng 28): prior có nguồn thật (cha/catalog)
   // thì co mạnh về prior, prior 0 thì gần như không co — tránh kéo
   // mean về 0 chỉ vì hằng số 4.
   const pseudoBase=opts?.pseudo===undefined?null:Math.max(0,Number(opts.pseudo)||0);
   const now=Number(opts?.now)||serverNow();
   // Context phân cấp (vòng 23): context con 'basic:map123' ít mẫu
   // thì mượn prior từ context cha 'basic' thay vì prior 0.
   const parentContext=c.includes(':')?c.split(':')[0]:null;
   const rows=[],pseudos=[];
   let total=0,measured=0,meanSum=0;
   for(let {arm,prior} of list){
     const row=S.arms[armKey(d,c,arm)];
     if((!row||row.n<3)&&parentContext){
       const parent=S.arms[armKey(d,parentContext,arm)];
       if(parent&&parent.n>=(row?.n||0))prior=parent.ema;
     }
     let n=0,mean=prior;
     if(row){
       const ageDays=Math.max(0,(now-row.lastAt)/DAY_MS);
       const halfLife=Math.max(3,Math.min(30,LIMITS.halfLifeDays/(1+(row.vol||0)*4)));
       n=row.n*Math.pow(0.5,ageDays/halfLife);
     }
     const pseudo=pseudoBase??(prior!==0?8:1);
     if(row)mean=(n*row.ema+pseudo*prior)/(n+pseudo||1);
     pseudos.push(pseudo);total+=n;
     if(row?.n>0){measured++;meanSum+=mean;}
     rows.push({arm,prior,n:row?row.n:0,effectiveN:n,mean,ema:row?row.ema:null,lastAt:row?row.lastAt:0});
   }
   if(explore===null){
     if(measured>=2){const m=meanSum/measured;let varSum=0;
       for(const r of rows)if(r.n>0)varSum+=(r.mean-m)**2;
       const cv=m!==0?Math.sqrt(varSum/measured)/Math.abs(m):1;
       explore=Math.max(0.1,Math.min(0.8,0.15+cv*0.5));
     }else explore=0.35;
   }
   const logTotal=Math.log(total+2);
   for(let i=0;i<rows.length;i++){
     const r=rows[i];
     const scale=Math.max(Math.abs(r.mean),Math.abs(r.prior),1);
     const bonus=explore*scale*Math.sqrt(logTotal/(r.effectiveN+pseudos[i]+1));
     r.bonus=Math.min(bonus,LIMITS.exploreCap*scale);
     r.ucb=r.mean+r.bonus;
   }
   return rows.sort((a,b)=>b.ucb-a.ucb||b.mean-a.mean||String(a.arm).localeCompare(String(b.arm)));
 })),"rank");
 const pick=__captureESMFunction((__esmLocal3=((domain,context,arms,opts)=>{
   const rows=rank(domain,context,arms,opts);
   return rows.length?{arm:rows[0].arm,ucb:rows[0].ucb,mean:rows[0].mean,n:rows[0].n,ranked:rows}:null;
 })),"pick");
 // Chẩn đoán kẹt: cùng module+reason lặp >=5 lần trong 10 phút là mẫu
 // kẹt; mỗi đợt chẩn đoán xoay một chiến lược thoát khác, ghi journal để
 // làn khác đọc. Không tự chặn module nào — chỉ đề xuất chiến lược.
 const noteReason=__captureESMFunction((__esmLocal4=((module,reason,at)=>{
   const mod=keyOf(module),why=keyOf(reason),k=mod+'|'+why;if(k==='|')return {ok:false};
   const now=Number(at)||Date.now();
   const row=S.reasons[k]||(S.reasons[k]={module:mod,reason:why,hits:[],episodes:0,lastDiagnosisAt:0});
   row.hits=row.hits.filter(t=>now-t<=600000);row.hits.push(now);
   if(Object.keys(S.reasons).length>LIMITS.reasons){
     let oldest=null;for(const [kk,v] of Object.entries(S.reasons))if(kk!==k&&(!oldest||(v.hits.at(-1)||0)<(oldest[1].hits.at(-1)||0)))oldest=[kk,v];
     if(oldest)delete S.reasons[oldest[0]];
   }
   let diagnosis=null;
   // Cooldown chẩn đoán thích nghi (vòng 32): pattern từng thoát
   // được (episode>1 mà vẫn quay lại ít) thì chẩn đoán sớm hơn.
   const cooldown=row.episodes>=3?900000:row.episodes===0?600000:300000;
   if(row.hits.length>=5&&now-row.lastDiagnosisAt>cooldown){
     row.episodes++;row.lastDiagnosisAt=now;S.diagnoses++;
     // Chiến lược thoát kẹt học từ kết quả thật (vòng 14): có mẫu thì
     // bandit chọn theo reason, chưa có thì xoay vòng như cũ.
     const ranked=rank('strategy',row.reason,STRATEGIES);
     const learned=ranked.reduce((sum,r)=>sum+r.n,0)>=3?ranked[0]:null;
     diagnosis={module:row.module,reason:row.reason,count:row.hits.length,episode:row.episodes,
       strategy:learned?.arm||STRATEGIES[(row.episodes-1)%STRATEGIES.length]};
     row.pending={strategy:diagnosis.strategy,at:now,hitsAt:row.hits.length};
     journal('stuck_diagnosis',diagnosis);scheduleSave();
   }
   return {ok:true,count:row.hits.length,diagnosis};
 })),"noteReason");
 const diagnose=__captureESMFunction((__esmLocal5=(()=>Object.values(S.reasons)
   .filter(r=>r.hits.length>=3)
   .map(r=>({module:r.module,reason:r.reason,count:r.hits.length,episodes:r.episodes,
     strategy:STRATEGIES[Math.max(0,r.episodes-1)%STRATEGIES.length]}))
   .sort((a,b)=>b.count-a.count))),"diagnose");
 // Học lịch sự kiện từ mốc bắt đầu server xác nhận: median khoảng cách
 // giữa các lần + độ tin cậy theo số mẫu và độ lệch.
 const observeEvent=__captureESMFunction((__esmLocal6=((id,at,confirmed)=>{
   const k=keyOf(id),t=Number(at);
   if(confirmed!==true||!k||!Number.isFinite(t)||t<=0){S.rejected++;return {ok:false,reason:confirmed!==true?'unconfirmed':'invalid'};}
   let row=S.events[k];
   if(!row){
     if(Object.keys(S.events).length>=LIMITS.events){
       let oldestKey=null,oldestAt=Infinity;
       for(const [kk,v] of Object.entries(S.events)){const last=v.starts.at(-1)||0;
         if(last<oldestAt){oldestAt=last;oldestKey=kk;}}
       if(oldestKey)delete S.events[oldestKey];
     }
     row=S.events[k]={id:k,starts:[]};
   }
   if(!row.starts.includes(t)){row.starts.push(t);row.starts.sort((a,b)=>a-b);
     if(row.starts.length>50)row.starts.splice(0,row.starts.length-50);}
   scheduleSave();
   return {ok:true,samples:row.starts.length,...predictEvent(k,t)};
 })),"observeEvent");
 const predictEvent=__captureESMFunction((__esmLocal7=((id,now)=>{
   const row=S.events[keyOf(id)];
   if(!row||row.starts.length<2)return {nextAt:null,confidence:0,samples:row?row.starts.length:0};
   const gaps=[];let gapSum=0;
   for(let i=1;i<row.starts.length;i++){const g=row.starts[i]-row.starts[i-1];gaps.push(g);gapSum+=g;}
   const mean=gapSum/gaps.length;
   let varSum=0;for(const g of gaps)varSum+=(g-mean)**2;
   const cv=mean>0?Math.sqrt(varSum/gaps.length)/mean:1;
   gaps.sort((a,b)=>a-b);
   const median=gaps[Math.floor(gaps.length/2)];
   let nextAt=row.starts.at(-1)+median;
   const t=Number(now)||serverNow();
   if(median>0)while(nextAt<=t)nextAt+=median;
   // Cửa sổ dự đoán (vòng 34, chánh niệm): không giả vờ chính xác
   // điểm, trả khoảng ±cv*median để planner chừa đệm.
   const spread=Math.round(median*Math.min(cv,1));
   return {nextAt,windowStart:nextAt-spread,windowEnd:nextAt+spread,intervalMs:median,samples:row.starts.length,
     confidence:Math.max(0,Math.min(1,(1-Math.min(cv,1))*Math.min(1,gaps.length/5)))};
 })),"predictEvent");
 // Kế hoạch ngày: greedy theo slack (deadline gần trước) rồi mật độ giá
 // trị/phút; giá trị lấy từ task.value hoặc reward/phút đã học ở domain
 // daily-order. Task không vừa cửa sổ bị bỏ kèm lý do, không im lặng.
 const planDay=__captureESMFunction((__esmLocal8=((tasks,opts)=>{
   const startMin=Number(opts?.startMin)||0;
   const list=[];
   for(const t of (Array.isArray(tasks)?tasks:[])){
     const id=keyOf(t?.id);if(!id)continue;
     const learned=S.arms[armKey('daily-order','default',id)];
     // Giá trị thận trọng (vòng 33, quản gia): việc biến động cao
     // bị chiết khấu theo vol, ưu tiên việc chắc chắn trong ngày.
     const raw=Number.isFinite(Number(t?.value))?Number(t.value):(learned?learned.ema:0);
     const value=raw/(1+(learned?.vol||0));
     const estMin=Math.max(1,Number(t?.estMin)||30);
     list.push({id,estMin,
       windowStart:Number(t?.windowStart)||0,windowEnd:Number.isFinite(Number(t?.windowEnd))?Number(t.windowEnd):1440,
       value,density:value/estMin});
   }
   list.sort((a,b)=>(a.windowEnd-a.estMin)-(b.windowEnd-b.estMin)||b.density-a.density);
   let cursor=startMin;const plan=[],skipped=[];
   for(const t of list){
     const begin=Math.max(cursor,t.windowStart);
     if(begin+t.estMin<=t.windowEnd){plan.push({...t,begin,end:begin+t.estMin});cursor=begin+t.estMin;}
     else skipped.push({id:t.id,reason:'window_missed',windowEnd:t.windowEnd,earliestEnd:begin+t.estMin});
   }
   journal('plan_day',{planned:plan.length,skipped:skipped.length});
   return {plan,skipped,finishMin:cursor};
 })),"planDay");

 // --- Bộ não game tổng quát (Abigail làm rõ 2026-12-20: AGI trong game) ---
 // 1) Nhận thức toàn cục: snapshot nhân vật/map/túi/quest/sự kiện/kinh tế
 //    do module chủ cung cấp (đã đọc từ server/native), lõi chỉ diff/đo.
 const PERCEIVE_FIELDS=['level','exp','power','hp','hpMax','mapId','bagFree','questDone','questTotal','eventActive','gold','ingot','jade','skillCurrency'];
 const perceive=__captureESMFunction((__esmLocal13=((input)=>{
   const now=Number(input?.at)||serverNow();const snap={at:now,clockSkewMs:clockSkewMs()};
   let present=0;
   for(const f of PERCEIVE_FIELDS){const v=Number(input?.[f]);if(Number.isFinite(v)){snap[f]=v;present++;}}
   if(input?.currency)for(const [cid,field] of Object.entries(CURRENCY_IDS)){
     if(snap[field]!==undefined)continue;
     const v=Number(input.currency[cid]);if(Number.isFinite(v)){snap[field]=v;present++;}}
   if(input?.sceneType!==undefined)snap.sceneType=keyOf(input.sceneType);
   // Hai acc (vòng 87): actorId đổi = tab/acc khác, không trộn học.
   if(input?.actorId!==undefined)snap.actorId=keyOf(input.actorId);
   const prev=S.perception;const deltas={};const anomalies=[];
   if(prev)for(const f of PERCEIVE_FIELDS)if(snap[f]!==undefined&&prev[f]!==undefined&&snap[f]!==prev[f])deltas[f]=snap[f]-prev[f];
   if(prev?.actorId&&snap.actorId&&prev.actorId!==snap.actorId)anomalies.push('actor_changed');
   if(deltas.ingot<0||deltas.jade<0)anomalies.push('currency_decrease'); // watchdog 02 vẫn là chủ halt
   if(snap.hpMax>0&&snap.hp/snap.hpMax<0.2)anomalies.push('hp_low');
   // Mâu thuẫn lịch sử (vòng 101): level/power tụt mạnh bất thường.
   if(deltas.level<0)anomalies.push('level_decrease');
   if(prev?.power>0&&snap.power!==undefined&&snap.power<prev.power*0.5)anomalies.push('power_halved');
   if(snap.bagFree!==undefined&&snap.bagFree<=5)anomalies.push('bag_almost_full'); // ngưỡng dung luyện rank7 (Abigail 21/12 tối)
   if(prev&&snap.mapId!==undefined&&prev.mapId!==undefined&&snap.mapId!==prev.mapId)anomalies.push('map_changed');
   snap.completeness=present/PERCEIVE_FIELDS.length;
   S.perception=snap;S.perceptionHistory.push(snap);
   if(S.perceptionHistory.length>288)S.perceptionHistory.splice(0,S.perceptionHistory.length-288);
   scheduleSave();
   snap.anomalies=anomalies;
   return {ok:true,completeness:present/PERCEIVE_FIELDS.length,deltas,anomalies,snapshot:snap};
 })),"perceive");
 // 2) Mục tiêu dài hạn tự đặt + phân rã: tiến độ và ETA từ tốc độ đo thật
 //    trong perceptionHistory (slope), không đoán.
 const setGoal=__captureESMFunction((__esmLocal14=((goal)=>{
   const id=keyOf(goal?.id),metric=keyOf(goal?.metric),target=Number(goal?.target);
   if(!id||!PERCEIVE_FIELDS.includes(metric)||!Number.isFinite(target))return {ok:false,reason:'invalid_goal'};
   S.goals[id]={id,metric,target,deadline:Number(goal?.deadline)||null,createdAt:Date.now()};
   journal('goal_set',{id,metric,target});scheduleSave();
   return {ok:true,goal:S.goals[id]};
 })),"setGoal");
 // Tiến độ/ETA thuần đo, không kèm planDay: goalReport/plannerFeed gọi
 // mỗi tick mà planDay ghi journal — trước đây báo cáo tự spam journal
 // plan_day và đẩy mất chẩn đoán thật khỏi vòng 200 mục.
/* ---- [4] Tiến độ mục tiêu (goalProgress) ---- */
 const goalProgress=(goal)=>{
   const cur=S.perception?.[goal.metric];
   let first=null,last=null;
   for(const h of S.perceptionHistory)if(Number.isFinite(h[goal.metric])){if(!first)first=h;last=h;}
   let ratePerDay=null,etaDays=null;
   if(first&&last&&first!==last){const dt=(last.at-first.at)/DAY_MS;
     if(dt>0){ratePerDay=(last[goal.metric]-first[goal.metric])/dt;
       if(ratePerDay>0&&Number.isFinite(cur))etaDays=Math.max(0,(goal.target-cur)/ratePerDay);}}
   const progress=Number.isFinite(cur)&&goal.target!==0?Math.max(0,Math.min(1,cur/goal.target)):null;
   return {current:cur??null,progress,ratePerDay,etaDays};
 };
 const planGoal=__captureESMFunction((__esmLocal15=((id,tasks,opts)=>{
   const goal=S.goals[keyOf(id)];if(!goal)return {ok:false,reason:'unknown_goal'};
   const {current,progress,ratePerDay,etaDays}=goalProgress(goal);
   return {ok:true,goal,current,progress,ratePerDay,etaDays,
     onTrack:etaDays===null?null:(!goal.deadline||Date.now()+etaDays*DAY_MS<=goal.deadline),
     day:planDay(tasks||[],opts)};
 })),"planGoal");
 // 4) Khám phá tính năng mới khi game update: panel/scene lạ được ghi
 //    nhận + đếm novelty; chỉ đề xuất quan sát an toàn, không tự mở/bấm
 //    thứ chưa biết (có thể là panel tiêu tiền như đấu giá 903).
 const discover=__captureESMFunction((__esmLocal16=((kind,id,meta)=>{
   const kindKey=keyOf(kind),idKey=keyOf(id),k=kindKey+'|'+idKey;if(k==='|')return {ok:false};
   const now=Date.now();
   let row=S.discoveries[k];
   if(row&&now-(row.lastSeen||0)<60000&&!meta?.classified)
     return {ok:true,novel:false,seen:row.seen,classified:row.classified,throttled:true,
       suggestion:row.classified?'known':'observe_only_do_not_open_or_spend',
       unknownCount:discoveryCounts().unknown};
   const novel=!row;
   if(novel)row=S.discoveries[k]={kind:kindKey,id:idKey,firstSeen:now,seen:0,classified:false};
   row.seen++;row.lastSeen=now;if(meta?.classified)row.classified=true;
   if(novel){journal('discovery',{kind:row.kind,id:row.id});scheduleSave();}
   return {ok:true,novel,seen:row.seen,classified:row.classified,
     // Panel lạ xuất hiện thường xuyên (vòng 36) cần phân loại sớm,
     // vẫn không tự mở/tiêu.
     suggestion:row.classified?'known':row.seen>=20?'classify_soon_observe_only':'observe_only_do_not_open_or_spend',
     unknownCount:discoveryCounts().unknown};
 })),"discover");
 // 5) Tự đánh giá + đổi chiến lược: arm đang dùng thua arm tốt nhất quá
 //    biên và đủ mẫu thì đề xuất chuyển, ghi journal; module chủ quyết.
 const selfEvaluate=__captureESMFunction((__esmLocal17=((domain,context,currentArm,arms,opts)=>{
   const ranked=rank(domain,context,arms,opts);
   const cur=ranked.find(r=>r.arm===keyOf(currentArm));
   const best=ranked[0]||null;
   // Margin thích nghi (vòng 30, trung đạo): arm biến động cao cần
   // margin lớn hơn mới đề xuất switch, tránh nhảy qua lại theo nhiễu.
   const d=keyOf(domain),c=keyOf(context);
   const vol=Math.max(S.arms[armKey(d,c,best?.arm)]?.vol||0,S.arms[armKey(d,c,cur?.arm)]?.vol||0);
   const margin=opts?.margin===undefined?Math.max(0.1,Math.min(0.6,0.15+vol*0.5)):Number(opts.margin);
   const minSamples=Number(opts?.minSamples)||10;
   const enough=cur&&best&&cur.n>=minSamples&&best.n>=minSamples;
   const shouldSwitch=!!(enough&&best.arm!==cur.arm&&best.mean>cur.mean*(1+margin));
   const verdict={domain:d,current:cur?.arm??null,best:best?.arm??null,
     currentMean:cur?.mean??null,bestMean:best?.mean??null,shouldSwitch,
     reason:shouldSwitch?'best_arm_beats_current_by_margin':!enough?'insufficient_samples':'current_is_fine'};
   if(shouldSwitch)journal('strategy_switch',verdict);
   return verdict;
 })),"selfEvaluate");

 // perceive() nguồn thật: đọc qua KVPV_NATIVE (adapter một cửa) — hp dạng
 // [cur,max] như 50 defensiveHold, mapId từ scene.curSceneId. Trường nào
 // không đọc được thì bỏ trống, completeness tự phản ánh.
/* ---- [5] Nhận thức native + autoGoal ---- */
 const perceiveNative=(extra)=>{
   const user=(()=>{try{return W.KVPV_NATIVE?.user();}catch(_){return null;}})();
   const scene=(()=>{try{return W.KVPV_NATIVE?.scene();}catch(_){return null;}})();
   const input={...(extra||{})};
   if(Array.isArray(user?.hp)){input.hp=Number(user.hp[0]);input.hpMax=Number(user.hp[1]);}
   for(const f of ['level','power','exp'])if(Number.isFinite(Number(user?.[f])))input[f]=Number(user[f]);
   if(Number.isFinite(Number(scene?.curSceneId)))input.mapId=Number(scene.curSceneId);
   // Giàu hoá nhận thức (vòng 15): quest/event từ owner thật, nâng
   // completeness từ ~6/14 trường lên 9/14 khi các owner đã nạp.
   try{const items=W.KVPV_DAILY?.remainingWork?.()?.items;
     if(Array.isArray(items)){input.questTotal=items.length;
       input.questDone=items.filter(i=>i.state==='excluded'||i.state==='done').length;}
   }catch(_){}
   try{const rows=W.KVPV_EVENTS25?.status?.()?.rows||W.KVPV_EVENTS13?.status?.()?.rows;
     if(Array.isArray(rows))input.eventActive=rows.filter(r=>r.readyNative===true).length;
   }catch(_){}
   return perceive(input);
 };

 // Tự đặt mục tiêu: mốc kế tiếp từ perception thật khi metric chưa có
 // goal — level +5, power +10% làm tròn, gold +50%. Có trần, journal,
 // không ghi đè goal người/làn khác đã đặt.
 const autoGoal=()=>{
   const p=S.perception;if(!p)return {ok:false,reason:'no_perception',proposed:[]};
   const proposed=[];
   const milestones=[['level',v=>v+5],['power',v=>Math.ceil(v*1.1/10000)*10000],['gold',v=>Math.ceil(v*1.5)]];
   const goalMetrics=new Set(Object.values(S.goals).map(g=>g.metric));
   for(const [metric,next] of milestones){
     if(!Number.isFinite(p[metric])||p[metric]<=0||goalMetrics.has(metric))continue;
     // Mục tiêu theo tốc độ thật (vòng 35): có lịch sử thì đặt mốc
     // ~7 ngày theo rate đo được, kẹp trong [mốc mặc định/2, x2].
     let target=next(p[metric]);
     let first=null,last=null;
     for(const h of S.perceptionHistory)if(Number.isFinite(h[metric])){if(!first)first=h;last=h;}
     if(first&&last&&first!==last){
       const days=(last.at-first.at)/DAY_MS;
       if(days>=2){const rate=(last[metric]-first[metric])/days;
         if(rate>0)target=Math.round(Math.max(p[metric]+(target-p[metric])/2,Math.min(p[metric]+(target-p[metric])*2,p[metric]+rate*7)));}
     }
     const r=setGoal({id:'auto-'+metric,metric,target});
     if(r.ok){S.goals['auto-'+metric].autoSet=true;proposed.push(S.goals['auto-'+metric]);}
   }
   if(proposed.length)journal('auto_goal',{ids:proposed.map(g=>g.id)});
   return {ok:true,proposed};
 };

 // Shadow compare dùng chung cho mọi consumer (50 đã có bản inline, 08
 // basic/TH dùng bản này): đo lệch pick của lõi so với pick thật của
 // module chủ, không đổi hành vi. Chỉ thay cơ chế khi divergence thấp
 // và mean của lõi không thua — số nằm ở status().shadow.
/* ---- [6] So sánh bóng (shadowCompare) + ingestReasons ---- */
 const shadowCompare=(domain,context,actualArm,arms,opts)=>{
   const mine=pick(domain,context,arms,opts);
   if(!mine||actualArm===undefined||actualArm===null)return null;
   const k=keyOf(domain)+'|'+keyOf(context);
   const row=S.shadow[k]||(S.shadow[k]={compared:0,diverged:0,lastMine:null,lastActual:null});
   row.compared++;row.lastMine=mine.arm;row.lastActual=String(actualArm);
   if(String(mine.arm)!==String(actualArm))row.diverged++;
   return {...row,divergenceRate:row.compared?row.diverged/row.compared:null,mine:mine.arm};
 };
 // Nạp reason chờ theo lô từ status của module khác (daily/context):
 // mỗi reason khác rỗng/idle là một mẫu cho chẩn đoán kẹt.
 const ingestReasons=(module,reasons,at)=>{
   let fed=0,diagnoses=[];
   for(const r of (Array.isArray(reasons)?reasons:[reasons])){
     const reason=keyOf(typeof r==='string'?r:r?.reason);
     if(!reason||reason==='idle'||reason==='ok'||reason==='ready')continue;
     const out=noteReason(module,reason,at);fed++;
     if(out.diagnosis)diagnoses.push(out.diagnosis);
   }
   return {fed,diagnoses};
 };

 // Nhịp bộ não 60s (vòng 9): nhận thức định kỳ + nạp reason chờ từ
 // context-brain/daily + autoGoal. Chỉ đọc/ghi nhớ, không đổi hành vi
 // module nào. Lỗi từng nguồn bị nuốt riêng, nhịp không bao giờ chết.
/* ---- [7] Nhịp não (brainTick) ---- */
 const brainTick=()=>{
   const tickT0=Date.now();
   S.brainTicks++;S.lastBrainTickAt=serverNow();
   let goalsClosed=0;
   try{for(const g of Object.values(S.goals)){
     const cur=S.perception?.[g.metric];
     if(Number.isFinite(cur)&&cur>=g.target){delete S.goals[g.id];goalsClosed++;
       journal('goal_reached',{id:g.id,metric:g.metric,target:g.target,current:cur});}}
   }catch(_){}
   let perception=null,fed=0;
   try{perception=perceiveNative();}catch(_){}
   const sources=[['43-context-brain.js',()=>W.KVPV_CONTEXT_BRAIN?.statusLite?.()??W.KVPV_CONTEXT_BRAIN?.status?.()],
     ['03-daily-core.js',()=>W.KVPV_DAILY?.statusLite?.()??W.KVPV_DAILY?.status?.()]];
   for(const [mod,read] of sources){
     try{const st=read();if(!st)continue;
       const reasons=[st.reason,...(Array.isArray(st.remainingWork)?st.remainingWork.map(r=>r?.reason):[]),
         ...(Array.isArray(st.blocked)?st.blocked.map(r=>r?.reason):[])];
       fed+=ingestReasons(mod,reasons).fed;
     }catch(_){}
   }
   // Lịch event thật (vòng 10): readyNative của 05 = native executable
   // (server xác nhận mở), chuyển false→true mới ghi observeEvent.
   let eventsObserved=0;
   try{const rows=W.KVPV_EVENTS25?.status?.()?.rows||W.KVPV_EVENTS13?.status?.()?.rows||[];
     for(const row of rows){const k=String(row?.key||'');if(!k)continue;
       const ready=row.readyNative===true;
       if(ready&&!S.eventSeen[k]&&observeEvent(k,serverNow(),true).ok)eventsObserved++;
       S.eventSeen[k]=ready;}
   }catch(_){}
   // Giá trị daily-order thật (vòng 11): job daily đang chạy
   // (remainingWork actionable current_job_*) biến mất = hoàn thành;
   // reward = 3600/giây-làm (mật độ giá trị), planDay dùng để xếp thứ tự.
   let dailyLearned=0;
   try{const items=W.KVPV_DAILY?.remainingWork?.()?.items||[];
     const cur=items.find(i=>i.state==='actionable'&&String(i.reason||'').startsWith('current_job_'));
     const nowMs=serverNow();
     if(S.dailyJob&&(!cur||cur.id!==S.dailyJob.id)){
       const secs=Math.max(30,(nowMs-S.dailyJob.since)/1000);
       if(observe({domain:'daily-order',context:'job',arm:String(S.dailyJob.id),
         reward:Math.min(120,3600/secs),confirmed:true}).ok)dailyLearned++;
       S.dailyJob=null;}
     if(cur&&!S.dailyJob)S.dailyJob={id:cur.id,since:nowMs};
   }catch(_){}
   // Position learning (vòng 12): mỗi nhịp, vòng đứng (310/lệch)
   // nhận reward = -%HP mất trong nhịp (server hp qua keeper status).
   // Keeper vẫn chủ vị trí; lõi chỉ học để đề xuất sau khi có số.
   let positionLearned=0;
   try{const k=W.KVPV_RANGE_KEEP310?.statusLite?.()??W.KVPV_RANGE_KEEP310?.status?.();
     const hp=Number(k?.hpPct),dist=Number(k?.distance);
     if(k&&Number.isFinite(hp)&&Number.isFinite(dist)&&k.scope&&k.scope!=='OUTSIDE'){
       const arm=Math.abs(dist-310)<=2?'ring310':'offband';
       if(S.posPrev&&S.posPrev.arm===arm&&S.posPrev.scope===k.scope){
         const reward=Math.max(-100,Math.min(0,-(S.posPrev.hp-hp)));
         if(observe({domain:'position',context:String(k.scope),arm,reward,confirmed:true}).ok)positionLearned++;}
       S.posPrev={arm,scope:k.scope,hp};
     } else S.posPrev=null;
   }catch(_){}
   // Đóng vòng strategy: pattern hết lặp 10 phút sau chẩn đoán = gỡ kẹt
   // (reward 1); còn lặp thêm >=5 = chiến lược thua (reward 0).
   let strategyLearned=0;
   try{const nowMs=serverNow();
     for(const row of Object.values(S.reasons)){
       if(!row.pending)continue;
       const lastHit=row.hits.at(-1)||0;
       if(nowMs-lastHit>600000){
         if(observe({domain:'strategy',context:row.reason,arm:row.pending.strategy,reward:1,confirmed:true}).ok)strategyLearned++;
         row.pending=null;
       }else if(row.hits.length-row.pending.hitsAt>=5){
         if(observe({domain:'strategy',context:row.reason,arm:row.pending.strategy,reward:0,confirmed:true}).ok)strategyLearned++;
         row.pending=null;
       }
     }
   }catch(_){}
   // Tự đánh giá định kỳ (vòng 17): mỗi shadow context đủ mẫu được
   // selfEvaluate so arm đang dùng thật với arm tốt nhất đã học;
   // shouldSwitch chỉ journal đề xuất, owner vẫn quyết.
   let switchProposals=0;
   try{
     // Gom arm theo domain|context một vòng, thay vì quét toàn bộ
     // arms cho từng shadow context.
     const armsByContext=new Map();
     for(const a of Object.values(S.arms)){
       const key=a.domain+'|'+a.context;
       const list=armsByContext.get(key);if(list)list.push(a.arm);else armsByContext.set(key,[a.arm]);
     }
     for(const [key,row] of Object.entries(S.shadow)){
       if(!row.lastActual)continue;
       const arms=armsByContext.get(key)||[];
       if(arms.length<2)continue;
       const [domain,context]=key.split('|');
       if(selfEvaluate(domain,context,row.lastActual,arms).shouldSwitch)switchProposals++;
     }
   }catch(_){}
   // Dọn trí nhớ cũ (vòng 21): arm không dùng 60 ngày + ít mẫu và
   // pattern kẹt im 7 ngày bị xoá — meta game đổi không bị bài cũ khoá,
   // bộ nhớ không phình vô hạn.
   let pruned=0;
   try{const nowMs=serverNow();
     for(const [k,a] of Object.entries(S.arms)){
       const ageMs=nowMs-(a.lastAt||0);
       // Quên có kiểm soát (vòng 115): arm vol cao cũ 30 ngày.
       if((ageMs>60*DAY_MS&&(a.n||0)<5)||(ageMs>30*DAY_MS&&(a.vol||0)>=1)){
         delete S.arms[k];S.armCount--;pruned++;}
     }
     for(const [k,r] of Object.entries(S.reasons))
       if(nowMs-(r.hits.at(-1)||0)>7*DAY_MS&&!r.pending){delete S.reasons[k];pruned++;}
     // Buông xả discovery đã phân loại cũ (vòng 42): giữ unknown để
     // còn phân loại, bỏ classified không thấy >90 ngày.
     for(const [k,d] of Object.entries(S.discoveries))
       if(d.classified&&nowMs-(d.lastSeen||0)>90*DAY_MS){delete S.discoveries[k];pruned++;}
   }catch(_){}
   let proposed=[];try{proposed=autoGoal().proposed||[];}catch(_){}
   // Journal khi plannerReady đổi (vòng 57): mốc planner bắt đầu
   // dùng được số học, không spam mỗi tick.
   try{const feed=plannerFeed([]);
     const ready=feed.plannerReady;
     if(ready!==S.plannerReadySeen){S.plannerReadySeen=ready;journal('planner_ready',{ready});}
     const tl=feed.trustLabel;
     if(tl!==S.trustSeen){if(S.trustSeen!==undefined)journal('trust_changed',{from:S.trustSeen,to:tl});S.trustSeen=tl;}
     const eq=feed.evQuality;
     if(eq!==S.evQualitySeen){if(S.evQualitySeen!==undefined)journal('ev_quality_changed',{from:S.evQualitySeen,to:eq});S.evQualitySeen=eq;}
     const ps=feed.perceptionStale;
     if(ps!==S.perceptionStaleSeen){if(S.perceptionStaleSeen!==undefined)journal('perception_stale_changed',{from:S.perceptionStaleSeen,to:ps});S.perceptionStaleSeen=ps;}
     const es=feed.evStale;
     if(es!==S.evStaleSeen){if(S.evStaleSeen!==undefined)journal('ev_stale_changed',{from:S.evStaleSeen,to:es});S.evStaleSeen=es;}}catch(_){}
   const tickMs=Date.now()-tickT0;
   S.brainTickLastMs=tickMs;S.brainTickMaxMs=Math.max(S.brainTickMaxMs,tickMs);
   S.brainTickTotalMs+=tickMs;
   return {tick:S.brainTicks,tickMs,completeness:perception?.completeness??null,
     anomalies:perception?.anomalies||[],reasonsFed:fed,eventsObserved,dailyLearned,positionLearned,strategyLearned,goalsClosed,switchProposals,pruned,plannerReady:!!S.plannerReadySeen,autoGoals:proposed.map(g=>g.id)};
 };

 // Báo cáo divergence tổng hợp (vòng 13): một chỗ cho làn tích hợp đọc,
 // kèm phán quyết thay mầm: đủ 200 lần so + lệch <5% = sẵn sàng bàn thay;
 // lệch >=20% = lõi đang học khác hẳn mầm, giữ shadow điều tra.
/* ---- [8] Báo cáo lệch + goalReport + summary ---- */
 const divergenceReport=()=>{
   // Vol trung bình theo context gom một vòng quét arms.
   const volByContext=new Map();
   for(const a of Object.values(S.arms)){
     const key=a.domain+'|'+a.context;
     const row=volByContext.get(key)||{sum:0,count:0};
     row.sum+=a.vol||0;row.count++;volByContext.set(key,row);
   }
   return Object.entries(S.shadow).map(([key,v])=>{
     const rate=v.compared?v.diverged/v.compared:0;
     // Ngưỡng mẫu thích nghi (vòng 31, kiên nhẫn): context biến động
     // cao cần nhiều mẫu hơn 200 mới phán verdict.
     const vol=volByContext.get(key);
     const avgVol=vol?vol.sum/vol.count:0;
     const required=Math.round(Math.min(600,200*(1+avgVol)));
     return {key,compared:v.compared,diverged:v.diverged,divergenceRate:rate,required,
       verdict:v.compared<required?'collecting':rate<0.05?'ready_to_discuss_replace':rate>=0.2?'investigate_divergence':'keep_shadow'};
   }).sort((a,b)=>b.compared-a.compared);
 };

 // Báo cáo mục tiêu (vòng 16): tiến độ + ETA từng goal từ perception
 // thật; goal đạt mốc tự đóng + journal, autoGoal đặt mốc kế tiếp.
 const goalReport=()=>Object.values(S.goals).map(g=>{
   const p=goalProgress(g);
   return {id:g.id,metric:g.metric,target:g.target,current:p.current,
     progress:p.progress,etaDays:p.etaDays,ratePerDay:p.ratePerDay,
     // Mục tiêu ì (vòng 46): rate<=0 hoặc ETA>30d là stale, cần đổi
     // cách làm thay vì chờ.
     stale:(p.ratePerDay!==null&&p.ratePerDay<=0)||(p.etaDays!==null&&p.etaDays>30)};
 });
 const summaryWith=(feed)=>{
   const parts=feed.divergence.map(r=>`${r.key} ${r.compared}/${r.required} lần lệch ${(r.divergenceRate*100).toFixed(1)}% [${r.verdict}]`);
   const goals=feed.goals.map(g=>`${g.metric} ${g.progress===null?'?':Math.round(g.progress*100)+'%'}${g.etaDays===null?'':` ETA ${g.etaDays.toFixed(1)}d`}`);
   const perc=S.perception;
   return `learning arms ${feed.armsTotal} · clean ${feed.cleanRatio.toFixed(3)} (${feed.signalHealth}/${brainHealthNow()}) · brainTicks ${S.brainTicks}`+
     (parts.length?` · shadow: ${parts.join('; ')}`:' · shadow: chưa có dữ liệu')+(goals.length?` · goals: ${goals.join('; ')}`:'')+
     // Popup lạ thường xuyên (vòng 67): hiện trong summary để
     // tích hợp thấy cần phân loại, vẫn observe-only.
     (feed.frequentUnknown?` · frequentUnknown ${feed.frequentUnknown}`:'')+
     (feed.driftArms>0?` · drift ${feed.driftArms}`:'')+
     (feed.alerts.length?` · alerts ${feed.alerts.join(',')}`:'')+
     (feed.feedHealth!=='ok'?` · feed ${feed.feedHealth}`:'')+
     (feed.trustLabel!=='high'?` · trust ${feed.trustLabel}`:'')+
     (feed.evSkewHigh?' · ev-skew':'')+
     (feed.evQualityFlapping?' · ev-flap':'')+
     (feed.journalFull?' · journal-full':'')+
     (feed.journalStale?' · journal-stale':'')+
     ` · arms ${feed.armsTotal}`+
     (feed.armsNearCap?' · arms-near-cap':'')+
     ` · free ${feed.armsFree}`+
     ` · obs ${S.observed}`+
     ` · rej ${S.rejected}`+
     ` · ticks ${S.brainTicks}`+
     ` · goals ${feed.goalsCount}`+
     ` · disc ${feed.discoveriesCount}`+
     ` · shadow ${feed.shadowKeys}`+
     ` · reasons ${feed.reasonsCount}`+
     ` · events ${feed.eventsCount}`+
     ` · journal ${feed.journalSize}`+
     ` · hist ${feed.historyCount}`+
     (S.enabled?' · on':' · OFF')+
     ` · skew ${feed.clockSkewMs??'na'}`+
     ` · dom ${feed.domainsCount}`+
     ` · abd ${feed.activeDomains}`+
     ` · cov ${feed.domainCoverage.toFixed(2)}`+
     ` · comp ${feed.completeness??'na'}`+
     ` · anom ${feed.anomaliesCount}`+
     ` · map ${perc?.mapId??'na'}`+
     ` · lv ${perc?.level??'na'}`+
     ` · pow ${perc?.power??'na'}`+
     ` · hp ${perc?.hp??'na'}/${perc?.hpMax??'na'}`+
     ` · bag ${perc?.bagFree??'na'}`+
     ` · quest ${perc?.questDone??'na'}/${perc?.questTotal??'na'}`+
     ` · evact ${perc?.eventActive??'na'}`+
     ` · gold ${perc?.gold??'na'}`+
     ` · ingot ${perc?.ingot??'na'}`+
     ` · jade ${perc?.jade??'na'}`+
     ` · skillcur ${perc?.skillCurrency??'na'}`+
     ` · exp ${perc?.exp??'na'}`+
     ` · pat ${perc?.at??'na'}`+
     ` · scene ${perc?.sceneType??'na'}`+
     ` · page ${feed.perceptionAgeMs??'na'}`+
     `${feed.perceptionStale?' · perception-stale':''}`+
     `${feed.perceptionStaleFlapping?' · perception-flap':''}`+
     `${feed.evStale?' · ev-stale':''}`+
     `${feed.evStaleFlapping?' · ev-stale-flap':''}`;
 };
 const summary=()=>summaryWith(plannerFeed([]));
 // Export journal cho làn 17 (vòng 18): redact mọi khoá định danh
 // (actor/account/token/uid/id dài) đệ quy, cap 200 mục.
 let exporting=false;
/* ---- [9] Xuất journal + plannerFeed ---- */
 const exportJournal=()=>{
   // Guard đệ quy (vòng 91): export gọi summary/selfTest/plannerFeed.
   if(exporting)return {v:2,recursive:true};
   exporting=true;
   try{return exportJournalInner();}finally{exporting=false;}
 };
 const exportJournalInner=()=>{
   const redact=v=>{
     if(Array.isArray(v))return v.map(redact);
     if(v&&typeof v==='object'){const out={};
       for(const [k,val] of Object.entries(v)){
         if(/actor|account|token|uid|distinct|device|openid|roleid|serverid/i.test(k))continue;
         out[k]=redact(val);}
       return out;}
     if(typeof v==='string'&&/^\d{10,}$/.test(v))return '[redacted-id]';
     return v;};
   // Một feed dùng chung cho summary/divergence/goals/selfTest/schema:
   // trước đây export tính lại toàn bộ 5 lần.
   const feed=plannerFeed([]);
   return {v:2,exportedAt:serverNow(),summary:summaryWith(feed),brainHealth:brainHealthNow(),
     divergence:feed.divergence,goals:feed.goals,selfTest:selfTestWith(feed),
     // Schema plannerFeed cho làn 17 (vòng 55): feed rỗng mẫu.
     plannerFeed:redact(feed),
     journal:redact(S.journal.slice(-LIMITS.journal))};
 };

 // Tự kiểm bất biến (vòng 20): làn tích hợp/monitor gọi một chỗ để biết
 // lõi còn lành — domain allowlist, trần bộ nhớ, shadow nhất quán.
 // Đầu vào cho planner toàn cục làn 21 (vòng 47, lệnh Abigail bật
 // planner live): một chỗ gom giá trị việc đã học, cửa sổ sự kiện dự
 // đoán, mục tiêu ì, verdict shadow — planner xếp việc, lõi chỉ cấp
 // số đo server-confirmed.
 const plannerFeed=(tasks)=>{
   const now=serverNow();
   const arms=armStats(now),journalS=journalStats(now),disc=discoveryCounts();
   const goals=goalReport(),stuckList=diagnose();
   const perc=S.perception,anomalies=perc?.anomalies||[];
   // Job + thống kê EV gom trong một vòng: tuổi học, giá trị, tin cậy,
   // mean/min/max/median/skew không còn quét lại jobs hàng chục lần.
   const jobs=[],evVals=[];
   let evSum=0,evMin=Infinity,evMax=-Infinity,learnedCount=0,confSum=0;
   let evAgeCount=0,evAgeSum=0,evAgeMax=null,evStaleJobs=0,evFreshJobs=0;
   for(const t of (Array.isArray(tasks)?tasks:[])){
     const id=keyOf(t?.id);
     const learned=S.arms[armKey('daily-order','default',id)];
     const ev=S.events[id]?predictEvent(t.id,now):null;
     const ageDays=learned?Math.max(0,(now-(learned.lastAt||now))/DAY_MS):null;
     const decayDivisor=learned?1+ageDays/14:1;
     const learnedValue=learned?learned.ema/(1+(learned.vol||0))/decayDivisor:null;
     // Tin cậy giá trị học (vòng 52): mẫu nhiều + vol thấp = cao.
     const valueConfidence=learned?Math.max(0,Math.min(1,
       (learned.n/(learned.n+10))/(1+(learned.vol||0))/decayDivisor)):0;
     if(learnedValue!==null){
       learnedCount++;confSum+=valueConfidence;evVals.push(learnedValue);
       evSum+=learnedValue;if(learnedValue<evMin)evMin=learnedValue;if(learnedValue>evMax)evMax=learnedValue;
     }
     if(ageDays!==null){
       evAgeCount++;evAgeSum+=ageDays;evAgeMax=evAgeMax===null?ageDays:Math.max(evAgeMax,ageDays);
       if(ageDays>14)evStaleJobs++;if(ageDays<=1)evFreshJobs++;
     }
     jobs.push({...t,learnedValue,learnedSamples:learned?.n||0,learnedAgeDays:ageDays,valueConfidence,
       eventWindow:ev&&ev.nextAt?{nextAt:ev.nextAt,windowStart:ev.windowStart,windowEnd:ev.windowEnd,confidence:ev.confidence}:null,
       // Độ khẩn (vòng 49): cửa sổ sự kiện mở trong 30 phút = 1,
       // xa dần về 0 — planner cộng vào điểm xếp việc.
       urgency:ev&&ev.windowStart?Math.max(0,Math.min(1,1-(ev.windowStart-now)/1800000)):0});
   }
   const evMean=evVals.length?evSum/evVals.length:0;
   evVals.sort((a,b)=>a-b);
   const evMedian=evVals.length?evVals[Math.floor(evVals.length/2)]:0;
   const evSkew=evMedian>0?evMean/evMedian:0;
   const skewHigh=evVals.length>=3&&evSkew>3;
   const evStaleRatio=evAgeCount?evStaleJobs/evAgeCount:null;
   const percStale=perceptionStaleNow(),contradiction=contradictionNow();
   const evFlap=journalS.flap('ev_stale_changed'),sigHealth=signalHealthNow();
   let trust=1;
   if(sigHealth==='noisy')trust-=0.4;
   if(percStale)trust-=0.2;
   if(arms.evStale)trust-=0.2;
   if(evFlap)trust-=0.2;
   if(contradiction)trust-=0.4;
   if(arms.metaShift)trust-=0.2;
   if(evVals.length>=3&&evMax>evMean*5)trust-=0.2;
   trust=Math.max(0,trust);
   const bagAlert=perc?.bagFree!==undefined&&perc.bagFree<=5;
   const hpAlert=!!(perc?.hpMax>0&&perc.hp/perc.hpMax<0.2);
   const anomalyCounts={};
   for(const h of S.perceptionHistory)for(const a of h.anomalies||[])anomalyCounts[a]=(anomalyCounts[a]||0)+1;
   // Alert gộp (vòng 72): planner đọc một mảng thay vì nhiều cờ.
   const alerts=[];
   if(bagAlert)alerts.push('bag');
   if(hpAlert)alerts.push('hp');
   if(arms.volatile>0)alerts.push('drift');
   if(arms.metaShift)alerts.push('meta');
   if(anomalies.includes('currency_decrease'))alerts.push('currency');
   if(contradiction)alerts.push('contradiction');
   if(skewHigh)alerts.push('skew');
   if(journalS.flap('ev_quality_changed'))alerts.push('flap');
   if(arms.count>=3600)alerts.push('cap');
   if(percStale)alerts.push('perception-stale');
   if(journalS.flap('perception_stale_changed'))alerts.push('perception-flap');
   if((evStaleRatio||0)>0.5)alerts.push('ev-stale');
   if(evFlap)alerts.push('ev-flap');
   // Việc kế tiếp gợi ý (vòng 48/50): giá trị học × độ khẩn × tin cậy,
   // job đang kẹt phạt 10 lần (vòng 59); tín hiệu bẩn/cũ/mâu thuẫn/
   // trust thấp thì không gợi ý, planner dùng rank mặc định.
   let nextSuggested=null;
   const suggestionBlocked=sigHealth==='noisy'||arms.metaShift||arms.staleLearning||
     anomalies.includes('actor_changed')||percStale||contradiction||trust<0.5||
     journalS.flap('trust_changed')||journalS.flap('ev_quality_changed')||
     journalS.flap('perception_stale_changed')||arms.evStale||evFlap||skewHigh||
     jobs.every(j=>j.learnedValue===null||j.valueConfidence<0.1);
   if(!suggestionBlocked){
     const stuckIds=new Set(stuckList.flatMap(d=>[d.module,d.reason]));
     let bestScore=-Infinity;
     for(const j of jobs){
       if(j.learnedValue===null)continue;
       const score=j.learnedValue*(1+j.urgency)*(0.5+0.5*(j.valueConfidence||0))/
         (stuckIds.has(keyOf(j.id))?10:1);
       if(score>bestScore){bestScore=score;nextSuggested=j.id||null;}
     }
   }
   const vn=new Date(now+7*3600000);
   const resetAt=Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate(),5)-7*3600000;
   return {v:1,at:now,jobs,goals,staleGoals:goals.filter(g=>g.stale).map(g=>g.id),
     divergence:divergenceReport(),signalHealth:sigHealth,nextSuggested,
     perception:perc,unknownDiscoveries:disc.unknown,
     // Mẫu kẹt hiện tại (vòng 51): planner tránh/deprioritize việc
     // thuộc module đang kẹt, kèm chiến lược thoát đã học.
     stuck:stuckList,
     plannerReady:!!perc&&arms.dailyOrder,evStale:arms.evStale,
     mapId:perc?.mapId??null,actorId:perc?.actorId??null,
     coldStart:jobs.length>0&&learnedCount===0,
     avgConfidence:learnedCount?confSum/learnedCount:0,
     driftArms:arms.volatile,metaShift:arms.metaShift,newestArmAt:arms.newestAt,
     networkSkips:S.networkSkips,
     actorChanged:anomalies.includes('actor_changed'),anomalies,contradiction,
     trustChanges:journalS.counts.trust_changed||0,
     evQualityChanges:journalS.counts.ev_quality_changed||0,
     evQualityFlapping:journalS.flap('ev_quality_changed'),
     journalKinds:journalS.kinds,journalSize:journalS.size,
     journalFull:journalS.size>=LIMITS.journal,journalAgeDays:journalS.ageDays,
     journalLastKind:journalS.last?.kind??null,journalLastAgeMs:journalS.lastAgeMs,
     journalStale:journalS.lastAgeMs!==null&&journalS.lastAgeMs>3600000,
     armsTotal:arms.count,armsCapRatio:arms.count/LIMITS.arms,
     armsNearCap:arms.count>=3600,armsFree:LIMITS.arms-arms.count,
     observed:S.observed,rejected:S.rejected,cleanRatio:cleanRatioNow(1),
     brainTicks:S.brainTicks,goalsCount:goals.length,discoveriesCount:disc.total,
     shadowKeys:Object.keys(S.shadow).length,reasonsCount:Object.keys(S.reasons).length,
     eventsCount:Object.keys(S.events).length,historyCount:S.perceptionHistory.length,
     enabled:S.enabled,clockSkewMs:clockSkewMs(),domainsCount:DOMAINS.size,
     activeDomains:arms.activeDomains,domainCoverage:arms.activeDomains/DOMAINS.size,
     completeness:perc?.completeness??null,anomaliesCount:anomalies.length,
     mapKnown:perc?.mapId!=null,level:perc?.level??null,power:perc?.power??null,
     hp:perc?.hp??null,hpMax:perc?.hpMax??null,bagFree:perc?.bagFree??null,
     questDone:perc?.questDone??null,questTotal:perc?.questTotal??null,
     eventActive:perc?.eventActive??null,gold:perc?.gold??null,ingot:perc?.ingot??null,
     jade:perc?.jade??null,skillCurrency:perc?.skillCurrency??null,exp:perc?.exp??null,
     perceptionAt:perc?.at??null,sceneType:perc?.sceneType??null,
     perceptionAgeMs:perc?.at!=null?Math.max(0,now-perc.at):null,
     perceptionStale:percStale,
     perceptionStaleChanges:journalS.counts.perception_stale_changed||0,
     perceptionStaleFlapping:journalS.flap('perception_stale_changed'),
     trustFlapping:journalS.flap('trust_changed'),volatileArms:arms.volatile,
     evSpread:evVals.length>1?evMax-evMin:0,evMean,
     evOutlier:evVals.length>=3&&evMax>evMean*5,evJobs:learnedCount,
     evAgeMean:evAgeCount?evAgeSum/evAgeCount:null,evAgeMax,evStaleJobs,evFreshJobs,
     evStaleRatio,evStaleChanges:journalS.counts.ev_stale_changed||0,
     evStaleFlapping:evFlap,evMedian,
     evMedianOutlier:evVals.length>=3&&evMedian>0&&evMax>evMedian*10,
     evSkew,evSkewHigh:skewHigh,evQuality:evVals.length<3?'few':skewHigh?'skewed':'ok',
     trustLabel:trustLabelOf(trust),trustScore:trust,anomalyCounts,
     expiredArms:arms.expired30,freshArms:arms.fresh1,
     armAgeDays:arms.count?arms.ageDaysSum/arms.count:0,
     feedHealth:contradiction?'contradiction':percStale?'perception-stale':
       arms.evStale?'ev-stale':evFlap?'ev-flap':sigHealth==='noisy'?'noisy':
       arms.metaShift?'meta-shift':arms.staleLearning?'stale':skewHigh?'skewed':'ok',
     alerts,
     goalPressure:goals.length?goals.filter(g=>g.stale).length/goals.length:0,
     bagAlert,hpAlert,
     // Reset 05:00 VN (vòng 63): ms tới reset kế để planner không
     // bắt job dài sát reset.
     msToReset:(resetAt>now?resetAt:resetAt+DAY_MS)-now,
     frequentUnknown:disc.frequentUnknown};
 };
/* ---- [10] Tự kiểm (selfTest) ---- */
 const selfTestWith=(feed)=>{
   const checks=[];
   const add=(name,ok)=>checks.push({name,ok:!!ok});
   let armTotal=0,domainsAllowed=true,volFinite=true;
   for(const a of Object.values(S.arms)){
     armTotal++;if(!DOMAINS.has(a.domain))domainsAllowed=false;
     if(a.vol!==undefined&&!Number.isFinite(a.vol))volFinite=false;
   }
   add('arms_within_cap',armTotal<=LIMITS.arms&&S.armCount===armTotal);
   add('arms_domains_allowed',domainsAllowed);
   add('journal_within_cap',S.journal.length<=LIMITS.journal);
   add('reasons_within_cap',Object.keys(S.reasons).length<=LIMITS.reasons);
   add('shadow_consistent',Object.values(S.shadow).every(r=>r.diverged<=r.compared));
   add('perception_history_capped',S.perceptionHistory.length<=288);
   add('clean_ratio_sane',S.observed>=0&&S.rejected>=0);
   add('goals_valid',Object.values(S.goals).every(g=>PERCEIVE_FIELDS.includes(g.metric)&&Number.isFinite(g.target)));
   add('arm_vol_finite',volFinite);
   add('events_capped',Object.values(S.events).every(e=>e.starts.length<=50));
   add('planner_feed_v1',feed.v===1);
   add('planner_alerts_bool',typeof feed.bagAlert==='boolean'&&typeof feed.hpAlert==='boolean');
   add('alerts_subset',feed.alerts.every(a=>['bag','hp','drift','meta','currency','contradiction','skew','flap','cap','perception-stale','perception-flap','ev-stale','ev-flap'].includes(a)));
   add('feed_health_label',['ok','noisy','meta-shift','stale','contradiction','skewed','perception-stale','ev-stale','ev-flap'].includes(feed.feedHealth));
   add('network_skips_counted',Number.isFinite(S.networkSkips));
   add('arm_age_finite',Number.isFinite(feed.armAgeDays));
   add('trust_valid',['high','medium','low'].includes(feed.trustLabel));
   add('ev_finite',Number.isFinite(feed.evSkew)&&Number.isFinite(feed.evMedian));
   add('ev_quality_valid',['few','skewed','ok'].includes(feed.evQuality));
   add('flap_bool',typeof feed.evQualityFlapping==='boolean');
   add('journal_finite',Number.isFinite(feed.journalAgeDays)&&feed.journalSize<=LIMITS.journal);
   add('journal_stale_bool',typeof feed.journalStale==='boolean');
   add('arms_cap_valid',feed.armsCapRatio>=0&&feed.armsCapRatio<=1);
   add('arms_free_valid',feed.armsFree+feed.armsTotal===LIMITS.arms);
   add('clean_ratio_valid',feed.cleanRatio>=0&&feed.cleanRatio<=1);
   add('perception_stale_bool',typeof feed.perceptionStale==='boolean');
   add('ev_age_valid',feed.evAgeMean===null||Number.isFinite(feed.evAgeMean));
   add('ev_stale_flap_bool',typeof feed.evStaleFlapping==='boolean');
   add('flap_bool_all',typeof feed.trustFlapping==='boolean'&&typeof feed.perceptionStaleFlapping==='boolean');
   add('signal_health_valid',['unknown','clean','mixed','noisy'].includes(feed.signalHealth));
   add('newest_arm_finite',Number.isFinite(feed.newestArmAt));
   add('trust_score_valid',feed.trustScore>=0&&feed.trustScore<=1);
   add('counts_valid',feed.eventsCount>=0&&feed.reasonsCount>=0);
   return {ok:checks.every(c=>c.ok),checks,failed:checks.filter(c=>!c.ok).map(c=>c.name)};
 };
 const selfTest=()=>selfTestWith(plannerFeed([]));
 const status=__captureESMFunction((__esmLocal9=(()=>{
   const arms=armStats(serverNow()),disc=discoveryCounts();
   let stuckPatterns=0;
   for(const r of Object.values(S.reasons))if(r.hits.length>=3)stuckPatterns++;
   return {
   enabled:S.enabled,arms:arms.count,armsByDomain:arms.byDomain,
   observed:S.observed,rejected:S.rejected,
   cleanRatio:cleanRatioNow(null),
   signalHealth:signalHealthNow(),
   diagnoses:S.diagnoses,stuckPatterns,events:Object.keys(S.events).length,
   journal:S.journal.slice(-20),persist:S.persist,loaded:S.loaded,lastError:S.lastError,
   domains:[...DOMAINS],clockSkewMs:clockSkewMs(),currencyIds:CURRENCY_IDS,goals:Object.keys(S.goals).length,
   discoveries:disc.total,unknownDiscoveries:disc.unknown,frequentUnknown:disc.frequentUnknown,
   brainTicks:S.brainTicks,lastBrainTickAt:S.lastBrainTickAt,brainTickLastMs:S.brainTickLastMs,brainTickMaxMs:S.brainTickMaxMs,brainTickAvgMs:S.brainTicks?Math.round(S.brainTickTotalMs/S.brainTicks*100)/100:0,
   // Sức khoẻ nhịp não (vòng 38, tiết độ): avg>50ms là nặng, monitor
   // thấy ngay không cần tự suy từ số thô.
   brainHealth:brainHealthNow(),
   shadow:Object.fromEntries(Object.entries(S.shadow).map(([k,v])=>[k,{...v,divergenceRate:v.compared?v.diverged/v.compared:null}])),
   perceptionCompleteness:S.perception?(S.perception.completeness??
     PERCEIVE_FIELDS.filter(f=>S.perception[f]!==undefined).length/PERCEIVE_FIELDS.length):null,
   // Planner sẵn sàng (vòng 54): có perception + ít nhất 1 arm daily.
   plannerReady:!!S.perception&&arms.dailyOrder,
   };
 })),"status");
 const snapshot=__captureESMFunction((__esmLocal10=(()=>JSON.parse(JSON.stringify({
   v:1,arms:S.arms,events:S.events,journal:S.journal,observed:S.observed,rejected:S.rejected,diagnoses:S.diagnoses,
   goals:S.goals,discoveries:S.discoveries,perception:S.perception,
   shadow:S.shadow,reasons:S.reasons,perceptionHistory:S.perceptionHistory.slice(-288),brainTicks:S.brainTicks,
 })))),"snapshot");
 const restore=__captureESMFunction((__esmLocal11=((snap)=>{
   if(!snap||snap.v!==1||!snap.arms||typeof snap.arms!=='object')return {ok:false,reason:'invalid_snapshot'};
   S.arms=Object.create(null);S.armCount=0;
   for(const [k,v] of Object.entries(snap.arms).slice(0,LIMITS.arms))
     if(v&&DOMAINS.has(v.domain)&&Number.isFinite(Number(v.ema))){
       S.arms[k]={...v,n:Number(v.n)||0,sum:Number(v.sum)||0,ema:clampReward(Number(v.ema)),lastAt:Number(v.lastAt)||0};
       S.armCount++;}
   S.events=Object.create(null);
   for(const [k,v] of Object.entries(snap.events||{}).slice(0,LIMITS.events))
     if(v&&Array.isArray(v.starts))S.events[k]={id:keyOf(v.id||k),starts:v.starts.map(Number).filter(t=>t>0).slice(-50)};
   S.journal=Array.isArray(snap.journal)?snap.journal.slice(-LIMITS.journal):[];
   S.observed=Number(snap.observed)||0;S.rejected=Number(snap.rejected)||0;S.diagnoses=Number(snap.diagnoses)||0;
   S.goals=snap.goals&&typeof snap.goals==='object'?snap.goals:Object.create(null);
   S.discoveries=snap.discoveries&&typeof snap.discoveries==='object'?snap.discoveries:Object.create(null);
   S.perception=snap.perception||null;
   // Vòng 19: shadow/reasons/lịch sử nhận thức bền qua reload — trước
   // đây reload là mất sạch số divergence đã tích luỹ.
   S.shadow=snap.shadow&&typeof snap.shadow==='object'?snap.shadow:Object.create(null);
   S.reasons=snap.reasons&&typeof snap.reasons==='object'?snap.reasons:Object.create(null);
   S.perceptionHistory=Array.isArray(snap.perceptionHistory)?snap.perceptionHistory.slice(-288):[];
   S.brainTicks=Number(snap.brainTicks)||0;
   journal('restore',{arms:armsCount()});scheduleSave();
   return {ok:true,arms:armsCount()};
 })),"restore");
 const reset=__captureESMFunction((__esmLocal12=((domain)=>{
   if(domain){const d=keyOf(domain);
     for(const k of Object.keys(S.arms))if(S.arms[k].domain===d){delete S.arms[k];S.armCount--;}}
   else{S.arms=Object.create(null);S.armCount=0;S.reasons=Object.create(null);S.events=Object.create(null);}
   journal('reset',{domain:domain||'all'});scheduleSave();
   return {ok:true,arms:armsCount()};
 })),"reset");
 // Bền qua phiên: IndexedDB như quiz; lỗi IDB thì localStorage; cả hai
 // lỗi thì chạy bộ nhớ và báo ở status, không ném lỗi ra ngoài.
 let saveTimer=null,idb=null;
/* ---- [11] Lưu / tải + KVPV_LEARNING ---- */
 function scheduleSave(){
   if(saveTimer)return;
   saveTimer=setTimeout(()=>{saveTimer=null;save().catch(()=>{});},2000);
   try{saveTimer?.unref?.();}catch(_){}
 }
 async function save(){
   const data=snapshot();
   try{
     if(idb){await new Promise((resolve,reject)=>{
       const tx=idb.transaction('state','readwrite');
       tx.objectStore('state').put(data,'v1');
       tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
     });S.persist='indexeddb';return;}
     throw Error('no idb');
   }catch(_){
     try{W.localStorage?.setItem('kvpv.learning.v1',JSON.stringify(data));S.persist='localstorage';}
     catch(e){S.persist='memory';S.lastError=String(e?.message||e);}
   }
 }
 async function load(){
   try{
     if(W.indexedDB){
       idb=await new Promise((resolve,reject)=>{
         const req=W.indexedDB.open('kvpv.learning.v1',1);
         req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('state'))req.result.createObjectStore('state');};
         req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
         req.onblocked=()=>reject(Error('blocked'));
       });
       const data=await new Promise((resolve,reject)=>{
         const req=idb.transaction('state','readonly').objectStore('state').get('v1');
         req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
       });
       if(data)restore(data);
       S.persist='indexeddb';
     }else throw Error('no indexedDB');
   }catch(_){
     try{const raw=W.localStorage?.getItem('kvpv.learning.v1');if(raw)restore(JSON.parse(raw));S.persist='localstorage';}
     catch(e){S.persist='memory';S.lastError=String(e?.message||e);}
   }
   S.loaded=true;
 }
 W.KVPV_LEARNING=Object.freeze({observe,rank,pick,noteReason,diagnose,observeEvent,predictEvent,
   planDay,status,snapshot,restore,reset,perceive,setGoal,planGoal,discover,selfEvaluate,
   perceiveNative,autoGoal,shadowCompare,ingestReasons,brainTick,divergenceReport,summary,goalReport,exportJournal,selfTest,plannerFeed,goals:()=>Object.values(S.goals),discoveries:()=>Object.values(S.discoveries),perception:()=>S.perception,
   setEnabled:v=>{S.enabled=!!v;return S.enabled;}});
 load().catch(()=>{});
 try{const brainTimer=setInterval(()=>{try{brainTick();}catch(_){}},60000);brainTimer?.unref?.();}catch(_){}
})),""))();
}
export {getKVPV_LEARNING} from '../api.mjs';
/* ---- [12] api công khai ---- */
export const api=Object.freeze({
  get KVPV_LEARNING(){return globalThis.KVPV_LEARNING;},
});
