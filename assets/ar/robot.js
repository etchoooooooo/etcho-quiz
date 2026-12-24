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
  // Each model has its own mixer. Gestures use the audio clock, while the jetpack
  // has separate tracks on the flight pivot, legs and exhaust only.
  const cues=plan.cues;
  function rig(model){
   const root=model.scene,mixer=new T.AnimationMixer(root),actions={};
   for(const clip of model.animations){
    if(['Lesson','Talking','Flight'].includes(clip.name))continue;
    const a=mixer.clipAction(clip);a.play();a.paused=true;a.weight=0;actions[clip.name]=a
   }
   return {root,mixer,actions,lips:root.getObjectByName('Smile')}
  }
  function releaseMeshes(root){
   const resources=new Set();
   root.traverse(o=>{
    if(o.geometry)resources.add(o.geometry);
    if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
   });
   for(const resource of resources)resource.dispose()
  }
  const original=rig(gltf);
  let current=original,flying=null,loading=null,wantsFlight=false;
  function swap(next){
   if(current===next)return;
   body.remove(current.root);current=next;body.add(next.root);
   for(const a of Object.values(next.actions))a.weight=0;
   prev=-1;dirty=true;
  }
  function selectModel(air){
   wantsFlight=air;
   if(!air){swap(original);return}
   if(flying){swap(flying);return}
   if(loading)return;
   loading=new T.GLTFLoader().loadAsync('flight.glb?v=__V__').then(model=>{
    if(!live){releaseMeshes(model.scene);return}
    flying=rig(model);
    if(wantsFlight)swap(flying)
   }).catch(()=>{
    loading=null;
    if(live&&wantsFlight)hint('Modèle volant indisponible. Affichage du robot classique.','تعذر تحميل النفّاثات. سيظهر الروبوت العادي.')
   })
  }
  let live=true,mode='flat',session=null,source=null,space=null,stream=null,tracker=null;
  let dirty=true,shown=-1,lastIndex=-1,prev=-1,energy=0,stamp=0,epoch=0;
  let stopWorld=null,worldXR=null,worldReady=false,worldTracking=false,worldPhase='',worldResume=false,worldTimer=null;
  const worldPosition=new T.Vector3(),worldRay=new T.Vector3();
  function clearWorld(){
   clearTimeout(worldTimer);worldTimer=null;
   const stop=stopWorld;stopWorld=null;stop?.();
   worldReady=false;worldTracking=false;worldPhase='';worldXR=null;worldResume=false;
   $('worldFeed').hidden=true;$('worldAim').hidden=true;$('worldStatus').hidden=true;
   $('worldModelRow').hidden=true;$('overlay').classList.remove('world');
  }
  let refreshHint=()=>{};
  function hint(fr,arabic){refreshHint=()=>$('hint').textContent=t(fr,arabic);refreshHint()}
  function playback(){
   const {actions,mixer,lips}=current;
   if(actions.Hover){
    actions.Hover.time=(performance.now()/1000)%actions.Hover.getClip().duration;
    actions.Hover.weight=1
   }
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
   if(mode!=='world')camera.updateProjectionMatrix();if(mode==='free')layout()
  }
  const observer=new ResizeObserver(resize);observer.observe(stage);
  function stopCamera(){
   $('cover').hidden=true;
   stream?.getTracks().forEach(tr=>tr.stop());stream=null;video.srcObject=null;video.hidden=true;tracker=null;
  }
  const selected=id=>{
   for(const b of $('modes').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id===id))
  };
  const eye=new T.Matrix4(),target=new T.Matrix4();
  const offset=new T.Matrix4(),faceCamera=new T.Matrix4().makeRotationX(Math.PI/2);
  let anySurface=false,placed=false,drag=null;
  const screenPoint={x:.5,y:.54};
  function layout(){
   const scale=Number($('robotSize').value)/100;
   $('sizeText').textContent=Math.round(scale*100)+'%';
   $('depthText').textContent=Number($('distance').value).toFixed(1)+' m';
   const wall=mode==='card'&&$('wallPose').checked;
   const vertical=mode==='xr'&&placed&&anySurface&&Math.abs(target.elements[5])<.55;
   if(!wall)$('cover').hidden=true;
   const air=mode==='world'&&$('worldModel').value==='flight';
   $('coverOption').hidden=!wall;
   if(wall&&!$('hideMarker').checked)$('cover').hidden=true;
   selectModel(wall||vertical||air);
   body.position.set(0,0,0);
   if(mode==='xr'){
    const height=(anySurface ? .45 : .25)*scale;
    body.scale.setScalar(height/.60);
    // Centre the robot on vertical targets. Keep his feet on shallow slopes.
    if(placed&&anySurface){
     body.position.y=vertical?-height*.57:0;
     body.position.z=vertical?height*.16:0;
    }
   }else if(mode==='card'){
    const height=.22*scale;
    body.rotation.x=wall?0:Math.PI/2;
    body.scale.setScalar(height/.60);
    if(wall)body.position.set(0,-height*.57,height*.08);
   }else if(mode==='world'){
    const height=(air?.62:.34)*scale;
    body.rotation.set(0,0,0);
    body.scale.setScalar(height/.60);
    // The tapped point is the centre of a flying robot, or its feet in desk mode.
    body.position.y=air?-height*.51:0;
   }else if(mode==='free'){
    // Project the dragged screen position onto a plane one unit from the lens.
    const h=2*Math.tan(camera.fov*Math.PI/360);
    const height=h*.5*Math.min(1,camera.aspect)*scale;
    base.position.set((screenPoint.x-.5)*h*camera.aspect,(.5-screenPoint.y)*h-height/2,-1);
    body.scale.setScalar(height/.60)
   }
   dirty=true
  }
  function cardHint(){
   if(base.visible)hint('Carte reconnue. Appuie sur lecture.','تم التعرف على البطاقة. اضغط على تشغيل.');
   else if($('wallPose').checked)hint('Cadre la carte de face, flèche vers le bas.','صوّر البطاقة من الأمام والسهم نحو الأسفل.');
   else hint('Filme la carte de biais, flèche vers toi.','صوّر البطاقة بزاوية مائلة والسهم نحوك.')
  }
  function moveRobot(e){
   if(mode!=='free'||e.pointerId!==drag)return;
   const rect=canvas.getBoundingClientRect();
   screenPoint.x=Math.min(.94,Math.max(.06,(e.clientX-rect.left)/rect.width));
   screenPoint.y=Math.min(.94,Math.max(.06,(e.clientY-rect.top)/rect.height));
   layout()
  }
  canvas.onpointerdown=e=>{
   if(mode!=='free'||!e.isPrimary)return;
   drag=e.pointerId;canvas.setPointerCapture(drag);moveRobot(e)
  };
  canvas.onpointermove=moveRobot;
  canvas.onlostpointercapture=()=>{drag=null};
  $('robotSize').oninput=layout;
  $('wallPose').onchange=$('deskPose').onchange=()=>{if(mode==='card'){layout();cardHint()}};
  $('hideMarker').onchange=layout;
  $('worldModel').onchange=layout;
  function resetPlacement(){
   placed=false;base.visible=false;ring.visible=false;
   $('reposition').hidden=true;$('place').hidden=false;$('place').disabled=true;
   $('manualRow').hidden=!anySurface;
   $('manualDepth').disabled=!source;
   $('manualDepth').checked=anySurface&&(!source||$('manualDepth').checked);
   $('depthRow').hidden=!$('manualDepth').checked;layout()
  }
  $('reposition').onclick=()=>mode==='world'?worldReset():resetPlacement();
  $('manualDepth').onchange=resetPlacement;
  $('distance').oninput=layout;
  function flat(){
   if(!live)return;
   ++epoch;clearWorld();stopCamera();
   try{source?.cancel()}catch{}
   if(session){const old=session;session=null;old.end().catch(()=>{})}
   source=null;space=null;ring.visible=false;mode='flat';renderer.xr.enabled=false;
   selected('flat');placed=false;drag=null;selectModel(false);
   $('overlay').classList.remove('xr','manual');
   for(const id of ['place','leave','placement','manualRow','depthRow','reposition','cardOptions','coverOption'])$(id).hidden=true;
   $('manualDepth').checked=false;$('robotSize').value=100;$('place').textContent=t('Placer ici','ثبّت الروبوت هنا');
   base.visible=true;base.position.set(0,0,0);base.rotation.set(0,0,0);
   body.position.set(0,0,0);body.rotation.set(0,0,0);body.scale.setScalar(1);
   camera.position.set(0,.34,1.1);camera.rotation.set(0,0,0);controls.enabled=true;resize();
   hint('Lance la lecture. Glisse pour tourner le robot.','شغّل الصوت، واسحب لتدوير الروبوت.')
  }
  const xrError=()=>hint('WebXR indisponible. Choisis « Caméra libre » pour placer à la main ou « Avec la carte » pour suivre le tableau.','WebXR غير متاح هنا. اختر «كاميرا حرة» للوضع اليدوي أو «بالبطاقة» للتثبيت على الصبورة.');
  async function startXR(any){
   flat();
   if(!navigator.xr||!isSecureContext){xrError();return}
   const n=epoch;
   anySurface=any;
   try{
    const sess=await navigator.xr.requestSession('immersive-ar',{
     requiredFeatures:any?['dom-overlay']:['hit-test','dom-overlay'],
     optionalFeatures:any?['hit-test']:[],domOverlay:{root:$('overlay')}
    });
    if(!live||n!==epoch){await sess.end();return}
    session=sess;mode='xr';controls.enabled=false;audio.pause();base.visible=false;
    selected(any?'surface':'table');
    $('overlay').classList.add('xr');$('leave').hidden=false;$('placement').hidden=false;
    $('place').hidden=false;$('place').disabled=true;$('place').textContent=t('Initialisation…','جارٍ التهيئة…');
    sess.addEventListener('end',()=>{if(session===sess){session=null;flat()}});
    renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sess);
    if(n!==epoch)return;
    const viewer=await sess.requestReferenceSpace('viewer');
    // Some runtimes only support plane hits. Others can also use feature points.
    let hit=null;
    if(sess.requestHitTestSource){
     for(const types of (any?[['plane','point'],['plane']]:[['plane']])){
      if(n!==epoch)return;
      try{hit=await sess.requestHitTestSource({space:viewer,entityTypes:types});if(hit)break}catch{}
     }
    }
    if(n!==epoch){hit?.cancel();return}
    if(!any&&!hit)throw Error('no hit-test');
    space=renderer.xr.getReferenceSpace();source=hit;resetPlacement();
   }catch{if(live&&n===epoch){flat();xrError()}}
  }
  function place(){
   if(mode==='world'){worldAction();return}
   if(mode!=='xr'||!ring.visible||placed)return;
   target.copy(ring.matrix);base.position.setFromMatrixPosition(target);
   const p=new T.Vector3().setFromMatrixPosition(eye);
   base.rotation.set(0,Math.atan2(p.x-base.position.x,p.z-base.position.z),0);
   placed=true;layout();base.visible=true;ring.visible=false;$('place').hidden=true;
   $('manualRow').hidden=true;$('depthRow').hidden=true;$('reposition').hidden=false;
   play()
  }
  function updateXR(frame){
   if(!frame||!space||placed)return;
   const viewer=frame.getViewerPose(space);
   ring.visible=false;
   if(viewer){
    eye.fromArray(viewer.transform.matrix);
    if(anySurface&&$('manualDepth').checked){
     // A camera ray at a user-selected distance, then fixed in local XR space.
     ring.matrix.copy(eye).multiply(offset.makeTranslation(0,0,-Number($('distance').value))).multiply(faceCamera);
     ring.visible=true
    }else if(source){
     for(const hit of frame.getHitTestResults(source)){
      const pose=hit.getPose(space);
      if(!pose||(!anySurface&&pose.transform.matrix[5]<=.85))continue;
      ring.matrix.fromArray(pose.transform.matrix);ring.visible=true;break
     }
    }
   }
   ring.matrixWorldNeedsUpdate=true;
   $('place').disabled=!ring.visible;
   const text=ring.visible?t('Placer le robot ici','ثبّت الروبوت هنا'):anySurface?t('Vise la surface ou règle la distance','وجّه الهاتف نحو السطح أو حدّد المسافة'):t('Balaye la table doucement','حرّك الهاتف ببطء فوق الطاولة');
   if($('place').textContent!==text)$('place').textContent=text
  }
  async function openCamera(free){
   flat();const n=epoch;
   audio.pause();hint('Autorise la caméra.','اسمح باستعمال الكاميرا.');
   try{
    if(!isSecureContext||!navigator.mediaDevices)throw Error();
    const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960}},audio:false});
    if(!live||epoch!==n){feed.getTracks().forEach(x=>x.stop());return}
    stream=feed;video.srcObject=feed;video.hidden=false;
    await video.play();
    if(!live||epoch!==n)return;
    camera.position.set(0,0,0);camera.rotation.set(0,0,0);controls.enabled=false;
    $('placement').hidden=false;
    if(free){
     mode='free';selected('free');$('overlay').classList.add('manual');
     screenPoint.x=.5;screenPoint.y=.54;resize();layout();
     hint('Touche ou glisse pour placer le robot. Sa position reste fixe à l’écran, sans suivi du décor.','المس الصورة أو اسحب الروبوت. يبقى ثابتاً على الشاشة ولا يتتبع السطح.');
     return
    }
    base.visible=false;
    for(const f of ['cv','aruco','svd','posit1'])await lib('vendor/'+f+'.js');
    if(!live||epoch!==n)return;
    const buf=document.createElement('canvas'),ctx=buf.getContext('2d',{willReadFrequently:true});
    const detector=new AR.Detector({dictionaryName:'ARUCO_MIP_36h12',maxHammingDistance:4});
    mode='card';selected('mark');$('cardOptions').hidden=false;layout();
    let last=0,found=-1000,first=true,resume=false;
    cardHint();
    tracker=ms=>{
     if(ms-last<76||video.readyState<2)return;
     last=ms;
     const ratio=video.videoWidth/video.videoHeight;
     const w=Math.round(540*Math.min(ratio,1)),h=Math.round(w/ratio);
     if(buf.width!==w||buf.height!==h){buf.width=w;buf.height=h}
     ctx.drawImage(video,0,0,w,h);
     const tag=detector.detect(ctx.getImageData(0,0,w,h)).find(q=>q.id===42);
     const lost=()=>{
      if(ms-found<=550||!base.visible)return;
      $('cover').hidden=true;base.visible=false;resume=!audio.paused;audio.pause();
      hint('Carte perdue. Recadre-la pour reprendre.','البطاقة خارج الصورة. وجّه الكاميرا إليها للمتابعة.')
     };
     if(tag){
      const focal=Math.max(w,h)*.94;
      const points=tag.corners.map(p=>({x:p.x-w/2,y:h/2-p.y}));
      const pose=new POS.Posit(.12,focal).pose(points),R=pose.bestRotation,V=pose.bestTranslation;
      if(!R||!V||!V.every(Number.isFinite)||V[2]<.06||V[2]>5||!R.flat().every(Number.isFinite))return lost();
      // Hide the printed fiducial in the composite only. Detection always
      // samples the original video, independent of the 3D view and this mask.
      if($('wallPose').checked&&$('hideMarker').checked){
       const c=tag.corners;
       const cx=c.reduce((a,q)=>a+q.x,0)/4,cy=c.reduce((a,q)=>a+q.y,0)/4;
       $('mask').ownerSVGElement.setAttribute('viewBox','0 0 '+w+' '+h);
       $('mask').setAttribute('points',c.map(q=>[cx+1.09*(q.x-cx),cy+1.09*(q.y-cy)].join(',')).join(' '));
       $('cover').hidden=false
      }
      const mat=new T.Matrix4().set(R[0][0],R[0][1],-R[0][2],0,R[1][0],R[1][1],-R[1][2],0,-R[2][0],-R[2][1],R[2][2],0,0,0,0,1);
      const quat=new T.Quaternion().setFromRotationMatrix(mat).normalize(),p=new T.Vector3(V[0],V[1],-V[2]);
      camera.fov=Math.atan(Math.max(h,w/camera.aspect)/(2*focal))*360/Math.PI;camera.updateProjectionMatrix();
      base.position.lerp(p,base.visible?.52:1);base.quaternion.slerp(quat,base.visible?.38:1);found=ms;
      if(!base.visible){
       base.visible=true;cardHint();
       if(resume&&!first)play();first=false
      }
     }else lost()
    }
   }catch{if(live&&n===epoch){flat();hint('Caméra inaccessible. Autorise-la sur la page HTTPS ou continue en 3D.','الكاميرا غير متاحة. اسمح بها على صفحة HTTPS أو استعمل عرض 3D.')}}
  }
  function worldError(){
   flat();hint('AR sans carte indisponible. Vérifie Safari iOS 16.4+, HTTPS et les permissions. Les autres modes restent disponibles.','الواقع المعزز بدون بطاقة غير متاح. تحقق من Safari iOS 16.4+ وHTTPS وصلاحيات الكاميرا والحركة. الأوضاع الأخرى متاحة.')
  }
  function worldMessage(fr,ar){
   refreshHint=()=>{const msg=t(fr,ar);$('hint').textContent=msg;$('worldStatus').textContent=msg};refreshHint();
  }
  async function startWorld(flight=true){
   flat();const n=epoch;audio.pause();
   if(!isSecureContext||!navigator.mediaDevices){worldError();return}
   mode='world';worldPhase='loading';controls.enabled=false;renderer.clear();
   base.visible=false;selected('world');$('overlay').classList.add('world');
   $('worldFeed').hidden=false;$('leave').hidden=false;$('placement').hidden=false;
   $('worldModelRow').hidden=false;$('worldStatus').hidden=false;
   $('worldModel').value=flight?'flight':'desk';$('distance').value=1.5;
   $('depthRow').hidden=false;$('place').hidden=false;$('place').disabled=true;
   $('place').textContent=t('Chargement…','جارٍ التحميل…');layout();
   worldMessage('Chargement du moteur AR (première fois).','جارٍ تحميل محرك الواقع المعزز أول مرة.');
   try{
    await lib('world.js');
    const xr=await EtchoWorld.prepare();
    if(!live||n!==epoch)return;
    if(!xr.XrDevice.isDeviceBrowserCompatible({allowedDevices:xr.XrConfig.device().MOBILE}))throw Error('Unsupported device');
    worldXR=xr;worldPhase='ready';$('place').disabled=false;
    $('place').textContent=t('Activer la caméra','فتح الكاميرا');
    worldMessage('Appuie pour autoriser la caméra et le mouvement.','اضغط للسماح بالكاميرا والحركة.')
   }catch(e){if(live&&n===epoch){console.warn(e);worldError()}}
  }
  function worldReset(){
   placed=false;base.visible=false;ring.visible=false;worldResume=false;audio.pause();
   $('worldAim').hidden=!worldTracking;$('reposition').hidden=true;$('depthRow').hidden=false;
   $('place').hidden=false;$('place').disabled=!worldTracking;
   $('place').textContent=t('Placer ici','ثبّت الروبوت هنا')
  }
  async function worldAction(){
   if(worldPhase==='ready'){
    const n=epoch,xr=worldXR;worldPhase='starting';$('place').disabled=true;
    $('place').textContent=t('Initialisation…','جارٍ التهيئة…');
    worldMessage('Autorise la caméra et le mouvement.','اسمح بالكاميرا والحركة.');
    try{
     await EtchoWorld.permissions();
     if(!live||n!==epoch)return;
     worldTimer=setTimeout(()=>{if(live&&n===epoch&&!worldReady)worldError()},45000);
     const stop=EtchoWorld.start(xr,$('worldFeed'),{
      started(){
       if(!live||n!==epoch)return;
       worldPhase='running';worldReady=true;worldTracking=null;clearTimeout(worldTimer);
       worldMessage('Balaye lentement le décor pour initialiser le suivi.','حرّك الهاتف ببطء نحو مكان فيه تفاصيل حتى يبدأ التتبع.');
      },
      frame(r){
       if(!live||n!==epoch)return;
       camera.position.set(r.position.x,r.position.y,r.position.z);
       camera.quaternion.set(r.rotation.x,r.rotation.y,r.rotation.z,r.rotation.w);
       camera.projectionMatrix.fromArray(r.intrinsics);
       camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
       camera.updateMatrixWorld(true);
       const tracked=r.trackingStatus==='NORMAL';
       if(tracked!==worldTracking){
        worldTracking=tracked;
        if(tracked){
         if(placed){
          base.visible=true;
          worldMessage('Robot ancré. Le suivi est actif.','الروبوت مثبّت والتتبع شغّال.');
          if(worldResume){worldResume=false;play()}
         }else{
          $('place').disabled=false;$('place').textContent=t('Placer ici','ثبّت الروبوت هنا');
          $('worldAim').hidden=false;
          worldMessage('Vise un point, règle la distance, puis place le robot.','وجّه المؤشر للنقطة المطلوبة واضبط المسافة ثم ثبّت الروبوت.')
         }
        }else{
         if(placed){worldResume=!audio.paused;audio.pause();base.visible=false}
         $('place').disabled=true;$('worldAim').hidden=true;
         worldMessage('Suivi limité. Reviens vers un décor texturé, bouge lentement.','التتبع محدود. وجّه الكاميرا لمكان فيه تفاصيل وحرّك الهاتف ببطء.')
        }
       }
       // Draw only when a pose synchronized with the actual camera image is available.
       if(!document.hidden){playback();renderer.render(scene,camera);shown=audio.currentTime;dirty=false}
      },
      error(e){if(live&&n===epoch){console.warn(e);worldError()}}
     });
     if(n!==epoch){stop();return}stopWorld=stop
    }catch(e){if(live&&n===epoch){console.warn(e);worldError()}}
    return
   }
   if(worldPhase!=='running'||!worldReady||!worldTracking||placed)return;
   // Centre ray using the calibrated perspective (not screen coordinates).
   // Distance is approximate and the resulting point is fixed in SLAM world space.
   worldRay.set(0,0,.5).unproject(camera).sub(camera.position).normalize();
   worldPosition.copy(camera.position).addScaledVector(worldRay,Number($('distance').value));
   base.position.copy(worldPosition);
   base.rotation.set(0,Math.atan2(camera.position.x-base.position.x,camera.position.z-base.position.z),0);
   placed=true;base.visible=true;layout();$('worldAim').hidden=true;
   $('place').hidden=true;$('depthRow').hidden=true;$('reposition').hidden=false;
   worldMessage('Robot ancré. Déplace le téléphone pour vérifier.','تم تثبيت الروبوت، حرّك الهاتف للتأكد.');play()
  }
  $('seeBoard').onclick=()=>{$('wallPose').checked=true;openCamera(false);$('modes').scrollIntoView({block:'start'})};
  $('boardWorld').onclick=()=>{startWorld(true);$('modes').scrollIntoView({block:'start'})};
  $('world').onclick=()=>startWorld(true);
  $('mark').onclick=()=>openCamera(false);$('free').onclick=()=>openCamera(true);
  $('flat').onclick=$('leave').onclick=flat;$('place').onclick=place;
  $('table').onclick=()=>startXR(false);$('surface').onclick=()=>startXR(true);
  flat();
  renderer.setAnimationLoop((ms,frame)=>{
   if(!live||mode==='world'||(mode!=='xr'&&stage.clientWidth===0)||document.hidden)return;
   if(mode==='xr')updateXR(frame);
   else if(ms-stamp<31)return;
   if(mode==='flat'&&!dirty&&audio.paused&&shown===audio.currentTime&&energy<.001)return;
   stamp=ms;tracker?.(ms);playback();renderer.render(scene,camera);shown=audio.currentTime;dirty=false
  });
  return {flat,refreshHint:()=>refreshHint(),dispose(){
   flat();live=false;observer.disconnect();audio.removeEventListener('play',sound);
   renderer.setAnimationLoop(null);controls.dispose();
   for(const r of [original,flying])if(r){r.mixer.stopAllAction();r.mixer.uncacheRoot(r.root);releaseMeshes(r.root)}
   ring.geometry.dispose();ring.material.dispose();
   canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null;
   for(const id of ['table','surface','free','flat','mark','leave','place','reposition','deskPose','wallPose','seeBoard','boardWorld','world','worldModel','hideMarker','manualDepth','distance','robotSize']){
    $(id).onclick=$(id).oninput=$(id).onchange=null
   }
   renderer.dispose()
  }}
 }
 return {mount}
})();
