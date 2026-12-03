const {contextBridge,ipcRenderer}=require('electron');
if(location.protocol==='crystal:'&&location.hostname==='simulator'&&location.pathname==='/index.html'){
  contextBridge.exposeInMainWorld('crystalDesktopFullscreen',Object.freeze({
    get:()=>ipcRenderer.invoke('desktop:fullscreen-state'),
    toggle:()=>ipcRenderer.invoke('desktop:fullscreen-toggle'),
    onChange:callback=>{if(typeof callback!=='function')return;ipcRenderer.on('desktop:fullscreen-changed',(_event,value)=>callback(value===true));}
  }));
}
