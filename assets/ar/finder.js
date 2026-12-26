/* Search locally over remote asset metadata. Never send the lesson to a search service. */
const EtchoFinder=(()=>{
 const words=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const terms={
  massicot:'paper guillotine',massicotage:'paper guillotine','paper cutter':'paper guillotine','industrial paper cutter':'paper guillotine',
  'industrial paper cutting machine':'paper guillotine','paper cutting machine':'paper guillotine','industrial paper guillotine':'paper guillotine',debitage:'printed sheet','plis croises':'cross fold',accordeon:'accordion brochure',
  encartage:'nested signatures','reliure cousue':'sewn text block',gaufrage:'embossing press',
  dorure:'foil stamping',vernis:'varnish',pelliculage:'laminator',imprimante:'printer',livre:'book','presse offset':'offset press',
  heart:'heart model','anatomical heart':'heart model','human heart':'heart model',coeur:'heart model',earth:'earth planet model','planet earth':'earth planet model',terre:'earth planet model',lungs:'lung pair',poumons:'lung pair',dna:'dna helix',sun:'sun model',moon:'earth moon model',brain:'brain model',cerveau:'brain model',eye:'eye model','animal cell':'cell model',kidney:'kidney model',liver:'liver model','human skeleton':'full skeleton',solar:'solar system',windmill:'wind turbine',traffic:'traffic light',
  engine:'piston',offset:'offset press',foldingbox:'folding carton',solarpanel:'solar panel',bulb:'light bulb',
  scale:'weighing scale',cell:'animal cell',box:'cardboard box',phone:'smartphone',circuit:'electric circuit'
 };
 function topics(plan,t){
  const defs=new Map((plan.models||[]).map(m=>[m.id,m]));
  return [...new Set(plan.cues.map(c=>c.model).filter(Boolean))].map(id=>{
   const m=defs.get(id),name=m?.label||t(...EtchoLesson.catalog[id]),key=words(id.replace(/^m_/,''));
   return {id,name,url:m?.url,query:m?.search||(key==='assemblage'&&/cahier|signature|reliure/.test(words(name))?'folded signature stack':Object.hasOwn(terms,key)?terms[key]:Object.hasOwn(terms,words(name))?terms[words(name)]:key)}
  })
 }
 function asset(id,title,group,kb,ai,anim,url,thumb){
  const prefix='https://cdn.3dassets.dev/assets/'+id+'/v1/';
  return {title,group,kb,ai,anim,url:url||prefix+'model.glb',thumb:thumb||prefix+'thumb.webp',
   author:url?'Poly Haven via three.ws':'3DAssets.dev',name:words(title),context:words(group)}
 }
 let index;
 async function load(){
  if(index)return index;
  const read=async(url,ms)=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
   try{
    const r=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
    if(!r.ok)throw Error();return await r.json()
   }finally{clearTimeout(timer)}
  };
  const [local,live]=await Promise.all([
   read('online-index.json?v=__V__',18000).catch(()=>null),
   read('https://three.ws/api/objects/library',7000).catch(()=>null)
  ]);
  const rows=[];
  for(const [id,title,group,kb,ai,anim] of local?.entries||[]){
   if(Number.isSafeInteger(id)&&typeof title==='string')rows.push(asset(id,title,local.groups[group]||'',kb,ai,anim))
  }
  if(Array.isArray(live?.objects))for(const x of live.objects.slice(0,4000)){
   if(x?.license!=='CC0'||x.source!=='polyhaven'||!/^[-\w]+$/.test(x.name)||typeof x.label!=='string'||x.bytes>20971520)continue;
   const base='https://three.ws/cdn/objects/polyhaven/';
   if(!x.url?.endsWith('/objects/polyhaven/glb/'+x.name+'.glb'))continue;
   rows.push(asset(null,x.label,'Poly Haven',Math.ceil(x.bytes/1024),false,false,base+'glb/'+x.name+'.glb',base+'thumbs/'+x.name+'.png'))
  }
  if(!rows.length)throw Error();
  if(local&&live?.objects?.length)index=rows;return rows
 }
 function match(rows,query){
  let q=words(query);if(!q)return [];
  if(Object.hasOwn(terms,q))q=terms[q];
  q=q.replace(/^(human|anatomical) (heart|brain|liver|kidney|eye|ear)( model)?$/, '$2 model')
     .replace(/^(earth|venus|jupiter|uranus|mercury|mars|neptune)( planet)?$/, '$1 planet model');
  const cutter=q==='paper guillotine';
  const parts=(cutter?'guillotine':q).split(' ').filter(Boolean),hits=[];
  for(const row of rows){
   const title=' '+row.name+' ',scope=title+row.context+' ';
   if(!parts.every(p=>scope.includes(' '+p+' ')))continue;
   if(cutter&&!/printing|paper|print trimming/.test(scope))continue;
   const full=cutter?(row.name==='guillotine'&&row.context.includes('printing press')):row.name===q;
   const score=(full?1000:0)+(title.includes(' '+q+' ')?100:0)+parts.filter(p=>title.includes(' '+p+' ')).length*35+
    (row.anim?6:0)+(row.author.startsWith('Poly')?4:0)-row.name.length*.08;
   hits.push({row,full,score})
  }
  return hits.sort((a,b)=>b.score-a.score)
 }
 function bind(plan,id,row,query,t){
  if(!EtchoLesson.modelUrl(row.url))throw Error('GLB');
  plan.models??=[];
  let m=plan.models.find(x=>x.id===id);
  if(!m){
   if(!Object.hasOwn(EtchoLesson.catalog,id)||plan.models.length>=24)throw Error('limit');
   let n=1;while(plan.models.some(x=>x.id==='m_online_'+n))n++;
   m={id:'m_online_'+n,label:t(...EtchoLesson.catalog[id]),fallback:id};
   plan.models.push(m);for(const cue of plan.cues)if(cue.model===id)cue.model=m.id
  }
  delete m.clip;delete m.hdUrl;delete m.liteUrl;
  Object.assign(m,{url:row.url,license:'CC0',author:row.author,search:query});
  return m.id
 }
 function mount({$,t,data,lib,update}){
  const panel=$('find3d'),body=$('findBody'),picker=$('findTopic'),field=$('findQuery'),list=$('findResults'),status=$('findStatus'),undo=$('findUndo'),batch=$('findBatch');
  let items=[],rows=[],previous='',version=0,limit=6,busy=false;
  function report(){
   let plan;try{plan=data().plan}catch{}
   items=plan?topics(plan,t):[];panel.hidden=!items.length;
   const links=items.filter(i=>i.url).length;
   $('findSummary').textContent=links? t(links+' sur '+items.length+' sujets ont un fichier GLB. Active le chargement externe dans le lecteur.',links+' من '+items.length+' موضوعاً لها رابط GLB. فعّل التحميل الخارجي في المشغّل.'):
    t('Aucun lien GLB utilisable. Les schémas seuls ne téléchargent aucun modèle.', 'لا يوجد رابط GLB صالح في الكود. عرض الرسوم وحدها لا يحمّل أي مجسّم من الإنترنت.')
  }
  function reset(){version++;previous='';busy=false;body.hidden=true;body.removeAttribute('aria-busy');list.replaceChildren();$('findAll').disabled=false;report()}
  const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=label;b.onclick=action;return b};
  function choices(preferred){
   for(const item of items)item.hits=match(rows,item.query);
   picker.replaceChildren();
   for(const i of items)picker.add(new Option((i.url?'✓ ':'')+i.name+' · '+i.hits.length,i.id));
   if(items.some(x=>x.id===preferred))picker.value=preferred;
   else picker.value=(items.find(i=>!i.url&&i.hits.length)||items[0]).id;
   display()
  }
  const exact=()=>items.filter(x=>!x.url&&x.hits[0]?.full&&!x.hits[1]?.full);
  function display(){
   const item=items[picker.selectedIndex];if(!item)return;
   field.value=item.query;undo.hidden=!previous;
   batch.hidden=exact().length===0;batch.textContent=t('Appliquer les résultats exacts','اعتماد النتائج المطابقة')+' ('+exact().length+')';
   const matches=item.hits;
   status.textContent=matches.length?
    t('Vérifie le sujet. Le choix s’applique à tous ses passages.','تأكّد من ملاءمة المجسّم. الاختيار ينطبق على كل مقاطعه.') :
    t('Aucun résultat. Essaie un terme anglais plus court. Le cours reste inchangé.','لا توجد نتيجة. جرّب كلمة إنجليزية أقصر. لم يتغيّر الدرس.');
   list.replaceChildren();
   for(const {row} of matches.slice(0,limit)){
    const card=document.createElement('article'),image=new Image(),title=document.createElement('strong'),desc=document.createElement('small');
    image.referrerPolicy='no-referrer';image.loading='lazy';image.alt='';image.onerror=()=>{image.hidden=true};image.src=row.thumb;
    title.textContent=row.title;desc.textContent=[row.group,row.kb+' KB',row.anim?t('Animation','متحرك'):'',row.ai?t('Avec IA','بمساعدة AI'):''].filter(Boolean).join(' · ');
    const active=item.url===row.url;
    const choose=button(active?t('Choisi ✓','تم الاختيار ✓'):t('Utiliser','استعمال'),()=>apply([{...item,hits:[{row}]}]));
    choose.disabled=active;card.append(image,title,desc,choose);list.append(card)
   }
   if(matches.length>limit)list.append(button(t('Voir plus','المزيد'),()=>{limit+=6;display()}))
  }
  function search(){
   if(busy||picker.selectedIndex<0||!field.value.trim())return;
   const item=items[picker.selectedIndex];item.query=field.value.trim();
   item.hits=match(rows,item.query);limit=6;
   picker.selectedOptions[0].textContent=(item.url?'✓ ':'')+item.name+' · '+item.hits.length;display()
  }
  async function apply(entries){
   if(busy||!entries.length)return;
   const rev=version,before=$('json').value,plan=data().plan;
   let applied=0,selected=picker.value,hd=0,failed=0,remaining=32*1048576;
   busy=true;body.setAttribute('aria-busy','true');
   try{
    await lib('vendor/three.min.js');await lib('models.js');
    for(const item of entries){
     if(rev!==version)return;
     status.textContent=t('Vérification du GLB… ','جارٍ فحص ملف GLB… ')+item.name;
     const row=item.hits[0].row;
     try{
      if(row.kb*1024>remaining+1024)throw Error();
      const info=await EtchoModels.checkFile(row.url,remaining);
      if(rev!==version||before!==$('json').value)return;
      remaining-=info.size;
      const next=bind(plan,item.id,row,item.query,t);
      if(selected===item.id)selected=next;
      if(info.hd)hd++;applied++
     }catch{failed++}
    }
    if(rev!==version||before!==$('json').value)return;
    if(applied){
     update(JSON.stringify(plan));previous=before;report();choices(selected)
    }
    status.textContent=t(applied+' GLB ajouté(s). Active le chargement externe dans le lecteur.', 'تم ربط '+applied+' ملف GLB. فعّل التحميل الخارجي في المشغّل.')+
     (hd?t(' Choisis HD pour '+hd+' fichier(s).',' اختر HD لعرض '+hd+' من الملفات.'):'')+
     (failed?t(' Non ajoutés ou hors limites : '+failed+'. Essaie un autre résultat.', ' لم تُضف '+failed+' من النتائج. جرّب نتيجة أخرى.'):'')
   }catch(e){status.textContent=t('Impossible de vérifier les fichiers.','تعذّر فحص الملفات.')}
   finally{busy=false;body.removeAttribute('aria-busy')}
  }
  $('findAll').onclick=async()=>{
   const rev=version;if(busy)return;$('findAll').disabled=true;body.hidden=false;
   picker.replaceChildren();list.replaceChildren();batch.hidden=undo.hidden=true;
   status.textContent=t('Recherche en cours…','جارٍ البحث…');
   try{const result=await load();if(rev!==version)return;rows=result;report();limit=6;choices()}
   catch{status.textContent=t('Index indisponible. Réessaie en ligne.','الفهرس غير متاح. جرّب عند الاتصال.')}
   finally{$('findAll').disabled=false}
  };
  picker.onchange=()=>{limit=6;display()};$('findGo').onclick=search;
  field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search()}};
  batch.onclick=()=>apply(exact());
  undo.onclick=()=>{if(previous&&!busy){update(previous);previous='';report();choices()}};
  return {reset,refresh(){report();if(!body.hidden&&rows.length&&items.length)choices(picker.value)}}
 }
 return {mount,topics,match,bind,load}
})();
