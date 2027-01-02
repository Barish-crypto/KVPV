
 

'use strict';

const {EventEmitter}=require('node:events');

class CDP extends EventEmitter{

  constructor(ws){super();this.ws=ws;this.serial=0;this.pending=new Map();

    ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);

      if(msg.id){const p=this.pending.get(msg.id);if(!p)return;this.pending.delete(msg.id);clearTimeout(p.timer);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result);}

      else this.emit('event',msg);

    });

    ws.addEventListener('close',()=>{for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error('Browser disconnected'));}this.pending.clear();this.emit('closed');});

  }

  static async connect(url){const ws=new WebSocket(url);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',()=>reject(Error('Cannot connect local browser')),{once:true});});return new CDP(ws);}

  send(method,params={},sessionId){return new Promise((resolve,reject)=>{

    const id=++this.serial,timer=setTimeout(()=>{this.pending.delete(id);reject(Error('CDP timeout: '+method));},12000);

    this.pending.set(id,{resolve,reject,timer});try{this.ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));}catch(e){clearTimeout(timer);this.pending.delete(id);reject(e);}

  });}

  close(){this.ws.close();}

}

function gameURL(url){try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='play.choingay.vn'&&/^\/1046(?:\/|$)/.test(u.pathname);}catch(_){return false;}}

/* attachAll discovery without the `tabs` permission: chrome.debugger
 * .getTargets() already returns url+tabId for every page, including inactive
 * alt-account tabs whose tab.url is undefined without host permission. */
const MAX_GAME_TABS=4; // main + alt + spare; stale duplicates must not all attach/inject
function gameTabCandidates(targets,limit=MAX_GAME_TABS){
  const seen=new Set(),attached=[],rest=[];
  for(const t of Array.isArray(targets)?targets:[]){
    if(t?.type!=='page'||!Number.isInteger(t.tabId)||t.tabId<0||seen.has(t.tabId))continue;
    if(!gameURL(t.url))continue;
    seen.add(t.tabId);(t.attached?attached:rest).push(t.tabId);
  }
  return [...attached,...rest].slice(0,Math.max(0,limit|0));
}

function frameIds(tree,out=new Set()){if(tree?.frame?.id)out.add(tree.frame.id);for(const child of tree?.childFrames||[])frameIds(child,out);return out;}
const heartbeatLeaseMs=120000;
/* Target.getTargets + Page.getFrameTree for every page and iframe used to run
 * on every 500 ms pump, per tab. Frame trees change only on navigation, so
 * re-enumerate at most every 2 s and reuse the topology in between. New
 * execution contexts still arrive through Runtime.executionContextCreated. */
const TOPOLOGY_TTL_MS=30000;
/* FULL is ~4.3 MB: parse+init of 123 modules is one synchronous burst on the
 * game main thread. Injecting it into several tabs at once (or right on the
 * attach click) froze every tab (Abigail live 2026-12-17, still after the
 * sequential-attach fix). One global gate: a single FULL injection at a
 * time, >=4 s between starts, deferred to an idle slice; an actor claim
 * taken BEFORE injection stops a duplicate same-actor tab from ever
 * receiving FULL (previously dedupe ran only after both tabs injected). */
const INJECT_GAP_MS=4000,INJECT_DEFER_MS=800,ACTOR_CLAIM_TTL_MS=180000;
const injectGate={chain:Promise.resolve(),lastAt:0,claims:new Map()};
function claimActor(actor,key){
  const now=Date.now(),held=injectGate.claims.get(actor);
  if(held&&held.key!==key&&now-held.at<ACTOR_CLAIM_TTL_MS)return false;
  injectGate.claims.set(actor,{key,at:now});return true;
}
// Tab reload destroys the old context; without releasing, its claim blocks
// the same actor's fresh context for the whole 180s TTL (blank tab).
function releaseActorClaimByKey(key){
  for(const [actor,held]of injectGate.claims)if(held.key===key)injectGate.claims.delete(actor);
}
function refreshActorClaim(actor,key){
  const held=injectGate.claims.get(actor);
  if(!held||held.key===key)injectGate.claims.set(actor,{key,at:Date.now()});
}
function queueInjection(run){
  const task=injectGate.chain.then(async()=>{
    const wait=Math.max(INJECT_DEFER_MS,injectGate.lastAt+INJECT_GAP_MS-Date.now());
    await new Promise(r=>setTimeout(r,wait));
    injectGate.lastAt=Date.now();
    return run();
  });
  injectGate.chain=task.then(()=>{},()=>{});
  return task;
} // frame trees change on navigation; context/target events invalidate below

const probe=`(() => {
 const W=window,p=W._Ba?._rJ?._O$?.ins,actor=String(p?.actorId||'');
 // Ops classification (lane 13): distinguish hidden-tab throttling, WebGL
 // context loss, socket disconnect panels from a truly hung renderer.
 // All reads are cheap and fail-soft; panel manager global may be absent.
 const ops={visibility:String(document.visibilityState||''),webglLost:W._Sa?.isContxtLst===true,webglRestored:W._Sa?.isCtRstord===true,
   socketOpen:typeof W._v?.ins?.isOpen==='boolean'?W._v.ins.isOpen:null,
   panel675:(()=>{try{return W._j?.ins?.isOpened?.(675)===true;}catch(_){return false;}})(),
   panel676:(()=>{try{return W._j?.ins?.isOpened?.(676)===true;}catch(_){return false;}})()};
 if(!p||!(/^[1-9]\\d{4,24}$/).test(actor))return {ready:false,...ops};
 // The report snapshot and its CDP transfer were removed with the dashboard.
 // The probe only resolves the actor and runtime state needed to inject FULL.
 if(!W._ft||!W._Sa)return {ready:false,actor,loaded:W.__KVPV_LIVE_BUILD||null,reason:'waiting_runtime',...ops};
 if(W.KVPV_V1&&String(W.__KVPV_OWN_ACTOR_ID)!==actor)return {ready:false,actor,reason:'account_changed_open_new_tab',...ops};
 // A halted session (spend watchdog latch, actor_changed halt) is not an
 // account switch: Page.reload cannot clear it (the spend latch survives
 // reload in localStorage), so it must never feed reloadForActor -- that
 // reload-looped the tab every ~70s for the whole 1h TTL. Stay halted and
 // keep probing cheaply; the runtime itself decides when a halt expires.
 if(W.__KVPV_UNIVERSAL_HALTED)return {ready:false,actor,loaded:W.__KVPV_LIVE_BUILD||null,reason:'session_halted',...ops};
 if(p.isDead===true)return {ready:false,actor,loaded:W.__KVPV_LIVE_BUILD||null,reason:'waiting_revive',...ops};
 const types=W._d?._Yct,world=W._C?._Ba?.instance,role=world?.getRole?.(Number(actor))||world?.getRole?.(actor);
 if(!types?._Eet||!types?._Het||!types?._zet||!role?.getComponent?.(types._Eet)||!role.getComponent(types._Het)||!role.getComponent(types._zet))return {ready:false,actor,loaded:W.__KVPV_LIVE_BUILD||null,reason:'waiting_components',...ops};
 const ctl=W.KVPV_DESKTOP_CONTROL?.status?.()||{};
 return {ready:true,actor,hasRuntime:!!W.KVPV_V1,loaded:W.__KVPV_LIVE_BUILD||null,bundleBuild:W.__KVPV_BUNDLE_BUILD||null,runtimeModules:!W.__KVPV_LIVE_BUILD&&Array.isArray(W.__KVPV_RUNTIME_MODULE_SET)?W.__KVPV_RUNTIME_MODULE_SET:null,
   controlReason:String(ctl.reason||''),rejectedProfile:String(ctl.rejectedProfile||''),...ops};
})()`;

// The game lives in a cross-origin iframe. A physical key can land on the
// top document (or be captured by the desktop host) and never reach the game
// frame's window listener. Forward only the mapped codes from the top page to
// child frames; the game frame already owns all gates and native moveTo/cast.
const KEY_BRIDGE=`(() => {
 if(window.__KVPV_KEY_BRIDGE)return;
 window.__KVPV_KEY_BRIDGE=true;
 const codes=['Digit1','Digit2','Digit3','Digit4','Digit5','KeyQ']; // no WSAD movement binding (Abigail, 2026-12-16)
 const held=new Set();
 const send=(type,code)=>{for(const f of document.querySelectorAll('iframe')){
  let u;try{u=new URL(f.src);}catch(_){continue;}
  if(u.protocol!=='https:'||u.hostname!=='play.choingay.vn')continue;
  try{f.contentWindow?.postMessage({__kvpvKey:1,type,code},u.origin);}catch(_){}
 }};
 window.addEventListener('keydown',e=>{
  if(!codes.includes(e.code)||e.repeat||held.has(e.code))return;
  held.add(e.code);send('keydown',e.code);e.preventDefault();
 },true);
 window.addEventListener('keyup',e=>{
  if(!codes.includes(e.code))return;
  held.delete(e.code);send('keyup',e.code);e.preventDefault();
 },true);
 window.addEventListener('blur',()=>{for(const code of held)send('keyup',code);held.clear();},true);
})()`;

// Same-build re-inject: stamp the live build BEFORE re-evaluating FULL on an
// already-installed runtime. A same-build re-inject that throws or returns
// early must not leave __KVPV_LIVE_BUILD unset: that made sync() retry the
// 5 MB bundle every 15 s, wiping Thiên Quan entry backoff and re-calling
// tuVuotStart() every cycle.
// Cross-build hot-swap: do NOT pre-stamp. If the new FULL throws or returns
// early (e.g. dead actor), the old runtime is still the one running; reporting
// the target build here hid the failed swap and left the stale bundle ticking
// beside the new one. Leaving the old stamp makes sync() fall back to the
// bounded reload, which evicts the stale runtime.
function injection(full,build){return `(() => { const before=${probe};if(!before.ready)return before;if(window.KVPV_V1&&String(before.bundleBuild||'')===${JSON.stringify(build)})window.__KVPV_LIVE_BUILD=${JSON.stringify(build)};try{\n${full}\n}catch(e){if(!window.KVPV_V1)throw e;console.warn('[KVPV] same-build re-inject stopped:',String(e?.message||e));return {ready:true,loaded:window.__KVPV_LIVE_BUILD};}if(!window.KVPV_V1)throw Error('FULL did not install');window.__KVPV_LIVE_BUILD=${JSON.stringify(build)};return {ready:true,loaded:window.__KVPV_LIVE_BUILD};})()\n//# sourceURL=KVPV_LIVE_FULL.js`;}

class GameBridge{

  constructor(cdp,log=()=>{}){this.cdp=cdp;this.log=log;this.targets=new Map();this.contexts=new Map();this.attempts=new Map();this.errors=new Map();this.contextActors=new Map();this.inFlight=new Map();
    // Per-context stamp of the last injected profile. Re-sending the same
    // ~27 KB control profile into every frame on every pump was pure CDP and
    // page-main-thread work. The stamp itself is also cached by array identity:
    // stringifying that profile once per pump was needless host work. Topology
    // is cached for TOPOLOGY_TTL_MS so the pump does not re-enumerate targets.
    this.contextInjections=new Map();this.topology=null;this.wakeAt=new Map();this.contextBuilds=new Map();this.buildReloads=new Map();this.attemptFailures=new Map();
    // A tab whose frozen __KVPV_OWN_ACTOR_ID belongs to another actor can never
    // accept a profile or a new bundle. Reload it once instead of leaving the
    // main account permanently idle while the clone tab keeps working. The
    // cooldown is keyed by session + actor + reason, never by execution-context
    // id, because a reload gives the next context a brand-new id.
    this.accountReloads=new Map();
    this.lastControls=null;this.controlsStamp='[]';this.nextProbeAt=new Map();this.probeEpoch='';

    cdp.on('event',m=>{

      const p=m.params||{},sid=m.sessionId;

      if(m.method==='Runtime.executionContextCreated'&&p.context?.auxData?.isDefault===true){const c=p.context;this.contexts.set(sid+'/'+c.id,{...c,sessionId:sid});if(!this.topology||Date.now()-this.topology.at>=5000)this.topology=null;}

      if(m.method==='Runtime.executionContextDestroyed'){if(!this.topology||Date.now()-this.topology.at>=5000)this.topology=null;const key=sid+'/'+p.executionContextId;this.nextProbeAt.delete(key);this.keyBridgeInjected?.delete(key);this.contexts.delete(key);this.contextActors.delete(key);releaseActorClaimByKey(key);this.attempts.delete(key);this.errors.delete(key);this.inFlight.delete(key);this.contextInjections.delete(key);this.contextBuilds.delete(key);}

      if(m.method==='Runtime.executionContextsCleared')for(const [key,c]of this.contexts)if(c.sessionId===sid){this.contexts.delete(key);this.contextActors.delete(key);releaseActorClaimByKey(key);this.attempts.delete(c.uniqueId||key);this.errors.delete(c.uniqueId||key);this.inFlight.delete(key);this.contextInjections.delete(key);this.contextBuilds.delete(key);}

      if(m.method==='Target.detachedFromTarget')this.removeSession(p.sessionId);

    });

  }

  removeSession(sid){this.wakeAt.delete(sid);for(const [id,s]of this.targets)if(s===sid)this.targets.delete(id);for(const [key,c]of this.contexts)if(c.sessionId===sid){this.contexts.delete(key);this.contextActors.delete(key);releaseActorClaimByKey(key);this.attempts.delete(c.uniqueId||key);this.errors.delete(c.uniqueId||key);this.inFlight.delete(key);this.contextInjections.delete(key);this.contextBuilds.delete(key);}}

  async attach(info){const cached=this.targets.get(info.targetId);

    if(cached)return cached; // dead sessions surface on the real command; probing '1' fed the stall watchdog

    const {sessionId}=await this.cdp.send('Target.attachToTarget',{targetId:info.targetId,flatten:true});this.targets.set(info.targetId,sessionId);

    await this.cdp.send('Runtime.enable',{},sessionId);return sessionId;

  }

  /* An unfocused but visible second game tab can be frozen by Edge sleeping
     tabs / occluded-window throttling. These two CDP calls keep the page active
     and the screen marked unlocked without stealing the OS window and without
     spoofing page focus. Both are no-ops on an already active page; unsupported
     domains are ignored. Re-assert at most every 30 s so a later freeze is
     undone. Focus telemetry and focus emulation were removed by request. */
  async keepAwake(sessionId){
    const now=Date.now();if(now-(this.wakeAt.get(sessionId)||0)<30000)return;
    this.wakeAt.set(sessionId,now);
    try{await this.cdp.send('Page.setWebLifecycleState',{state:'active'},sessionId);}catch(_){}
    try{await this.cdp.send('Emulation.setIdleOverride',{isUserActive:true,isScreenUnlocked:true},sessionId);}catch(_){}
  }

  async evaluate(context,expression){const result=await this.cdp.send('Runtime.evaluate',{

    expression,returnByValue:true,awaitPromise:false,...(context.uniqueId?{uniqueContextId:context.uniqueId}:{contextId:context.id})

  },context.sessionId);if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result?.value;}

  // Reload budget: 60s cooldown AND at most 3 reloads per 10 minutes per
  // key. Cooldown alone reload-looped forever when the target build could
  // never load (inject timeout, per-actor payload mismatch).
  reloadAllowed(map,key,now){
    const e=map.get(key);
    if(e&&now-e.at<60000)return false;
    if(e&&now-e.windowAt<600000&&e.count>=3)return false;
    const next=(!e||now-e.windowAt>=600000)?{at:now,count:1,windowAt:now}:{at:now,count:e.count+1,windowAt:e.windowAt};
    if(map.size>64)for(const [stored,v]of map)if(now-(v.windowAt||v)>600000)map.delete(stored);
    map.set(key,next);return true;
  }

  async reloadForActor(context,key,state){
    const now=Date.now(),reason=String(state?.rejectedProfile||'')||String(state?.reason||'');
    // A reload destroys the execution context and the next one gets a new id,
    // so the pump-local `key` is useless as a cooldown identity. Scope the
    // cooldown to the CDP session + actor + reason: a genuine A->B switch gets
    // its own repair, while a mismatch that survives a reload cannot loop.
    const cooldownKey=String(state?.actor||key)+'|'+reason;
    if(!this.reloadAllowed(this.accountReloads,cooldownKey,now))return;
    this.log('RELOAD actor '+String(state?.actor||'')+' '+reason);
    try{await this.cdp.send('Page.reload',{ignoreCache:false},context.sessionId);}
    catch(error){this.log('RELOAD ERROR: '+String(error?.message||error));}
  }

  async scanContext(context,key,payload,desktopControls,stamp=''){

    try{

      const state=await this.evaluate(context,probe);
      if(this.contexts.get(key)!==context)return;
      // Keep advertising the actor for heartbeats even before the runtime is
      // ready, but mark it so dashboard actions cannot target a tab that is
      // still switching actors or waiting for revive.
      const ops={visibility:String(state?.visibility||''),webglLost:state?.webglLost===true,socketOpen:typeof state?.socketOpen==='boolean'?state.socketOpen:null,panel675:state?.panel675===true,panel676:state?.panel676===true};
      if(state?.actor)this.contextActors.set(key,{actor:String(state.actor),ready:state.ready===true,at:Date.now(),...ops});
      else this.contextActors.delete(key);
      if(state?.actor&&state.loaded)this.contextBuilds.set(key,{actor:String(state.actor),build:String(state.loaded),at:Date.now(),...ops});
      else if(!state?.actor)this.contextBuilds.delete(key);
      // WebGL context lost and not restored for 30s: the canvas will not
      // recover by waiting (and the client already alerted). Bounded
      // reload, same budget as build reloads.
      if(state?.webglLost&&!state?.webglRestored){
        if(!this.webglLostSince)this.webglLostSince=new Map();
        const since=this.webglLostSince.get(key)||Date.now();
        this.webglLostSince.set(key,since);
        if(Date.now()-since>=30000&&this.reloadAllowed(this.buildReloads,String(state?.actor||key)+'|webgl_lost',Date.now())){
          this.webglLostSince.delete(key);
          this.log('WEBGL CONTEXT LOST — tự tải lại tab');
          try{await this.cdp.send('Page.reload',{ignoreCache:false},context.sessionId);}catch(_){}
          this.nextProbeAt.set(key,Date.now()+10000);return;
        }
      }else this.webglLostSince?.delete(key);
      // Top/other frames have no game actor; install the one-way key bridge
      // there so physical skill keys reach the game iframe even when the
      // top document owns focus. The game frame itself is never re-injected.
      if(!state?.actor){
        if(!this.keyBridgeInjected||this.keyBridgeInjected.size>64)this.keyBridgeInjected=new Set();
        if(!this.keyBridgeInjected.has(key)){
          try{await this.evaluate(context,KEY_BRIDGE);this.keyBridgeInjected.add(key);}catch(_){}
        }
      }
      // A stale actor lock or an old runtime that still rejects scopeLock can
      // never be repaired by re-sending the profile. One bounded reload lets
      // the page re-lock its identity and take the updated bundle.
      if(state?.reason==='account_changed_open_new_tab'||/^unknown_key:/.test(String(state?.rejectedProfile||''))){
        this.nextProbeAt.set(key,Date.now()+10000);await this.reloadForActor(context,key,state);return;
      }
      // Halted session: no reload, no re-inject; probe slowly until the
      // runtime clears the halt on its own (or the user F5s manually).
      if(state?.reason==='session_halted'){this.nextProbeAt.set(key,Date.now()+15000);return;}
      if(!state?.actor){this.nextProbeAt.set(key,Date.now()+60000);return;} // non-actor frames rarely gain an actor; 10s probing was a permanent burst
      if(!state?.ready){this.nextProbeAt.set(key,Date.now()+5000);return;}
      const runtime=payload?.byActor?.get(String(state.actor))||payload;

      // The exact target bundle already ran in this context (__KVPV_BUNDLE_BUILD
      // is stamped at the top of FULL). A stale/missing __KVPV_LIVE_BUILD must
      // never trigger a same-build re-inject or reload: that wiped Thiên Quan
      // entry backoff and restarted every module every ~16s.
      if(state.ready&&state.hasRuntime&&runtime?.build&&state.bundleBuild===runtime.build){
        if(state.loaded!==runtime.build){
          this.evaluate(context,`window.__KVPV_LIVE_BUILD=${JSON.stringify(runtime.build)};true`).catch(()=>{});
          this.attempts.set(context.uniqueId||key,runtime.build);
          this.contextBuilds.set(key,{actor:String(state.actor),build:String(runtime.build),at:Date.now(),...ops});
        }
        this.nextProbeAt.set(key,Date.now()+10000);return;
      }

      // Approved update delivered a newer build: hot-swap it over the
      // running runtime WITHOUT reloading the tab (Abigail 2026-12-25:
      // "thay đổi code live luôn không cần F5"). The bundle's prepareUpdate
      // stops the old controllers, clears old API timers when the build
      // differs, and module guards are build-stamped with prev-stop, so the
      // new modules replace the old in place and game state survives.
      // One hot attempt per from->to; only a failed swap falls back to the
      // old bounded tab reload. The running bundle stamp (__KVPV_BUNDLE_BUILD)
      // is authoritative: a context whose live stamp was pre-set to the target
      // while an older bundle still ticks (failed earlier swap) is stale too.
      const runningBuild=String(state.bundleBuild||state.loaded||'');
      if(runtime.build&&runningBuild&&runningBuild!==String(runtime.build)){
        this.attempts.delete(context.uniqueId||key);
        const swapKey=String(state.actor||key)+'|'+runningBuild+'->'+String(runtime.build);
        if(!this.hotSwapAttempts)this.hotSwapAttempts=new Map();
        if(this.hotSwapAttempts.get(swapKey)!==runtime.build){
          this.hotSwapAttempts.set(swapKey,runtime.build);
          if(this.hotSwapAttempts.size>64)this.hotSwapAttempts.clear();
          try{
            const result=await queueInjection(async()=>{
              if(this.contexts.get(key)!==context)return null;
              refreshActorClaim(String(state.actor),key);
              return this.evaluate(context,injection(runtime.full,runtime.build));
            });
            if(result?.loaded===runtime.build){
              this.attempts.set(context.uniqueId||key,runtime.build);
              this.contextBuilds.set(key,{actor:String(state.actor),build:String(runtime.build),at:Date.now()});
              this.log('HOT SWAP '+runningBuild+' → '+String(runtime.build)+' actor '+state.actor+' (không F5)');
              this.nextProbeAt.set(key,Date.now()+2000);return;
            }
            this.log('HOT SWAP NOT READY '+runningBuild+' → '+String(runtime.build)+' (fallback reload)');
          }catch(error){
            this.log('HOT SWAP ERROR '+String(error?.message||error).slice(0,200)+' (fallback reload)');
          }
        }
        const now=Date.now();
        if(this.reloadAllowed(this.buildReloads,swapKey,now)){
          this.log('BUILD UPDATE '+runningBuild+' → '+String(runtime.build)+' (tự tải lại tab để nạp bản mới)');
          try{await this.cdp.send('Page.reload',{ignoreCache:false},context.sessionId);}
          catch(error){this.log('BUILD UPDATE RELOAD ERROR: '+String(error?.message||error));}
        }
        this.nextProbeAt.set(key,Date.now()+10000);return;
      }

      // Include the loaded build: a fresh bundle reinstalls the control API,
      // so the profile must be pushed again even if the profile itself is
      // unchanged. A new execution context has no stamp and always receives it.
      const injectStamp=stamp+'|'+String(state.loaded||'')+'|'+(state.hasRuntime?1:0);
      // Skip the 27KB profile push when there is no runtime to receive it
      // or a fresh inject is about to replace it (stamp changes after load
      // and the real push happens then). It was a pure no-op evaluate.
      if(state.hasRuntime&&state.loaded===runtime.build&&this.contextInjections.get(key)!==injectStamp){
        if(Array.isArray(desktopControls)&&desktopControls.length<=8&&desktopControls.length)await this.evaluate(context,
          'window.KVPV_DESKTOP_CONTROL?.receive?.('+JSON.stringify(desktopControls)+')');

        this.contextInjections.set(key,injectStamp);
      }

      const attemptKey=context.uniqueId||key;
      // Loaded check FIRST: after a successful load the probe stops
      // returning the module set, so checking runtimeModules first trapped
      // the context forever and the actor claim was never refreshed.
      if(state.loaded===runtime.build&&(!state.bundleBuild||state.bundleBuild===runtime.build)){refreshActorClaim(String(state.actor),key);this.nextProbeAt.set(key,Date.now()+10000);if(this.attempts.get(attemptKey)!==runtime.build){this.attempts.set(attemptKey,runtime.build);this.log('READY '+runtime.build+' actor '+state.actor);}return;}
      if(state.hasRuntime&&!Array.isArray(state.runtimeModules)){this.nextProbeAt.set(key,Date.now()+10000);return;}
      // Module-set mismatch with nothing loaded = partial/stale runtime:
      // fall through and inject (prepareUpdate stops the old controllers)
      // instead of returning forever. Loaded-but-different already took
      // the bounded reload path above.
      const failedAt=Number(this.attemptFailures.get(attemptKey+'|'+runtime.build)||0);
      if(Date.now()-failedAt<15000){this.nextProbeAt.set(key,Date.now()+15000);return;}
      if(this.attempts.get(attemptKey)===runtime.build){this.nextProbeAt.set(key,Date.now()+10000);return;}

      // Duplicate same-actor tab: another context already claimed this
      // actor (running or injecting). Never send FULL here; background
      // dedupe detaches the extra tab. Claim check+set is synchronous.
      if(!claimActor(String(state.actor),key)){
        this.nextProbeAt.set(key,Date.now()+10000);
        if(this.errors.get(attemptKey)!=='duplicate_actor_skip'){this.errors.set(attemptKey,'duplicate_actor_skip');this.log('DUPLICATE actor '+state.actor+' — tab trùng, không nạp FULL');}
        return;
      }
      this.attempts.set(attemptKey,runtime.build);
      const result=await queueInjection(async()=>{
        if(this.contexts.get(key)!==context)return null; // tab/context died while queued
        refreshActorClaim(String(state.actor),key);
        return this.evaluate(context,injection(runtime.full,runtime.build));
      });
      if(result===null){this.attempts.delete(attemptKey);return;}
      if(result?.loaded===runtime.build){
        this.attempts.set(attemptKey,runtime.build);
        this.attemptFailures.delete(attemptKey+'|'+runtime.build);
        this.contextBuilds.set(key,{actor:String(state.actor),build:String(runtime.build),at:Date.now()});
        this.log('LOADED '+runtime.build+' actor '+state.actor);
      }else{
        this.attempts.delete(attemptKey);
        this.attemptFailures.set(attemptKey+'|'+runtime.build,Date.now());
        this.log('LOAD NOT READY '+runtime.build+' actor '+state.actor+' (thử lại sau 15s)');
      }

    }catch(e){const attemptKey=context.uniqueId||key,message=String(e.message||e).slice(0,350);

      if(/uniqueContextId not found|Cannot find context|Execution context was destroyed|Target closed|Session with given id not found/i.test(message)){this.attempts.delete(attemptKey);this.removeSession(context.sessionId);this.topology=null;return;}
      // Inject/probe timeout: clear the attempt or the context can never
      // retry in this session (attempts===build return loop).
      this.attempts.delete(attemptKey);
      this.nextProbeAt.set(key,Date.now()+15000);
      this.attemptFailures.set(attemptKey+'|'+String(payload?.build||''),Date.now());

      if(this.errors.get(attemptKey)!==message){this.errors.set(attemptKey,message);this.log('FRAME ERROR: '+message);}}

  }

  /* Per-tab visibility: which build each actor context is actually running. */
  statusBuilds(){
    const now=Date.now(),out=[],seen=new Set();
    for(const [,record]of this.contextBuilds){
      if(now-record.at>heartbeatLeaseMs)continue;
      const id=record.actor+'|'+record.build;
      if(seen.has(id))continue;
      // Ops fields only when abnormal, so the normal shape stays {actor,build}.
      const ops={};
      if(record.visibility==='hidden')ops.visibility='hidden';
      if(record.webglLost===true)ops.webglLost=true;
      if(record.socketOpen===false)ops.socketOpen=false;
      if(record.panel675===true)ops.panel675=true;
      if(record.panel676===true)ops.panel676=true;
      seen.add(id);out.push({actor:record.actor,build:record.build,...ops});
    }
    return out;
  }

  async truTienAction(action){

    if(!['status','start','stop'].includes(action))throw Error('Invalid Tru Tien action');
    const now=Date.now(),candidates=[];
    for(const [key,record]of this.contextActors){
      const context=this.contexts.get(key);
      if(!context||record?.ready!==true||typeof record?.actor!=='string'||!/^[1-9]\d{4,24}$/.test(record.actor)||
        !Number.isFinite(record.at)||record.at>now||now-record.at>heartbeatLeaseMs)continue;
      candidates.push({context,actor:record.actor});
    }
    if(!candidates.length)throw Error('Chưa nhận diện nhân vật trong tab game; hãy đợi đồng bộ rồi thử lại.');
    const actors=new Set(candidates.map(candidate=>candidate.actor));
    if(actors.size!==1)throw Error('Tab có nhiều nhân vật đang hoạt động; không thể chọn PK Tru Tiên an toàn.');
    const actor=candidates[0].actor,actionText=JSON.stringify(action),actorText=JSON.stringify(actor);
    const expression=`(()=>{const action=${actionText},expected=${actorText};let api=window.KVPV_TRUTIEN_PVP;if(!api&&action==='start'){const install=window.__KVPV_CONTROL_INSTALLERS?.['76-trutien-pvp.js'];if(typeof install==='function')install();api=window.KVPV_TRUTIEN_PVP;}if(!api||typeof api.status!=='function')return action==='start'?{available:false,reason:'module_api_unavailable'}:{available:true,actor:expected,enabled:false,reason:'not_initialized',selectedPlayer:false,targetId:''};const summary=()=>{const s=api.status();return {available:true,actor:String(s?.actor??''),enabled:s?.enabled===true,reason:String(s?.reason??''),selectedPlayer:s?.selectedPlayer===true,targetId:String(s?.targetId??'')}};let state=summary();if(state.actor!==expected)return state;if(action==='start'&&state.enabled!==true){if(typeof api.start!=='function')throw Error('Tru Tien start API unavailable');api.start({autoDodge:false,companions:false});state=summary();}else if(action==='stop'&&state.enabled===true){if(typeof api.stop!=='function')throw Error('Tru Tien stop API unavailable');api.stop('dashboard_stop');state=summary();}return state;})()`;
    let lastStatus=null,lastError=null;
    for(const candidate of candidates){
      try{
        const state=await this.evaluate(candidate.context,expression);
        if(!state?.available){lastError=Error('Tru Tiên API chưa được nạp trong context đã nhận diện.');continue;}
        if(String(state.actor)!==actor){lastError=Error('Actor của module Tru Tiên không khớp nhân vật hiện tại.');continue;}
        lastStatus=state;
        if(action!=='stop'&&state.enabled===true)return state;
      }catch(error){lastError=error;}
    }
    if(lastStatus)return lastStatus;
    if(lastError)throw lastError;
    throw Error('Module Tru Tiên chưa sẵn sàng trong tab game; hãy đồng bộ lại tab.');

  }

  async moduleMonitor(){
    // Popup polling must not re-run the heavy in-page status sweep (every
    // module status() + context()) on every poll, in every tab at once.
    // Freeze guard (2026-12-18): cache failures too and share one
    // in-flight sweep; a hanging tab used to re-sweep on every poll.
    if(this.monitorCache&&Date.now()-this.monitorCache.at<10000)return this.monitorCache.data;
    if(this.monitorInFlight)return this.monitorInFlight;
    this.monitorInFlight=this.moduleMonitorSweep().finally(()=>{this.monitorInFlight=null;});
    return this.monitorInFlight;
  }

  async moduleMonitorSweep(){
    const now=Date.now(),candidates=[];
    for(const [key,record]of this.contextActors){
      const context=this.contexts.get(key);
      if(!context||record?.ready!==true||typeof record?.actor!=='string'||!/^[1-9]\d{4,24}$/.test(record.actor)||
        !Number.isFinite(record.at)||record.at>now||now-record.at>heartbeatLeaseMs)continue;
      candidates.push({context,actor:record.actor});
    }
    if(!candidates.length){this.monitorCache={at:Date.now(),data:null};return null;}
    const expression=`(()=>{const W=window,s=fn=>{try{return fn();}catch(_){return null;}};const actorObj=s(()=>W._Ba?._rJ?._O$?.ins);const actor=String(actorObj?.actorId??'');const name=String(actorObj?.name??actorObj?.roleName??'');const scope=s(()=>W.KVPV_FAR_SCOPE?.status?.())||{};const tqFocus=s(()=>W.KVPV_TQ_FOCUS?.status?.())||{};const tq=s(()=>W.KVPV_TQ_AUTO_CONTROL?.status?.())||{};const th=s(()=>W.KVPV_SKILL_PACKAGE_PLAYER?.statusLite?.()??W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false))||{};const daily=s(()=>W.KVPV_DAILY?.quickState?.())||{};const beast=s(()=>W.KVPV_BEAST_ISLAND?.status?.())||{};const summon=s(()=>W.KVPV_SUMMON_BOSS?.status?.())||{};const rune=s(()=>W.KVPV_RUNE_BOSS?.status?.())||{};const ll=s(()=>W.KVPV_LINHLUNG_TH?.status?.())||{};const rd=s(()=>W.KVPV_RED_DOT_MODULE?.statusLite?.()??W.KVPV_RED_DOT_MODULE?.status?.())||{};const pa=s(()=>W.KVPV_PARALLEL_ACTIONS?.status?.())||{};const eight=s(()=>W.KVPV_EIGHT_FLOOR?.status?.())||{};const dstRaw=s(()=>W.KVPV_EVENING_STATUS?.())||null;const dst=dstRaw||{};const qg=s(()=>W.KVPV_QUEST_GOALS?.status?.())||{};const csbRaw=s(()=>W.KVPV_CAST_STALL_BOT?.status?.())||null;const csb=csbRaw||{};const comp=s(()=>W.KVPV_COMPANION_COMBAT?.statusLite?.()??W.KVPV_COMPANION_COMBAT?.status?.(false))||{};const rk=s(()=>W.KVPV_RANGE_KEEP310?.status?.())||{};const bm=s(()=>W.KVPV_BOT_MANAGER?.status?.())||null;const perf=s(()=>W.KVPV_FREEZE_HEAL?.status?.())||null;const gov=W.__KVPV_PERF_GOVERNOR||null;const timers=s(()=>W.KVPV_V1?.timers?.status?.())||null;const tierOf=f=>{const t=s(()=>W.KVPV_BOT_MANAGER?.tierOf?.(f));return t===1||t===2||t===3?t:null;};const fmtBlocked=bb=>{if(!bb||typeof bb!=='object')return bb?String(bb):'';const top=Object.entries(bb).filter(([,n])=>Number(n)>0).sort((a,b)=>Number(b[1])-Number(a[1]))[0];return top?top[0]+'×'+Number(top[1]):'';};const rawCtx=s(()=>W.KVPV_CONTEXT_BRAIN?.context?.())||null;const ctx=rawCtx?{line:String(rawCtx.line||''),signature:String(rawCtx.signature||''),quality:rawCtx.quality||null,map:rawCtx.map||null,activity:rawCtx.activity||null,missing:Array.isArray(rawCtx.missing)?rawCtx.missing:[],heartbeat:rawCtx.heartbeat||null,build:rawCtx.build||null}:null;return {actor,name,perf:(perf||gov||timers)?{level:gov?.level??perf?.perf?.level??0,scanFloorMs:gov?.scanFloorMs??perf?.perf?.scanFloorMs??0,probeDriftEmaMs:Number.isFinite(perf?.perf?.probeDriftEmaMs)?perf.perf.probeDriftEmaMs:Number.isFinite(gov?.probeDriftEmaMs)?gov.probeDriftEmaMs:null,classification:perf?.classification||null,intervals:timers?.intervals??null,coalescedSkips:timers?.coalescedSkips??null,scheduler:(()=>{const sch=timers?.scheduler;if(!sch||typeof sch!=='object')return null;const n=v=>Number.isFinite(v)&&v>=0?Math.round(v*10)/10:null;return {enabled:sch.enabled===true?true:sch.enabled===false?false:null,tickP50Ms:n(sch.tickP50Ms??sch.tickMs?.p50),tickP95Ms:n(sch.tickP95Ms??sch.tickMs?.p95),deferred:n(sch.deferred??timers.deferred),coalescedSkips:n(sch.coalescedSkips??timers.coalescedSkips),overBudget:n(sch.overBudget??timers.overBudget),bands:Array.isArray(sch.bands)?sch.bands.slice(0,8):sch.bands&&typeof sch.bands==='object'?Object.fromEntries(Object.entries(sch.bands).slice(0,8)):null};})()}:null,scheduler:(()=>{const sch=timers?.scheduler;if(!sch||typeof sch!=='object')return null;const n=v=>Number.isFinite(v)&&v>=0?Math.round(v*10)/10:null;return {enabled:sch.enabled===true?true:sch.enabled===false?false:null,tickP50Ms:n(sch.tickP50Ms??sch.tickMs?.p50),tickP95Ms:n(sch.tickP95Ms??sch.tickMs?.p95),deferred:n(sch.deferred??timers.deferred),coalescedSkips:n(sch.coalescedSkips??timers.coalescedSkips),overBudget:n(sch.overBudget??timers.overBudget),bands:Array.isArray(sch.bands)?sch.bands.slice(0,8):sch.bands&&typeof sch.bands==='object'?Object.fromEntries(Object.entries(sch.bands).slice(0,8)):null};})(),buildId:String(W.KVPV_V1?.build?.id||W.KVPV_V1?.buildId||(typeof W.KVPV_V1?.build==='string'?W.KVPV_V1.build:'')).slice(0,12),priority:bm?{tiers:bm.tiers||null,leases:bm.leases||{}}:null,noTouchLabel:'Thần Binh · Thời Trang · Linh Dực · Linh Tí · Phi Phong · bồi dưỡng Linh Thú · bồi dưỡng Ngự Thú',map:scope.kind?String(scope.kind)+(scope.current?' #'+scope.current:''):'? (scope_unknown)',ctx,nightTqOnly:tqFocus.nightWindow===true,modules:[{k:'Thiên Quan',tier:tierOf('11-auto-tianquan.js'),on:tq.requested===true||tq.running===true||tq.enabled===true,r:String(tq.autoVuot?.lastReason||tq.reason||'')},{k:'Skill package · Nhân vật',g:'KVPV_SKILL_PACKAGE_PLAYER',tier:tierOf('08-range-evidence.js'),alwaysOn:true,on:true,r:String(th.castBlock||th.lastReason||th.reason||fmtBlocked(th.blockedBy)||'chủ cast')},{k:'Skill package · Companion',g:'KVPV_COMPANION_COMBAT',tier:tierOf('50-companion-combat.js'),alwaysOn:true,on:true,r:String(comp.reason||'chủ cast companion')},{k:'Giữ vòng 305',g:'KVPV_RANGE_KEEP310',tier:tierOf('09-range-keeper310.js'),on:rk.enabled===true,r:String(rk.reason||'')},{k:'Daily (05-17h)',tier:tierOf('03-daily-core.js'),on:daily.running===true||daily.owner==='red-dot'||daily.stoppedReason==='red-dot-only',r:String(daily.job||daily.reason||'')},{k:'Thần Thú Đảo',tier:tierOf('23-beast-island.js'),on:beast.enabled===true,r:String(beast.reason||beast.phase||'')},{k:'Boss Triệu Hồi',tier:tierOf('24-summon-boss.js'),on:summon.enabled===true,r:String(summon.reason||'')},{k:'Boss Phù Văn',tier:tierOf('25-rune-boss.js'),on:rune.enabled===true,r:String(rune.reason||'')},{k:'Linh Lung',tier:tierOf('17-linh-lung-th.js'),on:ll.enabled===true,r:String(ll.reason||'')},{k:'Chấm Đỏ',tier:tierOf('01-red-dot-module.js'),on:rd.enabled===true,r:String(rd.reason||'')},{k:'Parallel actions',tier:tierOf('01-parallel-actions.js'),on:pa.enabled===true,r:String(pa.reason||'')},{k:'Mục tiêu NV',tier:tierOf('29-quest-goals.js'),on:qg.enabled===true,r:String(qg.reason||'')},{k:'Thiên Thể 8 Tầng',tier:tierOf('14-eight-floor.js'),on:eight.enabled===true,r:String(eight.reason||eight.phase||'')},{k:'Tu La/Hồng Hoang',tier:tierOf('03-daily-core.js'),on:Boolean(dstRaw),r:dstRaw?[dst.tuLa?.reason,dst.hongHoang?.reason].filter(Boolean).join('/'):'chưa nạp evening status'},{k:'Cast Stall Bot',tier:tierOf('32-combat-stall.js'),on:Boolean(csbRaw),r:csbRaw?'recover:'+(csb.recoveries??0):'chưa nạp'}]};})()`;
    const results=await Promise.all(candidates.map(async candidate=>{
      try{return await this.evaluate(candidate.context,expression);}catch(_){return null;}
    }));
    const data=results.find(r=>r&&r.actor);
    if(data){this.monitorCache={at:Date.now(),data};return data;}
    this.monitorCache={at:Date.now(),data:null};return null;
  }

  async sync(payload,desktopControls=[]){

    const startedAt=Date.now();
    if(!this.topology||startedAt-this.topology.at>=TOPOLOGY_TTL_MS){
      let targetInfos=[];
      try{({targetInfos}=await this.cdp.send('Target.getTargets'));}
      catch(error){
        const message=String(error?.message||error||'unknown');
        this.log('TARGETS ERROR: '+message.slice(0,300));
        this.topology=null;
        return {pages:0,contexts:this.contexts.size,heartbeats:[]};
      }
      targetInfos=Array.isArray(targetInfos)?targetInfos:[];
      const live=new Set(targetInfos.map(t=>t.targetId));

      for(const [id,sid]of this.targets)if(!live.has(id))this.removeSession(sid);

      const allowed=new Set(),pages=targetInfos.filter(t=>t.type==='page'&&gameURL(t.url));

      for(const page of pages){try{const sid=await this.attach(page);void this.keepAwake(sid);const tree=await this.cdp.send('Page.getFrameTree',{},sid);frameIds(tree.frameTree,allowed);}catch(_){}}

      const authorizedTargets=new Set(pages.map(t=>t.targetId));let expanded=true;

      while(expanded){expanded=false;

        for(const target of targetInfos)if(target.type==='iframe'&&!authorizedTargets.has(target.targetId)&&

          (allowed.has(target.targetId)||allowed.has(target.parentFrameId)||authorizedTargets.has(target.parentId))){

          authorizedTargets.add(target.targetId);allowed.add(target.targetId);expanded=true;

          try{const sid=await this.attach(target);const tree=await this.cdp.send('Page.getFrameTree',{},sid);frameIds(tree.frameTree,allowed);}catch(_){}

        }

      }
      this.topology={at:Date.now(),pages,allowed};
    }

    const pages=this.topology.pages,allowed=this.topology.allowed;
    // background.js replaces the array only when the host emits a new profile.
    // Reuse the serialized stamp until that happens instead of stringifying
    // the whole control document on every tab/pump.
    if(desktopControls!==this.lastControls){this.lastControls=desktopControls;this.controlsStamp=JSON.stringify(desktopControls??[]);}
    const stamp=this.controlsStamp;
    // Known-good contexts probe every 10s instead of every 2s pump; a new
    // build or profile stamp changes the epoch and forces an immediate probe,
    // so update/profile latency is unchanged. Heartbeat lease is 120s.
    const epoch=String(payload?.build||'')+'|'+stamp;
    if(epoch!==this.probeEpoch){this.probeEpoch=epoch;
      for(const key of [...this.nextProbeAt.keys()])if(this.contextActors.has(key)||this.contextBuilds.has(key))this.nextProbeAt.delete(key);}
    const activeContexts=new Set();

    // Actor-known contexts first, at most 2 scans in flight per tab:
    // probing every frame context in parallel stacked evaluates into a
    // renderer that was already parsing FULL.
    const ordered=[...this.contexts.values()]
      .filter(c=>allowed.has(c.auxData?.frameId))
      .sort((a,b)=>(this.contextActors.has(b.sessionId+'/'+b.id)?1:0)-(this.contextActors.has(a.sessionId+'/'+a.id)?1:0));
    for(const context of ordered){
      const key=context.sessionId+'/'+context.id;
      activeContexts.add(key);
      if(Date.now()<(this.nextProbeAt.get(key)||0))continue;
      if(this.inFlight.has(key))continue;
      const task=this.scanContext(context,key,payload,desktopControls,stamp);
      this.inFlight.set(key,task);
      const clear=()=>{if(this.inFlight.get(key)===task)this.inFlight.delete(key);};
      task.then(clear,clear);
    }

    const now=Date.now(),heartbeats=new Set();
    for(const [key,record]of this.contextActors){
      if(!activeContexts.has(key)||now-record.at>heartbeatLeaseMs){this.contextActors.delete(key);continue;}
      heartbeats.add(record.actor);
    }

    for(const [key,context]of this.contexts)if(!activeContexts.has(key)){this.contextActors.delete(key);this.attempts.delete(context.uniqueId||key);this.errors.delete(context.uniqueId||key);}

    // Await the scans: fire-and-forget made the background in-flight gate
    // and stall watchdog blind (sync returned while inject still ran).
    // Background bounds its wait with a race; the real task settling is
    // what clears its per-tab in-flight mark.
    await Promise.allSettled([...this.inFlight.values()]);

    return {pages:pages.length,contexts:this.contexts.size,heartbeats:[...heartbeats]};

  }

}

module.exports={CDP,GameBridge,gameURL,gameTabCandidates,frameIds,probe,injection};
