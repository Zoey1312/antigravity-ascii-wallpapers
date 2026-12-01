/* Isolated wallpaper preferences and optional version.json auto-updater; never writes Antigravity's settings file. */
;(() => {
  'use strict';
  const {app,ipcMain}=require('electron');
  const fs=require('fs'), path=require('path'), vm=require('vm');
  const {spawn}=require('child_process');
  const THEMES=new Set(['off','clouds','aurora','lagoon','koi','jelly','boats','sakura','fireflies','moon','dunes','rain','snow','lanterns','meadow','galaxy','bamboo','code','tide','autumn','alpine','retro','lava','catnap','supercell','vents','candles','neon','blackhole','volcano','starry','radar','saturn','kelp','glitch','peacock','blueprint','stainedglass','inkwash','glacier','balloons','reef','popart','cranes','tea','oasis','lavender','windmills','island','opart','zen']);
  const MOD_FILES=['manage-wallpapers.cjs','wallpaper-scenes.js','ascii-wallpapers.js','model-slider.js','wallpapers-main.js'];
  const BASE_RAW='https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main';
  const META=globalThis.__AGY_WALLPAPERS_META||{};
  const CURRENT_VERSION=String(META.modVersion||'0.0.0').trim();
  const file=()=>path.join(app.getPath('userData'),'ascii-wallpapers-preferences.json');
  const stagingRoot=()=>path.join(app.getPath('userData'),'ascii-wallpapers-staging');
  function assertOrigin(event){
    const sf=event?.senderFrame,sender=event?.sender;
    if(!sf||sf.parent||(sender?.mainFrame&&sf!==sender.mainFrame)||sender?.getType?.()==='webview'||!/^https:\/\/127\.0\.0\.1:\d+\//.test(sf.url||'')){
      throw Error('Unsupported wallpaper origin');
    }
  }
  function readPrefsRaw(){
    try{return JSON.parse(fs.readFileSync(file(),'utf8'));}catch{return {};}
  }
  function isAutoUpdateEnabled(){
    try{
      const raw=readPrefsRaw()['asciiWallpaperPreferences.v1'];
      if(!raw)return true;
      const p=JSON.parse(raw);
      return p?.autoUpdate!==false;
    }catch{return true;}
  }
  function compareSemver(a,b){
    const pa=String(a||'0.0.0').replace(/^v/i,'').split('.').map(n=>parseInt(n,10)||0);
    const pb=String(b||'0.0.0').replace(/^v/i,'').split('.').map(n=>parseInt(n,10)||0);
    for(let i=0;i<Math.max(pa.length,pb.length,3);i++){
      const da=pa[i]||0,db=pb[i]||0;
      if(da!==db)return da>db?1:-1;
    }
    return 0;
  }
  ipcMain.handle('ascii-wallpapers:get',event=>{
    assertOrigin(event);
    return readPrefsRaw();
  });
  ipcMain.handle('ascii-wallpapers:save',(event,changes)=>{
    assertOrigin(event);
    const key='asciiWallpaperPreferences.v1',raw=changes?.[key];
    if(typeof raw!=='string'||raw.length>1024)throw Error('Invalid wallpaper preferences');
    let p;
    try{p=JSON.parse(raw);}catch{throw Error('Invalid wallpaper preferences');}
    if(!p||typeof p!=='object'||Array.isArray(p)||!THEMES.has(p.theme)||!Number.isFinite(p.intensity)||p.intensity<15||p.intensity>100||typeof p.paused!=='boolean'||(p.reactive!==undefined&&typeof p.reactive!=='boolean')||(p.recolor!==undefined&&typeof p.recolor!=='boolean')||(p.glyphs!==undefined&&!['ascii','braille','blocks','katakana'].includes(p.glyphs))||(p.scale!==undefined&&!['fine','normal','chunky'].includes(p.scale))||(p.quota!==undefined&&typeof p.quota!=='boolean')||(p.modelSlider!==undefined&&typeof p.modelSlider!=='boolean')||(p.autoUpdate!==undefined&&typeof p.autoUpdate!=='boolean'))throw Error('Invalid wallpaper preferences');
    const data=JSON.stringify({[key]:JSON.stringify({theme:p.theme,intensity:p.intensity,paused:p.paused,reactive:p.reactive!==false,recolor:p.recolor!==false,glyphs:p.glyphs||'ascii',scale:p.scale||'normal',quota:p.quota!==false,modelSlider:p.modelSlider!==false,autoUpdate:p.autoUpdate!==false})});
    const target=file(),tmp=`${target}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    fs.mkdirSync(path.dirname(target),{recursive:true});
    try{fs.writeFileSync(tmp,data,'utf8');fs.renameSync(tmp,target);}catch(e){try{fs.unlinkSync(tmp);}catch{}throw e;}
  });

  // Versioned auto-updater: checks version.json on main; only downloads & stages when remote.version > installed version.
  let updateStatus={state:'idle',version:'',notes:'',currentVersion:CURRENT_VERSION,dir:''};
  let checkInFlight=null;
  let helperSpawned=false;

  async function fetchText(url){
    const ctrl=new AbortController();
    const t=setTimeout(()=>ctrl.abort(),10000);
    try{
      const sep=url.includes('?')?'&':'?';
      const r=await fetch(`${url}${sep}t=${Date.now()}`,{signal:ctrl.signal,cache:'no-store',headers:{'User-Agent':'antigravity-ascii-wallpapers'}});
      if(!r.ok)throw Error(`HTTP ${r.status}`);
      return await r.text();
    }finally{clearTimeout(t);}
  }
  function buildApplyHelper(){
    return `'use strict';
const fs=require('fs'),path=require('path'),{execFileSync,spawn}=require('child_process');
const [stageDir,archivePath,pidStr,relaunchPath]=process.argv.slice(2);
const parentPid=Number(pidStr)||0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function alive(pid){if(!pid)return false;try{process.kill(pid,0);return true;}catch{return false;}}
(async()=>{
  const deadline=Date.now()+20000;
  while(alive(parentPid)&&Date.now()<deadline)await sleep(300);
  await sleep(450);
  const mgr=path.join(stageDir,'manage-wallpapers.cjs');
  let ok=false;
  for(let i=0;i<6&&!ok;i++){
    try{
      execFileSync(process.execPath,[mgr,'install',archivePath],{stdio:'ignore',env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}});
      ok=true;
    }catch{await sleep(600);}
  }
  try{fs.rmSync(stageDir,{recursive:true,force:true});}catch{}
  if(relaunchPath){
    try{
      if(process.platform==='darwin'){
        const appBundle=relaunchPath.replace(/\\/Contents\\/MacOS\\/.*$/,'');
        spawn('open',['-n',appBundle],{detached:true,stdio:'ignore'}).unref();
      }else{
        spawn(relaunchPath,[],{detached:true,stdio:'ignore',windowsHide:false}).unref();
      }
    }catch{}
  }
})();`;
  }
  function spawnUpdater(relaunch){
    if(helperSpawned||updateStatus.state!=='ready'||!updateStatus.dir||!META.archive)return false;
    const helper=path.join(updateStatus.dir,'apply-update.cjs');
    if(!fs.existsSync(helper))return false;
    helperSpawned=true;
    const args=[helper,updateStatus.dir,META.archive,String(process.pid),relaunch?process.execPath:''];
    try{
      const child=spawn('node',args,{detached:true,stdio:'ignore',windowsHide:true});
      child.on('error',()=>{
        try{
          const fallback=spawn(process.execPath,args,{detached:true,stdio:'ignore',windowsHide:true,env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}});
          fallback.unref();
        }catch{}
      });
      child.unref();
      return true;
    }catch{
      try{
        const fallback=spawn(process.execPath,args,{detached:true,stdio:'ignore',windowsHide:true,env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}});
        fallback.unref();
        return true;
      }catch{
        helperSpawned=false;
        return false;
      }
    }
  }
  async function checkForUpdate(force=false){
    if(!META.archive||typeof fetch!=='function')return updateStatus;
    if(!force&&!isAutoUpdateEnabled())return updateStatus;
    if(checkInFlight)return checkInFlight;
    checkInFlight=(async()=>{
      const prev=updateStatus;
      updateStatus={...prev,state:'checking'};
      try{
        const manifestText=await fetchText(`${BASE_RAW}/version.json`);
        const manifest=JSON.parse(manifestText);
        const remoteVer=String(manifest?.version||'').trim();
        const remoteNotes=String(manifest?.notes||'').trim().slice(0,200);
        if(!/^\d+\.\d+\.\d+/.test(remoteVer))throw Error('Invalid version.json');
        if(compareSemver(remoteVer,CURRENT_VERSION)<=0){
          updateStatus={state:'up-to-date',version:CURRENT_VERSION,notes:'',currentVersion:CURRENT_VERSION,dir:''};
          return updateStatus;
        }
        if(prev.state==='ready'&&prev.version===remoteVer&&prev.dir&&fs.existsSync(path.join(prev.dir,'apply-update.cjs'))){
          updateStatus=prev;
          return updateStatus;
        }
        const safeVer=remoteVer.replace(/[^0-9A-Za-z._-]/g,'');
        const stageDir=path.join(stagingRoot(),safeVer);
        fs.mkdirSync(stageDir,{recursive:true});
        fs.writeFileSync(path.join(stageDir,'version.json'),manifestText,'utf8');
        for(const f of MOD_FILES){
          const txt=await fetchText(`${BASE_RAW}/${f}`);
          new vm.Script('(function(exports,require,module,__filename,__dirname){'+txt+'\n})',{filename:f});
          fs.writeFileSync(path.join(stageDir,f),txt,'utf8');
        }
        fs.writeFileSync(path.join(stageDir,'apply-update.cjs'),buildApplyHelper(),'utf8');
        updateStatus={state:'ready',version:remoteVer,notes:remoteNotes,currentVersion:CURRENT_VERSION,dir:stageDir};
        return updateStatus;
      }catch{
        updateStatus=prev.state==='ready'?prev:{state:'idle',version:'',notes:'',currentVersion:CURRENT_VERSION,dir:''};
        return updateStatus;
      }finally{
        checkInFlight=null;
      }
    })();
    return checkInFlight;
  }

  const publicStatus=st=>({state:st.state,version:st.version,notes:st.notes,currentVersion:st.currentVersion});

  ipcMain.handle('ascii-wallpapers:update-status',event=>{
    assertOrigin(event);
    return publicStatus(updateStatus);
  });
  ipcMain.handle('ascii-wallpapers:check-update',async event=>{
    assertOrigin(event);
    return publicStatus(await checkForUpdate(true));
  });
  ipcMain.handle('ascii-wallpapers:apply-update',event=>{
    assertOrigin(event);
    if(updateStatus.state!=='ready')return false;
    const ok=spawnUpdater(true);
    if(ok){
      updateStatus={...updateStatus,state:'applying'};
      setTimeout(()=>{try{app.quit();}catch{}},120);
    }
    return ok;
  });

  if(app&&typeof app.whenReady==='function'){
    app.whenReady().then(()=>{
      setTimeout(()=>{if(isAutoUpdateEnabled())checkForUpdate(false);},12000);
      setInterval(()=>{if(isAutoUpdateEnabled())checkForUpdate(false);},6*60*60*1000).unref?.();
    }).catch(()=>{});
    app.on('will-quit',()=>{
      if(updateStatus.state==='ready'&&isAutoUpdateEnabled()&&!helperSpawned)spawnUpdater(false);
    });
  }
})();
