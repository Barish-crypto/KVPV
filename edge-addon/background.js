
 

importScripts('core.js','input-click.js','console-bridge.js');

/* The dashboard/report pipeline is gone. What remains is actor detection,
 * bundle injection and desktop-profile delivery; topology is cached for 2 s.
 * A 2 s pump halves the remaining CDP probes per tab without delaying anything
 * user-visible (profiles still arrive immediately when the host emits them).
 * A frozen tab must not hold the shared pump until the 12 s CDP timeout. */
const PUMP_INTERVAL_MS=4000,PUMP_TAB_TIMEOUT_MS=3000,PROFILE_PUMP_DEBOUNCE_MS=250,NATIVE_SILENT_MS=90000;

const tabs=new Map(),desiredTabs=new Set(),core=self.KVPV_EDGE_CORE;
/* Console bridge: CDP Runtime/Log events from the game tab + iframe are
 * formatted/bounded by console-bridge.js, batched to the native host,
 * which appends .kvpv-live/console.jsonl for Muse (bridge /api/console).
 * Buffered while the host is down; never blocks the pump. */
const consoleBuffer=self.KVPV_CONSOLE_BRIDGE.createConsoleBuffer(1000);
let consoleFlushTimer=null;
function flushConsole(){
  consoleFlushTimer=null;
  if(!port)return;
  let batch=consoleBuffer.drain();
  while(batch.length){
    try{port.postMessage({type:'consoleLog',entries:batch});}catch(_){return;}
    if(batch.length<self.KVPV_CONSOLE_BRIDGE.MAX_BATCH)break;
    batch=consoleBuffer.drain();
  }
}
function queueConsole(entry){
  if(!consoleBuffer.push(entry))return;
  if(consoleFlushTimer===null)consoleFlushTimer=setTimeout(flushConsole,1000);
}
function enableConsoleDomains(tabId,sessionId){
  const target={tabId,...(sessionId?{sessionId}:{})};
  chrome.debugger.sendCommand(target,'Runtime.enable',{}).catch(()=>{});
  chrome.debugger.sendCommand(target,'Log.enable',{}).catch(()=>{});
}

let desktopControls=[],port=null,payload=null,transfer=null,profilesReady=false,nativeState='Chưa kết nối bộ theo dõi',syncState=null,queue=Promise.resolve(),busy=false,pumpAgain=false,reconnectTimer=null,reconnectDelay=1000,stableConnectionTimer=null,lastNativeAt=0,pumpTimer=null;
let restoreTimer=null,restorePromise=null,attachConsent=false,attachAllState=null,attachAllPromise=null,pumpSuppressed=0,nativeDisconnectedSince=0;
// A wedged renderer must not be hammered by the 4 s pump: each timed-out
// CDP command (incl. 4.3 MB FULL) queues up in the browser process until it
// runs out of memory and stops responding (Abigail live 2026-12-18: browser
// Responding=false, 14.5 GB). The in-page 93-freeze-heal dies with the main
// thread, so THIS CDP owner is the only layer that can recover the tab.
// Bounded self-heal: 2 consecutive timed-out pumps -> one Page.reload per
// tab per 60 s; successful pumps clear the strikes (no latch). Back off
// after a reload so no CDP command is stacked onto the wedged renderer.
const stallStrikes=new Map(),stallReloads=new Map(),stallCountedTimeout=new Map(),stallStrikeAt=new Map(),stallReloadHistory=new Map();
// ROOT FIX: bounded() is Promise.race — on timeout it does NOT cancel the
// underlying sync(), which keeps issuing CDP commands (each 5 s, sequential:
// getTargets -> attach/getFrameTree per page+iframe -> evaluate/inject 4.3 MB
// per context). The 4 s pump then starts a SECOND sync on the same tab while
// the first is still running; those stack up in the browser process until it
// OOMs and freezes. One in-flight sync per tab: never re-enter a tab whose
// previous sync has not settled. Keyed by tabId -> start time so a sync that
// outlives a whole pump cycle can also feed the stall watchdog.
const syncInFlight=new Map();
let pumpBackoffUntil=0;const PUMP_BACKOFF_MS=6000;
// A sync in-flight longer than this is a wedged renderer, not a slow inject.
// Well above the ~4-10 s a healthy 4.3 MB FULL parse+init can take.
const STALL_INFLIGHT_MS=30000;
// A timed-out CDP command is still executing in the browser process. Keep a
// tab quiet longer than the 5 s Adapter timeout so commands cannot pile up
// and grow the browser heap (the 2026-12-18 7 GB / CDP-dead symptom).
const CDP_TIMEOUT_COOLDOWN_MS=15000;
async function healStalledTab(tabId,entry){
  if(!core.gameURL(entry?.adapter?.url||''))return false; // never reload a non-game tab
  // One timeout event must count once. The pump revisits a tab every 4 s
  // inside the 15 s cooldown; counting each visit turned a single slow
  // evaluate (e.g. FULL inject) into 2 strikes and a reload mid-inject
  // (Abigail live 2026-12-18: LOADED then FRAME ERROR timeout x3, tab
  // reload loop).
  const timeoutAt=Number(entry.adapter?.lastTimeoutAt||0);
  if(timeoutAt&&stallCountedTimeout.get(tabId)===timeoutAt)return false;
  if(timeoutAt)stallCountedTimeout.set(tabId,timeoutAt);
  const now=Date.now();
  // Strikes expire: one timeout now + one hours later is not a wedge.
  if(now-Number(stallStrikeAt.get(tabId)||0)>180000)stallStrikes.delete(tabId);
  const strikes=Number(stallStrikes.get(tabId)||0)+1;
  stallStrikes.set(tabId,strikes);stallStrikeAt.set(tabId,now);
  if(strikes<2)return false;
  // Budget: 60s cooldown AND at most 3 stall reloads per 10 minutes.
  // Cooldown alone reloaded a wedged tab once a minute forever.
  const history=(stallReloadHistory.get(tabId)||[]).filter(t=>now-t<600000);
  if(history.length&&now-Math.max(...history)<60000)return false;
  if(history.length>=3){entry.reason='Tab game treo dai — đã tự tải lại 3 lần/10 phút, chờ ngân sách hồi phục';return false;}
  history.push(now);stallReloadHistory.set(tabId,history);
  stallReloads.set(tabId,now);stallStrikes.delete(tabId);syncInFlight.delete(tabId);
  entry.reason='Tab game không phản hồi — tự tải lại tab (~5s)';
  nativeState='Tự sửa: tab '+tabId+' treo CDP, đang tải lại';
  try{await withTimeout(chrome.debugger.sendCommand({tabId},'Page.reload',{ignoreCache:false}),5000,'stall reload');}
  catch(e){nativeState='Tự sửa tab '+tabId+' thất bại: '+String(e.message||e);}
  return true;
}
const desiredTabsReady=(async()=>{
  const [local,session]=await Promise.all([chrome.storage.local.get(['kvpvDesiredTabs','kvpvAttachConsent']),chrome.storage.session.get('kvpvDesiredTabs')]);
  const ids=Array.isArray(local.kvpvDesiredTabs)?local.kvpvDesiredTabs:session.kvpvDesiredTabs;
  if(Array.isArray(ids))for(const tabId of ids)if(Number.isInteger(tabId)&&tabId>=0)desiredTabs.add(tabId);
  // Migration: a persisted desired set proves a prior manual attach. An
  // explicit detach clears consent so rediscovery cannot undo the user.
  attachConsent=typeof local.kvpvAttachConsent==='boolean'?local.kvpvAttachConsent:desiredTabs.size>0;
})();

class Adapter{

  constructor(tabId,targetId,url){this.tabId=tabId;this.targetId=targetId;this.url=url;this.listeners=[];this.children=new Map();this.lastTimeoutAt=0;}

  on(event,fn){if(event==='event')this.listeners.push(fn);}

  emit(event){for(const fn of this.listeners)fn(event);}

  async send(method,params={},sessionId='root'){

    const source={tabId:this.tabId,...(sessionId!=='root'?{sessionId}:{})};

    if(method==='Target.getTargets')return {targetInfos:[{type:'page',targetId:this.targetId,url:this.url},...Array.from(this.children.values(),c=>c.info)]};

    if(method==='Target.attachToTarget'&&params.targetId===this.targetId)return {sessionId:'root'};

    if(method==='Target.attachToTarget'){const child=this.children.get(params.targetId);if(child)return {sessionId:child.sessionId};throw Error('Frame chưa auto-attach');}

    // A 5 s race timeout does NOT cancel chrome.debugger.sendCommand: the
    // command stays queued in the browser process. Remember it so the pump
    // stops stacking new commands on the same tab, and swallow the late
    // rejection so it cannot become an unhandled rejection.
    const command=chrome.debugger.sendCommand(source,method,params);
    command.catch(()=>{});
    // The 4.3 MB FULL inject is one Runtime.evaluate whose parse+init
    // legitimately exceeds 5 s on a loaded machine; timing it out fed
    // the stall watchdog and reloaded the tab mid-inject. Scale the
    // budget by expression size; probes stay at 5 s.
    const exprLen=method==='Runtime.evaluate'?String(params?.expression||'').length:0;
    const budgetMs=exprLen>100000?30000:5000;
    let timer=null;
    try{return await Promise.race([command,new Promise((_,rej)=>{timer=setTimeout(()=>{this.lastTimeoutAt=Date.now();rej(Error('timeout'));},budgetMs);})]);}
    catch(e){throw Error(method+': '+e.message);}
    finally{if(timer!==null)clearTimeout(timer);}

  }

}

function withTimeout(task,ms,label){let t=null;return Promise.race([task,new Promise((_,rej)=>{t=setTimeout(()=>rej(Error(label+' timeout')),ms);})]).finally(()=>clearTimeout(t));}
function tabBuilds(entry){try{return entry?.bridge?.statusBuilds?.()||[];}catch(_){return [];}}
function report(tab){return {extVersion:chrome.runtime.getManifest().version,coreStamp:core.stamp||'',nativeState,build:payload?.build||null,commit:payload?.commit||syncState?.commit||'',diskBuild:syncState?.diskBuild||payload?.build||null,
 pending:syncState?.pending||null,failed:syncState?.failed||null,autoOptIn:syncState?.autoOptIn===true,lastGitCheck:syncState?.lastGitCheck||null,recovery:recovery?{recoveryMs:recovery.recoveryMs??null,stampAt:recovery.stampAt||0,actorAt:recovery.actorAt||0}:null,recoveryP50Ms:syncState?.recoveryP50Ms??null,recoveryCount:syncState?.recoveryCount||0,recoveryTrendWarn:syncState?.recoveryTrendWarn===true,hostBootMs:syncState?.hostBootMs??null,updateCycleMs:syncState?.updateCycleMs??null,opsHealth:syncState?.opsHealth||null,planner:syncState?.planner||null,
 runningBuilds:tabBuilds(tab),
 buildSkew:(()=>{const disk=syncState?.diskBuild||payload?.build||'';return !!disk&&Array.from(tabs.values()).some(e=>tabBuilds(e).some(b=>b&&b.build&&b.build!==disk));})(),
 allTabs:Array.from(tabs,([tabId,entry])=>({tabId,reason:entry.reason,runningBuilds:tabBuilds(entry)})),
 attachAll:attachAllState,attached:!!tab,reason:tab?.reason||'Chưa gắn vào tab này',history:tab?.history.slice(-4)||[],inputClick:tab?.input?.status?.()??{enabled:false},consoleBridge:consoleBuffer.status()};}
function updateBadge(){
  try{
    if(!port&&tabs.size&&nativeDisconnectedSince&&Date.now()-nativeDisconnectedSince>120000){chrome.action.setBadgeText({text:'!'});chrome.action.setBadgeBackgroundColor({color:'#b3261e'});chrome.action.setTitle({title:'KVPV: bộ theo dõi (native host) ngắt hơn 2 phút — đang tự kết nối lại'});}
    else if(syncState?.failed){chrome.action.setBadgeText({text:'!'});chrome.action.setBadgeBackgroundColor({color:'#b3261e'});chrome.action.setTitle({title:'KVPV: commit '+syncState.failed.sha+' fail/quarantine — chạy DUYET_CAP_NHAT.bat để duyệt lại'});}
    else if(syncState?.pending){chrome.action.setBadgeText({text:'1'});chrome.action.setBadgeBackgroundColor({color:'#e65100'});chrome.action.setTitle({title:'KVPV: commit '+syncState.pending.sha+' chờ phê duyệt — chạy DUYET_CAP_NHAT.bat'});}
    else{chrome.action.setBadgeText({text:''});chrome.action.setTitle({title:'KVPV đồng bộ'});}
  }catch(_){}
}

async function persistDesiredTabs(){

  await desiredTabsReady;
  await chrome.storage.local.set({kvpvDesiredTabs:[...desiredTabs],kvpvAttachConsent:attachConsent});

}

function scheduleDesiredTabRestore(delay=1000){

  if(restoreTimer!==null)return;
  restoreTimer=setTimeout(()=>{restoreTimer=null;void restoreDesiredTabs().catch(e=>{nativeState='Lỗi tự kết nối lại: '+String(e.message||e);});},delay);

}

async function restoreDesiredTabs(){

  if(restorePromise)return restorePromise;
  restorePromise=(async()=>{
    await desiredTabsReady;
    for(const tabId of [...desiredTabs].slice(0,4)){
      try{await chrome.tabs.get(tabId);}catch(_){desiredTabs.delete(tabId);continue;}
      let info=null;
      try{info=(await chrome.debugger.getTargets()).find(t=>t.tabId===tabId&&t.type==='page');}catch(_){continue;}
      if(!info||!core.gameURL(info.url))continue;
      if(!tabs.has(tabId)){try{await attach(tabId);}catch(e){console.warn('Auto-attach tab failed: '+String(e.message||e));}}
      else connect();
    }
    if(!tabs.size&&attachConsent){
      // Browser restart gives the restored game tab a new id; the persisted
      // ids are dead. Prior attach was the consent, so rediscover game tabs.
      try{
        const targets=await chrome.debugger.getTargets();
        for(const cand of core.gameTabCandidates(targets)){
          try{await attach(cand);}catch(_){}
          if(tabs.size>=2)break;
        }
      }catch(_){}
    }
    await persistDesiredTabs();
    if(tabs.size){connect();if(payload&&profilesReady)schedulePump(0);}
  })();
  try{await restorePromise;}finally{restorePromise=null;}

}

const attachInFlight=new Map();
async function attach(tabId){
  // Per-tab mutex: popup + alarm + attachAll must not race two entries.
  if(attachInFlight.has(tabId))return attachInFlight.get(tabId);
  const run=attachInner(tabId).finally(()=>attachInFlight.delete(tabId));
  attachInFlight.set(tabId,run);
  return run;
}
async function attachInner(tabId){

  await desiredTabsReady;
  if(tabs.has(tabId)){attachConsent=true;desiredTabs.add(tabId);await persistDesiredTabs();connect();return report(tabs.get(tabId));}
  const tab=await withTimeout(chrome.tabs.get(tabId),5000,'tabs.get');
  let targetInfo=null;
  try{targetInfo=(await withTimeout(chrome.debugger.getTargets(),5000,'getTargets')).find(t=>t.tabId===tabId&&t.type==='page');}catch(_){}
  if(!core.gameURL(targetInfo?.url||tab.url))throw Error('Chọn tab Kiếm Vũ Phong Vân trên play.choingay.vn/1046 trước.');

  try{await withTimeout(chrome.debugger.attach({tabId},'1.3'),8000,'debugger.attach');}
  catch(e){if(!/already attached/i.test(String(e?.message||e)))throw e;
    // SW restarted while debugger stayed attached. Adopting the old
    // attachment loses the game iframe: CDP does not replay
    // attachedToTarget/executionContextCreated for children auto-attached
    // in the previous session, so the probe never reaches the actor and
    // the popup waits forever. Detach and attach fresh to replay them.
    await chrome.debugger.detach({tabId}).catch(()=>{});
    await withTimeout(chrome.debugger.attach({tabId},'1.3'),8000,'debugger.attach');
  }

  try{

    if(!targetInfo)targetInfo=(await withTimeout(chrome.debugger.getTargets(),5000,'getTargets')).find(t=>t.tabId===tabId&&t.type==='page');
    if(!targetInfo)throw Error('Không tìm thấy debugger target của tab');

    const adapter=new Adapter(tabId,targetInfo.id,targetInfo.url||tab.url),entry={adapter,reason:'Đang đợi nhân vật tải xong',history:[],lastActorAt:Date.now()};

    entry.bridge=new core.GameBridge(adapter,text=>{entry.reason=text;entry.history.push(text);if(entry.history.length>20)entry.history.shift();});

    entry.input=self.KVPV_EDGE_INPUT?.create(entry,chrome,core.gameURL);
    tabs.set(tabId,entry);

    await withTimeout(chrome.debugger.sendCommand({tabId},'Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true}),5000,'setAutoAttach');
    // Page domain events let us auto-close the game's bare alert() (WebGL
    // context loss blocks the main thread until a human clicks OK).
    await chrome.debugger.sendCommand({tabId},'Page.enable',{}).catch(()=>{});
    enableConsoleDomains(tabId);
    // Sleeping/discarded tabs look exactly like a hung game. Best effort:
    // no extra permission is requested for this.
    try{await chrome.tabs.update(tabId,{autoDiscardable:false});}catch(_){}

    // Consent/desired persist only after a successful attach: a failed
    // attach must not grant rediscovery or leave a desired tab retrying.
    attachConsent=true;desiredTabs.add(tabId);await persistDesiredTabs();
    connect();if(payload&&profilesReady&&!pumpSuppressed)schedulePump(0);return report(entry);

  }catch(e){tabs.delete(tabId);stallStrikes.delete(tabId);stallReloads.delete(tabId);syncInFlight.delete(tabId);await chrome.debugger.detach({tabId}).catch(()=>{});throw e;}

}

function connect(){

  if(port||!tabs.size)return;

  if(reconnectTimer){clearTimeout(reconnectTimer);reconnectTimer=null;}

  let nextPort;
  try{nextPort=chrome.runtime.connectNative('com.kvpv.localwatch');}
  catch(e){nativeState='Lỗi kết nối bộ theo dõi: '+String(e.message||e);scheduleNativeReconnect();return;}

  port=nextPort;lastNativeAt=Date.now();nativeDisconnectedSince=0;updateBadge();nativeState='Đang kết nối file trên máy…';
  stableConnectionTimer=setTimeout(()=>{reconnectDelay=1000;stableConnectionTimer=null;},60000);

  nextPort.onMessage.addListener(message=>{lastNativeAt=Date.now();queue=queue.then(()=>receive(message)).catch(e=>{nativeState='Lỗi dữ liệu: '+e.message;transfer=null;});});

  nextPort.onDisconnect.addListener(()=>{
    const error=chrome.runtime.lastError?.message;
    if(port!==nextPort)return;
    port=null;transfer=null;profilesReady=false;if(!nativeDisconnectedSince)nativeDisconnectedSince=Date.now();
    if(stableConnectionTimer){clearTimeout(stableConnectionTimer);stableConnectionTimer=null;}
    nativeState=error||'Bộ theo dõi đã ngắt';scheduleNativeReconnect();
  });

  try{nextPort.postMessage({type:'watch'});flushConsole();}
  catch(e){nativeState='Lỗi gửi lệnh theo dõi: '+String(e.message||e);nextPort.disconnect();}

}

function scheduleNativeReconnect(){

  if(!tabs.size||reconnectTimer)return;
  const delay=reconnectDelay;reconnectDelay=Math.min(reconnectDelay*2,30000);
  reconnectTimer=setTimeout(()=>{reconnectTimer=null;connect();},delay);

}

function disconnectNative(){

  if(reconnectTimer){clearTimeout(reconnectTimer);reconnectTimer=null;}
  if(stableConnectionTimer){clearTimeout(stableConnectionTimer);stableConnectionTimer=null;}
  reconnectDelay=1000;
  const currentPort=port;port=null;
  if(currentPort)currentPort.disconnect();

}

function schedulePump(delay=PROFILE_PUMP_DEBOUNCE_MS){
 if(pumpTimer!==null)return;
 pumpTimer=setTimeout(()=>{pumpTimer=null;void pump();},delay);
}

/* Extension self-reload: the host hashes the extension files on disk and
 * sends the stamp on connect and whenever it changes (manual git pull is
 * still the main update path; this only removes the manual Reload click
 * after the files already changed). First stamp is adopted without
 * reloading, a changed stamp reloads once, and a busy FULL transfer/sync
 * defers the reload until it settles. Desired tabs + consent persist in
 * storage.local, so the fresh service worker restores attachments itself.
 * The stamp also covers native-host code (host.cjs, git-autoupdate.cjs,
 * ...): reloading drops the native port, the old host process exits, and
 * the reconnect spawns a fresh host, so host-side update fixes apply
 * without a manual reload (2026-12-26).
 * Mirrors extensionReloadDecision in live/ops-state.cjs. */
let pendingExtensionStamp=null,extensionReloadTimer=null,pendingStampAt=0,recovery=null;
async function stampRecovery(patch){
  try{
    const cur=recovery||(await chrome.storage.local.get('kvpvRecovery')).kvpvRecovery||{};
    recovery={...cur,...patch};
    if(recovery.stampAt&&recovery.actorAt)recovery.recoveryMs=recovery.actorAt-recovery.stampAt;
    await chrome.storage.local.set({kvpvRecovery:recovery});
    if(patch.actorAt&&Number.isFinite(recovery.recoveryMs)&&port){
      try{port.postMessage({type:'recovery',recoveryMs:recovery.recoveryMs,at:recovery.actorAt});}catch(_){}
    }
  }catch(_){}
}
async function maybeExtensionReload(stamp){
  stamp=String(stamp||'').trim().toLowerCase();
  if(!/^[a-f0-9]{16}$/.test(stamp))return;
  const storedState=await chrome.storage.local.get(['kvpvExtensionStamp','kvpvExtensionReloadAt']);
  const stored=String(storedState.kvpvExtensionStamp||'').trim().toLowerCase();
  const sinceReload=Date.now()-(storedState.kvpvExtensionReloadAt||0);
  if(stored&&stored!==stamp&&sinceReload>=0&&sinceReload<10000){
    pendingExtensionStamp=stamp;
    if(extensionReloadTimer===null)extensionReloadTimer=setTimeout(()=>{extensionReloadTimer=null;const s=pendingExtensionStamp;pendingExtensionStamp=null;void maybeExtensionReload(s);},5000);
    return;
  }
  if(!/^[a-f0-9]{16}$/.test(stored)){await chrome.storage.local.set({kvpvExtensionStamp:stamp});return;}
  if(stored===stamp)return;
  if(!pendingStampAt)pendingStampAt=Date.now();
  const pendingAge=Date.now()-pendingStampAt;
  if((transfer||busy||syncInFlight.size)&&pendingAge>=-60000&&pendingAge<=600000){
    pendingExtensionStamp=stamp;
    if(extensionReloadTimer===null)extensionReloadTimer=setTimeout(()=>{extensionReloadTimer=null;const s=pendingExtensionStamp;pendingExtensionStamp=null;void maybeExtensionReload(s);},5000);
    return;
  }
  await chrome.storage.local.set({kvpvExtensionStamp:stamp,kvpvExtensionReloadAt:Date.now()});
  await stampRecovery({stampAt:pendingStampAt||Date.now(),reloadAt:Date.now(),restoredAt:0,actorAt:0,recoveryMs:null});
  nativeState='Code extension trên đĩa đã đổi — tự nạp lại extension';
  chrome.runtime.reload();
}

async function receive(m){

  if(m.type==='profilesBegin'){profilesReady=false;if(busy)pumpAgain=true;return;}

  if(m.type==='heartbeat'){lastNativeAt=Date.now();return;}

  if(m.type==='extensionReload'){void maybeExtensionReload(m.stamp);return;}

  if(m.type==='profilesReady'){profilesReady=true;schedulePump();return;}

  if(m.type==='desktopControls'){if(Array.isArray(m.profiles)&&m.profiles.length<=8)desktopControls=m.profiles;return;}


  if(m.type==='state'){nativeState=m.text;return;}

  if(m.type==='syncState'){syncState={diskBuild:/^[0-9a-f]{12}$/i.test(String(m.diskBuild||''))?String(m.diskBuild).toLowerCase():'',commit:/^[0-9a-f]{7,40}$/i.test(String(m.commit||''))?String(m.commit).toLowerCase():'',pending:/^[0-9a-f]{7,40}$/i.test(String(m.pending?.sha||''))?{...m.pending,sha:String(m.pending.sha).toLowerCase()}:null,failed:/^[0-9a-f]{7,40}$/i.test(String(m.failed?.sha||''))?{...m.failed,sha:String(m.failed.sha).toLowerCase()}:null,autoOptIn:m.autoOptIn===true,extensionStamp:/^[0-9a-f]{16}$/i.test(String(m.extensionStamp||''))?String(m.extensionStamp).toLowerCase():'',lastGitCheck:m.lastGitCheck&&typeof m.lastGitCheck.status==='string'?{status:/^[a-z_]{2,40}$/.test(String(m.lastGitCheck.status))?m.lastGitCheck.status:'',at:Number.isFinite(m.lastGitCheck.at)&&m.lastGitCheck.at>=0&&m.lastGitCheck.at<1e14?m.lastGitCheck.at:0}:null,recoveryP50Ms:Number.isFinite(m.recoveryStats?.p50Ms)&&m.recoveryStats.p50Ms>=0&&m.recoveryStats.p50Ms<=600000?m.recoveryStats.p50Ms:null,recoveryCount:Math.min(1000,Math.max(0,Number(m.recoveryStats?.count)||0)),recoveryTrendWarn:m.recoveryTrend?.level==='warn',hostBootMs:Number.isFinite(m.hostBootMs)&&m.hostBootMs>=0&&m.hostBootMs<=600000?m.hostBootMs:null,updateCycleMs:Number.isFinite(m.updateCycleMs)&&m.updateCycleMs>=0&&m.updateCycleMs<=1800000?m.updateCycleMs:null,opsHealth:m.opsHealth&&typeof m.opsHealth.line==='string'?{level:['ok','warn','bad'].includes(m.opsHealth.level)?m.opsHealth.level:'',line:m.opsHealth.line.replace(/[\r\n]+/g,' ').slice(0,200)}:null,planner:m.planner&&typeof m.planner==='object'?{effectiveSamples:Math.min(1000000,Math.max(0,Number(m.planner.effectiveSamples)||0)),maeSamples:Math.min(1000000,Math.max(0,Number(m.planner.maeSamples)||0)),maeMinutes:Number.isFinite(m.planner.maeMinutes)?Math.min(10080,Math.max(0,m.planner.maeMinutes)):null,evDelta:Number.isFinite(m.planner.evDelta)?Math.min(1000000,Math.max(-1000000,m.planner.evDelta)):null}:null};updateBadge();return;}

  if(m.type==='begin'){

    if(!Number.isInteger(m.chunks)||m.chunks<1||m.chunks>128||!Number.isInteger(m.bytes)||m.bytes<1||m.bytes>16000000||!/^[a-f0-9]{64}$/.test(m.sha256)||!/^[a-f0-9]{12}$/.test(m.build)||(m.commit!==undefined&&m.commit!==''&&!/^[a-f0-9]{7,40}$/.test(m.commit))||m.actor!==null&&!(typeof m.actor==='string'&&/^[1-9]\d{4,24}$/.test(m.actor))||!Array.isArray(m.modules)||m.modules.length>128||m.modules.some(file=>typeof file!=='string'))throw Error('Manifest không hợp lệ');

    if(m.actor===null&&payload&&payload.build===m.build&&payload.sha256===m.sha256){transfer={skip:true,sha256:m.sha256};return;}
    transfer={...m,parts:[],received:0};return;

  }

  if(m.type==='chunk'){

    if(transfer?.skip)return;
    if(!transfer||m.index!==transfer.parts.length||m.sha256!==transfer.sha256||typeof m.data!=='string'||m.data.length>180000)throw Error('Thứ tự gói không hợp lệ');

    const part=Uint8Array.from(atob(m.data),c=>c.charCodeAt(0));transfer.parts.push(part);transfer.received+=part.length;

    if(transfer.received>transfer.bytes)throw Error('Gói vượt dung lượng');return;

  }

  if(m.type==='end'){

    const t=transfer;transfer=null;if(t?.skip){if(profilesReady)schedulePump();return;}
    if(!t||m.sha256!==t.sha256||t.parts.length!==t.chunks||t.received!==t.bytes)throw Error('FULL nhận thiếu');

    const bytes=new Uint8Array(t.bytes);let at=0;for(const part of t.parts){bytes.set(part,at);at+=part.length;}

    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');

    if(digest!==t.sha256)throw Error('FULL sai hash');

    const received={build:t.build,sha256:t.sha256,commit:t.commit||'',full:new TextDecoder('utf-8',{fatal:true}).decode(bytes),modules:t.modules};
    if(t.actor===null)payload={...received,byActor:new Map()};
    else if(payload)payload.byActor.set(t.actor,received);
    else throw Error('Thiếu FULL nền trước bundle nhân vật');
    nativeState='Đã kiểm thử · FULL '+received.build+(received.commit?' @ '+received.commit:'');if(profilesReady)schedulePump();

  }

}

function bounded(task,ms){let timer=null;
  return Promise.race([task,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ms);})])
    .finally(()=>{if(timer!==null)clearTimeout(timer);});
}

async function pump(){

  if(pumpTimer!==null){clearTimeout(pumpTimer);pumpTimer=null;}
  if(busy){pumpAgain=true;return;}if(!payload||!profilesReady)return;
  // Do not stack a fresh round onto a renderer that just timed out: the
  // queued CDP commands (incl. FULL) were what grew the browser process to
  // 14.5 GB and froze it. Give the CDP-owner stall watchdog time to reload.
  if(Date.now()<pumpBackoffUntil)return;busy=true;

  const snapshot=payload;

  try{

    // Independent tabs must not wait for a slow or backgrounded game tab.

    // Sequential + staggered: injecting FULL into every tab in parallel
    // froze all game tabs at once (attach-all). One tab at a time.
    const entries=Array.from(tabs);
    let timedOut=0;
    for(let i=0;i<entries.length;i++){
      const [tabId,entry]=entries[i];
      // A recent CDP timeout means the previous command is still queued in
      // the browser process. Do not send another one: that stacking is what
      // grew the browser to 7 GB and killed port 9222. Feed the bounded
      // watchdog instead; two spaced timeouts reload the tab once per 60 s.
      if(Date.now()-Number(entry.adapter?.lastTimeoutAt||0)<CDP_TIMEOUT_COOLDOWN_MS){
        timedOut++;
        // A sync still in flight is an inject/load in progress, not a
        // wedge: reloading here kills it mid-FULL and loops forever.
        if(!syncInFlight.has(tabId))await healStalledTab(tabId,entry);
        continue;
      }
      // Skip a tab whose previous sync has not settled. Starting a second
      // sync here is what stacked CDP commands and froze the browser.
      const inflightAt=syncInFlight.get(tabId)?.at;
      if(inflightAt!==undefined){
        // A normal FULL inject (4.3 MB + 123 modules) can take >3 s on a
        // loaded machine. Do NOT treat one pump cycle as a stall: that
        // reloaded the tab mid-inject and made it never finish (2026-12-18
        // "vẫn lỗi"). Only a sync stuck for STALL_INFLIGHT_MS is a wedge.
        if(Date.now()-inflightAt>=STALL_INFLIGHT_MS){timedOut++;await healStalledTab(tabId,entry);}
        continue;
      }
      const taskToken={at:Date.now()};
      syncInFlight.set(tabId,taskToken);
      const task=(async()=>{try{
        let tab=null;try{tab=await chrome.tabs.get(tabId);}catch(_){await detach(tabId);return true;}
        const url=core.gameURL(tab.url)?tab.url:entry.adapter.url;
        if(!core.gameURL(url)){await detach(tabId);return true;}
        entry.adapter.url=url;await entry.bridge.sync(snapshot,desktopControls);return true;
      }catch(e){entry.reason=String(e.message||e).slice(0,300);return true;}
      })();
      // Clear the in-flight mark when the REAL task settles, not when the
      // bounded race times out (the original keeps running after a timeout).
      task.catch(()=>{}).finally(()=>{if(syncInFlight.get(tabId)===taskToken)syncInFlight.delete(tabId);});
      const ok=await bounded(task,PUMP_TAB_TIMEOUT_MS);
      // Actor watchdog: attached 10m with no recognized actor = stuck at
      // login/loading/session. Bounded reload (3/10m, shared stall
      // budget); mirrors actorWatchdogDecision in live/ops-state.cjs.
      if(tabBuilds(entry).length){entry.lastActorAt=Date.now();
        if(recovery?.reloadAt&&!recovery.actorAt)void stampRecovery({actorAt:Date.now()});}
      else if(Date.now()-Number(entry.lastActorAt||0)>=600000&&!syncInFlight.has(tabId)){
        const history=(stallReloadHistory.get(tabId)||[]).filter(t=>Date.now()-t<600000);
        if(!(history.length&&Date.now()-Math.max(...history)<60000)&&history.length<3){
          history.push(Date.now());stallReloadHistory.set(tabId,history);entry.lastActorAt=Date.now();
          entry.reason='Chưa nhận diện nhân vật sau 10 phút — tự tải lại tab';
          try{await withTimeout(chrome.debugger.sendCommand({tabId},'Page.reload',{ignoreCache:false}),5000,'actor watchdog reload');}catch(_){}
        }
      }
      // bounded timing out only means the real sync is still running (it is
      // NOT cancelled). Count it for backoff, but do NOT reload on it: a
      // healthy 4.3 MB inject routinely exceeds 3 s. The in-flight gate
      // above is the only path that escalates to a reload.
      if(ok===null)timedOut++;
      else {stallStrikes.delete(tabId);stallCountedTimeout.delete(tabId);stallStrikeAt.delete(tabId);} // a live round-trip clears the strike (no latch)
      if(i<entries.length-1)await new Promise(r=>setTimeout(r,800));
    }
    if(timedOut&&timedOut===entries.length)pumpBackoffUntil=Date.now()+PUMP_BACKOFF_MS;

    // Duplicate same-actor tabs double every poller/scan and fight over
    // the actor: keep the active tab (else first attached), detach rest.
    try{
      const byActor=new Map();
      for(const [tabId,entry] of tabs)
        for(const b of tabBuilds(entry)){
          if(!b.actor)continue;
          if(!byActor.has(b.actor))byActor.set(b.actor,[]);
          if(!byActor.get(b.actor).includes(tabId))byActor.get(b.actor).push(tabId);
        }
      for(const ids of byActor.values()){
        if(ids.length<2)continue;
        let keep=ids[0];
        for(const id of ids){
          try{const t=await chrome.tabs.get(id);if(t.active){keep=id;break;}}catch(_){}
        }
        for(const id of ids)if(id!==keep)await detach(id,true);
      }
    }catch(_){}
  }finally{busy=false;if(pumpAgain||payload!==snapshot){pumpAgain=false;void pump();}}

}

async function detach(tabId,forget=false){await desiredTabsReady;if(forget)desiredTabs.delete(tabId);stallStrikes.delete(tabId);stallReloads.delete(tabId);stallCountedTimeout.delete(tabId);stallStrikeAt.delete(tabId);syncInFlight.delete(tabId);if(forget&&!desiredTabs.size)attachConsent=false;await persistDesiredTabs();tabs.get(tabId)?.input?.setEnabled(false);tabs.delete(tabId);await chrome.debugger.detach({tabId}).catch(()=>{});if(!tabs.size){disconnectNative();nativeState='Đã ngắt đồng bộ';}}

function attachAll(){
  // Attach ONLY, lightweight: cap 4 tabs, skip already-attached instantly,
  // per-tab status+timeout, and defer the pump (FULL injection is gated
  // globally in core: one tab at a time, idle slice). Awaiting parallel
  // attaches + parallel FULL injection froze the popup and every game tab
  // (Abigail live 2026-12-17); sequential attach alone still froze because
  // the pump then injected 4.3 MB FULL tab after tab with no idle gap.
  if(attachAllPromise)return {...report(null),reason:'Đang gắn tab game… '+(attachAllState?attachAllState.done+'/'+attachAllState.total:'')};
  attachAllState={running:true,done:0,total:0,attached:0,failed:0,skipped:0,current:null,tabs:[],reason:'Đang tìm tab game…'};
  attachAllPromise=(async()=>{
    pumpSuppressed++;
    try{
      const targets=await withTimeout(chrome.debugger.getTargets(),5000,'getTargets');
      const all=core.gameTabCandidates(targets,32),candidates=all.slice(0,4);
      attachAllState.total=candidates.length;attachAllState.skipped=Math.max(0,all.length-candidates.length);
      attachAllState.tabs=candidates.map(tabId=>({tabId,state:tabs.has(tabId)?'already':'pending',reason:tabs.has(tabId)?'đã gắn từ trước':''}));
      for(const row of attachAllState.tabs){
        attachAllState.current=row.tabId;
        attachAllState.reason='Đang gắn tab '+row.tabId+' ('+(attachAllState.done+1)+'/'+candidates.length+')…';
        if(row.state==='already'){attachAllState.attached++;}
        else{
          row.state='attaching';const t0=Date.now();
          try{await withTimeout(attach(row.tabId),10000,'attach tab '+row.tabId);row.state='attached';row.ms=Date.now()-t0;attachAllState.attached++;}
          catch(e){row.state='failed';row.ms=Date.now()-t0;row.reason=String(e.message||e).slice(0,160);attachAllState.failed++;console.warn('attachAll tab '+row.tabId+': '+row.reason);}
        }
        attachAllState.done++;
        if(attachAllState.done<candidates.length)await new Promise(r=>setTimeout(r,600));
      }
      attachAllState.reason=candidates.length?'Đã gắn '+attachAllState.attached+'/'+candidates.length+' tab game'+(attachAllState.failed?' · '+attachAllState.failed+' tab chưa gắn được':'')+(attachAllState.skipped?' · bỏ qua '+attachAllState.skipped+' tab thừa (trần 4)':'')+'; nạp code giãn nhịp từng tab.':'Không tìm thấy tab Kiếm Vũ Phong Vân đang mở.';
    }catch(e){attachAllState.reason='Lỗi gắn tab: '+String(e.message||e);}
    finally{attachAllState.running=false;attachAllState.current=null;pumpSuppressed--;attachAllPromise=null;if(payload&&profilesReady)schedulePump(2500);}
  })();
  return {...report(null),reason:attachAllState.reason};
}

chrome.debugger.onEvent.addListener((source,method,params)=>{const entry=tabs.get(source.tabId);if(!entry)return;

  if(method==='Runtime.consoleAPICalled'||method==='Runtime.exceptionThrown'||method==='Log.entryAdded'){
    queueConsole(self.KVPV_CONSOLE_BRIDGE.formatConsoleEvent(method,params,source.tabId,Date.now()));
    return;
  }

  if(method==='Page.javascriptDialogOpening'){
    // Only alert dialogs on the attached game tab: the client has no
    // confirm()/prompt() call sites, spend confirmations are in-game
    // panels, never JS dialogs. Mirrors dialogDecision in ops-state.
    if(params?.type==='alert'&&core.gameURL(entry.adapter?.url||'')){
      chrome.debugger.sendCommand({tabId:source.tabId,...(source.sessionId?{sessionId:source.sessionId}:{})},'Page.handleJavaScriptDialog',{accept:true})
        .then(()=>{entry.reason='Đã tự đóng hộp thoại alert của game (WebGL/context)';})
        .catch(()=>{});
    }
    return;
  }

  if(method==='Target.attachedToTarget'&&params.targetInfo?.type==='iframe'){

    const adapter=entry.adapter,parent=source.sessionId?Array.from(adapter.children.values()).find(c=>c.sessionId===source.sessionId)?.info.targetId:adapter.targetId;

    adapter.children.set(params.targetInfo.targetId,{sessionId:params.sessionId,info:{...params.targetInfo,parentId:parent}});

    chrome.debugger.sendCommand({tabId:source.tabId,sessionId:params.sessionId},'Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true}).catch(()=>{});
    enableConsoleDomains(source.tabId,params.sessionId);

  }

  if(method==='Target.detachedFromTarget')for(const [id,c]of entry.adapter.children)if(c.sessionId===params.sessionId)entry.adapter.children.delete(id);

  entry.adapter.emit({method,params,sessionId:source.sessionId||'root'});

});

chrome.debugger.onDetach.addListener(source=>{tabs.delete(source.tabId);stallStrikes.delete(source.tabId);stallReloads.delete(source.tabId);syncInFlight.delete(source.tabId);if(desiredTabs.has(source.tabId))scheduleDesiredTabRestore();if(!tabs.size)disconnectNative();});

chrome.tabs.onRemoved.addListener(tabId=>{tabs.delete(tabId);stallStrikes.delete(tabId);stallReloads.delete(tabId);syncInFlight.delete(tabId);void desiredTabsReady.then(async()=>{if(desiredTabs.delete(tabId))await persistDesiredTabs();}).catch(e=>console.error('Could not forget closed tab: '+String(e.message||e)));if(!tabs.size)disconnectNative();});

chrome.alarms.create('kvpv-restore-tabs',{periodInMinutes:0.5});
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==='kvpv-restore-tabs')scheduleDesiredTabRestore(0);});
chrome.runtime.onStartup.addListener(()=>{chrome.alarms.create('kvpv-restore-tabs',{periodInMinutes:0.5});scheduleDesiredTabRestore(0);});
chrome.runtime.onInstalled.addListener(()=>{chrome.alarms.create('kvpv-restore-tabs',{periodInMinutes:0.5});scheduleDesiredTabRestore(0);});

/* Chii websocket relay (Abigail live 2026-12-25): the HTTPS game page
 * cannot open ws://127.0.0.1:8080 (Chrome Local Network Access), so the
 * page-side debug module shims WebSocket for loopback URLs and forwards
 * frames page -> chii-relay.js content script -> this port; the service
 * worker owns the real WebSocket to the local Chii server. Loopback
 * only, game tab only, and only while DEBUG_TOOLS is toggled on in the
 * page (the content script is idle otherwise). */
chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='kvpv-chii-relay')return;
  // Sender frame is the game iframe (kvpv-tjqy-center) inside the
  // play.choingay.vn/1046 tab; both must match, loopback-only below.
  let frameOk=false;try{const fu=new URL(port.sender?.url||'');
    frameOk=fu.protocol==='https:'&&['play.choingay.vn','kvpv-tjqy-center.choingay.vn'].includes(fu.hostname);}catch(_){}
  if(!frameOk||!core.gameURL(port.sender?.tab?.url||'')){try{port.disconnect();}catch(_){}return;}
  const socks=new Map();
  const send=m=>{try{port.postMessage(m);}catch(_){}};
  port.onMessage.addListener(m=>{
    try{
      if(m?.type==='open'&&typeof m.sock==='string'){
        let u=null;try{u=new URL(String(m.url||''));}catch(_){}
        if(!u||u.protocol!=='ws:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)){
          send({type:'error',sock:m.sock,error:'relay_loopback_only'});return;
        }
        socks.get(m.sock)?.close();
        const ws=new WebSocket(u.href);socks.set(m.sock,ws);
        ws.onopen=()=>send({type:'open',sock:m.sock});
        ws.onmessage=e=>send({type:'message',sock:m.sock,data:typeof e.data==='string'?e.data:String(e.data)});
        ws.onerror=()=>send({type:'error',sock:m.sock,error:'ws_error'});
        ws.onclose=e=>{if(socks.get(m.sock)===ws)socks.delete(m.sock);send({type:'close',sock:m.sock,code:e.code||1006,reason:String(e.reason||'').slice(0,120)});};
      }else if(m?.type==='send'&&typeof m.sock==='string'){
        const ws=socks.get(m.sock);
        if(ws&&ws.readyState===1)ws.send(String(m.data??''));
      }else if(m?.type==='close'&&typeof m.sock==='string'){
        const ws=socks.get(m.sock);socks.delete(m.sock);
        try{ws?.close(1000);}catch(_){}
      }
    }catch(e){send({type:'error',sock:m?.sock,error:String(e?.message||e).slice(0,120)});}
  });
  port.onDisconnect.addListener(()=>{
    for(const ws of socks.values())try{ws.close(1000);}catch(_){}
    socks.clear();
  });
});

chrome.runtime.onMessage.addListener((m,sender,reply)=>{

  if(sender.id!==chrome.runtime.id||sender.tab||!sender.url?.startsWith(chrome.runtime.getURL('')))return false;

  (async()=>{

    if(m.type==='attachAll')return attachAll();

    if(m.type==='moduleMonitor'){
      // Heavy status sweep must not land on a tab mid attach/inject.
        const rows=[];
      for(const [id,entry] of tabs){
        if(!entry?.bridge)continue;
        const info=await bounded(entry.bridge.moduleMonitor().catch(()=>null),3000);
        if(info)rows.push({tabId:id,...info});
      }
      return {rows};
    }

    if(!Number.isInteger(m.tabId))throw Error('Tab không hợp lệ');

    if(m.type==='attach')return await attach(m.tabId);

    if(m.type==='detach'){await detach(m.tabId,true);return report(null);}

    if(m.type==='inputOn'||m.type==='inputOff'){const entry=tabs.get(m.tabId);if(!entry?.input)throw Error('Bật đồng bộ tab này trước.');entry.input.setEnabled(m.type==='inputOn');return report(entry);}
    if(['truTienStatus','truTienStart','truTienStop'].includes(m.type)){
      const entry=tabs.get(m.tabId);if(!entry?.bridge)throw Error('Bật đồng bộ tab này trước.');
      const action=m.type==='truTienStart'?'start':m.type==='truTienStop'?'stop':'status';
      return {...report(entry),truTien:await entry.bridge.truTienAction(action)};
    }
    if(m.type==='status')return report(tabs.get(m.tabId));

    throw Error('Yêu cầu không hợp lệ');

  })().then(result=>reply({ok:true,result}),e=>reply({ok:false,error:String(e.message||e)}));return true;

});

setInterval(()=>{if(port&&Date.now()-lastNativeAt>NATIVE_SILENT_MS){nativeState='Bộ theo dõi im lặng; kết nối lại';port.disconnect();}updateBadge();},30000);
setInterval(pump,PUMP_INTERVAL_MS);


setInterval(()=>{for(const entry of tabs.values())if(entry.input?.status().enabled)void entry.input.tick();},1000);

void (async()=>{
  try{recovery=(await chrome.storage.local.get('kvpvRecovery')).kvpvRecovery||null;}catch(_){}
  await restoreDesiredTabs();
  if(recovery?.reloadAt&&!recovery.restoredAt)await stampRecovery({restoredAt:Date.now()});
})().catch(e=>{nativeState='Lỗi khôi phục tab: '+String(e.message||e);console.error(nativeState);});
