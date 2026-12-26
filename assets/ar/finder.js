/* Search locally over remote asset metadata. Never send the lesson to a search service. */
const EtchoFinder=(()=>{
 const words=s=>String(s||'').replace(/œ/gi,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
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
   return {id,name,keywords:m?.keywords||[],url:m?.url,query:m?.search||(key==='assemblage'&&/cahier|signature|reliure/.test(words(name))?'folded signature stack':Object.hasOwn(terms,key)?terms[key]:Object.hasOwn(terms,words(name))?terms[words(name)]:key)}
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
  const rows=[];rows.semantic=local?.semantic||{};
  for(const [id,title,group,kb,ai,anim,extra] of local?.entries||[]){
   if(Number.isSafeInteger(id)&&typeof title==='string')rows.push({...asset(id,title,local.groups[group]||'',kb,ai,anim),extra})
  }
  if(Array.isArray(live?.objects))for(const x of live.objects.slice(0,4000)){
   if(x?.license!=='CC0'||x.source!=='polyhaven'||!/^[-\w]+$/.test(x.name)||typeof x.label!=='string'||x.bytes>20971520)continue;
   const base='https://three.ws/cdn/objects/polyhaven/';
   if(!x.url?.endsWith('/objects/polyhaven/glb/'+x.name+'.glb'))continue;
   rows.push(asset(null,x.label,'Poly Haven',Math.ceil(x.bytes/1024),false,false,base+'glb/'+x.name+'.glb',base+'thumbs/'+x.name+'.png'))
  }
  if(!rows.length)throw Error();
  rows.partial=!local?.entries?.length;
  if(local&&live?.objects?.length)index=rows;return rows
 }
 // Index shared vocabulary across every subject. Rare words in the title
 // carry more evidence than generic terms in the description or collection.
 const indexes=new WeakMap();
 const stop=new Set('a an the of for with on and by in to from du de des la le les en et au un une sur avec pour d l 3d realistic detailed industrial industrielle industriel professionnel professionnelle real life actual rare unknown unique beautiful object objects equipment object high quality modele model models realistic rendering'.split(' '));
 const broad=new Set('large small medium big professional compact new ancient modern classic digital human anatomical device unit machine system set kit apparatus tool group collection process printed design graphic technical electric manual automatic material part equipment type industrial stand base stack cover automatic hot'.split(' '));
 const translate={
  livre:'book',papier:'paper',feuille:'sheet',boite:'box',imprime:'printed',imprimee:'printed',impression:'printing',
  cahier:'signature',plie:'folded',pliee:'folded',reliure:'binding',cousue:'sewn',presse:'press',couverture:'cover',
  ordinateur:'computer',ecran:'monitor',encyclopedie:'encyclopedia',rigide:'hardcover',souple:'paperback',conception:'design',graphique:'graphic',
  coeur:'heart',poumon:'lung',cerveau:'brain',terre:'earth',planete:'planet',soleil:'sun',lune:'moon',rein:'kidney',foie:'liver',
  voiture:'car',moteur:'engine',cellule:'cell',fleur:'flower',arbre:'tree',humain:'human',humaine:'human',oeil:'eye',
  lampe:'lamp',appareil:'device',bateau:'boat',moulin:'mill',telephone:'phone',fusee:'rocket',oiseau:'bird',
  eolienne:'turbine',train:'train',avion:'airplane',roue:'wheel',batterie:'battery',eau:'water',nuage:'cloud',etoile:'star',
  massicot:'guillotine',plieuse:'folder',encarteuse:'stitcher',piqueuse:'stitcher',assembleuse:'collator',agrafee:'stapled',
  secheur:'dryer',vernisseuse:'varnish',pelliculeuse:'laminator',gaufrer:'emboss',dorure:'gilding',imprimante:'printer',
  aeroplane:'airplane',automobile:'car',colour:'color',encyclopaedia:'encyclopedia',ultraviolet:'uv'
 };
 const arabic={'قلب':'heart','الأرض':'earth','الارض':'earth','كرة':'sphere','كتاب':'book','كتب':'books','ورق':'paper','أوراق':'paper','كمبيوتر':'computer','حاسوب':'computer','هاتف':'phone','سيارة':'car','رئة':'lung','رئتان':'lungs','شمس':'sun','قمر':'moon','كوكب':'planet','دماغ':'brain','خلية':'cell','مدينة':'city','طائرة':'airplane','شجرة':'tree','عين':'eye','عظم':'bone','محرك':'engine','صاروخ':'rocket','قارب':'boat','ماء':'water','زهرة':'flower','عجلة':'wheel','مكتب':'desk'};
 const normalize=s=>words(String(s||'').replace(/[\u064B-\u065F]/g,'').replace(/[\u0621-\u064A]+/g,x=>arabic[x]||arabic[x.replace(/^ال/,'')]||' '));
 function stem(w){
  if(w.endsWith('ies')&&w.length>5)return w.slice(0,-3)+'y';
  if(/(boxes|presses|brushes|switches|dishes)$/.test(w))return w.slice(0,-2);
  return w.length>3&&w.endsWith('s')&&!/(ss|us|is|ous)$/.test(w)?w.slice(0,-1):w
 }
 const token=w=>Object.hasOwn(translate,w)?translate[w]:w;
 function tokens(text){
  return [...new Set(text.split(' ').filter(w=>w&&!stop.has(w)&&!/^\d+$/.test(w)).map(w=>token(stem(w))))]
 }
 // Single-word synonyms and related terms supplement the AI's keywords.
 // They contribute to ranking but cannot grant an automatic match.
 const related=new Map();
 for(const group of [
  'computer desktop laptop workstation','laptop notebook portable','monitor screen display','workstation pc desktop','phone smartphone mobile','screen monitor display','pc computer','processor cpu chip',
  'automobile car vehicle','truck lorry','motor engine','aeroplane airplane aircraft','bicycle bike cycle','ship boat vessel',
  'earth planet globe','planet solar astronomy','satellite spacecraft','brain cerebral','heart cardiac','lung respiratory',
  'anatomy anatomical human','skeleton bone skull','kidney renal','plant tree leaf','dna helix','cell biology','solar photovoltaic',
  'electrical electric circuit','bulb light lamp','electricity battery power','building house home','sofa couch','chair seat stool',
  'medicine medical hospital','doctor physician','camera photography photo','science laboratory lab','robot robotic','sport sports',
  'cardboard carton box','package packaging parcel box','print printing printed','paper sheet newsprint','stack pile bundle',
  'guillotine cutter cutting','fold folding folded folder','book volume textbook','booklet brochure pamphlet magazine',
  'paperback softcover booklet','hardback hardcover clothbound','encyclopedia books book','signature folded bookbinding',
  'sewn stitching sewing stitch binding','stitcher stitching stapler stapled','gathering collator collating signature',
  'imposition imposed sheet','emboss embossing impression stamping','gilding foil gold','varnish varnishing coating coat',
  'laminator laminating lamination film roller','gilding gold leaf brass','uv ultraviolet curing','dryer drying rack','printed print paper printing','sheet paper page','stapled stitching wire stitcher','binding spine bookbinding','brochure magazine booklet pamphlet','hardcover hardback book ledger','varnish coating roller','packaging shipping carton','curing dryer drying','roller roll rolling','press printing','bookbinding bindery binding'
 ]){
  const bag=tokens(group);
  for(const w of bag){
   if(!related.has(w))related.set(w,new Set());
   for(const other of bag)if(other!==w)related.get(w).add(other)
  }
 }
 function lookup(rows){
  if(indexes.has(rows))return indexes.get(rows);
  const names=new Map(),postings=new Map(),contexts=new Map();
  function add(map,k,v){if(!map.has(k))map.set(k,[]);map.get(k).push(v)}
  for(const row of rows){
   add(names,row.name,row);
   if(!contexts.has(row.context))contexts.set(row.context,tokens(row.context));
   const entry={row,title:tokens(row.name),extra:tokens(row.extra||''),group:contexts.get(row.context)};
   for(const key of new Set([...entry.title,...entry.extra]))add(postings,key,entry)
  }
  const index={names,postings};indexes.set(rows,index);return index
 }
 function match(rows,query,label='',keywords=[]){
  const raw=normalize(query),alt=normalize(label);
  let q=Object.hasOwn(terms,raw)?terms[raw]:raw;
  q=q.replace(/^(human|anatomical) (heart|brain|liver|kidney|eye|ear)( model)?$/, '$2 model')
     .replace(/^(earth|venus|jupiter|uranus|mercury|mars|neptune)( planet)?$/, '$1 planet model');
  const {names,postings}=lookup(rows),weights=new Map(),candidates=new Set();
  function add(k,value){if(k&&value>(weights.get(k)||0))weights.set(k,value)}
  const primary=tokens(q.replace(/\bsaddle (stitch\w*)/g,'$1'));
  const required=new Set(primary.filter(k=>!broad.has(k)));
  for(const k of primary)add(k,1);
  for(const k of tokens(alt))add(k,.85);
  for(const phrase of keywords)for(const k of tokens(normalize(phrase)))add(k,.72);
  const original=new Set(weights.keys());
  for(const [key,w] of [...weights]){
   if(broad.has(key)&&required.size>0)continue;
   for(const k of related.get(key)||[])add(k,w*.52);
   if(key.length>=5)for(const suffix of ['ing','ed','er'])if(key.endsWith(suffix)){
    const root=key.slice(0,-suffix.length);if(root.length>=4){add(root,w*.65);add(root+'e',w*.6)}
   }
  }
  const learned=new Map();
  for(const k of original)if(Object.hasOwn(rows.semantic||{},k)){
   for(const x of tokens(rows.semantic[k]))learned.set(x,(learned.get(x)||0)+1)
  }
  for(const [k,count] of learned)if(count>1)add(k,.28);
  for(const k of weights.keys())for(const e of postings.get(k)||[])candidates.add(e);
  const hits=[],exact=names.get(q)||[];
  const specific=[...required];
  for(const {row,title,extra,group} of candidates){
   let score=0,direct=0,strong=0,anchor=0,primaryHit=0;
   for(const k of new Set([...title,...extra,...group])){
    const weight=weights.get(k)||0,isTitle=title.includes(k);
    if(!weight){if(isTitle&&learned.has(k))score+=4;continue}
    const rarity=Math.min(1.4,Math.log((rows.length+1)/(1+(postings.get(k)?.length||0)))/5);
    const factor=broad.has(k)&&specific.length ? .35 : 1;
    score+=weight*factor*(isTitle?70:extra.includes(k)?32:15)*(.65+.35*rarity);
    if(required.has(k)&&isTitle)primaryHit++;
    if(original.has(k)&&isTitle)direct++;
    if(original.has(k)&&(isTitle||extra.includes(k)))strong++;
    if(weight>=.4&&(!broad.has(k)||!specific.length)&&(isTitle||extra.includes(k)))anchor++
   }
   if(!anchor&&!(strong>1&&score>=60))continue;
   const all=primary.length>0&&primary.every(k=>title.includes(k));
   const full=exact.includes(row)||(q==='paper guillotine'&&row.name==='guillotine'&&group.includes('printing'));
   if(!full&&!all&&!anchor)continue;
   const matched=title.filter(k=>weights.has(k)&&!broad.has(k));
   const evidence=matched.reduce((n,k)=>n+(weights.get(k)||0),0);
   if(specific.length&&!evidence&&!strong)continue;
   if(primary.length>1&&title.length>1&&broad.has(title[title.length-1])&&title[title.length-1]!=='machine'&&!all)score-=12;
   if(!full&&specific.length>=2&&primaryHit===0&&strong<2&&evidence<.4)continue;
   score+=(full?1000:0)+(all?95:0)+direct*15+strong*8+(row.anim?4:0)-title.length*2;
   if(primaryHit&&title.length===primaryHit)score+=54;
   if(primaryHit>=2)score+=70;
   if(primaryHit&&strong>1)score+=24;
   if(evidence&&matched.length===title.length)score+=14;
   if(!primaryHit&&strong<=1)score*=.85;
   if(!primaryHit&&strong===0&&title.some(k=>weights.get(k)>=.5))score+=18;
   if(primary.some(k=>/ing$/.test(k))&&title.some(k=>/er$/.test(k)&&primary.includes(k.slice(0,-2)+'ing')))score+=60;
   if(title.length>1&&original.has(title[0])&&!weights.has(title[title.length-1])&&title[title.length-1]==='stand')score-=30;
   if(title.length&&original.has(title[title.length-1]))score+=18;
   if(row.author.startsWith('Poly'))score+=9;
   const kind=full?'exact':all||primaryHit&&strong>1?'near':'component';
   hits.push({row,full,kind,score,primaryHit,strong,anchor})
  }
  hits.sort((a,b)=>b.score-a.score);
  if(!hits.length)return hits;
  return hits.filter(h=>h.full||h.score>=28).slice(0,90)
 }
 // Each subject votes for the collections matching it most closely. Only
 // other subjects vote on this one. No context-only asset may enter the list.
 function searchTopics(rows,items){
  const votes=new Map();
  for(const item of items){
   item.hits=match(rows,item.query,item.edited?'':item.name,item.edited?[]:item.keywords);
   const strongest=item.hits[0]?.score||1;
   const seen=new Set();
   if(!item.edited)item.hits.slice(0,8).forEach((hit,i)=>{
    const group=hit.row.context;
    if(!group||group==='poly haven'||seen.has(group))return;
    seen.add(group);
    if(!votes.has(group))votes.set(group,new Map());
    votes.get(group).set(item,hit.score/strongest/Math.sqrt(1+i))
   })
  }
  for(const item of items){
   const hits=item.hits;
   if(!hits.length)continue;
   if(!item.edited){
    for(const hit of hits){
     const group=votes.get(hit.row.context);
     if(!group||hit.full)continue;
     let total=0;
     for(const [source,value] of group)if(source!==item)total+=value;
     const bonus=Math.min(120,Math.max(0,total-.5)*39);
     hit.score+=bonus*(hit.strong>1||hit.anchor>1 ? 1 : hit.strong===0 ? .65 : .6)
    }
    hits.sort((a,b)=>b.score-a.score)
   }
   const top=hits[0].score,threshold=hits[0].full?160:Math.max(46,top*.68);
   item.hits=hits.filter((h,i)=>i===0||h.full||h.score>=threshold).slice(0,18)
  }
  return items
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
  const edits=new Map();
  let items=[],rows=[],previous='',version=0,limit=6,busy=false;
  function report(){
   let plan;try{plan=data().plan}catch{}
   items=plan?topics(plan,t):[];panel.hidden=!items.length;
   for(const item of items)if(edits.has(item.id)){item.query=edits.get(item.id);item.edited=true}
   const links=items.filter(i=>i.url).length;
   $('findSummary').textContent=links? t(links+' sur '+items.length+' sujets ont un fichier GLB. Active le chargement externe dans le lecteur.',links+' من '+items.length+' موضوعاً لها رابط GLB. فعّل التحميل الخارجي في المشغّل.'):
    t('Aucun GLB associé pour le moment. Recherche puis vérifie les suggestions avant de les utiliser.','لم تربط أي مجسّم بعد. ابحث وراجع الاقتراحات قبل اعتمادها.')
  }
  function reset(){edits.clear();version++;previous='';busy=false;body.hidden=true;body.removeAttribute('aria-busy');list.replaceChildren();$('findAll').disabled=false;report()}
  const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent=label;b.onclick=action;return b};
  function option(i){
   const n=i.hits.length;
   const count=!n?t('aucun résultat','لا نتائج'):i.hits[0].full?String(n):t(n+' suggestion'+(n>1?'s':''),n+' اقتراح');
   return (i.url?'✓ ':'')+i.name+' · '+count
  }
  function choices(preferred){
   searchTopics(rows,items);
   picker.replaceChildren();
   for(const i of items)picker.add(new Option(option(i),i.id));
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
   const alternatives=$('findTerms');
   if(alternatives){
    alternatives.replaceChildren();
    const terms=[...new Set([item.query,...item.keywords,...tokens(normalize(item.query))])].filter(k=>k!==item.query);
    for(const term of terms.slice(0,6))alternatives.append(button(term,()=>{field.value=term;search()}));
    alternatives.hidden=!terms.length
   }
   const warning=rows.partial?t('Index principal indisponible. Résultats partiels. ','تعذّر تحميل الفهرس الرئيسي. النتائج جزئية. '):'';
   const feedback=matches[0]?.kind==='component'?
    t('Pas de correspondance exacte. Ces suggestions peuvent être différentes du sujet demandé. Vérifie avant de choisir.','لا يوجد تطابق تام. هذه اقتراحات تقريبية قد تختلف عن المطلوب. تحقّق قبل الاختيار.'):
    matches[0]?.kind==='near'?t('Suggestions proches à vérifier. Choisis uniquement un modèle qui convient au cours.','اقتراحات قريبة. اختر فقط ما يناسب الدرس.'):matches.length?
    t('Vérifie le sujet. Le choix s’applique à tous ses passages.','تأكّد من ملاءمة المجسّم. الاختيار ينطبق على كل مقاطعه.') :
    t('Aucun résultat. Essaie un terme anglais plus court. Le cours reste inchangé.','لا توجد نتيجة. جرّب كلمة إنجليزية أقصر. لم يتغيّر الدرس.');
   status.textContent=warning+feedback;
   list.replaceChildren();
   for(const {row,kind} of matches.slice(0,limit)){
    const card=document.createElement('article'),image=new Image(),title=document.createElement('strong'),desc=document.createElement('small');
    image.referrerPolicy='no-referrer';image.loading='lazy';image.alt='';image.onerror=()=>{image.hidden=true};image.src=row.thumb;
    if(kind!=='exact'){
     const badge=document.createElement('small');badge.style.fontWeight='800';
     badge.textContent=kind==='component'?t('À vérifier','يحتاج مراجعة'):t('Suggestion','اقتراح قريب');card.append(badge)
    }
    title.textContent=row.title;desc.textContent=[row.group,row.kb+' KB',row.anim?t('Animation','متحرك'):'',row.ai?t('Avec IA','بمساعدة AI'):''].filter(Boolean).join(' · ');
    const active=item.url===row.url;
    const choose=button(active?t('Choisi ✓','تم الاختيار ✓'):t('Utiliser','استعمال'),()=>apply([{...item,hits:[{row}]}]));
    choose.disabled=active;card.append(image,title,desc,choose);list.append(card)
   }
   if(matches.length>limit)list.append(button(t('Voir plus','المزيد'),()=>{limit+=6;display()}))
  }
  function search(){
   if(busy||picker.selectedIndex<0||!field.value.trim())return;
   const item=items[picker.selectedIndex];item.query=field.value.trim();item.edited=true;edits.set(item.id,item.query);
   searchTopics(rows,[item]);limit=6;
   picker.selectedOptions[0].textContent=option(item);display()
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
   $('findTerms')?.replaceChildren();picker.replaceChildren();list.replaceChildren();batch.hidden=undo.hidden=true;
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
 return {mount,topics,match,searchTopics,bind,load}
})();
