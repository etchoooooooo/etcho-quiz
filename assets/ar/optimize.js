(()=>{
 const $=id=>document.getElementById(id),result=$('result'),save=$('save');
 let ar=false,worker,url;
 try{ar=localStorage.getItem('etcho_lang')==='ar'}catch{}
 const t=(fr,arabic)=>ar?arabic:fr;
 function language(){
  document.documentElement.dir=t('ltr','rtl');document.documentElement.lang=t('fr','ar');
  $('lang').textContent=t('العربية','Français');
  for(const node of document.querySelectorAll('[data-ar]')){
   node.dataset.fr??=node.textContent;node.textContent=t(node.dataset.fr,node.dataset.ar)
  }
 }
 $('lang').onclick=()=>{ar=!ar;language()};language();
 function reset(){
  if(url)URL.revokeObjectURL(url);url=null;save.hidden=true;save.removeAttribute('href');result.textContent=''
 }
 for(const id of ['file','draco','ktx'])$(id).onchange=reset;
 function busy(on){
  for(const id of ['file','draco','ktx','start'])$(id).disabled=on;
  $('stop').hidden=!on
 }
 function finish(message){
  worker?.terminate();worker=null;busy(false);result.textContent=message
 }
 $('stop').onclick=()=>finish(t('Annulé.','تم الإلغاء.'));
 $('start').onclick=async()=>{
  reset();
  const file=$('file').files[0],draco=$('draco').checked,ktx=$('ktx').checked;
  if(!file||file.size>40*1048576||!(draco||ktx))return finish(t('Choisis un GLB de 40 Mio maximum et un mode de compression.','اختَر ملف GLB حتى 40 ميغا وطريقة للضغط.'));
  const fail=()=>finish(t('Compression impossible. Essaie un GLB autonome non compressé et un navigateur récent sur ordinateur.','تعذّر الضغط. جرّب ملف GLB مستقلًا غير مضغوط ومتصفحاً حديثاً على الحاسوب.'));
  try{
   busy(true);result.textContent=t('Compression en cours…','جارٍ الضغط…');
   const job=worker=new Worker('optimize-worker.js',{type:'module'});
   job.onerror=fail;
   const source=await file.arrayBuffer();if(worker!==job)return;
   const data=EtchoModels.inspect(source,'source');
   if(data.extensionsUsed?.some(x=>['KHR_texture_basisu','KHR_draco_mesh_compression','EXT_texture_webp','KHR_materials_transmission'].includes(x)))return finish(t('GLB déjà compressé ou extension incompatible avec cet outil.','الملف مضغوط مسبقاً أو يتضمن إضافة لا تدعمها أداة الضغط.'));
   if(!draco&&!data.images?.length)return finish(t('Aucune texture. Choisis Draco.','لا توجد صور مدمجة. اختَر Draco.'));
   job.onmessage=({data:output})=>{
    if(worker!==job)return;
    if(!output)return fail();
    const size=bytes=>+(bytes/1048576).toFixed(3);
    const info=size(file.size)+' → '+size(output.length)+' '+t('Mio','ميغا');
    try{
     const buffer=output.buffer.slice(output.byteOffset,output.byteOffset+output.length);
     const packed=EtchoModels.inspect(buffer);
     if((packed.animations?.length||0)!==(data.animations?.length||0))return fail();
     let mode='HD';try{EtchoModels.inspect(buffer,'eco');mode='Éco + HD'}catch{}
     url=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));
     save.href=url;save.download=file.name.replace(/\.glb$/i,'')+'-etcho.glb';save.hidden=false;
     finish(info+' · '+mode+(output.length>=file.size?t(' · Original plus léger.',' · الملف الأصلي أخفّ.'):''))
    }catch{finish(info+t(' · Hors limites pour le lecteur.',' · يتجاوز حدود العرض.'))}
   };
   job.postMessage({source,draco,ktx},[source])
  }catch{fail()}
 };
})();
