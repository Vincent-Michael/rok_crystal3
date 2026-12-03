const fs=require('node:fs/promises');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'web');
(async()=>{
  await fs.rm(out,{recursive:true,force:true});await fs.mkdir(out,{recursive:true});
  for(const name of ['index.html','bundles.html','schema300-icons.js','assets','data'])await fs.cp(path.join(root,name),path.join(out,name),{recursive:true});
  let html=await fs.readFile(path.join(out,'index.html'),'utf8');
  const match=html.match(/<script[^>]*id="assetSources"[^>]*>([\s\S]*?)<\/script>/);
  if(!match)throw Error('Missing assetSources');
  const sources=JSON.parse(match[1]),context={window:{}};
  vm.runInNewContext(await fs.readFile(path.join(out,'schema300-icons.js'),'utf8'),context);
  const embedded=context.window.SCHEMA300_CRYSTAL_ICONS||{};
  const local={},missing=[];
  await fs.mkdir(path.join(out,'assets','offline'),{recursive:true});
  await Promise.all(Object.entries(sources).map(async([key,url])=>{
    if(embedded[key])return;
    if(!/^https:\/\//.test(url)){local[key]=url;return;}
    try{
      const res=await fetch(url,{signal:AbortSignal.timeout(12000)});
      if(!res.ok)throw Error('HTTP '+res.status);
      const contentType=res.headers.get('content-type')||'';
      const bytes=Buffer.from(await res.arrayBuffer());
      if(bytes.length>10*1024*1024||!bytes.length)throw Error('Invalid image size');
      const ext=/\.webp(?:\?|$)/i.test(url)?'.webp':/\.png(?:\?|$)/i.test(url)?'.png':null;
      if(!ext||(!contentType.startsWith('image/')&&!contentType.includes('octet-stream')))throw Error('Unexpected image type '+contentType);
      const name=key.replace(/[^\w-]/g,'_')+ext;
      await fs.writeFile(path.join(out,'assets','offline',name),bytes);
      local[key]='assets/offline/'+name;
    }catch(e){missing.push(key+': '+e.message);}
  }));
  html=html.replace(match[0],match[0].replace(match[1],JSON.stringify(local)));
  await fs.writeFile(path.join(out,'index.html'),html);
  await fs.writeFile(path.join(out,'offline-assets-report.json'),JSON.stringify({embedded:Object.keys(embedded).length,local:Object.keys(local).length,missing},null,2));
  console.log('Offline assets',Object.keys(embedded).length,Object.keys(local).length,'missing:',missing);
})().catch(e=>{console.error(e);process.exitCode=1;});
