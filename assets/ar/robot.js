/* Same animation clock in the 3D, WebXR and camera + printed card views. */
const EtchoRobot=(()=>{
 const $=id=>document.getElementById(id);
 async function mount(rec,plan,t,lib){
  const T=AR3,audio=rec.audio,stage=$('stage'),video=$('camera'),canvas=$('scene');
  const gltf=await new T.GLTFLoader().loadAsync('robot.glb?v=__V__');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.005,50);
  const base=new T.Group(),bot=gltf.scene,body=new T.Group();
  scene.add(base);base.add(body);body.add(bot);
  const controls=new T.OrbitControls(camera,canvas);
  controls.enablePan=false;controls.minDistance=.4;controls.maxDistance=3;
  const hemi=new T.HemisphereLight(0xfffaf5,0xb8c3dc,1.85),sun=new T.DirectionalLight(0xfff3dd,2.15),rim=new T.DirectionalLight(0xbde7ff,1.45);
  sun.position.set(2,3,3);rim.position.set(-4,2,-2);scene.add(hemi,sun,rim);
  const ring=new T.Mesh(new T.RingGeometry(.072,.083,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x27e3c0,side:T.DoubleSide}));
  ring.matrixAutoUpdate=false;ring.visible=false;scene.add(ring);
  const mixer=new T.AnimationMixer(bot),actions={};
  for(const clip of gltf.animations){
   if(clip.name==='Lesson'||clip.name==='Talking')continue;
   const a=mixer.clipAction(clip);a.play();a.paused=true;a.weight=0;actions[clip.name]=a
  }
  const lips=bot.getObjectByName('Smile'),cues=plan.cues;
  let live=true,mode='flat',session=null,source=null,space=null,stream=null,tracker=null;
  let dirty=true,shown=-1,lastIndex=-1,prev=-1,energy=0,stamp=0,epoch=0;
  let refreshHint=()=>{};
  function hint(fr,arabic){refreshHint=()=>$('hint').textContent=t(fr,arabic);refreshHint()}
  function playback(){
   const time=audio.currentTime;
   let lo=0,hi=cues.length;
   while(lo<hi){const mid=(lo+hi)>>1;if(cues[mid].at<=time)lo=mid+1;else hi=mid}
   const i=Math.max(0,lo-1),cue=cues[i],elapsed=time-cue.at;
   if(i!==lastIndex||audio.ended||time<shown){
    $('caption').textContent=audio.ended?'':cue.caption;
    $('timeline').children[lastIndex]?.classList.remove('active');
    $('timeline').children[i]?.classList.add('active');lastIndex=i
   }
   const idle=actions.Idle;idle.time=time%idle.getClip().duration;idle.weight=1;
   if(prev!==-1&&prev!==i){const old=actions[cues[prev].animation];if(old&&old!==idle)old.weight=0}
   const action=actions[cue.animation];
   if(action&&action!==idle){
    const len=action.getClip().duration,d=Math.min(len*1.06,(cues[i+1]?.at??rec.d)-cue.at);
    const p=Math.min(1,Math.max(0,elapsed/d));
    action.time=p*len;
    const blend=Math.min(p*8,(1-p)*8,1);
    action.weight=blend*blend*(3-2*blend);idle.weight=cue.animation==='Blink'?1:1-action.weight
   }
   prev=i;mixer.update(0);
   // Silence closes the mouth. No microphone, transcription or audio upload.
   let level=0;
   if(!audio.paused&&!audio.ended){
    if(rec.meter&&rec.ctx.state==='running'){
     rec.meter.getByteTimeDomainData(rec.wave);let power=0;
     for(let x of rec.wave)power+=((x-128)/128)**2;
     level=Math.max(0,Math.min(1,(Math.sqrt(power/rec.wave.length)-.009)*8.4))
    }else level=.48+.33*Math.sin(27*time)
   }
   energy+=(level-energy)*(level>energy?.8:.46);
   const round=.24*(1+Math.sin(time*13.7));
   lips.morphTargetInfluences[0]=energy*(1-round*.55);
   lips.morphTargetInfluences[1]=energy*round;
  }
  function sound(){
   if(!rec.ctx){
    try{
     const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
     const ctx=new C(),meter=ctx.createAnalyser();meter.fftSize=1024;
     const input=ctx.createMediaElementSource(audio);input.connect(ctx.destination);input.connect(meter);
     Object.assign(rec,{ctx,meter,input,wave:new Uint8Array(meter.fftSize)})
    }catch{return}
   }
   if(rec.ctx.state==='suspended')rec.ctx.resume().catch(()=>{})
  }
  function play(){sound();audio.play().catch(()=>hint('Appuie sur lecture pour démarrer.','اضغط على تشغيل للبدء.'))}
  audio.addEventListener('play',sound);
  controls.addEventListener("change",()=>{dirty=true});
  function resize(){
   dirty=true;
   if(!live||mode==='xr')return;
   const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   renderer.setPixelRatio(Math.min(1.55,window.devicePixelRatio||1,1152/Math.max(w,h)));
   renderer.setSize(w,h,false);camera.aspect=w/h;
   if(mode==='flat'){
    camera.fov=38;camera.position.set(0,.34,Math.max(1.05,1.12/camera.aspect));controls.target.set(0,.30,0);controls.update()
   }
   camera.updateProjectionMatrix()
  }
  const observer=new ResizeObserver(resize);observer.observe(stage);
  function stopCamera(){
   stream?.getTracks().forEach(tr=>tr.stop());stream=null;video.srcObject=null;video.hidden=true;tracker=null;
  }
  function flat(){
   if(!live)return;
   ++epoch;stopCamera();
   try{source?.cancel()}catch{}
   if(session){const old=session;session=null;old.end().catch(()=>{})}
   source=null;space=null;ring.visible=false;mode='flat';renderer.xr.enabled=false;
   $('overlay').classList.remove('xr');$('place').hidden=true;$('leave').hidden=true;
   base.visible=true;base.position.set(0,0,0);base.rotation.set(0,0,0);body.rotation.set(0,0,0);body.scale.setScalar(1);
   camera.position.set(0,.34,1.1);camera.rotation.set(0,0,0);controls.enabled=true;resize();
   hint('Lance la lecture. Glisse pour tourner le robot.','شغّل الصوت، واسحب لتدوير الروبوت.')
  }
  const xrError=()=>hint('WebXR indisponible ici. Sur iPhone, utilise la carte de table ou la vue 3D.','WebXR غير متاح هنا. على iPhone استعمل بطاقة الطاولة أو عرض 3D.');
  async function table(){
   if(!navigator.xr||!isSecureContext){xrError();return}
   flat();const n=epoch;
   try{
    const sess=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],optionalFeatures:['local-floor'],domOverlay:{root:$('overlay')}});
    if(!live||n!==epoch){await sess.end();return}
    session=sess;mode='xr';controls.enabled=false;audio.pause();base.visible=false;
    $('overlay').classList.add('xr');$('leave').hidden=false;$('place').hidden=false;
    $('place').disabled=true;$('place').textContent=t('Balaye la table doucement','حرّك الهاتف ببطء فوق الطاولة');
    sess.addEventListener('end',()=>{if(session===sess){session=null;flat()}});
    renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sess);
    const viewer=await sess.requestReferenceSpace('viewer');
    const hit=await sess.requestHitTestSource({space:viewer});
    if(n!==epoch){hit.cancel();return}
    space=renderer.xr.getReferenceSpace();source=hit;
   }catch{if(live&&n===epoch){flat();xrError()}}
  }
  function place(){
   if(mode!=='xr'||!ring.visible)return;
   base.position.setFromMatrixPosition(ring.matrix);
   const p=renderer.xr.getCamera().getWorldPosition(new T.Vector3());
   base.rotation.set(0,Math.atan2(p.x-base.position.x,p.z-base.position.z),0);
   body.scale.setScalar(.25/.60);base.visible=true;ring.visible=false;$('place').hidden=true;
   source?.cancel();source=null;play()
  }
  function updateXR(frame){
   if(!source||!frame||!space)return;
   ring.visible=false;
   for(const hit of frame.getHitTestResults(source)){
    const pose=hit.getPose(space);
    if(pose&&pose.transform.matrix[5]>.85){
     ring.matrix.fromArray(pose.transform.matrix);ring.matrixWorldNeedsUpdate=true;ring.visible=true;break
    }
   }
   $('place').disabled=!ring.visible;
   const text=ring.visible?t('Placer le robot ici','ثبّت الروبوت هنا'):t('Balaye la table doucement','حرّك الهاتف ببطء فوق الطاولة');
   if($('place').textContent!==text)$('place').textContent=text
  }
  async function mark(){
   flat();const n=epoch;
   audio.pause();hint('Autorise la caméra puis cadre la carte.','اسمح بالكاميرا ووجّهها إلى البطاقة.');
   try{
    if(!isSecureContext||!navigator.mediaDevices)throw Error();
    const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960}},audio:false});
    if(!live||epoch!==n){feed.getTracks().forEach(x=>x.stop());return}
    stream=feed;video.srcObject=feed;video.hidden=false;
    await video.play();
    for(const f of ['cv','aruco','svd','posit1'])await lib('vendor/'+f+'.js');
    if(!live||epoch!==n)return;
    const buf=document.createElement('canvas'),ctx=buf.getContext('2d',{willReadFrequently:true});
    const detector=new AR.Detector({dictionaryName:'ARUCO_MIP_36h12',maxHammingDistance:4});
    controls.enabled=false;mode='card';base.visible=false;
    camera.position.set(0,0,0);camera.rotation.set(0,0,0);body.rotation.x=Math.PI/2;body.scale.setScalar(.22/.60);
    let last=0,found=-1000,first=true,resume=false;
    hint('Vise la carte entière, le bord marqué vers toi.','وجّه الكاميرا إلى البطاقة كاملة والسهم في اتجاهك.');
    tracker=ms=>{
     if(ms-last<76||video.readyState<2)return;
     last=ms;
     const ratio=video.videoWidth/video.videoHeight;
     const w=Math.round(540*Math.min(ratio,1)),h=Math.round(w/ratio);
     if(buf.width!==w||buf.height!==h){buf.width=w;buf.height=h}
     ctx.drawImage(video,0,0,w,h);
     const tag=detector.detect(ctx.getImageData(0,0,w,h)).find(q=>q.id===42);
     if(tag){
      const focal=Math.max(w,h)*.94;
      const points=tag.corners.map(p=>({x:p.x-w/2,y:h/2-p.y}));
      const pose=new POS.Posit(.12,focal).pose(points),R=pose.bestRotation,V=pose.bestTranslation;
      if(!R||!V||!V.every(Number.isFinite)||V[2]<.06||V[2]>5||!R.flat().every(Number.isFinite))return;
      const mat=new T.Matrix4().set(R[0][0],R[0][1],-R[0][2],0,R[1][0],R[1][1],-R[1][2],0,-R[2][0],-R[2][1],R[2][2],0,0,0,0,1);
      const quat=new T.Quaternion().setFromRotationMatrix(mat).normalize(),p=new T.Vector3(V[0],V[1],-V[2]);
      camera.fov=Math.atan(Math.max(h,w/camera.aspect)/(2*focal))*360/Math.PI;camera.updateProjectionMatrix();
      base.position.lerp(p,base.visible?.52:1);base.quaternion.slerp(quat,base.visible?.38:1);found=ms;
      if(!base.visible){
       base.visible=true;hint('Carte reconnue. Appuie sur lecture.','تم التعرف على البطاقة. اضغط على تشغيل.');
       if(resume&&!first)play();first=false
      }
     }else if(ms-found>550&&base.visible){
      base.visible=false;resume=!audio.paused;audio.pause();hint('Carte perdue. Recadre-la pour reprendre.','البطاقة خارج الصورة. وجّه الكاميرا إليها للمتابعة.')
     }
    }
   }catch{if(live&&n===epoch){flat();hint('Caméra inaccessible. Autorise-la sur la page HTTPS ou continue en 3D.','الكاميرا غير متاحة. اسمح بها على صفحة HTTPS أو استعمل عرض 3D.')}}
  }
  $('mark').onclick=mark;$('flat').onclick=$('leave').onclick=flat;$('place').onclick=place;$('table').onclick=table;
  flat();
  renderer.setAnimationLoop((ms,frame)=>{
   if(!live||stage.clientWidth===0||document.hidden)return;
   if(mode==='xr')updateXR(frame);
   else if(ms-stamp<31)return;
   if(mode==='flat'&&!dirty&&audio.paused&&shown===audio.currentTime&&energy<.001)return;
   stamp=ms;tracker?.(ms);playback();renderer.render(scene,camera);shown=audio.currentTime;dirty=false
  });
  return {flat,refreshHint:()=>refreshHint(),dispose(){
   flat();live=false;observer.disconnect();audio.removeEventListener('play',sound);
   renderer.setAnimationLoop(null);controls.dispose();mixer.stopAllAction();mixer.uncacheRoot(bot);
   scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});
   renderer.dispose()
  }}
 }
 return {mount}
})();
