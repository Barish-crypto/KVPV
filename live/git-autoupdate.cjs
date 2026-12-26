/* Optional GitHub -> local source updater. Never reset local edits or install an invalid build. */
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFile}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const {readArtifact}=require('./project.cjs');
const {maintenanceLockDecision}=require('./ops-state.cjs');
const {isExpectedRemote,checkApproval,recordPending,clearPending,acquireUpdateLock,touchUpdateLock,checkQuarantine,recordFailedUpdate,clearFailedUpdate,consumeApproval}=require('./update-approval.cjs');
const gitCandidates=[
 process.env.KVPV_GIT_PATH,
 'git',
 ...(process.platform==='win32'?[
  path.join(process.env.ProgramFiles||'C:\\Program Files','Git','cmd','git.exe'),
  path.join(process.env.ProgramFiles||'C:\\Program Files','Git','bin','git.exe'),
  path.join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Git','cmd','git.exe'),
  path.join(process.env.LOCALAPPDATA||'', 'Programs','Git','cmd','git.exe')
 ]:[])
].filter(Boolean);
// NODE_PATH: scratch worktree has no node_modules; esbuild lives in root.
const run=(cmd,args,cwd=root,timeout=180000)=>new Promise((resolve,reject)=>
 execFile(cmd==='git'?(gitCandidates.find(x=>x!=='git'&&fs.existsSync(x))||'git'):cmd,args,{cwd,windowsHide:true,timeout,maxBuffer:1024*1024,env:{...process.env,NODE_PATH:path.join(root,'node_modules'),KVPV_CARGO_TARGET_DIR:path.join(root,'rust-core','target')}},(error,stdout,stderr)=>
  error?reject(Error(String(stderr||error.message).slice(-700))):resolve(String(stdout).replace(/\s+$/,'')))); // no leading trim: porcelain first line starts with a space
let inFlight=false,lockHeartbeat=null;
async function update(){
 if(inFlight)return {status:'busy'};
 inFlight=true;let scratch='',added=false,releaseLock=null,approvedHead='',stage='check';
 try{
  // Shared with git-sync/auto-pull.cjs: the two updaters must never race.
  releaseLock=acquireUpdateLock(root);
  if(!releaseLock)return {status:'busy'};
  lockHeartbeat=setInterval(()=>touchUpdateLock(root),30000);
  const maintenanceLock=path.join(root,'.kvpv-live','maintenance.lock');
  if(fs.existsSync(maintenanceLock)){
    let mtimeMs=0;try{mtimeMs=fs.statSync(maintenanceLock).mtimeMs;}catch(_){}
    if(maintenanceLockDecision({mtimeMs}).action==='remove_stale'){try{fs.unlinkSync(maintenanceLock);}catch(_){return {status:'maintenance'};}}
    else return {status:'maintenance'};
  }
  if(!gitCandidates.some(x=>x!=='git'&&fs.existsSync(x))&&process.platform==='win32'){
    // PATH may still contain git; distinguish missing Git via the first command error.
  }
  const GENERATED=new Set(['KVPV_V1_FULL.js','KVPV_V1_ESM.js','KVPV_FULL_THIEN_QUAN.js','KVPV_PB_BOSS_DAILY.js','KVPV_SCAN_LIVE_PATCH.js','MANIFEST.json','edge-addon/core.js','android/KVPV_ANDROID.user.js','android/KVPV_ANDROID.zip','edge-addon/manifest.json']);
  // Tracked changes only, NUL-separated (no quoting surprises): an untracked
  // file dropped in the repo folder must not block updates forever
  // (2026-12-26; git-sync/auto-pull.cjs already used --untracked-files=no).
  // Only an unstaged modification of a known generated output is safe to
  // discard; staged/deleted/renamed/source edits still block.
  const trackedEntries=async()=>{
    const fields=(await run('git',['status','--porcelain=v1','-z','--untracked-files=no'])).split('\0').filter(Boolean);
    const entries=[];
    for(let i=0;i<fields.length;i++){
      const entry=fields[i];
      entries.push(entry);
      if(/[RC]/.test(entry.slice(0,2)))i++; // rename/copy carries the source path as the next NUL field
    }
    return entries;
  };
  const blockingEntries=entries=>entries.filter(e=>!(e.slice(0,2)===' M'&&GENERATED.has(e.slice(3))));
  const dirty=await trackedEntries();
  const blocking=blockingEntries(dirty);
  if(blocking.length)return {status:'local_edits_preserved',files:blocking.map(e=>e.slice(3)).slice(0,8)};
  if(dirty.length)await run('git',['checkout','--',...dirty.map(e=>e.slice(3))]);
  const branch=await run('git',['branch','--show-current']);
  if(branch!=='main')return {status:'not_main'};
  const remote=await run('git',['remote','get-url','origin']);
  if(!isExpectedRemote(remote))return {status:'unexpected_remote'};
  await run('git',['fetch','--no-tags','origin','main'],root,45000);
  const local=await run('git',['rev-parse','HEAD']);
  const remoteHead=await run('git',['rev-parse','FETCH_HEAD']);
  if(local===remoteHead){clearPending(root);if(checkQuarantine(root,local).quarantined)clearFailedUpdate(root);return {status:'current',head:local.slice(0,12)};}
  const ancestor=await run('git',['merge-base',local,remoteHead]);
  if(ancestor!==local)return {status:'diverged_keep_local'};
  // Gate BEFORE executing any code from the new commit: build.cjs in the
  // scratch worktree runs with the user's rights, so "verify first" is not
  // a sandbox. Auto-update is ON by default (Abigail 2026-12-20); only the
  // local kill switch (TAT_TU_CAP_NHAT.bat / KVPV_UPDATE_AUTO=0) makes the
  // fetched commit wait as pending for per-SHA approval instead.
  const quarantine=checkQuarantine(root,remoteHead);
  if(quarantine.quarantined){
    recordPending(root,{from:local,to:remoteHead});
    return {status:'quarantined',head:remoteHead.slice(0,12),current:local.slice(0,12),error:quarantine.reason,failures:quarantine.failures,retryAt:quarantine.retryAt||null};
  }
  const approval=checkApproval(root,remoteHead);
  if(!approval.approved){
    recordPending(root,{from:local,to:remoteHead});
    return {status:'pending_approval',head:remoteHead.slice(0,12),current:local.slice(0,12)};
  }
  approvedHead=remoteHead;stage='build';
  scratch=fs.mkdtempSync(path.join(os.tmpdir(),'kvpv-update-'));
  await run('git',['worktree','add','--detach',scratch,remoteHead],root,60000);
  added=true;
  // Build and validate the disposable worktree before merging its source.
  await run(process.execPath,['build.cjs'],scratch);
  readArtifact(scratch);
  // Near-runtime (Abigail 2026-12-25): fixes are tested before push, so the
  // scratch gate is build + artifact validation only. Re-running the full
  // logic/security suite here took 10+ minutes per SHA and, with pushes
  // landing during the run, aborted/quarantined updates so the live tab
  // never received new code. KVPV_UPDATE_FULL_TEST=1 restores the slow gate.
  if(process.env.KVPV_UPDATE_FULL_TEST==='1')await run(process.execPath,['--test','tests/logic/','tests/security/'],scratch,600000);
  // Same tracked-only rule as the pre-check: untracked files (or a generated
  // output rebuilt by the host meanwhile) must not abort every update.
  if(blockingEntries(await trackedEntries()).length)return {status:'changed_during_build'};
  if(await run('git',['rev-parse','HEAD'])!==local)return {status:'head_changed'};
  // Kill switch flipped during the long scratch test wins: re-check
  // approval right before merge, not only before the test.
  if(!checkApproval(root,remoteHead).approved)return {status:'pending_approval',head:remoteHead.slice(0,12),current:local.slice(0,12)};
  stage='merge';
  await run('git',['merge','--ff-only',remoteHead]);
  clearPending(root);clearFailedUpdate(root);consumeApproval(root,remoteHead);
  return {status:'updated',head:remoteHead.slice(0,12)};
 }catch(e){const message=String(e.message||e);
  // A build/verify/merge failure of an approved SHA quarantines it and
  // consumes the approval; quarantineDecision retries after the 60s
  // cooldown, bounded attempts, then DUYET_CAP_NHAT.bat is the way back.
  if(approvedHead&&(stage==='build'||stage==='merge')){
    const failed=recordFailedUpdate(root,{sha:approvedHead,reason:stage+': '+message.slice(0,400)});
    consumeApproval(root,approvedHead);
    return {status:'quarantined',head:approvedHead.slice(0,12),error:message.slice(0,500),failures:failed?failed.failures:1,persisted:failed?failed.persisted:false};
  }
  return /spawn git ENOENT|ENOENT.*git/i.test(message)?{status:'git_not_installed',error:'Git for Windows not found; install Git or set KVPV_GIT_PATH'}:{status:'kept_current',error:message.slice(0,500)};}
 finally{
  if(added)try{await run('git',['worktree','remove','--force',scratch],root,60000);}catch(_){}
  if(scratch)try{fs.rmSync(scratch,{recursive:true,force:true});}catch(_){}
  if(lockHeartbeat){clearInterval(lockHeartbeat);lockHeartbeat=null;}
  if(releaseLock)releaseLock();
  inFlight=false;
 }
}
module.exports={update};
if(require.main===module)update().then(x=>console.log(JSON.stringify(x)));
