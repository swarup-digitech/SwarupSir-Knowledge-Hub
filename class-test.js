/* Swarup Sir's Knowledge Hub — School Course: Generate Question Paper -> "Class Test" tab.
 * A short test (a few Short / Long questions from one or a few topics) printed two papers to an A4
 * landscape sheet, both sides, with narrow margins and a two-line heading.
 * Loaded by teacher-dashboard.html. Uses the School Question Bank globals (qbQuestions, qbChapters, qbBlocks ...).
 * V2: a Class Test may also contain MCQs. Every Class Test is saved to "Previously Generated Question Papers"
 * (table school_generated_question_papers, paper_config.classTest) so that OMR results can be uploaded and the
 * Discussion PDF made exactly as for a full paper. MCQ tests have Sets A-D (MCQ order differs, keys saved).
 * No database change needed. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>qbEsc(String(s==null?'':s));
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const MM=96/25.4;            // CSS pixels per millimetre
const PAGE_W=297,PAGE_H=209; // A4 landscape (1 mm less in height so that a sheet never spills onto a 2nd page)
const MARGIN=6;              // mm, all four sides of each paper
const FOOT='© Swarup Sir. Ph: 98643-90279';
const ct={topics:new Set(),items:[],token:0,mode:'auto',sel:[],historyId:null,snap:null,sig:'',saveT:0,saveMsg:''};
const HT='school_generated_question_papers';

/* ---------- tab bar shared with the Full Paper screen ---------- */
window.gpTabsHtml=function(active){
  return `<div class="tabs"><button class="${active==='full'?'active':'secondary'}" onclick="generateBankPaper()">📄 Full Paper</button><button class="${active==='class'?'active':'secondary'}" onclick="classTestHome()">📝 Class Test</button>${window.modelSetsHome?`<button class="${active==='model'?'active':'secondary'}" onclick="modelSetsHome()">🎯 Model Sets</button>`:''}</div>`;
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
.ct-brand{text-align:center;font-weight:700;font-size:1.16em;letter-spacing:.1em;margin-bottom:.25em;white-space:nowrap}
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
.ct-opts{display:grid;grid-template-columns:1fr 1fr;gap:1px 12px;margin-top:2px;font-size:.96em}
.ct-opt{overflow-wrap:anywhere}
.ct-f{display:flex;justify-content:space-between;font-size:.74em;color:#444;padding-top:2px;min-height:1.2em}
#ctMeasure{position:absolute;left:-99999px;top:0;visibility:hidden}
.ct-ch{display:grid;grid-template-columns:230px minmax(0,1fr) 310px;gap:14px;align-items:start;margin-top:12px}
@media(max-width:1150px){.ct-ch{grid-template-columns:1fr}}
.ct-fl,.ct-tr{border:1px solid #dbe3ee;border-radius:12px;padding:12px;background:#fff;position:sticky;top:8px}
@media(max-width:1150px){.ct-fl,.ct-tr{position:static}}
.ct-fh{font-size:12px;font-weight:700;color:#64748b;margin:12px 0 6px}
.ct-chip{display:flex;justify-content:space-between;width:100%;margin:0 0 6px;padding:9px 11px;border:1px solid #ccd5e2;border-radius:8px;background:#fff;color:#172033;font-size:14px;text-align:left}
.ct-chip.on{background:#eaf1ff;border-color:#2563eb;color:#1d4ed8;font-weight:700}
.ct-pq{display:flex;gap:11px;align-items:flex-start;border:1px solid #dbe3ee;border-radius:10px;padding:11px 12px;margin-bottom:8px;background:#fff;cursor:pointer}
.ct-pq:hover{border-color:#93c5fd}
.ct-pq.on{border-color:#2563eb;background:#f3f7ff}
.ct-pq.blocked{opacity:.55}
.ct-box{flex:0 0 22px;width:22px;height:22px;margin-top:1px;border:2px solid #8a97ab;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;background:#fff}
.ct-pq.on .ct-box{background:#2563eb;border-color:#2563eb}
.ct-pb{flex:1;min-width:0}
.ct-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:7px;font-size:12px}
.ct-sim{display:none;color:#b45309;font-weight:700}
.ct-pq.blocked .ct-sim{display:inline}
.ct-lv{padding:3px 8px;border-radius:6px;font-weight:700;background:#eef2f7;color:#334155}
.ct-lv-Knowledge{background:#e4ebfa;color:#2b4fb8}.ct-lv-Understanding{background:#e2f3ea;color:#1b6b3f}.ct-lv-Application{background:#fff0d6;color:#8a5300}.ct-lv-HOTS{background:#fbe6e4;color:#b42318}
.ct-sl{display:flex;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid #eef2f7;font-size:13px}
.ct-sl .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ct-sl button{padding:4px 8px;background:#e8eef8;color:#172033;font-size:13px}
.ct-bar{height:8px;border-radius:4px;background:#e5eaf2;overflow:hidden;flex:1}.ct-bar i{display:block;height:100%}
.ct-cnt{flex:1;background:#eaf1ff;border-radius:10px;padding:8px 10px}.ct-cnt b{font-size:20px}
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
window.ctSubjectChanged=function(){ct.topics=new Set();ct.items=[];ct.sel=[];renderTopics();ctRefreshCounts();ctRenderResult()};

/* ---------- picking questions ---------- */
function eligible(type){
  const sid=subjectId(),lang=$('ctLang')?.value||'EN',src=$('ctSource')?.value||'',allowed=allowedIds();
  if(!allowed)return [];
  return qbQuestions.filter(q=>qbTypeKey(q.question_type)===type&&(!sid||!q.subject_id||String(q.subject_id)===String(sid))&&qbLanguageAvailable(q,lang)&&gpSourceMatches(q,src)&&allowed.has(q.chapter_id));
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function dupKeys(q){const k=[];try{const v=gpVariationKey(q);if(v)k.push('v:'+v)}catch(_){}try{const d=gpAutoDupKey(q);if(d)k.push('d:'+d)}catch(_){}return k}
// pick n questions of a type, spread across the chosen topics, at most one per variation group / duplicate
function pick(type,n,taken,pred){
  const pool=shuffle(eligible(type).filter(q=>!taken.items.has(q.id)&&(!pred||pred(q))));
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
  ctChooserSync();
  const el=$('ctAvail');if(!el)return;
  if(!ct.topics.size){el.textContent='';return}
  const m=eligible('MCQ').length,s=eligible('Short').length,l=eligible('Long').length;
  el.innerHTML=`Available in the question bank for these choices: <b>${m}</b> MCQ · <b>${s}</b> Short · <b>${l}</b> Long.`;
}

/* ---------- screen ---------- */
window.ctRefreshCounts=ctRefreshCounts;
window.classTestHome=async function(){
  try{await loadQuestionBank()}catch(e){say(e.message||e)}
  if(!qbQuestions.length)return say('Add questions to the Question Bank first.');
  ensureStyle();
  ct.topics=new Set();ct.items=[];ct.sel=[];ct.mode='auto';ct.historyId=null;ct.snap=null;ct.sig='';ct.saveMsg='';clearTimeout(ct.saveT);CH.types.clear();CH.levels.clear();CH.diffs.clear();CH.pyq=false;CH.tb=false;CH.year='';CH.q='';
  const mathId=schoolSubjects.find(x=>x.name==='Mathematics')?.id||'';
  $('app').innerHTML=`${header('📄 Generate Question Paper')}${gpTabsHtml('class')}
  <div class="card"><h3 style="margin-top:0">Class Test</h3><p class="small muted">A short test of a few MCQ / Short / Long questions from one or a few topics. Prints <b>two papers on one A4 landscape sheet</b>, both sides, with narrow margins and a two-line heading. Every test is <b>saved to Previous Papers</b>, where you can upload the OMR result and make the Discussion PDF. Tests with MCQs get Sets A–D.</p>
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
   <div class="tabs" style="margin-bottom:6px"><button type="button" id="ctModeAuto" class="active" onclick="ctSetMode('auto')">⚡ Auto-pick</button><button type="button" id="ctModeManual" class="secondary" onclick="ctSetMode('manual')">🎯 Choose myself</button></div>
   <p id="ctModeHint" class="small muted" style="margin:0 0 8px">The system picks random questions from the topics above, one per variation group.</p>
   <div class="grid">
    <div><label>MCQ questions (OMR)</label><input id="ctMcq" type="number" min="0" max="50" value="0" oninput="ctChGoal()"></div>
    <div><label>Short answer questions</label><input id="ctShort" type="number" min="0" max="30" value="5" oninput="ctChGoal()"></div>
    <div><label>Long answer questions</label><input id="ctLong" type="number" min="0" max="20" value="2" oninput="ctChGoal()"></div>
   </div>
   <div id="ctAvail" class="small muted" style="margin-top:8px"></div>
   <div id="ctAutoBox" class="actions" style="margin-top:12px"><button onclick="ctGenerate()">⚙ Generate Test</button></div>
   <div id="ctManualBox" style="display:none"></div>
  </div>
  <div id="ctResult"></div>
  <div class="card"><div class="actions" style="justify-content:space-between;align-items:center"><div><h3 style="margin:0">📚 Previously Generated Question Papers</h3><p class="small muted" style="margin:6px 0 0">Class Tests are saved here too. Open a Class Test to print it again, upload its OMR result, or make the Discussion PDF.</p></div><button class="secondary" onclick="loadPreviousSchoolGeneratedPapers()">🔄 Refresh</button></div><div id="previousSchoolGeneratedPapers" style="margin-top:12px"><div class="school-paper-history-empty muted">Loading previous papers…</div></div></div>`;
  renderTopics();ctRefreshCounts();
  try{loadPreviousSchoolGeneratedPapers()}catch(_){}
};

window.ctGenerate=function(){
  if(!ct.topics.size)return say('Select at least one topic.');
  const nm=Math.max(0,parseInt($('ctMcq').value,10)||0),ns=Math.max(0,parseInt($('ctShort').value,10)||0),nl=Math.max(0,parseInt($('ctLong').value,10)||0);
  if(nm+ns+nl===0)return say('Enter how many MCQ, Short and Long questions you want.');
  const taken={items:new Set(),keys:new Set()};
  const mc=pick('MCQ',nm,taken),sh=pick('Short',ns,taken),lg=pick('Long',nl,taken);
  ct.items=ordered(mc.concat(sh,lg));
  ct.historyId=null;ct.snap=null;ct.sig='';ct.saveMsg='';
  ct.msg=[];
  if(mc.length<nm)ct.msg.push(`Only ${mc.length} MCQ question(s) available (asked ${nm}).`);
  if(sh.length<ns)ct.msg.push(`Only ${sh.length} Short question(s) available (asked ${ns}).`);
  if(lg.length<nl)ct.msg.push(`Only ${lg.length} Long question(s) available (asked ${nl}).`);
  if(!ct.items.length){ct.msg.push('No questions found for these topics, medium and source.')}
  fillTime();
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
  // MCQs keep the standard paper order (Set A); only Short / Long are shuffled
  const by=t=>shuffle(ct.items.filter(q=>qbTypeKey(q.question_type)===t));
  ct.items=ordered(ct.items.filter(isMcqQ).concat(by('Short'),by('Long')));ctRenderResult();
};
const isMcqQ=q=>qbTypeKey(q.question_type)==='MCQ';
// MCQ first (in the standard paper order = Set A), then Short, then Long
function ordered(items){
  const mc=items.filter(isMcqQ),sh=items.filter(q=>qbTypeKey(q.question_type)==='Short'),lg=items.filter(q=>qbTypeKey(q.question_type)==='Long');
  const other=items.filter(q=>!isMcqQ(q)&&!['Short','Long'].includes(qbTypeKey(q.question_type)));
  const sorted=(mc.length>1&&typeof window.qbPaperSortQuestions==='function')?window.qbPaperSortQuestions(mc):mc;
  return sorted.concat(sh,lg,other);
}

/* ---------- Choose myself: pick the questions by hand, with filters ---------- */
const CH={types:new Set(),levels:new Set(),diffs:new Set(),pyq:false,tb:false,year:'',q:'',limit:60,searchT:0,fitT:0,fitTok:0};
let chById=new Map(),chPool=[];
const LEVELS=['Knowledge','Understanding','Application','HOTS'],DIFFS=['Easy','Medium','Hard'];
const LCOL={Knowledge:'#2b4fb8',Understanding:'#2e9560',Application:'#d98a12',HOTS:'#c93b2e'};
const isShort=q=>qbTypeKey(q.question_type)==='Short';
const qLang=q=>{const l=$('ctLang')?.value||'EN';return l==='AS'?(q.question_text_as||q.question_text_en||''):(q.question_text_en||q.question_text_as||'')};
const yearsOf=q=>String(q.pyq_year||'').split(/[,;\/\s]+/).filter(Boolean);
function chBuildPool(){
  const sid=subjectId(),lang=$('ctLang')?.value||'EN',src=$('ctSource')?.value||'',allowed=allowedIds();
  chPool=allowed?qbQuestions.filter(q=>{const t=qbTypeKey(q.question_type);return (t==='MCQ'||t==='Short'||t==='Long')&&(!sid||!q.subject_id||String(q.subject_id)===String(sid))&&qbLanguageAvailable(q,lang)&&gpSourceMatches(q,src)&&allowed.has(q.chapter_id)}):[];
  const code=new Map(chPool.map(q=>[q.id,qbChapterCode(chapterById(q.chapter_id))||'']));
  chPool.sort((a,b)=>String(code.get(a.id)).localeCompare(String(code.get(b.id)),undefined,{numeric:true})||(Number(a.marks||0)-Number(b.marks||0)));
  chById=new Map(chPool.map(q=>[String(q.id),q]));
}
function chMatches(q){
  if(CH.types.size&&!CH.types.has(qbTypeKey(q.question_type)))return false;
  if(CH.levels.size&&!CH.levels.has(q.cognitive_level))return false;
  if(CH.diffs.size&&!CH.diffs.has(q.difficulty||'Medium'))return false;
  const ys=yearsOf(q);
  if(CH.pyq&&!ys.length)return false;
  if(CH.tb&&!q.text_book)return false;
  if(CH.year&&!ys.includes(CH.year))return false;
  if(CH.q){const h=`${q.question_text_en||''} ${q.question_text_as||''} ${q.topic||''} ${q.variation_group||''}`.toLowerCase();if(!h.includes(CH.q))return false}
  return true;
}
const chShown=()=>chPool.filter(chMatches);
const chSelQs=()=>ct.sel.map(id=>chById.get(id)).filter(Boolean);
const chSelKeys=()=>{const k=new Set();chSelQs().forEach(q=>dupKeys(q).forEach(x=>k.add(x)));return k};
const chOrdered=()=>{const qs=chSelQs(),t=q=>qbTypeKey(q.question_type);return qs.filter(q=>t(q)==='MCQ').concat(qs.filter(isShort),qs.filter(q=>t(q)==='Long'))};

function chRenderFilters(){
  const box=$('ctFilters');if(!box)return;
  const cnt=fn=>chPool.filter(fn).length;
  const chip=(g,v,label,n,on)=>`<button type="button" class="ct-chip${on?' on':''}" data-f="${g}:${E(v)}"><span>${E(label)}</span><span>${n}</span></button>`;
  const years=[...new Set(chPool.flatMap(yearsOf))].sort().reverse();
  box.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><b>Filters</b><button type="button" class="secondary" data-f="reset" style="padding:5px 10px;font-size:12px">Reset all</button></div>
  <div class="ct-fh">Question type</div>${['MCQ','Short','Long'].map(t=>chip('type',t,t==='MCQ'?'Multiple choice (MCQ)':t==='Short'?'Short answer':'Long answer',cnt(q=>qbTypeKey(q.question_type)===t),CH.types.has(t))).join('')}
  <div class="ct-fh">Cognitive level</div>${LEVELS.map(l=>chip('level',l,l,cnt(q=>q.cognitive_level===l),CH.levels.has(l))).join('')}
  <div class="ct-fh">Difficulty</div>${DIFFS.map(d=>chip('diff',d,d,cnt(q=>(q.difficulty||'Medium')===d),CH.diffs.has(d))).join('')}
  <div class="ct-fh">Source</div>${chip('pyq','1','Previous year only',cnt(q=>yearsOf(q).length>0),CH.pyq)}${chip('tb','1','From textbook only',cnt(q=>!!q.text_book),CH.tb)}
  ${years.length?`<select id="ctYear" style="margin-top:2px"><option value="">PYQ year: all</option>${years.map(y=>`<option ${CH.year===y?'selected':''}>${E(y)}</option>`).join('')}</select>`:''}`;
}
function chRowHtml(q,sel,keys){
  const on=sel.has(String(q.id)),bl=!on&&dupKeys(q).some(k=>keys.has(k));
  const ch=chapterById(q.chapter_id),ys=yearsOf(q),lv=q.cognitive_level||'';
  return `<div class="ct-pq${on?' on':''}${bl?' blocked':''}" role="checkbox" aria-checked="${on}" data-qid="${E(q.id)}"><div class="ct-box">${on?'✓':''}</div><div class="ct-pb"><div class="qb-math-cell">${qbMathHtml(String(qLang(q)).slice(0,320))}${q.has_images?' 🖼️':''}</div><div class="ct-tags"><span class="tag">${E(qbTypeKey(q.question_type))} · ${Number(q.marks||0)}</span><span class="ct-lv ct-lv-${E(lv)}">${E(lv||'—')}</span><span class="ct-lv">${E(q.difficulty||'Medium')}</span><span class="muted">${E(qbChapterCode(ch))} ${E(ch?.chapter_name||'')}</span>${ys.length?`<span class="tag" style="background:#fef3c7;color:#92400e">PYQ ${E(ys.join(', '))}</span>`:''}${qbIsOld(q)?'<span class="tag" style="background:#fee2e2;color:#991b1b">OLD</span>':''}${q.text_book?'<span class="tag" style="background:#dcfce7;color:#166534">Textbook</span>':''}${q.variation_group?`<span class="muted">Group ${E(q.variation_group)}</span>`:''}<span class="ct-sim">Similar to a selected question</span></div></div></div>`;
}
function chTypeset(box){try{Promise.resolve(qbTypesetLazy(box,'.ct-pq .qb-math-cell')).catch(()=>{})}catch(_){}}
function chRenderList(reset=true){
  const box=$('ctList');if(!box)return;
  if(reset)CH.limit=60;
  if(!ct.topics.size){$('ctChCount').textContent='';box.innerHTML='<div class="notice">Select one or a few topics above to see their questions.</div>';return}
  const shown=chShown(),part=shown.slice(0,CH.limit),sel=new Set(ct.sel),keys=chSelKeys();
  $('ctChCount').innerHTML=`<b>${shown.length}</b> questions match <span class="muted">of ${chPool.length}</span>`;
  box.innerHTML=(part.length?part.map(q=>chRowHtml(q,sel,keys)).join(''):'<div class="notice">No questions match these filters. Try “Reset all”.</div>')
    +(shown.length>CH.limit?`<div style="text-align:center;margin:8px 0"><button class="secondary" data-more="1">Show ${Math.min(60,shown.length-CH.limit)} more (${shown.length-CH.limit} left)</button></div>`:'');
  chTypeset(box);
}
function chRefreshRows(){
  const list=$('ctList');if(!list)return;
  const sel=new Set(ct.sel),keys=chSelKeys();
  list.querySelectorAll('.ct-pq').forEach(el=>{
    const q=chById.get(el.dataset.qid);if(!q)return;
    const on=sel.has(String(q.id)),bl=!on&&dupKeys(q).some(k=>keys.has(k));
    el.classList.toggle('on',on);el.classList.toggle('blocked',bl);el.setAttribute('aria-checked',on);
    const b=el.querySelector('.ct-box');if(b)b.textContent=on?'✓':'';
  });
}
function chRenderTray(){
  const box=$('ctTray');if(!box)return;
  const items=chOrdered(),nm=items.filter(isMcqQ).length,ns=items.filter(isShort).length,nl=items.length-nm-ns,marks=totalMarks(items);
  const gm=Math.max(0,parseInt($('ctMcq')?.value,10)||0),gs=Math.max(0,parseInt($('ctShort')?.value,10)||0),gl=Math.max(0,parseInt($('ctLong')?.value,10)||0);
  const mix=LEVELS.map(l=>{const m=items.filter(q=>q.cognitive_level===l).reduce((a,q)=>a+Number(q.marks||0),0);return `<div style="display:flex;align-items:center;gap:6px;padding:2px 0;font-size:13px"><span style="width:100px;font-weight:700;font-size:12px">${l}</span><span class="ct-bar"><i style="width:${marks?Math.round(m/marks*100):0}%;background:${LCOL[l]}"></i></span><span class="small muted" style="width:26px;text-align:right">${m}</span></div>`}).join('');
  const plain=q=>String(qLang(q)).replace(/\$|\\\(|\\\)|\\\[|\\\]/g,'').replace(/\s+/g,' ').trim();
  const list=items.map((q,i)=>{const id=E(q.id);return `<div class="ct-sl"><b style="width:20px">${i+1}</b><span class="t" title="${E(plain(q))}">${E(plain(q).slice(0,70))}</span><span class="tag">${Number(q.marks||0)}</span><button type="button" title="Move up" data-act="up:${id}">↑</button><button type="button" title="Move down" data-act="down:${id}">↓</button><button type="button" title="Remove" data-act="rm:${id}">✕</button></div>`}).join('');
  box.innerHTML=`<b>Your test</b>
   <div style="display:flex;gap:8px;margin:10px 0"><div class="ct-cnt"><div class="small muted">MCQ</div><b>${nm}</b> <span class="small muted">of ${gm}</span></div><div class="ct-cnt"><div class="small muted">Short</div><b>${ns}</b> <span class="small muted">of ${gs}</span></div><div class="ct-cnt"><div class="small muted">Long</div><b>${nl}</b> <span class="small muted">of ${gl}</span></div></div>
   <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="small muted"><b>Full marks</b></span><span style="font-size:24px;font-weight:800;color:#2563eb">${marks}</span></div>
   <div id="ctChFit" class="small" style="margin:6px 0 10px;min-height:1.3em"></div>
   <div class="ct-fh" style="margin-top:4px">Marks by cognitive level</div>${mix}
   <div class="ct-fh">Selected, in paper order</div><div style="max-height:260px;overflow:auto;border:1px solid #e5eaf2;border-radius:8px;padding:0 8px">${list||'<div class="small muted" style="padding:12px;text-align:center">Tick questions on the left to add them.</div>'}</div>
   <div class="actions" style="margin-top:12px;flex-direction:column"><button type="button" style="width:100%" onclick="ctChUse()">✅ Use these questions</button><button type="button" class="secondary" style="width:100%" onclick="ctChFill()">⚡ Auto-fill the rest</button></div>`;
  chFit();
}
function chFit(){
  clearTimeout(CH.fitT);
  CH.fitT=setTimeout(async()=>{
    const el=$('ctChFit');if(!el)return;
    const items=chOrdered();if(!items.length){el.innerHTML='';return}
    const my=++CH.fitTok;el.innerHTML='<span class="muted">Checking fit…</span>';
    try{
      const lay=await layoutPaper(items);if(my!==CH.fitTok)return;
      const e2=$('ctChFit');if(!e2)return;
      e2.innerHTML=lay.overflow?'<span style="color:#b42318;font-weight:700">Too long for one sheet.</span> <span class="muted">Remove a question.</span>':lay.pages[1].length?'<span style="color:#1d4ed8;font-weight:700">Uses front and back.</span>':'<span style="color:#166534;font-weight:700">Fits on the front side.</span>';
    }catch(e){const e2=$('ctChFit');if(e2)e2.textContent=''}
  },450);
}
function chToggle(id){
  const q=chById.get(id);if(!q)return;
  const i=ct.sel.indexOf(id);
  if(i>=0)ct.sel.splice(i,1);
  else{if(dupKeys(q).some(k=>chSelKeys().has(k)))return say('A similar question (same variation group) is already selected.');ct.sel.push(id)}
  chRefreshRows();chRenderTray();
}
function chMove(id,dir){
  const q=chById.get(id);if(!q)return;
  const t=qbTypeKey(q.question_type),i=ct.sel.indexOf(id);let j=i+dir;
  while(j>=0&&j<ct.sel.length){const o=chById.get(ct.sel[j]);if(o&&qbTypeKey(o.question_type)===t)break;j+=dir}
  if(i<0||j<0||j>=ct.sel.length)return;
  [ct.sel[i],ct.sel[j]]=[ct.sel[j],ct.sel[i]];chRenderTray();
}
function chBuild(){
  const box=$('ctManualBox');if(!box)return;
  if(!$('ctList')){
    box.innerHTML=`<div class="ct-ch"><div class="ct-fl" id="ctFilters"></div><div style="min-width:0"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:8px"><div id="ctChCount"></div><div class="actions"><button type="button" class="secondary" onclick="ctChSelectShown()">Select all shown</button><button type="button" class="secondary" onclick="ctChClear()">Clear selection</button></div></div><input id="ctSearch" placeholder="Search question text, topic or variation group…" style="margin-bottom:10px" oninput="ctChSearch(this.value)"><div id="ctList"></div></div><div class="ct-tr" id="ctTray"></div></div>`;
    $('ctFilters').onclick=e=>{
      const b=e.target.closest('[data-f]');if(!b)return;
      const k=b.dataset.f,i=k.indexOf(':'),g=i<0?k:k.slice(0,i),v=i<0?'':k.slice(i+1);
      if(g==='reset'){CH.types.clear();CH.levels.clear();CH.diffs.clear();CH.pyq=false;CH.tb=false;CH.year=''}
      else if(g==='type'||g==='level'||g==='diff'){const s=g==='type'?CH.types:g==='level'?CH.levels:CH.diffs;if(s.has(v))s.delete(v);else s.add(v)}
      else if(g==='pyq')CH.pyq=!CH.pyq;else if(g==='tb')CH.tb=!CH.tb;
      chRenderFilters();chRenderList();
    };
    $('ctFilters').onchange=e=>{if(e.target.id==='ctYear'){CH.year=e.target.value;chRenderList()}};
    $('ctList').onclick=e=>{
      if(e.target.closest('[data-more]')){CH.limit+=60;chRenderList(false);return}
      const el=e.target.closest('.ct-pq');if(el)chToggle(el.dataset.qid);
    };
    $('ctTray').onclick=e=>{
      const b=e.target.closest('[data-act]');if(!b)return;
      const k=b.dataset.act,i=k.indexOf(':'),a=k.slice(0,i),id=k.slice(i+1);
      if(a==='rm'){ct.sel=ct.sel.filter(x=>x!==id);chRefreshRows();chRenderTray()}
      else chMove(id,a==='up'?-1:1);
    };
  }
}
// called when topics / subject / medium / source change while the chooser is open
function ctChooserSync(){
  if(ct.mode!=='manual'||!$('ctList'))return;
  chBuildPool();
  ct.sel=ct.sel.filter(id=>chById.has(id));
  chRenderFilters();chRenderList();chRenderTray();
}
window.ctSetMode=function(m){
  ct.mode=m;
  const a=$('ctModeAuto'),b=$('ctModeManual');
  if(a)a.className=m==='auto'?'active':'secondary';if(b)b.className=m==='manual'?'active':'secondary';
  const ab=$('ctAutoBox'),mb=$('ctManualBox'),h=$('ctModeHint');
  if(ab)ab.style.display=m==='auto'?'':'none';if(mb)mb.style.display=m==='manual'?'':'none';
  if(h)h.textContent=m==='auto'?'The system picks random questions from the topics above, one per variation group.':'Filter the question bank and tick the questions you want. The numbers above are your targets.';
  if(m==='manual'){
    chBuild();chBuildPool();
    if(!ct.sel.length&&ct.items.length)ct.sel=ct.items.map(q=>String(q.id)).filter(id=>chById.has(id));
    ct.sel=ct.sel.filter(id=>chById.has(id));
    chRenderFilters();chRenderList();chRenderTray();
  }
};
window.ctChGoal=function(){if(ct.mode==='manual')chRenderTray()};
window.ctChSearch=function(v){CH.q=String(v||'').trim().toLowerCase();clearTimeout(CH.searchT);CH.searchT=setTimeout(()=>chRenderList(),250)};
window.ctChClear=function(){ct.sel=[];chRefreshRows();chRenderTray()};
window.ctChSelectShown=function(){
  const shown=chShown();if(!shown.length)return;
  const keys=chSelKeys(),have=new Set(ct.sel);let add=0,skip=0;
  shown.forEach(q=>{const id=String(q.id);if(have.has(id))return;const ks=dupKeys(q);if(ks.some(k=>keys.has(k))){skip++;return}ks.forEach(k=>keys.add(k));ct.sel.push(id);add++});
  chRefreshRows();chRenderTray();
  say(`${add} question(s) added.${skip?` ${skip} skipped because a similar question is already selected.`:''}`);
};
window.ctChFill=function(){
  const items=chOrdered(),gm=Math.max(0,parseInt($('ctMcq').value,10)||0),gs=Math.max(0,parseInt($('ctShort').value,10)||0),gl=Math.max(0,parseInt($('ctLong').value,10)||0);
  const needM=Math.max(0,gm-items.filter(isMcqQ).length),needS=Math.max(0,gs-items.filter(isShort).length),needL=Math.max(0,gl-items.filter(q=>qbTypeKey(q.question_type)==='Long').length);
  if(!needM&&!needS&&!needL)return say('You already have the number of MCQ, Short and Long questions you asked for. Raise the numbers above to add more.');
  const taken=takenFrom(items),mc=pick('MCQ',needM,taken,chMatches),sh=pick('Short',needS,taken,chMatches),lg=pick('Long',needL,taken,chMatches);
  mc.concat(sh,lg).forEach(q=>ct.sel.push(String(q.id)));
  chRefreshRows();chRenderTray();
  if(mc.length<needM||sh.length<needS||lg.length<needL)say(`Added ${mc.length} MCQ, ${sh.length} Short and ${lg.length} Long. No more matching questions are available for the filters you set.`);
};
function fillTime(){const ti=$('ctTime');if(ti&&!ti.value.trim()){const m=ct.items.reduce((a,q)=>a+Number(q.marks||0),0);if(m)ti.value=Math.max(10,Math.round(m*1.5))+' min'}}
window.ctChUse=function(){
  const items=chOrdered();if(!items.length)return say('Tick at least one question.');
  ct.items=items;ct.msg=[];fillTime();ctRenderResult();
  setTimeout(()=>$('ctResult')?.scrollIntoView({behavior:'smooth',block:'start'}),80);
};
window.ctEditSel=function(){ctSetMode('manual');setTimeout(()=>$('ctManualBox')?.scrollIntoView({behavior:'smooth',block:'start'}),50)};

function totalMarks(items){return items.reduce((a,q)=>a+Number(q.marks||0),0)}
function sizePt(){return Number($('ctSize')?.value||10.5)}
async function ctRenderResult(){
  const box=$('ctResult');if(!box)return;
  ct.items=ordered(ct.items);
  if(ct.mode==='manual'&&$('ctTray')){ct.sel=ct.items.map(q=>String(q.id)).filter(id=>chById.has(id));chRefreshRows();chRenderTray()}
  if(!ct.items.length){box.innerHTML=(ct.msg&&ct.msg.length)?`<div class="card"><div class="notice">${ct.msg.map(E).join('<br>')}</div></div>`:'';return}
  const lang=$('ctLang').value;
  const rows=ct.items.map((q,i)=>{
    const ch=chapterById(q.chapter_id);
    const text=lang==='AS'?(q.question_text_as||q.question_text_en||''):(q.question_text_en||q.question_text_as||'');
    return `<tr><td style="width:34px"><b>${i+1}</b></td><td class="qb-math-cell">${qbMathHtml(String(text).slice(0,260))}${q.has_images?' 🖼️':''}</td><td style="white-space:nowrap"><span class="tag">${E(qbTypeKey(q.question_type))} · ${Number(q.marks||0)}</span></td><td class="small muted" style="white-space:nowrap">${E(qbChapterCode(ch))}</td><td style="white-space:nowrap"><button class="secondary" title="Swap for another question" onclick="ctSwap(${i})">🔄</button> <button class="secondary" title="Remove" onclick="ctRemove(${i})">✕</button></td></tr>`;
  }).join('');
  box.innerHTML=`<div class="card"><div class="actions" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Questions picked — ${ct.items.length} questions, ${totalMarks(ct.items)} marks</h3><div class="actions">${ct.mode==='manual'?'<button class="secondary" onclick="ctEditSel()">🎯 Change selection</button>':''}<button class="secondary" onclick="ctShuffleOrder()">🔀 Shuffle order</button></div></div>
   ${(ct.msg&&ct.msg.length)?`<div class="notice" style="margin-top:10px">${ct.msg.map(E).join('<br>')}</div>`:''}
   <div id="ctFit" class="small" style="margin:10px 0"><span class="muted">Checking how it fits on the sheet…</span></div>
   <div style="overflow:auto"><table><tbody>${rows}</tbody></table></div></div>
  <div class="card"><h3 style="margin-top:0">Print</h3>
   <div class="grid">
    <div><label>Two papers on each sheet</label><select id="ctCopies" onchange="ctRenderResult()"><option value="same">Same test twice</option><option value="ab">Set A + Set B (MCQ order differs)</option><option value="cd">Set C + Set D (MCQ order differs)</option></select></div>
    <div><label>Text size</label><select id="ctSize" onchange="ctRenderResult()"><option value="10.5">Normal (10.5 pt)</option><option value="9.5">Small (9.5 pt)</option><option value="11.5">Large (11.5 pt)</option></select></div>
   </div>
   <div class="small muted" style="margin:10px 0">Prints on <b>A4 landscape</b>. Cut the sheet on the dashed line to get two papers. In the print dialog choose <b>Two-sided → flip on the short edge</b>, <b>Margins: None</b>, <b>Scale: 100%</b>.</div>
   ${ct.items.some(isMcqQ)?`<div class="small muted" style="margin-bottom:10px">This test has MCQs: <b>Sets A–D</b> have the same questions with the MCQs in a different order, and the OMR key of each set is saved. After printing, the sets are <b>locked</b> so the keys always match the printed copies. Upload the OMR result from <b>Previous Papers → Results &amp; Report</b>.</div>`:''}
   <div class="actions" style="align-items:center"><button onclick="ctPrint()">🖨 Print / Save as PDF</button><button class="secondary" onclick="ctSaveNow()">💾 Save to Previous Papers</button><span id="ctSaveMsg" class="small muted">${ct.saveMsg||''}</span></div></div>`;
  // keep the chosen print options after re-render
  const cp=$('ctCopies');if(cp&&ct.copies)cp.value=ct.copies;const sz=$('ctSize');if(sz&&ct.size)sz.value=ct.size;
  if(cp)cp.onchange=()=>{ct.copies=cp.value;ctRenderResult()};if(sz)sz.onchange=()=>{ct.size=sz.value;ctRenderResult()};
  ctQueueSave();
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
  const bs=blocksOf(q).sort((a,b)=>Number(a.block_order||0)-Number(b.block_order||0));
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
const blocksOf=q=>{const sn=ct.snap?ct.snap.blocks.filter(b=>b.question_id===q.id):[];return sn.length?sn.slice():(qbBlocks||[]).filter(b=>b.question_id===q.id)};
const optsOf=q=>{const sn=ct.snap?ct.snap.opts.filter(o=>o.question_id===q.id):[];const r=sn.length?sn:(qbOptions||[]).filter(o=>o.question_id===q.id);return r.slice().sort((a,b)=>Number(a.display_order||0)-Number(b.display_order||0))};
function optsHtml(q,lang){
  if(!isMcqQ(q))return '';
  const os=optsOf(q);if(!os.length)return '';
  const m=v=>qbMathHtml(String(v??''));
  const txt=o=>{const en=o.option_text_en||'',as=o.option_text_as||'';return lang==='AS'?m(as||en):lang==='BOTH'?((en&&as&&!qbSameBilingualText(en,as))?m(en)+' / '+m(as):m(en||as)):m(en||as)};
  return `<div class="ct-opts">${os.map((o,i)=>`<div class="ct-opt"><b>${E(o.option_label||String.fromCharCode(65+i))}.</b> ${txt(o)}${o.image_url?`<img class="ct-img" style="max-height:1.8cm" src="${E(o.image_url)}" alt="">`:''}</div>`).join('')}</div>`;
}
function itemHtml(q,num,secLabel,lang){
  return `<div class="ct-item">${secLabel?`<div class="ct-sec">${E(secLabel)}</div>`:''}<div class="ct-q"><div class="ct-n">${num}.</div><div class="ct-t">${paperText(q,lang)}${optsHtml(q,lang)}</div><div class="ct-m">[${Number(q.marks||0)}]</div></div></div>`;
}
function itemsHtml(items,lang){
  let prev='';
  return items.map((q,i)=>{
    const t=qbTypeKey(q.question_type),lab=t!==prev?(t==='MCQ'?'Multiple choice questions — choose the correct answer':t==='Long'?'Long answer questions':'Short answer questions'):'';prev=t;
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
  if(first)return `<div class="ct-brand">SWARUP SIR’S KNOWLEDGE HUB</div><div class="ct-h1"><span>${E(left)}</span><span style="white-space:nowrap">${E(right)}</span></div><div class="ct-h2"><span class="ct-topics">${E(meta.topics)}</span><span class="ct-blank">${blanks}</span></div>`;
  return `<div class="ct-h2" style="margin-bottom:5px"><span class="ct-topics"><b>${E(left)}</b> (contd.)</span><span class="ct-blank">Name: ____________________ Roll: ____</span></div>`;
}

/* ---------- layout: which questions go on the front, which on the back ---------- */
let lpChain=Promise.resolve();
function layoutPaper(items,meta){const r=lpChain.then(()=>layoutPaperRaw(items,meta));lpChain=r.catch(()=>{});return r}
async function layoutPaperRaw(items,metaIn){
  ensureStyle();
  const lang=$('ctLang').value,meta=metaIn||headerMeta(),marks=totalMarks(items),pt=sizePt();
  const parts=itemsHtml(items,lang);
  const old=$('ctMeasure');if(old)old.remove();
  const m=document.createElement('div');m.id='ctMeasure';
  m.innerHTML=`<div class="ct-half" style="font-size:${pt}pt"><div id="ctMh1">${headerHtml(true,marks,meta)}</div><div class="ct-body" id="ctMb">${parts.join('')}</div><div class="ct-f" id="ctMf"><span>Page 1 of 2</span><span>${FOOT}</span></div></div><div class="ct-half" style="font-size:${pt}pt"><div id="ctMh2">${headerHtml(false,marks,meta)}</div><div class="ct-f"><span></span><span>${FOOT}</span></div></div>`;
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
  return `<div class="ct-half" style="font-size:${pt}pt">${headerHtml(pageNo===1,marks,meta)}<div class="ct-body">${body}</div><div class="ct-f"><span>${totalPages>1?`Page ${pageNo} of ${totalPages}`:''}</span><span>${FOOT}</span></div></div>`;
}

/* ---------- save to Previous Papers ---------- */
function sigOf(){return JSON.stringify([ct.items.map(q=>q.id),$('ctTitle')?.value,$('ctClass')?.value,$('ctSubject')?.value,$('ctLang')?.value,$('ctSource')?.value,$('ctTime')?.value,[...ct.topics]])}
function setMsg(t,ok){ct.saveMsg=t?`<span style="color:${ok===false?'#b91c1c':'#15803d'}">${t}</span>`:'';const el=$('ctSaveMsg');if(el)el.innerHTML=ct.saveMsg}
let saveChain=Promise.resolve();
function ctSave(){const r=saveChain.then(ctSaveRaw);saveChain=r.catch(()=>{});return r}
const sameIds=(a,b)=>{const x=a.map(q=>q.id).sort().join('|'),y=b.map(q=>q.id).sort().join('|');return x===y};
async function ctSaveRaw(){
  const items=ordered(ct.items.slice());
  if(!items.length||!teacher?.id)return null;
  const sig=sigOf();
  try{await qbEnsureDetails()}catch(_){}
  const lang=$('ctLang').value,meta=headerMeta(),source=$('ctSource')?.value||'';
  const blocks=[],opts=[];items.forEach(q=>{blocksOf(q).forEach(b=>blocks.push(b));optsOf(q).forEach(o=>opts.push(o))});
  const paper={selected:items,blocks,opts,lang,source,total:totalMarks(items),report:[],chapterRules:[],chapterMarks:{},fixedIds:[],title:meta.title,className:meta.cls,subject:meta.subj||'Mathematics',duration:meta.time,sets:null,setsLocked:false,
    classTest:{topics:[...ct.topics],source,time:meta.time,subjectId:subjectId()}};
  let id=ct.historyId,old=null,newCopy=false;
  if(id){const {data}=await sb.from(HT).select('paper_config').eq('id',id).eq('teacher_id',teacher.id).maybeSingle();old=data?data.paper_config||{}:null;if(!data)id=null}
  if(old){
    if(old.setsLocked){
      if(sameIds(old.selected||[],items)){paper.sets=old.sets||null;paper.setsLocked=true;paper.historyId=id;ct.sig=sig;return {id,paper,unchanged:true}}
      id=null;newCopy=true;                       // printed / results imported: never change it, save a new paper instead
    }else paper.sets=old.sets||null;
  }
  if(items.some(isMcqQ)&&typeof window.spEnsureSets==='function')spEnsureSets(paper,false);
  const cfg={selected:items,blocks,opts,lang,source,total:paper.total,report:[],chapterRules:[],chapterMarks:{},fixedIds:[],title:paper.title,className:paper.className,subject:paper.subject,duration:paper.duration,sets:paper.sets||null,setsLocked:false,classTest:paper.classTest};
  const row={title:paper.title,subject:paper.subject,class_name:paper.className||null,medium:lang,total_questions:items.length,total_marks:paper.total,question_ids:items.map(q=>q.id),paper_config:cfg};
  if(id){const {error}=await sb.from(HT).update(row).eq('id',id).eq('teacher_id',teacher.id);if(error)throw error}
  else{const {data,error}=await sb.from(HT).insert(Object.assign({teacher_id:teacher.id,course_type:'SCHOOL'},row)).select('id').single();if(error)throw error;id=data.id}
  ct.historyId=id;ct.sig=sig;paper.historyId=id;
  try{if(typeof loadPreviousSchoolGeneratedPapers==='function'&&$('previousSchoolGeneratedPapers'))loadPreviousSchoolGeneratedPapers()}catch(_){}
  return {id,paper,newCopy};
}
function ctQueueSave(){
  clearTimeout(ct.saveT);if(!ct.items.length)return;if(sigOf()===ct.sig)return;
  ct.saveT=setTimeout(()=>{ctSave().then(r=>{if(r)setMsg(r.newCopy?'✔ Saved as a NEW paper (the earlier one was already printed / has results, so it was left unchanged).':'✔ Saved to Previous Papers.')}).catch(e=>{console.error(e);setMsg('Could not save to Previous Papers: '+E(e.message||e)+' (run the generated-paper migration once).',false)})},900);
}
window.ctSaveNow=async function(){
  clearTimeout(ct.saveT);
  try{const r=await ctSave();if(!r)return say('Generate the test first.');setMsg(r.newCopy?'✔ Saved as a NEW paper (the earlier one was already printed / has results, so it was left unchanged).':'✔ Saved to Previous Papers.')}
  catch(e){console.error(e);setMsg('Could not save to Previous Papers: '+E(e.message||e),false);say('Could not save: '+(e.message||e))}
};
// reopen a saved Class Test (from Previous Papers) to print it again or change it
window.ctOpenSaved=async function(id){
  try{
    const {data,error}=await sb.from(HT).select('*').eq('id',id).eq('teacher_id',teacher.id).single();if(error)throw error;
    const cfg=data.paper_config||{},m=cfg.classTest||{};
    await classTestHome();
    const subj=m.subjectId||(schoolSubjects||[]).find(x=>x.name===(cfg.subject||data.subject))?.id||'';
    $('ctTitle').value=cfg.title||data.title||'Class Test';$('ctClass').value=cfg.className||data.class_name||'';
    if(subj)$('ctSubject').value=subj;
    $('ctLang').value=cfg.lang||data.medium||'EN';$('ctSource').value=m.source||cfg.source||'';$('ctTime').value=m.time||cfg.duration||'';
    ct.topics=new Set((m.topics||[]).filter(t=>chapterById(t)));
    ct.snap={blocks:cfg.blocks||[],opts:cfg.opts||[]};
    ct.items=ordered((cfg.selected||[]).slice());
    ct.historyId=id;
    renderTopics();ctRefreshCounts();
    ct.sig=sigOf();
    ct.saveMsg=cfg.setsLocked?'<span style="color:#475569">🔒 Sets locked — change the questions and a new paper is saved; this one stays as printed.</span>':'';
    await ctRenderResult();
    setTimeout(()=>$('ctResult')?.scrollIntoView({behavior:'smooth',block:'start'}),80);
  }catch(e){console.error(e);say('Could not open the Class Test: '+(e.message||e))}
};

window.ctPrint=async function(){
  try{
    if(!ct.items.length)return say('Generate the test first.');
    const lang=$('ctLang').value,meta=headerMeta(),pt=sizePt(),mode=$('ctCopies')?.value||'same';
    ct.items=ordered(ct.items);clearTimeout(ct.saveT);
    let saved=null;
    try{saved=await ctSave();if(saved)setMsg(saved.newCopy?'✔ Saved as a NEW paper (the earlier one was already printed / has results, so it was left unchanged).':'✔ Saved to Previous Papers.')}
    catch(e){console.error(e);setMsg('Could not save to Previous Papers: '+E(e.message||e),false)}
    const items=ct.items.slice(),hasMcq=items.some(isMcqQ),desc=items.filter(q=>!isMcqQ(q));
    let cA='A',cB='A',A=items,B=items;
    if(hasMcq){
      const P=saved&&saved.paper;
      if(!P||!P.sets||typeof window.spOrderFor!=='function'){say('This test could not be saved to Previous Papers, so Sets B–D are not available. Both copies are printed as Set A (no OMR key is saved).')}
      else if(mode==='ab'){cA='A';cB='B'}else if(mode==='cd'){cA='C';cB='D'}
      const forSet=c=>{const P2=saved&&saved.paper;if(!P2||!P2.sets||typeof window.spOrderFor!=='function')return items;return (spOrderFor({selected:items,sets:P2.sets,opts:P2.opts},c)||items.filter(isMcqQ)).concat(desc)};
      A=forSet(cA);B=forSet(cB);
    }else if(mode==='ab'||mode==='cd'){const by=t=>shuffle(items.filter(q=>qbTypeKey(q.question_type)===t));B=by('Short').concat(by('Long'))}
    const metaFor=c=>hasMcq?Object.assign({},meta,{title:meta.title+' — SET '+c}):meta;
    const marks=totalMarks(A);
    const la=await layoutPaper(A,metaFor(cA)),lb=(B===A&&cA===cB)?la:await layoutPaper(B,metaFor(cB));
    if(la.overflow||lb.overflow)return say('The test is too long for one sheet (front and back). Remove a question or choose Small text.');
    const pa=la.parts,pb=lb.parts;
    const totA=la.pages[1].length?2:1,totB=lb.pages[1].length?2:1;
    const front=`<div class="ct-sheet">${halfHtml(pa,la.pages[0],1,totA,marks,metaFor(cA),pt)}${halfHtml(pb,lb.pages[0],1,totB,marks,metaFor(cB),pt)}</div>`;
    const hasBack=la.pages[1].length||lb.pages[1].length;
    // Back of the sheet is mirrored for "flip on the short edge": paper 2's back is on the left, paper 1's on the right.
    const back=hasBack?`<div class="ct-sheet">${halfHtml(pb,lb.pages[1].length?lb.pages[1]:null,2,totB,marks,metaFor(cB),pt)}${halfHtml(pa,la.pages[1].length?la.pages[1]:null,2,totA,marks,metaFor(cA),pt)}</div>`:'';
    const css=`@page{size:A4 landscape;margin:0;@bottom-center{content:none}}
@media screen{#qbPrintStage{width:auto!important;max-width:none!important;overflow:auto}#qbPrintStage .ct-sheet{margin:0 auto 14px;box-shadow:0 0 0 1px #999}}
@media print{#qbPrintStage{width:${PAGE_W}mm!important}#qbPrintStage .ct-sheet{margin:0!important;box-shadow:none!important}}`;
    await qbOpenPrintWindow(meta.title||'Class Test',front+back,css);
    // printed MCQ sets must keep their order: lock them (same rule as a full paper)
    if(hasMcq&&saved&&saved.paper&&saved.paper.sets&&typeof window.spAutoLock==='function'&&!saved.unchanged){try{await spAutoLock(saved.paper)}catch(_){}}
  }catch(e){say('Could not prepare the Class Test: '+(e.message||e))}
};
})();
