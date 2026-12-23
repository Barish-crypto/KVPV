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
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';const W=window;
 const DOMAINS=new Set(['skill','companion','position','daily-order','event','strategy']);
 const LIMITS={reward:1e9,arms:4000,journal:200,reasons:500,events:200,exploreCap:1,halfLifeDays:14};
 const STRATEGIES=['retry_alternate_path','reset_module_state','switch_target_or_scene','backoff_then_resume','escalate_priority'];
 const S={enabled:true,arms:Object.create(null),reasons:Object.create(null),events:Object.create(null),
   journal:[],observed:0,rejected:0,diagnoses:0,persist:'none',lastError:'',loaded:false,
   perception:null,perceptionHistory:[],goals:Object.create(null),discoveries:Object.create(null),shadow:Object.create(null),brainTicks:0,lastBrainTickAt:0};
 const keyOf=v=>String(v??'').trim().slice(0,80);
 // Client bundle: _Sa.svrTime = server epoch + RTT/2, refreshed every 60s
 // (Laya.timer.once(6e4)). Event schedules/decay/day plans must run on
 // server clock, not the tab clock, or a skewed PC clock poisons lessons.
 const serverNow=()=>{const sv=Number(W._Sa?.svrTime);return Number.isFinite(sv)&&sv>0?sv:Date.now();};
 const clockSkewMs=()=>{const sv=Number(W._Sa?.svrTime);return Number.isFinite(sv)&&sv>0?sv-Date.now():null;};
 // Currency ids seen in client getMoneyById calls: 90140001 gold
 // (goldNotEnghAlert), 90530001 skill-up currency.
 const CURRENCY_IDS={'90140001':'gold','90530001':'skillCurrency'};
 const clampReward=v=>Math.max(-LIMITS.reward,Math.min(LIMITS.reward,v));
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
   if(input?.cause==='network'){S.networkSkips=(S.networkSkips||0)+1;return {ok:false,reason:'network_cause'};}
   if(!S.enabled||input?.confirmed!==true||!DOMAINS.has(domain)||!arm||!Number.isFinite(reward)){
     S.rejected++;return {ok:false,reason:!S.enabled?'disabled':input?.confirmed!==true?'unconfirmed':!DOMAINS.has(domain)?'domain_not_allowed':'invalid'};
   }
   const k=armKey(domain,context,arm);
   if(!S.arms[k]&&Object.keys(S.arms).length>=LIMITS.arms){
     // Trần bộ nhớ: bỏ arm cũ nhất chưa dùng lâu nhất, không chặn học mới.
     let oldest=null;for(const [kk,v] of Object.entries(S.arms))if(!oldest||v.lastAt<oldest[1].lastAt)oldest=[kk,v];
     if(oldest)delete S.arms[oldest[0]];
   }
   const row=S.arms[k]||(S.arms[k]={domain,context,arm,n:0,sum:0,ema:0,lastAt:0});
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
   const rowsPseudo=new Map();
   const rows=list.map(({arm,prior})=>{
     let row=S.arms[armKey(d,c,arm)];
     // Context phân cấp (vòng 23): context con 'basic:map123' ít mẫu
     // thì mượn prior từ context cha 'basic' thay vì prior 0.
     if((!row||row.n<3)&&c.includes(':')){
       const parent=S.arms[armKey(d,c.split(':')[0],arm)];
       if(parent&&parent.n>=(row?.n||0))prior=parent.ema;
     }
     const ageDays=row?Math.max(0,(now-row.lastAt)/86400000):0;
     const halfLife=row?Math.max(3,Math.min(30,LIMITS.halfLifeDays/(1+(row.vol||0)*4))):LIMITS.halfLifeDays;
     const decay=row?Math.pow(0.5,ageDays/halfLife):0;
     const n=row?row.n*decay:0;
     const pseudo=pseudoBase??(prior!==0?8:1);
     const mean=row?(n*row.ema+pseudo*prior)/(n+pseudo||1):prior;
     rowsPseudo.set(arm,pseudo);
     return {arm,prior,n:row?row.n:0,effectiveN:n,mean,ema:row?row.ema:null,lastAt:row?row.lastAt:0};
   });
   const total=rows.reduce((s,r)=>s+r.effectiveN,0);
   if(explore===null){
     const means=rows.filter(r=>r.n>0).map(r=>r.mean);
     if(means.length>=2){const m=means.reduce((s,v)=>s+v,0)/means.length;
       const sd=Math.sqrt(means.reduce((s,v)=>s+(v-m)**2,0)/means.length);
       const cv=m!==0?sd/Math.abs(m):1;
       explore=Math.max(0.1,Math.min(0.8,0.15+cv*0.5));
     }else explore=0.35;
   }
   for(const r of rows){
     const scale=Math.max(Math.abs(r.mean),Math.abs(r.prior),1);
     const bonus=explore*scale*Math.sqrt(Math.log(total+2)/(r.effectiveN+(rowsPseudo.get(r.arm)??4)+1));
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
   const k=keyOf(module)+'|'+keyOf(reason);if(k==='|')return {ok:false};
   const now=Number(at)||Date.now();
   const row=S.reasons[k]||(S.reasons[k]={module:keyOf(module),reason:keyOf(reason),hits:[],episodes:0,lastDiagnosisAt:0});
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
     const samples=rank('strategy',row.reason,STRATEGIES).reduce((s,r)=>s+r.n,0);
     const learned=samples>=3?pick('strategy',row.reason,STRATEGIES):null;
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
   const row=S.events[k]||(S.events[k]={id:k,starts:[]});
   if(!row.starts.includes(t)){row.starts.push(t);row.starts.sort((a,b)=>a-b);row.starts=row.starts.slice(-50);}
   scheduleSave();
   return {ok:true,samples:row.starts.length,...predictEvent(k,t)};
 })),"observeEvent");
 const predictEvent=__captureESMFunction((__esmLocal7=((id,now)=>{
   const row=S.events[keyOf(id)];
   if(!row||row.starts.length<2)return {nextAt:null,confidence:0,samples:row?row.starts.length:0};
   const gaps=[];for(let i=1;i<row.starts.length;i++)gaps.push(row.starts[i]-row.starts[i-1]);
   const sorted=[...gaps].sort((a,b)=>a-b);
   const median=sorted[Math.floor(sorted.length/2)];
   const mean=gaps.reduce((s,g)=>s+g,0)/gaps.length;
   const cv=mean>0?Math.sqrt(gaps.reduce((s,g)=>s+(g-mean)**2,0)/gaps.length)/mean:1;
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
   const list=(Array.isArray(tasks)?tasks:[]).map(t=>{
     const learned=S.arms[armKey('daily-order','default',keyOf(t?.id))];
     // Giá trị thận trọng (vòng 33, quản gia): việc biến động cao
     // bị chiết khấu theo vol, ưu tiên việc chắc chắn trong ngày.
     const raw=Number.isFinite(Number(t?.value))?Number(t.value):(learned?learned.ema:0);
     const value=raw/(1+(learned?.vol||0));
     return {id:keyOf(t?.id),estMin:Math.max(1,Number(t?.estMin)||30),
       windowStart:Number(t?.windowStart)||0,windowEnd:Number.isFinite(Number(t?.windowEnd))?Number(t.windowEnd):1440,
       value,density:value/Math.max(1,Number(t?.estMin)||30)};
   }).filter(t=>t.id);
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
   if(input?.currency)for(const [cid,field] of Object.entries(CURRENCY_IDS)){const v=Number(input.currency[cid]);if(Number.isFinite(v)&&input[field]===undefined)input={...input,[field]:v};}let present=0;
   for(const f of PERCEIVE_FIELDS){const v=Number(input?.[f]);if(Number.isFinite(v)){snap[f]=v;present++;}}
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
 const planGoal=__captureESMFunction((__esmLocal15=((id,tasks,opts)=>{
   const goal=S.goals[keyOf(id)];if(!goal)return {ok:false,reason:'unknown_goal'};
   const cur=S.perception?.[goal.metric];
   const hist=S.perceptionHistory.filter(h=>Number.isFinite(h[goal.metric]));
   let ratePerDay=null,etaDays=null;
   if(hist.length>=2){const a=hist[0],b=hist.at(-1),dt=(b.at-a.at)/86400000;
     if(dt>0){ratePerDay=(b[goal.metric]-a[goal.metric])/dt;
       if(ratePerDay>0&&Number.isFinite(cur))etaDays=Math.max(0,(goal.target-cur)/ratePerDay);}}
   const progress=Number.isFinite(cur)&&goal.target!==0?Math.max(0,Math.min(1,cur/goal.target)):null;
   const day=planDay(tasks||[],opts);
   return {ok:true,goal,current:cur??null,progress,ratePerDay,etaDays,
     onTrack:etaDays===null?null:(!goal.deadline||Date.now()+etaDays*86400000<=goal.deadline),day};
 })),"planGoal");
 // 4) Khám phá tính năng mới khi game update: panel/scene lạ được ghi
 //    nhận + đếm novelty; chỉ đề xuất quan sát an toàn, không tự mở/bấm
 //    thứ chưa biết (có thể là panel tiêu tiền như đấu giá 903).
 const discover=__captureESMFunction((__esmLocal16=((kind,id,meta)=>{
   const k=keyOf(kind)+'|'+keyOf(id);if(k==='|')return {ok:false};
   const known=!!S.discoveries[k];
   if(known&&Date.now()-(S.discoveries[k].lastSeen||0)<60000&&!meta?.classified)
     return {ok:true,novel:false,seen:S.discoveries[k].seen,classified:S.discoveries[k].classified,throttled:true,
       suggestion:S.discoveries[k].classified?'known':'observe_only_do_not_open_or_spend',
       unknownCount:Object.values(S.discoveries).filter(d=>!d.classified).length};
   const row=S.discoveries[k]||(S.discoveries[k]={kind:keyOf(kind),id:keyOf(id),firstSeen:Date.now(),seen:0,classified:false});
   row.seen++;row.lastSeen=Date.now();if(meta?.classified)row.classified=true;
   if(!known){journal('discovery',{kind:row.kind,id:row.id});scheduleSave();}
   return {ok:true,novel:!known,seen:row.seen,classified:row.classified,
     // Panel lạ xuất hiện thường xuyên (vòng 36) cần phân loại sớm,
     // vẫn không tự mở/tiêu.
     suggestion:row.classified?'known':row.seen>=20?'classify_soon_observe_only':'observe_only_do_not_open_or_spend',
     unknownCount:Object.values(S.discoveries).filter(d=>!d.classified).length};
 })),"discover");
 // 5) Tự đánh giá + đổi chiến lược: arm đang dùng thua arm tốt nhất quá
 //    biên và đủ mẫu thì đề xuất chuyển, ghi journal; module chủ quyết.
 const selfEvaluate=__captureESMFunction((__esmLocal17=((domain,context,currentArm,arms,opts)=>{
   const ranked=rank(domain,context,arms,opts);
   const cur=ranked.find(r=>r.arm===keyOf(currentArm));
   const best=ranked[0]||null;
   // Margin thích nghi (vòng 30, trung đạo): arm biến động cao cần
   // margin lớn hơn mới đề xuất switch, tránh nhảy qua lại theo nhiễu.
   const vol=Math.max(S.arms[armKey(keyOf(domain),keyOf(context),best?.arm)]?.vol||0,
     S.arms[armKey(keyOf(domain),keyOf(context),cur?.arm)]?.vol||0);
   const margin=opts?.margin===undefined?Math.max(0.1,Math.min(0.6,0.15+vol*0.5)):Number(opts.margin);
   const enough=cur&&best&&cur.n>=(Number(opts?.minSamples)||10)&&best.n>=(Number(opts?.minSamples)||10);
   const shouldSwitch=!!(enough&&best.arm!==cur.arm&&best.mean>cur.mean*(1+margin));
   const verdict={domain:keyOf(domain),current:cur?.arm??null,best:best?.arm??null,
     currentMean:cur?.mean??null,bestMean:best?.mean??null,shouldSwitch,
     reason:shouldSwitch?'best_arm_beats_current_by_margin':!enough?'insufficient_samples':'current_is_fine'};
   if(shouldSwitch)journal('strategy_switch',verdict);
   return verdict;
 })),"selfEvaluate");

 // perceive() nguồn thật: đọc qua KVPV_NATIVE (adapter một cửa) — hp dạng
 // [cur,max] như 50 defensiveHold, mapId từ scene.curSceneId. Trường nào
 // không đọc được thì bỏ trống, completeness tự phản ánh.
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
   for(const [metric,next] of milestones){
     if(!Number.isFinite(p[metric])||p[metric]<=0)continue;
     if(Object.values(S.goals).some(g=>g.metric===metric))continue;
     // Mục tiêu theo tốc độ thật (vòng 35): có lịch sử thì đặt mốc
     // ~7 ngày theo rate đo được, kẹp trong [mốc mặc định/2, x2].
     let target=next(p[metric]);
     const hist=S.perceptionHistory.filter(h=>Number.isFinite(h[metric]));
     if(hist.length>=2){
       const days=(hist.at(-1).at-hist[0].at)/86400000;
       if(days>=2){const rate=(hist.at(-1)[metric]-hist[0][metric])/days;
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
     S.eventSeen=S.eventSeen||{};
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
   // Position learning (vòng 12): mỗi nhịp, vòng đứng (305/310/lệch)
   // nhận reward = -%HP mất trong nhịp (server hp qua keeper status).
   // Keeper vẫn chủ vị trí; lõi chỉ học để đề xuất sau khi có số.
   let positionLearned=0;
   try{const k=W.KVPV_RANGE_KEEP310?.statusLite?.()??W.KVPV_RANGE_KEEP310?.status?.();
     const hp=Number(k?.hpPct),dist=Number(k?.distance);
     if(k&&Number.isFinite(hp)&&Number.isFinite(dist)&&k.scope&&k.scope!=='OUTSIDE'){
       const arm=Math.abs(dist-305)<=2?'ring305':Math.abs(dist-310)<=2?'ring310':'offband';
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
   try{for(const [key,row] of Object.entries(S.shadow)){
     if(!row.lastActual)continue;
     const [domain,context]=key.split('|');
     const arms=Object.keys(S.arms).filter(k=>k.startsWith(key+'|')).map(k=>k.slice(key.length+1));
     if(arms.length<2)continue;
     if(selfEvaluate(domain,context,row.lastActual,arms).shouldSwitch)switchProposals++;
   }}catch(_){}
   // Dọn trí nhớ cũ (vòng 21): arm không dùng 60 ngày + ít mẫu và
   // pattern kẹt im 7 ngày bị xoá — meta game đổi không bị bài cũ khoá,
   // bộ nhớ không phình vô hạn.
   let pruned=0;
   try{const nowMs=serverNow();
     for(const [k,a] of Object.entries(S.arms))
       if(nowMs-(a.lastAt||0)>60*86400000&&(a.n||0)<5){delete S.arms[k];pruned++;}
       // Quên có kiểm soát (vòng 115): arm vol cao cũ 30 ngày.
       else if(nowMs-(a.lastAt||0)>30*86400000&&(a.vol||0)>=1){delete S.arms[k];pruned++;}
     for(const [k,r] of Object.entries(S.reasons))
       if(nowMs-(r.hits.at(-1)||0)>7*86400000&&!r.pending){delete S.reasons[k];pruned++;}
     // Buông xả discovery đã phân loại cũ (vòng 42): giữ unknown để
     // còn phân loại, bỏ classified không thấy >90 ngày.
     for(const [k,d] of Object.entries(S.discoveries))
       if(d.classified&&nowMs-(d.lastSeen||0)>90*86400000){delete S.discoveries[k];pruned++;}
   }catch(_){}
   let proposed=[];try{proposed=autoGoal().proposed||[];}catch(_){}
   // Journal khi plannerReady đổi (vòng 57): mốc planner bắt đầu
   // dùng được số học, không spam mỗi tick.
   try{const ready=!!S.perception&&Object.values(S.arms).some(a=>a.domain==='daily-order');
     if(ready!==S.plannerReadySeen){S.plannerReadySeen=ready;journal('planner_ready',{ready});}
     const tl=plannerFeed([]).trustLabel;
     if(tl!==S.trustSeen){if(S.trustSeen!==undefined)journal('trust_changed',{from:S.trustSeen,to:tl});S.trustSeen=tl;}
     const eq=plannerFeed([]).evQuality;
     if(eq!==S.evQualitySeen){if(S.evQualitySeen!==undefined)journal('ev_quality_changed',{from:S.evQualitySeen,to:eq});S.evQualitySeen=eq;}
     const ps=S.perception?.at==null||serverNow()-S.perception.at>180000;
     if(ps!==S.perceptionStaleSeen){if(S.perceptionStaleSeen!==undefined)journal('perception_stale_changed',{from:S.perceptionStaleSeen,to:ps});S.perceptionStaleSeen=ps;}
     const es=Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>14*86400000).length/Object.keys(S.arms).length>0.5;
     if(es!==S.evStaleSeen){if(S.evStaleSeen!==undefined)journal('ev_stale_changed',{from:S.evStaleSeen,to:es});S.evStaleSeen=es;}}catch(_){}
   const tickMs=Date.now()-tickT0;
   S.brainTickLastMs=tickMs;S.brainTickMaxMs=Math.max(S.brainTickMaxMs||0,tickMs);
   S.brainTickTotalMs=(S.brainTickTotalMs||0)+tickMs;
   return {tick:S.brainTicks,tickMs,completeness:perception?.completeness??null,
     anomalies:perception?.anomalies||[],reasonsFed:fed,eventsObserved,dailyLearned,positionLearned,strategyLearned,goalsClosed,switchProposals,pruned,plannerReady:!!S.plannerReadySeen,autoGoals:proposed.map(g=>g.id)};
 };

 // Báo cáo divergence tổng hợp (vòng 13): một chỗ cho làn tích hợp đọc,
 // kèm phán quyết thay mầm: đủ 200 lần so + lệch <5% = sẵn sàng bàn thay;
 // lệch >=20% = lõi đang học khác hẳn mầm, giữ shadow điều tra.
 const divergenceReport=()=>Object.entries(S.shadow).map(([key,v])=>{
   const rate=v.compared?v.diverged/v.compared:0;
   // Ngưỡng mẫu thích nghi (vòng 31, kiên nhẫn): context biến động
   // cao cần nhiều mẫu hơn 200 mới phán verdict.
   const [dom,ctx]=key.split('|');
   const vols=Object.values(S.arms).filter(a=>a.domain===dom&&a.context===ctx).map(a=>a.vol||0);
   const avgVol=vols.length?vols.reduce((s,x)=>s+x,0)/vols.length:0;
   const required=Math.round(Math.min(600,200*(1+avgVol)));
   return {key,compared:v.compared,diverged:v.diverged,divergenceRate:rate,required,
     verdict:v.compared<required?'collecting':rate<0.05?'ready_to_discuss_replace':rate>=0.2?'investigate_divergence':'keep_shadow'};
 }).sort((a,b)=>b.compared-a.compared);

 // Báo cáo mục tiêu (vòng 16): tiến độ + ETA từng goal từ perception
 // thật; goal đạt mốc tự đóng + journal, autoGoal đặt mốc kế tiếp.
 const goalReport=()=>Object.values(S.goals).map(g=>{
   const p=planGoal(g.id);
   return {id:g.id,metric:g.metric,target:g.target,current:S.perception?.[g.metric]??null,
     progress:p.progress??null,etaDays:p.etaDays??null,ratePerDay:p.ratePerDay??null,
     // Mục tiêu ì (vòng 46): rate<=0 hoặc ETA>30d là stale, cần đổi
     // cách làm thay vì chờ.
     stale:(p.ratePerDay!==null&&p.ratePerDay!==undefined&&p.ratePerDay<=0)||(p.etaDays!==null&&p.etaDays!==undefined&&p.etaDays>30)};
 });
 const summary=()=>{
   const d=divergenceReport();
   const parts=d.map(r=>`${r.key} ${r.compared}/${r.required} lần lệch ${(r.divergenceRate*100).toFixed(1)}% [${r.verdict}]`);
   const goals=goalReport().map(g=>`${g.metric} ${g.progress===null?'?':Math.round(g.progress*100)+'%'}${g.etaDays===null?'':` ETA ${g.etaDays.toFixed(1)}d`}`);
   return `learning arms ${Object.keys(S.arms).length} · clean ${(S.observed+S.rejected?S.observed/(S.observed+S.rejected):1).toFixed(3)} (${status().signalHealth}/${status().brainHealth}) · brainTicks ${S.brainTicks}`+
     (parts.length?` · shadow: ${parts.join('; ')}`:' · shadow: chưa có dữ liệu')+(goals.length?` · goals: ${goals.join('; ')}`:'')+
     // Popup lạ thường xuyên (vòng 67): hiện trong summary để
     // tích hợp thấy cần phân loại, vẫn observe-only.
     (status().frequentUnknown?` · frequentUnknown ${status().frequentUnknown}`:'')+
     (Object.values(S.arms).some(a=>(a.vol||0)>=1)?` · drift ${Object.values(S.arms).filter(a=>(a.vol||0)>=1).length}`:'')+
     (plannerFeed([]).alerts.length?` · alerts ${plannerFeed([]).alerts.join(',')}`:'')+
     (plannerFeed([]).feedHealth!=='ok'?` · feed ${plannerFeed([]).feedHealth}`:'')+
     (plannerFeed([]).trustLabel!=='high'?` · trust ${plannerFeed([]).trustLabel}`:'')+
     (plannerFeed([]).evSkewHigh?' · ev-skew':'')+
     (plannerFeed([]).evQualityFlapping?' · ev-flap':'')+
     (plannerFeed([]).journalFull?' · journal-full':'')+
     (plannerFeed([]).journalStale?' · journal-stale':'')+
     ` · arms ${Object.keys(S.arms).length}`+
     (plannerFeed([]).armsNearCap?' · arms-near-cap':'')+
     ` · free ${plannerFeed([]).armsFree}`+
     ` · obs ${S.observed}`+
     ` · rej ${S.rejected}`+
     ` · ticks ${S.brainTicks}`+
     ` · goals ${Object.keys(S.goals).length}`+
     ` · disc ${Object.keys(S.discoveries).length}`+
     ` · shadow ${Object.keys(S.shadow).length}`+
     ` · reasons ${Object.keys(S.reasons).length}`+
     ` · events ${Object.keys(S.events).length}`+
     ` · journal ${S.journal.length}`+
     ` · hist ${S.perceptionHistory.length}`+
     (S.enabled?' · on':' · OFF')+
     ` · skew ${clockSkewMs()??'na'}`+
     ` · dom ${DOMAINS.size}`+
     ` · abd ${Object.keys(Object.values(S.arms).reduce((m,a)=>{m[a.domain]=1;return m;},{})).length}`+
     ` · cov ${(Object.keys(Object.values(S.arms).reduce((m,a)=>{m[a.domain]=1;return m;},{})).length/DOMAINS.size).toFixed(2)}`+
     ` · comp ${S.perception?.completeness??'na'}`+
     ` · anom ${(S.perception?.anomalies||[]).length}`+
     ` · map ${S.perception?.mapId??'na'}`+
     ` · lv ${S.perception?.level??'na'}`+
     ` · pow ${S.perception?.power??'na'}`+
     ` · hp ${S.perception?.hp??'na'}/${S.perception?.hpMax??'na'}`+
     ` · bag ${S.perception?.bagFree??'na'}`+
     ` · quest ${S.perception?.questDone??'na'}/${S.perception?.questTotal??'na'}`+
     ` · evact ${S.perception?.eventActive??'na'}`+
     ` · gold ${S.perception?.gold??'na'}`+
     ` · ingot ${S.perception?.ingot??'na'}`+
     ` · jade ${S.perception?.jade??'na'}`+
     ` · skillcur ${S.perception?.skillCurrency??'na'}`+
     ` · exp ${S.perception?.exp??'na'}`+
     ` · pat ${S.perception?.at??'na'}`+
     ` · scene ${S.perception?.sceneType??'na'}`+
     ` · page ${S.perception?.at!=null?Math.max(0,serverNow()-S.perception.at):'na'}`+
     `${S.perception?.at==null||serverNow()-S.perception.at>180000?' · perception-stale':''}`+
     `${S.journal.filter(j=>j.kind==='perception_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3?' · perception-flap':''}`+
     `${Object.keys(S.arms).length&&Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>14*86400000).length/Object.keys(S.arms).length>0.5?' · ev-stale':''}`+
     `${S.journal.filter(j=>j.kind==='ev_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3?' · ev-stale-flap':''}`;
 };

 // Export journal cho làn 17 (vòng 18): redact mọi khoá định danh
 // (actor/account/token/uid/id dài) đệ quy, cap 200 mục.
 let exporting=false;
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
   return {v:2,exportedAt:serverNow(),summary:summary(),brainHealth:status().brainHealth,
     divergence:divergenceReport(),goals:goalReport(),selfTest:selfTest(),
     // Schema plannerFeed cho làn 17 (vòng 55): feed rỗng mẫu.
     plannerFeed:redact(plannerFeed([])),
     journal:redact(S.journal.slice(-200))};
 };

 // Tự kiểm bất biến (vòng 20): làn tích hợp/monitor gọi một chỗ để biết
 // lõi còn lành — domain allowlist, trần bộ nhớ, shadow nhất quán.
 // Đầu vào cho planner toàn cục làn 21 (vòng 47, lệnh Abigail bật
 // planner live): một chỗ gom giá trị việc đã học, cửa sổ sự kiện dự
 // đoán, mục tiêu ì, verdict shadow — planner xếp việc, lõi chỉ cấp
 // số đo server-confirmed.
 const plannerFeed=(tasks)=>{
   const now=serverNow();
   const jobs=(Array.isArray(tasks)?tasks:[]).map(t=>{
     const learned=S.arms[armKey('daily-order','default',keyOf(t?.id))];
     const ev=S.events[keyOf(t?.id)]?predictEvent(t.id,now):null;
     return {...t,learnedValue:learned?learned.ema/(1+(learned.vol||0))/(1+Math.max(0,(now-(learned.lastAt||now))/86400000)/14):null,
       learnedSamples:learned?.n||0,
       learnedAgeDays:learned?Math.max(0,(now-(learned.lastAt||now))/86400000):null,
       // Tin cậy giá trị học (vòng 52): mẫu nhiều + vol thấp = cao.
       valueConfidence:learned?Math.max(0,Math.min(1,(learned.n/(learned.n+10))/(1+(learned.vol||0))/(1+Math.max(0,(now-(learned.lastAt||now))/86400000)/14))):0,
       eventWindow:ev&&ev.nextAt?{nextAt:ev.nextAt,windowStart:ev.windowStart,windowEnd:ev.windowEnd,confidence:ev.confidence}:null,
       // Độ khẩn (vòng 49): cửa sổ sự kiện mở trong 30 phút = 1,
       // xa dần về 0 — planner cộng vào điểm xếp việc.
       urgency:ev&&ev.windowStart?Math.max(0,Math.min(1,1-(ev.windowStart-now)/1800000)):0};
   });
   return {v:1,at:now,jobs,goals:goalReport(),staleGoals:goalReport().filter(g=>g.stale).map(g=>g.id),
     divergence:divergenceReport(),signalHealth:status().signalHealth,
     // Việc kế tiếp gợi ý (vòng 48): job giá trị học cao nhất chưa
     // tới cửa sổ sự kiện — planner quyết cuối, đây chỉ là gợi ý đo.
     // Điểm gợi ý (vòng 50): giá trị học nhân độ khẩn, planner vẫn
     // quyết cuối theo rank/lease của nó.
     // Tình huống (vòng 59): job giá trị cao nhưng đang kẹt (id xuất
     // hiện trong mẫu stuck) thì gợi ý nó là vòng lặp kẹt — phạt
     // điểm 10 lần, planner vẫn thấy stuck để quyết.
     nextSuggested:(()=>{const stuckIds=new Set(diagnose().flatMap(d=>[d.module,d.reason]));
       // Tình huống event chồng nhau (vòng 60): urgency bằng nhau,
       // giá trị cao nhưng tin cậy thấp không thắng chắc chắn —
       // điểm nhân (0.5+0.5*confidence).
       const score=j=>j.learnedValue*(1+j.urgency)*(0.5+0.5*(j.valueConfidence||0))/(stuckIds.has(keyOf(j.id))?10:1);
       // Tín hiệu mâu thuẫn (vòng 64): signalHealth noisy thì
       // không gợi ý — số học đang bẩn, planner dùng rank mặc định.
       if(status().signalHealth==='noisy')return null;
       // Mẫu quá ít (vòng 76): mọi job confidence<0.1 thì không gợi ý.
       if(jobs.every(j=>j.learnedValue===null||j.valueConfidence<0.1))return null;
       // Meta shift (vòng 78): số học cũ không còn tin, không gợi ý.
       if(Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3)return null;
       // Stale (vòng 85): học cũ >7 ngày không gợi ý.
       if(Object.keys(S.arms).length>0&&serverNow()-Object.values(S.arms).reduce((m,a)=>Math.max(m,a.lastAt||0),0)>7*86400000)return null;
       // Đổi acc (vòng 93): tick đầu sau đổi không gợi ý.
       if((S.perception?.anomalies||[]).includes('actor_changed'))return null;
       // Perception stale (vòng 229): context cũ >3 phút không gợi ý.
       if(S.perception?.at==null||serverNow()-S.perception.at>180000)return null;
       // Mâu thuẫn (vòng 103): tín hiệu lạ như 2616/TQ không vào,
       // không gợi ý dựa trên số cũ.
       if((S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved'))return null;
       // Trust gộp thấp (vòng 107): nhiều tín hiệu xấu cùng lúc.
       if(S.journal.filter(j=>j.kind==='trust_changed'&&serverNow()-(j.at||0)<3600000).length>=3)return null;
       if(S.journal.filter(j=>j.kind==='ev_quality_changed'&&serverNow()-(j.at||0)<3600000).length>=3)return null;
       if(S.journal.filter(j=>j.kind==='perception_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3)return null;
       if(Object.keys(S.arms).length&&Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>14*86400000).length/Object.keys(S.arms).length>0.5)return null;
       if(S.journal.filter(j=>j.kind==='ev_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3)return null;
       {const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
        if(vs.length>=3){const m=vs.reduce((a,b)=>a+b,0)/vs.length;
         const s=[...vs].sort((a,b)=>a-b);const med=s[Math.floor(s.length/2)];
         if(med>0&&m/med>3)return null;}}
       {let t=1;if(status().signalHealth==='noisy')t-=0.4;if(S.perception?.at==null||serverNow()-S.perception.at>180000)t-=0.2;
        if(Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3)t-=0.2;
        if(t<0.5)return null;}
       return jobs.filter(j=>j.learnedValue!==null).sort((a,b)=>score(b)-score(a))[0]?.id||null;})(),
     perception:S.perception,unknownDiscoveries:status().unknownDiscoveries,
     // Mẫu kẹt hiện tại (vòng 51): planner tránh/deprioritize việc
     // thuộc module đang kẹt, kèm chiến lược thoát đã học.
     stuck:diagnose(),
     // Goal xung đột rank (vòng 65): goalPressure 0-1 từ goal stale/
     // ETA dài — planner cân nhưng rank cứng (event/thí luyện/dung
     // luyện) vẫn thắng, goal không tự vượt rank.
     // Đổi map giữa chừng (vòng 66): mapId hiện tại để planner
     // không dùng số học map cũ cho map mới.
     mapId:S.perception?.mapId??null,
     actorId:S.perception?.actorId??null,
     // Map/job chưa từng học (vòng 68): coldStart khi không job nào
     // có learnedValue — planner biết đang mù số học.
     coldStart:jobs.length>0&&jobs.every(j=>j.learnedValue===null),
     // Mẫu ít toàn cục (vòng 75): avgConfidence job đã học.
     avgConfidence:(()=>{const js=jobs.filter(j=>j.learnedValue!==null);
       return js.length?js.reduce((s,j)=>s+j.valueConfidence,0)/js.length:0;})(),
     // Drift (vòng 69): arm vol cao bất thường = meta/boss đổi,
     // planner biết số học đang trôi.
     driftArms:Object.values(S.arms).filter(a=>(a.vol||0)>=1).length,
     // Meta đổi sau update (vòng 77): >30% arm drift = metaShift,
     // không có version marker trong client nên suy từ reward.
     metaShift:Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3,
     // Feed health (vòng 80): một nhãn cho planner/monitor.
     // Dữ liệu cũ (vòng 84): arm mới nhất >7 ngày = stale.
     newestArmAt:Object.values(S.arms).reduce((m,a)=>Math.max(m,a.lastAt||0),0),
     networkSkips:S.networkSkips||0,
     actorChanged:!!(S.perception?.anomalies||[]).includes('actor_changed'),
     anomalies:S.perception?.anomalies||[],
     contradiction:(S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved'),
     trustChanges:S.journal.filter(j=>j.kind==='trust_changed').length,
     evQualityChanges:S.journal.filter(j=>j.kind==='ev_quality_changed').length,
     evQualityFlapping:S.journal.filter(j=>j.kind==='ev_quality_changed'&&serverNow()-(j.at||0)<3600000).length>=3,
     journalKinds:Object.keys(S.journal.reduce((m,j)=>{m[j.kind]=(m[j.kind]||0)+1;return m;},{})).length,
     journalSize:S.journal.length,
     journalFull:S.journal.length>=200,
     journalAgeDays:S.journal.length?Math.max(0,(serverNow()-(S.journal[0].at||serverNow()))/86400000):0,
     journalLastKind:S.journal.length?S.journal[S.journal.length-1].kind:null,
     journalLastAgeMs:S.journal.length?Math.max(0,serverNow()-(S.journal[S.journal.length-1].at||serverNow())):null,
     journalStale:S.journal.length>0&&serverNow()-(S.journal[S.journal.length-1].at||serverNow())>3600000,
     armsTotal:Object.keys(S.arms).length,
     armsCapRatio:Object.keys(S.arms).length/4000,
     armsNearCap:Object.keys(S.arms).length>=3600,
     armsFree:4000-Object.keys(S.arms).length,
     observed:S.observed,
     rejected:S.rejected,
     cleanRatio:S.observed+S.rejected?S.observed/(S.observed+S.rejected):1,
     brainTicks:S.brainTicks,
     goalsCount:Object.keys(S.goals).length,
     discoveriesCount:Object.keys(S.discoveries).length,
     shadowKeys:Object.keys(S.shadow).length,
     reasonsCount:Object.keys(S.reasons).length,
     eventsCount:Object.keys(S.events).length,
     historyCount:S.perceptionHistory.length,
     enabled:S.enabled,
     clockSkewMs:clockSkewMs(),
     domainsCount:DOMAINS.size,
     activeDomains:Object.keys(Object.values(S.arms).reduce((m,a)=>{m[a.domain]=1;return m;},{})).length,
     domainCoverage:Object.keys(Object.values(S.arms).reduce((m,a)=>{m[a.domain]=1;return m;},{})).length/DOMAINS.size,
     completeness:S.perception?.completeness??null,
     anomaliesCount:(S.perception?.anomalies||[]).length,
     mapKnown:S.perception?.mapId!=null,
     level:S.perception?.level??null,
     power:S.perception?.power??null,
     hp:S.perception?.hp??null,
     hpMax:S.perception?.hpMax??null,
     bagFree:S.perception?.bagFree??null,
     questDone:S.perception?.questDone??null,
     questTotal:S.perception?.questTotal??null,
     eventActive:S.perception?.eventActive??null,
     gold:S.perception?.gold??null,
     ingot:S.perception?.ingot??null,
     jade:S.perception?.jade??null,
     skillCurrency:S.perception?.skillCurrency??null,
     exp:S.perception?.exp??null,
     perceptionAt:S.perception?.at??null,
     sceneType:S.perception?.sceneType??null,
     perceptionAgeMs:S.perception?.at!=null?Math.max(0,serverNow()-S.perception.at):null,
     perceptionStale:S.perception?.at==null||serverNow()-S.perception.at>180000,
     perceptionStaleChanges:S.journal.filter(j=>j.kind==='perception_stale_changed').length,
     perceptionStaleFlapping:S.journal.filter(j=>j.kind==='perception_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3,
     trustFlapping:S.journal.filter(j=>j.kind==='trust_changed'&&serverNow()-(j.at||0)<3600000).length>=3,
     volatileArms:Object.values(S.arms).filter(a=>(a.vol||0)>=1).length,
     evSpread:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       return vs.length>1?Math.max(...vs)-Math.min(...vs):0;})(),
     evMean:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       return vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:0;})(),
     evOutlier:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       if(vs.length<3)return false;const m=vs.reduce((a,b)=>a+b,0)/vs.length;
       return Math.max(...vs)>m*5;})(),
     evJobs:jobs.filter(j=>j.learnedValue!==undefined).length,
     evAgeMean:(()=>{const vs=jobs.map(j=>j.learnedAgeDays).filter(v=>v!=null);
       return vs.length?vs.reduce((a,b)=>a+b,0)/vs.length:null;})(),
     evAgeMax:(()=>{const vs=jobs.map(j=>j.learnedAgeDays).filter(v=>v!=null);
       return vs.length?Math.max(...vs):null;})(),
     evStaleJobs:jobs.filter(j=>j.learnedAgeDays!=null&&j.learnedAgeDays>14).length,
     evFreshJobs:jobs.filter(j=>j.learnedAgeDays!=null&&j.learnedAgeDays<=1).length,
     evStaleRatio:(()=>{const n=jobs.filter(j=>j.learnedAgeDays!=null).length;
       return n?jobs.filter(j=>j.learnedAgeDays>14).length/n:null;})(),
     evStaleChanges:S.journal.filter(j=>j.kind==='ev_stale_changed').length,
     evStaleFlapping:S.journal.filter(j=>j.kind==='ev_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3,
     evMedian:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined).sort((a,b)=>a-b);
       return vs.length?vs[Math.floor(vs.length/2)]:0;})(),
     evMedianOutlier:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined).sort((a,b)=>a-b);
       if(vs.length<3)return false;const med=vs[Math.floor(vs.length/2)];
       return med>0&&Math.max(...vs)>med*10;})(),
     evSkew:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       if(!vs.length)return 0;const m=vs.reduce((a,b)=>a+b,0)/vs.length;
       const s=[...vs].sort((a,b)=>a-b);const med=s[Math.floor(s.length/2)];
       return med>0?m/med:0;})(),
     evSkewHigh:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       if(vs.length<3)return false;const m=vs.reduce((a,b)=>a+b,0)/vs.length;
       const s=[...vs].sort((a,b)=>a-b);const med=s[Math.floor(s.length/2)];
       return med>0&&m/med>3;})(),
     evQuality:(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       if(vs.length<3)return 'few';const m=vs.reduce((a,b)=>a+b,0)/vs.length;
       const s=[...vs].sort((a,b)=>a-b);const med=s[Math.floor(s.length/2)];
       return med>0&&m/med>3?'skewed':'ok';})(),
     trustLabel:(()=>{const t=(()=>{let x=1;if(status().signalHealth==='noisy')x-=0.4;if(S.perception?.at==null||serverNow()-S.perception.at>180000)x-=0.2;if(Object.keys(S.arms).length&&Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>14*86400000).length/Object.keys(S.arms).length>0.5)x-=0.2;
       if((S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved'))x-=0.4;
       if(Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3)x-=0.2;
       {const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);if(vs.length>=3&&Math.max(...vs)>vs.reduce((a,b)=>a+b,0)/vs.length*5)x-=0.2;}
       return Math.max(0,x);})();return t>=0.8?'high':t>=0.5?'medium':'low';})(),
     trustScore:(()=>{let t=1;if(status().signalHealth==='noisy')t-=0.4;if(S.perception?.at==null||serverNow()-S.perception.at>180000)t-=0.2;if(Object.keys(S.arms).length&&Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>14*86400000).length/Object.keys(S.arms).length>0.5)t-=0.2;
       if((S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved'))t-=0.4;
       if(Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3)t-=0.2;
       {const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);if(vs.length>=3&&Math.max(...vs)>vs.reduce((a,b)=>a+b,0)/vs.length*5)t-=0.2;}
       return Math.max(0,t);})(),
     // Anomaly lặp (vòng 96): đếm trong history, lặp nhiều = bình thường mới.
     anomalyCounts:(()=>{const c={};for(const h of S.perceptionHistory)for(const a of h.anomalies||[])c[a]=(c[a]||0)+1;return c;})(),
     // Bài học hết hạn (vòng 97): arm >30 ngày chưa cập nhật.
     expiredArms:Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>30*86400000).length,
     freshArms:Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)<=86400000).length,
     armAgeDays:(()=>{const as=Object.values(S.arms);return as.length?as.reduce((s,a)=>s+Math.max(0,(serverNow()-(a.lastAt||0))/86400000),0)/as.length:0;})(),
     feedHealth:(S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved')?'contradiction':(S.perception?.at==null||serverNow()-S.perception.at>180000)?'perception-stale':(Object.keys(S.arms).length&&Object.values(S.arms).filter(a=>serverNow()-(a.lastAt||0)>14*86400000).length/Object.keys(S.arms).length>0.5)?'ev-stale':status().signalHealth==='noisy'?'noisy':(Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3)?'meta-shift':(Object.keys(S.arms).length>0&&serverNow()-Object.values(S.arms).reduce((m,a)=>Math.max(m,a.lastAt||0),0)>7*86400000)?'stale':(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
       if(vs.length>=3){const m=vs.reduce((a,b)=>a+b,0)/vs.length;
        const s=[...vs].sort((a,b)=>a-b);const med=s[Math.floor(s.length/2)];
        if(med>0&&m/med>3)return 'skewed';}return 'ok';})(),
     // Alert gộp (vòng 72): planner đọc một mảng thay vì nhiều cờ.
     alerts:[...(S.perception?.bagFree!==undefined&&S.perception.bagFree<=5?['bag']:[]),
       ...(S.perception?.hpMax>0&&S.perception.hp/S.perception.hpMax<0.2?['hp']:[]),
       ...(Object.values(S.arms).some(a=>(a.vol||0)>=1)?['drift']:[]),
       ...(Object.keys(S.arms).length>0&&Object.values(S.arms).filter(a=>(a.vol||0)>=1).length/Object.keys(S.arms).length>0.3?['meta']:[]),
       ...((S.perception?.anomalies||[]).includes('currency_decrease')?['currency']:[]),
       ...((S.perception?.anomalies||[]).some(a=>a==='level_decrease'||a==='power_halved')?['contradiction']:[]),
       ...(()=>{const vs=jobs.map(j=>j.learnedValue).filter(v=>v!==undefined);
         if(vs.length<3)return [];const m=vs.reduce((a,b)=>a+b,0)/vs.length;
         const s=[...vs].sort((a,b)=>a-b);const med=s[Math.floor(s.length/2)];
         return med>0&&m/med>3?['skew']:[];})(),
       ...(S.journal.filter(j=>j.kind==='ev_quality_changed'&&serverNow()-(j.at||0)<3600000).length>=3?['flap']:[]),
       ...(Object.keys(S.arms).length>=3600?['cap']:[]),
       ...(S.perception?.at==null||serverNow()-S.perception.at>180000?['perception-stale']:[]),
       ...(S.journal.filter(j=>j.kind==='perception_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3?['perception-flap']:[]),
       ...(()=>{const n=jobs.filter(j=>j.learnedAgeDays!=null).length;
         return n&&jobs.filter(j=>j.learnedAgeDays>14).length/n>0.5?['ev-stale']:[];})(),
       ...(S.journal.filter(j=>j.kind==='ev_stale_changed'&&serverNow()-(j.at||0)<3600000).length>=3?['ev-flap']:[])],
     goalPressure:(()=>{const gs=goalReport();if(!gs.length)return 0;
       return Math.min(1,gs.filter(g=>g.stale).length/gs.length);})(),
     // Tình huống túi đầy + daily chưa xong (vòng 61): bagAlert để
     // planner chèn dung luyện rank7 trước job thường.
     bagAlert:S.perception?.bagFree!==undefined&&S.perception.bagFree<=5,
     // Tình huống HP thấp giữa event (vòng 62): hpAlert để planner
     // không gợi ý job farm nguy hiểm khi sắp chết.
     hpAlert:!!(S.perception?.hpMax>0&&S.perception.hp/S.perception.hpMax<0.2),
     // Tình huống reset 05:00 VN giữa daily (vòng 63): ms tới reset
     // kế để planner không bắt job dài sát reset.
     msToReset:(()=>{const vn=new Date(now+7*3600000);const reset=Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate(),5)-7*3600000;
       return (reset>now?reset:reset+86400000)-now;})(),
     frequentUnknown:status().frequentUnknown};
 };
 const selfTest=()=>{
   const checks=[];
   const add=(name,ok)=>checks.push({name,ok:!!ok});
   add('arms_within_cap',Object.keys(S.arms).length<=LIMITS.arms);
   add('arms_domains_allowed',Object.values(S.arms).every(a=>DOMAINS.has(a.domain)));
   add('journal_within_cap',S.journal.length<=LIMITS.journal);
   add('reasons_within_cap',Object.keys(S.reasons).length<=LIMITS.reasons);
   add('shadow_consistent',Object.values(S.shadow).every(r=>r.diverged<=r.compared));
   add('perception_history_capped',S.perceptionHistory.length<=288);
   add('clean_ratio_sane',S.observed>=0&&S.rejected>=0);
   add('goals_valid',Object.values(S.goals).every(g=>PERCEIVE_FIELDS.includes(g.metric)&&Number.isFinite(g.target)));
   add('arm_vol_finite',Object.values(S.arms).every(a=>a.vol===undefined||Number.isFinite(a.vol)));
   add('events_capped',Object.values(S.events).every(e=>e.starts.length<=50));
   add('planner_feed_v1',plannerFeed([]).v===1);
   add('planner_alerts_bool',typeof plannerFeed([]).bagAlert==='boolean'&&typeof plannerFeed([]).hpAlert==='boolean');
   add('alerts_subset',plannerFeed([]).alerts.every(a=>['bag','hp','drift','meta','currency','contradiction','skew','flap','cap','perception-stale','perception-flap','ev-stale','ev-flap'].includes(a)));
   add('feed_health_label',['ok','noisy','meta-shift','stale','contradiction','skewed','perception-stale','ev-stale'].includes(plannerFeed([]).feedHealth));
   add('network_skips_counted',Number.isFinite(S.networkSkips||0));
   add('arm_age_finite',Number.isFinite(plannerFeed([]).armAgeDays));
   add('trust_valid',['high','medium','low'].includes(plannerFeed([]).trustLabel));
   add('ev_finite',Number.isFinite(plannerFeed([]).evSkew)&&Number.isFinite(plannerFeed([]).evMedian));
   add('ev_quality_valid',['few','skewed','ok'].includes(plannerFeed([]).evQuality));
   add('flap_bool',typeof plannerFeed([]).evQualityFlapping==='boolean');
   add('journal_finite',Number.isFinite(plannerFeed([]).journalAgeDays)&&plannerFeed([]).journalSize<=200);
   add('journal_stale_bool',typeof plannerFeed([]).journalStale==='boolean');
   add('arms_cap_valid',plannerFeed([]).armsCapRatio>=0&&plannerFeed([]).armsCapRatio<=1);
   add('arms_free_valid',plannerFeed([]).armsFree+plannerFeed([]).armsTotal===4000);
   add('clean_ratio_valid',plannerFeed([]).cleanRatio>=0&&plannerFeed([]).cleanRatio<=1);
   add('perception_stale_bool',typeof plannerFeed([]).perceptionStale==='boolean');
   add('ev_age_valid',plannerFeed([]).evAgeMean===null||Number.isFinite(plannerFeed([]).evAgeMean));
   add('ev_stale_flap_bool',typeof plannerFeed([]).evStaleFlapping==='boolean');
   add('counts_valid',plannerFeed([]).eventsCount>=0&&plannerFeed([]).reasonsCount>=0);
   return {ok:checks.every(c=>c.ok),checks,failed:checks.filter(c=>!c.ok).map(c=>c.name)};
 };
 const status=__captureESMFunction((__esmLocal9=(()=>({
   enabled:S.enabled,arms:Object.keys(S.arms).length,
   armsByDomain:Object.values(S.arms).reduce((m,a)=>{m[a.domain]=(m[a.domain]||0)+1;return m;},{}),
   observed:S.observed,rejected:S.rejected,
   cleanRatio:S.observed+S.rejected?S.observed/(S.observed+S.rejected):null,
   signalHealth:!(S.observed+S.rejected)?'unknown':(S.observed/(S.observed+S.rejected))>=0.9?'clean':(S.observed/(S.observed+S.rejected))>=0.5?'mixed':'noisy',
   diagnoses:S.diagnoses,stuckPatterns:diagnose().length,events:Object.keys(S.events).length,
   journal:S.journal.slice(-20),persist:S.persist,loaded:S.loaded,lastError:S.lastError,
   domains:[...DOMAINS],clockSkewMs:clockSkewMs(),currencyIds:CURRENCY_IDS,goals:Object.keys(S.goals).length,
   discoveries:Object.keys(S.discoveries).length,unknownDiscoveries:Object.values(S.discoveries).filter(d=>!d.classified).length,
   frequentUnknown:Object.values(S.discoveries).filter(d=>!d.classified&&(d.seen||0)>=20).length,
   brainTicks:S.brainTicks,lastBrainTickAt:S.lastBrainTickAt,brainTickLastMs:S.brainTickLastMs||0,brainTickMaxMs:S.brainTickMaxMs||0,brainTickAvgMs:S.brainTicks?Math.round((S.brainTickTotalMs||0)/S.brainTicks*100)/100:0,
   // Sức khoẻ nhịp não (vòng 38, tiết độ): avg>50ms là nặng, monitor
   // thấy ngay không cần tự suy từ số thô.
   brainHealth:!S.brainTicks?'unknown':((S.brainTickTotalMs||0)/S.brainTicks)>50?'heavy':((S.brainTickTotalMs||0)/S.brainTicks)>10?'ok':'light',
   shadow:Object.fromEntries(Object.entries(S.shadow).map(([k,v])=>[k,{...v,divergenceRate:v.compared?v.diverged/v.compared:null}])),
   perceptionCompleteness:S.perception?PERCEIVE_FIELDS.filter(f=>S.perception[f]!==undefined).length/PERCEIVE_FIELDS.length:null,
   // Planner sẵn sàng (vòng 54): có perception + ít nhất 1 arm daily.
   plannerReady:!!S.perception&&Object.values(S.arms).some(a=>a.domain==='daily-order'),
 }))),"status");
 const snapshot=__captureESMFunction((__esmLocal10=(()=>JSON.parse(JSON.stringify({
   v:1,arms:S.arms,events:S.events,journal:S.journal,observed:S.observed,rejected:S.rejected,diagnoses:S.diagnoses,
   goals:S.goals,discoveries:S.discoveries,perception:S.perception,
   shadow:S.shadow,reasons:S.reasons,perceptionHistory:S.perceptionHistory.slice(-288),brainTicks:S.brainTicks,
 })))),"snapshot");
 const restore=__captureESMFunction((__esmLocal11=((snap)=>{
   if(!snap||snap.v!==1||typeof snap.arms!=='object')return {ok:false,reason:'invalid_snapshot'};
   S.arms=Object.create(null);
   for(const [k,v] of Object.entries(snap.arms).slice(0,LIMITS.arms))
     if(v&&DOMAINS.has(v.domain)&&Number.isFinite(Number(v.ema)))S.arms[k]={...v,n:Number(v.n)||0,sum:Number(v.sum)||0,ema:clampReward(Number(v.ema)),lastAt:Number(v.lastAt)||0};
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
   journal('restore',{arms:Object.keys(S.arms).length});scheduleSave();
   return {ok:true,arms:Object.keys(S.arms).length};
 })),"restore");
 const reset=__captureESMFunction((__esmLocal12=((domain)=>{
   if(domain){const d=keyOf(domain);for(const k of Object.keys(S.arms))if(S.arms[k].domain===d)delete S.arms[k];}
   else{S.arms=Object.create(null);S.reasons=Object.create(null);S.events=Object.create(null);}
   journal('reset',{domain:domain||'all'});scheduleSave();
   return {ok:true,arms:Object.keys(S.arms).length};
 })),"reset");
 // Bền qua phiên: IndexedDB như quiz; lỗi IDB thì localStorage; cả hai
 // lỗi thì chạy bộ nhớ và báo ở status, không ném lỗi ra ngoài.
 let saveTimer=null,idb=null;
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
export const api=Object.freeze({
  get KVPV_LEARNING(){return globalThis.KVPV_LEARNING;},
});
