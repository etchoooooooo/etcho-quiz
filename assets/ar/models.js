/* Etcho Quiz • Original schematic teaching aids. Coordinates in local units.
   Recipes are data only. No external script, HTML or shader is accepted. */
const EtchoModels=(()=>{
 const T=AR3,rad=Math.PI/180;
 const red='#e63853',blue='#2585ee',aqua='#16c8bf',navy='#243356',white='#fff6e9',gold='#ffbd34',orange='#fa7432',green='#49ba69',violet='#9161e9',grey='#94a6bb',ink='#182138',brown='#a5623c',rose='#ff849e';
 function diagram(id,parts,details=[]){
  const group=new T.Group(),materials=new Map(),geos=new Map();
  function material(color){
   if(!materials.has(color)){
    const metal=['#a9bed0','#46576c',grey].includes(color);
    materials.set(color,new T.MeshStandardMaterial({color,roughness:metal ? .33 : .47,metalness:metal ? .32 : .025}))
   }
   return materials.get(color)
  }
  const geometry={
   box:()=>new T.RoundedBoxGeometry(1,1,1,2,.048),sphere:()=>new T.SphereGeometry(.5,42,28),
   cylinder:()=>new T.CylinderGeometry(.5,.5,1,48),cone:()=>new T.ConeGeometry(.5,1,48),
   pyramid:()=>new T.ConeGeometry(.5,1,4),prism:()=>new T.CylinderGeometry(.5,.5,1,3),
   torus:()=>new T.TorusGeometry(.39,.11,18,60),octahedron:()=>new T.OctahedronGeometry(.5),
   loop:()=>new T.TorusGeometry(.488,.012,6,56)
  };
  function add(kind,color,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
   if(!geos.has(kind))geos.set(kind,geometry[kind]());
   const o=new T.Mesh(geos.get(kind),material(color));
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx*rad,ry*rad,rz*rad);group.add(o);return o
  }
  const of=k=>(...a)=>add(k,...a),s=of('sphere'),b=of('box'),c=of('cylinder'),cone=of('cone'),ring=of('torus'),loop=of('loop');
  const times=(n,f)=>{for(let i=0;i<n;i++)f(i*2*Math.PI/n,i)};
  function rod(color,p,q,d=.09){
   const a=new T.Vector3(...p),v=new T.Vector3(...q).sub(a),p0=a.addScaledVector(v,.5);
   const m=c(color,p0.x,p0.y,p0.z,d,v.length());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  }
  // Keep separation transforms outside the moving joints. All motion is
  // evaluated at a time in seconds so seeking produces the same pose.
  const pieces=[],motion=[];
  const pivot=(x=0,y=0,z=0,...items)=>{
   const n=new T.Group();n.position.set(x,y,z);group.add(n);
   for(const item of items){item.position.sub(n.position);n.add(item)}return n
  };
  function part(fr,ar,why,reason,delta,...items){
   const node=pivot(0,0,0,...items);
   node.name=fr;pieces.push({name:[fr,ar],text:[why,reason],node,delta:new T.Vector3(...delta)});
   return node
  }
  function tube(color,pts,d){
   const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
   const obj=new T.Mesh(new T.TubeGeometry(path,Math.max(16,pts.length*5),d/2,12,false),material(color));
   group.add(obj);return obj
  }
  const phase=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
  const metal='#a9bed0',steel='#46576c',lemon='#ffd94c',teal='#008f8d',ivory='#fff4d9';
  function finish(){
   group.study={pieces,motion};return group
  }
  const pipe=tube;
  function globe(){
   s(blue,0,0,0,2);
   for(const [x,y,w,h,r] of [[-.43,.45,.7,.34,25],[.18,.36,.54,.33,-10],[.13,-.04,.45,.66,13],[-.55,-.21,.3,.55,16],[.57,.33,.44,.36,0],[.64,-.49,.24,.15,0]]){
    const z=Math.sqrt(1-x*x-y*y);s(green,x,y,z,w,h,.09,0,0,r).lookAt(x*2,y*2,z*2)
   }
   s(white,0,.93,0,.7,.17,.7);s(white,0,-.93,0,.7,.17,.7)
  }
  if(parts){
   parts.forEach((p,i)=>{
    const o=add(...p),info=details[i],v=o.position.clone();
    if(!v.lengthSq())v.set(Math.cos(i*2.4),.32,Math.sin(i*2.4));
    v.normalize().multiplyScalar(Math.max(...p.slice(5,8))*.48);
    if(info)part(info.name,info.name,info.role,info.role,v.toArray(),o)
   });
   return finish()
  }
  switch(id){
   case 'offset':{
    // Cutaway: plate, blanket and impression cylinders. Paper travels left to right.
    const drums=[],frame=[b(navy,0,-1.13,0,3.18,.21,1.54),b(steel,0,-.99,0,2.92,.1,1.32)];
    for(const k of [-1,1]){
     frame.push(b(navy,.7*k,-.01,-.66,.16,2.04,.16),b(steel,1.02*k,-.43,0,.97,.09,1.25));
     for(let i=0;i<3;i++)frame.push(c(grey,k*(.78+i*.25),-.36,0,.125,1.25,.125,90))
    }
    frame.push(b(steel,0,.07,-.798,1.53,2.14,.09),b(navy,0,1.175,-.75,1.72,.1,.28),
      b(teal,.952,.44,-.66,.378,.86,.305),b(ink,.955,.527,-.491,.293,.411,.052),
      b(aqua,.954,.57,-.455,.217,.128,.027),c(red,.954,.168,-.464,.126,.09,.126,90));
    for(const k of [-1,1])frame.push(b(steel,k*1.31,-.73,0,.146,.53,1.12),b(aqua,k*1.31,-1.121,.776,.28,.073,.013));
    part('Bâti et guides','الهيكل والموجّهات','Soutiennent les cylindres et guident la feuille.','يثبّتان الأسطوانات ويوجّهان الورقة.',[0,-.34,-.4],...frame);
    const labels=[
     ['Cylindre porte-plaque','أسطوانة اللوح','La plaque encrée dépose son image sur le blanchet.','ينقل اللوح الصورة المحبّرة إلى الغطاء المطاطي.'],
     ['Blanchet','الغطاء المطاطي','Le blanchet souple reporte l’image sur le papier.','ينقل المطاط المرن الصورة من اللوح إلى الورق.'],
     ['Contre-pression','أسطوانة الضغط','Elle presse la feuille contre le blanchet.','تضغط الورقة على الغطاء المطاطي.']
    ];
    [aqua,navy,metal].forEach((col,i)=>{
     const y=.625-i*.626;
     const stack=[c(col,0,y,0,.619,1.22,.619,90),b(i===2?grey:gold,0,y+.308,0,.04,.008,1.14)];
     for(const k of [-1,1]){
      stack.push(c(steel,0,y,k*.627,.61,.052,.61,90),c(metal,0,y,k*.666,.505,.038,.505,90),c(navy,0,y,k*.727,.222,.143,.222,90),c(orange,0,y,k*.814,.13,.05,.13,90));
      for(let j=0;j<6;j++)stack.push(c(steel,.178*Math.sin(j*Math.PI/3),y+.178*Math.cos(j*Math.PI/3),k*.69,.05,.027,.05,90))
     }
     const drum=pivot(0,y,0,...stack);drums.push(drum);
     part(...labels[i],[[0,.47,0],[0,0,.59],[0,-.33,0]][i],drum)
    });
    const inks=[];
    for(const k of [-1,1])inks.push(c(blue,k*.22,1.018,0,.28,1.17,.28,90),c(metal,k*.22,1.018,.62,.17,.13,.17,90));
    part('Encrage','التحبير','Les rouleaux répartissent l’encre sur la plaque.','توزّع البكرات الحبر على اللوح.',[-.46,.65,0],...inks);
    const sheet=b(ivory,0,-.31,0,1.65,.018,1.08),marks=[];
    for(let j=0;j<6;j++)marks.push(b(j%2?teal:aqua,0,-.295,0,.18,.008,.87-j*.073));
    const paper=pivot(0,0,0,sheet,...marks);
    part('Feuille','الورقة','Le support reçoit l’image en passant entre les deux cylindres du bas.','تمرّ الورقة بين الأسطوانتين السفليتين لتستقبل الصورة.',[.44,0,.62],paper);
    motion.push(t=>{
     drums.forEach((o,i)=>o.rotation.z=(i===1?1:-1)*t*2.8);
     paper.position.x=((t*.868+1.87)%3.74)-1.87;
     marks.forEach((o,i)=>{o.position.x=i*.25-.625;o.visible=paper.position.x+o.position.x>.05})
    });
    group.rotation.set(.34,-.52,0);break
   }
   case 'foldingBox':{
    const card='#eeb671',edge='#bc703e',w=1.38,h=.68,z=.64;
    const base=b(card,0,0,0,w,.036,z*2);
    part('Fond','القاعدة','Il porte le produit.','تحمل المنتَج.',[0,-.36,0],base);
    const ends=[];
    for(const k of [-1,1]){
     const x=k*(w+h)/2;
     const flap=pivot(k*w/2,0,0,b(card,x,0,0,h,.036,1.25),b(teal,x,-.022,0,.17,.015,1.22),b(edge,k*w/2,0,0,.022,.04,1.22));
     ends.push(flap);
     part(k>0?'Côté droit':'Côté gauche',k>0?'الجانب الأيمن':'الجانب الأيسر','Le rainage guide le pli à angle droit.','يُحدّد خطّ التخديد موضع الطيّ بزاوية قائمة.',[.42*k,0,0],flap)
    }
    const front=pivot(0,0,z,b(teal,0,0,z+h/2,w,.038,h),b(aqua,0,-.023,z+h*.86,w,.009,.068),b(white,0,-.023,z+h/2,.47,.015,.15));
    part('Face avant','الواجهة','Ce panneau ferme l’avant et porte le marquage.','تغلق هذا الجانب وتحمل العلامة البصرية.',[0,0,.5],front);
    const back=pivot(0,0,-z,b(card,0,0,-z-h/2,w,.036,h));
    const topZ=-z-h,topPieces=[b(teal,0,0,topZ-z,w,.04,z*2),b(aqua,0,-.024,topZ-.12,w,.012,.14)];
    for(let i=0;i<3;i++)topPieces.push(b([white,gold,white][i],(i-1)*.17,-.03,topZ-.7,.123,.016,.25+i*.13));
    const lid=pivot(0,0,topZ,...topPieces);lid.position.z+=z;back.add(lid);
    // Detach the lid offset from the hinge so the hinge follows the back panel.
    const carrier=new T.Group();back.add(carrier);carrier.add(lid);
    pieces.push({node:carrier,name:['Couvercle','الغطاء'],text:['Il se rabat sur les côtés après leur pliage.','ينطبق فوق الجوانب بعد طيّها.'],delta:new T.Vector3(0,.12,-.5)});
    part('Dos','الجهة الخلفية','Il relie le fond au couvercle par deux plis.','تصل بين القاعدة والغطاء بخطّي طيّ.',[0,0,-.33],back);
    const fold=t=>{
     const v=(t+1.18)%7.8,u=Math.min(v,7.8-v);
     const a=phase((u-.28)/1.1)*Math.PI/2,d=phase((u-1.14)/1)*Math.PI/2;
     ends[0].rotation.z=-a;ends[1].rotation.z=a;front.rotation.x=-d;back.rotation.x=d;lid.rotation.x=phase((u-2.1)/1.12)*Math.PI/2;
     group.position.z=.69*(1-Math.sin(d));group.position.y=-.29*Math.sin(d)
    };
    group.rotation.set(.72,-.46,0);fold(-1.18);motion.push(fold);break
   }
   case 'engine':{
    const block=[b(navy,0,-1.26,-.1,1.96,.2,1.08),b(steel,0,.38,-.39,1.35,2.02,.22)];
    for(const k of [-1,1])block.push(b(metal,k*.55,.78,0,.134,1.3,.73),b(steel,k*.7,.76,0,.16,1.16,.62));
    block.push(b(navy,0,1.49,0,1.72,.17,.96));
    for(let i=0;i<5;i++)block.push(b(steel,0,.34+i*.212,-.1,1.84,.082,.64));
    part('Cylindre en coupe','مقطع الأسطوانة','Le cylindre guide la course du piston.','توجّه الأسطوانة حركة المكبس.',[0,0,-.63],...block);
    const wheel=pivot(0,0,0,c(navy,0,0,0,1.13,.25,1.13,90),ring(metal,0,0,.152,1.12,1.12,.22),c(steel,0,0,.13,.76,.08,.76,90),c(gold,0,0,.27,.24,.32,.24,90),b(orange,0,.18,.255,.21,.39,.12));
    wheel.position.y=-.61;
    part('Vilebrequin','عمود المرفق','Il transforme le mouvement alternatif en rotation.','يحوّل حركة المكبس الترددية إلى دوران.',[-.49,-.28,0],wheel);
    const r=.353,L=1.29;
    const link=pivot(0,0,0,b(gold,0,0,.395,.165,L,.125),b(orange,0,0,.468,.058,L-.38,.027));
    for(const k of [-1,1])for(const [dia,col,z] of [[.334,orange,.418],[.243,navy,.49],[.144,metal,.52]]){
     link.add(c(col,0,k*L/2,z,dia,.081,dia,90))
    }
    part('Bielle','ذراع التوصيل','Elle relie le piston au vilebrequin.','تصل المكبس بعمود المرفق.',[.43,.03,.43],link);
    const piston=pivot(0,0,0,c(metal,0,0,0,.93,.542),c(steel,0,.18,0,.945,.055),c(steel,0,.076,0,.945,.043),c(aqua,0,.264,0,.955,.04));
    piston.position.y=1.02;link.position.y=.36;
    part('Piston','المكبس','Il monte et descend dans le cylindre.','يتحرّك صعوداً ونزولاً داخل الأسطوانة.',[0,.6,0],piston);
    motion.push(t=>{
     const a=t*2.48,x=-r*Math.sin(a),y=-.61+r*Math.cos(a),h=Math.sqrt(L*L-x*x);
     wheel.rotation.z=a;link.rotation.z=Math.atan2(x,h);link.position.set(x/2,y+h/2,0);piston.position.y=y+h
    });group.rotation.set(.09,-.29,0);break
   }
   case 'circuit':{
    const wire=[[.67,-.74,0],[1.24,-.74,0],[1.24,.75,0],[.25,.75,0],[-.25,.75,0],[-1.24,.75,0],[-1.24,-.74,0],[-.67,-.74,0]];
    const cables=[];
    for(let i=1;i<wire.length;i++){
     const a=new T.Vector3(...wire[i-1]),d=new T.Vector3(...wire[i]).sub(a),mid=a.addScaledVector(d,.5);
     const m=c(i<4?red:navy,mid.x,mid.y,0,.095,d.length());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());cables.push(m,s(steel,...wire[i],.13))
    }
    part('Fils conducteurs','أسلاك التوصيل','Une boucle fermée permet au courant de circuler.','يوفّر المسار المغلق طريقاً لمرور التيار.',[0,0,-.39],...cables);
    part('Pile','البطارية','Elle fournit une tension entre ses bornes.','توفّر فرق جهد بين القطبين.',[0,-.38,0],
     c(navy,-.18,-.74,0,.53,.98,.53,0,0,90),c(orange,.456,-.74,0,.54,.3,.54,0,0,90),c(metal,.638,-.74,0,.24,.1,.24,0,0,90),
     b(white,.46,-.74,.28,.16,.043,.02),b(white,.46,-.74,.28,.043,.16,.02),b(white,-.47,-.74,.28,.15,.044,.02));
    const lamp=s(lemon,0,1.29,0,.84),base=[c(steel,0,.79,0,.45,.34)];
    for(let i=0;i<3;i++)base.push(c(metal,0,.69+.089*i,0,.466,.045));
    lamp.material.emissive.set('#e88009');
    part('Lampe','المصباح','Elle convertit une partie de l’énergie électrique en lumière.','يحوّل جزءاً من الطاقة الكهربائية إلى ضوء.',[0,.4,0],lamp,...base);
    const dots=Array.from({length:13},()=>s(gold,0,0,0,.125));
    part('Courant conventionnel','التيار الاصطلاحي','Les points indiquent le sens du courant extérieur du + vers le −.','تبيّن النقاط اتجاه التيار خارج البطارية من الموجب إلى السالب.',[0,0,.42],...dots);
    const path=new T.CatmullRomCurve3(wire.map(p=>new T.Vector3(...p)),false,'catmullrom',0);
    motion.push(t=>dots.forEach((o,i)=>{path.getPointAt((i/dots.length+t*.173)%1,o.position);o.position.z=.06}));break
   }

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
     tube(k===1?aqua:blue,pts,.125)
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
  const items=group.children.slice();
  if(id==='dna'){
   part('Brin A','الشريط الأول','Les nucléotides sont reliés le long du brin.','ترتبط النيوكليوتيدات على طول الشريط.',[-.56,0,0],items[13]);
   part('Brin B','الشريط الثاني','Le second brin complète le premier.','الشريط الثاني مكمّل للأول.',[.56,0,0],items[27]);
   part('Paires de bases','أزواج القواعد','A s’apparie avec T et C avec G.','ترتبط A مع T وC مع G.',[0,0,.28],...items.slice(0,13),...items.slice(14,27))
  }
  if(id==='eye'){
   part('Sclérotique','الصُّلبة','Enveloppe blanche qui protège l’œil.','غلاف أبيض يحمي العين.',[0,0,-.24],items[0]);
   part('Iris','القزحية','Il règle la taille de la pupille.','تتحكّم في اتساع الحدقة.',[0,.25,.4],items[1]);
   part('Pupille','الحدقة','Ouverture qui laisse passer la lumière.','فتحة يدخل منها الضوء.',[.44,-.23,.64],...items.slice(2))
  }
  if(id==='computer'){
   part('Cadre','الإطار','Il protège le bord de la dalle.','يحمي حواف الشاشة.',[0,.08,-.37],items[0]);
   part('Écran','الشاشة','Il affiche les images et le texte.','تعرض الصور والنصوص.',[0,.08,.42],items[1],items[2],items[5]);
   part('Pied','الحامل','Il stabilise le moniteur.','يثبّت الشاشة على المكتب.',[0,-.42,0],items[3],items[4])
  }
  if(id==='camera'){
   part('Boîtier','الهيكل','Il abrite le capteur et les commandes.','يضمّ المستشعر وأدوات التحكّم.',[-.3,-.14,-.36],items[0],items[1]);
   part('Déclencheur','زر التصوير','Il commande la prise de vue.','يبدأ التقاط الصورة.',[-.28,.4,0],items[2]);
   part('Objectif','العدسة','Il forme une image sur le capteur.','تكوّن صورة على المستشعر.',[.27,0,.49],...items.slice(3))
  }
  if(id==='rocket'){
   part('Corps','البدن','Il contient notamment les réservoirs.','يضمّ الخزانات ومكوّنات أخرى.',[0,0,0],items[0],items[2],items[3]);
   part('Coiffe','الغطاء العلوي','Elle protège la charge utile pendant la montée.','تحمي الحمولة أثناء الصعود.',[0,.48,0],items[1]);
   part('Ailerons','الزعانف','Ils aident à stabiliser la fusée dans l’air.','تساعد على الاستقرار داخل الغلاف الجوي.',[.44,0,.28],items[4],items[5]);
   part('Gaz éjectés','الغازات المقذوفة','Leur éjection produit la poussée.','ينتج الدفع عن قذف الغازات.',[0,-.46,0],items[6])
  }
  if(id==='cell'){
   part('Membrane','الغشاء الخلوي','Elle régule les échanges avec le milieu.','ينظّم التبادل مع الوسط المحيط.',[0,0,-.52],items[0]);
   part('Cytoplasme','السيتوبلازم','Il contient les organites.','يحتوي على العضيّات.',[0,0,-.13],items[1]);
   part('Noyau','النواة','Il renferme la majeure partie de l’ADN cellulaire.','تحتوي على معظم الحمض النووي للخلية.',[-.24,.15,.62],items[2],items[3]);
   part('Organites','العضيّات','Ces structures assurent différentes fonctions dans la cellule.','تؤدّي وظائف مختلفة داخل الخلية.',[0,0,.31],...items.slice(4))
  }
  if(id==='heart'){
   part('Muscle cardiaque','عضلة القلب','Sa contraction propulse le sang.','يساعد انقباضها على ضخ الدم.',[-.36,-.16,0],...items.slice(0,3));
   part('Aorte et branches','الأبهر وفروعه','Elle distribue le sang du cœur vers le corps.','ينقل الدم من القلب إلى الجسم.',[.25,.44,0],...items.slice(3,7));
   part('Vaisseaux en bleu','الأوعية الملوّنة بالأزرق','Le bleu symbolise ici du sang pauvre en oxygène.','يرمز الأزرق هنا إلى الدم الفقير بالأكسجين.',[-.46,.36,.05],items[7]);
   part('Vaisseaux coronaires','الأوعية التاجية','Ils irriguent le muscle cardiaque.','تغذّي عضلة القلب بالدم.',[.32,-.12,.45],...items.slice(8));
   motion.push(t=>{const a=(t*1.12)%1,u=phase(a/.23)-phase((a-.25)/.42);group.scale.set(1-.092*u,1-.054*u,1-.084*u)})
  }
  if(id==='lungs'){
   part('Trachée','القصبة الهوائية','Conduit l’air vers les bronches.','تنقل الهواء نحو الشعب الهوائية.',[0,.43,0],items[0]);
   for(const [k,i] of [[-1,1],[1,5]]){
    part('Poumon','الرئة','Les échanges gazeux ont lieu dans les alvéoles.','يحدث تبادل الغازات في الحويصلات الهوائية.',[k*.34,0,0],items[i]);
    part('Bronches','الشعب الهوائية','Distribuent l’air à travers le poumon.','توزّع الهواء داخل الرئة.',[k*.15,.06,.44],...items.slice(i+1,i+4));
    motion.push(t=>{const u=(1-Math.cos(1.48*t))*.5;items[i].scale.set(.87+.14*u,1.59+.21*u,.79+.17*u);items[i].position.y=-.19-.1*u})
   }
  }
  if(id==='windmill'){
   const hub=pivot(0,.36,.14,...items.slice(2));
   part('Rotor','الدوّار','Les pales captent l’énergie du vent.','تلتقط الشفرات طاقة الرياح.',[0,.24,.46],hub);
   part('Mât','البرج','Il porte la nacelle en hauteur.','يحمل مجموعة التوليد على ارتفاع مناسب.',[0,-.26,0],items[0],items[1]);
   motion.push(t=>hub.rotation.z=-t*1.65)
  }
  if(id==='solar'){
   const planets=[['Mercure','عطارد'],['Vénus','الزهرة'],['Terre','الأرض'],['Mars','المريخ'],['Jupiter','المشتري'],['Saturne','زحل'],['Uranus','أورانوس'],['Neptune','نبتون']];
   part('Soleil','الشمس','Étoile au centre du système solaire.','النجم في مركز المجموعة الشمسية.',[0,0,.62],items[0]);
   let j=1;
   planets.forEach(([fr,ar],i)=>{
    const orbit=items[j++],ball=items[j++],body=pivot(0,0,0,ball,...(i===5?[items[j++]]:[]));
    const p=part(fr,ar,'Planète n° '+(i+1)+' en partant du Soleil. Orbites et vitesses simplifiées.','الكوكب رقم '+(i+1)+' حسب البعد عن الشمس. المدارات والسرعات تقريبية.',[0,0,(i%2?1:-1)*.42],body);
    p.add(orbit);motion.push(t=>body.rotation.z=t*1.34/(1+i*.41))
   })
  }
  if(id==='atom'){
   part('Noyau','النواة','Il contient ici des protons et des neutrons.','تضمّ في هذا الرسم بروتونات ونيوترونات.',[0,0,.48],...items.slice(0,6));
   for(let i=0;i<3;i++){
    const theta=i*2*Math.PI/3,ball=items[7+i*2];
    part('Électron','إلكترون','Charge négative. La trajectoire est symbolique.','شحنته سالبة. المسار هنا رمزي.',[.48*Math.cos(theta),.48*Math.sin(theta),0],items[6+2*i],ball);
    motion.push(t=>{const x=1.07*Math.cos(t*2.33),y=.405*Math.sin(t*2.33);ball.position.set(x*Math.cos(theta)-y*Math.sin(theta),x*Math.sin(theta)+y*Math.cos(theta),0)})
   }
  }
  if(id==='cmyk'){
   [['Cyan','سماوي'],['Magenta','أرجواني'],['Jaune','أصفر'],['Noir','أسود']].forEach(([fr,ar],i)=>{
    const node=part(fr,ar,['Absorbe surtout le rouge.','Absorbe surtout le vert.','Absorbe surtout le bleu.','Renforce les noirs et la précision du texte.'][i],['يمتصّ خصوصاً الضوء الأحمر.','يمتصّ خصوصاً الضوء الأخضر.','يمتصّ خصوصاً الضوء الأزرق.','يعزّز السواد ووضوح النص.'][i],[(i-1.5)*.24,i%2?.24:-.24,0],...items.slice(3*i,3*i+3));
    motion.push(t=>node.position.y=.21*Math.pow(Math.max(0,Math.cos(t*1.45-i*Math.PI/2)),5))
   })
  }
  if(id==='printer'){
   part('Bac de sortie','مخرج الورق','La feuille imprimée sort ici.','تخرج من هنا الورقة المطبوعة.',[0,-.24,.36],items[1],items[2]);
   part('Alimentation','إدخال الورق','La feuille entre dans la machine.','تدخل الورقة من هنا إلى الطابعة.',[0,.42,-.23],items[3]);
   part('Imprimante','الطابعة','Elle reproduit le document sur papier.','تنقل محتوى المستند إلى الورق.',[0,0,0],items[0],items[4]);
   motion.push(t=>{const u=phase((t%3)/2.4);items[2].position.z=.47+u*.71;items[3].position.y=.91-u*.65})
  }
  if(id==='cloud')motion.push(t=>items.slice(-5).forEach((o,i)=>o.position.y=-.37-((t*1.1+i*.38)%1)*.64));
  if(id==='rocket')motion.push(t=>items.at(-1).scale.y=.69+.17*Math.sin(20*t)+.08*Math.cos(31*t));
  if(id==='chart')motion.push(t=>items.slice(1).forEach((o,i)=>{const h=[.52,1.2,.88,1.85][i]*Math.max(.02,phase(((t+.44)%4-i*.36)/.73));o.position.y=h/2-.94;o.scale.y=h}));
  if(['dna','earth','saturn','satellite','water','methane','co2','oxygen'].includes(id))motion.push(t=>group.rotation.y=t*.48);
  if(id==='saturn'){
   part('Globe','الكوكب','Géante gazeuse.','كوكب غازي عملاق.',[0,-.42,0],items[0]);
   part('Anneaux','الحلقات','Composés principalement de fragments de glace.','تتكوّن أساساً من قطع جليدية.',[0,.51,0],...items.slice(1))
  }
  if(['water','methane','co2','oxygen'].includes(id)){
   for(const o of items){
    const v=o.position.clone().normalize().multiplyScalar(.34).toArray(),bond=o.geometry===geos.get('cylinder');
    if(bond)part('Liaison','رابطة','Elle représente le partage d’électrons.','تمثّل مشاركة الإلكترونات.',[0,0,.24],o);
    else{
     const index=o.material===materials.get(red)?0:o.material===materials.get(navy)?1:2;
     part(['Oxygène','Carbone','Hydrogène'][index],['أكسجين','كربون','هيدروجين'][index],'Symbole chimique '+['O','C','H'][index],'الرمز الكيميائي '+['O','C','H'][index],v,o)
    }
   }
  }
  return finish()
 }
 function release(root){
  if(!root)return;
  root.study?.restore?.();root.removeFromParent();
  const resources=new Set(),bitmaps=new Set();
  root.traverse(o=>{
   o.disposeMotion?.();if(o.skeleton)resources.add(o.skeleton);
   if(o.geometry)resources.add(o.geometry);
   for(const m of [].concat(o.material||[])){
    resources.add(m);
    for(const tex of Object.values(m))if(tex?.isTexture){resources.add(tex);if(tex.image?.close)bitmaps.add(tex.image)}
   }
  });
  for(const r of resources)r.dispose();
  for(const img of bitmaps)img.close()
 }
 // Pick semantic groups for authored models. Unlabelled assemblies can still
 // be separated, but their function cannot be inferred from their geometry.
 function study(root,node,size){
  const {motion=[],pieces=[]}=root.study||{};
  const named=pieces.length>0;
  if(!named&&!root.rigged&&!root.disposeMotion&&root.children.length>1&&root.children.length<=48){
   const middle=new T.Box3().setFromObject(root).getCenter(new T.Vector3());
   root.worldToLocal(middle);
   root.children.forEach((o,i)=>{
    const delta=o.position.clone().sub(middle);
    if(delta.lengthSq()<1e-6)delta.set(Math.sin(i*2.4),.2,Math.cos(i*2.4));
    delta.normalize().multiplyScalar(.22*size);
    pieces.push({node:o,delta,name:[o.name||'Élément '+(i+1),o.name||'جزء '+(i+1)],text:['','']})
   })
  }
  const lookup=new Map(),baseScale=node.scale.x;
  for(const p of pieces)lookup.set(p.node,p);
  let separated=false,chosen=null,paint=[];
  function restore(){
   for(const [mesh,original] of paint){mesh.material.dispose();mesh.material=original}
   paint=[];chosen=null
  }
  function owner(o){for(;o&&o!==node;o=o.parent)if(lookup.has(o))return lookup.get(o)}
  function select(index){
   restore();chosen=pieces[index];
   if(chosen)chosen.node.traverse(o=>{
    if(owner(o)!==chosen||!o.isMesh||!o.material?.emissive)return;
    paint.push([o,o.material]);o.material=o.material.clone();o.material.emissive.set('#20ab9d');o.material.emissiveIntensity=.64
   })
  }
  const ray=new T.Raycaster();
  function pick(x,y,cam){
   node.updateWorldMatrix(true,true);ray.setFromCamera({x,y},cam);
   for(const hit of ray.intersectObject(node,true)){
    const item=owner(hit.object);if(item)return pieces.indexOf(item)
   }
   return -1
  }
  function spread(on){
   if(on===separated)return;
   for(const p of pieces)p.node.position.addScaledVector(p.delta,on?1:-1);
   node.scale.setScalar(baseScale*(on ? .78 : 1));separated=on
  }
  function frame(seconds){
   if(separated||!motion.length)return;
   for(const fn of motion)fn(seconds)
  }
  return {pieces,named,animated:!!motion.length,select,pick,frame,spread,restore}
 }
 function tools(container,t,redraw){
  let lab=null,split=false,paused=false,seconds=0,index=-1,offset=0,clock=0;
  const button=()=>{const el=document.createElement('button');el.type='button';return el};
  const motion=button(),explode=button(),pick=document.createElement('select'),info=document.createElement('div');
  motion.dataset.action='motion';explode.dataset.action='explode';info.className='partInfo';info.setAttribute('role','status');
  container.replaceChildren(motion,explode,pick,info);
  function refresh(){
   container.hidden=!lab||(!lab.animated&&!lab.pieces.length);
   if(!lab)return;
   motion.hidden=!lab.animated;motion.disabled=split;
   motion.textContent=paused?t('Animer','تحريك'):t('Figer','تجميد الحركة');
   explode.hidden=lab.pieces.length<2;
   explode.textContent=split?t('Assembler','تجميع'):t('Éclater','تفكيك');
   explode.setAttribute('aria-pressed',String(split));
   pick.hidden=!lab.pieces.length;
   pick.ariaLabel=t('Parties du modèle','أجزاء المجسّم');
   pick.replaceChildren(new Option(t('Explorer les pièces','استكشف الأجزاء'),'-1'));
   lab.pieces.forEach((p,i)=>pick.add(new Option(t(...p.name),i)));
   pick.value=String(index);
   const part=lab.pieces[index];
   info.textContent=part?[t(...part.name),t(...part.text)].filter(Boolean).join(' · '):'';
   info.hidden=!part
  }
  function choose(n){
   if(!lab)return;
   index=n;lab.select(index);refresh();redraw()
  }
  pick.onchange=()=>choose(+pick.value);
  explode.onclick=()=>{
   split=!split;lab.spread(split);
   if(!split)offset=seconds-clock;
   refresh();redraw()
  };
  motion.onclick=()=>{
   paused=!paused;
   if(!paused)offset=seconds-clock;
   refresh();redraw()
  };
  function set(next){
   if(next===lab)return;
   lab?.restore();lab?.spread(false);lab=next;split=paused=false;seconds=offset=clock=0;index=-1;refresh()
  }
  function frame(time){
   clock=time;
   if(!lab||paused||split)return;
   seconds=Math.max(0,time+offset);lab.frame(seconds)
  }
  function tap(event,rect,cam){
   if(!lab?.pieces.length)return;
   const x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
   const i=lab.pick(2*x-1,1-2*y,cam);choose(i===index?-1:i)
  }
  function reset(){const prev=lab,now=clock;set(null);set(prev);frame(now);redraw()}
  function dispose(){set(null);container.replaceChildren();container.hidden=true}
  return {set,frame,tap,refresh,reset,dispose,get moving(){return lab?.animated&&!split&&!paused}}
 }
 function fit(root){
  const box=new T.Box3().setFromObject(root),v=new T.Vector3();
  const size=box.getSize(v).length();
  if(!Number.isFinite(size)||size<=0){release(root);throw Error('Empty model')}
  const node=new T.Group(),center=new T.Group();node.add(center);center.add(root);
  center.position.copy(box.getCenter(v)).negate();
  node.scale.setScalar(.4/Math.max(...box.getSize(v).toArray()));
  node.study=study(root,node,Math.max(...v.toArray()));
  return node
 }
 const MiB=1024*1024;
 function profile(mode,device=globalThis.navigator||{}){
  if(mode==='high'||mode==='eco')return mode;
  const net=device.connection||{},cores=device.hardwareConcurrency,ram=device.deviceMemory;
  if(net.saveData||['slow-2g','2g','3g'].includes(net.effectiveType)||net.downlink<3||cores<=4||ram<=3)return 'eco';
  return net.downlink>=8&&cores>=6&&ram>=6?'high':'balanced'
 }
 function choices(m,level){
  const urls=level==='high'?[m.hdUrl,m.url,m.liteUrl]:level==='eco'?[m.liteUrl,m.url]:[m.url,m.liteUrl];
  return [...new Set(urls.filter(Boolean))]
 }
 async function download(url,signal,max){
  const res=await fetch(url,{mode:'cors',redirect:'error',credentials:'omit',cache:'force-cache',referrerPolicy:'no-referrer',signal});
  if(!res.ok||+res.headers.get('content-length')>max||!res.body){
   await res.body?.cancel();throw Error('GLB unavailable')
  }
  const reader=res.body.getReader(),chunks=[];let size=0;
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;if(size>max){await reader.cancel();throw Error('Large GLB')}
   chunks.push(value)
  }
  return new Blob(chunks).arrayBuffer()
 }
 // Validate before the glTF loader sees the file. Allow only embedded resources.
 const supported=['EXT_texture_webp','KHR_materials_transmission','KHR_draco_mesh_compression','KHR_texture_basisu','KHR_materials_unlit','KHR_texture_transform','KHR_mesh_quantization','KHR_materials_emissive_strength'];
 function inspect(buffer,level='high'){
  const v=new DataView(buffer),u=i=>v.getUint32(i,true),ok=condition=>{if(!condition)throw Error('Unsupported GLB')};
  const hd=level==='high'||level==='source',max=level==='source'?40:hd?20:5;
  ok(buffer.byteLength<=max*MiB&&u(0)===0x46546c67&&u(4)===2&&u(8)===buffer.byteLength&&u(16)===0x4e4f534a&&u(12)<2*MiB);
  const bin=28+u(12);
  ok(u(bin-4)===0x004e4942&&u(bin-8)===buffer.byteLength-bin);
  const data=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u(12))),(k,val)=>{
   ok(!['__proto__','prototype','constructor','uri','sparse'].includes(k));
   if(k==='extensions')ok(Object.keys(val).every(x=>supported.includes(x)));
   if(typeof val==='number')ok(Number.isFinite(val));
   return val
  });
  const used=data.extensionsUsed||[];
  ok(used.every(x=>supported.includes(x))&&(data.extensionsRequired||[]).every(x=>used.includes(x)));
  ok(data.asset.version==='2.0'&&data.buffers.length===1&&data.buffers[0].byteLength<=buffer.byteLength-bin);
  ok(data.nodes.length<=512&&data.meshes.length<=180&&data.accessors.length<=3000&&(data.images||[]).length<=16);
  ok((data.animations||[]).length<=48&&(data.skins||[]).length<=12);
  for(const skin of data.skins||[])ok(skin.joints.length<=192&&skin.joints.every(i=>Number.isInteger(i)&&data.nodes[i]));
  let count=0,texels=0,channels=0;
  for(const view of data.bufferViews){
   const off=view.byteOffset??0;
   ok(view.buffer===0&&Number.isInteger(off)&&off>=0&&Number.isInteger(view.byteLength)&&view.byteLength>0&&bin+off+view.byteLength<=buffer.byteLength)
  }
  for(const a of data.accessors){
   const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
   ok(Number.isInteger(a.count)&&a.count>0&&a.count<=1200000&&Number.isInteger(width));
   ok(Number.isInteger(a.bufferView)&&data.bufferViews[a.bufferView]||a.bufferView==null&&used.includes('KHR_draco_mesh_compression'));
   count+=a.count*width
  }
  ok(count<=(hd?18000000:6000000));
  for(const anim of data.animations||[]){
   channels+=anim.channels.length;ok(channels<=2048);
   for(const ch of anim.channels){
    const sampler=anim.samplers[ch.sampler],input=data.accessors[sampler.input],output=data.accessors[sampler.output];
    ok(['translation','rotation','scale','weights'].includes(ch.target.path)&&Number.isInteger(ch.target.node)&&data.nodes[ch.target.node]);
    ok(input.type==='SCALAR'&&input.count<=60000&&input.bufferView!=null&&output.bufferView!=null)
   }
  }
  for(const img of data.images||[]){
   const view=data.bufferViews[img.bufferView],i=bin+(view.byteOffset||0),end=i+view.byteLength;
   let w=0,h=0;
   if(img.mimeType==='image/png'&&v.getUint32(i)===0x89504e47){w=v.getUint32(i+16);h=v.getUint32(i+20)}
   else if(img.mimeType==='image/webp'&&used.includes('EXT_texture_webp')&&view.byteLength>=25&&v.getUint32(i)===0x52494646&&v.getUint32(i+8)===0x57454250){
    const tag=v.getUint32(i+12);
    if(tag===0x56503858&&view.byteLength>=30&&!(v.getUint8(i+20)&2)){
     w=1+(u(i+24)&0xffffff);h=1+(u(i+26)>>>8)
    }else if(tag===0x5650384c&&v.getUint8(i+20)===47){
     w=1+(u(i+21)&16383);h=1+((u(i+21)>>>14)&16383)
    }else if(tag===0x56503820&&view.byteLength>=30){
     w=v.getUint16(i+26,true)&16383;h=v.getUint16(i+28,true)&16383
    }
   }
   else if(img.mimeType==='image/ktx2'&&used.includes('KHR_texture_basisu')){
    ok(view.byteLength>=104&&v.getUint32(i)===0xab4b5458&&v.getUint32(i+4)===0x203230bb&&v.getUint32(i+8)===0x0d0a1a0a);
    ok(u(i+12)===0&&u(i+28)===0&&u(i+32)===0&&u(i+36)===1&&u(i+40)>0&&u(i+40)<=13);
    w=u(i+20);h=u(i+24)
   }else if(img.mimeType==='image/jpeg'&&v.getUint16(i)===0xffd8){
    for(let j=i+2;j+9<end&&v.getUint8(j)===255;){
     const tag=v.getUint8(j+1);if([192,193,194].includes(tag)){h=v.getUint16(j+5);w=v.getUint16(j+7);break}
     j+=2+v.getUint16(j+2)
    }
   }
   ok(w&&h&&Math.max(w,h)<=(hd?4096:2048));texels+=w*h
  }
  ok(texels<=(hd?20971520:8388608));
  const seen=new Set();let calls=0,vertices=0;
  function visit(i,depth){
   ok(Number.isInteger(i)&&!seen.has(i)&&depth<=48);seen.add(i);
   const n=data.nodes[i];
   if(n.mesh!=null)for(const p of data.meshes[n.mesh].primitives){
    ok((p.targets||[]).length<=32&&(p.mode==null||p.mode===4));calls++;
    vertices+=data.accessors[p.indices??p.attributes.POSITION].count
   }
   for(const child of n.children||[])visit(child,depth+1)
  }
  for(const scene of data.scenes)for(const i of scene.nodes||[])visit(i,0);
  ok(calls&&calls<=(hd?240:140)&&vertices<=(hd?1200000:450000));
  return data
 }
 async function decode(buffer,level,renderer,clipName){
  const data=inspect(buffer,level),used=data.extensionsUsed||[];
  const mgr=new T.LoadingManager(),loader=new T.GLTFLoader(mgr);
  mgr.setURLModifier(path=>{if(!path.startsWith('blob:'))throw Error('External dependency');return path});
  let draco,ktx;
  try{
   if(used.includes('KHR_draco_mesh_compression')){
    draco=new T.DRACOLoader().setDecoderPath('vendor/codecs/').setWorkerLimit(1);
    loader.setDRACOLoader(draco)
   }
   if(used.includes('KHR_texture_basisu')){
    ktx=new T.KTX2Loader().setTranscoderPath('vendor/codecs/').setWorkerLimit(1).detectSupport(renderer);
    loader.setKTX2Loader(ktx)
   }
   const gltf=await loader.parseAsync(buffer,''),root=gltf.scene;
   const clips=gltf.animations.filter(c=>c.tracks.length&&Number.isFinite(c.duration)&&c.duration>0);
   const clip=clips.find(c=>c.name===clipName)||clips[0];
   if(clip){
    const mix=new T.AnimationMixer(root);mix.clipAction(clip).play();
    const cycle=!clipName&&clip.name.toLowerCase()==='open'&&clips.some(c=>c.name.toLowerCase()==='close');
    root.study={motion:[seconds=>{
     const phase=Math.max(0,seconds)%(clip.duration*(cycle?2:1));
     mix.setTime(Math.min(clip.duration-1e-6,phase>clip.duration?2*clip.duration-phase:phase))
    }]};
    root.disposeMotion=()=>{mix.stopAllAction();mix.uncacheRoot(root)}
   }
   root.rigged=!!data.skins?.length;
   return fit(root)
  }finally{draco?.dispose();ktx?.dispose()}
 }
 async function checkFile(url,remaining=20*MiB,signal){
  if(!EtchoLesson.modelUrl(url))throw Error('Invalid URL');
  if(signal?.aborted)throw Error('Cancelled');
  const controller=new AbortController(),cancel=()=>controller.abort(),timer=setTimeout(cancel,22000);
  signal?.addEventListener('abort',cancel);
  try{
   const data=await download(url,controller.signal,Math.min(20*MiB,remaining));
   inspect(data);
   let hd=false;try{inspect(data,'eco')}catch{hd=true}
   return {size:data.byteLength,hd}
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
 }
 async function remote(m,signal,level,renderer){
  if(m.glbGzip){
   const bytes=Uint8Array.from(atob(m.glbGzip),c=>c.charCodeAt(0));
   const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
   const chunks=[];let size=0;
   try{
    for(;;){
     const {done,value}=await reader.read();if(done)break;
     size+=value.length;
     if(signal.aborted||size>5*MiB)throw Error('Embedded GLB limit');
     chunks.push(value)
    }
   }finally{await reader.cancel()}
   const buffer=await new Blob(chunks).arrayBuffer();
   inspect(buffer,'eco');
   if(signal.aborted)throw Error('Cancelled');
   return decode(buffer,level,renderer)
  }
  for(const url of choices(m,level)){
   if(signal.aborted)break;
   const control=new AbortController(),cancel=()=>control.abort();
   signal.addEventListener('abort',cancel);
   const timer=setTimeout(cancel,level==='high'?30000:12000);
   try{
    const buffer=await download(url,control.signal,(level==='high'?20:5)*MiB);
    if(signal.aborted)break;
    const node=await decode(buffer,level,renderer,m.clip);
    // Give objects a three-quarter view without changing the animation's coordinates.
    if(url.startsWith('https://cdn.3dassets.dev/')||url.startsWith('https://three.ws/'))node.rotation.set(.16,-.42,0,'XYZ');
    return node
   }catch{ /* Try the next remote variant before leaving the robot alone. */ }
   finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
  }
  throw Error('No compatible GLB')
 }
 function mount(body,presenter,plan,t,redraw,renderer){
  const $=id=>document.getElementById(id),label=$('objectLabel'),panel=$('modelPanel'),toggle=$('onlineModels');
  const selector=$('quality'),quality=()=>profile(selector.value);
  function note(){
   const level=quality(),hd=level==='high';
   $('qualityNote').textContent=(hd?'HD':level==='eco'?t('Éco','اقتصادية'):t('Équilibrée','متوازنة'))+' · '+(hd?20:5)+t(' Mio max. par fichier',' ميغا كحد أقصى لكل ملف')
  }
  const definitions=new Map((plan.models||[]).map(o=>[o.id,o]));
  const ids=new Set(plan.cues.map(q=>q.model));
  const external=[...definitions.values()].filter(m=>ids.has(m.id)&&m.url);
  const slots=new Map();let current=null,active=null,next=null;
  const anchor=new T.Group();anchor.name='LessonObject';body.add(anchor);anchor.position.set(.211,.335,.025);
  const lab=tools($('labTools'),t,redraw);
  let solo=false,zoom=1,moving=false;
  const original=new T.Vector3(.211,.335,.025),shift=new T.Vector3();
  function arrange(){
   presenter.visible=!active||!solo;
   anchor.position.copy(original);
   if(solo)anchor.position.set(0,.30,.025);
   anchor.position.add(shift);anchor.scale.setScalar(zoom*(solo?1.42:1));
   $('focusObject').textContent=solo?t('Avec le robot','إظهار الروبوت'):t('Objet seul','المجسّم وحده');
   $('focusObject').setAttribute('aria-pressed',String(solo));
   $('moveObject').setAttribute('aria-pressed',String(moving));
   $('modelZoom').value=Math.round(zoom*100);$('zoomValue').textContent=Math.round(zoom*100)+'%';redraw()
  }
  function scale(value){zoom=Math.min(3,Math.max(.4,value));arrange()}
  $('modelZoom').oninput=()=>scale(Number($('modelZoom').value)/100);
  $('focusObject').onclick=()=>{solo=!solo;shift.set(0,0,0);zoom=1;arrange()};
  $('moveObject').onclick=()=>{moving=!moving;arrange()};
  function reset(){
   shift.set(0,0,0);moving=false;solo=false;zoom=1;
   anchor.quaternion.identity();lab.reset();arrange()
  }
  function display(item){
   const show=!!item?.node;
   if(active!==item?.node){
    anchor.clear();active=item?.node;if(show)anchor.add(active);
    lab.set(active?.study);arrange();
    presenter.position.x=show?-.183:0;presenter.scale.setScalar(show?.77:1)
   }
   label.hidden=!item;
   $('turnHelp').hidden=!show;
   if(item){
    const entry=definitions.get(item.id);
    const title=entry?.label||t(...EtchoLesson.catalog[item.id]);
    const note=item.pending?t('chargement…','تحميل…'):item.error?t('fichier indisponible ou hors limites','الملف غير متاح أو تجاوز الحدود'):item.remote?(item.node.study.animated?t('animé','متحرك'):''):t('schéma','رسم مبسّط');
    label.textContent=title+' · '+(item.pending||item.error?note:item.remote?(item.node.study.animated?t('GLB animé','GLB متحرّك'):'GLB'):(entry?.url&&!toggle.checked?t('GLB désactivé','التحميل الخارجي معطّل'):!show?t('aucun GLB choisi','لم يُختر ملف GLB'):note))
   }
   redraw()
  }
  function drop(s){s.controller?.abort();release(s.node);slots.delete(s.id)}
  function ensure(id){
   if(!id||slots.has(id))return;
   const m=definitions.get(id),s={id};slots.set(id,s);
   if(!m?.url&&(!m||m.parts||m.fallback))s.node=fit(diagram(m?.parts?id:m?.fallback||id,m?.parts,m?.details));
   if(!m?.glbGzip&&(!m?.url||!toggle.checked))return;
   s.pending=true;s.controller=new AbortController();
   remote(m,s.controller.signal,quality(),renderer).then(node=>{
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
   line.append(a);
   for(const [key,name] of [['liteUrl','Lite'],['hdUrl','HD']])if(m[key]){
    const link=a.cloneNode();link.href=m[key];link.textContent=name+' ↗';line.append(' · ',link)
   }
   line.append(' · '+m.author+' · ',license);$('credits').append(line)
  }
  function reload(){
   note();const id=current,n=next;clear();sync(id,n)
  }
  function adjust(){if(toggle.checked)reload();else note()}
  toggle.onchange=reload;selector.addEventListener('change',adjust);note();
  return {anchor,quality,sync,reset,scale,lab,get zoom(){return zoom},get moving(){return moving},
   move(delta){shift.add(delta).clampLength(0,2.5);arrange()},
   refresh(){note();display(slots.get(current));arrange();lab.refresh()},
   dispose(){selector.removeEventListener('change',adjust);clear();lab.dispose();$('modelZoom').oninput=$('focusObject').onclick=$('moveObject').onclick=null;presenter.visible=true;anchor.removeFromParent();toggle.onchange=null;panel.hidden=true;$('credits').replaceChildren()}}
 }
 return {mount,diagram,inspect,checkFile,decode,profile,choices,fit,release,tools}
})();
