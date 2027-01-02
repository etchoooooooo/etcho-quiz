(()=>{
 'use strict';
 const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
 const guest=params.get('watch')==='1',token=location.hash.slice(1);
 let ar=params.get('ui')==='ar',step=1,recording=null,generation=0,room=null,view=null,revision=0;
 if(!params.has('ui'))try{ar=localStorage.getItem('etcho_lang')==='ar'}catch{}
 const t=(fr,arabic)=>ar?arabic:fr;
 let finder,disconnect,refreshLive;
 function hostControls(a){
  a.pause();a.currentTime=0;
  const box=document.createElement('div');
  box.className='as-actions';
  const toggle=document.createElement('button'),reset=document.createElement('button'),time=document.createElement('b');
  toggle.className='btn teal';reset.className='btn ghost';time.dir='ltr';
  box.append(toggle,reset,time);
  const position=()=>($('board').open?$('board').querySelector('.castHead'):$('shared')).after(box);
  position();$('board').addEventListener('close',position);
  const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const update=()=>{
   toggle.textContent=a.paused?(a.currentTime&&!a.ended?t('▶ Reprendre','▶ متابعة'):t('▶ Démarrer','▶ تشغيل')):t('Ⅱ Pause','Ⅱ إيقاف مؤقت');
   reset.textContent=t('↺ Retour au début','↺ الرجوع للبداية');
   time.textContent=stamp(a.currentTime)+' / '+stamp(a.duration)
  };
  toggle.onclick=()=>a.paused?a.play().catch(()=>say(t('Réessaie la lecture.','أعد محاولة التشغيل.'),true)):a.pause();
  reset.onclick=()=>{a.pause();a.currentTime=0;update()};
  const names=['play','pause','timeupdate','ended'];
  names.forEach(n=>a.addEventListener(n,update));update();refreshLive=update;
  return {position,close(){
   $('board').removeEventListener('close',position);box.remove();refreshLive=null;
   names.forEach(n=>a.removeEventListener(n,update));a.pause()
  }}
 }
 let controls;
 function follow(a){
  const label=document.createElement('span'),allow=document.createElement('button');
  allow.className='btn teal';allow.hidden=true;
  $('player').append(label,allow);
  let state,at,blocked=false,lost=false;
  function render(){
   label.textContent=lost?t('Session fermée ou connexion perdue. ','انتهت الحصة أو انقطع الاتصال. '):
    blocked?'':state?.playing?t('En direct · Formateur','عرض مباشر مع المكوّن'):t('En attente du formateur…','في انتظار المكوّن…');
   allow.hidden=!lost&&!blocked;
   allow.textContent=lost?t('Se reconnecter','إعادة الاتصال'):t('Activer le son du cours','تفعيل صوت الدرس')
  }
  function apply(){
   if(lost||!state)return;
   const target=Math.min(a.duration,state.time+(state.playing?(performance.now()-at)*state.rate/1000:0));
   if(a.playbackRate!==state.rate)a.playbackRate=state.rate;
   if(Math.abs(a.currentTime-target)>(state.playing&&!a.paused ? .45 : .015))a.currentTime=target;
   if(!state.playing||target>=a.duration){a.pause();blocked=false}
   else if(a.paused&&!blocked)a.play().catch(e=>{
    if(!lost&&state.playing&&e.name!=='AbortError'){blocked=true;render()}
   });
   render()
  }
  allow.onclick=()=>{if(lost)return location.reload();blocked=false;apply()};
  a.addEventListener('play',()=>{if(lost||!state?.playing)a.pause()});
  refreshLive=render;render();
  return {sync(s){state=s;at=performance.now();apply()},lost(){lost=true;a.pause();render()}}
 }
 const libs=new Map();
 function lib(path){
  if(!libs.has(path))libs.set(path,loadScriptOnce([path+'?v=__V__']).catch(e=>{libs.delete(path);throw e}));
  return libs.get(path)
 }
 function locale(){
  document.documentElement.lang=ar?'ar':'fr';document.documentElement.dir=ar?'rtl':'ltr';
  $('lang').textContent=ar?'Français':'العربية';
  document.querySelectorAll('[data-ar]').forEach(el=>{el.dataset.fr??=el.textContent;el.textContent=t(el.dataset.fr,el.dataset.ar)});
  document.querySelectorAll('[data-ph]').forEach(el=>{el.dataset.frph??=el.placeholder;el.placeholder=t(el.dataset.frph,el.dataset.ph)});
  $('gallery').href='gallery.html?ui='+(ar?'ar':'fr');
  refreshLive?.();finder?.refresh();view?.refreshHint();if(!guest&&$("modelEditor").open)fillModels();
  if(guest)$('heading').textContent=t('Mon cours en AR','درسي بالواقع المعزز')
 }
 $('lang').onclick=()=>{ar=!ar;locale();try{localStorage.setItem('etcho_lang',ar?'ar':'fr')}catch{}};
 locale();
 function say(msg='',error=false){
  $('notice').hidden=!msg;$('notice').textContent=msg;$('notice').dataset.error=String(error);
  if(error)$('notice').scrollIntoView({block:'nearest'})
 }
 function go(n){
  const changed=n!==step;
  step=n;say();$('fallback').hidden=true;
  for(let i=1;i<=4;i++)$('step'+i).hidden=i!==n;
  document.querySelectorAll('#steps button').forEach(b=>b.setAttribute('aria-current',+b.dataset.step===n?'step':'false'));
  if(changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('step'+n).animate?.([{opacity:.4,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
    {duration:230,easing:'cubic-bezier(.2,.8,.25,1)'})
  }
  $('viewer').hidden=!view||n!==4;
  if(n===3){finder?.refresh();if($('modelEditor').open)fillModels()}
  if(recording&&n!==4){recording.audio.pause();view?.flat();$('listen').append(recording.audio)}
  if(view&&n===4&&recording.audio.parentElement!==$('player'))$('player').append(recording.audio)
  $('steps').scrollIntoView({block:'start'})
 }
 function msgAudio(){return t('Choisis le fichier audio à l’étape 2.','اختر ملف الصوت في الخطوة الثانية.')}
 async function copy(text,n){
  try{await navigator.clipboard.writeText(text);if(n)go(n);say(t('Consigne ou texte copié ✓','تم النسخ ✓'))}
  catch{if(n)go(n);$('fallback').hidden=false;$('fallback').open=true;$('manual').value=text;$('manual').select();$('fallback').scrollIntoView({block:'center'})}
 }
 function stop(){
  if($('board').open)$('board').close();$('boardCode').replaceChildren();
  if(room)room();room=null;controls?.close();controls=null;$('shared').hidden=true;$('qr').replaceChildren();$('url').value='';$('stop').hidden=true;$('share').disabled=false;$('shareInfo').textContent='';
 }
 function reset(){
  revision++;$('saveStatus').textContent='';$('savedNext').hidden=true;stop();view?.dispose();view=null;
  if(recording){recording.audio.pause();$('listen').append(recording.audio)}
  $('viewer').hidden=true;
 }
 function release(){
  if(!recording)return;
  recording.audio.pause();recording.ctx?.close().catch(()=>{});recording.audio.remove();URL.revokeObjectURL(recording.url);recording=null
 }
 async function audio(file){
  const id=++generation;reset();release();finder?.reset();$('ainfo').textContent='';
  if(!file?.size||file.size>EtchoLesson.limit)throw Error(t('Fichier vide ou supérieur à 50 Mo.','الملف فارغ أو يتجاوز 50 ميغابايت.'));
  const a=new Audio(),url=URL.createObjectURL(file);
  a.controls=!guest;a.preload='metadata';a.setAttribute('playsinline','');
  try{
   await new Promise((ok,no)=>{
    const timer=setTimeout(()=>no(Error()),18000);
    a.onloadedmetadata=()=>{clearTimeout(timer);ok()};a.onerror=()=>{clearTimeout(timer);no(Error())};a.src=url
   });
   if(!Number.isFinite(a.duration)||a.duration<.4||a.duration>3900)throw Error()
  }catch{URL.revokeObjectURL(url);throw Error(t('Son illisible ou trop long. Essaie un MP3 de moins de 65 min.','تعذّرت قراءة التسجيل. جرّب MP3 أقصر من 65 دقيقة.'))}
  if(id!==generation){URL.revokeObjectURL(url);return}
  recording={guided:guest,file,url,audio:a,d:a.duration};
  $('ainfo').textContent=(file.name||'Audio')+' · '+a.duration.toFixed(2)+' s · '+(file.size/1048576).toFixed(2)+' MB';
  $('listen').replaceChildren(a);return recording
 }
 function data(){
  if(!recording)throw Error(msgAudio());
  const plan=EtchoLesson.parse($('json').value,recording.d,t);
  const fallback=(recording.file.name||'').replace(/\.[^.]+$/,'').trim().slice(0,90);
  const title=$('title').value.trim()||fallback||t('Cours AR','درس AR')+' '+new Date().toLocaleDateString('fr-FR');
  return {plan,file:recording.file,title}
 }
 const network=()=>t('Connexion impossible. Vérifie Internet, laisse la page source ouverte et essaie un autre réseau ou un nouveau QR.','تعذر الاتصال. تأكد من الإنترنت وأن صفحة المرسل مفتوحة وجرّب شبكة أخرى أو رمزاً جديداً.');
 async function prepared(){
  return !finder||await finder.ready()
 }
 async function preview(){if(await prepared())await show(data())}
 async function share(){
  if(!await prepared()||$('share').disabled)return;
  if(room){go(4);$('shared').scrollIntoView({block:'nearest'});return}
  const lesson=data(),rev=revision;go(4);
  if(!/^https?:$/.test(location.protocol))throw Error(t('Ouvre le site hébergé pour partager. Un fichier local ne peut pas être scanné à distance.','افتح الموقع المنشور لإنشاء QR. الملف المحلي لا يمكن فتحه من هاتف آخر.'));
  $('share').disabled=true;$('shareInfo').textContent=t('Ouverture du partage…','جارٍ فتح المشاركة…');
  try{
   await Promise.all([lib('vendor/peerjs.min.js'),lib('vendor/qrcode.js')]);
   if(rev!==revision)return;
   room=ARTransfer.host(lesson,{
    audio:recording.audio,
    open(key){
     const link=new URL('index.html',location.href);link.search='?watch=1&ui='+(ar?'ar':'fr');link.hash=key;
     const qr=qrcode(0,'M');qr.addData(link.href);qr.make();
     $('qr').innerHTML=qr.createSvgTag({cellSize:5,margin:20,scalable:true});
     $('url').value=link.href;$('shared').hidden=false;$('stop').hidden=false;
     controls=hostControls(recording.audio);
     $('shareInfo').textContent=t('Partage ouvert. Garde cette page active.','المشاركة مفتوحة. أبقِ الصفحة نشطة.');
     $('people').textContent=t('En attente des participants…','في انتظار المشاركين…');
     $('shared').scrollIntoView({block:'nearest'})
    },
    progress(n,total){$('people').textContent=t('Transferts en cours : ','قيد النقل ')+n+t(' · Connectés : ',' · متصلون ')+total},
    fail(){stop();say(network(),true)}
   })
  }catch{stop();throw Error(network())}
 }
 async function show(lesson){
  const rev=revision;
  if(!guest)go(4);
  if($('viewer').getAttribute('aria-busy')==='true')return;
  if(view){$('viewer').hidden=false;$('viewer').scrollIntoView();return}
  $('viewer').hidden=false;$('lessonTitle').textContent=lesson.title;$('player').replaceChildren(recording.audio);
  $('hint').textContent=t('Chargement du robot…','تحميل الروبوت…');
  const progress=$('robotProgress');
  progress.removeAttribute('value');progress.hidden=false;
  $('autoAR').disabled=$('free').disabled=true;
  const rows=document.createDocumentFragment();
  for(const q of lesson.plan.cues){
   const row=document.createElement('button');row.dir='auto';row.textContent=q.at+' s · '+q.animation+(q.model?' · '+q.model:'')+(q.caption?' — '+q.caption:'');
   if(guest)row.disabled=true;else row.onclick=()=>{recording.audio.currentTime=q.at};rows.append(row)
  }
  $('timeline').replaceChildren(rows);
  if(!guest)$('viewer').scrollIntoView({block:'start'});
  try{
   $('viewer').setAttribute('aria-busy','true');
   const three=lib('vendor/three.min.js'),scripts=[three,lib('robot.js')];
   if(lesson.plan.cues.some(q=>q.model))scripts.push(three.then(()=>lib('models.js')).catch(()=>{}));
   await Promise.all(scripts);
   if(rev!==revision)return;
   const v=await EtchoRobot.mount(recording,lesson.plan,t,lib);
   if(rev!==revision){v.dispose();return}
   view=v;
   $('autoAR').disabled=$('free').disabled=false;
   // Only the host can opt into automatic preview. Leave guest consent intact.
   const links=(lesson.plan.models||[]).flatMap(m=>[m.url,m.liteUrl,m.hdUrl].filter(Boolean));
   if(!guest&&$('autoModels').checked&&links.length&&!$('modelPanel').hidden&&
    links.every(url=>['cdn.3dassets.dev','three.ws'].includes(new URL(url).hostname))){
    $('onlineModels').checked=true;$('onlineModels').onchange?.()
   }
   if(!guest&&step!==4){recording.audio.pause();v.flat();$('listen').append(recording.audio)}
  }catch(e){console.error(e);$('hint').textContent=t('Robot indisponible. Vérifie WebGL et ouvre le site en HTTPS. Le son reste disponible.','تعذر عرض الروبوت. تحقق من WebGL وافتح الموقع عبر HTTPS. يمكنك الاستماع للصوت.')}
  finally{progress.hidden=true;$('viewer').removeAttribute('aria-busy')}
 }
 function run(fn){return async()=>{say();try{await fn()}catch(e){say(e.message,true)}}}
 async function receive(){
  $('retry').hidden=true;$('arrival').hidden=false;$('received').value=0;$('status').textContent=t('Connexion à la salle…','جارٍ الاتصال بالقاعة…');
  try{
   await lib('vendor/peerjs.min.js');
   let viewer,last,receivedAt,closed=false;
   const lesson=await ARTransfer.receive(token,p=>{$('received').value=p;$('status').textContent=Math.round(100*p)+' %'},s=>{
    last=s;receivedAt=performance.now();viewer?.sync(s)
   },()=>{closed=true;viewer?.lost()});
   disconnect=lesson.disconnect;
   const rec=await audio(lesson.file);lesson.plan=EtchoLesson.parse(lesson.plan,rec.d,t);
   $('arrival').hidden=true;await show(lesson);
   viewer=follow(rec.audio);
   if(closed)viewer.lost();
   else if(last)viewer.sync({...last,time:last.time+(last.playing?(performance.now()-receivedAt)*last.rate/1000:0)})
  }catch(e){disconnect?.();$('status').textContent=e.message==='network'||e.message==='token'||!window.Peer?network():e.message;$('retry').hidden=false}
 }
 window.addEventListener('pagehide',e=>{disconnect?.();stop();if(!e.persisted){view?.dispose();release()}else{recording?.audio.pause();view?.flat()}});
 window.addEventListener('pageshow',e=>{if(guest&&e.persisted)location.reload()});
 if(guest){$('retry').onclick=receive;receive();return}
 // Host-only state. Invitees never open the local lesson database.
 let savedID=null,busy=false,dirtyVersion=0;
 const values=['course','title','duration','language','level','tone','pace','notes','script'];
 const flags=['examples','summary','questions'];
 const saveButtons=[$('save3'),$('save4'),$('duplicate')];
 function updateLabel(){
  $('duplicate').hidden=!savedID;
  for(const button of saveButtons.slice(0,2)){
   button.dataset.fr=savedID?'Enregistrer les modifications':'Enregistrer le cours';
   button.dataset.ar=savedID?'حفظ التعديلات':'حفظ الدرس';
   button.textContent=t(button.dataset.fr,button.dataset.ar)
  }
 }
 function snapshot(){
  const {plan,file,title}=data(), form={};
  for(const k of values)form[k]=$(k).value;
  for(const k of flags)form[k]=$(k).checked;
  return {title,form,plan,audio:file,filename:file.name||'Audio'}
 }
 async function save(asCopy=false){
  if(!await prepared()||busy)return;
  const item=snapshot(),v=dirtyVersion;
  if(!asCopy&&savedID)item.id=savedID;
  if(asCopy)item.title=(item.title.slice(0,79)+t(' (copie)',' (نسخة)'));
  item.form.title=item.title;busy=true;
  saveButtons.forEach(b=>b.disabled=true);
  try{
   savedID=await ARLibrary.save(item);
   if(v===dirtyVersion){
    if($('title').value.trim()!==item.title){$('title').value=item.title;if(view)$('lessonTitle').textContent=item.title;if(asCopy&&room)stop()}
    if(step===3)go(4);
    $('saveStatus').textContent=t('Enregistré dans ce navigateur ✓','تم الحفظ في هذا المتصفح ✓');
    history.replaceState(null,'','?lesson='+savedID+'&action=edit');
    $('savedNext').hidden=false;
    $('saveStatus').scrollIntoView({block:'nearest'});
   }
   updateLabel()
  }catch(e){throw Error(e.name==='QuotaExceededError'?t('Espace insuffisant. Exporte une copie du cours.','المساحة غير كافية. صدّر نسخة من الدرس.'):t('Échec de la sauvegarde locale. Autorise le stockage ou exporte le cours.','تعذّر الحفظ. اسمح بالتخزين أو صدّر نسخة من الدرس.'))}
  finally{busy=false;saveButtons.forEach(b=>b.disabled=false)}
 }
 async function restore(item,action){
  if(!item)throw Error(t('Cours introuvable dans ce navigateur.','الدرس غير موجود في هذا المتصفح.'));
  const file=new File([item.audio],item.filename||'Audio',{type:item.audio.type});
  const rec=await audio(file);
  if(!rec)return;
  const plan=EtchoLesson.parse(item.plan,rec.d,t);
  for(const k of values){
   const v=item.form[k],el=$(k);
   if(typeof v!=='string'||(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===v)))continue;
   el.value=v
  }
  for(const k of flags)$(k).checked=item.form[k]===true;
  $('title').value=item.title;$('json').value=JSON.stringify(plan,null,2);
  savedID=item.id||null;updateLabel();$('savedNext').hidden=!savedID;
  $('saveStatus').textContent=savedID?t('Cours enregistré · ','درس محفوظ · ')+item.title:t('Copie importée. Enregistre-la pour la conserver.','تم الاستيراد. اضغط على حفظ للاحتفاظ بالنسخة.');
  go(action==='edit'?1:4);
  finder?.reset(true);
  if(action==='play')await preview();
  if(action==='share')await share()
 }
 $('editor').addEventListener('input',()=>{dirtyVersion++;$('saveStatus').textContent='';$('savedNext').hidden=true});
 $('save3').onclick=$('save4').onclick=run(()=>save());
 $('duplicate').onclick=run(()=>save(true));
 $('exportLesson').onclick=run(async()=>{
  if(!await prepared())return;
  const item=snapshot();
  if(confirm(t('Le fichier inclut le texte du cours, les réglages et l’audio. Télécharger ?','النسخة فيها نص الدرس والإعدادات والصوت. هل تريد تنزيلها؟')))ARLibrary.download(item)
 });
 $('backup').onchange=run(async()=>{
  const file=$('backup').files[0];if(!file)return;
  $('backup').value='';
  try{
   await importLesson(file);
  }catch{throw Error(t('Copie .etcho illisible ou incomplète.','ملف .etcho غير صالح أو ناقص.'))}
 });
 async function importLesson(file){
   const item=await ARLibrary.unpack(file);
   EtchoLesson.parse(item.plan,item.plan.duration,t);
   await restore(item,'import');
   $('source').textContent=file.name;
   $('script').value=item.form.script||item.plan.cues.map(c=>c.caption||'').join(' ');
   $('importPanel').hidden=true;history.replaceState(null,'',location.pathname);
 }
 $('openBoard').onclick=()=>{
  if(!room||!$('url').value)return;
  const url=new URL($('url').value);
  const qr=qrcode(0,'M');qr.addData(url.href);qr.make();
  $('boardCode').innerHTML=qr.createSvgTag({cellSize:6,margin:24,scalable:true});
  $('boardTitle').textContent=data().title;view?.flat();
  $('board').showModal();controls?.position()
 };
 $('closeBoard').onclick=()=>$('board').close();

 $('editor').hidden=false;
 if(ar)$('language').selectedIndex=1;
 for(const a of document.querySelectorAll('.ailinks'))a.innerHTML='<a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT ↗</a><a href="https://gemini.google.com/" target="_blank" rel="noopener">Gemini ↗</a><a href="https://claude.ai/" target="_blank" rel="noopener">Claude ↗</a>';
 document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step));
 go(1);window.scrollTo(0,0);
 async function load(f){
  if(!f)return;
  if(/\.etcho$/i.test(f.name)){
   $('doc').value='';
   try{await importLesson(f)}catch{$('source').textContent=t('Copie .etcho illisible ou incomplète.','ملف .etcho غير صالح أو ناقص.')}
   return
  }
  $('source').textContent=t('Lecture…','جارٍ استخراج النص…');
  try{
   const text=await extractFile(f);
   if(!text.replace(/^(Page|Diapo) \d+\s*:/gm,'').trim())throw Error();
   $('course').value=text;$('source').textContent=f.name+' · '+text.length;
   if(!$('title').value){$('title').value=f.name.replace(/\.[^.]+$/,'').slice(0,90);reset()}
  }catch{$('source').textContent=t('Impossible d’extraire le texte. Colle-le dans la zone ci-dessous.','تعذر استخراج النص. الصقه في خانة الدرس.')}
 }
 $('doc').onchange=e=>load(e.target.files[0]);$('drop').ondragover=e=>e.preventDefault();
 $('drop').ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
 $('copy1').onclick=run(()=>{
  const o={};
  for(const k of ['course','title','duration','language','level','tone','pace','notes'])o[k]=$(k).value.trim();
  for(const k of ['examples','summary','questions'])o[k]=$(k).checked;
  if(!o.course)throw Error(t('Ajoute d’abord ton cours.','أضف الدرس أولاً.'));
  if(!$('duration').checkValidity()||!o.duration)throw Error(t('De 0,5 à 60 minutes, par pas de 0,5.','اختر بين نصف دقيقة و60 دقيقة بزيادات نصف دقيقة.'));
  return copy(EtchoLesson.voice(o),2)
 });
 function script(){
  const v=$('script').value.trim().replace(/^```[^\n]*\n|\n```$/g,'');
  if(!v)throw Error(t('Colle le texte de la voix.','ألصق النص الصوتي.'));
  return v
 }
 $('tagged').onclick=run(()=>copy(script()));$('plain').onclick=run(()=>copy(script().replace(/\[[^\]\n]{1,60}\]\s*/g,' ')));
 $('audioFile').onchange=run(async()=>{if($('audioFile').files.length&&await audio($('audioFile').files[0]))finder?.reset(true)});
 $('copy2').onclick=run(()=>{if(!recording)throw Error(msgAudio());recording.audio.pause();return copy(EtchoLesson.motion(script(),recording.d,$('withModels').checked),3)});
 function changePlan(json){
  reset();$('json').value=json;dirtyVersion++;if($('modelEditor').open)fillModels()
 }
 if(params.get('public')==='1'){ $('autoModels').checked=false; }
 if(typeof EtchoFinder!=='undefined'&&params.get('public')!=='1')finder=EtchoFinder.mount({$,t,data,lib,update:changePlan});
 $('jsonFile').onchange=run(async()=>{const f=$('jsonFile').files[0];if(f){if(f.size>1500000)throw Error(t('JSON trop long','الملف كبير جداً'));changePlan(await f.text());finder?.reset(true)}});
 const cueSelect=$('modelCue'),modelSelect=$('modelChoice');
 function fillModels(index=Number(cueSelect.value)||0){
  $('modelMsg').textContent='';cueSelect.replaceChildren();modelSelect.replaceChildren();
  $('applyModel').disabled=true;
  try{
   const {plan}=data();
   for(const [i,q] of plan.cues.entries())cueSelect.add(new Option(q.at+' s · '+(q.caption||q.animation).slice(0,52),i));
   modelSelect.add(new Option(t('Robot seul','الروبوت وحده'),''));
   for(const m of plan.models||[])modelSelect.add(new Option(m.label,m.id));
   const items=Object.entries(EtchoLesson.catalog).map(([id,pair])=>[id,t(...pair)]);
   for(const [id,label] of items.sort((a,b)=>a[1].localeCompare(b[1],t('fr','ar'))))modelSelect.add(new Option(label+' · '+id,id));
   cueSelect.onchange=()=>{modelSelect.value=plan.cues[cueSelect.selectedIndex]?.model||'';$('modelMsg').textContent=''};
   cueSelect.selectedIndex=Math.min(index,plan.cues.length-1);cueSelect.onchange();
   $('applyModel').disabled=false
  }catch(e){$('modelMsg').textContent=e.message}
 }
 $('modelEditor').ontoggle=()=>{if($('modelEditor').open)fillModels()};
 $('applyModel').onclick=run(()=>{
  const {plan}=data(),index=cueSelect.selectedIndex;
  if(modelSelect.value)plan.cues[index].model=modelSelect.value;
  else delete plan.cues[index].model;
  const json=JSON.stringify(plan);
  EtchoLesson.parse(json,recording.d,t);
  changePlan(json);fillModels(index);finder?.reset();
  $('modelMsg').textContent=t('Passage mis à jour ✓','تم تحديث المقطع ✓')
 });
 $('title').oninput=reset;
 $('json').oninput=()=>{reset();finder?.reset(true);if($('modelEditor').open)fillModels()};
 $('sample').onclick=run(()=>{
  if(!recording)throw Error(msgAudio());
  if($('json').value&&!confirm(t('Remplacer le minutage actuel par un exemple ?','هل تريد استبدال التوقيت الحالي بمثال؟')))return;
  changePlan(JSON.stringify(EtchoLesson.example(recording.d),null,2));finder?.reset()
 });
 $('ready').onclick=$('share').onclick=run(share);$('test').onclick=$('check').onclick=run(preview);
 $('stop').onclick=stop;$('link').onclick=run(()=>copy($('url').value));
 if(params.get('import')==='1')$('importPanel').hidden=false;
 const id=params.get('lesson');
 if(id&&/^[a-f0-9]{32}$/.test(id)){
  $('editor').inert=true;
  run(async()=>{
   try{await restore(await ARLibrary.get(id),params.get('action'))}
   finally{$('editor').inert=false}
  })()
 }
})();
