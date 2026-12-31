// The classroom links always point to the public version, never to the private local origin.
window.ETCHO_PUBLIC="https://etchoooooooo.github.io/etcho-quiz/";
(()=>{
 let busy=false;
 async function write(url,name,mode="file:"){
  if(busy)return false;
  busy=true;
  try{
   const blob=url instanceof Blob?url:await (await fetch(url)).blob();
   const send=part=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("timeout")),15000);
    EtchoSave.onmessage=e=>{clearTimeout(timer);if(e.data==="ok")resolve();else reject(Error("export"))};
    EtchoSave.postMessage(part);
   });
   await send("start");
   for(let pos=0;pos<blob.size;pos+=98304){
    const bytes=new Uint8Array(await blob.slice(pos,pos+98304).arrayBuffer());
    let binary="";
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    await send("data:"+btoa(binary));
   }
   await send(mode+name);return true;
  }catch{if(mode==="guided:")return false;alert("Export impossible. Vérifie l’espace disponible et réessaie.")}
  finally{busy=false}
 }
 window.startGuidedAR=plan=>write(new Blob([JSON.stringify(plan)]),"open","guided:");
 window.shareAndroidCourse=file=>write(file,file.name,"share:");
 document.addEventListener("click",e=>{
   const a=e.target.closest?.("a[download]");
   if(a?.download && a.href.startsWith("blob:") && window.EtchoSave){
     e.preventDefault();write(a.href,a.download)
   }
 },true);
 const click=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){
  if(this.download&&this.href.startsWith("blob:")&&window.EtchoSave){
   write(this.href,this.download);return
  }
  return click.call(this);
 };
})();
window.deviceAction=command=>{
 if(window.EtchoDevice)EtchoDevice.postMessage(command);
 else location.href="etcho-app://"+command;
};
document.addEventListener("click",event=>{
 const cmd=event.target.closest?.("[data-device]")?.dataset.device;
 if(cmd){event.preventDefault();deviceAction(cmd)}
});
window.etchoBack=()=>{
 const dialog=document.querySelector("dialog[open]");
 if(dialog){dialog.close();return true}
 if(typeof VIEW==="undefined")return false;
 if(document.querySelector("#drawer.open")){
   if(document.querySelector(".dr-confirm:not(.hide)"))menuCancel();
   else closeMenu(true);
   return true;
 }
 if(VIEW==="home"){
   if(document.querySelector(".home-study[open]")){document.querySelector(".home-study").open=false;return true}
   return 1
 }
 if(IN_GAME.includes(VIEW)||VIEW==="ci-live"){
   if(IN_GAME.includes(VIEW))openMenu(false);
   menuGo("home");return true
 }
 const back=document.querySelector("#returnPlus,#bk");
 if(back)back.click();else menuGo("home");
 return true
};
// Keep the client responsive when returning from airplane mode.
window.addEventListener("online",()=>{
 if(typeof NET!=="undefined"&&NET.status==="none"&&VIEW==="home"&&!document.querySelector("#pin")?.value)location.reload()
});
