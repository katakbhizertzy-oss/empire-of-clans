/** Fullscreen needs a real user gesture in mobile Chrome. No automatic spoofing. */
export class ImmersiveMode {
 constructor(root){
  this.root=root;
  this.element=document.documentElement;
  this.overlay=document.createElement('section');
  this.overlay.id='immersive-welcome';
  this.overlay.setAttribute('aria-label','Launch Empire of Clans');
  this.overlay.innerHTML=`<div class="immersive-card"><div class="immersive-emblem">♛</div><small>YOUR KINGDOM AWAITS</small><h1>EMPIRE <span>OF CLANS</span></h1><p>Enter a borderless battlefield with more space for your village and army.</p><button type="button" class="immersive-start" data-immersive="play">⛶ PLAY FULLSCREEN</button><button type="button" class="immersive-windowed" data-immersive="windowed">Continue in browser</button><div class="immersive-hint">For best results, turn your phone sideways</div></div>`;
  root.appendChild(this.overlay);
  this.overlay.addEventListener('click',event=>{
   const action=event.target.closest('[data-immersive]')?.dataset.immersive;
   if(action==='play')this.enter().finally(()=>this.hideWelcome());
   if(action==='windowed')this.hideWelcome();
  });
  document.addEventListener('fullscreenchange',()=>{
   document.body.classList.toggle('eoc-fullscreen',Boolean(document.fullscreenElement));
   const btn=document.querySelector('.fullscreen-toggle');if(btn)btn.title=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen';
  });
 }
 showWelcome(){this.overlay.classList.add('visible');}
 hideWelcome(){this.overlay.classList.remove('visible');}
 async enter(){
  if(!document.fullscreenEnabled||typeof this.element.requestFullscreen!=='function'){
   this.notice('Browser does not support fullscreen; choose Add to Home Screen for an app-like view.');return false;
  }
  try {
   // The fullscreen request is made synchronously from the user click before the first await.
   await this.element.requestFullscreen({navigationUI:'hide'});
   if(screen.orientation?.lock){try{await screen.orientation.lock('landscape');}catch{/* Phone/browser can deny rotation lock. */}}
   return true;
  }catch(err){this.notice('Fullscreen was blocked. Use Chrome menu → Add to Home screen, or play in the browser.');return false;}
 }
 async toggle(){
  if(document.fullscreenElement){try{await document.exitFullscreen();return true;}catch{return false;}}
  return this.enter();
 }
 notice(msg){
  let el=document.getElementById('immersive-feedback');
  if(!el){el=document.createElement('div');el.id='immersive-feedback';this.root.append(el);}
  el.textContent=msg;el.classList.add('show');clearTimeout(this._noticeTimer);this._noticeTimer=setTimeout(()=>el.classList.remove('show'),4200);
 }
}
