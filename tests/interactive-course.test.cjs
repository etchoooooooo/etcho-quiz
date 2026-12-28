const test=require("node:test"),assert=require("node:assert/strict");
const M=require("../js/interactive-course.js");
const keywords=["Offset","Sérigraphie"];
const moduleFor=k=>({keyword:k,explanation:"Définition du procédé",howItWorks:"La machine dépose les encres sur le support.",video:{url:"https://www.youtube.com/shorts/AaBbCcDdE12",title:"Démo d'impression",source:"Atelier",duration:43},searchQuery:k+" impression fonctionnement",question:{text:"Que fait la machine ?",choices:["Imprime","Découpe","Pèse"],correct:0}});
test("keywords fenced import, edit, duplicates and size",()=>{
 assert.deepEqual(M.terms('```json\n{"version":1,"keywords":["Offset","Serigraphie"]}\n```'),["Offset","Serigraphie"]);
 assert.throws(()=>M.terms({version:1,keywords:["Offset","offset"]}),/keywords/);
 assert.throws(()=>M.terms({version:1,keywords:Array.from({length:21},(_,i)=>"w"+i)}),/keywords/);
 assert.throws(()=>M.terms('{"version":1,"keywords":[""]}'),/keywords/)
});
test("page interval is strict and excludes unselected text",()=>{
 const pages=[{label:"Page 1",text:"INTRO"},{label:"Page 2",text:"offset"},{label:"Page 3",text:"serigraphie"},{label:"Page 4",text:"FIN"}];
 assert.equal(M.select(pages,2,3),"Page 2 :\noffset\n\nPage 3 :\nserigraphie");
 for(const [a,b] of [[0,2],[4,2],[1,5],[1.2,2]])assert.throws(()=>M.select(pages,a,b),/range/);
 assert.throws(()=>M.select([{label:"Page",text:" "}],1,1),/empty/);
 assert.throws(()=>M.select([{label:"Page",text:"x".repeat(41000)}],1,1),/long/)
});
test("first consigne asks for keywords only, second requires approved list and real web search",()=>{
 const p1=M.prompt1("Page 2 : offset",{language:"ar",level:"moyen",count:8});
 assert.match(p1,/arabe standard/);assert.match(p1,/aucun cours, aucune vidéo/);
 const p2=M.prompt2("Page 2 : offset",keywords,{language:"fr"});
 assert.match(p2,/recherche web réelle/);assert.match(p2,/60 secondes maximum/);assert.match(p2,/video":null/);
 assert.ok(p2.includes(JSON.stringify(keywords)))
});
test("reject long duration, credentials, arbitrary pages, wrong domains and private IP",()=>{
 const v=moduleFor("Offset").video;
 for(const url of ["javascript:alert(1)","https://youtube.com.evil.invalid/watch?v=AaBbCcDdE12","https://youtu.be/bad","https://127.0.0.1/test.mp4","https://localhost/test.mp4","https://example.com/page.html","https://user:pw@youtube.com/watch?v=AaBbCcDdE12","http://example.com/a.mp4"])assert.throws(()=>M.video({...v,url}),/video/);
 for(const duration of [0,-1,61,NaN,Infinity,"42"])assert.throws(()=>M.video({...v,duration}),/video/);
 assert.equal(M.video(v).url,"https://www.youtube.com/watch?v=AaBbCcDdE12");
 assert.equal(M.video({...v,url:"https://media.example.edu/real.mp4",duration:60}).kind,"file");
 assert.equal(M.video(null),null)
});
test("one validated module per approved keyword; reorder to approved order and allow honest missing video",()=>{
 const m1=moduleFor(keywords[0]),m2={...moduleFor(keywords[1]),video:null};
 const lesson=M.lesson({version:1,title:"Impression",modules:[m2,m1]},keywords);
 assert.deepEqual(lesson.modules.map(m=>m.keyword),keywords);
 assert.equal(lesson.modules[1].video,null);
 assert.equal(M.lesson(lesson,keywords).modules[0].video.id,"AaBbCcDdE12");
 assert.throws(()=>M.lesson({version:1,title:"Impression",modules:[m1,m1]},keywords),/lesson/);
 assert.throws(()=>M.lesson({version:1,title:"Impression",modules:[m1]},keywords),/lesson/);
 assert.throws(()=>M.lesson({version:1,title:"Impression",modules:[{...m1,question:{...m1.question,correct:8}},m2]},keywords),/question/)
});
