from pathlib import Path as P
import re, shutil
here = P(__file__).resolve().parent
repo = here.parent
root = here / 'app/src/main/assets/www'
if root.exists():
    shutil.rmtree(root)
for name in (here / 'web-files.txt').read_text(encoding='utf-8').splitlines():
    dest = root / name
    dest.parent.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(repo / name, dest)
shutil.copyfile(here / 'android.js', root / 'js/android.js')
def patch(path,old,new):
 p=root/path
 text=p.read_text()
 assert old in text,(path,old)
 p.write_text(text.replace(old,new))
for path in ['index.html','assets/ar/index.html']:
 p=root/path
 s=p.read_text()
 s=re.sub(r'<link[^>]*https://(?:fonts\.googleapis|fonts\.gstatic|www\.gstatic)[^>]*>','',s)
 s=re.sub(r'<script async src="https://cdn.jsdelivr.net/npm/peerjs[^\n]*', '<script src="./assets/ar/vendor/peerjs.min.js"></script>',s)
 s=re.sub(r'<script>\s*// application installable.*?</script>','',s,flags=re.S)
 s=re.sub(r'<script src="[^"]*analytics.js[^"]*"></script>','',s)
 s=s.replace('</head>', '<script src="'+('../../' if path.startswith('assets/') else './')+'js/android.js"></script></head>')
 p.write_text(s)
for p in ['js/host.js','js/interactive-course.js','js/homework.js','js/learn.js','js/ai-studio.js']:
 patch(p,'location.origin+location.pathname','window.ETCHO_PUBLIC')
patch('js/course-classroom.js','const url=new URL(location.href)','const url=new URL(window.ETCHO_PUBLIC)')
patch('js/public-library.js','new URL(location.pathname,location.href)','new URL(window.ETCHO_PUBLIC)')
patch('assets/ar/studio.js',"new URL('index.html',location.href)","new URL('assets/ar/index.html',window.ETCHO_PUBLIC)")
patch('assets/ar/studio.js'," if(params.get('import')==='1')", """ const local=params.get('androidLesson');
 if(local && /^[a-f0-9-]{36}$/.test(local)){
  run(async()=>{
   const res=await fetch('/lesson/'+local,{cache:'no-store'});
   if(!res.ok)throw Error(t('Cours introuvable','الدرس غير موجود'));
   const item=await ARLibrary.unpack(await res.blob());
   await restore(item,'play')
  })()
 }
 if(params.get('import')==='1')""")
patch('js/app.js','  const courseCode=q.get("course");','  if(q.get("android")==="course"){openInteractiveCourse(false);return}\n  const courseCode=q.get("course");')
patch('js/firebase.js','async signIn(){const p=new firebase.auth.GoogleAuthProvider();','async signIn(){if(window.ETCHO_PUBLIC){location.href=window.ETCHO_PUBLIC+"#account";return}const p=new firebase.auth.GoogleAuthProvider();')
# Android actions sit inside the regular Etcho screens.
patch('js/app.js','  ["join","join",','  ["scan","join","Scanner un QR","مسح رمز QR"],\n  ["join","join",')
patch('js/app.js','  ["ar","ar",','  ["device","ar","Fichiers .etcho et ARCore","ملفات .etcho و ARCore"],\n  ["ar","ar",')
patch('js/app.js','const routes={account:', 'const routes={scan:()=>deviceAction("scan"),device:()=>deviceAction("library"),account:')
patch('js/app.js','<button class="btn" id="r-join"', '''<button type="button" id="qr-scan" data-device="scan" aria-label="${dual("Scanner un QR","مسح رمز QR")}"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 9V3h6v6zm12 0V3h6v6zM3 21v-6h6v6zm11-7h3v3h4m-7 4v-4m7 4h-3m3-9v2"/></svg></button><button class="btn" id="r-join"''')
patch('js/host.js','Enregistrés dans ce navigateur.', 'Enregistrés dans le studio de cette application.')
patch('js/host.js','<button class="btn" id="ar-new">','<button class="btn ghost" data-device="library">ARCore · .etcho</button><button class="btn" id="ar-new">')
patch('js/interactive-course.js','   if(navigator.share&&(navigator.canShare?', '''   if(window.EtchoSave){
    find("send").hidden=false;
    find("send").onclick=()=>shareAndroidCourse(file)
   }else if(navigator.share&&(navigator.canShare?''')
patch('js/account.js','Continuer avec Google","المتابعة عبر Google','Google dans le navigateur","Google في المتصفح')
patch('js/account.js','ou par e-mail","أو عبر البريد الإلكتروني','Dans l’application, utilise ton e-mail et ton mot de passe.","داخل التطبيق استعمل البريد الإلكتروني وكلمة السر.')
patch('js/account.js','  if(action==="profile")return showProfilePlus();','  if(action==="google")return Cloud.signIn();\n  if(action==="profile")return showProfilePlus();')
patch('assets/ar/index.html','<a class="back" href="../../index.html" data-ar="→ الرئيسية">← Accueil</a>','<button type="button" class="sbtn" data-device="library" data-ar="ملفاتي">Mes .etcho</button>')
patch('assets/ar/index.html','<section class="card as-sec" id="viewer" hidden>','<section class="card as-sec" id="viewer" hidden><button type="button" class="btn ghost" data-device="demo" id="local-arcore" hidden>ARCore</button>')
patch('assets/ar/studio.js',"   const res=await fetch('/lesson/'","   document.getElementById('local-arcore').hidden=false;\n   const res=await fetch('/lesson/'")
with (root/'css/style.css').open('a') as css:
 css.write("""
.landing.compact-home #quick .home-join-row{grid-template-columns:minmax(0,1fr) 44px auto}
#qr-scan{display:flex;align-items:center;justify-content:center;color:var(--home-accent);background:var(--paper);border:1px solid var(--line);border-radius:12px;min-height:44px;font:inherit;font-size:12px;font-weight:800;gap:4px;padding:4px}
#qr-scan:active{transform:scale(.96)}
#netban{pointer-events:none}
""")

# Use the same pinned reader releases in the main UI and in Studio AR.
patch('js/ai-studio.js','async function getJSZip()', '''const etchoVendor=new URL("../vendor/",document.currentScript.src).href;
async function getJSZip()''')
patch('js/ai-studio.js','"https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js","https://unpkg.com/jszip@3.10.1/dist/jszip.min.js"','etchoVendor+"jszip.min.js"')
patch('js/ai-studio.js','`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_V}/build/`','etchoVendor')
for f in ['pdf.min','pdf.worker.min']:
 patch('js/ai-studio.js',f+'.mjs',f+'.js')
patch('js/results.js','"https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js","https://unpkg.com/exceljs@4.4.0/dist/exceljs.min.js"','etchoVendor+"exceljs.min.js"')
patch('js/firebase.js','`https://www.gstatic.com/firebasejs/${FB_VERSION}/`','etchoVendor')
patch('js/ai-studio.js','data:new Uint8Array(buf)}','data:new Uint8Array(buf),cMapUrl:etchoVendor+"cmaps/",cMapPacked:true,standardFontDataUrl:etchoVendor+"standard_fonts/"}')
patch('js/interactive-course.js','data:new Uint8Array(await file.arrayBuffer())}', 'data:new Uint8Array(await file.arrayBuffer()),cMapUrl:etchoVendor+"cmaps/",cMapPacked:true,standardFontDataUrl:etchoVendor+"standard_fonts/"}')

for page in root.rglob('*.html'):
 text=page.read_text()
 text=re.sub(r'<link[^>]*https://(?:fonts\.googleapis|fonts\.gstatic)[^>]*>','',text)
 if page.parent==root:text=text.replace('href="./"','href="./index.html"')
 page.write_text(text)
with (root/'css/style.css').open('a') as css:
 for face,file in [('Nunito','nunito'),('Baloo 2','baloo'),('Cairo','cairo')]:
  css.write(f"@font-face{{font-family:'{face}';src:url(../vendor/{file}.woff2) format('woff2');font-weight:200 1000;font-display:swap}}\n")
patch('js/net.js','  if(typeof FIREBASE_CONFIG===','  if(!navigator.onLine){NET.status="none";if(VIEW==="home")renderHome();return}\n  if(typeof FIREBASE_CONFIG===')
patch('js/app.js','let bad=!navigator.onLine;', 'let bad=!navigator.onLine && (VIEW==="ci-live"||P?.mode==="net"||!!H);')
def bundle_readers(root):
 import subprocess,tarfile,tempfile
 out=root/'vendor'
 out.mkdir()
 packages={
  '@fontsource-variable/baloo-2@5':{'files/baloo-2-latin-wght-normal.woff2':'baloo.woff2'},
  '@fontsource-variable/nunito@5':{'files/nunito-latin-wght-normal.woff2':'nunito.woff2'},
  '@fontsource-variable/cairo@5':{'files/cairo-arabic-wght-normal.woff2':'cairo.woff2'},
  'jszip@3.10.1':{'dist/jszip.min.js':'jszip.min.js'},
  'pdfjs-dist@4.10.38':{'build/pdf.min.mjs':'pdf.min.js','build/pdf.worker.min.mjs':'pdf.worker.min.js'},
  'exceljs@4.4.0':{'dist/exceljs.min.js':'exceljs.min.js'},
  'firebase@10.14.1':{f'firebase-{x}-compat.js':f'firebase-{x}-compat.js' for x in ('app','auth','database','app-check')},
 }
 with tempfile.TemporaryDirectory() as temp:
  for name,files in packages.items():
   print("Bundling",name,flush=True)
   npm=shutil.which('npm')
   if not npm:raise RuntimeError("Install Node.js and npm to bundle Android resources")
   archive=subprocess.check_output([npm,'pack','--ignore-scripts','--silent',name],cwd=temp,text=True).strip()
   with tarfile.open(P(temp)/archive) as tar:
    for item in tar:
     if not item.isfile():continue
     path=item.name.removeprefix('package/')
     target=files.get(path)
     if name.startswith('pdfjs-dist') and re.fullmatch(r'(cmaps|standard_fonts)/[A-Za-z0-9_\-.]+',path):target=path
     if re.fullmatch(r'(?i)(license|notice)(\.[a-z]+)?',path):target=name.split('/')[-1].split('@')[0]+'-'+path+'.txt'
     if target:
      (out/target).parent.mkdir(parents=True,exist_ok=True)
      (out/target).write_bytes(tar.extractfile(item).read())
    for target in files.values():
     assert (out/target).stat().st_size>1000, target
bundle_readers(root)

p=root/'assets/ar/index.html'
s=p.read_text()
for key in ('autoAR','table','manualAR','surface','world'):
 s=s.replace('id="'+key+'"','hidden id="'+key+'"')
s=re.sub(r'<details><summary data-ar="كيف أضع الروبوت.*?</details>','''<details><summary data-ar="كيف أثبّت الروبوت فوق الطاولة؟">Comment placer le robot sur une table ?</summary><p data-ar="من القائمة افتح ملفات .etcho واستورد الدرس واختر ARCore.">Dans le menu, ouvre Fichiers .etcho et ARCore, importe le cours et choisis ARCore.</p></details>''',s,flags=re.S)
p.write_text(s)

# An AR invitation carries a PeerJS session token, independent of numeric quiz PINs.
patch('js/app.js','      </form>\n      <div class="home-role-grid">','''        <button class="sbtn" type="button" id="joinAR" style="width:100%;margin-top:8px">${dual("Lien ou code AR","رابط أو رمز AR")}</button>
      </form>
      <div class="home-role-grid">''')
patch('js/app.js','  bindBar();heroStart();bindTools(false);','''  bindBar();heroStart();bindTools(false);
  $("#joinAR").onclick=()=>{
    const input=prompt(dual("Colle le lien ou le code AR du formateur.","ألصق رابط أو رمز حصة AR من المكوّن."))?.trim();
    if(!input)return;
    let key=input.replace(/^#/,"");
    if(input.startsWith(ETCHO_PUBLIC+"assets/ar/index.html?")){
      try{const u=new URL(input);if(u.searchParams.get("watch")==="1")key=u.hash.slice(1)}catch{}
    }
    if(!/^[a-f0-9]{32}[.][a-f0-9]{32}$/.test(key))return toast(dual("Lien AR invalide. Pour un code à 4 chiffres, utilise Entrer.","رابط غير صالح. للرمز من 4 أرقام اختر دخول."));
    location.assign("./assets/ar/index.html?watch=1&ui="+(LANG==="ar"?"ar":"fr")+"#"+key);
  };''')
patch('assets/ar/index.html','<div id="modes" class="as-actions">','''<div id="liveModes" class="as-actions" hidden>
<button type="button" class="btn" id="nativeLive" data-ar="ARCore · فوق الطاولة">ARCore · Sur la table</button>
<button type="button" class="btn ghost" id="webLive" data-ar="8th Wall · المتصفح">8th Wall · Navigateur ↗</button>
</div><small id="liveInfo" role="status"></small>
<div id="modes" class="as-actions">''')
patch('assets/ar/studio.js','   viewer=follow(rec.audio);','''   viewer=follow(rec.audio);
   const native=$('nativeLive'),external=$('webLive'),audioEl=rec.audio;
   const info=$('liveInfo');
   $('liveModes').hidden=false;
   native.disabled=!window.EtchoDevice||!window.EtchoSave;
   if(native.disabled)info.textContent=t("Mets à jour Android System WebView pour utiliser ARCore.","حدّث Android System WebView لاستعمال ARCore.");
   let tick=null,leaving=false;
   function clock(){
    if(!tick)return;
    EtchoDevice.postMessage(closed?'lost':'clock:'+audioEl.currentTime+':'+(audioEl.paused||audioEl.ended?0:audioEl.playbackRate))
   }
   const events=['play','playing','pause','seeked','ended','ratechange'];
   window.endGuidedAR=()=>{
    clearInterval(tick);tick=null;
    events.forEach(n=>audioEl.removeEventListener(n,clock));
    native.disabled=closed;external.disabled=false;info.textContent=''
   };
   native.onclick=async()=>{
    if(closed||tick)return;
    native.disabled=true;external.disabled=true;
    info.textContent=t("Ouverture d’ARCore…","جاري فتح ARCore…");
    view?.flat();
    const ok=await startGuidedAR({format:'etcho-ar/1',title:lesson.title,plan:lesson.plan});
    if(!ok){
     endGuidedAR();info.textContent=t("ARCore indisponible. Essaie la vue 3D.","تعذر فتح ARCore. جرّب عرض 3D.");return
    }
    tick=setInterval(clock,200);
    events.forEach(n=>audioEl.addEventListener(n,clock));clock()
   };
   external.onclick=()=>{
    if(tick)return;
    view?.flat();
    const url=new URL('assets/ar/index.html',window.ETCHO_PUBLIC);
    url.search='?watch=1&ui='+(ar?'ar':'fr');url.hash=token;
    info.textContent=t("Dans le navigateur, choisis Sans WebXR · 8th Wall.","في المتصفح اختر 8th Wall.");
    leaving=true;audioEl.muted=true;location.href=url.href;
    setTimeout(()=>{if(!document.hidden){leaving=false;audioEl.muted=false}},1800)
   };
   document.addEventListener('visibilitychange',()=>{
    if(leaving&&!document.hidden){leaving=false;audioEl.muted=false}
   });''')
