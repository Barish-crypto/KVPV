import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Baseline Abigail 2026-12-20: daily tự chạy hết, tự thoát kẹt, tự chuyển
// việc khi hết lượt/hết giờ — không trạng thái nào chờ người reload/reset.
// Các pin dưới đây khoá những đường từng giữ job vô hạn.

const core = readFileSync(new URL('../../esm/modules/03-daily-core.mjs', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url), 'utf8');

function slice(src, startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  assert.notEqual(a, -1, `missing ${startMarker}`);
  const b = src.indexOf(endMarker, a);
  assert.notEqual(b, -1, `missing ${endMarker} after ${startMarker}`);
  return src.slice(a, b);
}

test('redDotTick: lỗi trong follow() tự finish job thay vì ném lặp vô hạn', () => {
  const tick = slice(core, 'function redDotTick(){', 'function timedEntryState');
  // configureTimeline lỗi không được giết cả tick
  assert.match(tick, /try\{configureTimeline\(\);\}\s*catch\(e\)\{diagWarn\('redDotTimeline'/);
  // follow() lỗi -> finish job với backoff hữu hạn, như tick() của 04
  assert.match(tick, /try\{follow\(\);\}\s*catch\(e\)\{diagWarn\('redDotFollow'/);
  assert.match(tick, /if\(job\)finish\(false,'gặp lỗi; bỏ qua tạm 2 phút',120000\)/);
});

test('followHong: bị kéo sang cảnh lạ thì tự bỏ job sau grace 30s', () => {
  const fn = slice(core, 'function followHong(j,t) {', '__esmLocal135');
  assert.match(fn, /j\.target\.foreignAt=j\.target\.foreignAt\|\|t;/);
  assert.match(fn, /if\(t-j\.target\.foreignAt>30000\)\s*return finish\(false,'Hồng Hoang: server chuyển qua cảnh lạ/);
  // về lại trong map thì xoá mốc cảnh lạ, không cộng dồn oan
  assert.match(fn, /j\.target\.foreignAt=0;/);
});

test('followDaoTri: bị kéo sang cảnh lạ thì tự bỏ job sau grace 30s', () => {
  const fn = slice(core, 'function followDaoTri(j,t) {', 'function configureTimeline');
  assert.match(fn, /j\.target\.foreignAt=j\.target\.foreignAt\|\|t;/);
  assert.match(fn, /if\(t-j\.target\.foreignAt>30000\)\s*return finish\(false,'Đào Trì: server chuyển qua cảnh lạ/);
  assert.match(fn, /j\.target\.foreignAt=0;/);
});

test('followTienDuyen: verify/reward ở cảnh lạ vẫn có hạn thoát', () => {
  const fn = slice(core, "if(j.step==='verifyServer'){", "if(j.step==='rewardRefresh'){");
  // verifyServer: timeout xác nhận phải chạy cả khi không ở common scene
  assert.match(fn, /if\(!common\(\)\)\{[\s\S]*?if\(t-j\.at>td925Cfg\.verificationTimeoutMs\)/);
  // các bước reward: cảnh lạ quá grace 30s -> tự finish
  assert.match(fn, /includes\(j\.step\) && !common\(\)\)\{[\s\S]*?j\.target\.foreignAt=j\.target\.foreignAt\|\|t;\s*if\(t-j\.target\.foreignAt>30000\)/);
});

test('03 là nguồn duy nhất cho Hồng Hoang/Đào Trì/Tiên Duyên, 04 không còn bản sao scheduler', () => {
  // 04 từng có bản sao scheduler daily; giờ chỉ 03 giữ đường sống này và
  // 04 đọc KVPV_DAILY (03) thay vì tự định nghĩa lại.
  assert.match(core, /return finish\(false,'Hồng Hoang: server chuyển qua cảnh lạ/);
  assert.match(core, /return finish\(false,'Đào Trì: server chuyển qua cảnh lạ/);
  assert.match(core, /return finish\(false,'Tiên Duyên: cảnh lạ khi nhận quà/);
  assert.match(core, /if\(t-j\.at>td925Cfg\.verificationTimeoutMs\)\{\s*td925\.unverified\+\+;\s*return finish\(false,'Chưa xác nhận phó bản hoàn thành trên server \(cảnh lạ\)'/);
  for (const fn of ['followHong', 'followDaoTri', 'followTienDuyen'])
    assert.doesNotMatch(engine, new RegExp('function ' + fn + '\\('), '04 không định nghĩa lại ' + fn);
});

test('tick 03: red-dot giành quyền thì nhường vòng chấm đỏ, 04 không còn tick daily trùng', () => {
  // ownsProgression() = red-dot enabled. Tick 03 nhường cho vòng chấm đỏ
  // thay vì tự follow job còn sót; 04 không còn bản sao scheduler daily.
  const tick = slice(core, 'function tick() {', 'function stop() {');
  assert.match(tick, /if\(__getKVPV7\(\)\?\.ownsProgression\?\.\(\)\)\{[\s\S]*?return;/);
  assert.doesNotMatch(tick, /if\(__getKVPV7\(\)\?\.ownsProgression\?\.\(\)\)return;/);
  assert.doesNotMatch(engine, /function tick\(\) \{\s*if \(!timer\) return;/);
});

test('Tự Vượt một closure duy nhất ở 03, 04 không còn facade split-brain', () => {
  // 04 từng ghi đè Start/Stop/Reset/Status bằng facade riêng; giờ chỉ 03
  // giữ toàn bộ closure Tự Vượt, 04 đọc KVPV_DAILY (03).
  for (const fn of ['tuVuotStart', 'tuVuotStop', 'tuVuotReset', 'tuVuotStatus'])
    assert.match(core, new RegExp('function ' + fn + '\\('), fn);
  assert.doesNotMatch(engine, /coreTuVuot/);
  assert.doesNotMatch(engine, /function tuVuotStart\(/);
  const start = slice(core, 'function tuVuotStart(force=false) {', 'function tuVuotReset() {');
  assert.match(start, /if\(!force&&tuVuot\.stopped===true/);
  const status = slice(core, 'function tuVuotStatus(print=true) {', 'dailyRunning:!!timer');
  assert.match(status, /locked:tuVuot\.stopped/);
});

test('redDotDispatch tôn trọng backoff blocks[] của finish()', () => {
  // Trước: blocked() chỉ kiểm ở dispatch() dead code; đường sống chỉ có
  // cooldown 10s từ lúc bắt đầu job nên job hỏng với block 120s vẫn bị
  // dispatch lại vòng ~15-55s vô hạn, giữ job và đói việc khác.
  const fn = slice(core, 'function redDotDispatch(id) {', 'const priorityEventJobs');
  assert.match(fn, /const typeById=\{36:'bossnhom',37:'yeuvuong',44:'manhoang',377:'tienduyen'\}/);
  assert.match(fn, /if\(blocked\(typeById\[id\]\)\)return \{handled:false,reason:'job_backoff',nextAt:blocks\[typeById\[id\]\]\}/);
});

test('Tu La: thưởng state 1 claim được ngoài map, không sót sau hết giờ', () => {
  // Client: getShuraArenaTaskInfo=Tnff, getShuraArenaTaskReward=ToVt,
  // không điều kiện scene; panel native claim ngoài map được. Bot cũ gate
  // !d.inside nên rời map/hết giờ là thưởng state 1 sót vĩnh viễn.
  const fn = slice(core, 'function tuLaRefreshRewards(t){', 'function tuLaTarget(t){');
  assert.match(fn, /if\(!C\.tuLaClaimReward\|\|!d\.r\|\|!d\.m\)return;/);
  assert.match(fn, /if\(!d\.inside&&!common\(\)\)return;/);
  assert.doesNotMatch(fn, /!C\.tuLaClaimReward\|\|!d\.inside/);
  // Có đường gọi ngoài job: redDotTick 03, từ 20:30 trở đi.
  assert.match(core, /if\(tuLaClock\(\)\.m>=1230\)tuLaRefreshRewards\(t\);/);
  assert.doesNotMatch(engine, /function tuLaRefreshRewards\(/);
});

test('followStar: cap kẹt boss 180s hạ tầng + team_only/cảnh lạ có hạn', () => {
  const fn = slice(core, 'function followStar(j,t) {', 'Client: _ft._NZ.ins');
  assert.match(fn, /if\(!starFightSince\)starFightSince=t;/);
  assert.match(fn, /t-starFightSince>180000\)\{starTierCap=Math\.max\(1,\(Number\(j\.target\.type\)\|\|1\)-1\);starFightSince=0;due\.tinhthan=t\+600000;exitDungeon\(\);j\.step='exiting'/);
  assert.match(fn, /const targetTier=starHighestUnlocked\(p\);/);
  assert.match(fn, /if \(j\.step==='team_only'\) \{if\(t-j\.at>180000\)\{exitDungeon\(\);j\.step='exiting';j\.at=t;/);
  assert.match(fn, /if \(scene\(\)!==34\) \{if\(!j\.target\.foreignAt\)j\.target\.foreignAt=t;else if\(t-j\.target\.foreignAt>30000\)return finish\(false,'Tinh Thần bị kéo sang cảnh lạ, tự bỏ job',60000\);return;\}/);
  assert.doesNotMatch(engine, /function followStar\(/);
});

test('thanthu: watchdog tiến triển chung 600s tự thoát, rows/id lệch không kẹt vô hạn', () => {
  const wd = slice(core, 'function jobWatchdog(j,t){', 'function follow() {');
  assert.match(wd, /if\(TIMED_JOB_TYPES\.includes\(j\.type\)\)return false;/);
  assert.match(wd, /const fp=j\.type\+'\/'\+j\.step\+'\/'\+scene\(\);/);
  assert.match(wd, /if\(t-wd\.since>600000\)/);
  assert.match(wd, /finish\(false,'watchdog: '\+fp\+' đứng 600s không tiến triển, tự bỏ job lần '\+fails/);
  assert.match(core, /const BOSS_JOB_TYPES=\['tinhthan','bossnhom','manhoang','yeuvuong','thanthu'\];/);
  assert.match(core, /if \(j\.type==='thanthu'\) \{\s*if \(s!==48\) return finish\(false,'không còn trong Thần Thú'/);
  assert.doesNotMatch(engine, /function jobWatchdog\(/);
});

test('Chiến Tuyến/Lãnh Địa: retry vào có hạn, không latch 1 lần mất slot', () => {
  assert.match(core, /timedEntryRetryMs: 15000,/);
  assert.match(core, /timedEntryMaxAttempts: 40,/);
  assert.match(core, /function timedEntryState\(kind,slot\)\{/);
  assert.match(core, /function startTimedEntry\(kind,map,slot,t\)\{/);
  assert.doesNotMatch(core, /attempts\.tientuyen=`\$\{c\.key\}\/\$\{c\.frontline\}`;/);
  assert.doesNotMatch(core, /attempts\.lanhdia=c\.key;/);
  assert.doesNotMatch(core, /attempts\.lanhdia = c\.key;/);
  assert.match(core, /startTimedEntry\('tientuyen',d\.map,slot,t\)/);
  assert.match(core, /startTimedEntry\('lanhdia',2164,c\.key,t\)/);
  assert.doesNotMatch(engine, /function timedEntryState\(/);
  assert.doesNotMatch(engine, /function startTimedEntry\(/);
});

test('remainingWork: unknown có deadline 10 phút, sync-day, tự refresh Tiên Duyên', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /vinhSyncDay\(\);dcSyncDay\(\);/);
  assert.match(fn, /if\(state==='unknown'\)\{/);
  assert.match(fn, /at-first>600000\)\{state='deferred';nextAt=at\+60000;reason='unknown_stale_deferred:'\+reason;\}/);
  assert.match(fn, /else for\(const k of unknownSince\.keys\(\)\)if\(k\.startsWith\(id\+'\/'\)\)unknownSince\.delete\(k\);/);
  assert.match(fn, /else if\(!d\.readied\)\{try\{startTienDuyen\(d\);\}catch\(e\)\{\}add\('tienduyen','Phó Bản Tiên Duyên','unknown','remaining_not_loaded'\);\}/);
});

test('job 03 ma khi red tắt: remainingWork tự nhả, không báo current_job vĩnh viễn', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /if\(job&&__getKVPV7\(\)\?\.ownsProgression\?\.\(\)!==true\)\{/);
  assert.match(fn, /finish\(false,'red-dot tắt, job 03 không ai lái, tự nhả cho engine'\);/);
  assert.match(fn, /deferredRedDotJob=null;/);
});

test('daily giành scene lease khỏi farm train map thế giới (03)', () => {
  assert.match(core, /KVPV_BOT_MANAGER\?\.acquire\?\.\('scene','03-daily-core\.js',180000\)/);
  assert.match(core, /KVPV_BOT_MANAGER\?\.release\?\.\('scene','03-daily-core\.js'\)/);
  assert.match(core, /function claimSceneLease\(\)\{/);
  assert.doesNotMatch(engine, /function claimSceneLease\(/);
  assert.doesNotMatch(engine, /KVPV_BOT_MANAGER\?\.acquire\?\.\('scene','04-engine\.js'/);
});

test('nhóm nhỏ: tuVuotIdle reject sạch run, dao attempts reset ngày, slot qua nửa đêm', () => {
  const idle = slice(core, 'function tuVuotIdle() {', 'function tuVuotStop() {');
  assert.match(idle, /acquire\?\.\('stage','tu-vuot'\)===false\)\{tuVuot\.run=null;return false;\}/);
  assert.match(idle, /if\(!stageGranted\)\{window\.KVPV\?\.core\?\.scene\?\.release\?\.\('stage'\);tuVuot\.run=null;/);
  assert.match(core, /if\(daoState\.day!==daoDayKey\(\)\)\{daoState\.day=daoDayKey\(\);daoState\.attempts=0;daoState\.lastTryAt=0;\}/);
  const occ = slice(core, 'function eventOccurrences(daysForward=7) {', 'function eventScheduleStatus()');
  assert.match(occ, /let end=base\+s\.b;if\(end<=start\)end\+=1440;/);
  assert.doesNotMatch(engine, /function eventOccurrences\(/);
});

test('watchdog tổng quát: vân tay step+scene đứng 600s tự finish backoff tăng dần', () => {
  assert.match(core, /function jobWatchdog\(j,t\)\{/);
  assert.match(core, /const fp=j\.type\+'\/'\+j\.step\+'\/'\+scene\(\);/);
  assert.match(core, /t-wd\.since>600000/);
  assert.match(core, /Math\.min\(1800000,120000\*2\*\*Math\.min\(4,fails-1\)\)/);
  assert.match(core, /if\(jobWatchdog\(j,t\)\)return;/);
  assert.match(core, /TIMED_JOB_TYPES=\['tientuyen','lanhdia','daotri','vinhdu','tula','dinhcao','honghoang'\]/);
  assert.doesNotMatch(engine, /function jobWatchdog\(/);
});

test('quest unknown: mở panel cfg[6] lại có hạn 3 lần/5 phút, không 1 lần vĩnh viễn', () => {
  assert.match(engine, /const navKey=id\+'\|'\+JSON\.stringify\(quest\.progress\?\?null\);/);
  assert.match(engine, /const navPrev=S\.navAttempt\.get\(navKey\);/);
  assert.match(engine, /\(!navPrev\|\|\(navPrev\.n<3&&now\(\)-navPrev\.at>=300000\)\)/);
  assert.match(engine, /S\.navAttempt\.set\(navKey,\{n:\(navPrev\?\.n\|\|0\)\+1,at:now\(\)\}\);/);
  assert.doesNotMatch(engine, /!S\.navAttempt\.has\(id\)/);
});

test('remainingWork: trong slot cứng nhưng server chưa mở thì deferred, không actionable oan', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /else if\(d\.remaining>0&&!d\.open&&!d\.inside\)waitingOpen\('daotri','Đào Nguyên Dao Trì',w\);/);
  assert.match(fn, /else if\(Number\(reward\.remainTimes\)>0&&!timedData\('tientuyen'\)\.open\)waitingOpen\('tientuyen','BOSS Chiến Tuyến',w\);/);
});

test('remainingWork: unknown boss đối chiếu RP native, không unknown mù', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /const rpClassify=\(id,label,rpId\)=>\{/);
  assert.match(fn, /if\(red\(rpId\)\)act\(id,label,'remaining_rp_'\+rpId\);/);
  assert.match(fn, /else add\(id,label,'deferred','rp_off_recheck',at\+60000\);/);
  for (const [id, rp] of [['thanthu', 561], ['bossnhom', 36], ['manhoang', 44], ['yeuvuong', 37]])
    assert.match(fn, new RegExp(`rpClassify\\('${id}','[^']+',${rp}\\)`));
});

test('ngoài 05-17h: job untimed tự nhả, boss job được vào đêm (Abigail 2026-12-21)', () => {
  assert.match(core, /if\(job&&!TIMED_JOB_TYPES\.includes\(job\.type\)&&!BOSS_JOB_TYPES\.includes\(job\.type\)\)\{/);
  assert.match(core, /finish\(false,'ngoài cửa sổ 05-17h, nhả job untimed tới sáng'\);/);
  assert.match(core, /const vnHour=Number\(vnTime\(\)\?\.hour\);\n    if\(Number\.isFinite\(vnHour\)&&\(vnHour<5\|\|vnHour>=17\)\)\n      return \{handled:false,reason:'night_pause_untimed_daily'\};/);
  assert.doesNotMatch(engine, /night_pause_untimed_daily/);
});

test('tick 03 ngoài 05-17h chỉ chạy timed/boss, 04 không còn tick daily trùng', () => {
  const tick = slice(core, 'function tick() {', 'function stop() {');
  assert.match(tick, /const vnHour=Number\(vnTime\(\)\?\.hour\);\n    if\(Number\.isFinite\(vnHour\)&&\(vnHour<5\|\|vnHour>=17\)\)\{/);
  assert.match(tick, /if\(!job\)\{[\s\S]*?dispatchFixedWindowV102\(now\(\),vnTime\(\)\)/);
  assert.match(tick, /if\(!job\)\{[\s\S]*?dispatchBoss\(now\(\)\)/);
  assert.doesNotMatch(engine, /Number\.isFinite\(vnHour\)/);
});

test('begin() là choke-point: untimed (trừ boss) ngoài 05-17h không tạo job', () => {
  assert.match(core, /function begin\(type, step, target=\{\}\) \{\n(?:\n)?    const vnHour=Number\(vnTime\(\)\?\.hour\);\n    if\(!TIMED_JOB_TYPES\.includes\(type\)&&!BOSS_JOB_TYPES\.includes\(type\)&&Number\.isFinite\(vnHour\)&&\(vnHour<5\|\|vnHour>=17\)\)return false;/);
  assert.match(core, /if\(!begin\(type,'entering',target\)\)return( false)?;/);
  assert.doesNotMatch(engine, /function begin\(type, step, target=\{\}\) \{/);
});

test('follow: job timed ngoài mọi slot + ân hạn 15p và tuổi >2h tự nhả', () => {
  assert.match(core, /const TIMED_SLOTS=\{tientuyen:\[\[720,745\],\[1290,1320\]\],lanhdia:\[\[750,765\]\],daotri:\[\[1140,1170\]\],vinhdu:\[\[1185,1200\]\],tula:\[\[1230,1245\]\],dinhcao:\[\[1260,1290\]\],honghoang:\[\[690,720\],\[1245,1260\]\]\};/);
  assert.match(core, /if\(staleTimedJob\(j,t\)\)return finish\(false,'job timed quá slot \+ ân hạn, tự nhả'\);/);
  assert.doesNotMatch(engine, /const TIMED_SLOTS=/);
});

test('remainingWork: job timed quá slot tự nhả, không báo actionable current_job', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /if\(job&&staleTimedJob\(job,at\)\)\{finish\(false,'job timed quá slot \+ ân hạn, tự nhả'\);\}/);
  assert.match(core, /function staleTimedJob\(j,t\)\{/);
  assert.doesNotMatch(engine, /function staleTimedJob\(/);
});

test('status: nhả job ma quá slot/đêm trước khi báo, 04 không còn bản sao', () => {
  assert.match(core, /function releaseStaleJob\(\)\{/);
  assert.match(core, /function status\(print=false\) \{\n    releaseStaleJob\(\);/);
  assert.match(core, /quickState:__captureESMFunction\(/);
  assert.doesNotMatch(engine, /quickState:__captureESMFunction\(/);
  assert.doesNotMatch(engine, /function releaseStaleJob\(/);
});

test('dispatch/redDotTick: nhả job ma trước khi xét job mới', () => {
  assert.ok(core.slice(core.indexOf('function redDotTick(){')).slice(0,400).includes('releaseStaleJob();'));
  assert.ok(core.slice(core.indexOf('function dispatch() {')).slice(0,400).includes('releaseStaleJob();'));
  assert.doesNotMatch(engine, /function redDotTick\(/);
});

test('remainingWork: unknownSince prune mốc cũ hơn 1 ngày', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /for\(const \[k,first\] of unknownSince\)if\(at-first>86400000\)unknownSince\.delete\(k\);/);
});

test('status: blocks/due chỉ báo mốc còn hiệu lực, prune mốc hết hạn', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /for\(const k of Object\.keys\(blocks\)\)if\(blocks\[k\]<=now\(\)\)delete blocks\[k\];/);
  assert.match(fn, /blocks:\{\.\.\.blocks\},/);
  assert.match(fn, /due:Object\.fromEntries\(Object\.entries\(due\)\.filter\(\(\[,v\]\)=>v>now\(\)\)\),/);
});

test('completed: reset theo ngày game 05:00, không tích luỹ vô hạn', () => {
  assert.match(core, /let completedDay='';/);
  assert.match(core, /function syncCompletedDay\(\)\{const c=vnClock\(\),k=c\.h<5\?new Date\(Date\.UTC\(c\.y,c\.m-1,c\.d-1\)\)\.toISOString\(\)\.slice\(0,10\):c\.dateKey;if\(completedDay!==k\)\{completedDay=k;for\(const x of Object\.keys\(completed\)\)delete completed\[x\];\}\}/);
  assert.doesNotMatch(engine, /let completedDay='';/);
});

test('jobWatchdog: prune watchdogFails cũ hơn 1 giờ', () => {
  assert.match(core, /for\(const k of Object\.keys\(watchdogFails\)\)if\(t-watchdogFails\[k\]\.at>3600000\)delete watchdogFails\[k\];/);
  assert.doesNotMatch(engine, /watchdogFails/);
});

test('deferred job: quá 2h hoặc quá slot/đêm thì bỏ, không resume ma', () => {
  const fn = slice(core, 'function resumeDeferredRedDotJob(){', 'function redDotTick(){');
  assert.match(fn, /if\(now\(\)-deferredRedDotJob\.started>7200000\|\|staleTimedJob\(deferredRedDotJob,now\(\)\)\)\{deferredRedDotJob=null;return false;\}/);
});

test('redDotDispatch cooldown trả nextAt; status báo deferred còn sống', () => {
  assert.match(core, /return \{handled:false,reason:'red_dot_dispatch_cooldown',nextAt:redDotNextAt\[id\]\};/);
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deferredJob:deferredRedDotJob\?\.type\|\|null,/);
  assert.match(fn, /redDotNextAt:Object\.fromEntries\(Object\.entries\(redDotNextAt\)\.filter\(\(\[,v\]\)=>v>now\(\)\)\),/);
});

test('remainingWork untimed: ngoài 05-17h deferred night, không actionable đêm', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /const vnHour=Number\(vnTime\(\)\?\.hour\);\n        if\(Number\.isFinite\(vnHour\)&&\(vnHour<5\|\|vnHour>=17\)\)\{add\(id,label,'deferred','night_pause_untimed_daily',at\+\(\(300-minute\+1440\)%1440\)\*60000\);return;\}/);
});

test('remainingWork đêm: nextAt đúng 05:00 kế tiếp, không mốc 1h tuỳ tiện', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /'night_pause_untimed_daily',at\+\(\(300-minute\+1440\)%1440\)\*60000/);
  assert.doesNotMatch(fn, /'night_pause_untimed_daily',at\+3600000/);
});

test('unknown stale: đã chờ 10p thì recheck 60s, không chờ thêm 10p', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /else if\(at-first>600000\)\{state='deferred';nextAt=at\+60000;/);
});

test('status: báo unknown đang chờ + ngày completed', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unknownSince:Object\.fromEntries\(unknownSince\),/);
  assert.match(fn, /completedDay,/);
});

test('status: quest native snapshot từ _FIt (taskInfo/lastAward/finished)', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /questNative:\(\(\)=>\{const m=_Ba\?\._zIt\?\._FIt\?\.ins;return m\?\{taskInfo:m\.taskInfo\?\?null,lastAward:m\.getLastGotAwardTaskId\?\.\(\)\?\?null,finished:m\.taskInfo\?m\.isTaskFinished\?\.\(m\.taskInfo\[0\]\)\?\?null:null\}:null;\}\)\(\),/);
});

test('status: cpSceneState native cho type timed', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /cpSceneStates:Object\.fromEntries\(\[21,68,44,22\]\.map\(t=>\[t,boss\(\)\?\.getCpSceneStateByType\?\.\(t\)\?\?null\]\)\),/);
});

test('redDotNextAt: không còn id 53 dead không đường dispatch', () => {
  assert.match(core, /const redDotNextAt=\{36:0,37:0,44:0,377:0\};/);
});

test('status: vnClock snapshot để đối chiếu slot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /vnClock:vnClock\(\),/);
});

test('status: jobAgeMs đo tuổi job hiện tại', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /jobAgeMs:job\?now\(\)-job\.started:null,/);
});

test('status: scene/common snapshot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /scene:scene\(\),common:common\(\),/);
});

test('status: completedCount tổng việc xong hôm nay', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /completedCount:Object\.values\(completed\)\.reduce\(\(a,b\)=>a\+b,0\),/);
});

test('status: watchdogFails còn hiệu lực', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /watchdogFails:\{\.\.\.watchdogFails\},/);
});

test('status: dueCount/blocksCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /dueCount:Object\.values\(due\)\.filter\(v=>v>now\(\)\)\.length,/);
  assert.match(fn, /blocksCount:Object\.keys\(blocks\)\.length,/);
});

test('status: unknownCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unknownCount:unknownSince\.size,/);
});

test('status: redDotCooldownCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /redDotCooldownCount:Object\.values\(redDotNextAt\)\.filter\(v=>v>now\(\)\)\.length,/);
});

test('status: summary một dòng job/done/unknown/urgent', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /summary:`job=\$\{job\?\.type\|\|'none'\} done=\$\{Object\.values\(completed\)\.reduce\(\(a,b\)=>a\+b,0\)\} unknown=\$\{unknownSince\.size\} urgent=\$\{rwItems\.filter\(i=>i\.slackMs<900000\)\.length\} timed=/);
});

test('status: health ok/warn theo unknown/watchdog/urgent', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /health:unknownSince\.size\|\|Object\.keys\(watchdogFails\)\.length\|\|\(job&&now\(\)-job\.started>300000\)\|\|rwItems\.some\(i=>i\.slackMs<900000\)\|\|now\(\)-rw\.at>rw\.ttlMs\?'warn':'ok',/);
});

test('status: nextDueInMs sớm nhất', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /nextDueInMs:Math\.min\(\.\.\.Object\.values\(due\)\.filter\(v=>v>now\(\)\),Infinity\)===Infinity\?null:Math\.min\(\.\.\.Object\.values\(due\)\.filter\(v=>v>now\(\)\)\)-now\(\),/);
});

test('remainingWork: item có planner fields release/deadline/duration/ev cho planner làn 21', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /const plan=\(\)=>\{/);
  assert.match(fn, /deadlineAt=at\+Math\.max\(0,endMinute-minute\)\*60000/);
  assert.match(fn, /items\.push\(\{id,label,state,reason,nextAt,owner:'daily',\.\.\.plan\(\)\}\);/);
});

test('duration planner: EWMA học từ finish ok, plan dùng learned + samples', () => {
  assert.match(core, /const learnedDuration=new Map\(\);/);
  const fin = slice(core, 'function finish(ok, msg, blockFor=0) {', 'function blocked(k)');
  assert.match(fin, /if\(job\?\.started&&!\/tự nhả\|nhả job\/\.test\(msg\)\)\{const d=now\(\)-job\.started;if\(d>=1000&&d<=7200000\)\{const p=learnedDuration\.get\(k\);learnedDuration\.set\(k,p\?\{ms:Math\.round\(p\.ms\*0\.65\+d\*0\.35\),n:p\.n\+1\}:\{ms:d,n:1\}\);\}\}/);
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /const learned=learnedDuration\.get\(id\);if\(learned\)durationMs=Math\.min\(Math\.max\(learned\.ms,60000\),durationMs\*1\.5\);/);
  assert.match(fn, /durationSamples:learned\?\.n\|\|0/);
});

test('status: learnedJobs + durationSamples cho planner gate', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /learnedJobs:learnedDuration\.size,/);
  assert.match(fn, /durationSamples:\[\.\.\.learnedDuration\.values\(\)\]\.reduce\(\(a,v\)=>a\+v\.n,0\),/);
});

test('EV planner: successRate EWMA từ finish, ev chiết khấu theo tỉ lệ thật', () => {
  assert.match(core, /const successRate=new Map\(\);/);
  const fin = slice(core, 'function finish(ok, msg, blockFor=0) {', 'function blocked(k)');
  assert.match(fin, /\{const p=successRate\.get\(k\),v=ok\?1:0;successRate\.set\(k,p\?\{rate:p\.rate\*0\.8\+v\*0\.2,n:p\.n\+1\}:\{rate:v,n:1\}\);\}/);
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /const sr=successRate\.get\(id\);if\(sr\)ev=Math\.round\(ev\*\(0\.5\+0\.5\*sr\.rate\)\*10\)\/10;/);
  assert.match(fn, /successRate:sr\?Math\.round\(sr\.rate\*100\)\/100:null,successSamples:sr\?\.n\|\|0/);
});

test('status: avgSuccessRate + successSamples tổng', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgSuccessRate:successRate\.size\?Math\.round\(\[\.\.\.successRate\.values\(\)\]\.reduce\(\(a,v\)=>a\+v\.rate,0\)\/successRate\.size\*100\)\/100:null,/);
  assert.match(fn, /successSamples:\[\.\.\.successRate\.values\(\)\]\.reduce\(\(a,v\)=>a\+v\.n,0\),/);
});

test('item planner: slackMs + feasible từ deadline/release/duration', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /const releaseAt=nextAt\?\?at,deadlineAt=at\+Math\.max\(0,endMinute-minute\)\*60000,slackMs=Math\.round\(deadlineAt-releaseAt-durationMs\);/);
  assert.match(fn, /slackMs,feasible:slackMs>=0/);
});

test('status: urgentCount/minSlackMs từ remainingWork actionable', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwItems=rwAll\.filter\(i=>i\.state==='actionable'\)/);
  assert.match(fn, /urgentCount:rwItems\.filter\(i=>i\.slackMs<900000\)\.length,/);
  assert.match(fn, /minSlackMs:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.slackMs\)\):null,/);
});

test('tình huống: finish nhả job (tự nhả/nhả job) không tính vào successRate', () => {
  const fin = slice(core, 'function finish(ok, msg, blockFor=0) {', 'function blocked(k)');
  assert.match(fin, /if\(job&&!\/tự nhả\|nhả job\/\.test\(msg\)\)\{const p=successRate\.get\(k\),v=ok\?1:0;/);
});

test('tình huống: status infeasibleCount đếm actionable slack<0', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /infeasibleCount:rwItems\.filter\(i=>!i\.feasible\)\.length,/);
});

test('tình huống: begin timed còn <2p trong slot thì không vào futile', () => {
  const fn = slice(core, 'function begin(type, step, target={}) {', 'function finish(ok, msg, blockFor=0) {');
  assert.match(fn, /if\(TIMED_SLOTS\[type\]\)\{const c=vnClock\(\),minute=c\.h\*60\+c\.min\+c\.sec\/60;if\(TIMED_SLOTS\[type\]\.some\(\(\[a,b\]\)=>minute>=a&&minute<b&&b-minute<2\)\)return false;\}/);
});

test('item planner: rank EXP 3, big timed 5, daily thường 30', () => {
  const fn = slice(core, 'function remainingWork(){', 'function status(print=false) {');
  assert.match(fn, /rank:id==='exp'\?3:slots\?5:30,/);
});

test('tình huống hai timed chồng: status timedOverlap + nextTimedId EDF', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /timedOverlap:rwItems\.filter\(i=>i\.rank===5\)\.length,/);
  assert.match(fn, /nextTimedId:rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.id\|\|null,/);
});

test('tình huống job fail mãi: duration vẫn có mẫu từ finish fail thật', () => {
  const fin = slice(core, 'function finish(ok, msg, blockFor=0) {', 'function blocked(k)');
  assert.match(fin, /if\(job\?\.started&&!\/tự nhả\|nhả job\/\.test\(msg\)\)\{const d=now\(\)-job\.started;/);
});

test('tình huống reset 05:00: completed cắt theo game-day, không nửa đêm', () => {
  assert.match(core, /function syncCompletedDay\(\)\{const c=vnClock\(\),k=c\.h<5\?new Date\(Date\.UTC\(c\.y,c\.m-1,c\.d-1\)\)\.toISOString\(\)\.slice\(0,10\):c\.dateKey;/);
});

test('status msToReset05: đếm ngược reset 05:00 VN', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /msToReset05:\(\(300-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000,/);
});

test('tình huống status side-effect: ghostReleases đếm finish nhả job', () => {
  assert.match(core, /let ghostReleases=0;/);
  const fin = slice(core, 'function finish(ok, msg, blockFor=0) {', 'function blocked(k)');
  assert.match(fin, /if\(\/tự nhả\|nhả job\/\.test\(msg\)\)ghostReleases\+\+;/);
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /ghostReleases,/);
});

test('tình huống unknown chặn timed urgent: status unknownBlockingTimed', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unknownBlockingTimed:unknownSince\.size>0&&rwItems\.some\(i=>i\.rank===5&&i\.slackMs<900000\),/);
});

test('tình huống timed qua reset: status timedCrossReset', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /timedCrossReset:rwItems\.some\(i=>i\.rank===5&&i\.deadlineAt>now\(\)\+\(\(300-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000\),/);
});

test('summary thêm timed=nextTimedId EDF', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /urgent=\$\{rwItems\.filter\(i=>i\.slackMs<900000\)\.length\} timed=\$\{rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.id\|\|'none'\}/);
});

test('tình huống panel kẹt: status jobStuck khi job tuổi >5p', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /jobStuck:!!job&&now\(\)-job\.started>300000,/);
});

test('summary thêm ghost=ghostReleases', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /timed=\$\{rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.id\|\|'none'\} ghost=\$\{ghostReleases\} health=/);
});

test('tình huống lease cướp-trả: status deferredAgeMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deferredAgeMs:deferredRedDotJob\?now\(\)-deferredRedDotJob\.started:null,/);
});

test('health warn khi jobStuck', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /health:unknownSince\.size\|\|Object\.keys\(watchdogFails\)\.length\|\|\(job&&now\(\)-job\.started>300000\)\|\|rwItems\.some\(i=>i\.slackMs<900000\)\|\|now\(\)-rw\.at>rw\.ttlMs\?'warn':'ok',/);
});

test('tình huống remainingWork lệch server: status serverDriftMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /serverDriftMs:serverMs\(\)-Date\.now\(\),/);
});

test('summary thêm health', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /ghost=\$\{ghostReleases\} health=\$\{unknownSince\.size\|\|Object\.keys\(watchdogFails\)\.length\|\|\(job&&now\(\)-job\.started>300000\)\|\|rwItems\.some\(i=>i\.slackMs<900000\)\|\|now\(\)-rw\.at>rw\.ttlMs\?'warn':'ok'\} drift=/);
});

test('tình huống quest xong panel chưa cập nhật: status unknownOldestMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unknownOldestMs:unknownSince\.size\?now\(\)-Math\.min\(\.\.\.unknownSince\.values\(\)\):null,/);
});

test('summary thêm drift', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /health=\$\{unknownSince\.size\|\|Object\.keys\(watchdogFails\)\.length\|\|\(job&&now\(\)-job\.started>300000\)\|\|rwItems\.some\(i=>i\.slackMs<900000\)\|\|now\(\)-rw\.at>rw\.ttlMs\?'warn':'ok'\} drift=\$\{serverMs\(\)-Date\.now\(\)\} unknown=/);
});

test('tình huống lượt hết nửa chừng: status blocksLongestMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /blocksLongestMs:Object\.keys\(blocks\)\.length\?Math\.max\(\.\.\.Object\.values\(blocks\)\)-now\(\):null,/);
});

test('summary thêm unknown', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /drift=\$\{serverMs\(\)-Date\.now\(\)\} unknown=\$\{unknownSince\.size\} next=/);
});

test('tình huống timed chen: status nextTimedInMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /nextTimedInMs:rwItems\.filter\(i=>i\.rank===5\)\.length\?Math\.min\(\.\.\.rwItems\.filter\(i=>i\.rank===5\)\.map\(i=>i\.releaseAt\)\)-now\(\):null,/);
});

test('summary thêm next', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unknown=\$\{unknownSince\.size\} next=\$\{rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.id\|\|'none'\} job=/);
});

test('tình huống quest NPC đổi map: status jobStepAgeMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /jobStepAgeMs:job\?now\(\)-job\.at:null,/);
});

test('summary thêm job', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /next=\$\{rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.id\|\|'none'\} job=\$\{job\?\.type\|\|'none'\} deferred=/);
});

test('tình huống thí luyện chờ lease: status deferredStepAgeMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deferredStepAgeMs:deferredRedDotJob\?now\(\)-deferredRedDotJob\.at:null,/);
});

test('summary thêm deferred', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /job=\$\{job\?\.type\|\|'none'\} deferred=\$\{deferredRedDotJob\?\.type\|\|'none'\} close=/);
});

test('tình huống reset sát: status msToClose17', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /msToClose17:\(\(1020-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000,/);
});

test('summary thêm close', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deferred=\$\{deferredRedDotJob\?\.type\|\|'none'\} close=\$\{\(\(1020-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000\} reset=/);
});

test('tình huống quest mất target/kẹt map lạ: status jobDeadMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /jobDeadMs:job&&job\.deadAt\?now\(\)-job\.deadAt:null,/);
});

test('summary thêm reset', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /close=\$\{\(\(1020-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000\} reset=\$\{\(\(300-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000\} done=/);
});

test('tình huống daily idle map lạ: status idleUntilMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /idleUntilMs:Math\.max\(0,idleUntil-now\(\)\),/);
});

test('summary thêm done', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /reset=\$\{\(\(300-\(vnClock\(\)\.h\*60\+vnClock\(\)\.min\)\+1440\)%1440\)\*60000\} done=\$\{Object\.values\(completed\)\.reduce\(\(a,b\)=>a\+b,0\)\} types=/);
});

test('tình huống thí luyện/daily chờ thưởng: status completedTypes', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /completedTypes:Object\.keys\(completed\)\.length,/);
});

test('summary thêm types', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /done=\$\{Object\.values\(completed\)\.reduce\(\(a,b\)=>a\+b,0\)\} types=\$\{Object\.keys\(completed\)\.length\} act=/);
});

test('tình huống daily idle còn việc: status actionableCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /actionableCount:rwItems\.length,/);
});

test('summary thêm act', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /types=\$\{Object\.keys\(completed\)\.length\} act=\$\{rwItems\.length\} def=/);
});

test('tình huống quest kẹt remainingWork: status deferredCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwItems=rwAll\.filter\(i=>i\.state==='actionable'\)/);
  assert.match(fn, /deferredCount:rwAll\.filter\(i=>i\.state==='deferred'\)\.length,/);
});

test('summary thêm def', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /act=\$\{rwItems\.length\} def=\$\{rwAll\.filter\(i=>i\.state==='deferred'\)\.length\} rw=/);
});

test('tình huống lease daily bị cướp: status doneCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /doneCount:rwAll\.filter\(i=>i\.state==='done'\)\.length,/);
});

test('summary thêm rw', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /def=\$\{rwAll\.filter\(i=>i\.state==='deferred'\)\.length\} rw=\$\{rwAll\.length\} exc=/);
});

test('tình huống reset sát: status excludedCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /excludedCount:rwAll\.filter\(i=>i\.state==='excluded'\)\.length,/);
});

test('summary thêm exc', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rw=\$\{rwAll\.length\} exc=\$\{rwAll\.filter\(i=>i\.state==='excluded'\)\.length\} unk=/);
});

test('tình huống quest unknown map: status unknownRwCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unknownRwCount:rwAll\.filter\(i=>i\.state==='unknown'\)\.length,/);
});

test('summary thêm unk', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /exc=\$\{rwAll\.filter\(i=>i\.state==='excluded'\)\.length\} unk=\$\{rwAll\.filter\(i=>i\.state==='unknown'\)\.length\} qual=/);
});

test('tình huống daily nhường big event: status rwQuality', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /const rw=remainingWork\(\),rwAll=rw\.items,/);
  assert.match(fn, /rwQuality:rw\.quality,/);
});

test('summary thêm qual', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /unk=\$\{rwAll\.filter\(i=>i\.state==='unknown'\)\.length\} qual=\$\{rw\.quality\} why=/);
});

test('tình huống panel thí luyện: status rwUnknownReason', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwUnknownReason:rw\.unknownReason\?\?null,/);
});

test('summary thêm why', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /qual=\$\{rw\.quality\} why=\$\{rw\.unknownReason\?\?'none'\} ttl=/);
});

test('tình huống reset giữa chừng: status rwTtlMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwTtlMs:rw\.ttlMs,/);
});

test('summary thêm ttl', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /why=\$\{rw\.unknownReason\?\?'none'\} ttl=\$\{rw\.ttlMs\} src=/);
});

test('tình huống alt offline: status rwSource', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwSource:rw\.source,/);
});

test('summary thêm src', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /ttl=\$\{rw\.ttlMs\} src=\$\{rw\.source\} actor=/);
});

test('tình huống lease kẹt: status rwActor', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwActor:rw\.actor,/);
});

test('summary thêm actor', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /src=\$\{rw\.source\} actor=\$\{rw\.actor\?\?'none'\} rwage=/);
});

test('tình huống panel thí luyện: status rwAtAgeMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwAtAgeMs:now\(\)-rw\.at,/);
});

test('summary thêm rwage', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /actor=\$\{rw\.actor\?\?'none'\} rwage=\$\{now\(\)-rw\.at\} fresh=/);
});

test('tình huống reset sát: status rwFresh', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwFresh:now\(\)-rw\.at<=rw\.ttlMs,/);
});

test('summary thêm fresh', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rwage=\$\{now\(\)-rw\.at\} fresh=\$\{now\(\)-rw\.at<=rw\.ttlMs\} trank=/);
});

test('tình huống quest kẹt: health warn khi rw stale', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /health:unknownSince\.size\|\|Object\.keys\(watchdogFails\)\.length\|\|\(job&&now\(\)-job\.started>300000\)\|\|rwItems\.some\(i=>i\.slackMs<900000\)\|\|now\(\)-rw\.at>rw\.ttlMs\?'warn':'ok',/);
});

test('summary health đồng bộ stale', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /health=\$\{unknownSince\.size\|\|Object\.keys\(watchdogFails\)\.length\|\|\(job&&now\(\)-job\.started>300000\)\|\|rwItems\.some\(i=>i\.slackMs<900000\)\|\|now\(\)-rw\.at>rw\.ttlMs\?'warn':'ok'\} drift=/);
});

test('tình huống daily nhường event: status nextTimedRank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /nextTimedRank:rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.rank\?\?null,/);
});

test('summary thêm trank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /fresh=\$\{now\(\)-rw\.at<=rw\.ttlMs\} trank=\$\{rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.rank\?\?'none'\} tcount=/);
});

test('tình huống thí luyện còn lượt: status timedCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /timedCount:rwItems\.filter\(i=>i\.rank===5\)\.length,/);
});

test('summary thêm tcount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /trank=\$\{rwItems\.filter\(i=>i\.rank===5\)\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[0\]\?\.rank\?\?'none'\} tcount=\$\{rwItems\.filter\(i=>i\.rank===5\)\.length\} dcount=/);
});

test('tình huống kẹt không target: status dailyCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /dailyCount:rwItems\.filter\(i=>i\.rank===30\)\.length,/);
});

test('summary thêm dcount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /tcount=\$\{rwItems\.filter\(i=>i\.rank===5\)\.length\} dcount=\$\{rwItems\.filter\(i=>i\.rank===30\)\.length\} minrank=/);
});

test('tình huống reset 05:00: status minRank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minRank:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.rank\)\):null,/);
});

test('summary thêm minrank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /dcount=\$\{rwItems\.filter\(i=>i\.rank===30\)\.length\} minrank=\$\{rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.rank\)\):'none'\} maxrank=/);
});

test('tình huống lease hết hạn: status maxRank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxRank:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.rank\)\):null,/);
});

test('summary thêm maxrank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minrank=\$\{rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.rank\)\):'none'\} maxrank=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.rank\)\):'none'\} rspread=/);
});

test('tình huống quest-first: status rankSpread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rankSpread:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.rank\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.rank\)\):null,/);
});

test('summary thêm rspread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxrank=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.rank\)\):'none'\} rspread=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.rank\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.rank\)\):'none'\} avgrank=/);
});

test('tình huống thí luyện mọi map: status avgRank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgRank:rwItems\.length\?rwItems\.reduce\(\(a,i\)=>a\+i\.rank,0\)\/rwItems\.length:null,/);
});

test('summary thêm avgrank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rspread=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.rank\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.rank\)\):'none'\} avgrank=\$\{rwItems\.length\?\(rwItems\.reduce\(\(a,i\)=>a\+i\.rank,0\)\/rwItems\.length\)\.toFixed\(1\):'none'\} ev=/);
});

test('tình huống reset 05:00: status evTotal', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /evTotal:rwItems\.reduce\(\(a,i\)=>a\+\(i\.ev\|\|0\),0\),/);
});

test('summary thêm ev', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgrank=\$\{rwItems\.length\?\(rwItems\.reduce\(\(a,i\)=>a\+i\.rank,0\)\/rwItems\.length\)\.toFixed\(1\):'none'\} ev=\$\{rwItems\.reduce\(\(a,i\)=>a\+\(i\.ev\|\|0\),0\)\.toFixed\(1\)\} dur=/);
});

test('tình huống panel mở sẵn: status durationTotalMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /durationTotalMs:rwItems\.reduce\(\(a,i\)=>a\+\(i\.durationMs\|\|0\),0\),/);
});

test('summary thêm dur', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /ev=\$\{rwItems\.reduce\(\(a,i\)=>a\+\(i\.ev\|\|0\),0\)\.toFixed\(1\)\} dur=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.durationMs\|\|0\),0\)\/60000\)\}m slack=/);
});

test('tình huống lease scene: status slackTotalMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /slackTotalMs:rwItems\.reduce\(\(a,i\)=>a\+\(i\.slackMs\|\|0\),0\),/);
});

test('summary thêm slack', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /dur=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.durationMs\|\|0\),0\)\/60000\)\}m slack=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.slackMs\|\|0\),0\)\/60000\)\}m feas=/);
});

test('tình huống quest kẹt NPC: status feasibleCount', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /feasibleCount:rwItems\.filter\(i=>i\.feasible\)\.length,/);
});

test('summary thêm feas', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /slack=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.slackMs\|\|0\),0\)\/60000\)\}m feas=\$\{rwItems\.filter\(i=>i\.feasible\)\.length\} deadline=/);
});

test('tình huống big event chen: status nextDeadlineMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /nextDeadlineMs:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-now\(\):null,/);
});

test('summary thêm deadline', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /feas=\$\{rwItems\.filter\(i=>i\.feasible\)\.length\} deadline=\$\{rwItems\.length\?Math\.round\(\(Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-now\(\)\)\/60000\)\+'m':'none'\} last=/);
});

test('tình huống out-of-turns: status lastDeadlineMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /lastDeadlineMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-now\(\):null,/);
});

test('summary thêm last', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deadline=\$\{rwItems\.length\?Math\.round\(\(Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-now\(\)\)\/60000\)\+'m':'none'\} last=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-now\(\)\)\/60000\)\+'m':'none'\} spread=/);
});

test('tình huống thí luyện dưới big event: status deadlineSpreadMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deadlineSpreadMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\):null,/);
});

test('summary thêm spread tổng kết 150 vòng', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /last=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-now\(\)\)\/60000\)\+'m':'none'\} spread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)\)\/60000\)\+'m':'none'\} relspread=/);
});

test('tình huống reset 05:00: status releaseSpreadMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /releaseSpreadMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.releaseAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.releaseAt\)\):null,/);
});

test('summary thêm relspread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /spread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt\)\)\)\/60000\)\+'m':'none'\} relspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.releaseAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.releaseAt\)\)\)\/60000\)\+'m':'none'\} evspread=/);
});

test('tình huống lease scene: status evSpread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /evSpread:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):null,/);
});

test('summary thêm evspread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /relspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.releaseAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.releaseAt\)\)\)\/60000\)\+'m':'none'\} evspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\)\)\*10\)\/10:'none'\} durspread=/);
});

test('tình huống quest kẹt NPC: status durationSpreadMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /durationSpreadMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\):null,/);
});

test('summary thêm durspread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /evspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\)\)\*10\)\/10:'none'\} durspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)\)\/60000\)\+'m':'none'\} slackspread=/);
});

test('tình huống big event chen thí luyện: status slackSpreadMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /slackSpreadMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\):null,/);
});

test('summary thêm slackspread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /durspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)\)\/60000\)\+'m':'none'\} slackspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)\)\/60000\)\+'m':'none'\} succspread=/);
});

test('tình huống panel thí luyện mở sẵn: status successSpread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /successSpread:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):null,/);
});

test('summary thêm succspread tổng kết 160 vòng', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /slackspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)\)\/60000\)\+'m':'none'\} succspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\)\)\*100\)\/100:'none'\} winspread=/);
});

test('tình huống reset 05:00-17:00: status windowSpreadMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /windowSpreadMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\):null,/);
});

test('summary thêm winspread', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /succspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\)\)\*100\)\/100:'none'\} winspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)\)\/60000\)\+'m':'none'\} avgwin=/);
});

test('tình huống lease scene đổi map: status avgWindowMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgWindowMs:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-i\.releaseAt\),0\)\/rwItems\.length\):null,/);
});

test('summary thêm avgwin', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /winspread=\$\{rwItems\.length\?Math\.round\(\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)-Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)\)\/60000\)\+'m':'none'\} avgwin=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-i\.releaseAt\),0\)\/rwItems\.length\/60000\)\+'m':'none'\} avgsl=/);
});

test('tình huống quest mất target: status avgSlackMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgSlackMs:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.slackMs\|\|0\),0\)\/rwItems\.length\):null,/);
});

test('summary thêm avgsl', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgwin=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-i\.releaseAt\),0\)\/rwItems\.length\/60000\)\+'m':'none'\} avgsl=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.slackMs\|\|0\),0\)\/rwItems\.length\/60000\)\+'m':'none'\} avgdur=/);
});

test('tình huống alt offline: status avgDurationMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgDurationMs:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.durationMs\|\|0\),0\)\/rwItems\.length\):null,/);
});

test('summary thêm avgdur', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgsl=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.slackMs\|\|0\),0\)\/rwItems\.length\/60000\)\+'m':'none'\} avgdur=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.durationMs\|\|0\),0\)\/rwItems\.length\/60000\)\+'m':'none'\} avgev=/);
});

test('tình huống popup chen ngang: status avgEv', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgEv:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.ev\|\|0\),0\)\/rwItems\.length\*100\)\/100:null,/);
});

test('summary thêm avgev tổng kết 170 vòng', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgdur=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.durationMs\|\|0\),0\)\/rwItems\.length\/60000\)\+'m':'none'\} avgev=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.ev\|\|0\),0\)\/rwItems\.length\*100\)\/100:'none'\} avgsucc=/);
});

test('tình huống farm đang dở: status avgSuccess', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgSuccess:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.successRate\|\|0\),0\)\/rwItems\.length\*100\)\/100:null,/);
});

test('summary thêm avgsucc', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgev=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.ev\|\|0\),0\)\/rwItems\.length\*100\)\/100:'none'\} avgsucc=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.successRate\|\|0\),0\)\/rwItems\.length\*100\)\/100:'none'\} maxev=/);
});

test('tình huống thí luyện hết lượt giữa chừng: status maxEv', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxEv:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):null,/);
});

test('summary thêm maxev', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgsucc=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.successRate\|\|0\),0\)\/rwItems\.length\*100\)\/100:'none'\} maxev=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):'none'\} minev=/);
});

test('tình huống reset 05:00: status minEv', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minEv:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):null,/);
});

test('summary thêm minev', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxev=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):'none'\} minev=\$\{rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):'none'\} maxsucc=/);
});

test('tình huống lease scene: status maxSuccess', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxSuccess:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):null,/);
});

test('summary thêm maxsucc', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minev=\$\{rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.ev\|\|0\)\):'none'\} maxsucc=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):'none'\} minsucc=/);
});

test('tình huống quest kẹt: status minSuccess', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minSuccess:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):null,/);
});

test('summary thêm minsucc', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxsucc=\$\{rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):'none'\} minsucc=\$\{rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):'none'\} maxdur=/);
});

test('tình huống thí luyện mọi map: status maxDurationMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxDurationMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\):null,/);
});

test('summary thêm maxdur', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minsucc=\$\{rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.successRate\|\|0\)\):'none'\} maxdur=\$\{rwItems\.length\?Math\.round\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)\/60000\):'none'\}m mindig=/);
});

test('tình huống reset 05:00: status minDurationMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minDurationMs:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\):null,/);
});

test('summary thêm mindig', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxdur=\$\{rwItems\.length\?Math\.round\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)\/60000\):'none'\}m mindig=\$\{rwItems\.length\?Math\.round\(Math\.min\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)\/60000\):'none'\}m maxsl=/);
});

test('tình huống lease scene: status maxSlackMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxSlackMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\):null,/);
});

test('summary thêm maxsl', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /mindig=\$\{rwItems\.length\?Math\.round\(Math\.min\(\.\.\.rwItems\.map\(i=>i\.durationMs\|\|0\)\)\/60000\):'none'\}m maxsl=\$\{rwItems\.length\?Math\.round\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)\/60000\):'none'\}m maxwin=/);
});

test('tình huống quest kẹt: status maxWindowMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxWindowMs:rwItems\.length\?Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\):null,/);
});

test('summary thêm maxwin', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxsl=\$\{rwItems\.length\?Math\.round\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.slackMs\|\|0\)\)\/60000\):'none'\}m maxwin=\$\{rwItems\.length\?Math\.round\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)\/60000\):'none'\}m minwin=/);
});

test('tình huống thí luyện mọi map: status minWindowMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minWindowMs:rwItems\.length\?Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\):null,/);
});

test('summary thêm minwin', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /maxwin=\$\{rwItems\.length\?Math\.round\(Math\.max\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)\/60000\):'none'\}m minwin=\$\{rwItems\.length\?Math\.round\(Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)\/60000\):'none'\}m wintot=/);
});

test('tình huống reset 05:00: status windowTotalMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /windowTotalMs:rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-i\.releaseAt\),0\),/);
});

test('summary thêm wintot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /minwin=\$\{rwItems\.length\?Math\.round\(Math\.min\(\.\.\.rwItems\.map\(i=>i\.deadlineAt-i\.releaseAt\)\)\/60000\):'none'\}m wintot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-i\.releaseAt\),0\)\/60000\)\}m ranktot=/);
});

test('tình huống lease scene: status rankTotal', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /rankTotal:rwItems\.reduce\(\(a,i\)=>a\+i\.rank,0\),/);
});

test('summary thêm ranktot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /wintot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-i\.releaseAt\),0\)\/60000\)\}m ranktot=\$\{rwItems\.reduce\(\(a,i\)=>a\+i\.rank,0\)\} succtot=/);
});

test('tình huống quest kẹt: status successTotal', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /successTotal:Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.successRate\|\|0\),0\)\*100\)\/100,/);
});

test('summary thêm succtot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /ranktot=\$\{rwItems\.reduce\(\(a,i\)=>a\+i\.rank,0\)\} succtot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.successRate\|\|0\),0\)\*100\)\/100\} deadtot=/);
});

test('tình huống thí luyện mọi map: status deadlineTotalMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deadlineTotalMs:rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-now\(\)\),0\),/);
});

test('summary thêm deadtot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /succtot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.successRate\|\|0\),0\)\*100\)\/100\} deadtot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-now\(\)\),0\)\/60000\)\}m reltot=/);
});

test('tình huống reset 05:00: status releaseTotalMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /releaseTotalMs:rwItems\.reduce\(\(a,i\)=>a\+\(i\.releaseAt-now\(\)\),0\),/);
});

test('summary thêm reltot', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /deadtot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-now\(\)\),0\)\/60000\)\}m reltot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.releaseAt-now\(\)\),0\)\/60000\)\}m avgdead=/);
});

test('tình huống lease scene: status avgDeadlineMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgDeadlineMs:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-now\(\)\),0\)\/rwItems\.length\):null,/);
});

test('summary thêm avgdead', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /reltot=\$\{Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.releaseAt-now\(\)\),0\)\/60000\)\}m avgdead=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-now\(\)\),0\)\/rwItems\.length\/60000\):'none'\}m avgrel=/);
});

test('tình huống quest kẹt: status avgReleaseMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgReleaseMs:rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.releaseAt-now\(\)\),0\)\/rwItems\.length\):null,/);
});

test('summary thêm avgrel', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgdead=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.deadlineAt-now\(\)\),0\)\/rwItems\.length\/60000\):'none'\}m avgrel=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.releaseAt-now\(\)\),0\)\/rwItems\.length\/60000\):'none'\}m medsl=/);
});

test('tình huống thí luyện mọi map: status medianSlackMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianSlackMs:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.slackMs-b\.slackMs\)\[Math\.floor\(rwItems\.length\/2\)\]\.slackMs:null,/);
});

test('summary thêm medsl', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /avgrel=\$\{rwItems\.length\?Math\.round\(rwItems\.reduce\(\(a,i\)=>a\+\(i\.releaseAt-now\(\)\),0\)\/rwItems\.length\/60000\):'none'\}m medsl=\$\{rwItems\.length\?Math\.round\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.slackMs-b\.slackMs\)\[Math\.floor\(rwItems\.length\/2\)\]\.slackMs\/60000\):'none'\}m meddur=/);
});

test('tình huống reset 05:00: status medianDurationMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianDurationMs:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.durationMs-b\.durationMs\)\[Math\.floor\(rwItems\.length\/2\)\]\.durationMs:null,/);
});

test('summary thêm meddur', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medsl=\$\{rwItems\.length\?Math\.round\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.slackMs-b\.slackMs\)\[Math\.floor\(rwItems\.length\/2\)\]\.slackMs\/60000\):'none'\}m meddur=\$\{rwItems\.length\?Math\.round\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.durationMs-b\.durationMs\)\[Math\.floor\(rwItems\.length\/2\)\]\.durationMs\/60000\):'none'\}m medev=/);
});

test('tình huống lease scene: status medianEv', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianEv:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.ev-b\.ev\)\[Math\.floor\(rwItems\.length\/2\)\]\.ev:null,/);
});

test('summary thêm medev', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /meddur=\$\{rwItems\.length\?Math\.round\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.durationMs-b\.durationMs\)\[Math\.floor\(rwItems\.length\/2\)\]\.durationMs\/60000\):'none'\}m medev=\$\{rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.ev-b\.ev\)\[Math\.floor\(rwItems\.length\/2\)\]\.ev\.toFixed\(1\):'none'\} medsucc=/);
});

test('tình huống quest kẹt: status medianSuccess', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianSuccess:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.successRate-b\.successRate\)\[Math\.floor\(rwItems\.length\/2\)\]\.successRate:null,/);
});

test('summary thêm medsucc', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medev=\$\{rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.ev-b\.ev\)\[Math\.floor\(rwItems\.length\/2\)\]\.ev\.toFixed\(1\):'none'\} medsucc=\$\{rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.successRate-b\.successRate\)\[Math\.floor\(rwItems\.length\/2\)\]\.successRate\.toFixed\(2\):'none'\} medrank=/);
});

test('tình huống thí luyện mọi map: status medianRank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianRank:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.rank-b\.rank\)\[Math\.floor\(rwItems\.length\/2\)\]\.rank:null,/);
});

test('summary thêm medrank', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medsucc=\$\{rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.successRate-b\.successRate\)\[Math\.floor\(rwItems\.length\/2\)\]\.successRate\.toFixed\(2\):'none'\} medrank=\$\{rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.rank-b\.rank\)\[Math\.floor\(rwItems\.length\/2\)\]\.rank:'none'\} medwin=/);
});

test('tình huống reset 05:00: status medianWindowMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianWindowMs:rwItems\.length\?\(\(i\)=>i\.deadlineAt-i\.releaseAt\)\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>\(a\.deadlineAt-a\.releaseAt\)-\(b\.deadlineAt-b\.releaseAt\)\)\[Math\.floor\(rwItems\.length\/2\)\]\):null,/);
});

test('summary thêm medwin', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medrank=\$\{rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.rank-b\.rank\)\[Math\.floor\(rwItems\.length\/2\)\]\.rank:'none'\} medwin=\$\{rwItems\.length\?Math\.round\(\(\(i\)=>i\.deadlineAt-i\.releaseAt\)\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>\(a\.deadlineAt-a\.releaseAt\)-\(b\.deadlineAt-b\.releaseAt\)\)\[Math\.floor\(rwItems\.length\/2\)\]\)\/60000\):'none'\}m meddead=/);
});

test('tình huống lease scene: status medianDeadlineMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianDeadlineMs:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[Math\.floor\(rwItems\.length\/2\)\]\.deadlineAt-now\(\):null,/);
});

test('summary thêm meddead', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medwin=\$\{rwItems\.length\?Math\.round\(\(\(i\)=>i\.deadlineAt-i\.releaseAt\)\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>\(a\.deadlineAt-a\.releaseAt\)-\(b\.deadlineAt-b\.releaseAt\)\)\[Math\.floor\(rwItems\.length\/2\)\]\)\/60000\):'none'\}m meddead=\$\{rwItems\.length\?Math\.round\(\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[Math\.floor\(rwItems\.length\/2\)\]\.deadlineAt-now\(\)\)\/60000\):'none'\}m medrel=/);
});

test('tình huống quest kẹt: status medianReleaseMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medianReleaseMs:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.releaseAt-b\.releaseAt\)\[Math\.floor\(rwItems\.length\/2\)\]\.releaseAt-now\(\):null,/);
});

test('tổng kết 220 vòng: summary thêm medrel', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /meddead=\$\{rwItems\.length\?Math\.round\(\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.deadlineAt-b\.deadlineAt\)\[Math\.floor\(rwItems\.length\/2\)\]\.deadlineAt-now\(\)\)\/60000\):'none'\}m medrel=\$\{rwItems\.length\?Math\.round\(\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.releaseAt-b\.releaseAt\)\[Math\.floor\(rwItems\.length\/2\)\]\.releaseAt-now\(\)\)\/60000\):'none'\}m q1sl=/);
});

test('tình huống thí luyện mọi map: status q1SlackMs', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /q1SlackMs:rwItems\.length\?\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.slackMs-b\.slackMs\)\[Math\.floor\(rwItems\.length\/4\)\]\.slackMs:null,/);
});

test('summary thêm q1sl', () => {
  const fn = slice(core, 'function status(print=false) {', 'function check() {');
  assert.match(fn, /medrel=\$\{rwItems\.length\?Math\.round\(\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.releaseAt-b\.releaseAt\)\[Math\.floor\(rwItems\.length\/2\)\]\.releaseAt-now\(\)\)\/60000\):'none'\}m q1sl=\$\{rwItems\.length\?Math\.round\(\[\.\.\.rwItems\]\.sort\(\(a,b\)=>a\.slackMs-b\.slackMs\)\[Math\.floor\(rwItems\.length\/4\)\]\.slackMs\/60000\):'none'\}m`/);
});

test('followVinhDu: thoát đúng 20:00, không chờ cờ server-open', () => {
  assert.doesNotMatch(core, /sinceEnd\*60000>C\.vinhDuExitGraceMs/);
  assert.match(core, /if\(vinhMinute\(\)>=1200\)\{\s*j\.step='exiting';j\.at=t;/);
  assert.doesNotMatch(engine, /function followVinhDu\(/);
});
