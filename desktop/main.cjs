const {app,BrowserWindow,Menu,protocol,net,session,shell,ipcMain}=require('electron');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const smoke=process.argv.includes('--smoke-test');
app.setName('Crystal Tech Simulator');
if(smoke) app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'crystal-smoke-')));
protocol.registerSchemesAsPrivileged([{scheme:'crystal',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const home='crystal://simulator/index.html';
const root=path.join(__dirname,'web');
let win;
function external(url){try{const u=new URL(url);if(u.protocol==='https:')void shell.openExternal(u.href).catch(console.error);}catch{}}
function isLocal(url){try{const u=new URL(url);return u.protocol==='crystal:'&&u.hostname==='simulator';}catch{return false;}}
function createWindow(){
  win=new BrowserWindow({title:'Crystal Tech Simulator · Windows '+app.getVersion()+'',width:1550,height:950,minWidth:900,minHeight:620,show:!smoke,autoHideMenuBar:true,backgroundColor:'#151b20',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:false,backgroundThrottling:!smoke,preload:path.join(__dirname,'preload.cjs')}});
  win.webContents.setWindowOpenHandler(({url})=>{external(url);return {action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!isLocal(url)){e.preventDefault();external(url);}});
  win.webContents.on('will-redirect',(e,url)=>{if(!isLocal(url))e.preventDefault();});
  win.webContents.on('will-attach-webview',e=>e.preventDefault());
  const publishFullscreen=()=>{if(win&&!win.isDestroyed())win.webContents.send('desktop:fullscreen-changed',win.isFullScreen());};
  win.on('enter-full-screen',publishFullscreen);
  win.on('leave-full-screen',publishFullscreen);
  win.on('closed',()=>{win=null;});
  win.removeMenu();
  win.webContents.on('before-input-event',(event,input)=>{
    if(input.type!=='keyDown'||input.isAutoRepeat)return;
    const key=input.key.toLowerCase();
    if(key==='f11'&&!input.alt&&!input.control&&!input.meta&&!input.shift){
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }else if(key==='f5'||((input.control||input.meta)&&key==='r'&&!input.alt)){
      event.preventDefault();
      win.webContents.reload();
    }else if((input.control||input.meta)&&!input.alt&&['+','=','-','0'].includes(key)){
      event.preventDefault();
      const wc=win.webContents;
      wc.setZoomLevel(key==='0'?0:Math.max(-3,Math.min(5,wc.getZoomLevel()+(key==='-'?-1:1))));
    }
  });
  const errors=[];
  if(smoke){
    win.webContents.on('console-message',event=>{if(event.level==='error'||event.level===3){errors.push(event.message);console.error(event.message);}});
    win.webContents.on('render-process-gone',(_event,details)=>{console.error('Renderer terminated',details);app.exit(1);});
    win.webContents.on('did-fail-load',(_event,code,description,url,isMainFrame)=>{if(isMainFrame){console.error('Load failed',code,description,url);app.exit(1);}});
  }
  win.loadURL(home).then(async()=>{
    if(!smoke)return;
    console.log('Simulator loaded; checking renderer, assets and preset');
    const result=await win.webContents.executeJavaScript(`(()=>{const dataset=JSON.parse(document.getElementById('dataset').textContent);const initial=!!document.getElementById('nodes').children.length;const key='rok-crystal3:plan:schema300:v1';const before=localStorage.getItem(key);let confirmations=0;const confirm=window.confirm;let canceled,applied;try{window.confirm=()=>{confirmations++;return false};document.getElementById('maxEcoTech').click();canceled=localStorage.getItem(key)===before;window.confirm=()=>{confirmations++;return true};document.getElementById('maxEcoTech').click();applied=localStorage.getItem(key);}finally{window.confirm=confirm}return {technologies:dataset.length,levels:dataset.reduce((n,t)=>n+t.rows.length,0),initial,canceled,confirmations,storage:!!applied&&applied!==before,eco:document.getElementById('ecoPriority').checked,guide:!!document.getElementById('guidePanel'),icons:!!window.SCHEMA300_CRYSTAL_ICONS,version:document.body.innerText.includes('v1.4.188')};})()`,true);
    console.log(JSON.stringify({result,errors}));
    if(result.technologies!==45||result.levels!==421||!result.initial||!result.canceled||result.confirmations!==2||!result.storage||!result.eco||!result.icons||!result.guide||!result.version||errors.length)throw Error('Desktop smoke test failed');
    await win.loadURL(home);
    const restored=await win.webContents.executeJavaScript("document.getElementById('ecoPriority').checked && !!localStorage.getItem('rok-crystal3:plan:schema300:v1')");
    if(!restored)throw Error('Saved plan not restored after reload');
    console.log('Plan restored successfully after reload');
    const exportUI=await win.webContents.executeJavaScript(`(()=>({removed:!document.getElementById('save')&&!document.body.innerText.includes('HTML is an offline copy of the simulator.'),remaining:['importPlan','exportPlan','csv','orderCSV'].every(id=>{const el=document.getElementById(id);return !!el&&typeof el.onclick==='function'} )}))()`);
    if(!exportUI.removed||!exportUI.remaining)throw Error('Desktop export UI regression: '+JSON.stringify(exportUI));
    console.log('Save HTML removed; JSON and CSV controls retained');
    win.show();
    if(Menu.getApplicationMenu()!==null||win.isMenuBarVisible())throw Error('Native menu was not removed');
    console.log('Native menu removed');
    const waitFullscreen=async(expected)=>{
      for(let i=0;i<60;i++){
        const pressed=await win.webContents.executeJavaScript("document.getElementById('desktopFullscreen')?.getAttribute('aria-pressed')");
        if(win.isFullScreen()===expected&&pressed===String(expected))return;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      throw Error('Fullscreen state did not synchronize: '+expected);
    };
    await waitFullscreen(false);
    await win.webContents.executeJavaScript("document.getElementById('desktopFullscreen').click()",true);
    await waitFullscreen(true);
    await win.webContents.executeJavaScript("document.getElementById('desktopFullscreen').click()",true);
    await waitFullscreen(false);
    win.setFullScreen(true);
    await waitFullscreen(true);
    win.setFullScreen(false);
    await waitFullscreen(false);
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'F11'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'F11'});
    await waitFullscreen(true);
    win.webContents.sendInputEvent({type:'keyDown',keyCode:'F11'});
    win.webContents.sendInputEvent({type:'keyUp',keyCode:'F11'});
    await waitFullscreen(false);
    if(win.isMenuBarVisible())throw Error('Native menu reappeared after fullscreen');
    if(errors.length)throw Error('Renderer errors during fullscreen test');
    console.log('Fullscreen button enter/exit and native window synchronization passed');
    app.exit(0);
  }).catch(e=>{console.error(e);if(smoke)app.exit(1);});
  if(smoke)setTimeout(()=>{console.error('Smoke test timeout');app.exit(1);},90000).unref();
}
app.whenReady().then(()=>{
  Menu.setApplicationMenu(null);
  function trustedFullscreenSender(event){
    return !!win&&!win.isDestroyed()&&event.sender===win.webContents&&event.senderFrame===win.webContents.mainFrame&&event.senderFrame.url.split(/[?#]/)[0]===home;
  }
  ipcMain.handle('desktop:fullscreen-state',event=>{
    if(!trustedFullscreenSender(event))throw Error('Forbidden');
    return win.isFullScreen();
  });
  ipcMain.handle('desktop:fullscreen-toggle',event=>{
    if(!trustedFullscreenSender(event))throw Error('Forbidden');
    win.setFullScreen(!win.isFullScreen());
    return win.isFullScreen();
  });
  protocol.handle('crystal',request=>{
    try{
      const u=new URL(request.url);
      if(u.hostname!=='simulator'||request.method!=='GET')return new Response('Forbidden',{status:403});
      const relative=decodeURIComponent(u.pathname).replace(/^\/+/, '')||'index.html';
      const target=path.resolve(root,relative);
      if(target!==root&&!target.startsWith(root+path.sep))return new Response('Forbidden',{status:403});
      return net.fetch(pathToFileURL(target).href);
    }catch{return new Response('Bad request',{status:400});}
  });
  session.defaultSession.setPermissionRequestHandler((_wc,permission,callback,details)=>callback(permission==='clipboard-sanitized-write'&&isLocal(details.requestingUrl)));
  session.defaultSession.setPermissionCheckHandler((_wc,permission,origin)=>permission==='clipboard-sanitized-write'&&isLocal(origin));
  // Renderer never loads remote resources; links open in the system browser.
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,callback)=>callback({cancel:true}));
  createWindow();
});
app.on('window-all-closed',()=>app.quit());
