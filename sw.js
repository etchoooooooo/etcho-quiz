/* Etcho Quiz: keep HTML fresh; cache versioned application files without
   downloading heavy 3D assets, catalogues or media at installation. */
const CACHE="etcho-quiz-__V__";
const VERSION="__V__";
const MAX_ASSET=4*1024*1024;
const CORE=["./","./index.html","./manifest.webmanifest","./assets/icons/icon-192.png","./assets/logo.svg"];
// Small application files only. AR payloads remain on demand.
const CORE_APP=["./css/motion.css?v=__V__","./js/motion.js?v=__V__","./css/interface.css?v=__V__","./assets/banner.svg","./assets/activity-quiz.svg","./assets/activity-ar.svg","./assets/activity-course.svg","./css/style.css?v=__V__","./css/plus.css?v=__V__","./css/account.css?v=__V__","./css/arena.css?v=__V__","./css/public-library.css?v=__V__","./css/interactive-course.css?v=__V__","./js/i18n.js?v=__V__","./js/characters.js?v=__V__","./js/data.js?v=__V__","./js/core.js?v=__V__","./js/mountain.js?v=__V__","./js/firebase-config.js?v=__V__","./js/firebase.js?v=__V__","./js/net.js?v=__V__","./js/widgets.js?v=__V__","./js/player.js?v=__V__","./js/ar-library.js?v=__V__","./js/host.js?v=__V__","./js/account.js?v=__V__","./js/ai-studio.js?v=__V__","./js/results.js?v=__V__","./js/homework.js?v=__V__","./js/adventures.js?v=__V__","./js/arena.js?v=__V__","./js/royalty.js?v=__V__","./js/profile-sync.js?v=__V__","./js/learn.js?v=__V__","./js/interactive-course.js?v=__V__","./js/course-classroom.js?v=__V__","./js/public-library.js?v=__V__","./js/app.js?v=__V__","./js/analytics.js?v=__V__"];
const scope=new URL(self.registration.scope);
const local=url=>url.origin===scope.origin&&url.pathname.startsWith(scope.pathname);
const path=url=>url.pathname.slice(scope.pathname.length);
const heavy=url=>/\.(glb|gltf|bin|wasm|mp[34]|wav|ogg|webm|m4a)(?:$)/i.test(path(url))||/\/vendor\//.test(path(url))||path(url).endsWith("online-index.json");
const versioned=url=>url.searchParams.get("v")===VERSION&&/\.(?:js|css)$/.test(path(url));
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>Promise.allSettled([...CORE,...CORE_APP].map(file=>cache.add(file)))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("etcho-quiz-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
async function request(event){
 const req=event.request,url=new URL(req.url);
 const cache=await caches.open(CACHE);
 if(versioned(url)){
   const hit=await cache.match(req);if(hit)return hit;
 }
 try{
   const response=await fetch(req);
   // Only public same-origin static assets; no room/lesson query URLs or large media.
   const cacheable=response.ok&&!heavy(url)&&(!url.search||versioned(url));
   const size=Number(response.headers.get("content-length"));
   if(cacheable&&(!size||size<=MAX_ASSET))event.waitUntil(cache.put(req,response.clone()).catch(()=>{}));
   return response
 }catch(error){
   const cached=await cache.match(req);
   if(cached)return cached;
   if(req.mode==="navigate"&&(!path(url)||path(url)==="index.html")){
     const home=await cache.match("./index.html");
     if(home)return home;
   }
   return Response.error();
 }
}
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=="GET"||!local(url)||req.headers.has("range")||heavy(url))return;
 event.respondWith(request(event))
});
