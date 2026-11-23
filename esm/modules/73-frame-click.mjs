/* ===== KVPV SRC =====
 * Click nền màn hình rồi click dưới chân boss theo thao tác đã verify live.
 * Opt-in, chỉ khi có actor hợp lệ + target boss/quái còn sống. Không đổi RPC,
 * không click UI, không click khi đang dùng tay/sự kiện ưu tiên.
 */
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
function __captureESMMethod(receiver,key,kind){
  let owner=receiver;
  while(owner!==null&&(typeof owner==="object"||typeof owner==="function")&&!Object.prototype.hasOwnProperty.call(owner,key))owner=Object.getPrototypeOf(owner);
  if(owner===null)return undefined;
  const descriptor=Object.getOwnPropertyDescriptor(owner,key);
  return kind==="get"?descriptor.get:kind==="set"?descriptor.set:descriptor.value;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
export {__esmLocal0 as local_anonymous_1_1_0};
export {__esmLocal1 as local_stop_1};
export {__esmLocal2 as local_status_2};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  'use strict';
  const w=window;
  w.KVPV_FRAME_CLICK?.stop?.('reload');
  const actor=String(w.__KVPV_OWN_ACTOR_ID??'');
  const C={enabled:false,intervalMs:1000,firstButton:'left',secondButton:'left',
    firstPoint:{x:0.5,y:0.5},feetDy:null,maxEventsPerTick:2};
  const S={enabled:false,timer:null,clicks:0,skipped:0,sequences:0,lastAt:0,lastPoint:null,
    lastBoss:null,detection:null,focusPrimed:0,lastFocusAction:'',reason:'off',error:'',events:[]};
  const allowedButtons=new Set(['left','right']);
  const BUTTON={left:{button:0,buttons:1,type:'click'},right:{button:2,buttons:2,type:'contextmenu'}};

  function own(){
    return !!actor&&actor===String(w._Ba?._rJ?._O$?.ins?.actorId??'')&&
      w._Ba?._rJ?._O$?.ins?.isDead!==true&&w.__KVPV_UNIVERSAL_HALTED!==true;
  }
  function gated(){
    if(w.KVPV_ENTRY_POLICY?.manual===true)return 'manual_policy';
    if(Number(w.__KVPV_USER_UI_UNTIL??0)>Date.now())return 'user_ui';
    if(w.KVPV_EVENT_PRIORITY?.hold?.()===true)return 'event_priority';
    return null;
  }
  function hiddenGate(){
    if(w.document?.hidden===true||w.Laya?.stage?._isVisibility===false)return 'document_hidden';
    return null;
  }
  // Laya Stage sets _isFocused from window focus/blur OR postMessage({type:'focus'|'blur'}).
  // Synthetic clicks can be ignored when the stage thinks it lost focus, so prime
  // the same public signals before sending them. No native focus theft intended.
  function primeFocus(){
    const stage=w.Laya?.stage;
    let action='already_focused';
    if(stage?._isFocused===false||w.document?.hasFocus?.()===false){
      try{
        if(typeof w.Event==='function')w.dispatchEvent(new w.Event('focus'));
        else if(typeof w.dispatchEvent==='function')w.dispatchEvent({type:'focus'});
        action='focus_event';
      }catch(_){}
      try{
        if(typeof w.postMessage==='function'){w.postMessage({type:'focus'},'*');action=action==='focus_event'?'focus_event_and_message':'focus_message';}
      }catch(_){}
      // Final in-page fallback when neither signal was observed by this stage.
      if(stage&&stage._isFocused===false){stage._isFocused=true;action+='+stage_flag';}
      S.focusPrimed++;S.lastFocusAction=action;
    }
    return stage?._isFocused!==false;
  }
  function target(){
    const role=w._C?._Ba?.instance?.getRole?.(Number(actor));
    const combat=role?.getComponent?.(w._d?._Yct?._Het);
    const t=combat?.target;
    if(!t)return null;
    const type=Number(t.property?.get?.('type'));
    if(type!==0&&type!==1)return null;
    const hp=t.property?.get?.('hp');
    if(Array.isArray(hp)&&Number(hp[0])<=0)return null;
    return {role,combat,target:t,type};
  }
  function canvas(){
    const stage=w.Laya?.stage;
    const node=stage?.canvas??w.document?.querySelector?.('canvas');
    if(!node||typeof node.getBoundingClientRect!=='function'||node.isConnected===false)return null;
    const r=node.getBoundingClientRect();
    if(!(r?.width>0&&r?.height>0))return null;
    const sw=Number(stage?.width)||Number(node.width)||r.width;
    const sh=Number(stage?.height)||Number(node.height)||r.height;
    if(!(sw>0&&sh>0))return null;
    return {node,rect:r,sw,sh};
  }
  function visible(c,point){
    if(!(point.x>=0&&point.y>=0&&point.x<w.innerWidth&&point.y<w.innerHeight))return false;
    return w.document?.elementFromPoint?.(point.x,point.y)===c.node;
  }
  function toCanvasPoint(c,x,y){
    return {x:c.rect.left+x*c.rect.width/c.sw,y:c.rect.top+y*c.rect.height/c.sh};
  }
  function firstPoint(c){
    const p=C.firstPoint||{x:0.5,y:0.5};
    const x=Number(p.x),y=Number(p.y);
    if(!Number.isFinite(x)||!Number.isFinite(y))return null;
    const stageX=x>=0&&x<=1?x*c.sw:x,stageY=y>=0&&y<=1?y*c.sh:y;
    return toCanvasPoint(c,stageX,stageY);
  }
  function localPointForFeet(avatar){
    // Client avatars expose hitArea = Rectangle(-100+pivotX, -300+pivotY, 200, 300).
    // Its bottom-centre local point is (pivotX, pivotY), which localToGlobal maps
    // to the sprite origin — the ground/feet anchor the game itself uses.
    const rect=avatar?.hitArea;
    if(rect&&Number.isFinite(Number(rect.x))&&Number.isFinite(Number(rect.y))&&
       Number.isFinite(Number(rect.width))&&Number.isFinite(Number(rect.height))&&
       Number(rect.width)>0&&Number(rect.height)>0){
      return {x:Number(rect.x)+Number(rect.width)/2,y:Number(rect.y)+Number(rect.height),layer:'avatar_hit_area'};
    }
    const px=Number(avatar?.pivotX),py=Number(avatar?.pivotY);
    if(Number.isFinite(px)&&Number.isFinite(py))return {x:px,y:py,layer:'avatar_pivot'};
    const height=Number(avatar?.height)||0;
    const dy=C.feetDy===null?(height>0?Math.min(height/2,48):24):Number(C.feetDy);
    if(Number.isFinite(dy))return {x:0,y:dy,layer:'feet_dy_fallback'};
    return null;
  }
  function bossFeetPoint(c,avatar){
    const L=w.Laya;
    if(!L?.Point||typeof avatar?.localToGlobal!=='function')return null;
    const local=localPointForFeet(avatar);
    if(!local)return null;
    let global;
    try{global=avatar.localToGlobal(new L.Point(local.x,local.y));}catch(_){return null;}
    if(!Number.isFinite(Number(global?.x))||!Number.isFinite(Number(global?.y)))return null;
    const point=toCanvasPoint(c,Number(global.x),Number(global.y));
    S.detection={...point,layer:local.layer,local:{x:local.x,y:local.y},
      stage:{x:Number(global.x),y:Number(global.y)}};
    return point;
  }
  function fire(node,point,key){
    const spec=BUTTON[key];
    if(!spec||typeof w.MouseEvent!=='function')return false;
    const common={bubbles:true,cancelable:true,clientX:point.x,clientY:point.y,
      screenX:point.x,screenY:point.y,button:spec.button,buttons:spec.buttons,view:w};
    node.dispatchEvent(new w.MouseEvent('mousemove',{...common,button:0,buttons:0}));
    if(spec.type==='contextmenu')node.dispatchEvent(new w.MouseEvent('contextmenu',common));
    node.dispatchEvent(new w.MouseEvent('mousedown',common));
    node.dispatchEvent(new w.MouseEvent('mouseup',{...common,buttons:0}));
    node.dispatchEvent(new w.MouseEvent('click',{...common,button:spec.button,buttons:0}));
    return true;
  }
  function sync(){
    if(!S.enabled||!own()){S.reason=S.enabled?'actor_or_halted':'off';return status();}
    const gate=gated()??hiddenGate();if(gate){S.skipped++;S.reason=gate;return status();}
    const now=Date.now();
    if(now-S.lastAt<C.intervalMs){S.reason='interval_wait';return status();}
    const found=target();
    if(!found){S.reason='waiting_boss_target';return status();}
    const c=canvas();
    if(!c){S.reason='waiting_canvas';return status();}
    const a=firstPoint(c),b=bossFeetPoint(c,found.target?.property?.get?.('avatar')??found.combat?._Qrt);
    if(!a||!b||!visible(c,a)||!visible(c,b)){S.reason='screen_point_blocked';return status();}
    if(!allowedButtons.has(C.firstButton)||!allowedButtons.has(C.secondButton)){
      S.reason='invalid_button';return status();
    }
    if(!primeFocus()){S.reason='stage_blurred';return status();}
    const firstOK=fire(c.node,a,C.firstButton),secondOK=fire(c.node,b,C.secondButton);
    if(!firstOK||!secondOK){S.reason='mouse_event_unavailable';return status();}
    S.clicks+=2;S.sequences++;S.lastAt=now;S.lastPoint=b;
    S.lastBoss=String(found.target?.id??'');S.reason='clicks_sent';
    S.events.push({at:now,sequence:S.sequences,first:{...a,button:C.firstButton},second:{...b,button:C.secondButton}});
    if(S.events.length>8)S.events.shift();
    return status();
  }
  function configure(config={}){
    if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Click config must be an object');
    if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('enabled must be boolean');
    if(config.intervalMs!==undefined&&(!Number.isSafeInteger(config.intervalMs)||config.intervalMs<200||config.intervalMs>60000))
      throw Error('intervalMs must be 200..60000');
    for(const key of ['firstButton','secondButton'])if(config[key]!==undefined&&!allowedButtons.has(config[key]))
      throw Error(key+' must be left or right');
    if(config.firstPoint!==undefined){
      const p=config.firstPoint;
      if(!p||typeof p!=='object'||!Number.isFinite(Number(p.x))||!Number.isFinite(Number(p.y)))throw Error('firstPoint requires x/y');
      C.firstPoint={x:Number(p.x),y:Number(p.y)};
    }
    if(config.feetDy!==undefined&&!Number.isFinite(Number(config.feetDy)))throw Error('feetDy must be finite');
    if(config.feetDy!==undefined)C.feetDy=Number(config.feetDy);
    if(config.intervalMs!==undefined)C.intervalMs=config.intervalMs;
    if(config.firstButton!==undefined)C.firstButton=config.firstButton;
    if(config.secondButton!==undefined)C.secondButton=config.secondButton;
    if(config.enabled!==undefined)S.enabled=config.enabled;
    if(S.enabled)start();else stop('configured_off');
    return status();
  }
  function start(){
    S.enabled=true;S.lastAt=0;S.reason='armed';
    const schedule=w.KVPV_V1?.timers?.setInterval??w.setInterval;
    if(S.timer==null&&typeof schedule==='function')S.timer=schedule(sync,C.intervalMs);
    return status();
  }
  const status=__captureESMFunction((__esmLocal2=(()=>({enabled:S.enabled,actor,
    intervalMs:C.intervalMs,firstButton:C.firstButton,secondButton:C.secondButton,
    firstPoint:{...C.firstPoint},feetDy:C.feetDy,clicks:S.clicks,sequences:S.sequences,
    skipped:S.skipped,lastAt:S.lastAt,lastPoint:S.lastPoint?{...S.lastPoint}:null,
    lastBoss:S.lastBoss,detection:S.detection?{...S.detection}:null,
    focusPrimed:S.focusPrimed,lastFocusAction:S.lastFocusAction,
    stageFocused:w.Laya?.stage?._isFocused??null,reason:S.reason,error:S.error,
    events:S.events.slice(-8),trusted:false,
    note:'Opt-in synthetic canvas clicks. Not browser-trusted; no RPC, purchase, cooldown or coordinate is modified.'}))),"status");
  function stop(reason='stopped'){
    S.enabled=false;S.reason=reason;
    const clear=w.KVPV_V1?.timers?.clearInterval??w.clearInterval;
    if(S.timer!=null&&typeof clear==='function')clear(S.timer);
    S.timer=null;
    return status();
  }
  __esmLocal1=stop;
  w.KVPV_FRAME_CLICK=Object.freeze({start,sync,stop,configure,status});
})),""))();

}
export {getKVPV_FRAME_CLICK} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_FRAME_CLICK(){return globalThis.KVPV_FRAME_CLICK;},
});
