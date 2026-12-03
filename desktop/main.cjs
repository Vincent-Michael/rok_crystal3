const {app,BrowserWindow,Menu,protocol,net,session,shell}=require('electron');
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
  win=new BrowserWindow({title:'Crystal Tech Simulator · Windows 1.0.0',width:1550,height:950,minWidth:900,minHeight:620,show:!smoke,backgroundColor:'#151b20',webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:false}});
  win.webContents.setWindowOpenHandler(({url})=>{external(url);return {action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!isLocal(url)){e.preventDefault();external(url);}});
  win.webContents.on('will-redirect',(e,url)=>{if(!isLocal(url))e.preventDefault();});
  win.webContents.on('will-attach-webview',e=>e.preventDefault());
  win.on('closed',()=>{win=null;});
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'File',submenu:[{label:'Open simulator',click:()=>win?.loadURL(home)},{label:'Show downloads folder',click:()=>shell.openPath(app.getPath('downloads'))},{type:'separator'},{role:'quit'}]},
    {label:'View',submenu:[{role:'reload'},{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]},
    {label:'Help',submenu:[{label:'Online simulator',click:()=>external('https://vincent-michael.github.io/rok_crystal3/')},{label:'Project on GitHub',click:()=>external('https://github.com/Vincent-Michael/rok_crystal3')}]}
  ]));
  const errors=[];
  if(smoke)win.webContents.on('console-message',(_event,details)=>{if(details.level==='error'||details.level===3)errors.push(details.message);});
  win.loadURL(home).then(async()=>{
    if(!smoke)return;
    const result=await win.webContents.executeJavaScript(`(async()=>{const dataset=JSON.parse(document.getElementById('dataset').textContent);const initial=!!document.getElementById('nodes').children.length;localStorage.setItem('desktop-smoke','ok');const storage=localStorage.getItem('desktop-smoke')==='ok';localStorage.removeItem('desktop-smoke');document.getElementById('maxEcoTech').click();await new Promise(r=>setTimeout(r,350));return {technologies:dataset.length,levels:dataset.reduce((n,t)=>n+t.rows.length,0),initial,storage,icons:!!window.SCHEMA300_CRYSTAL_ICONS,guide:!!document.getElementById('guidePanel'),version:document.body.innerText.includes('v1.4.188')};})()`);
    console.log(JSON.stringify({result,errors}));
    if(result.technologies!==45||result.levels!==421||!result.initial||!result.storage||!result.icons||!result.guide||!result.version)throw Error('Desktop smoke test failed');
    app.exit(0);
  }).catch(e=>{console.error(e);if(smoke)app.exit(1);});
  if(smoke)setTimeout(()=>{console.error('Smoke test timeout');app.exit(1);},30000).unref();
}
app.whenReady().then(()=>{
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
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  // Renderer never loads remote resources; links open in the system browser.
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_details,callback)=>callback({cancel:true}));
  createWindow();
});
app.on('window-all-closed',()=>app.quit());
