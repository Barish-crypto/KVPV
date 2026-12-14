'use strict';
/* Frozen read-only expression for the Claude-play bridge state snapshot.
 * Never built from request input: the bridge only ever evaluates this exact
 * string (plus monitor's EVAL_EXPR and frozen action expressions) in the game
 * tab. Everything is bounded and defensive — a renamed native model yields
 * nulls, and the bridge reports state_unavailable instead of guessing.
 * Actor id is returned raw ONLY to the bridge process on the user's machine,
 * which HMAC-hashes it before anything leaves or is written to trace/logs.
 */
const STATE_EXPR = `(()=>{
  const W=window,s=fn=>{try{return fn();}catch(_){return null;}};
  const actorObj=s(()=>W._Ba?._rJ?._O$?.ins);
  const actor=String(actorObj?.actorId??'');
  if(!actor||actor==='undefined')return null;
  const num=v=>Number.isFinite(Number(v))?Number(v):null;
  const str=(v,n)=>String(v??'').slice(0,n||120);
  const pick=(o,keys)=>{if(!o||typeof o!=='object')return null;const out={};for(const k of keys){const v=o[k];if(v===undefined)continue;out[k]=(typeof v==='number'||typeof v==='boolean'||v===null)?v:str(v);}return out;};
  const daily=s(()=>W.KVPV_DAILY?.quickState?.())||null;
  const rd=s(()=>W.KVPV_RED_DOT_MODULE?.status?.())||null;
  const bossOf=name=>pick(s(()=>W[name]?.status?.(false))||s(()=>W[name]?.status?.()),
    ['enabled','running','reason','lastReason','phase','pending','entered','requests','confirmed','error','normal','epic','tickets','nextAt','cooldownMs']);
  const summon=s(()=>W.KVPV_SUMMON_BOSS?.status?.(false))||s(()=>W.KVPV_SUMMON_BOSS?.status?.());
  const metrics=s(()=>W.KVPV_SKILL_PACKAGE?.status?.())||null;
  const diag=s(()=>W.KVPV_DIAGNOSTICS?.status?.())||null;
  const scope=s(()=>W.KVPV_FAR_SCOPE?.status?.())||{};
  const pos=s(()=>{const p=actorObj?.pos||actorObj?.position;return p?{x:num(p.x),y:num(p.y)}:null;});
  // Captcha / spending prompts: visible text scan, bounded. The bridge stops
  // the session on a hit instead of clicking through.
  const bodyText=str(s(()=>document.body?.innerText)||'',4000).toLowerCase();
  const captcha=/captcha|mã xác minh|xác minh người|verify you are human|拖动滑块|验证码/.test(bodyText);
  return {
    actor,
    allowKNB:s(()=>W.KVPV_SPENDING_POLICY?.allowKNB)===true?true:(s(()=>W.KVPV_SPENDING_POLICY?.allowKNB)===false?false:null),
    captcha,
    mapKind:str(scope.kind||''), mapCurrent:scope.current??null,
    position:pos,
    daily:daily?pick(daily,['running','owner','job','step','scene','common','jobStartedAt','jobUpdatedAt']):null,
    boss:{
      summon:summon?{...pick(summon,['enabled','running','reason','phase','requests','confirmed','error']),
        tickets:summon.tickets&&typeof summon.tickets==='object'?pick(summon.tickets,['normal','epic','known']):null,
        pending:summon.pending?pick(summon.pending,['entered','normal','epic']):null}:null,
      team:bossOf('KVPV_BOSS_TEAM'),
      guild:bossOf('KVPV_GUILD_BOSS'),
      demonKing:bossOf('KVPV_DEMON_KING_RECOVERY'),
      rune:bossOf('KVPV_RUNE_BOSS')
    },
    redDot:rd?{
      enabled:rd.enabled===true, redScanReady:rd.redScanReady===true,
      reason:str(rd.reason), sent:num(rd.sent), confirmed:num(rd.confirmed),
      lastError:str(rd.lastError),
      pending:Array.isArray(rd.pending)?rd.pending.slice(0,16).map(p=>pick(p,['id','redId','reason','phase','error'])):[],
      stageFlow:rd.stageFlow?pick(rd.stageFlow,['running','reason','lastTickAt']):null
    }:null,
    metrics:metrics?{
      matchedDps:num(metrics.matchedDps??metrics.damageFirst?.matchedDps),
      confirmationRate:num(metrics.confirmationRate),
      healthy:metrics.healthy===true
    }:null,
    diagnostics:diag?pick(diag,['reason','lastError','errors','warnings']):null,
    initErrors:W.KVPV_INIT_ERRORS&&typeof W.KVPV_INIT_ERRORS==='object'
      ?Object.entries(W.KVPV_INIT_ERRORS).slice(0,10).map(([k,v])=>k+': '+str(v,80)):[]
  };
})()`;

module.exports = { STATE_EXPR };
