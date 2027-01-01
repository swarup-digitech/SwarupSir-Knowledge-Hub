/* Swarup Sir's Knowledge Hub — School Teacher Dashboard: speed and click feedback. Loaded last by teacher-dashboard.html.
 * 1. Question-bank cache: marks the in-memory bank "dirty" after any write to school_question_bank_* tables.
 * 2. Heavy libraries (Excel, maths keyboard) load when their screen opens / feature is used, not in the background.
 * 3. Instant click feedback: loading bar + dimmed screen when a screen button is clicked, repeat clicks ignored,
 *    and a thin "Working…" bar for any other click that waits on the network.
 * 4. Screen buttons wait for the dashboard data (students, classes ...) that now loads while the home screen is already visible.
 * 5. Warms the question bank in the background after sign-in. */
(function(){
'use strict';
const lib=n=>window.skhLib?window.skhLib(n):Promise.resolve();

/* 1. writes -> question bank cache is refreshed on next open */
try{
  const orig=sb.from.bind(sb);
  sb.from=function(table){
    const b=orig(table);
    if(/^school_question_bank_/.test(String(table))){
      ['insert','update','delete','upsert'].forEach(m=>{
        if(typeof b[m]==='function'){const f=b[m].bind(b);b[m]=function(){try{qbMarkDirty()}catch(_){}return f.apply(null,arguments)}}
      });
    }
    return b;
  };
}catch(e){console.warn('dashboard-speed: write tracking not installed',e)}

/* 3. loading bar */
const bar=document.createElement('div');
bar.id='skhBusyBar';bar.setAttribute('role','status');
bar.style.cssText='position:fixed;top:0;left:0;right:0;z-index:2147483000;display:none;background:#1d4ed8;color:#fff;font:600 14px Arial,sans-serif;padding:9px 14px;text-align:center;box-shadow:0 2px 10px #0003';
bar.innerHTML='<span id="skhBusyText">Loading…</span><div style="position:absolute;left:0;bottom:0;height:3px;width:30%;background:#93c5fd;animation:skhBusySlide 1.1s linear infinite"></div>';
const st=document.createElement('style');
st.textContent='@keyframes skhBusySlide{0%{left:-30%}100%{left:100%}}body.skh-busy,body.skh-busy button{cursor:progress!important}body.skh-block #app{opacity:.55;transition:opacity .15s;pointer-events:none}button:active:not(:disabled){transform:scale(.97);filter:brightness(.92)}';
document.head.appendChild(st);document.body.appendChild(bar);
let busy=false,busyName='',timer=0,lastUser=0;
function on(msg,block,name){
  busy=true;busyName=name||'';bar.style.display='block';document.getElementById('skhBusyText').textContent=msg||'Loading…';
  document.body.classList.add('skh-busy');if(block)document.body.classList.add('skh-block');
  clearTimeout(timer);timer=setTimeout(off,45000);
}
function off(){busy=false;busyName='';bar.style.display='none';document.body.classList.remove('skh-busy','skh-block');clearTimeout(timer)}
window.skhBusy={on:(m)=>on(m,false),off};
const app=document.getElementById('app');
if(app)new MutationObserver(()=>{if(busy)off()}).observe(app,{childList:true});
window.addEventListener('unhandledrejection',()=>{if(busy)off()});
['click','keydown','change'].forEach(ev=>document.addEventListener(ev,()=>{lastUser=Date.now()},true));

// any click that ends up waiting on the network (save, delete, load ...) gets the thin bar after 0.25 s
let inflight=0,showT=0,hideT=0;
const _fetch=window.fetch;
if(typeof _fetch==='function')window.fetch=function(){
  inflight++;clearTimeout(hideT);
  if(!busy&&!showT&&Date.now()-lastUser<3000)showT=setTimeout(()=>{showT=0;if(inflight>0&&!busy)on('Working…',false,'#net')},250);
  const p=_fetch.apply(this,arguments);
  const done=()=>{inflight=Math.max(0,inflight-1);if(!inflight){clearTimeout(showT);showT=0;hideT=setTimeout(()=>{if(busyName==='#net')off()},250)}};
  p.then(done,done);return p;
};

/* 6. Previous-knowledge Test module (73 KB) is fetched the first time it is opened */
(function(){
  let loading=null;
  const stub=function(){
    const args=arguments;
    if(!loading)loading=new Promise((ok,no)=>{
      const sc=document.createElement('script');sc.src='school-previous-knowledge.js?v=15';
      sc.onload=ok;sc.onerror=()=>{loading=null;no(new Error('Could not load the Previous-knowledge Test. Check your internet connection and try again.'))};
      document.head.appendChild(sc);
    });
    return loading.then(()=>{
      const real=window.pkHub;                       // the module has now replaced this stub
      if(real===stub)throw new Error('Previous-knowledge Test did not load.');
      guard('pkHub','Opening Previous-knowledge Test…',['xlsx']); // keep the loading bar for the next opens
      return real.apply(this,args);
    });
  };
  window.pkHub=stub;
})();

/* screen openers: bar at once, repeat clicks ignored, wait for dashboard data, warm the library the screen needs */
const SCREENS=[
 ['questionBankHome','Opening Question Bank…',['xlsx']],['generateBankPaper','Opening Generate Paper…',['xlsx']],['classTestHome','Opening Class Test…',[]],['modelSetsHome','Opening Model Sets…',[]],
 ['qbChapterManager','Opening Chapters…',['xlsx']],['qbBulkUpload','Opening Bulk Upload…',['xlsx']],['bulkQuestionUpload','Opening Bulk Questions Upload…',['xlsx']],
 ['qbEditor','Opening question editor…',['mathlive']],
 ['newAssessment','Opening New Assessment…',['xlsx']],['manageSchoolAssessments','Opening Assessments…',[]],['manageSchoolSubjects','Opening Subjects…',[]],
 ['bpGenerate','Opening Paper by Blueprint…',['xlsx']],['spHub','Opening Performance…',['xlsx']],['pkHub','Opening Previous-knowledge Test…',['xlsx']],
 ['discussionPdfBuilder','Opening Discussion PDF…',[]],['addStudent','Opening…',[]],['bulkImport','Opening Bulk Students…',['xlsx']],
 ['manageStudents','Opening Students…',['xlsx']],['manageClasses','Opening Classes…',[]],['manageGroups','Opening Sub-divisions…',[]]
];
const NEEDS_STUDENTS=new Set(['addStudent','bulkImport','manageStudents','manageClasses','manageGroups','newAssessment']);
function guard(name,msg,libs){
  const f=window[name];if(typeof f!=='function'||f.__skhGuard)return;
  const g=function(){
    if(busy&&busyName===name)return;                 // same screen is already opening: ignore the repeat click
    const self=this,args=arguments;
    on(msg,true,name);
    const ready=NEEDS_STUDENTS.has(name)?window.__dashReady:window.__baseReady;
    const run=()=>{
      let r;try{r=f.apply(self,args)}catch(e){off();throw e}
      if(r&&typeof r.then==='function')r.then(()=>{},()=>{}).then(()=>setTimeout(()=>{if(busy&&busyName===name)off()},0));
      if(libs&&libs.length)setTimeout(()=>{(window.requestIdleCallback||setTimeout)(()=>libs.forEach(lib))},400);
      return r;
    };
    // the dashboard data loads while the home screen is already on screen: lists first, students (slower) second
    return (ready&&typeof ready.then==='function')?ready.then(run):run();
  };
  g.__skhGuard=true;window[name]=g;
}
SCREENS.forEach(a=>guard(a[0],a[1],a[2]));

/* 2. features that need a library right now: wait for it (it is no longer preloaded) */
function needs(name,libs,msg){
  const f=window[name];if(typeof f!=='function'||f.__skhNeeds)return;
  const g=async function(){
    const self=this,args=arguments;
    const missing=libs.some(l=>{const G={xlsx:'XLSX',mathlive:'MathfieldElement'}[l];return G&&!window[G]});
    if(missing){on(msg||'Loading…',false,'#lib');try{await Promise.all(libs.map(lib))}finally{if(busyName==='#lib')off()}}
    return f.apply(self,args);
  };
  g.__skhNeeds=true;window[name]=g;
}
['readBulk','readBulkAssessmentExcel','readBulkAssessmentKey','qbDownloadExistingChapters','qbReadChapterExcel','qbReadBulkExcel','gpDownloadChapterRangeTemplate','gpReadChapterRangeExcel']
  .forEach(n=>needs(n,['xlsx'],'Loading Excel tools…'));
needs('qbOpenMathEditor',['mathlive'],'Loading equation editor…');

/* 5. warm the question bank after sign-in */
let tries=0;
const warm=setInterval(()=>{
  tries++;
  try{
    if(typeof teacher!=='undefined'&&teacher&&teacher.id&&!dashLoading){
      clearInterval(warm);
      setTimeout(()=>{try{loadQuestionBank(true).catch(()=>{})}catch(_){}},300);
    }
  }catch(_){}
  if(tries>80)clearInterval(warm);
},500);
})();
