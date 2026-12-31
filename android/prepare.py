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
p=root/'assets/ar/index.html'
s=p.read_text()
for id in ('autoAR','table','manualAR','surface','world'):
 s=s.replace('id="'+id+'"','hidden id="'+id+'"')
s=re.sub(r'<p data-ar="اختر الواقع المعزز التلقائي.*?</details>','''<p data-ar="للتثبيت فوق الطاولة، افتح الملف من مكتبة التطبيق واختر ARCore. في الكاميرا الحرة يبقى الروبوت ثابتاً على الشاشة.">Pour poser le robot sur une table, importe ton fichier dans la bibliothèque Android et choisis ARCore. La caméra libre garde le robot fixe à l’écran.</p></details>''',s,flags=re.S)
p.write_text(s)
patch('js/firebase.js','async signIn(){const p=new firebase.auth.GoogleAuthProvider();','async signIn(){if(window.ETCHO_PUBLIC){location.href=window.ETCHO_PUBLIC+"#account";return}const p=new firebase.auth.GoogleAuthProvider();')
p.write_text(p.read_text().replace('كيف أضع الروبوت على الصبورة أو على سطح مائل؟','كيف أثبّت الروبوت فوق الطاولة؟').replace('Comment viser un tableau ou une surface inclinée ?','Comment placer le robot sur une table ?'))
