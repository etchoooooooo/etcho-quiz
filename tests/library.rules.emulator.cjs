// Optional local-only Firebase Realtime Database security integration test.
// Start a local RTDB emulator, install @firebase/util in a temporary directory,
// then FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9106 NODE_PATH=/tmp/node_modules node --test tests/library.rules.emulator.cjs
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {createMockUserToken}=require("@firebase/util");
const namespace="demo-etcho-library";
test("server enforces private queue, reviewed catalog, settings and reports",async()=>{
 const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST||"127.0.0.1:9106";
 assert.match(host,/^(?:127\.0\.0\.1|localhost):\d+$/,"LOCAL emulator only");
 const teacher=createMockUserToken({sub:"teacher",email_verified:true},namespace);
 const other=createMockUserToken({sub:"other",email_verified:true},namespace);
 const guest=createMockUserToken({sub:"guest"},namespace);
 const mod=createMockUserToken({sub:"mod",email_verified:true},namespace);
 const unverified=createMockUserToken({sub:"unverified",email_verified:false},namespace);
 async function call(token,method,path,value,allow=true,extra={}){
  const url=new URL("http://"+host+"/"+path+".json");url.searchParams.set("ns",namespace);
  if(token&&token!=="owner")url.searchParams.set("auth",token);
  Object.entries(extra).forEach(([k,v])=>url.searchParams.set(k,String(v)));
  const r=await fetch(url,{method,headers:{"Content-Type":"application/json",...(token==="owner"?{"Authorization":"Bearer owner"}:{})},...(value!==undefined?{body:JSON.stringify(value)}:{})});
  const text=await r.text();assert.equal(r.ok,allow,`${method} ${path}: ${r.status} ${text.slice(0,500)}`);
  return r.ok?JSON.parse(text):null
 }
 await call("owner","PUT",".settings/rules",JSON.parse(fs.readFileSync(__dirname+"/../database.rules.json","utf8")));
 await call("owner","PUT","",null);
 const id="-abcdefghijklmnopqrs",m={id,kind:"quiz",category:"math",title:"Quiz",description:"",author:"Prof",count:1,duration:0};
 const payload=JSON.stringify({version:1,kind:"quiz",questions:[{type:"mcq",q:"2+2?",opts:["1","2","3","4"],a:3}]});
 const submittedAt=Date.now(),pending={meta:m,submittedAt,status:"pending",reason:""};
 const catalog={...m,publishedAt:Date.now()},catalogQuery={orderBy:'"publishedAt"',limitToLast:100};
 await call(teacher,"PUT","libraryAdmins/teacher",true,false);
 await call("owner","PUT","libraryAdmins/mod",true);
 await call(unverified,"PUT","libraryInbox/unverified",pending,false);
 await call(guest,"PATCH","",{"libraryInbox/guest":pending,"libraryPendingContent/guest":payload},false);
 await call(teacher,"PATCH","",{"libraryInbox/other":pending,"libraryPendingContent/other":payload},false);
 await call(guest,"GET","libraryCatalog",undefined,true,catalogQuery);
 await call(null,"GET","libraryCatalog/"+id,undefined,false);
 await call(teacher,"PATCH","",{"libraryInbox/teacher":pending,"libraryPendingContent/teacher":payload});
 await call(teacher,"GET","libraryInbox/teacher");
 await call(other,"GET","libraryInbox/teacher",undefined,false);
 await call(guest,"GET","libraryPendingContent/teacher",undefined,false);
 await call(teacher,"PUT","libraryInbox/teacher",{...pending,meta:{...m,title:"Edited"}},false);
 await call(teacher,"PUT","libraryPendingContent/teacher","Edited",false);
 await call(teacher,"PUT","libraryCatalog/"+id,catalog,false);
 await call(teacher,"PUT","libraryContent/"+id,payload,false);
 await call(teacher,"PUT","libraryInbox/teacher",{...pending,status:"approved"},false);
 assert.deepEqual((await call(mod,"GET","libraryInbox/teacher")).meta,m);
 assert.equal(await call(mod,"GET","libraryPendingContent/teacher"),payload);
 await call(mod,"PUT","libraryCatalog/"+id,{...catalog,unwanted:"extra"},false);
 await call(mod,"PATCH","",{["libraryCatalog/"+id]:catalog,["libraryContent/"+id]:payload,"libraryInbox/teacher":{...pending,status:"approved"},"libraryPendingContent/teacher":null});
 assert.equal(await call(guest,"GET","libraryContent/"+id),payload);
 await call(guest,"GET","libraryCatalog",undefined,true,catalogQuery);
 await call(guest,"GET","libraryCatalog",undefined,false);
 await call(teacher,"PUT","librarySettings/submissionsOpen",false,false);
 await call(mod,"PUT","librarySettings",{submissionsOpen:false,announcement:"Pause"});
 const p2={...pending,submittedAt:Date.now()};
 await call(other,"PATCH","",{"libraryInbox/other":p2,"libraryPendingContent/other":payload},false);
 await call(guest,"GET","librarySettings");
 await call(guest,"PUT","libraryReports/"+id+"/guest",{reason:"unsafe",at:Date.now()},false);
 await call(other,"PUT","libraryReports/"+id+"/other",{reason:"unsafe",at:Date.now()});
 await call(other,"PUT","libraryReports/"+id+"/other",{reason:"spam",at:Date.now()},false);
 await call(teacher,"GET","libraryReports",undefined,false);
 await call(mod,"GET","libraryReports");
 await call(teacher,"GET","stats",undefined,false,{orderBy:'"$key"',limitToLast:14});
 await call(mod,"GET","stats",undefined,true,{orderBy:'"$key"',limitToLast:14});
 await call(mod,"PATCH","",{["libraryCatalog/"+id]:null,["libraryContent/"+id]:null,"libraryInbox/teacher":{...pending,status:"unpublished",reason:"Removed"},["libraryReports/"+id+"/other"]:null});
 await call(guest,"GET","libraryContent/"+id,undefined,false)
});
