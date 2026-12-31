// The classroom links always point to the public version, never to the private local origin.
window.ETCHO_PUBLIC="https://etchoooooooo.github.io/etcho-quiz/";
(()=>{
 let busy=false;
 async function write(url,name){
  if(busy)return;
  busy=true;
  try{
   const blob=await (await fetch(url)).blob();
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
   await send("file:"+name);
  }catch{alert("Export impossible. Vérifie l’espace disponible et réessaie.")}
  finally{busy=false}
 }
 const click=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){
  if(this.download&&this.href.startsWith("blob:")&&window.EtchoSave){
   write(this.href,this.download);return
  }
  return click.call(this);
 };
})();
