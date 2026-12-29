/* ===== KVPV SRC =====
 * Trả lời câu đố bằng đáp án đã có. KVPV_QUIZ_AUTO.
 * Đọc kho cũ localStorage kvpv.quiz.answers.v1 rồi kho IndexedDB kvpv.quiz.answers.v2.
 * Chuẩn hóa câu hỏi tiếng Việt trước khi tra. Không đoán đáp án khi kho không có câu đó.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S + persistQuizLearning
 *   2. File store: storeHandle, initialize, appendToFile, backfillFile, connectFile
 *   3. Kết quả server + export (serverResult, exportRows, exportJSON, exportCSV, importJSON)
 *   4. Điểm cao + trạng thái (topScore, scoreRewardsClaimable, minutesUntilNextWindow, status)
 *   5. Panel + nút
 *   6. Tự vào + nhận thưởng điểm (autoJoin, claimScoreReward)
 *   7. tick + stop + onResult
 *   8. KVPV_QUIZ_AUTO
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_QUIZ_AUTO as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_QUIZ_AUTO_sync(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_stop(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_status(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_panel(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["panel"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.panel is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_connectFile(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["connectFile"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.connectFile is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_exportJSON(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["exportJSON"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.exportJSON is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_exportCSV(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["exportCSV"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.exportCSV is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_importJSON(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["importJSON"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.importJSON is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_answerCount(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["answerCount"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.answerCount is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO_allAnswers(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["allAnswers"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO.allAnswers is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUIZ_AUTO__handoff(...args){const target=globalThis["KVPV_QUIZ_AUTO"];const fn=globalThis["KVPV_QUIZ_AUTO"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_QUIZ_AUTO._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_1_1_0};
export {__esmLocal1 as local_norm_1};
export {__esmLocal2 as local_model_2};
export {__esmLocal3 as local_own_3};
export {__esmLocal4 as local_inside_4};
export {__esmLocal5 as local_request_5};
export {__esmLocal6 as local_anonymous_28_31_6};
export {__esmLocal7 as local_onsuccess_7};
export {__esmLocal8 as local_onerror_8};
export {__esmLocal9 as local_txDone_9};
export {__esmLocal10 as local_anonymous_29_29_10};
export {__esmLocal11 as local_oncomplete_11};
export {__esmLocal12 as local_onabort_12};
export {__esmLocal13 as local_onerror_13};
export {__esmLocal14 as local_dbError_14};
export {__esmLocal15 as local_writeRecord_15};
export {__esmLocal16 as local_anonymous_38_18_16};
export {__esmLocal17 as local_anonymous_38_58_17};
export {__esmLocal18 as local_storeHandle_18};
export {__esmLocal19 as local_initialize_19};
export {__esmLocal20 as local_anonymous_49_26_20};
export {__esmLocal21 as local_onupgradeneeded_21};
export {__esmLocal22 as local_onsuccess_22};
export {__esmLocal23 as local_onerror_23};
export {__esmLocal24 as local_onblocked_24};
export {__esmLocal25 as local_anonymous_61_22_25};
export {__esmLocal26 as local_onsuccess_26};
export {__esmLocal27 as local_onerror_27};
export {__esmLocal28 as local_onabort_28};
export {__esmLocal29 as local_appendToFile_29};
export {__esmLocal30 as local_anonymous_94_27_30};
export {__esmLocal31 as local_anonymous_101_11_31};
export {__esmLocal32 as local_connectFile_32};
export {__esmLocal33 as local_serverResult_33};
export {__esmLocal34 as local_exportRows_34};
export {__esmLocal35 as local_anonymous_144_56_35};
export {__esmLocal36 as local_download_36};
export {__esmLocal37 as local_anonymous_148_15_37};
export {__esmLocal38 as local_exportJSON_38};
export {__esmLocal39 as local_exportCSV_39};
export {__esmLocal40 as local_cell_40};
export {__esmLocal41 as local_anonymous_155_89_41};
export {__esmLocal42 as local_anonymous_156_36_42};
export {__esmLocal43 as local_importJSON_43};
export {__esmLocal44 as local_anonymous_162_99_44};
export {__esmLocal45 as local_status_45};
export {__esmLocal46 as local_anonymous_180_45_46};
export {__esmLocal47 as local_updatePanel_47};
export {__esmLocal48 as local_panel_48};
export {__esmLocal49 as local_button_49};
export {__esmLocal50 as local_anonymous_197_263_50};
export {__esmLocal51 as local_anonymous_198_47_51};
export {__esmLocal52 as local_anonymous_201_31_52};
export {__esmLocal53 as local_anonymous_202_21_53};
export {__esmLocal54 as local_anonymous_203_20_54};
export {__esmLocal55 as local_anonymous_204_21_55};
export {__esmLocal56 as local_anonymous_204_180_56};
export {__esmLocal57 as local_anonymous_205_16_57};
export {__esmLocal58 as local_autoJoin_58};
export {__esmLocal59 as local_tick_59};
export {__esmLocal60 as local_anonymous_225_99_60};
export {__esmLocal61 as local_anonymous_227_54_61};
export {__esmLocal62 as local_anonymous_238_25_62};
export {__esmLocal63 as local_anonymous_238_56_63};
export {__esmLocal64 as local_stop_64};
export {__esmLocal65 as local_onResult_65};
export {__esmLocal66 as local_answerCount_66};
export {__esmLocal67 as local_allAnswers_67};
export {__esmLocal68 as local__handoff_68};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
'use strict';
const W=window, old=__getKVPV1(), carry=old?._handoff?.(); old?.stop?.();
const actor=String(W.__KVPV_OWN_ACTOR_ID||''), legacyKey='kvpv.quiz.answers.v1';
const dbName='kvpv.quiz.answers.v2', dbVersion=1;
const norm=__captureESMFunction((__esmLocal1=(x=>String(x??'').replace(/<[^>]*>/g,' ').normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g,' ').trim())),"norm");
const legacy=new Map(), verified=new Map();
try {
  const oldRows=JSON.parse(W.localStorage?.getItem(legacyKey)||'{}');
  if(oldRows&&typeof oldRows==='object'&&!Array.isArray(oldRows)){
    for(const [q,a] of Object.entries(oldRows))if(typeof a==='string'&&norm(q)&&norm(a))legacy.set(norm(q),norm(a));
  }
} catch(_) {}
// No hardcoded answer seeds: quiz answers are learned from the server only,
// never guessed. Legacy rows from storage stay unverified hints.
const same=carry?.actor===actor;
/* ---- [1] Trạng thái S + persistQuizLearning ---- */
const S={enabled:true,timer:null,reason:'waiting_event',error:'',selected:same?carry.selected:null,
  answered:same?carry.answered:0,learned:same?carry.learned:0,chatRequested:same?carry.chatRequested:null,
  question:null,joinKey:same?carry.joinKey:null,selectedAt:0,rwdPending:null,rwdInfoAt:0,lastCopy:null,unknown:new Map(),ready:false,pendingWrites:0,savedWrites:0,
  fileWrites:0,fileState:'not_connected',fileError:'',panel:null,lastResult:null,joinAt:0,joinAttempts:0,selectedIndex:null,
  session:(()=>{try{const o=JSON.parse(W.localStorage?.getItem('kvpv.quiz.session.v1')||'null');
   return o&&Number.isFinite(o.correct)?{correct:o.correct|0,wrong:o.wrong|0,answerMs:o.answerMs|0,answerCount:o.answerCount|0}:{correct:0,wrong:0,answerMs:0,answerCount:0};}catch(_){return{correct:0,wrong:0,answerMs:0,answerCount:0};}})()};
// Unknown questions persist too: the bank gap stays visible across reload
// instead of resetting every F5.
try{for(const [k,v] of JSON.parse(W.localStorage?.getItem('kvpv.quiz.unknown.v1')||'[]').slice(0,50))
  if(typeof k==='string'&&typeof v==='string')S.unknown.set(k,v);}catch(_){}
function persistQuizLearning(){
  try{W.localStorage?.setItem('kvpv.quiz.session.v1',JSON.stringify(S.session));
      W.localStorage?.setItem('kvpv.quiz.unknown.v1',JSON.stringify([...S.unknown].slice(0,50)));}catch(_){}
}
// One entry request per day used to be final: if rqEtScene(6901) was refused the
// quiz never opened again until the next day, with reason 'entry_requested_wait_server'.
const JOIN_RETRY_MS=20000;
const model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._vlt?._llt?.ins)),"model");
const own=__captureESMFunction((__esmLocal3=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"own");
const inside=__captureESMFunction((__esmLocal4=(()=>Number(W._ft?._po?.ins?.getCfgById?.(Number(W._C?._Mn?._Cn?.currentID))?.[7])===69)),"inside");
let idb=null, fileHandle=null, rememberedHandle=null, fileQueue=Promise.resolve(), restorePromise=Promise.resolve();
const queuedWrites=new Map();
const request=__captureESMFunction((__esmLocal5=(req=>new Promise(__captureESMFunction((__esmLocal6=((resolve,reject)=>{req.onsuccess=__captureESMFunction((__esmLocal7=(()=>resolve(req.result))),"onsuccess");req.onerror=__captureESMFunction((__esmLocal8=(()=>reject(req.error||Error('indexedDB request failed')))),"onerror");})),"")))),"request");
const txDone=__captureESMFunction((__esmLocal9=(tx=>new Promise(__captureESMFunction((__esmLocal10=((resolve,reject)=>{tx.oncomplete=__captureESMFunction((__esmLocal11=(()=>resolve())),"oncomplete");tx.onabort=__captureESMFunction((__esmLocal12=(()=>reject(tx.error||Error('indexedDB transaction aborted')))),"onabort");tx.onerror=__captureESMFunction((__esmLocal13=(()=>reject(tx.error||Error('indexedDB transaction failed')))),"onerror");})),"")))),"txDone");
function dbError(error){S.error='indexedDB: '+String(error?.message||error);console.warn('[KVPV QUIZ]',S.error);}
__esmLocal14=dbError;

function writeRecord(row){
  if(!idb||!S.ready){queuedWrites.set(row.questionKey,row);return;}
  S.pendingWrites++;
  try {
    const tx=idb.transaction('answers','readwrite');
    const finished=txDone(tx);
    tx.objectStore('answers').put(row);
    finished.then(__captureESMFunction((__esmLocal16=(()=>{S.savedWrites++;})),""),dbError).finally(__captureESMFunction((__esmLocal17=(()=>{S.pendingWrites--;})),""));
  }catch(error){S.pendingWrites--;dbError(error);}
}
__esmLocal15=writeRecord;

/* ---- [2] File store: storeHandle, initialize, appendToFile, backfillFile, connectFile ---- */
async function storeHandle(handle){
  if(!idb)return;
  try{const tx=idb.transaction('meta','readwrite');const done=txDone(tx);tx.objectStore('meta').put(handle,'fileHandle');await done;}
  catch(error){S.fileError='remember_file: '+String(error?.message||error);}
}
__esmLocal18=storeHandle;

async function initialize(){
  if(!W.indexedDB){dbError('Browser does not support IndexedDB');return;}
  try {
    idb=await new Promise(__captureESMFunction((__esmLocal20=((resolve,reject)=>{
      const req=W.indexedDB.open(dbName,dbVersion);
      req.onupgradeneeded=__captureESMFunction((__esmLocal21=(()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains('answers'))db.createObjectStore('answers',{keyPath:'questionKey'});
        if(!db.objectStoreNames.contains('meta'))db.createObjectStore('meta');
      })),"onupgradeneeded");
      req.onsuccess=__captureESMFunction((__esmLocal22=(()=>resolve(req.result))),"onsuccess");
      req.onerror=__captureESMFunction((__esmLocal23=(()=>reject(req.error||Error('open failed')))),"onerror");
      req.onblocked=__captureESMFunction((__esmLocal24=(()=>reject(Error('database upgrade blocked by another tab')))),"onblocked");
    })),""));
    // A cursor avoids a fixed read limit and does not require one giant getAll() result.
    await new Promise(__captureESMFunction((__esmLocal25=((resolve,reject)=>{
      const tx=idb.transaction('answers','readonly'),req=tx.objectStore('answers').openCursor();
      req.onsuccess=__captureESMFunction((__esmLocal26=(()=>{
        const cursor=req.result;if(!cursor){resolve();return;}
        const row=cursor.value;
        if(row?.serverConfirmed===true&&typeof row.questionKey==='string'&&typeof row.answer==='string'){
          // Re-key from the question text: if norm() ever changed, stored
          // keys would silently miss every lookup and the whole bank would
          // look unknown. The corrected row is written back after load.
          const key=norm(row.question)||row.questionKey;
          const fixed=key===row.questionKey?row:{...row,questionKey:key};
          if(fixed!==row)queuedWrites.set(key,fixed);
          const active=verified.get(key);
          if(!active||Number(row.updatedAt)>Number(active.updatedAt))verified.set(key,fixed);
        }
        cursor.continue();
      })),"onsuccess");
      req.onerror=__captureESMFunction((__esmLocal27=(()=>reject(req.error||Error('cursor failed')))),"onerror");
      tx.onabort=__captureESMFunction((__esmLocal28=(()=>reject(tx.error||Error('load aborted')))),"onabort");
    })),""));
    S.ready=true;
    for(const row of queuedWrites.values())writeRecord(row);
    queuedWrites.clear();
    try{
      const tx=idb.transaction('meta','readonly');
      rememberedHandle=await request(tx.objectStore('meta').get('fileHandle'))||null;
      if(rememberedHandle?.queryPermission){
        const permission=await rememberedHandle.queryPermission({mode:'readwrite'});
        if(permission==='granted'){
          fileHandle=rememberedHandle;S.fileState='connected';
          fileQueue=fileQueue.then(()=>backfillFile(fileHandle))
            .catch(error=>{S.fileState='file_write_error';S.fileError='restore_backfill: '+String(error?.message||error);});
        }
        else S.fileState='reconnect_required';
      }
    }catch(error){S.fileError='restore_file: '+String(error?.message||error);}
  }catch(error){dbError(error);}
}
__esmLocal19=initialize;

// This is an append-only JSONL file. Each entry is independently recoverable;
// no fixed question cap, and we never repeatedly rewrite the whole file.
async function appendToFile(row){
  if(!fileHandle)return;
  const handle=fileHandle;
  fileQueue=fileQueue.then(__captureESMFunction((__esmLocal30=(async()=>{
    if(await handle.queryPermission({mode:'readwrite'})!=='granted'){
      S.fileState='reconnect_required';fileHandle=null;return;
    }
    const file=await handle.getFile(), writable=await handle.createWritable({keepExistingData:true});
    try{await writable.seek(file.size);await writable.write(JSON.stringify(row)+'\n');await writable.close();S.fileWrites++;}
    catch(error){try{await writable.abort();}catch(_){}throw error;}
  })),"")).catch(__captureESMFunction((__esmLocal31=(error=>{S.fileError='append_file: '+String(error?.message||error);S.fileState='file_write_error';console.warn('[KVPV QUIZ]',S.fileError);})),""));
  return fileQueue;
}
__esmLocal29=appendToFile;

// Append-only backfill: rows the file lacks (or holds with an older
// answer) are appended; earlier lines stay recoverable. Shared by manual
// connectFile and the automatic handle restore after reload, so answers
// learned while the file was disconnected still reach it with no click.
async function backfillFile(handle){
  const existing=await handle.getFile();
  const text=existing.size?await existing.text():'';
  const inFile=new Map();
  for(const line of text.split(/\r?\n/)){
    if(!line.trim())continue;
    try{const row=JSON.parse(line);const key=norm(row?.question)||row?.questionKey;
      if(key&&typeof row?.answer==='string'){
        inFile.set(key,norm(row.answer));
        // Two-way sync: rows the file has (e.g. learned on another profile)
        // that this bank lacks are imported, server-confirmed only, newer
        // updatedAt wins -- same rule as importJSON.
        if(row.serverConfirmed===true){
          const active=verified.get(key);
          if(!active||Number(row.updatedAt)>Number(active.updatedAt)){
            const restored={...row,questionKey:key,answer:norm(row.answer)};
            verified.set(key,restored);writeRecord(restored);S.unknown.delete(key);
          }
        }
      }}catch(_){}
  }
  const missing=[...verified.values()].filter(row=>inFile.get(row.questionKey)!==row.answer);
  if(!missing.length)return;
  const writer=await handle.createWritable({keepExistingData:true});
  try{
    await writer.seek(existing.size);
    if(text&&!text.endsWith('\n'))await writer.write('\n');
    for(const row of missing)await writer.write(JSON.stringify(row)+'\n');
    await writer.close();S.fileWrites+=missing.length;
  }catch(error){try{await writer.abort();}catch(_){}throw error;}
}

async function connectFile(){
  if(!W.showSaveFilePicker&&!rememberedHandle)throw Error('Trình duyệt/game-frame không hỗ trợ chọn file tự động. Dùng exportJSON().');
  // A click on the panel is necessary for the browser's filesystem permission prompt.
  let handle=rememberedHandle;
  if(handle?.queryPermission){
    let permission=await handle.queryPermission({mode:'readwrite'});
    if(permission!=='granted'&&handle.requestPermission)permission=await handle.requestPermission({mode:'readwrite'});
    if(permission!=='granted')handle=null;
  }
  if(!handle){
    handle=await W.showSaveFilePicker({suggestedName:'KVPV_TamTienVanDao_DapAnDung.jsonl',
      types:[{description:'KVPV correct answers (JSON Lines)',accept:{'text/plain':['.jsonl','.txt']}}]});
  }
  await restorePromise;
  await fileQueue;
  // Backfill: a non-empty file used to receive only future answers, so the
  // already-known bank (e.g. 321 rows) never reached a file connected late.
  // Append only rows the file lacks (or holds with an older answer); the
  // append-only format keeps every earlier line recoverable. Route through
  // fileQueue with fileHandle set first so answers learned mid-backfill
  // queue behind it instead of being dropped.
  fileHandle=handle;rememberedHandle=handle;
  fileQueue=fileQueue.then(()=>backfillFile(handle));
  try{await fileQueue;}catch(error){S.fileState='file_write_error';S.fileError='connect_file: '+String(error?.message||error);throw error;}
  S.fileState='connected';S.fileError='';
  await storeHandle(handle);
  updatePanel();return status();
}
__esmLocal32=connectFile;

/* ---- [3] Kết quả server + export (serverResult, exportRows, exportJSON, exportCSV, importJSON) ---- */
function serverResult(question,options,index){
  // r[0] === 3 and r[4] in {0,1} are the game's existing result-phase fields.
  // Do not learn from our own selected answer or from chat guesses.
  const questionKey=norm(question),answer=norm(options[index]);
  if(!questionKey||!answer)return;
  const previous=verified.get(questionKey),sameAnswer=previous?.answer===answer;
  if(sameAnswer)return;
  const now=Date.now(),row={questionKey,question:String(question),answer,answerText:String(options[index]),
    options:options.map(String),correctIndex:index,serverConfirmed:true,source:'server_result',
    firstSeenAt:previous?.firstSeenAt??now,updatedAt:now};
  verified.set(questionKey,row);S.learned++;S.unknown.delete(questionKey);
  writeRecord(row);void appendToFile(row);updatePanel();
}
__esmLocal33=serverResult;

function exportRows(){return [...verified.values()].map(__captureESMFunction((__esmLocal35=(row=>({...row}))),""));}
__esmLocal34=exportRows;

function download(content,filename,type){
  const blob=new W.Blob([content],{type}),url=W.URL.createObjectURL(blob),a=W.document.createElement('a');
  a.href=url;a.download=filename;a.style.display='none';W.document.body.appendChild(a);a.click();a.remove();
  W.setTimeout(__captureESMFunction((__esmLocal37=(()=>W.URL.revokeObjectURL(url))),""),15000);
  return {downloaded:filename,records:verified.size};
}
__esmLocal36=download;

function exportJSON(){return download(JSON.stringify({schema:'kvpv.quiz.answers.v2',exportedAt:new Date().toISOString(),count:verified.size,answers:exportRows()},null,2),
  'KVPV_TamTienVanDao_DapAnDung.json','application/json;charset=utf-8');}
__esmLocal38=exportJSON;

function exportCSV(){
  const cell=__captureESMFunction((__esmLocal40=(x=>'"'+String(x??'').replace(/"/g,'""')+'"')),"cell");
  const rows=[['Câu hỏi','Đáp án đúng','Thời gian xác nhận','Nguồn'],...exportRows().map(__captureESMFunction((__esmLocal41=(r=>[r.question,r.answerText,new Date(r.updatedAt).toISOString(),r.source])),""))];
  return download('\ufeff'+rows.map(__captureESMFunction((__esmLocal42=(r=>r.map(cell).join(','))),"")).join('\r\n'),'KVPV_TamTienVanDao_DapAnDung.csv','text/csv;charset=utf-8');
}
__esmLocal39=exportCSV;

async function importJSON(file){
  if(!file||typeof file.text!=='function')throw Error('Chọn file .json/.jsonl cần phục hồi');
  const content=await file.text();
  // Sniff content, not the extension: connectFile also writes .txt, and a
  // renamed .jsonl must still import. A crash mid-append can leave one
  // corrupt trailing line; skip it instead of losing the whole bank.
  let source=null;
  try{const data=JSON.parse(content);source=Array.isArray(data)?data:data?.answers;}catch(_){}
  if(!Array.isArray(source)){
    source=[];
    for(const line of content.split(/\r?\n/)){
      if(!line.trim())continue;
      try{source.push(JSON.parse(line));}catch(_){}
    }
    if(!source.length&&content.trim())throw Error('File thiếu mảng answers');
  }
  await restorePromise;
  let added=0,updated=0,skipped=0;
  for(const row of source){
    if(row?.serverConfirmed!==true||row?.source!=='server_result'||typeof row?.question!=='string'||typeof row?.answer!=='string'){
      skipped++;continue;
    }
    const questionKey=norm(row.question),answer=norm(row.answer);
    if(!questionKey||!answer){skipped++;continue;}
    // A newer server-confirmed correction replaces a stale answer; an older
    // or same answer never overwrites what this profile already verified.
    const existing=verified.get(questionKey),incomingAt=Number(row.updatedAt);
    if(existing&&!(existing.answer!==answer&&Number.isFinite(incomingAt)&&incomingAt>Number(existing.updatedAt))){skipped++;continue;}
    const restored={...row,questionKey,answer,serverConfirmed:true,source:'server_result',updatedAt:incomingAt||Date.now()};
    verified.set(questionKey,restored);writeRecord(restored);void appendToFile(restored);
    if(existing)updated++;else added++;
  }
  updatePanel();return {added,updated,skipped,total:verified.size};
}
__esmLocal43=importJSON;

let statusCountCache=null;
/* ---- [4] Điểm cao + trạng thái (topScore, status) ---- */
function topScore(){return Array.isArray(model()?.getPlayerLst?.())?Math.max(0,...model().getPlayerLst().map(r=>Number(r?.[2])||0)):0;}
function scoreRewardsClaimable(){return Array.isArray(model()?._VVh)?model()._VVh.filter(r=>r?.[2]===1).length:0;}
function minutesUntilNextWindow(){const d=new Date(Date.now()+25200000);
 const day=d.getUTCDay(),minute=d.getUTCHours()*60+d.getUTCMinutes();
 let best=Infinity;for(let add=0;add<8;add++){const wd=(day+add)%7;
  if(wd!==2&&wd!==6)continue;const diff=add*1440+(1140-minute);
  if(diff>0&&diff<best)best=diff;}
 return Number.isFinite(best)?best:null;}
function status(){
  // Monitor polls status often; rebuilding a Set over the whole bank per
  // call is waste. Counts only change when a map size changes.
  if(!statusCountCache||statusCountCache.v!==verified.size||statusCountCache.l!==legacy.size){
    let legacyUnverified=0;
    for(const q of legacy.keys())if(!verified.has(q))legacyUnverified++;
    statusCountCache={v:verified.size,l:legacy.size,legacyUnverified,
      known:verified.size+legacyUnverified};
  }
  return {enabled:S.enabled,inside:inside(),reason:S.reason,lastError:S.error,
  knownAnswers:statusCountCache.known,verifiedAnswers:verified.size,
  legacyUnverified:statusCountCache.legacyUnverified,selected:S.answered,learned:S.learned,
  question:S.question,autoJoin:true,continueAfterRewardLimit:true,
  indexedDBReady:S.ready,pendingWrites:S.pendingWrites,savedWrites:S.savedWrites,
  fileState:S.fileState,fileWrites:S.fileWrites,fileError:S.fileError,
  resultEvents:typeof W._Sa?.notify?.on==='function',unknownPolicy:'wait_no_guess',
  sampleEnough:verified.size>=10,
sampleNeeded:Math.max(0,10-verified.size),
samplePct:Math.min(100,Math.round(verified.size/10*100)),
plannerTrust:verified.size>=10?'trusted':'learning',
trustScore:Math.min(100,Math.round(verified.size/10*100)),
confidence:verified.size>=10&&verified.size>=(S.unknown.size||0)?'high':verified.size>=10?'mid':'low',
readinessScore:Math.round((Math.min(100,verified.size/10*100)+((verified.size+S.unknown.size)?verified.size/(verified.size+S.unknown.size)*100:0))/2),
plannerAction:verified.size>=10&&verified.size>=(S.unknown.size||0)?'run':verified.size>=10?'learn_unknown':'collect_bank',
nextStep:verified.size>=10&&verified.size>=(S.unknown.size||0)?'enter_next_window':verified.size>=10?'wait_server_answers':'import_or_learn_bank',
blocker:verified.size<10?'bank_too_small':verified.size<(S.unknown.size||0)?'unknown_exceeds_verified':null,
plannerPriority:verified.size>=10&&verified.size>=(S.unknown.size||0)?5:30,
urgency:verified.size>=10&&verified.size>=(S.unknown.size||0)?'high':'low',
expectedValue:verified.size>=10?Math.round((verified.size/(verified.size+(S.unknown.size||0)||1))*100):0,
evTier:verified.size>=10&&verified.size>=(S.unknown.size||0)?'high':verified.size>=10?'mid':'low',
plannerRank:verified.size>=10&&verified.size>=(S.unknown.size||0)?1:verified.size>=10?2:3,
decision:verified.size>=10&&verified.size>=(S.unknown.size||0)?'go':verified.size>=10?'hold':'skip',
go:verified.size>=10&&verified.size>=(S.unknown.size||0),
hold:verified.size>=10&&verified.size<(S.unknown.size||0),
skip:verified.size<10,
active:verified.size>=10&&verified.size>=(S.unknown.size||0),
idle:!(verified.size>=10&&verified.size>=(S.unknown.size||0)),
plannerTier:verified.size>=10&&verified.size/(verified.size+S.unknown.size)>=0.9?'high':verified.size>=10?'mid':'low',
plannerScore:verified.size>=10?Math.round(verified.size/(verified.size+S.unknown.size)*100):0,
plannerReady:verified.size>=10&&verified.size>=(S.unknown.size||0),
unknownCapped:S.unknown.size>=50,
unknownCount:S.unknown.size,
verifiedCount:verified.size,
seenTotal:verified.size+S.unknown.size,
unknownPct:(verified.size+S.unknown.size)?Math.round(S.unknown.size/(verified.size+S.unknown.size)*1000)/10:0,
bankCoveragePct:(verified.size+S.unknown.size)?Math.round(verified.size/(verified.size+S.unknown.size)*1000)/10:null,
unknownSeen:S.unknown.size,unknownQuestions:[...S.unknown.values()].slice(0,50),
  // Native model diagnostics (client _llt): rewarded-question count, hook
  // (hang-up) time left, double-score time left, final score/accuracy.
  joinAttempts:S.joinAttempts,session:{...S.session,avgAnswerMs:S.session.answerCount?Math.round(S.session.answerMs/S.session.answerCount):null,
answered:S.session.correct+S.session.wrong,
scorePerCorrect:S.session.correct?Math.round((Number(model()?.getScore?.(actor))||0)/S.session.correct*10)/10:null,
wrongPct:(S.session.correct+S.session.wrong)?Math.round(S.session.wrong/(S.session.correct+S.session.wrong)*1000)/10:null,
accuracyPct:(S.session.correct+S.session.wrong)?Math.round(S.session.correct/(S.session.correct+S.session.wrong)*1000)/10:null},
  scoreRewardsClaimable:scoreRewardsClaimable(),
  minutesUntilNextWindow:minutesUntilNextWindow(),doneRewardQuestions:Number(model()?.getDoneRwdQNum?.())||0,
  leftHookMs:Number(model()?.getLeftHookTime?.())||0,
  leftDoubleMs:Number(model()?.getLeftDoubleTime?.())||0,
  myScore:Number(model()?.getScore?.(actor))||0,
  myRank:Number(model()?.getRank?.(actor))||0,
  myAccuracy:Number(model()?.getAccuracy?.(actor))||0,
  playerCount:Array.isArray(model()?.getPlayerLst?.())?model().getPlayerLst().length:0,
  topScore:topScore(),
  followRank:(()=>{const f=model()?.getFollowId?.(actor);
 return f?Number(model()?.getRank?.(f))||0:0;})(),
nxtQstWaitMs:Number(model()?.nxtQstWaitTm)||null,
nativeSelected:[0,1].includes(model()?.selAnswerNo)?model().selAnswerNo:null,
syncChat:!!model()?.getSyncChat?.(),
gapToTop:(()=>{const lst=model()?.getPlayerLst?.();
   if(!Array.isArray(lst)||!lst.length)return null;
   return Math.max(0,Math.max(...lst.map(r=>Number(r?.[2])||0))-(Number(model()?.getScore?.(actor))||0));})(),
  finalScore:Number(model()?.finalScore)||0,
  finalAccuracy:Number(model()?.finalAccuracy)||0,
  storage:'IndexedDB on this browser profile; optional user-authorized append-only .jsonl on PC; bounded by available disk/quota, not by a hardcoded question count'};}
__esmLocal45=status;

/* ---- [5] Panel + nút ---- */
function updatePanel(){
  if(!S.panel)return;
  const node=S.panel.querySelector('[data-quiz-state]');
  if(node)node.textContent=`Đã xác nhận ${verified.size} câu | Chưa biết ${S.unknown.size} câu | Đúng ${S.session.correct}/Sai ${S.session.wrong} | Điểm ${Number(model()?.getScore?.(actor))||0} Hạng ${Number(model()?.getRank?.(actor))||'-'} | Bộ nhớ: ${S.ready?'OK':'chưa sẵn sàng'} | File: ${S.fileState}`;
}
__esmLocal47=updatePanel;

function panel(){
  if(S.panel?.isConnected){updatePanel();return S.panel;}
  const doc=W.document,box=doc.createElement('div');box.id='kvpv-quiz-backup-v2';
  box.style.cssText='position:fixed;right:16px;bottom:16px;z-index:2147483646;padding:12px;max-width:330px;background:#111827;color:#f9fafb;border:1px solid #6b7280;border-radius:10px;font:13px Arial,sans-serif;box-shadow:0 6px 20px #0007';
  const heading=doc.createElement('div');heading.textContent='Tầm Tiên Vấn Đạo — Lưu đáp án đúng';heading.style.cssText='font-weight:bold;margin-bottom:7px';box.appendChild(heading);
  const stat=doc.createElement('div');stat.dataset.quizState='1';stat.style.cssText='margin-bottom:8px;line-height:1.4';box.appendChild(stat);
  function button(label,fn){const b=doc.createElement('button');b.type='button';b.textContent=label;b.style.cssText='font:12px Arial;margin:3px;padding:5px 7px;cursor:pointer;border-radius:5px;background:#e5e7eb;color:#111827;border:0';b.addEventListener('click',__captureESMFunction((__esmLocal50=(()=>{
    try{Promise.resolve(fn()).then(updatePanel,__captureESMFunction((__esmLocal51=(error=>{S.fileError=String(error?.message||error);updatePanel();console.error('[KVPV QUIZ]',error);})),""));}
    catch(error){S.fileError=String(error?.message||error);updatePanel();console.error('[KVPV QUIZ]',error);}
  })),""));box.appendChild(b);return b;}
__esmLocal49=button;

  button('Kết nối file tự lưu',__captureESMFunction((__esmLocal52=(()=>connectFile())),""));
  button('Xuất JSON',__captureESMFunction((__esmLocal53=(()=>exportJSON())),""));
  button('Xuất CSV',__captureESMFunction((__esmLocal54=(()=>exportCSV())),""));
  button('Nhập JSON',__captureESMFunction((__esmLocal55=(()=>{const el=doc.createElement('input');el.type='file';el.accept='.json,.jsonl,.txt';el.style.display='none';doc.body.appendChild(el);el.addEventListener('change',__captureESMFunction((__esmLocal56=(async()=>{try{if(el.files?.[0])console.info('[KVPV QUIZ] import',await importJSON(el.files[0]));}catch(error){S.fileError=String(error?.message||error);console.error('[KVPV QUIZ]',error);}finally{el.remove();updatePanel();}})),""),{once:true});el.click();})),""));
  button('Đóng',__captureESMFunction((__esmLocal57=(()=>{box.remove();S.panel=null;})),""));
  doc.body.appendChild(box);S.panel=box;updatePanel();return box;
}
__esmLocal48=panel;

let kvpvVnDayStamp=-1,kvpvVnDayKey='';
function serverMs(){const sv=Number(W._Sa?.svrTime),now=Date.now();return Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-now)<=12*3600000?sv:now;}
function vnDayKey(){
  const stamp=Math.floor((serverMs()+25200000)/86400000);
  if(stamp!==kvpvVnDayStamp){kvpvVnDayStamp=stamp;kvpvVnDayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(serverMs()));}
  return kvpvVnDayKey;
}

/* ---- [6] Tự vào + nhận thưởng điểm (autoJoin, claimScoreReward) ---- */
function autoJoin(){
  const daily=__getKVPV0(),q=daily?.quickState?.();
  if(daily?.config?.enableQuizAuto===false||W.KVPV?.events?.config?.enabled===false||W.KVPV_ENTRY_POLICY?.manual===true){S.reason='auto_join_disabled';return;}
  const st=W._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(69);
  if(Number(st?.[2])!==2){S.reason='waiting_event_open';return;}
  const cfg=W._ft?._po?.ins?.getCfgById?.(6901),api=W._Ba?._sst?._Cht?.inst;
  // With the stage reserved for the quiz (62 hold tam_tien opening), a
  // busy daily job label no longer blocks entry: the reservation already
  // made daily yield, and waiting for the label to flip loses the window.
  const hold=W.KVPV_EVENT_PRIORITY?.hold?.();
  if(hold&&hold.key!=='tam_tien'){S.reason='waiting_event_hold';return;}
  const reserved=hold?.key==='tam_tien';
  if(Number(cfg?.[7])!==69||W._Ba?._$a?.SceneUtil?.isCommonScene!==true||(!reserved&&q?.job&&!['rảnh','ranh','idle'].includes(String(q.job)))){S.reason='waiting_common_idle';return;}
  if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)||typeof api?.rqEtScene!=='function'||api.checkEnterScene?.(6901,false)!==true){S.reason='waiting_native_entry';return;}
  const day=vnDayKey(),joinKey=day+'/6901';
  if(S.joinKey!==joinKey){S.joinKey=joinKey;S.joinAttempts=0;S.joinAt=0;}
  // Bounded exponential backoff: a server that keeps refusing entry (e.g.
  // reward limit reached but checkEnterScene still true) must not get the
  // same rqEtScene every 20s for the whole window. 20s -> 5min cap, still
  // retries inside the window; attempts reset once inside.
  const retryMs=Math.min(JOIN_RETRY_MS*2**Math.min(S.joinAttempts,4),300000);
  if(Date.now()-Number(S.joinAt||0)<retryMs){S.reason='entry_requested_wait_server';return;}
  const gate=W.KVPV?.core?.scene;if(gate?.acquire&&gate.acquire('daily','quiz-auto-entry')!==true){S.reason='scene_lease_denied';return;}
  S.joinAt=Date.now();S.joinAttempts++;try{api.rqEtScene(6901);S.reason='entry_requested';}finally{gate?.release?.('daily');}
}
__esmLocal58=autoJoin;

// Score rewards (client-verified): model _VVh rows are [id, score, state],
// state 1 = claimable (getRwdState), claim via rpc getScoreRwd([id])
// (TbTL), refresh via getScoreRwdInfo() (ToVN), ACK = updScoreRwd notify
// 6516 flipping state. Claim only between questions so answering is never
// delayed; private-field read is guarded and no-ops if the shape changes.
function claimScoreReward(m){
  const rpc=W._Ba?._vlt?._hcn?.ins;
  if(typeof rpc?.getScoreRwd!=='function')return;
  const rows=Array.isArray(m?._VVh)?m._VVh:null;
  if(S.rwdPending){
    const row=rows?.find(r=>r?.[0]===S.rwdPending.id);
    if(!row||row[2]!==1){S.rwdPending=null;}
    else if(Date.now()-S.rwdPending.at<30000)return;
    else S.rwdPending=null;
  }
  if(!rows){
    if(Date.now()-S.rwdInfoAt>60000&&typeof rpc.getScoreRwdInfo==='function'){
      S.rwdInfoAt=Date.now();rpc.getScoreRwdInfo();
    }
    return;
  }
  const row=rows.find(r=>Array.isArray(r)&&r[2]===1&&Number.isFinite(Number(r[0])));
  if(row){S.rwdPending={id:row[0],at:Date.now()};rpc.getScoreRwd([row[0]]);}
}

/* ---- [7] tick + stop + onResult ---- */
function tick(){try{
  if(!S.enabled||!own())return;
  if(!inside()){
    S.lastResult=null;
    // Score rewards are claimable from the native panel outside the copy
    // too; claiming here means an event that ends mid-claim does not leave
    // rewards waiting until the next quiz window.
    claimScoreReward(model());
    autoJoin();return;
  }
  S.joinAttempts=0;
  const m=model(),r=m?.getCopyInfo?.();
  // Perf: getCopyInfo returns the same _zpt array until the next server
  // update. While waiting out the re-issue window on that identical
  // question, skip norm/option mapping/signature building every 500ms.
  if(r&&r===S.lastCopy&&r[0]===1&&S.selected&&Date.now()-S.selectedAt<Math.min(2500,Math.max(1200,S.session.answerCount?S.session.answerMs/S.session.answerCount:2500))){S.reason='selected_once_wait_native';return;}
  if(!Array.isArray(r)||typeof r[2]!=='string'||!Array.isArray(r[3])||r[3].length!==2||!r[3].every(__captureESMFunction((__esmLocal60=(x=>typeof x==='string')),""))){S.reason='waiting_question';return;}
  const q=norm(r[2]),opts=r[3].map(norm),signature=JSON.stringify([r[2],r[3],r[5]]);
  S.question={text:r[2].slice(0,500),options:r[3].map(__captureESMFunction((__esmLocal61=(x=>x.slice(0,300))),"")),phase:r[0]};
  if(r[0]===3&&[0,1].includes(r[4])){
    const resultKey=JSON.stringify([signature,r[4]]);
    if(S.lastResult!==resultKey){
      S.lastResult=resultKey;
      if(S.selected===signature&&S.selectedIndex!==null){
        if(S.selectedIndex===r[4])S.session.correct++;else S.session.wrong++;
        if(S.firstSelectedAt){S.session.answerMs+=Date.now()-S.firstSelectedAt;S.session.answerCount++;}
        persistQuizLearning();
      }
      serverResult(r[2],r[3],r[4]);
    }
    claimScoreReward(m);
    S.reason='learned_server_result';return;
  }
  S.lastResult=null;
  if(r[0]!==1){claimScoreReward(m);S.reason='waiting_answer_phase';return;}
  const time=Number(W._Sa?.svrTime);
  if(!Number.isFinite(time)||!Number.isFinite(r[1])||r[1]<=time){S.reason='expired_or_unknown_clock';return;}
  // Server-confirmed answers only: a legacy hint is unverified, answering
  // from it is guessing. Wait for the server result to teach it instead.
  const wanted=verified.get(q)?.answer;
  const indices=opts.map(__captureESMFunction((__esmLocal62=((x,i)=>x===wanted?i:-1)),"")).filter(__captureESMFunction((__esmLocal63=(i=>i>=0)),""));
  if(indices.length!==1){
    // Track unknown questions (bounded) so the bank gap is visible in
    // status/panel instead of silently losing the same point every event.
    if(!S.unknown.has(q)){
      // Evict oldest at the cap: dropping the newest unknown hid the
      // current bank gap behind stale entries that may never reappear.
      if(S.unknown.size>=50)S.unknown.delete(S.unknown.keys().next().value);
      S.unknown.set(q,r[2].slice(0,300));persistQuizLearning();}
    S.reason='unknown_answer_no_guess';return;
  }
  // Native choiceAnswer only sets the movement target (model _llt:
  // selAnswerNo + pending-send flag); the RPC fires on arrival. If movement
  // is blocked the send never happens, and selecting once lost the point.
  // Re-issuing the same choice re-arms the native target/send flag and is
  // what the native UI's 1s-CD re-click does for a changed answer.
  if(S.selected===signature&&Date.now()-S.selectedAt<Math.min(2500,Math.max(1200,S.session.answerCount?S.session.answerMs/S.session.answerCount:2500))){S.reason='selected_once_wait_native';return;}
  if(m.getSyncChat?.()!==false){
    // Retry the disable request: once-per-signature meant one lost RPC left
    // syncChat on and the question unanswered. Bounded 2.5s cadence.
    if((S.chatRequested!==signature||Date.now()-Number(S.chatRequestedAt||0)>=2500)&&typeof W._Ba?._vlt?._hcn?.ins?.setAnswerSyncChat==='function'){
      S.chatRequested=signature;S.chatRequestedAt=Date.now();W._Ba._vlt._hcn.ins.setAnswerSyncChat([false]);}
    S.reason='waiting_chat_disabled';return;}
  if(W._Ba?._rJ?._O$?.ins?.isDead!==false||typeof m.choiceAnswer!=='function'){S.reason='waiting_native_player';return;}
  const reselected=S.selected===signature;
  S.selected=signature;S.selectedIndex=indices[0];S.selectedAt=Date.now();if(!reselected)S.firstSelectedAt=S.selectedAt;S.lastCopy=r;if(!reselected)S.answered++;
  m.choiceAnswer(indices[0],true);S.reason=reselected?'reselected_native_movement':'selected_native_movement';
}catch(error){S.error=String(error?.message||error);S.reason='error_no_retry';}}
__esmLocal59=tick;

function stop(){S.enabled=false;for(const id of [6513,6514])W._Sa?.notify?.off?.(id,S,onResult);
  if(S.timer!==null)(__getKVPV2()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;
  if(S.panel){S.panel.remove();S.panel=null;}}
__esmLocal64=stop;

function onResult(){if(!S.enabled||!own())return;try{
  // Notify-driven tick for the answer phase too: score scales with answer
  // speed, so waiting up to 500ms for the poll tick loses points on every
  // known question. tick() itself dedupes via signature/re-issue window.
  const phase=model()?.getCopyInfo?.()?.[0];
  if(phase===3||phase===1)tick();
}catch(error){S.error=String(error?.message||error);}}
__esmLocal65=onResult;

/* ---- [8] KVPV_QUIZ_AUTO ---- */
W.KVPV_QUIZ_AUTO=Object.freeze({sync:tick,stop,status,statusLite:()=>({enabled:S.enabled,reason:S.reason,running:inside(),inside:inside(),verifiedAnswers:verified.size,unknownCount:S.unknown.size,plannerReady:verified.size>=10&&verified.size>=S.unknown.size,minutesUntilNextWindow:minutesUntilNextWindow(),scoreRewardsClaimable:scoreRewardsClaimable(),sessionCorrect:S.session.correct,sessionWrong:S.session.wrong,joinAttempts:S.joinAttempts||0,fileState:S.fileState,myScore:Number(model()?.getScore?.(actor))||0,myRank:Number(model()?.getRank?.(actor))||null,playerCount:Array.isArray(model()?.getPlayerLst?.())?model().getPlayerLst().length:0,topScore:topScore(),gapToTop:Math.max(0,topScore()-(Number(model()?.getScore?.(actor))||0)),myAccuracy:model()?.getAccuracy?.(actor)??null,bankCoveragePct:(verified.size+S.unknown.size)?Math.round(verified.size/(verified.size+S.unknown.size)*1000)/10:null,unknownPct:(verified.size+S.unknown.size)?Math.round(S.unknown.size/(verified.size+S.unknown.size)*1000)/10:0,plannerScore:verified.size>=10&&verified.size+S.unknown.size?Math.round(verified.size/(verified.size+S.unknown.size)*100):0,plannerTier:verified.size>=10&&verified.size+S.unknown.size&&verified.size/(verified.size+S.unknown.size)>=0.9?'high':verified.size>=10?'mid':'low',decision:verified.size>=10&&verified.size>=S.unknown.size?'go':verified.size>=10?'hold':'skip',confidence:verified.size>=10&&verified.size>=S.unknown.size?'high':verified.size>=10?'mid':'low',urgency:verified.size>=10&&verified.size>=S.unknown.size?'high':'low',expectedValue:verified.size>=10&&verified.size+S.unknown.size?Math.round(verified.size/(verified.size+S.unknown.size)*100):0,evTier:verified.size>=10&&verified.size>=S.unknown.size?'high':verified.size>=10?'mid':'low',plannerRank:verified.size>=10&&verified.size>=S.unknown.size?1:verified.size>=10?2:3,go:verified.size>=10&&verified.size>=S.unknown.size,hold:verified.size>=10&&verified.size<S.unknown.size,skip:verified.size<10,active:verified.size>=10&&verified.size>=S.unknown.size,idle:!(verified.size>=10&&verified.size>=S.unknown.size),sampleEnough:verified.size>=10,sampleNeeded:Math.max(0,10-verified.size),samplePct:Math.min(100,Math.round(verified.size/10*100)),plannerTrust:verified.size>=10?'trusted':'learning',trustScore:Math.min(100,Math.round(verified.size/10*100)),readinessScore:Math.round((Math.min(100,verified.size/10*100)+((verified.size+S.unknown.size)?verified.size/(verified.size+S.unknown.size)*100:0))/2),plannerAction:verified.size>=10&&verified.size>=S.unknown.size?'run':verified.size>=10?'learn_unknown':'collect_bank',nextStep:verified.size>=10&&verified.size>=S.unknown.size?'enter_next_window':verified.size>=10?'wait_server_answers':'import_or_learn_bank',blocker:verified.size<10?'bank_too_small':verified.size<S.unknown.size?'unknown_exceeds_verified':null,plannerPriority:verified.size>=10&&verified.size>=S.unknown.size?5:30,lastError:S.error,fileError:S.fileError,pendingWrites:S.pendingWrites,savedWrites:S.savedWrites,fileWrites:S.fileWrites,indexedDBReady:S.ready,learned:S.learned,selected:S.answered,knownAnswers:verified.size+legacy.size,legacyUnverified:legacy.size,question:S.question,autoJoin:true,unknownPolicy:'wait_no_guess',resultEvents:typeof W._Sa?.notify?.on==='function',continueAfterRewardLimit:true,unknownCapped:S.unknown.size>=50,verifiedCount:verified.size,seenTotal:verified.size+S.unknown.size,unknownSeen:S.unknown.size,doneRewardQuestions:Number(model()?.getDoneRwdQNum?.())||0,leftHookMs:Number(model()?.getLeftHookTime?.())||0,leftDoubleMs:Number(model()?.getLeftDoubleTime?.())||0,followRank:(()=>{const f=model()?.getFollowId?.(actor);return f?Number(model()?.getRank?.(f))||0:0;})(),nxtQstWaitMs:Number(model()?.nxtQstWaitTm)||null,nativeSelected:[0,1].includes(model()?.selAnswerNo)?model().selAnswerNo:null,syncChat:!!model()?.getSyncChat?.(),finalScore:Number(model()?.finalScore)||0,finalAccuracy:Number(model()?.finalAccuracy)||0,session:{...S.session}}),panel,connectFile,exportJSON,exportCSV,importJSON,
  answerCount:__captureESMFunction((__esmLocal66=(()=>verified.size)),"answerCount"),allAnswers:__captureESMFunction((__esmLocal67=(()=>exportRows())),"allAnswers"),
  _handoff:__captureESMFunction((__esmLocal68=(()=>({actor,joinKey:S.joinKey,selected:S.selected,answered:S.answered,learned:S.learned,chatRequested:S.chatRequested}))),"_handoff")});
for(const id of [6513,6514])W._Sa?.notify?.on?.(id,S,onResult);
S.timer=(__getKVPV2()?.timers?.setInterval??W.setInterval)(tick,500);
restorePromise=initialize();tick();
})),""))();

}
export {getKVPV_QUIZ_AUTO} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_QUIZ_AUTO(){return globalThis.KVPV_QUIZ_AUTO;},
});