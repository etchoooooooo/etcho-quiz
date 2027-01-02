/* Same animation clock in the 3D, WebXR and camera views. */
const EtchoRobot=(()=>{
 const $=id=>document.getElementById(id);
 async function mount(rec,plan,t,lib){
  const T=AR3,audio=rec.audio,stage=$('stage'),video=$('camera'),canvas=$('scene');
  const gltf=await new T.GLTFLoader().loadAsync('robot.glb?v=__V__',event=>{
   if(event.lengthComputable&&event.total)$('robotProgress').value=event.loaded/event.total
  });
  $('robotProgress').removeAttribute('value');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.005,50);
  const base=new T.Group(),bot=gltf.scene,body=new T.Group();
  const presenter=new T.Group();
  scene.add(base);base.add(body);body.add(presenter);presenter.add(bot);
  const controls=new T.OrbitControls(camera,canvas);
  controls.enablePan=false;controls.minDistance=.4;controls.maxDistance=3;
  const hemi=new T.HemisphereLight(0xfffaf5,0xb8c3dc,1.85),sun=new T.DirectionalLight(0xfff3dd,2.15),rim=new T.DirectionalLight(0xbde7ff,1.45);
  sun.position.set(2,3,3);rim.position.set(-4,2,-2);scene.add(hemi,sun,rim);
  const ring=new T.Mesh(new T.RingGeometry(.072,.083,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x27e3c0,side:T.DoubleSide}));
  ring.matrixAutoUpdate=false;ring.visible=false;scene.add(ring);
  // Each model has its own mixer. Gestures use the audio clock, while the jetpack
  // has separate tracks on the flight pivot, legs and exhaust only.
  const cues=plan.cues,origins=[];
  cues.forEach((cue,i)=>origins.push(i&&cue.model===cues[i-1].model?origins[i-1]:cue.at));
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
   if(materials.size)ghost(false);
   presenter.remove(current.root);current=next;presenter.add(next.root);
   for(const a of Object.values(next.actions))a.weight=0;
   if(!placed&&ring.visible)ghost(true);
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
  let live=true,mode='flat',session=null,source=null,space=null,stream=null;
  let dirty=true,shown=-1,lastIndex=-1,prev=-1,energy=0,stamp=0,epoch=0;
  let stopWorld=null,worldXR=null,worldTracking=false,worldPhase='',worldResume=false;

  function clearWorld(){
   const stop=stopWorld;stopWorld=null;stop?.();
   worldTracking=false;worldPhase='';worldXR=null;worldResume=false;
   $('worldFeed').hidden=true;$('worldAim').hidden=true;$('worldStatus').hidden=true;
   $('worldModelRow').hidden=true;$('overlay').classList.remove('world');
  }
  const needsModels=cues.some(q=>q.model);
  const aids=needsModels&&typeof EtchoModels!=='undefined'?EtchoModels.mount(body,presenter,plan,t,()=>{dirty=true},renderer):null;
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
   if(aids){
    const next=cues[i+1];
    aids.sync(audio.ended?null:cue.model,!audio.paused&&next&&next.at-time<=4?next.model:null);
    aids.lab.frame(time-origins[i])
   }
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
  function play(){if(rec.guided)return;sound();audio.play().catch(()=>hint('Appuie sur lecture pour démarrer.','اضغط على تشغيل للبدء.'))}
  audio.addEventListener('play',sound);
  controls.addEventListener("change",()=>{dirty=true});
  function resize(){
   dirty=true;
   if(!live||mode==='xr')return;
   const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   const quality=aids?.quality()||$('quality').value;
   const pixelRatio=quality==='high'?Math.min(2,2048/Math.max(w,h)):quality==='eco'?Math.min(1,820/Math.max(w,h)):Math.min(1.55,window.devicePixelRatio||1,1152/Math.max(w,h));
   renderer.setPixelRatio(pixelRatio);
   renderer.setSize(w,h,false);camera.aspect=w/h;
   if(mode==='flat'){
    camera.fov=38;camera.position.set(0,.34,Math.max(1.05,1.12/camera.aspect));controls.target.set(0,.30,0);controls.update()
   }
   if(mode!=='world')camera.updateProjectionMatrix();if(mode==='free')layout()
  }
  $('quality').onchange=resize;
  const observer=new ResizeObserver(resize);observer.observe(stage);
  function stopCamera(){
   stream?.getTracks().forEach(tr=>tr.stop());stream=null;video.srcObject=null;video.hidden=true;
  }
  const selected=id=>{
   for(const b of $('modes').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.id===id))
  };
  const eye=new T.Matrix4(),target=new T.Matrix4();
  const faceCamera=new T.Matrix4().makeRotationX(Math.PI/2);
  let placed=false,manual=false,offer=false,surfaceTimer=null;
  const screenPoint={x:.5,y:.54,moved:false};
  function layout(){
   const scale=Number($('robotSize').value)/100;
   $('sizeText').textContent=Math.round(scale*100)+'%';
   $('depthText').textContent=Number($('distance').value).toFixed(1)+' m';
   const vertical=mode==='xr'&&hasPlane&&!manual&&Math.abs(target.elements[5])<.55;
   const air=mode==='world'&&$('worldModel').value==='flight';
   selectModel(vertical||air);
   body.position.set(0,0,0);
   if(mode==='xr'){
    const height=.45*scale;
    body.scale.setScalar(height/.60);
    // Centre the robot on vertical targets. Keep his feet on shallow slopes.
    if(manual)body.position.y=-height*.5;
    else if(hasPlane){
     body.position.y=vertical?-height*.57:0;
     body.position.z=vertical?height*.16:0;
    }
   }else if(mode==='world'){
    const height=(air?.62:.34)*scale;
    body.rotation.set(0,0,0);
    body.scale.setScalar(height/.60);
    // The tapped point is the centre of a flying robot, or its feet in desk mode.
    body.position.y=(air||manual)?-height*.51:0;
   }else if(mode==='free'){
    // Project the dragged screen position onto a plane one unit from the lens.
    const h=2*Math.tan(camera.fov*Math.PI/360);
    const height=h*(expanded ? .65 : .5)*Math.min(1,camera.aspect)*scale;
    const y=expanded&&!screenPoint.moved&&camera.aspect<1 ? .405 : screenPoint.y;
    base.position.set((screenPoint.x-.5)*h*camera.aspect,(.5-y)*h-height/2,-1);
    body.scale.setScalar(height/.60)
   }
   body.rotation.y=yaw;dirty=true
  }
  // Drag on the teaching object before OrbitControls or free positioning sees
  // the pointer. Use its projected bounds so thin parts and rings are grabbable.
  const overlay=$('overlay'),expand=$('expandCamera'),resetTurn=$('resetTurn'),panel=$('panelToggle');
  let turning=null,expanded=false;
  const events=new AbortController();
  function listen(el,name,f,capture=false){el.addEventListener(name,f,{capture,signal:events.signal})}
  function eyeCamera(){
   return mode==='xr'&&renderer.xr.isPresenting?renderer.xr.getCamera().cameras[0]||camera:camera
  }
  function hitsObject(e,anchor){
   const box=new T.Box3().setFromObject(anchor),r=stage.getBoundingClientRect();
   if(box.isEmpty()||!r.width||!r.height)return false;
   const cam=eyeCamera(),v=new T.Vector3();
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
   for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    v.set(x,y,z).project(cam);
    if(v.z>1||v.z< -1)continue;
    const px=r.left+(1+v.x)*r.width/2,py=r.top+(1-v.y)*r.height/2;
    x0=Math.min(px,x0);x1=Math.max(px,x1);y0=Math.min(py,y0);y1=Math.max(py,y1)
   }
   const pad=e.pointerType==='mouse'?3:13;
   return e.clientX>=x0-pad&&e.clientX<=x1+pad&&e.clientY>=y0-pad&&e.clientY<=y1+pad
  }
  function endTurn(e){
   if(!turning)return;
   const g=turning;
   if(e&&g.second===e.pointerId){
    g.second=null;g.tap=false;return
   }
   if(e&&e.pointerId!==g.id)return;
   turning=null;stage.classList.remove('turning');
   if(e?.type==='pointerup'&&g.tap&&g.item===aids.anchor.children[0]&&base.visible)
    aids.lab.tap(e,stage.getBoundingClientRect(),eyeCamera());
   for(const id of [g.id,g.second])if(id!=null&&stage.hasPointerCapture(id))stage.releasePointerCapture(id)
  }
  listen(stage,'pointerdown',e=>{
   if(e.target.closest('button,#arBoot'))return;
   if(turning){
    e.preventDefault();e.stopPropagation();
    if(!turning.second&&e.pointerType==='touch'){
     stage.setPointerCapture(e.pointerId);
     Object.assign(turning,{second:e.pointerId,sx:e.clientX,sy:e.clientY,tap:false,
      start:Math.max(8,Math.hypot(e.clientX-turning.x,e.clientY-turning.y)),zoom:aids.zoom})
    }
    return
   }

   if(finger.size){beginRobot(e);return}
   if(!e.isPrimary||e.button!==0)return;
   const anchor=aids?.anchor;
   const turn=(mode==='flat'||mode==='free'||placed)&&anchor?.children.length&&base.visible&&(aids.moving||hitsObject(e,anchor));
   if(!turn){beginRobot(e);return}
   e.preventDefault();e.stopPropagation();stage.setPointerCapture(e.pointerId);

   turning={id:e.pointerId,x:e.clientX,y:e.clientY,tap:true,item:anchor.children[0]};
   stage.classList.add('turning')
  },true);
  listen(stage,'pointermove',e=>{
   if(moveTouch(e))return;
   const g=turning;
   if(!g||(e.pointerId!==g.id&&e.pointerId!==g.second))return;
   e.preventDefault();e.stopPropagation();
   const anchor=aids.anchor;
   if(!base.visible||g.item!==anchor.children[0]){endTurn();return}
   if(g.second!=null){
    if(e.pointerId===g.second){g.sx=e.clientX;g.sy=e.clientY}else{g.x=e.clientX;g.y=e.clientY}
    aids.scale(g.zoom*Math.hypot(g.sx-g.x,g.sy-g.y)/g.start);return
   }
   const dx=e.clientX-g.x,dy=e.clientY-g.y,delta=Math.hypot(dx,dy);
   if(!delta||(g.tap&&delta<4))return;
   g.tap=false;g.x=e.clientX;g.y=e.clientY;
   const cam=eyeCamera();
   if(aids.moving){
    const projected=anchor.getWorldPosition(new T.Vector3()).project(cam);
    projected.x+=2*dx/stage.clientWidth;projected.y-=2*dy/stage.clientHeight;
    const local=body.worldToLocal(projected.unproject(cam));
    aids.move(local.sub(anchor.position));return
   }
   const axis=new T.Vector3(dy,dx,0).normalize()
    .applyQuaternion(cam.getWorldQuaternion(new T.Quaternion()))
    .applyQuaternion(body.getWorldQuaternion(new T.Quaternion()).invert());
   anchor.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,delta*.014)).normalize();
   dirty=true
  },true);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(stage,name,e=>{endTouch(e);endTurn(e)},true);
  resetTurn.onclick=()=>{endTurn();aids?.reset();dirty=true};
  function cameraText(){
   expand.textContent=expanded?t('⤡ Réduire','⤡ تصغير'):t('⛶ Plein écran','⛶ ملء الشاشة');
   expand.setAttribute('aria-pressed',String(expanded));
   const collapsed=overlay.classList.contains('compact');
   panel.textContent=collapsed?t('Afficher les commandes','إظهار التحكّم'):t('Masquer les commandes','إخفاء التحكّم');
   panel.setAttribute('aria-expanded',String(!collapsed))
  }
  function fullMode(on){
   endTurn();expanded=on;
   overlay.classList.toggle('wide',on);overlay.classList.remove('compact');
   document.documentElement.classList.toggle('cameraWide',on);panel.hidden=!on;
   cameraText();resize()
  }
  function minimize(){
   if(expanded)fullMode(false);
   if(document.fullscreenElement===overlay)document.exitFullscreen().catch(()=>{})
  }
  expand.onclick=async()=>{
   if(expanded){minimize();return}
   // Keep the fixed viewport layout if the browser declines native fullscreen.
   fullMode(true);
   if(document.fullscreenEnabled&&overlay.requestFullscreen){
    try{
     await overlay.requestFullscreen();
     if(!expanded&&document.fullscreenElement===overlay)await document.exitFullscreen()
    }catch{}
   }
  };
  panel.onclick=()=>{overlay.classList.toggle('compact');cameraText()};
  listen(document,'fullscreenchange',()=>{
   if(expanded&&document.fullscreenElement!==overlay)fullMode(false)
  });
  listen(document,'keydown',e=>{if(expanded&&e.key==='Escape')minimize()});
  cameraText();
  // Keep the placement pose separate from the lesson object's local transforms.
  const grid=new T.Group(),line=new T.BoxGeometry(.4,.001,.002);
  const ink=new T.MeshBasicMaterial({color:0x30efae,transparent:true,opacity:.84,depthWrite:false});
  for(let i=-4;i<=4;i++){
   const a=new T.Mesh(line,ink),b=new T.Mesh(line,ink);
   a.position.z=b.position.x=i*.05;b.rotation.y=Math.PI/2;grid.add(a,b)
  }
  grid.position.y=.002;ring.add(grid);
  const point=new T.Vector3(),normal=new T.Vector3(),ray=new T.Raycaster().ray;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finger=new Map(),materials=new Map();
  let pinned=false,locked=false,yaw=0,pinch=null,hasPlane=false,lastHit=-Infinity;
  let pointer={x:.5,y:.5},lastLabel='';
  function ghost(on){
   if(!on){
    for(const [m,s] of materials){Object.assign(m,s);m.needsUpdate=true}
    materials.clear();return
   }
   presenter.traverse(o=>{
    if(!o.material)return;
    for(const m of [].concat(o.material)){
     if(materials.has(m))continue;
     materials.set(m,{transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite});
     m.transparent=true;m.opacity*=.52;m.depthWrite=false;m.needsUpdate=true
    }
   })
  }
  function lock(on){
   locked=on;
   $('lockRobot').setAttribute('aria-pressed',String(on));
   $('lockRobot').textContent=on?t('Déverrouiller','فك القفل'):t('Verrouiller','قفل المكان');
   $('robotSize').disabled=on;$('worldModel').disabled=on;
   finger.clear();pinch=null
  }
  // Only count uninterrupted time with a usable pose. Never include downloads or permission prompts.
  function stopSearch(){
   clearTimeout(surfaceTimer);surfaceTimer=null;offer=false
  }
  function startSearch(){
   if(surfaceTimer!==null||offer||placed||manual||!boot.hidden)return;
   const id=epoch;
   surfaceTimer=setTimeout(()=>{
    surfaceTimer=null;
    if(id!==epoch||!live||placed||hasPlane||!boot.hidden)return;
    offer=true;searching()
   },5000)
  }
  function clearPose(){
   stopSearch();manual=false;
   ghost(false);lock(false);pinned=false;hasPlane=false;lastHit=-Infinity;lastLabel='';
   pointer={x:.5,y:.5};yaw=0;body.rotation.y=0;
   $('lockRobot').hidden=true;ring.visible=false;grid.visible=false
  }
  function report(fr,ar){
   const msg=t(fr,ar);
   if(lastLabel!==msg||$('worldStatus').textContent!==msg){
    lastLabel=msg;refreshHint=()=>{const value=t(fr,ar);$('worldStatus').textContent=value;$('hint').textContent=value};refreshHint()
   }
  }
  function preview(matrix,kind,freeze=false){
   stopSearch();
   const wasVertical=hasPlane&&Math.abs(target.elements[5])<.55;
   const first=!hasPlane;
   const measured=kind==='surface';
   ring.matrix.copy(matrix);ring.matrixWorldNeedsUpdate=true;ring.visible=!placed;
   grid.visible=measured;ring.material.color.setHex(measured?0x00ed96:0xffbe44);
   target.copy(matrix);hasPlane=true;
   base.position.setFromMatrixPosition(matrix);
   const cam=eyeCamera().position;
   base.rotation.set(0,Math.atan2(cam.x-base.position.x,cam.z-base.position.z),0);
   base.visible=true;
   if(placed)report('Glisse pour déplacer. Deux doigts pour tourner ou zoomer.','اسحب للتحريك. استعمل جوج صبيعات للتدوير والتكبير.');
   if(!placed){
    if(freeze)pinned=true;
    if(!materials.size)ghost(true);
    if($('place').disabled)$('place').disabled=false;
    const label=t('Confirmer ici','تأكيد المكان');
    if($('place').textContent!==label)$('place').textContent=label;
    if(measured)report('Surface détectée · touche pour ajuster, puis confirme.','تم رصد سطح. المس المكان ثم أكّد.');
    else report('Distance estimée · ajuste le point avant de confirmer.','المسافة تقريبية. عدّل المكان قبل التأكيد.')
   }
   if(first||wasVertical!==(Math.abs(target.elements[5])<.55))layout()
  }
  function searching(){
   base.visible=false;ring.visible=false;hasPlane=false;
   startSearch();
   const button=$('place');
   if(button.disabled!==!offer)button.disabled=!offer;
   const label=offer?t('Placer ici','ضعه هنا'):t('Recherche du support…','جارٍ البحث عن سطح…');
   if($('place').textContent!==label)$('place').textContent=label;
   if(offer)report('Touche un point ou place le robot au centre. Distance estimée.','المس أي نقطة أو ضعه في الوسط. المسافة تقريبية.')
   else report('Balaye doucement une zone éclairée.','حرّك الهاتف ببطء نحو مكان مضاء.')
  }
  function cast(p){
   const cam=eyeCamera();
   ray.origin.copy(cam.position);
   ray.direction.set(p.x*2-1,1-p.y*2,.5).unproject(cam).sub(ray.origin).normalize()
  }
  function manualPose(p,freeze){
   cast(p);ray.at(Number($('distance').value),point);
   const m=new T.Matrix4().makeRotationFromQuaternion(eyeCamera().quaternion).multiply(faceCamera).setPosition(point);
   preview(m,'manual',freeze)
  }
  function worldPoint(p,freeze){
   if(!worldTracking)return;
   let hits=[];
   try{hits=worldXR.XrController.hitTest(p.x,p.y,['DETECTED_SURFACE'])||[]}catch{}
   const hit=hits.find(h=>h.type==='DETECTED_SURFACE'&&h.position&&
    [h.position.x,h.position.y,h.position.z].every(Number.isFinite)&&
    camera.position.distanceTo(point.copy(h.position))>.12&&camera.position.distanceTo(point)<10);
   if(!hit){
    if(!placed&&!pinned)searching();
    return
   }
   const m=new T.Matrix4(),r=hit.rotation;
   if(r&&[r.x,r.y,r.z,r.w].every(Number.isFinite))m.makeRotationFromQuaternion(new T.Quaternion().copy(r).normalize());
   m.setPosition(point.copy(hit.position));
   preview(m,'surface',freeze)
  }
  function touchAt(e){
   const rect=stage.getBoundingClientRect();
   const p={x:clamp((e.clientX-rect.left)/rect.width,0,1),y:clamp((e.clientY-rect.top)/rect.height,0,1)};
   pointer=p;
   if(mode==='free'){screenPoint.moved=true;screenPoint.x=p.x;screenPoint.y=p.y;layout();return}
   if(offer||manual){manual=true;manualPose(p,true);$('depthRow').hidden=locked;return}
   if(mode==='world'){worldPoint(p,true);return}
   if(!hasPlane)return;
   // Intersect the finger ray with the plane last reported by the XR viewer.
   cast(p);normal.setFromMatrixColumn(target,1).normalize();
   const denom=normal.dot(ray.direction);
   if(Math.abs(denom)<.03)return;
   const depth=normal.dot(point.copy(base.position).sub(ray.origin))/denom;
   if(depth>.12&&depth<10)preview(target.clone().setPosition(ray.at(depth,point)),'surface',true)
  }
  function pair(){
   const [a,b]=finger.values();
   return {dist:Math.max(8,Math.hypot(b.x-a.x,b.y-a.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}
  }
  function beginRobot(e){
   if(mode==='flat'||locked||finger.size>=2||e.button!==0)return;
   if((mode==='world'&&!worldTracking)||(mode==='xr'&&!hasPlane&&!offer))return;
   e.preventDefault();e.stopPropagation();stage.setPointerCapture(e.pointerId);
   finger.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(finger.size===2){pinch={...pair(),size:+$('robotSize').value,yaw};return}
   pinch=null
  }
  function moveTouch(e){
   const f=finger.get(e.pointerId);if(!f)return false;
   e.stopPropagation();e.preventDefault();
   if(finger.size===2){
    f.x=e.clientX;f.y=e.clientY;
    const current=pair();
    $('robotSize').value=Math.round(pinch.size*current.dist/pinch.dist/5)*5;
    yaw=pinch.yaw+pinch.angle-current.angle;layout()
   }else if(!pinch&&Math.hypot(f.x-e.clientX,f.y-e.clientY)>3)touchAt(e);
   return true
  }
  function endTouch(e){
   const f=finger.get(e.pointerId);if(!f)return;
   if(!pinch&&e.type==='pointerup'&&Math.hypot(f.x-e.clientX,f.y-e.clientY)<=3)touchAt(e);
   finger.delete(e.pointerId);if(!finger.size)pinch=null
  }
  function confirmPose(){
   if(!ring.visible||placed||!base.visible)return;
   placed=true;ghost(false);ring.visible=false;$('worldAim').hidden=true;
   stopSearch();$('place').hidden=true;$('depthRow').hidden=!manual;
   $('reposition').hidden=false;$('lockRobot').hidden=false;lock(!manual);
   if(manual)report('Distance estimée. Glisse pour ajuster, puis verrouille.','المسافة تقريبية. اسحب الروبوت ثم اقفل المكان.')
   else report('Position verrouillée. Déverrouille pour déplacer ou tourner.','المكان مقفول. فك القفل للتحريك أو التدوير.');
   layout();play()
  }
  $('lockRobot').onclick=()=>{
   lock(!locked);$('depthRow').hidden=!manual||locked;
   if(locked)report('Position verrouillée.','المكان مقفول.');
   else report('Glisse pour déplacer. Deux doigts pour tourner ou zoomer.','اسحب للتحريك. استعمل جوج صبيعات للتدوير والتكبير.')
  };
  $('robotSize').oninput=layout;
  $('worldModel').onchange=layout;
  function resetPlacement(){
   clearPose();$('worldStatus').hidden=false;
   placed=false;base.visible=false;ring.visible=false;
   $('reposition').hidden=true;$('place').hidden=false;$('place').disabled=true;
   $('depthRow').hidden=true;layout();
   if(boot.hidden)searching()
  }
  $('reposition').onclick=resetPlacement;
  $('distance').oninput=()=>{layout();if(manual&&!locked)manualPose(pointer,true)};
  // Startup is complete only when the camera is producing usable poses.
  // Invalidate callbacks from previous attempts even if permission resolves late.
  let deadline=null,bootStage='',retryStart=null;
  const boot=$('arBoot');
  function endWait(){
   clearTimeout(deadline);deadline=null;bootStage='';boot.hidden=true;$('bootProgress').hidden=true;$('installAR').hidden=true
  }
  function message(fr,ar){
   $('bootProgress').hidden=!bootStage;
   $('bootText').textContent=t(fr,ar);
   $('bootFree').textContent=t('Caméra libre','كاميرا حرة');
   $('bootRetry').hidden=true;$('bootFree').hidden=retryStart===openCamera;
   $('bootCancel').textContent=t('Annuler','إلغاء');
   $('place').hidden=true;boot.hidden=false
  }
  function interrupted(fr,ar){
   const retry=retryStart;
   flat();retryStart=retry;
   message(fr,ar);$('bootRetry').hidden=false;
   $('bootCancel').textContent=t('Fermer','إغلاق');
   hint(fr,ar)
  }
  function waitFor(stageName,ms,fr,ar,expired){
   endWait();bootStage=stageName;
   const id=epoch;
   message(fr,ar);
   deadline=setTimeout(()=>{
    if(live&&id===epoch&&bootStage===stageName)expired()
   },ms)
  }
  function permissionsWait(){
   waitFor('permissions',20000,'Autorise la caméra et les capteurs si demandé.','اسمح بالكاميرا والحساسات إذا طلب المتصفح ذلك.',
    ()=>interrupted('Autorisation en attente. Vérifie les permissions du site puis réessaie.','ما وصلش الإذن. راجع صلاحيات الموقع وعاود المحاولة.'))
  }
  function cameraWait(){
   waitFor('camera',12000,'Ouverture de la caméra…','جارٍ فتح الكاميرا…',
    ()=>mode==='xr'?startWorld():interrupted('La caméra ne répond pas. Ferme les autres applis qui l’utilisent et réessaie.','الكاميرا ما تجاوباتش. سدّ التطبيقات اللي كتستعملها وعاود المحاولة.'))
  }
  function trackingWait(){
   stopSearch();
   waitFor('tracking',5000,'Déplace lentement le téléphone devant une zone éclairée et détaillée.','حرّك الهاتف ببطء قدّام مكان مضوي وفيه تفاصيل.',()=>{
    // With no valid pose we can only place on the screen in free camera.
    $('bootProgress').hidden=true;
    if(!placed)$('bootFree').textContent=t('Placer ici · caméra libre','ضعه هنا · كاميرا حرة');
    $('bootText').textContent=t('Suivi faible. Vise un autre endroit ou passe en caméra libre.','التتبّع ضعيف. وجّه الهاتف لبلاصة أخرى أو جرّب الكاميرا الحرة.');
    $('bootRetry').hidden=false
   })
  }
  function noFrames(){
   if(mode==='xr')return startWorld();
   interrupted('Aucune image de suivi reçue. Réessaie ou choisis Caméra libre.','ما وصلاتش بيانات التتبع. عاود المحاولة أو اختار كاميرا حرة.')
  }
  function startupError(e){
   if(e?.type==='permission'&&['deviceorientation','devicemotion'].includes(e.permission)){
    interrupted('Mouvement indisponible. Vérifie l’accès aux capteurs de mouvement ou choisis Caméra libre.','حساسات الحركة ما خداماش. راجع صلاحيات الحركة أو اختار كاميرا حرّة.')
   }else if(e?.message==='Camera unavailable'||e?.name==='NotReadableError'){
    interrupted('Caméra indisponible. Ferme les autres applis qui utilisent la caméra et vérifie son accès.','الكاميرا غير متاحة. تأكد من الإذن وسدّ التطبيقات الأخرى اللي كتستعملها.')
   }else if(e?.name==='NotAllowedError'||e?.name==='SecurityError'||e?.message==='Motion permission denied'){
    interrupted('Accès refusé. Autorise la caméra et le mouvement dans les réglages du navigateur.','تأكد من السماح بالكاميرا والحركة فإعدادات المتصفح.')
   }else interrupted('Démarrage impossible. Réessaie ou sélectionne un autre mode.','تعذّر التشغيل. عاود المحاولة أو اختار وضع آخر.')
  }
  $('bootRetry').onclick=()=>retryStart?.();
  $('bootFree').onclick=openCamera;
  $('bootCancel').onclick=flat;
  function flat(){
   if(!live)return;
   let ended;
   endWait();retryStart=null;clearPose();endTurn();minimize();expand.hidden=true;
   ++epoch;clearWorld();stopCamera();
   try{source?.cancel()}catch{}
   if(session){const old=session;session=null;ended=old.end().catch(()=>{})}
   source=null;space=null;ring.visible=false;mode='flat';renderer.xr.enabled=false;
   selected(null);placed=false;selectModel(false);
   $('overlay').classList.remove('xr','manual');
   for(const id of ['place','leave','placement','depthRow','reposition'])$(id).hidden=true;
   $('distance').value=1.5;$('robotSize').value=100;$('place').textContent=t('Placer ici','ثبّت الروبوت هنا');
   base.visible=true;base.position.set(0,0,0);base.rotation.set(0,0,0);
   body.position.set(0,0,0);body.rotation.set(0,0,0);body.scale.setScalar(1);
   camera.position.set(0,.34,1.1);camera.rotation.set(0,0,0);controls.enabled=true;resize();
   hint('Lance la lecture. Glisse pour tourner le robot.','شغّل الصوت، واسحب لتدوير الروبوت.');
   return ended
  }
  async function startXR(){
   flat();
   if(!isSecureContext||!navigator.xr?.requestSession)return startWorld();
   const n=epoch;
   retryStart=startXR;selected('autoAR');permissionsWait();
   try{
    // Request in the tap handler so the browser still has transient activation.
    const sess=await navigator.xr.requestSession('immersive-ar',{
     requiredFeatures:['hit-test','dom-overlay'],domOverlay:{root:overlay}
    });
    if(!live||n!==epoch){await sess.end();return}
    session=sess;mode='xr';controls.enabled=false;if(!rec.guided)audio.pause();base.visible=false;
    overlay.classList.add('xr');$('leave').hidden=false;$('placement').hidden=false;
    cameraWait();
    sess.addEventListener('end',()=>{if(session===sess){session=null;flat()}});
    renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sess);
    if(n!==epoch)return;
    space=renderer.xr.getReferenceSpace();
    if(!space||!sess.requestHitTestSource)throw Error('No WebXR tracking');
    waitFor('xr-source',8000,'Initialisation du suivi…','جارٍ تهيئة التتبّع…',startWorld);
    const viewer=await sess.requestReferenceSpace('viewer');
    if(n!==epoch)return;
    const hit=await sess.requestHitTestSource({space:viewer,entityTypes:['plane']});
    if(n!==epoch){hit?.cancel();return}
    if(!hit)throw Error('No hit-test source');
    source=hit;
    waitFor('xr-frame',10000,'Recherche de la position du téléphone…','جارٍ تحديد موضع الهاتف…',noFrames);
    resetPlacement();$('place').hidden=true
   }catch(e){
    if(!live||n!==epoch)return;
    if(e.name==='NotAllowedError'||e.name==='SecurityError')startupError(e);
    else return startWorld()
   }
  }
  function place(){
   if(mode==='world'&&worldPhase==='ready')return worldAction();
   if(placed||!boot.hidden||(mode==='world'&&!worldTracking))return;
   if(offer){manual=true;manualPose(pointer,true)}
   confirmPose()
  }
  function updateXR(frame){
   if(!frame||!space||!source||placed)return;
   const viewer=frame.getViewerPose(space);
   if(!viewer){
    if(boot.hidden){
     stopSearch();pinned=false;manual=false;hasPlane=false;base.visible=false;ring.visible=false;
     $('depthRow').hidden=true;
     waitFor('xr-frame',10000,'Recherche de la position du téléphone…','جارٍ تحديد موضع الهاتف…',noFrames)
    }
    return
   }
   if(bootStage==='xr-frame'){endWait();$('place').hidden=false}
   if(pinned)return;
   for(const hit of frame.getHitTestResults(source)){
    const pose=hit.getPose(space);
    if(!pose)continue;
    preview(eye.fromArray(pose.transform.matrix),'surface');return
   }
   searching()
  }
  async function openCamera(){
   const ended=flat(),n=epoch;
   retryStart=openCamera;selected('free');permissionsWait();
   if(!rec.guided)audio.pause();hint('Autorise la caméra.','اسمح باستعمال الكاميرا.');
   try{
    if(!isSecureContext||!navigator.mediaDevices)throw Error();
    if(ended)await ended;
    if(!live||epoch!==n)return;
    const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960}},audio:false});
    if(!live||epoch!==n){feed.getTracks().forEach(x=>x.stop());return}
    cameraWait();stream=feed;video.srcObject=feed;video.hidden=false;
    await video.play();
    if(!live||epoch!==n)return;
    camera.position.set(0,0,0);camera.rotation.set(0,0,0);controls.enabled=false;
    $('placement').hidden=false;
    endWait();mode='free';$('leave').hidden=false;$('lockRobot').hidden=false;$('worldStatus').hidden=false;report('Position fixe à l’écran.','المكان ثابت على الشاشة.');expand.hidden=false;selected('free');$('overlay').classList.add('manual');
    screenPoint.moved=false;screenPoint.x=.5;screenPoint.y=.54;resize();layout();
    hint('Touche ou glisse pour placer le robot. Sa position reste fixe à l’écran, sans suivi du décor.','المس الصورة أو اسحب الروبوت. يبقى ثابتاً على الشاشة ولا يتتبع السطح.');
   }catch(e){if(live&&n===epoch)startupError(e)}
  }
  function worldError(e){
   if(e?.type==='permission'||['SecurityError','NotAllowedError','NotReadableError'].includes(e?.name)||
      ['Motion permission denied','Camera unavailable'].includes(e?.message)){
    startupError(e);return
   }
   // ARCore availability cannot be verified from JS. Play checks device eligibility.
   const android=navigator.userAgentData?.platform==='Android'||/Android/i.test(navigator.userAgent);
   if(isSecureContext&&android&&navigator.onLine!==false){
    interrupted('Suivi indisponible. Sur Android compatible, vérifie les services Google Play pour la RA puis réessaie.','التتبّع غير متاح. إذا كان جهازك متوافقاً، تحقّق من خدمات Google للواقع المعزّز ثم أعد المحاولة.');
    $('installAR').hidden=false
   }else if(isSecureContext&&navigator.mediaDevices?.getUserMedia)openCamera();
   else startupError(e)
  }
  function worldMessage(fr,ar){
   refreshHint=()=>{const msg=t(fr,ar);$('hint').textContent=msg;$('worldStatus').textContent=msg};refreshHint();
  }
  async function startWorld(){
   const ended=flat(),n=epoch;if(!rec.guided)audio.pause();
   retryStart=startXR;
   if(!isSecureContext||!navigator.mediaDevices?.getUserMedia){worldError();return}
   mode='world';worldPhase='loading';controls.enabled=false;renderer.clear();
   base.visible=false;selected('autoAR');$('overlay').classList.add('world');
   $('worldFeed').hidden=false;$('leave').hidden=false;$('placement').hidden=false;
   $('worldModelRow').hidden=false;$('worldStatus').hidden=false;
   $('worldModel').value='desk';$('distance').value=1.5;
   $('depthRow').hidden=true;$('place').hidden=false;$('place').disabled=true;
   layout();
   waitFor('engine',22000,'Chargement du moteur AR…','جارٍ تحميل محرك الواقع المعزز…',
    ()=>interrupted('Chargement lent. Vérifie ta connexion ou choisis Caméra libre.','التحميل بطيء. راجع الاتصال أو اختار كاميرا حرة.'));
   worldMessage('Chargement du moteur AR (première fois).','جارٍ تحميل محرك الواقع المعزز أول مرة.');
   try{
    await Promise.all([lib('world.js'),ended]);
    if(!live||n!==epoch)return;
    const xr=await EtchoWorld.prepare();
    if(!live||n!==epoch)return;
    if(!xr.XrDevice.isDeviceBrowserCompatible({allowedDevices:xr.XrConfig.device().MOBILE}))throw Error('Unsupported device');
    endWait();$('place').hidden=false;worldXR=xr;worldPhase='ready';$('place').disabled=false;
    // Only browsers requiring a fresh gesture for motion need a second tap.
    const gesture=['DeviceMotionEvent','DeviceOrientationEvent'].some(key=>typeof window[key]?.requestPermission==='function');
    if(!gesture||navigator.userActivation?.isActive)return worldAction();
    $('place').textContent=t('Autoriser la caméra et le mouvement','السماح بالكاميرا والحركة');
    worldMessage('Appuie pour autoriser la caméra et le mouvement.','اضغط للسماح بالكاميرا والحركة.')
   }catch(e){if(live&&n===epoch){console.warn(e);worldError(e)}}
  }
  async function worldAction(){
   if(worldPhase==='ready'){
    const n=epoch,xr=worldXR;worldPhase='starting';$('place').disabled=true;
    permissionsWait();
    worldMessage('Autorise la caméra et le mouvement.','اسمح بالكاميرا والحركة.');
    try{
     await EtchoWorld.permissions();
     if(!live||n!==epoch)return;
     cameraWait();
     const stop=EtchoWorld.start(xr,$('worldFeed'),{
      started(){
       if(!live||n!==epoch)return;
       worldPhase='running';worldTracking=null;
       waitFor('frame',10000,'Caméra ouverte. Réception de la première image…','تفتحات الكاميرا. كنتسناو أول صورة…',noFrames);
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
         endWait();expand.hidden=false;$('place').hidden=placed;
         if(!placed)$('place').textContent=t('Recherche du support…','جارٍ البحث عن سطح…');
         if(placed){
          base.visible=true;
          if(locked)report('Position verrouillée.','المكان مقفول.');
          else report('Suivi rétabli. Glisse pour déplacer.','رجع التتبع. اسحب للتحريك.');
          if(worldResume){worldResume=false;play()}
         }else{
          clearPose();$('depthRow').hidden=true;searching();
         }
        }else{
         trackingWait();
         if(placed){worldResume=!audio.paused;if(!rec.guided)audio.pause();base.visible=false}
         finger.clear();pinch=null;base.visible=false;ring.visible=false;$('place').disabled=true;$('worldAim').hidden=true;
         worldMessage('Suivi limité. Reviens vers un décor texturé, bouge lentement.','التتبع محدود. وجّه الكاميرا لمكان فيه تفاصيل وحرّك الهاتف ببطء.')
        }
       }
       if(tracked&&!placed&&!pinned){
        const now=performance.now();
        if(now-lastHit>=80){lastHit=now;worldPoint(pointer,false)}
       }
       // Draw only when a pose synchronized with the actual camera image is available.
       if(!document.hidden){playback();renderer.render(scene,camera);shown=audio.currentTime;dirty=false}
      },
      error(e){if(live&&n===epoch){console.warn(e);worldError(e)}}
     });
     if(n!==epoch){stop();return}stopWorld=stop
    }catch(e){if(live&&n===epoch){console.warn(e);worldError(e)}}
    return
   }
  }
  $('autoAR').onclick=startXR;
  $('free').onclick=openCamera;
  $('leave').onclick=flat;$('place').onclick=place;
  flat();
  if(needsModels&&!aids)hint('Schémas indisponibles. Le robot reste actif.','تعذّر تحميل الرسوم، سيواصل الروبوت الشرح.');
  renderer.setAnimationLoop((ms,frame)=>{
   if(!live||mode==='world'||(mode!=='xr'&&stage.clientWidth===0)||document.hidden)return;
   if(mode==='xr'){
    try{updateXR(frame)}catch(e){
     if(e.name==='InvalidStateError'||e.name==='NotSupportedError'){startWorld();return}
     throw e
    }
   }
   else if(ms-stamp<31)return;
   if((mode==='flat'||mode==='free')&&!dirty&&audio.paused&&shown===audio.currentTime&&energy<.001)return;
   stamp=ms;playback();renderer.render(scene,camera);shown=audio.currentTime;dirty=false
  });
  return {flat,refreshHint:()=>{refreshHint();aids?.refresh();cameraText()},dispose(){
   flat();live=false;events.abort();resetTurn.onclick=expand.onclick=panel.onclick=null;aids?.dispose();observer.disconnect();audio.removeEventListener('play',sound);
   renderer.setAnimationLoop(null);controls.dispose();
   for(const r of [original,flying])if(r){r.mixer.stopAllAction();r.mixer.uncacheRoot(r.root);releaseMeshes(r.root)}
   line.dispose();ink.dispose();ring.geometry.dispose();ring.material.dispose();
   for(const id of ['bootRetry','bootCancel','bootFree','autoAR','lockRobot','free','leave','place','reposition','worldModel','distance','robotSize','quality']){
    $(id).onclick=$(id).oninput=$(id).onchange=null
   }
   renderer.dispose()
  }}
 }
 return {mount}
})();
