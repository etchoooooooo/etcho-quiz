/* Etcho Quiz markerless tracking. Uses the unmodified 8th Wall binary (SLAM)
   under its separate license. https://github.com/8thwall/engine/blob/main/LICENSE */
const EtchoWorld=(()=>{
 let loading=null;
 const sdk=new URL('vendor/8thwall/xr.js',location.href).href; // Engine Binary 1.0.0, shipped unmodified.
 function prepare(){
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{
   let script,timer;
   const done=()=>{clearTimeout(timer);window.removeEventListener('xrloaded',ready);resolve(window.XR8)};
   const fail=()=>{clearTimeout(timer);window.removeEventListener('xrloaded',ready);script?.remove();reject(Error('8th Wall unavailable'))};
   const ready=()=>{const xr=window.XR8;if(!xr?.XrController)return;
    Promise.resolve().then(()=>xr.loadChunk?.('slam')).then(done,fail)
   };
   timer=setTimeout(fail,20000);
   if(window.XR8?.XrController){ready();return}
   window.addEventListener('xrloaded',ready,{once:true});
   script=document.createElement('script');script.src=sdk;script.async=true;script.crossOrigin='anonymous';
   script.dataset.preloadChunks='slam';script.onerror=fail;
   document.head.append(script)
  }).catch(e=>{loading=null;throw e});
  return loading
 }
 // This is called directly from the second tap, preserving iOS user activation.
 function permissions(){
  const requests=[];
  for(const name of ['DeviceMotionEvent','DeviceOrientationEvent']){
   const C=window[name];
   if(typeof C?.requestPermission==='function')requests.push(C.requestPermission())
  }
  return Promise.all(requests).then(a=>{if(a.some(x=>x!=='granted'))throw Error('Motion permission denied')})
 }
 function start(xr,canvas,callbacks){
  let running=true,started=false;
  const resize=()=>{
   const rect=canvas.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1,1152/Math.max(rect.width,rect.height,1));
   if(rect.width&&rect.height){
    const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h
   }
  };
  const observer=new ResizeObserver(resize);resize();observer.observe(canvas);
  const stop=()=>{
   if(!running)return;running=false;observer.disconnect();
   try{xr.stop()}catch{}
   try{xr.clearCameraPipelineModules()}catch{}
  };
  const failure=e=>{if(!running)return;stop();callbacks.error(e)};
  try{
   xr.clearCameraPipelineModules();
   xr.XrController.configure({disableWorldTracking:false,scale:'absolute'});
   xr.addCameraPipelineModules([
    xr.GlTextureRenderer.pipelineModule(),xr.XrController.pipelineModule(),{
     name:'etcho-world',
     onStart(){
      if(!running)return;
      started=true;
      xr.XrController.updateCameraProjectionMatrix({origin:{x:0,y:1.6,z:0},facing:{w:1,x:0,y:0,z:0}});
      callbacks.started()
     },
     onUpdate({processCpuResult}){
      if(!running||!started)return;
      const r=processCpuResult?.reality;
      if(r?.position&&r?.rotation&&r?.intrinsics?.length===16)callbacks.frame(r)
     },
     onException:failure,
     onCameraStatusChange({status}){if(status==='failed')failure(Error('Camera unavailable'))}
    }
   ]);
   Promise.resolve(xr.run({canvas,allowedDevices:xr.XrConfig.device().MOBILE,cameraConfig:{direction:xr.XrConfig.camera().BACK}})).catch(failure)
  }catch(e){failure(e)}
  return stop
 }
 return {prepare,permissions,start}
})();
