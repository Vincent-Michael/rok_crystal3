(()=> {
  const button=document.getElementById('desktopFullscreen');
  const api=window.crystalDesktopFullscreen;
  if(!button||!api)return;
  const label=button.querySelector('span'),icon=button.querySelector('path');
  let busy=false;
  function update(value){
    const active=value===true;
    button.setAttribute('aria-pressed',String(active));
    button.title=active?'Exit fullscreen (F11)':'Enter fullscreen (F11)';
    label.textContent=active?'Exit Fullscreen':'Fullscreen';
    icon.setAttribute('d',active?'M4 10h6V4 M20 10h-6V4 M4 14h6v6 M20 14h-6v6':'M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5');
  }
  api.onChange(update);
  api.get().then(value=>{update(value);button.disabled=false;}).catch(console.error);
  button.addEventListener('click',async()=>{
    if(busy)return;
    busy=true;
    try{update(await api.toggle());}catch(e){console.error(e);}finally{busy=false;}
  });
})();
