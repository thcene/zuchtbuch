/* Foto-Sperre: Fotos verschwommen bis entsperrt.
   Natel: einmal pro Start mit Fingerabdruck (Passkey).
   PC-Browser: offen, sobald der Stick / Ordner verbunden ist oder der Passwortschutz aktiv ist (Passwort wurde beim Start eingegeben).
*/
(function(){
  const H=document.documentElement;
  const PHONE=H.classList.contains('zbphone');
  const KEY='zb-fl-cred';
  let open=false,busy=false,t0=0;
  const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
  function toast(t){let e=document.getElementById('zb-fltoast');if(!e){e=document.createElement('div');e.id='zb-fltoast';document.body.appendChild(e)}e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{e.hidden=true},5000)}
  function pill(){
    let p=document.getElementById('zb-flbtn');
    if(open){if(p)p.remove();return}
    if(!p){p=document.createElement('button');p.id='zb-flbtn';p.type='button';p.innerHTML='<svg class="i" aria-hidden="true"><use href="#i-lock"/></svg><span>'+(PHONE?'Fotos':'Fotos entsperren')+'</span>';p.setAttribute('aria-label','Fotos entsperren');p.addEventListener('click',()=>unlock());document.getElementById('zb-flslot').appendChild(p)}
  }
  function lock(){open=false;H.classList.add('zb-fl');pill()}
  function setOpen(msg){if(open)return;open=true;H.classList.remove('zb-fl');pill();if(msg)toast(msg)}
  /* ---- PC: Stick oder Passwort ---- */
  function pcOk(){try{return !!((window.__zbImg&&window.__zbImg.ready&&window.__zbImg.ready())||(window.__zbLocal&&window.__zbLocal.lockOn&&window.__zbLocal.lockOn()))}catch(e){return false}}
  function pcUnlock(){
    if(pcOk()){setOpen();return}
    const b=[...document.querySelectorAll('.notice button')].find(x=>!x.hidden&&/Stick|Ordner verbinden|Ordner wählen/i.test(x.textContent));
    if(b){toast('Stick einstecken und Ordner wählen, dann werden die Fotos scharf.');b.click();return}
    toast('Fotos bleiben verschwommen: Stick einstecken und «Stick / Ordner wählen», oder unter «Einstellungen» ein Passwort einrichten.');
  }
  /* ---- Natel: Fingerabdruck ---- */
  async function verify(){
    if(!window.isSecureContext||!window.PublicKeyCredential||!navigator.credentials)return false;
    try{if(!await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())return false}catch(e){return false}
    let id=null;try{id=localStorage.getItem(KEY)}catch(e){}
    if(!id){
      const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Canna-bank Zuchtbuch'},
        user:{id:rnd(16),name:'Zuchtbuch Fotos',displayName:'Zuchtbuch Fotos'},
        pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
        authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},
        timeout:60000,attestation:'none'}});
      try{localStorage.setItem(KEY,b64(c.rawId))}catch(e){}
      return true;
    }
    await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:unb64(id),transports:['internal']}],userVerification:'required',timeout:60000}});
    return true;
  }
  async function unlock(then){
    if(open||busy)return;
    if(!PHONE){pcUnlock();if(open&&then)setTimeout(then,0);return}
    busy=true;
    try{
      const ok=await verify();
      if(!ok){toast('Fingerabdruck geht nur in der installierten App (https) mit eingerichteter Bildschirmsperre.');return}
      setOpen('Fotos entsperrt bis zum Schliessen der App.');
      if(then)setTimeout(then,0);
    }catch(e){
      let had=false;try{had=!!localStorage.getItem(KEY)}catch(_){}
      if(had&&confirm('Nicht entsperrt. Fingerabdruck für die Fotos neu einrichten?')){try{localStorage.removeItem(KEY)}catch(_){}busy=false;return unlock(then)}
      toast('Nicht entsperrt. Fotos bleiben verschwommen.');
    }finally{busy=false}
  }
  window.addEventListener('zb-finger',()=>setOpen()); /* App mit dem Finger geöffnet: Fotos nicht nochmals fragen */
  window.addEventListener('click',ev=>{
    if(open)return;
    const t=ev.target&&ev.target.closest&&ev.target.closest('[data-lbopen],[data-glfoto="open"],#lbimg');
    if(!t)return;
    ev.preventDefault();ev.stopImmediatePropagation();
    unlock(t.id==='lbimg'?null:()=>{if(t.isConnected)t.click()});
  },true);
  if(PHONE){
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)t0=Date.now();
      else if(open&&t0&&Date.now()-t0>5*60e3)lock();
    });
  }else{
    setInterval(()=>{if(!open&&pcOk())setOpen()},1500);
  }
  lock();
  if(!PHONE&&pcOk())setOpen();
})();
