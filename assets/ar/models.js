/* Etcho Quiz • Original schematic teaching aids. Coordinates in local units.
   Recipes are data only. No external script, HTML or shader is accepted. */
const EtchoModels=(()=>{
 const T=AR3,rad=Math.PI/180;
 const red='#e63853',blue='#2585ee',aqua='#16c8bf',navy='#243356',white='#fff6e9',gold='#ffbd34',orange='#fa7432',green='#49ba69',violet='#9161e9',grey='#94a6bb',ink='#182138',brown='#a5623c',rose='#ff849e';
 function diagram(id,parts){
  const group=new T.Group(),materials=new Map(),geos=new Map();
  const geometry={
   box:()=>new T.BoxGeometry(),sphere:()=>new T.SphereGeometry(.5,24,16),
   cylinder:()=>new T.CylinderGeometry(.5,.5,1,28),cone:()=>new T.ConeGeometry(.5,1,28),
   pyramid:()=>new T.ConeGeometry(.5,1,4),prism:()=>new T.CylinderGeometry(.5,.5,1,3),
   torus:()=>new T.TorusGeometry(.39,.11,12,40),octahedron:()=>new T.OctahedronGeometry(.5),
   loop:()=>new T.TorusGeometry(.488,.012,6,56)
  };
  function add(kind,color,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
   if(!geos.has(kind))geos.set(kind,geometry[kind]());
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.56,metalness:.02}));
   const o=new T.Mesh(geos.get(kind),materials.get(color));
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx*rad,ry*rad,rz*rad);group.add(o);return o
  }
  const of=k=>(...a)=>add(k,...a),s=of('sphere'),b=of('box'),c=of('cylinder'),cone=of('cone'),ring=of('torus'),loop=of('loop');
  const times=(n,f)=>{for(let i=0;i<n;i++)f(i*2*Math.PI/n,i)};
  function rod(color,p,q,d=.09){
   const a=new T.Vector3(...p),v=new T.Vector3(...q).sub(a),p0=a.addScaledVector(v,.5);
   const m=c(color,p0.x,p0.y,p0.z,d,v.length());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  }
  function pipe(color,pts,d){pts.forEach((p,i)=>{s(color,...p,d);if(i)rod(color,pts[i-1],p,d)})}
  function globe(){
   s(blue,0,0,0,2);
   for(const [x,y,w,h,r] of [[-.43,.45,.7,.34,25],[.18,.36,.54,.33,-10],[.13,-.04,.45,.66,13],[-.55,-.21,.3,.55,16],[.57,.33,.44,.36,0],[.64,-.49,.24,.15,0]]){
    const z=Math.sqrt(1-x*x-y*y);s(green,x,y,z,w,h,.09,0,0,r).lookAt(x*2,y*2,z*2)
   }
   s(white,0,.93,0,.7,.17,.7);s(white,0,-.93,0,.7,.17,.7)
  }
  if(parts){for(const p of parts)add(...p);return group}
  switch(id){
   case 'heart':
    s(red,.1,-.19,0,1.12,1.63,.96,0,0,28);s('#bd2645',-.4,.01,-.12,.86,1.3,.89,0,0,24);
    s(rose,.39,.28,-.19,.78,.78,.67);
    pipe('#bb1b37',[[.08,.24,0],[.05,.83,0],[.26,1,0],[.5,.92,0],[.52,.49,0]],.33);
    for(let i=0;i<3;i++)rod(red,[.13+i*.13,.9,0],[.06+i*.19,1.24,0],.09);
    pipe(blue,[[-.59,.9,0],[-.55,.27,0],[-.5,.25,.13],[-.04,.45,.38],[.52,.64,.22]],.21);
    pipe('#fca485',[[-.04,.37,.43],[.08,.11,.5],[.25,-.23,.48],[.28,-.67,.35]],.052);
    rod('#fca485',[.21,-.19,.5],[-.1,-.32,.44],.043);break;
   case 'lungs':
    c(grey,0,.66,0,.23,.96);for(const k of [-1,1]){
     s(rose,k*.54,-.2,0,.92,1.72,.86,0,0,k*13);
     rod(white,[0,.24,.05],[k*.53,-.19,.44],.14);
     for(const a of [-1,1])rod(white,[k*.44,-.1,.39],[k*(.57+a*.21),-.51,.43],.07)
    }break;
   case 'bone':
    c(white,0,0,0,.46,1.66);for(const k of [-1,1])for(const y of [-1,1])s(white,k*.19,y*.79,0,.56);group.rotation.z=-.48;break;
   case 'tooth':
    for(const k of [-1,1]){s(white,.27*k,.4,0,.97,1.1,1);cone(white,.31*k,-.42,0,.67,1.6,.74,180,0,k*7)}break;
   case 'eye':
    s(white,0,0,0,2);s(aqua,0,0,.84,1.2,1.2,.4);s(ink,0,0,1,.57,.57,.16);s(white,-.18,.19,1.08,.16);break;
   case 'dna':
    for(const k of [-1,1]){
     const pts=[];
     for(let i=0;i<=36;i++){
      const p=[.55*k*Math.cos(i*.26),i/16-1.125,.55*k*Math.sin(i*.26)];pts.push(p);
      if(i%3===0)rod([gold,red,violet,green][(i+(k===1?1:0))%4],p,[0,p[1],0],.075)
     }
     for(let i=1;i<pts.length;i++)rod(k===1?aqua:blue,pts[i-1],pts[i],.125)
    }break;
   case 'cell':
    s(aqua,0,0,0,2,1.8,.94);s('#9cf4dd',0,0,.1,1.86,1.66,.85);s(violet,-.13,.07,.49,.76,.7,.44);s(rose,-.18,.1,.68,.3);
    times(9,(a,i)=>s(i%2?orange:blue,.69*Math.cos(a),.59*Math.sin(a),.4,.29,.14,.12,0,0,i*40+65));break;
   case 'virus':
    s(aqua,0,0,0,1.5);for(let i=0;i<28;i++){
     const y=1-(i+.5)/14,r=Math.sqrt(1-y*y),p=[r*Math.cos(i*2.4),y,r*Math.sin(i*2.4)];
     rod('#168d82',[0,0,0],p,.08);s(red,...p,.19)
    }break;
   case 'flower':
    c(green,0,-.38,0,.09,1.39);
    for(const k of [-1,1])s(green,k*.29,-.58,0,.72,.26,.2,0,0,k*34);
    times(8,(a,i)=>s(rose,.4*Math.cos(a),.47+.4*Math.sin(a),0,.6,.33,.25,0,0,i*45));s(gold,0,.47,.16,.51,.51,.23);break;
   case 'tree':
    c(brown,0,-.48,0,.36,1.2);s('#329260',0,.49,0,1.42);
    for(const k of [-1,1])s(green,k*.48,.15,.04,1.04);s('#77d556',0,.25,.33,.92);break;
   case 'mushroom':
    c(white,0,-.39,0,.73,1.26);s(red,0,.41,0,2.25,1.3,2.25);times(7,a=>s(white,.88*Math.cos(a),.76,.88*Math.sin(a),.34));break;
   case 'sun':
    s(gold,0,0,0,1.55);times(12,(a,i)=>cone(orange,Math.cos(a),Math.sin(a),0,.28,.43,.27,0,0,i*30-90));break;
   case 'earth':globe();break;
   case 'moon':
    s('#c7ceda',0,0,0,2);for(const [x,y,d] of [[-.38,.39,.4],[.34,.18,.56],[.47,-.49,.27],[-.29,-.32,.25],[-.05,-.52,.16],[.23,.66,.21]]){
     const z=Math.sqrt(1-x*x-y*y);s(grey,x,y,z,d,d,.06).lookAt(2*x,2*y,2*z)
    }break;
   case 'saturn':
    s('#edb472',0,0,0,1.55);ring('#f6d793',0,0,0,2.83,2.83,.18,-69,0,0);
    loop(brown,0,0,0,2.53,2.53,.6,-69);loop('#fff0cc',0,0,0,3.07,3.07,.55,-69);group.rotation.z=.24;break;
   case 'solar':
    s(gold,0,0,0,.61);[grey,gold,blue,red,'#c08b5c','#ffe0a0',aqua,'#3b64ed'].forEach((color,i)=>{
     const r=.5+.234*i,a=[.6,2.5,4.5,5.6,.2,3.5,1.7,2.57][i],x=r*Math.cos(a),y=r*Math.sin(a);
     loop('#789aaa',0,0,0,r*2.04,r*2.04,.4);s(color,x,y,0,[.11,.16,.17,.12,.38,.31,.2,.19][i]);
     if(i===5)ring(gold,x,y,0,.57,.57,.07,62)
    });group.rotation.x=-.52;break;
   case 'rocket':
    c(white,0,0,0,.93,1.53);cone(red,0,1.07,0,.93,.73);s(blue,0,.34,.42,.46,.46,.12);ring(navy,0,.34,.46,.55,.55,.28);
    for(const k of [-1,1])cone(red,.49*k,-.53,0,.43,.89,.39);cone(orange,0,-1,0,.6,.76,.6,180);break;
   case 'satellite':
    c(gold,0,0,0,.74,.8,.74,90);c(grey,0,0,0,.1,2.2,.1,0,0,90);
    for(const k of [-1,1]){b(navy,k*.94,0,0,.86,.64,.07);for(let i=0;i<3;i++)for(const y of [-.15,.15])b(blue,k*(.68+i*.26),y,.04,.23,.26,.03)}
    s(white,0,.49,0,.76,.17,.76);rod(navy,[0,.5,0],[0,.84,0]);break;
   case 'atom':
    times(6,(a,i)=>s(i%2?red:blue,.19*Math.cos(a),.19*Math.sin(a),.1*(i%2),.37));
    times(3,(a,i)=>{loop(navy,0,0,0,2.19,.83,1,0,0,i*120);s(aqua,1.04*Math.cos(a),1.04*Math.sin(a),0,.23)});break;
   case 'water':case 'co2':case 'oxygen':case 'methane':{
    const p=id==='methane'?[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(q=>q.map(n=>n*.63)):
     id==='water'?[[-.79,-.612,0],[.79,-.612,0]]:id==='oxygen'?[[1.05,0,0]]:[[-1,0,0],[1,0,0]];
    s(id==='water'||id==='oxygen'?red:navy,0,0,0,.91);
    for(const v of p){
     const double=id==='co2'||id==='oxygen';
     if(double){for(const y of [-.11,.11])rod(grey,[0,y,0],[v[0],y,0],.11)}
     else rod(grey,[0,0,0],v,.17);
     s(double?red:white,...v,double?.83:.59)
    }break
   }
   case 'flask':
    s(aqua,0,-.38,0,1.55);c('#99dedf',0,.51,0,.49,1.08);c(blue,0,1,0,.64,.15);times(3,(a,i)=>s(white,-.15+i*.16,-.52+i*.19,.73,.11));break;
   case 'magnet':
    for(const k of [-1,1]){b(k===1?blue:red,k*.65,.15,0,.47,1.5,.44);b(white,k*.65,.95,0,.47,.29,.44)}b(grey,0,-.69,0,1.77,.47,.44);break;
   case 'battery':
    c(navy,0,-.26,0,.94,1.43);c(gold,0,.68,0,.94,.45);c(grey,0,.98,0,.4,.17);
    b(white,0,.19,.48,.35,.08,.04);b(white,0,.19,.48,.08,.35,.04);b(white,0,-.7,.48,.35,.08,.04);break;
   case 'bulb':
    s(gold,0,.3,0,1.55);c(orange,0,-.38,0,.83,.4);for(let i=0;i<4;i++)c(i%2?navy:grey,0,-.61-i*.12,0,.73,.12);break;
   case 'solarPanel':
    b(grey,0,0,0,2.4,1.66,.13);for(let i=0;i<4;i++)for(let j=0;j<3;j++)b(i%2?blue:'#2760be',i*.57-.855,j*.52-.52,.08,.54,.49,.06);group.rotation.x=-.35;break;
   case 'windmill':
    c(white,0,-.45,0,.15,1.65);c(navy,0,-1.24,0,.71,.13);
    times(3,(a,i)=>s(white,.59*Math.cos(a),.36+.59*Math.sin(a),.14,1.18,.19,.11,0,0,120*i));s(red,0,.36,.18,.32);break;
   case 'cube':case 'sphere':case 'cone':case 'cylinder':case 'torus':case 'pyramid':case 'octahedron':case 'prism':
    add(id==='cube'?'box':id,id==='torus'?orange:aqua,0,0,0,1.6,1.6,1.6,-17,27);break;
   case 'axes':
    for(let i=0;i<3;i++){let p=[0,0,0];p[i]=1;let color=[red,green,blue][i];rod(color,[0,0,0],p);cone(color,...p,.22,.33,.22,i===2?90:0,0,i===0?-90:0)}
    group.rotation.set(.4,-.55,0);break;
   case 'chart':
    b(navy,0,-1,0,2.19,.13,.71);[.52,1.2,.88,1.85].forEach((h,i)=>b([blue,aqua,orange,violet][i],i*.52-.78,h/2-.94,0,.41,h,.42));break;
   case 'phone':case 'computer':{
    const phone=id==='phone',w=phone?1:2,h=phone?1.96:1.29;
    b(ink,0,0,0,w,h,.16);b(blue,0,.01,.09,w-.1,h-.19,.04);b(aqua,0,.19,.119,w*.69,.13,.015);
    if(phone)s(white,0,-.93,.09,.07);
    else{b(grey,0,-.86,0,.22,.53,.22);b(navy,0,-1.06,0,.94,.08,.58);b(white,0,-.08,.119,1,.08,.015)}break
   }
   case 'camera':
    b(navy,0,0,0,2,1.2,.69);b(ink,0,.69,0,.78,.27,.54);b(red,-.7,.62,0,.33,.13,.32);
    [grey,ink,blue,navy].forEach((v,i)=>c(v,0,0,.39+.1*i,1.02-i*.17,.19,1.02-i*.17,90));s(white,-.1,.12,.81,.1);break;
   case 'printer':
    b(grey,0,0,0,2,.97,1.33);b(navy,0,-.2,.68,1.58,.32,.06);b(white,0,-.26,1.04,1.36,.04,.92);b(white,0,.81,-.44,1.35,.91,.04);s(aqua,.68,.22,.67,.16);break;
   case 'rgb':case 'cmyk':
    (id==='rgb'?['#ff0000','#00ff00','#0000ff']:['#00ffff','#ff00ff','#ffff00','#111111']).forEach((color,i)=>{
     const x=(i-(id==='rgb'?1:1.5))*.56;
     if(id==='rgb')s(color,x,0,0,.54);
     else{b(color,x,0,0,.49,1.38,.59);b(ink,x,.78,0,.41,.2,.52);b(white,x,.1,.31,.34,.52,.025)}
    });break;
   case 'book':
    b(blue,0,0,0,1.53,2,.46);b(white,.04,0,0,1.51,1.91,.38);b(navy,-.69,0,0,.21,2,.47);b(gold,.07,.38,.24,.93,.38,.02);group.rotation.y=-.33;break;
   case 'box':
    b('#c38a4c',0,0,0,1.7,1.5,1.7);b('#ffd494',0,0,0,.36,1.51,1.71);b(white,.44,-.26,.86,.58,.41,.02);group.rotation.set(.26,-.46,0);break;
   case 'pencil':
    c(gold,0,0,0,.44,1.89);cone('#f1be94',0,1.14,0,.44,.42);cone(ink,0,1.33,0,.13,.16);c(grey,0,-1,0,.45,.15);c(rose,0,-1.19,0,.44,.25);group.rotation.z=-.52;break;
   case 'paint':
    s('#e5b685',0,0,0,2.2,1.72,.28);times(6,(a,i)=>s([red,gold,green,aqua,blue,violet][i],.78*Math.cos(a),.56*Math.sin(a),.12,.37,.37,.14));break;
   case 'house':
    b(white,0,-.28,0,1.68,1.33,1.42);add('pyramid',red,0,.79,0,2.93,.91,2.64,0,45);b(brown,-.3,-.51,.73,.44,.9,.08);b(blue,.38,-.14,.73,.51,.47,.07);break;
   case 'bridge':
    b(navy,0,-.23,0,2.6,.13,.55);for(const k of [-1,1]){
     b(red,k*.61,0,0,.12,1.5,.21);for(let i=0;i<5;i++)rod(grey,[k*.61,.7,0],[k*(.08+i*.27),-.2,0],.04)
    }break;
   case 'car':
    b(red,0,-.12,0,2.25,.64,.86);b(blue,-.11,.35,0,1.32,.46,.8);b(red,-.11,.64,0,1.44,.12,.86);
    for(const x of [-.7,.7])for(const k of [-1,1]){c(ink,x,-.42,k*.47,.59,.23,.59,90);c(grey,x,-.42,k*.6,.28,.06,.28,90)}break;
   case 'traffic':
    b(navy,0,0,0,.94,2.39,.45);[red,gold,green].forEach((col,i)=>c(col,0,.74-i*.74,.26,.59,.14,.59,90));break;
   case 'scale':
    c(navy,0,0,0,.14,1.91);c(navy,0,-.91,0,.87,.16);b(gold,0,.74,0,1.91,.12,.12);
    for(const k of [-1,1]){for(const j of [-1,1])rod(navy,[k*.88,.7,0],[k*.88+j*.38,-.24,0],.04);s(gold,k*.88,-.27,0,.89,.21,.89)}break;
   case 'coin':
    for(let i=0;i<6;i++)c(i%2?gold:orange,.05*(i%3),i*.17,0,1.45,.16);group.rotation.x=.38;break;
   case 'cloud':
    s(grey,0,.32,0,1.38);for(const k of [-1,1])s('#c5d4e4',k*.63,.16,0,1.04);
    for(let i=0;i<5;i++)s(blue,i*.39-.78,-.7-.23*(i%2),0,.13,.35,.13,0,0,-17);break;
   case 'volcano':
    cone(brown,0,0,0,2.41,1.83);cone(orange,0,.57,0,.97,.76);c(red,0,.76,0,.59,.13);for(let i=0;i<3;i++)s(grey,Math.sin(i)*.17,1+i*.22,0,.24+.14*i);break;
   default:throw Error('Unknown lesson object')
  }
  return group
 }
 function release(root){
  if(!root)return;
  root.removeFromParent();
  const resources=new Set(),bitmaps=new Set();
  root.traverse(o=>{
   if(o.geometry)resources.add(o.geometry);
   for(const m of [].concat(o.material||[])){
    resources.add(m);
    for(const tex of Object.values(m))if(tex?.isTexture){resources.add(tex);if(tex.image?.close)bitmaps.add(tex.image)}
   }
  });
  for(const r of resources)r.dispose();
  for(const img of bitmaps)img.close()
 }
 function fit(root){
  const box=new T.Box3().setFromObject(root),v=new T.Vector3();
  const size=box.getSize(v).length();
  if(!Number.isFinite(size)||size<=0){release(root);throw Error('Empty model')}
  const node=new T.Group(),center=new T.Group();node.add(center);center.add(root);
  center.position.copy(box.getCenter(v)).negate();
  node.scale.setScalar(.4/Math.max(...box.getSize(v).toArray()));
  return node
 }
 const max=5*1024*1024;
 async function download(url,signal){
  const res=await fetch(url,{mode:'cors',redirect:'error',credentials:'omit',cache:'force-cache',referrerPolicy:'no-referrer',signal});
  if(!res.ok||+res.headers.get('content-length')>max||!res.body)throw Error('GLB unavailable');
  const reader=res.body.getReader(),chunks=[];let size=0;
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;if(size>max){await reader.cancel();throw Error('Large GLB')}
   chunks.push(value)
  }
  return new Blob(chunks).arrayBuffer()
 }
 // Only small, self-contained, static glTF 2.0 scenes. No nested requests.
 function inspect(buffer){
  const v=new DataView(buffer),u=i=>v.getUint32(i,true),ok=condition=>{if(!condition)throw Error('Unsupported GLB')};
  ok(buffer.byteLength<=max&&u(0)===0x46546c67&&u(4)===2&&u(8)===buffer.byteLength&&u(16)===0x4e4f534a&&u(12)<524288);
  const bin=28+u(12);
  ok(u(bin-4)===0x004e4942&&u(bin-8)===buffer.byteLength-bin);
  const data=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u(12))),(k,val)=>{
   ok(!['__proto__','prototype','constructor','uri','sparse','extensions','extensionsRequired'].includes(k)||Array.isArray(val)&&!val.length);
   return val
  });
  ok(data.asset.version==='2.0'&&data.buffers.length===1&&data.buffers[0].byteLength<=buffer.byteLength-bin);
  ok(!data.animations?.length&&!data.skins?.length&&!data.cameras?.length&&!data.extensionsUsed?.length);
  ok(data.nodes.length<=160&&data.meshes.length<=100&&data.accessors.length<=500&&(data.images||[]).length<=8);
  let count=0,texels=0;
  for(const a of data.accessors){
   ok(Number.isInteger(a.count)&&a.count>0&&a.count<=450000&&Number.isInteger(a.bufferView));count+=a.count
  }
  ok(count<=1200000);
  for(const view of data.bufferViews){
   const off=view.byteOffset??0;
   ok(view.buffer===0&&Number.isInteger(off)&&off>=0&&Number.isInteger(view.byteLength)&&view.byteLength>0&&bin+off+view.byteLength<=buffer.byteLength)
  }
  for(const img of data.images||[]){
   const view=data.bufferViews[img.bufferView],i=bin+(view.byteOffset||0),end=i+view.byteLength;
   let w=0,h=0;
   if(img.mimeType==='image/png'&&v.getUint32(i)===0x89504e47){w=v.getUint32(i+16);h=v.getUint32(i+20)}
   else if(img.mimeType==='image/jpeg'&&v.getUint16(i)===0xffd8){
    for(let j=i+2;j+9<end&&v.getUint8(j)===255;){
     const tag=v.getUint8(j+1);if([192,193,194].includes(tag)){h=v.getUint16(j+5);w=v.getUint16(j+7);break}
     j+=2+v.getUint16(j+2)
    }
   }
   ok(w&&h&&w<=2048&&h<=2048);texels+=w*h
  }
  ok(texels<=8388608);
  const seen=new Set();let calls=0,vertices=0;
  function visit(i,depth){
   ok(Number.isInteger(i)&&!seen.has(i)&&depth<=32);seen.add(i);
   const n=data.nodes[i];
   if(n.mesh!=null)for(const p of data.meshes[n.mesh].primitives){
    ok(!p.targets&&(p.mode==null||p.mode===4));calls++;
    vertices+=data.accessors[p.indices??p.attributes.POSITION].count
   }
   for(const child of n.children||[])visit(child,depth+1)
  }
  for(const scene of data.scenes)for(const i of scene.nodes)visit(i,0);
  ok(calls&&calls<=140&&vertices<=450000)
 }
 async function remote(url,controller){
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
   const buffer=await download(url,controller.signal);inspect(buffer);
   const mgr=new T.LoadingManager();
   mgr.setURLModifier(path=>{if(!path.startsWith('blob:'))throw Error('External dependency');return path});
   return fit((await new T.GLTFLoader(mgr).parseAsync(buffer,'')).scene)
  }finally{clearTimeout(timer)}
 }
 function mount(body,presenter,plan,t,redraw){
  const $=id=>document.getElementById(id),label=$('objectLabel'),panel=$('modelPanel'),toggle=$('onlineModels');
  const definitions=new Map((plan.models||[]).map(o=>[o.id,o]));
  const ids=new Set(plan.cues.map(q=>q.model));
  const external=[...definitions.values()].filter(m=>ids.has(m.id)&&m.url);
  const slots=new Map();let current=null,active=null,next=null;
  const anchor=new T.Group();anchor.name='LessonObject';body.add(anchor);anchor.position.set(.211,.335,.025);
  function display(item){
   const show=!!item?.node;
   if(active!==item?.node){
    anchor.clear();active=item?.node;if(show)anchor.add(active);
    presenter.position.x=show?-.183:0;presenter.scale.setScalar(show?.77:1)
   }
   label.hidden=!item;
   $('turnHelp').hidden=!show;
   if(item){
    const entry=definitions.get(item.id);
    const title=entry?.label||t(...EtchoLesson.catalog[item.id]);
    const note=item.pending?t('chargement…','تحميل…'):item.error?t('lien indisponible','تعذّر التحميل'):item.remote?'':t('schéma','رسم مبسّط');
    label.textContent=title+(note?' · '+note:'')
   }
   redraw()
  }
  function drop(s){s.controller?.abort();release(s.node);slots.delete(s.id)}
  function ensure(id){
   if(!id||slots.has(id))return;
   const m=definitions.get(id),s={id};slots.set(id,s);
   if(!m||m.parts)s.node=fit(diagram(id,m?.parts));
   if(!m?.url||!toggle.checked)return;
   s.pending=true;s.controller=new AbortController();
   remote(m.url,s.controller).then(node=>{
    if(slots.get(id)!==s){release(node);return}
    release(s.node);s.node=node;s.remote=true
   }).catch(()=>{s.error=true;s.controller.abort()}).finally(()=>{
    s.pending=false;
    if(slots.get(id)===s&&current===id)display(s)
   })
  }
  function sync(id,upcoming){
   if(id===current&&upcoming===next)return;
   if(id!==current)anchor.quaternion.identity();
   current=id;next=upcoming;
   for(const s of slots.values())if(s.id!==id&&s.id!==next)drop(s);
   ensure(current);ensure(next);display(slots.get(current))
  }
  function clear(){for(const s of slots.values())drop(s);current=next=null;display(null)}
  panel.hidden=!external.length;toggle.checked=false;
  $('credits').replaceChildren();
  for(const m of external){
   const line=document.createElement('li'),a=document.createElement('a');
   a.href=m.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=m.label+' ↗';
   const license=document.createElement('a');license.textContent=m.license;
   license.href='https://creativecommons.org/'+(m.license==='CC0'?'publicdomain/zero/1.0/':'licenses/by/'+m.license.slice(-3)+'/');
   license.target='_blank';license.rel='noopener noreferrer';
   line.append(a,' · '+m.author+' · ',license);$('credits').append(line)
  }
  toggle.onchange=()=>{const id=current,n=next;clear();sync(id,n)};
  return {anchor,sync,refresh(){display(slots.get(current))},dispose(){clear();anchor.removeFromParent();toggle.onchange=null;panel.hidden=true;$('credits').replaceChildren()}}
 }
 return {mount,diagram,inspect,fit,release}
})();
