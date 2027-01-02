// Physical directions stay the same in French and Arabic. Never delay a gesture
// (camera, fullscreen, clipboard and audio all need the original activation).
const EtchoMotion=(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const easing='cubic-bezier(.22,.75,.2,1)';
 const slides=new WeakMap(),presses=new WeakMap();
 function slide(node,back=false){
  if(!node?.animate||reduce.matches||document.hidden)return;
  slides.get(node)?.cancel();
  const distance=Math.min(innerWidth,720);
  const motion=node.animate([
   {transform:'translate3d('+(back?-distance:distance)+'px,0,0)',opacity:.38},
   {transform:'none',opacity:1}
  ],{duration:300,easing});
  slides.set(node,motion)
 }
 const controls='button,a[href],summary,label[for],label.btn,label.drop,[role="button"],[role="tab"],select,input:is([type="submit"],[type="button"],[type="checkbox"],[type="radio"])';
 function feedback(e){
  if(reduce.matches||!Element.prototype.animate||e.button>0||e.isPrimary===false)return;
  const node=e.target.closest?.(controls);
  if(!node||node.matches(':disabled,[aria-disabled=true]')||node.closest('[inert]'))return;
  presses.get(node)?.cancel();
  presses.set(node,node.animate([{scale:'1'},{scale:'.955',offset:.33},{scale:'1'}],{duration:200,easing:'ease-out'}));
  // The touch mark survives a same-frame replacement of the button.
  if(e.type!=='pointerdown'||node.closest('dialog,[popover]'))return;
  const parent=document.fullscreenElement||node.closest('#overlay.xr')||document.body;
  const dot=document.createElement('i');
  dot.className='eq-tap';dot.setAttribute('aria-hidden','true');
  dot.style.left=e.clientX+'px';dot.style.top=e.clientY+'px';
  parent.append(dot);
  const pulse=dot.animate([{opacity:.68,transform:'scale(.25)'},{opacity:0,transform:'scale(1.35)'}],{duration:270,easing:'ease-out'});
  pulse.onfinish=pulse.oncancel=()=>dot.remove()
 }
 document.addEventListener('pointerdown',feedback,{capture:true,passive:true});
 document.addEventListener('click',e=>{if(!e.detail&&e.target.matches?.('button,a,summary,[role=button],[role=tab]'))feedback(e)},true);

 // Separate HTML pages, including the AR studio and the information pages.
 function backwards(activation){
  if(activation?.navigationType==='traverse'&&activation.from&&activation.entry)
   return activation.entry.index<activation.from.index;
  const path=location.pathname;
  return /\/(?:index\.html)?$/.test(path)&&!path.includes('/assets/ar/')
 }
 let transitioning=false;
 addEventListener('pagereveal',e=>{
  const transition=e.viewTransition;
  if(!transition)return;
  if(reduce.matches){transition.skipTransition();return}
  transitioning=true;
  const root=document.documentElement;
  root.toggleAttribute('data-back',backwards(window.navigation?.activation));
  transition.finished.finally(()=>root.removeAttribute('data-back'))
 });
 addEventListener('pageshow',e=>{
  if(transitioning||reduce.matches)return;
  const nav=performance.getEntriesByType('navigation')[0];
  if(!e.persisted&&(nav?.type==='reload'||!document.referrer.startsWith(location.origin+'/')))return;
  const main=document.querySelector('main,.wrap');
  if(!main?.querySelector('#overlay.xr'))slide(main,e.persisted||backwards(window.navigation?.activation))
 });
 addEventListener('pagehide',()=>{transitioning=false});
 return {slide}
})();
