/* Swarup Sir's Knowledge Hub — School Course: Generate Question Paper -> "Class Test" tab.
 * A short test (a few Short / Long questions from one or a few topics) printed two papers to an A4
 * landscape sheet, both sides, with narrow margins and a two-line heading.
 * Loaded by teacher-dashboard.html. Uses the School Question Bank globals (qbQuestions, qbChapters, qbBlocks ...).
 * No database change needed; a Class Test is not saved to "Previously Generated Question Papers". */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>qbEsc(String(s==null?'':s));
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const MM=96/25.4;            // CSS pixels per millimetre
const PAGE_W=297,PAGE_H=209; // A4 landscape (1 mm less in height so that a sheet never spills onto a 2nd page)
const MARGIN=6;              // mm, all four sides of each paper
const ct={topics:new Set(),items:[],token:0};

/* ---------- tab bar shared with the Full Paper screen ---------- */
window.gpTabsHtml=function(active){
  return `<div class="tabs"><button class="${active==='full'?'active':'secondary'}" onclick="generateBankPaper()">📄 Full Paper</button><button class="${active==='class'?'active':'secondary'}" onclick="classTestHome()">📝 Class Test</button></div>`;
};

/* ---------- styles (screen measuring + print) ---------- */
function ensureStyle(){
  if($('ctStyle'))return;
  const s=document.createElement('style');s.id='ctStyle';
  s.textContent=`
.ct-sheet{width:${PAGE_W}mm;height:${PAGE_H}mm;display:flex;overflow:hidden;background:#fff;break-after:page;page-break-after:always}
.ct-sheet:last-child{break-after:auto;page-break-after:auto}
.ct-half{flex:0 0 ${PAGE_W/2}mm;width:${PAGE_W/2}mm;height:${PAGE_H}mm;box-sizing:border-box;padding:${MARGIN}mm;display:flex;flex-direction:column;overflow:hidden;font-family:Georgia,"Times New Roman","Noto Sans Assamese","Nirmala UI",serif;color:#111;line-height:1.3}
.ct-half+.ct-half{border-left:1px dashed #666}
.ct-h1{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-weight:700;font-size:1.08em}
.ct-h2{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:.84em;border-bottom:1.5px solid #111;padding:1px 0 3px;margin-bottom:4px}
.ct-h2 .ct-topics{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ct-h2 .ct-blank{white-space:nowrap}
.ct-body{flex:1;min-height:0;overflow:hidden}
.ct-sec{font-size:.82em;font-weight:700;letter-spacing:.04em;text-transform:uppercase;border-bottom:1px solid #111;margin:2px 0 4px;padding-bottom:1px}
.ct-item{padding-bottom:6px}
.ct-q{display:grid;grid-template-columns:1.8em minmax(0,1fr) 2.6em;gap:3px}
.ct-n{font-weight:700}
.ct-m{text-align:right;font-weight:700;white-space:nowrap}
.ct-t{overflow-wrap:anywhere}
.ct-t mjx-container{max-width:100%}
.ct-img{display:block;margin:3px 0;max-width:100%;max-height:4.2cm;width:auto;height:auto;object-fit:contain}
.ct-f{display:flex;justify-content:space-between;font-size:.74em;color:#444;padding-top:2px;min-height:1.2em}
#ctMeasure{position:absolute;left:-99999px;top:0;visibility:hidden}
#ctMeasure .ct-half{height:auto;overflow:visible}
#ctMeasure .ct-body{overflow:visible;flex:none}
`;
  document.head.appendChild(s);
}

/* ---------- chapters / topics ---------- */
const subjectId=()=>$('ctSubject')?.value||'';
function roots(){const sid=subjectId();return qbChapters.filter(c=>!c.parent_chapter_id&&(!sid||!c.subject_id||String(c.subject_id)===String(sid))).sort((a,b)=>qbChapterCode(a).localeCompare(qbChapterCode(b),undefined,{numeric:true}))}
function chapterById(id){return qbChapters.find(c=>String(c.id)===String(id))}
function topicScope(id){const c=chapterById(id);if(!c)return new Set();return c.parent_chapter_id?new Set([c.id]):qbDescendantIds(c.id)}
function allowedIds(){if(!ct.topics.size)return null;const a=new Set();ct.topics.forEach(id=>topicScope(id).forEach(x=>a.add(x)));return a}
function topicOfQuestion(q){for(const id of ct.topics){if(topicScope(id).has(q.chapter_id))return id}return null}
function renderTopics(){
  const box=$('ctTopicList');if(!box)return;
  const kids=new Map();qbChapters.filter(c=>c.parent_chapter_id).forEach(c=>{if(!kids.has(c.parent_chapter_id))kids.set(c.parent_chapter_id,[]);kids.get(c.parent_chapter_id).push(c)});
  const add=(c,d)=>{const ks=(kids.get(c.id)||[]).sort((a,b)=>qbChapterCode(a).localeCompare(qbChapterCode(b),undefined,{numeric:true}));
    return `<label style="display:flex;align-items:flex-start;gap:8px;margin:4px 0;padding:7px 9px;border:1px solid #e2e8f0;border-radius:8px;background:${d?'#fafcff':'#fff'};margin-left:${d*22}px;cursor:pointer"><input type="checkbox" style="width:auto;margin-top:3px" ${ct.topics.has(c.id)?'checked':''} onchange="ctToggleTopic(${JSON.stringify(String(c.id)).replace(/"/g,'&quot;')},this.checked)"><span><b>${E(qbChapterCode(c))}. ${E(c.chapter_name)}</b><span class="small muted">${c.parent_chapter_id?'':' — includes its subchapters'}</span></span></label>${ks.map(x=>add(x,d+1)).join('')}`};
  const rs=roots();
  box.innerHTML=rs.length?rs.map(c=>add(c,0)).join(''):'<div class="muted">No chapters found for this subject.</div>';
  const sum=$('ctTopicSummary');if(sum)sum.textContent=ct.topics.size?`${ct.topics.size} topic(s) selected.`:'Select one or a few topics.';
}
window.ctToggleTopic=function(id,on){
  const c=chapterById(id);if(!c)return;
  if(on)ct.topics.add(c.id);else{ct.topics.delete(c.id);if(!c.parent_chapter_id)qbDescendantIds(c.id).forEach(x=>ct.topics.delete(x))}
  renderTopics();ctRefreshCounts();
};
window.ctSubjectChanged=function(){ct.topics=new Set();ct.items=[];renderTopics();ctRefreshCounts();ctRenderResult()};

/* ---------- picking questions ---------- */
function eligible(type){
  const sid=subjectId(),lang=$('ctLang')?.value||'EN',src=$('ctSource')?.value||'',allowed=allowedIds();
  if(!allowed)return [];
  return qbQuestions.filter(q=>qbTypeKey(q.question_type)===type&&(!sid||!q.subject_id||String(q.subject_id)===String(sid))&&qbLanguageAvailable(q,lang)&&gpSourceMatches(q,src)&&allowed.has(q.chapter_id));
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function dupKeys(q){const k=[];try{const v=gpVariationKey(q);if(v)k.push('v:'+v)}catch(_){}try{const d=gpAutoDupKey(q);if(d)k.push('d:'+d)}catch(_){}return k}
// pick n questions of a type, spread across the chosen topics, at most one per variation group / duplicate
function pick(type,n,taken){
  const pool=shuffle(eligible(type).filter(q=>!taken.items.has(q.id)));
  const buckets=new Map();ct.topics.forEach(id=>buckets.set(id,[]));
  pool.forEach(q=>{const t=topicOfQuestion(q);if(t!=null)buckets.get(t).push(q)});
  const out=[],lists=[...buckets.values()];
  let guard=0;
  while(out.length<n&&lists.some(l=>l.length)&&guard++<5000){
    for(const l of lists){
      if(out.length>=n)break;
      while(l.length){
        const q=l.shift(),ks=dupKeys(q);
        if(ks.some(k=>taken.keys.has(k)))continue;
        ks.forEach(k=>taken.keys.add(k));taken.items.add(q.id);out.push(q);break;
      }
    }
  }
  return out;
}
function takenFrom(items){const t={items:new Set(items.map(q=>q.id)),keys:new Set()};items.forEach(q=>dupKeys(q).forEach(k=>t.keys.add(k)));return t}
function ctRefreshCounts(){
  const el=$('ctAvail');if(!el)return;
  if(!ct.topics.size){el.textContent='';return}
  const s=eligible('Short').length,l=eligible('Long').length;
  el.innerHTML=`Available in the question bank for these choices: <b>${s}</b> Short · <b>${l}</b> Long.`;
}

/* ---------- screen ---------- */
window.ctRefreshCounts=ctRefreshCounts;
window.classTestHome=async function(){
  try{await loadQuestionBank()}catch(e){say(e.message||e)}
  if(!qbQuestions.length)return say('Add questions to the Question Bank first.');
  ensureStyle();
  ct.topics=new Set();ct.items=[];
  const mathId=schoolSubjects.find(x=>x.name==='Mathematics')?.id||'';
  $('app').innerHTML=`${header('📄 Generate Question Paper')}${gpTabsHtml('class')}
  <div class="card"><h3 style="margin-top:0">Class Test</h3><p class="small muted">A short test of a few Short / Long questions from one or a few topics. Prints <b>two papers on one A4 landscape sheet</b>, both sides, with narrow margins and a two-line heading.</p>
   <div class="grid">
    <div><label>Test Title</label><input id="ctTitle" value="Class Test"></div>
    <div><label>Class</label><input id="ctClass" placeholder="e.g. X"></div>
    <div><label>Subject</label><select id="ctSubject" onchange="ctSubjectChanged()">${schoolSubjectOptions(mathId)}</select></div>
    <div><label>Medium</label><select id="ctLang" onchange="ctRefreshCounts()"><option value="EN">English Medium</option><option value="AS">Assamese Medium</option><option value="BOTH">Both (English + Assamese)</option></select></div>
    <div><label>Question Source</label><select id="ctSource" onchange="ctRefreshCounts()">${gpSourceOptions()}</select></div>
    <div><label>Time (optional)</label><input id="ctTime" placeholder="e.g. 30 min"></div>
   </div></div>
  <div class="card"><h3 style="margin-top:0">Topics</h3><div id="ctTopicSummary" class="small muted" style="margin-bottom:6px"></div><div id="ctTopicList" style="max-height:300px;overflow:auto;padding:2px"></div></div>
  <div class="card"><h3 style="margin-top:0">Questions</h3>
   <div class="grid">
    <div><label>Short answer questions</label><input id="ctShort" type="number" min="0" max="30" value="5"></div>
    <div><label>Long answer questions</label><input id="ctLong" type="number" min="0" max="20" value="2"></div>
   </div>
   <div id="ctAvail" class="small muted" style="margin-top:8px"></div>
   <div class="actions" style="margin-top:12px"><button onclick="ctGenerate()">⚙ Generate Test</button></div>
  </div>
  <div id="ctResult"></div>`;
  renderTopics();ctRefreshCounts();
};

window.ctGenerate=function(){
  if(!ct.topics.size)return say('Select at least one topic.');
  const ns=Math.max(0,parseInt($('ctShort').value,10)||0),nl=Math.max(0,parseInt($('ctLong').value,10)||0);
  if(ns+nl===0)return say('Enter how many Short and Long questions you want.');
  const taken={items:new Set(),keys:new Set()};
  const sh=pick('Short',ns,taken),lg=pick('Long',nl,taken);
  ct.items=sh.concat(lg);
  ct.msg=[];
  if(sh.length<ns)ct.msg.push(`Only ${sh.length} Short question(s) available (asked ${ns}).`);
  if(lg.length<nl)ct.msg.push(`Only ${lg.length} Long question(s) available (asked ${nl}).`);
  if(!ct.items.length){ct.msg.push('No questions found for these topics, medium and source.')}
  const ti=$('ctTime');if(ti&&!ti.value.trim()){const m=ct.items.reduce((a,q)=>a+Number(q.marks||0),0);if(m)ti.value=Math.max(10,Math.round(m*1.5))+' min'}
  ctRenderResult();
};
window.ctSwap=function(i){
  const q=ct.items[i];if(!q)return;
  const type=qbTypeKey(q.question_type),others=ct.items.filter((_,k)=>k!==i);
  const t=takenFrom(others);
  const cand=shuffle(eligible(type).filter(x=>x.id!==q.id&&!t.items.has(x.id)&&!dupKeys(x).some(k=>t.keys.has(k))));
  if(!cand.length)return say('No other question is available to swap in.');
  ct.items[i]=cand[0];ct.msg=[];ctRenderResult();
};
window.ctRemove=function(i){ct.items.splice(i,1);ct.msg=[];ctRenderResult()};
window.ctShuffleOrder=function(){
  const by=t=>shuffle(ct.items.filter(q=>qbTypeKey(q.question_type)===t));
  ct.items=by('Short').concat(by('Long'));ctRenderResult();
};

function totalMarks(items){return items.reduce((a,q)=>a+Number(q.marks||0),0)}
function sizePt(){return Number($('ctSize')?.value||10.5)}
async function ctRenderResult(){
  const box=$('ctResult');if(!box)return;
  if(!ct.items.length){box.innerHTML=(ct.msg&&ct.msg.length)?`<div class="card"><div class="notice">${ct.msg.map(E).join('<br>')}</div></div>`:'';return}
  const lang=$('ctLang').value;
  const rows=ct.items.map((q,i)=>{
    const ch=chapterById(q.chapter_id);
    const text=lang==='AS'?(q.question_text_as||q.question_text_en||''):(q.question_text_en||q.question_text_as||'');
    return `<tr><td style="width:34px"><b>${i+1}</b></td><td class="qb-math-cell">${qbMathHtml(String(text).slice(0,260))}${q.has_images?' 🖼️':''}</td><td style="white-space:nowrap"><span class="tag">${E(qbTypeKey(q.question_type))} · ${Number(q.marks||0)}</span></td><td class="small muted" style="white-space:nowrap">${E(qbChapterCode(ch))}</td><td style="white-space:nowrap"><button class="secondary" title="Swap for another question" onclick="ctSwap(${i})">🔄</button> <button class="secondary" title="Remove" onclick="ctRemove(${i})">✕</button></td></tr>`;
  }).join('');
  box.innerHTML=`<div class="card"><div class="actions" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Questions picked — ${ct.items.length} questions, ${totalMarks(ct.items)} marks</h3><div class="actions"><button class="secondary" onclick="ctShuffleOrder()">🔀 Shuffle order</button></div></div>
   ${(ct.msg&&ct.msg.length)?`<div class="notice" style="margin-top:10px">${ct.msg.map(E).join('<br>')}</div>`:''}
   <div id="ctFit" class="small" style="margin:10px 0"><span class="muted">Checking how it fits on the sheet…</span></div>
   <div style="overflow:auto"><table><tbody>${rows}</tbody></table></div></div>
  <div class="card"><h3 style="margin-top:0">Print</h3>
   <div class="grid">
    <div><label>Two papers on each sheet</label><select id="ctCopies" onchange="ctRenderResult()"><option value="same">Same test twice</option><option value="ab">Set A + Set B (question order differs)</option></select></div>
    <div><label>Text size</label><select id="ctSize" onchange="ctRenderResult()"><option value="10.5">Normal (10.5 pt)</option><option value="9.5">Small (9.5 pt)</option><option value="11.5">Large (11.5 pt)</option></select></div>
   </div>
   <div class="small muted" style="margin:10px 0">Prints on <b>A4 landscape</b>. Cut the sheet on the dashed line to get two papers. In the print dialog choose <b>Two-sided → flip on the short edge</b>, <b>Margins: None</b>, <b>Scale: 100%</b>.</div>
   <div class="actions"><button onclick="ctPrint()">🖨 Print / Save as PDF</button></div></div>`;
  // keep the chosen print options after re-render
  const cp=$('ctCopies');if(cp&&ct.copies)cp.value=ct.copies;const sz=$('ctSize');if(sz&&ct.size)sz.value=ct.size;
  if(cp)cp.onchange=()=>{ct.copies=cp.value;ctRenderResult()};if(sz)sz.onchange=()=>{ct.size=sz.value;ctRenderResult()};
  try{await qbTypeset(box)}catch(_){}
  const my=++ct.token;
  try{
    const lay=await layoutPaper(ct.items);
    if(my!==ct.token)return;
    const fit=$('ctFit');if(!fit)return;
    if(lay.overflow)fit.innerHTML='<span style="color:#b42318;font-weight:700">Too long for one sheet (front and back).</span> <span class="muted">Remove a question, or choose Small text.</span>';
    else if(lay.pages[1].length)fit.innerHTML='<span style="color:#1d4ed8;font-weight:700">Uses the front and the back side.</span> <span class="muted">Page 1 holds questions 1–'+lay.pages[0].length+'.</span>';
    else fit.innerHTML='<span style="color:#166534;font-weight:700">Fits on the front side only.</span> <span class="muted">Print one-sided, or the back stays blank.</span>';
  }catch(e){const fit=$('ctFit');if(fit)fit.innerHTML='<span class="muted">Could not measure the layout: '+E(e.message||e)+'</span>'}
}
window.ctRenderResult=ctRenderResult;

/* ---------- paper markup ---------- */
function paperText(q,lang){
  const bs=(qbBlocks||[]).filter(b=>b.question_id===q.id).sort((a,b)=>Number(a.block_order||0)-Number(b.block_order||0));
  const m=v=>qbMathHtml(String(v??''));
  let html;
  const en=q.question_text_en||'',as=q.question_text_as||'';
  if(lang==='AS')html=m(as||en);
  else if(lang==='BOTH')html=(en&&as)?(qbSameBilingualText(en,as)?m(en):m(en)+'<br>'+m(as)):m(en||as);
  else html=m(en||as);
  if(!html){html=bs.filter(b=>b.block_type==='TEXT').map(b=>lang==='AS'?m(b.text_as||b.text_en):m(b.text_en||b.text_as)).filter(Boolean).join('<br>')}
  const imgs=qbPickPaperImages(bs,lang);
  return html+imgs.map(b=>`<img class="ct-img" src="${E(b.image_url)}" alt="${E(b.alt_text||'')}">`).join('');
}
function itemHtml(q,num,secLabel,lang){
  return `<div class="ct-item">${secLabel?`<div class="ct-sec">${E(secLabel)}</div>`:''}<div class="ct-q"><div class="ct-n">${num}.</div><div class="ct-t">${paperText(q,lang)}</div><div class="ct-m">[${Number(q.marks||0)}]</div></div></div>`;
}
function itemsHtml(items,lang){
  let prev='';
  return items.map((q,i)=>{
    const t=qbTypeKey(q.question_type),lab=t!==prev?(t==='Long'?'Long answer questions':'Short answer questions'):'';prev=t;
    return itemHtml(q,i+1,lab,lang);
  });
}
function headerMeta(){
  const subj=schoolSubjectName(subjectId())||'';
  const cls=($('ctClass')?.value||'').trim();
  const title=($('ctTitle')?.value||'Class Test').trim()||'Class Test';
  const time=($('ctTime')?.value||'').trim();
  const topics=[...ct.topics].map(id=>chapterById(id)).filter(Boolean).sort((a,b)=>qbChapterCode(a).localeCompare(qbChapterCode(b),undefined,{numeric:true})).map(c=>c.chapter_name).join('; ');
  return {subj,cls,title,time,topics};
}
function headerHtml(first,marks,meta){
  const left=[meta.title,meta.cls?'Class '+meta.cls:'',meta.subj].filter(Boolean).join(' · ');
  const right=`FM ${marks}${meta.time?' · '+meta.time:''}`;
  const blanks='Name: ______________________ Roll: _____ Date: ________';
  if(first)return `<div class="ct-h1"><span>${E(left)}</span><span style="white-space:nowrap">${E(right)}</span></div><div class="ct-h2"><span class="ct-topics">${E(meta.topics)}</span><span class="ct-blank">${blanks}</span></div>`;
  return `<div class="ct-h2" style="margin-bottom:5px"><span class="ct-topics"><b>${E(left)}</b> (contd.)</span><span class="ct-blank">Name: ____________________ Roll: ____</span></div>`;
}

/* ---------- layout: which questions go on the front, which on the back ---------- */
async function layoutPaper(items){
  ensureStyle();
  const lang=$('ctLang').value,meta=headerMeta(),marks=totalMarks(items),pt=sizePt();
  const parts=itemsHtml(items,lang);
  const old=$('ctMeasure');if(old)old.remove();
  const m=document.createElement('div');m.id='ctMeasure';
  m.innerHTML=`<div class="ct-half" style="font-size:${pt}pt"><div id="ctMh1">${headerHtml(true,marks,meta)}</div><div class="ct-body" id="ctMb">${parts.join('')}</div><div class="ct-f" id="ctMf"><span>Page 1 of 2</span><span></span></div></div><div class="ct-half" style="font-size:${pt}pt"><div id="ctMh2">${headerHtml(false,marks,meta)}</div><div class="ct-f"><span></span></div></div>`;
  document.body.appendChild(m);
  try{
    await qbTypeset(m);
    const imgs=[...m.querySelectorAll('img')].filter(im=>!(im.complete&&im.naturalWidth>0));
    if(imgs.length)await Promise.all(imgs.map(im=>new Promise(r=>{im.addEventListener('load',r,{once:true});im.addEventListener('error',r,{once:true});setTimeout(r,6000)})));
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const inner=(PAGE_H-2*MARGIN)*MM;
    const h1=$('ctMh1').offsetHeight,h2=$('ctMh2').offsetHeight,f=$('ctMf').offsetHeight;
    const safety=2.5*MM;
    const caps=[inner-h1-f-safety,inner-h2-f-safety];
    const hs=[...$('ctMb').children].map(el=>el.offsetHeight);
    const pages=[[],[]];let cur=0,acc=0,overflow=false;
    hs.forEach((h,i)=>{
      if(acc+h>caps[cur]&&acc>0&&cur<1){cur=1;acc=0}
      if(acc+h>caps[cur])overflow=true;
      pages[cur].push(i);acc+=h;
    });
    return {pages,overflow,parts};
  }finally{m.remove()}
}

function halfHtml(partsAll,idx,pageNo,totalPages,marks,meta,pt){
  if(!idx)return `<div class="ct-half" style="font-size:${pt}pt"></div>`;
  const body=idx.map(i=>partsAll[i]).join('');
  return `<div class="ct-half" style="font-size:${pt}pt">${headerHtml(pageNo===1,marks,meta)}<div class="ct-body">${body}</div><div class="ct-f"><span>${totalPages>1?`Page ${pageNo} of ${totalPages}`:''}</span><span></span></div></div>`;
}

window.ctPrint=async function(){
  try{
    if(!ct.items.length)return say('Generate the test first.');
    const lang=$('ctLang').value,meta=headerMeta(),pt=sizePt(),mode=$('ctCopies')?.value||'same';
    const A=ct.items.slice();
    let B=A;
    if(mode==='ab'){const by=t=>shuffle(A.filter(q=>qbTypeKey(q.question_type)===t));B=by('Short').concat(by('Long'))}
    const marks=totalMarks(A);
    const la=await layoutPaper(A),lb=mode==='ab'?await layoutPaper(B):la;
    if(la.overflow||lb.overflow)return say('The test is too long for one sheet (front and back). Remove a question or choose Small text.');
    const pa=la.parts,pb=lb.parts;
    const totA=la.pages[1].length?2:1,totB=lb.pages[1].length?2:1;
    const front=`<div class="ct-sheet">${halfHtml(pa,la.pages[0],1,totA,marks,meta,pt)}${halfHtml(pb,lb.pages[0],1,totB,marks,meta,pt)}</div>`;
    const hasBack=la.pages[1].length||lb.pages[1].length;
    // Back of the sheet is mirrored for "flip on the short edge": paper 2's back is on the left, paper 1's on the right.
    const back=hasBack?`<div class="ct-sheet">${halfHtml(pb,lb.pages[1].length?lb.pages[1]:null,2,totB,marks,meta,pt)}${halfHtml(pa,la.pages[1].length?la.pages[1]:null,2,totA,marks,meta,pt)}</div>`:'';
    const css=`@page{size:A4 landscape;margin:0;@bottom-center{content:none}}
@media screen{#qbPrintStage{width:auto!important;max-width:none!important;overflow:auto}#qbPrintStage .ct-sheet{margin:0 auto 14px;box-shadow:0 0 0 1px #999}}
@media print{#qbPrintStage{width:${PAGE_W}mm!important}#qbPrintStage .ct-sheet{margin:0!important;box-shadow:none!important}}`;
    await qbOpenPrintWindow(meta.title||'Class Test',front+back,css);
  }catch(e){say('Could not prepare the Class Test: '+(e.message||e))}
};
})();
