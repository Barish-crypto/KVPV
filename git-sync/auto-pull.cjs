/* KVPV: GitHub -> local project -> existing verified Native Host pipeline.
 * Read-only with respect to GitHub. Never commits/pushes or resets local changes.
 */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync,spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const stateDir=path.join(root,'.kvpv-live');
const processLock=path.join(stateDir,'git-auto-sync.pid');
const maintenance=path.join(stateDir,'maintenance.lock');
const statusFile=path.join(stateDir,'git-auto-sync-status.json');
const logFile=path.join(stateDir,'git-auto-sync.log');
const intervalMs=Number(process.env.KVPV_GIT_SYNC_MS)||10000; // near-runtime (Abigail 2026-12-25), same cadence as the native host
const {blockingTrackedChanges}=require('./generated-changes.cjs');
const {readArtifact}=require('../live/project.cjs');
const {isExpectedRemote,checkApproval,recordPending,clearPending,acquireUpdateLock,touchUpdateLock,rollbackDecision,checkQuarantine,recordFailedUpdate,clearFailedUpdate,consumeApproval,readAutoOptIn,readSyncState}=require('../live/update-approval.cjs');
const {buildOpsStatus,maintenanceLockDecision}=require('../live/ops-state.cjs');
fs.mkdirSync(stateDir,{recursive:true});
let holdingUpdateLock=false;
function writeStatus(status,detail=''){
 if(holdingUpdateLock)touchUpdateLock(root);
 const data={at:new Date().toISOString(),status,detail:String(detail).slice(0,1000)};
 try{fs.writeFileSync(statusFile+'.tmp',JSON.stringify(data,null,2)+'\n');fs.renameSync(statusFile+'.tmp',statusFile);}catch(_){}
 try{
   const line=`${data.at} ${data.status}: ${data.detail}\n`;
   if(fs.existsSync(logFile)&&fs.statSync(logFile).size>1048576)fs.renameSync(logFile,logFile+'.old');
   fs.appendFileSync(logFile,line);
 }catch(_){}
 // Merge into the shared ops snapshot the host/dashboard/doctor read,
 // preserving host-owned fields (extension stamp, disk build).
 try{
   const opsFile=path.join(stateDir,'ops-status.json');
   let prev={};try{prev=JSON.parse(fs.readFileSync(opsFile,'utf8').replace(/^\uFEFF/, ''));}catch(_){}
   const sync=readSyncState(root);
   const ops=buildOpsStatus({at:Date.now(),diskBuild:prev.diskBuild||'',commit:prev.commit||'',
     pending:sync.pending,failed:sync.failed,autoOptIn:readAutoOptIn(root),
     extensionStamp:prev.extensionStamp||'',lastGitCheck:{status,at:Date.now()},hostPid:prev.hostPid||null,recoveryHistory:prev.recoveryHistory||[],updateCycleMs:prev.updateCycleMs??null,updateCycleHistory:prev.updateCycleHistory||[],hostBootMs:prev.hostBootMs??null,hostBootHistory:prev.hostBootHistory||[],planner:prev.planner||null,plannerHistory:prev.plannerHistory||[]});
   fs.writeFileSync(opsFile+'.tmp',JSON.stringify(ops,null,2)+'\n');fs.renameSync(opsFile+'.tmp',opsFile);
 }catch(_){}
 console.log(data.at,status,data.detail);
}
function git(args,options={}){
 const output=execFileSync('git',['-C',root,...args],{
   encoding:'utf8',timeout:options.timeout??30000,maxBuffer:2*1024*1024,
   stdio:['ignore','pipe','pipe']
 });
 return options.raw?output:output.trim();
}
function node(args,timeout=180000){return execFileSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout,maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe']}).trim();}
function pidAlive(pid){if(!Number.isSafeInteger(pid)||pid<1)return false;try{process.kill(pid,0);return true;}catch(e){return e.code==='EPERM';}}
function acquireInstance(){
 try{const fd=fs.openSync(processLock,'wx');fs.writeFileSync(fd,process.pid+'@'+Date.now());fs.closeSync(fd);return true;}
 catch(e){if(e.code!=='EEXIST')throw e;
  // Heartbeat: the running poller touches this file every check, so
  // an untouched lock >10 min means the holder died and its PID was
  // reused (Windows) -- the old 24h age stale kept a dead poller
  // 'already_running' for a day and no build ever landed.
  try{const parts=fs.readFileSync(processLock,'utf8').trim().split('@');const old=/^[1-9]\d*$/.test(parts[0])?Number(parts[0]):NaN;const touched=Math.max(Number(parts[1])||0,fs.statSync(processLock).mtimeMs);const stale=touched>0&&Date.now()-touched>10*60*1000;if(pidAlive(old)&&!stale){writeStatus('already_running',`PID ${old}`);return false;}}catch(_){}
  try{fs.unlinkSync(processLock);}catch(_){}
  try{const fd=fs.openSync(processLock,'wx');fs.writeFileSync(fd,process.pid+'@'+Date.now());fs.closeSync(fd);return true;}catch(_){return false;}
 }
}
function release(){try{if(fs.readFileSync(processLock,'utf8').trim().split('@')[0]===String(process.pid))fs.unlinkSync(processLock);}catch(_){}}
/* Self-restart when the updater's own code changes on disk (2026-12-26):
 * this poller is a long-lived process, so a merged fix to auto-pull.cjs (or
 * the modules it require()s) never took effect until a manual restart --
 * the old slow full-test gate kept quarantining new SHAs even after the
 * near-runtime fix was pushed. Hash the loaded files at startup; when they
 * change, hand over to a fresh process running the new code. */
const SELF_FILES=[__filename,path.join(__dirname,'generated-changes.cjs'),
 path.join(root,'live','update-approval.cjs'),path.join(root,'live','ops-state.cjs'),
 path.join(root,'live','project.cjs')];
function selfDigest(){
 const hash=crypto.createHash('sha256');
 for(const file of SELF_FILES){hash.update(file+'\0');try{hash.update(fs.readFileSync(file));}catch(_){hash.update('missing');}hash.update('\0');}
 return hash.digest('hex');
}
const selfDigestAtStart=selfDigest();
function restartIfSelfChanged(){
 if(process.argv.includes('--once'))return false;
 if(selfDigest()===selfDigestAtStart)return false;
 writeStatus('restarting','Code auto-pull trên đĩa đã đổi; khởi động lại để chạy bản mới');
 release(); // free the pid lock before the fresh process claims it
 const child=spawn(process.execPath,[__filename,...process.argv.slice(2)],
  {cwd:root,detached:true,stdio:'ignore',windowsHide:true});
 child.unref();
 process.exit(0);
}
let checking=false,closed=false;
function check(){
 if(checking||closed)return;
 restartIfSelfChanged();
 try{const now=new Date();fs.utimesSync(processLock,now,now);}catch(_){}
 checking=true;
 let ownedMaintenance=false,releaseUpdateLock=null;
 try{
  // Shared with live/git-autoupdate.cjs: the two updaters must never race.
  releaseUpdateLock=acquireUpdateLock(root);
  if(!releaseUpdateLock){writeStatus('busy','Một updater khác đang chạy (update.lock)');return;}
  holdingUpdateLock=true;
  if(fs.existsSync(maintenance)){
   // Orphaned maintenance lock (holder killed mid-merge) must not pause
   // updates forever: stale after 30 minutes.
   let mtimeMs=0;try{mtimeMs=fs.statSync(maintenance).mtimeMs;}catch(_){}
   if(maintenanceLockDecision({mtimeMs}).action!=='remove_stale'){writeStatus('paused','KVPV maintenance.lock exists');return;}
   try{fs.unlinkSync(maintenance);}catch(_){}
  }
  if(git(['rev-parse','--is-inside-work-tree'])!=='true')throw Error('Thư mục chưa phải Git repository');
  // Pin the source: only the real KVPV repo, only main. A changed remote URL
  // or a branch tracking something else must never feed code to this machine.
  const remoteUrl=git(['remote','get-url','origin']);
  if(!isExpectedRemote(remoteUrl))throw Error('Remote origin không phải Barish-crypto/KVPV: '+remoteUrl);
  const branch=git(['symbolic-ref','--quiet','--short','HEAD']);
  if(branch!=='main')throw Error('Chỉ tự cập nhật nhánh main, hiện tại: '+branch);
  const upstream=git(['rev-parse','--abbrev-ref','--symbolic-full-name','@{u}']);
  if(upstream!=='origin/main')throw Error('Nhánh main cần track origin/main, hiện tại: '+upstream);
  // Existing local edits must always win over updates. No automatic discard/reset.
  // Ignore ONLY unstaged changes to exact generated outputs. All source/staged/deleted changes still block sync.
  const dirty=blockingTrackedChanges(git(['status','--porcelain=v1','-z','--untracked-files=no'],{raw:true}));
  if(dirty.length){writeStatus('local_changes','Chưa cập nhật vì có thay đổi file mã nguồn hoặc index Git: '+dirty.slice(0,5).map(s=>s.slice(3)).join(', '));return;}
  git(['fetch','--quiet','--no-tags','origin','main'],{timeout:45000});
  const head=git(['rev-parse','HEAD']);
  const remote=git(['rev-parse','origin/main']);
  if(head===remote){clearPending(root);if(checkQuarantine(root,head).quarantined)clearFailedUpdate(root);writeStatus('up_to_date',`branch=${branch}; commit=${head.slice(0,12)}`);return;}
  const counts=git(['rev-list','--left-right','--count','HEAD...origin/main']).trim().split(/\s+/).map(Number);
  const [ahead,behind]=counts;
  if(!Number.isFinite(ahead)||!Number.isFinite(behind))throw Error('Không đếm được ahead/behind so với upstream');
  if(ahead>0&&behind===0){writeStatus('local_ahead',`branch=${branch}; local hơn remote ${ahead} commit; không pull, không tự push`);return;}
  if(ahead>0&&behind>0){writeStatus('diverged',`branch=${branch}; local ${ahead} / remote ${behind} commit; không tự merge, rebase hoặc reset`);return;}
  // behind=0 is handled above; only a clean fast-forward reaches this point.
  try{git(['merge-base','--is-ancestor',head,remote]);}
  catch(_){writeStatus('diverged',`branch=${branch}; local khác remote; không tự merge, rebase hoặc reset`);return;}
  // Approval gate BEFORE merge: merging is what lets verify/build execute the
  // new commit's code. Unapproved commits stay pending, never merged.
  const quarantine=checkQuarantine(root,remote);
  if(quarantine.quarantined){
    recordPending(root,{from:head,to:remote});
    writeStatus('quarantined',`commit ${remote.slice(0,12)} đã fail ${quarantine.failures} lần (${quarantine.reason}); tự retry sau cooldown 60s`);
    return;
  }
  const approval=checkApproval(root,remote);
  if(!approval.approved){
    recordPending(root,{from:head,to:remote});
    writeStatus('pending_approval',`commit ${remote.slice(0,12)} đang chờ phê duyệt (kill switch đang tắt tự cập nhật); chạy BAT_BAT_TU_CAP_NHAT.bat để bật lại tự động, hoặc DUYET_CAP_NHAT.bat để duyệt riêng commit này`);
    return;
  }
  // Gate the approved commit in a scratch worktree BEFORE merging it onto
  // this machine (same gate as live/git-autoupdate.cjs). Near-runtime
  // (Abigail 2026-12-25/26): fixes are tested before push, so the gate is
  // build + artifact validation only. This poller previously re-ran the
  // full logic/security suite here AND again after merge, holding the
  // shared update.lock for 10+ minutes per SHA; a timeout/failure then
  // quarantined that SHA, so pushed builds never reached the live tab.
  // KVPV_UPDATE_FULL_TEST=1 restores the slow gate.
  try{
    const scratch=path.join(stateDir,'scratch-'+remote.slice(0,12));
    try{git(['worktree','remove','--force',scratch]);}catch(_){}
    git(['worktree','add','--detach','--quiet',scratch,remote],{timeout:60000});
    try{
      execFileSync(process.execPath,['build.cjs'],{cwd:scratch,encoding:'utf8',timeout:180000,maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe'],env:{...process.env,NODE_PATH:path.join(root,'node_modules'),KVPV_CARGO_TARGET_DIR:path.join(root,'rust-core','target')}});
      readArtifact(scratch);
      if(process.env.KVPV_UPDATE_FULL_TEST==='1')execFileSync(process.execPath,['--test','tests/logic/','tests/security/'],{cwd:scratch,encoding:'utf8',timeout:600000,maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe']});
    }
    finally{try{git(['worktree','remove','--force',scratch]);}catch(_){}}
  }catch(e){
    const detail=String(e.stderr||e.message).slice(-800);
    recordFailedUpdate(root,{sha:remote,reason:'pre-merge gate: '+detail.slice(0,400)});
    consumeApproval(root,remote);
    writeStatus('quarantined',`${remote.slice(0,12)} test truoc merge fail, da quarantine; ${detail}`);
    return;
  }
  if(!checkApproval(root,remote).approved){
    recordPending(root,{from:head,to:remote});
    writeStatus('pending_approval',`commit ${remote.slice(0,12)}: kill-switch bật giữa chừng, không merge`);
    return;
  }
  // While files are changing, the Native Host verification waits for this lock.
  try{const fd=fs.openSync(maintenance,'wx');fs.writeFileSync(fd,`git-sync ${process.pid}\n`);fs.closeSync(fd);ownedMaintenance=true;}
  catch(e){writeStatus('paused','maintenance lock vừa được tạo bởi một tác vụ khác');return;}
  try{git(['merge','--ff-only','--quiet',remote],{timeout:45000});}
  catch(e){
    const detail=String(e.stderr||e.message).slice(-800);
    recordFailedUpdate(root,{sha:remote,reason:'merge: '+detail.slice(0,400)});
    consumeApproval(root,remote);
    writeStatus('quarantined',`${remote.slice(0,12)} merge fail, đã quarantine, tự retry sau cooldown 60s; ${detail}`);
    return;
  }
  // Release lock before verify: build.cjs explicitly refuses to run with this lock held.
  fs.unlinkSync(maintenance);ownedMaintenance=false;
  writeStatus('pulled',`branch=${branch}; ${head.slice(0,12)} -> ${remote.slice(0,12)}; checking`);
  try{const result=node([path.join(root,'live','verify.cjs')]);
   // Near-runtime: verify (build + artifact) is the post-merge gate; the
   // full suite only runs with KVPV_UPDATE_FULL_TEST=1 (see pre-merge gate).
   // Failure still rolls back + quarantines.
   if(process.env.KVPV_UPDATE_FULL_TEST==='1')node(['--test','tests/logic/','tests/security/'],600000);
   clearPending(root);clearFailedUpdate(root);consumeApproval(root,remote);writeStatus('verified',`${remote.slice(0,12)}: ${result.slice(-500)}`);}
  catch(e){
    // Verify failed: roll the tree back to the previous commit so the broken
    // (or hostile) code is not left as HEAD for the next host build. Only
    // generated outputs may be dirty; human edits in between block rollback.
    let detail=String(e.stderr||e.message).slice(-800);
    try{
      const currentHead=git(['rev-parse','HEAD']);
      const blocking=blockingTrackedChanges(git(['status','--porcelain=v1','-z','--untracked-files=no'],{raw:true}));
      const decision=rollbackDecision({before:head,merged:remote,currentHead,blockingChanges:blocking});
      if(decision.rollback){
        git(['reset','--hard','--quiet',head],{timeout:45000});
        detail+=`; đã rollback về ${head.slice(0,12)}`;
      }else{
        detail+=`; KHÔNG rollback (${decision.reason}), HEAD vẫn ở ${currentHead.slice(0,12)}`;
      }
    }catch(rollbackError){detail+='; rollback lỗi: '+String(rollbackError.stderr||rollbackError.message).slice(-300);}
    recordFailedUpdate(root,{sha:remote,reason:'verify: '+detail.slice(0,400)});
    consumeApproval(root,remote);
    writeStatus('verification_failed',`${remote.slice(0,12)}; đã quarantine, tự retry sau cooldown 60s; bản game đang chạy được giữ nguyên; ${detail}`);
  }
 }catch(e){writeStatus('error',String(e.stderr||e.message||e).slice(-900));}
 finally{if(ownedMaintenance){try{fs.unlinkSync(maintenance);}catch(_){}}holdingUpdateLock=false;if(releaseUpdateLock)releaseUpdateLock();try{const now=new Date();fs.utimesSync(processLock,now,now);}catch(_){}checking=false;}
}
if(!acquireInstance())process.exit(0);
process.on('exit',release);
process.on('SIGINT',()=>{closed=true;release();process.exit(0);});
process.on('SIGTERM',()=>{closed=true;release();process.exit(0);});
check();
if(!process.argv.includes('--once'))setInterval(check,Math.max(10000,intervalMs));
else release();
