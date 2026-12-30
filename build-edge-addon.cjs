
'use strict';

const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');

const dir=path.join(__dirname,'edge-addon'),file=path.join(dir,'manifest.json'),manifest=JSON.parse(fs.readFileSync(file,'utf8'));

function buildEdgeAddonCore(){
  if(!manifest.key)throw Error('edge-addon/manifest.json missing key; run node build-edge-addon.cjs once');
  const source=fs.readFileSync(path.join(__dirname,'live/core.cjs'),'utf8');
  const stamp=crypto.createHash('sha256').update(source).digest('hex').slice(0,12);
  const core='/* KVPV_EDGE_CORE_STAMP '+stamp+' */\n'+source.slice(source.indexOf('function gameURL('),source.indexOf('module.exports='))+'\nself.KVPV_EDGE_CORE={GameBridge,gameURL,gameTabCandidates,stamp:'+JSON.stringify(stamp)+'};\n';
  new vm.Script(core);
  return core;
}

module.exports={buildEdgeAddonCore};
if(require.main===module){
  if(!manifest.key){manifest.key=crypto.generateKeyPairSync('rsa',{modulusLength:2048}).publicKey.export({type:'spki',format:'der'}).toString('base64');fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');}
  fs.writeFileSync(path.join(dir,'core.js'),buildEdgeAddonCore());
  for(const f of ['background.js','popup.js'])new vm.Script(fs.readFileSync(path.join(dir,f),'utf8'),{filename:f});
  console.log('Built Chromium (Edge/Chrome) addon core');
}
