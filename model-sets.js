/* Swarup Sir's Knowledge Hub — V83 School Course: Model Sets (HSLC model MCQ papers).
 * Loaded by teacher-dashboard.html after class-test.js and school-performance.js.
 * A question belongs to a model set when its Textbook_Reference starts with  "Model MCQ Set 3 - Q17".
 *  - the "Model Sets" tab of Generate Question Paper lists the sets of a subject and makes each paper in one click
 *  - questions are printed in the order Q1, Q2 ... (every question of the paper carries _ms = its number)
 *  - questions that share one passage (case study) are printed under the passage, which is printed once
 *  - Sets B-D shuffle Part A and Part B separately and keep the case-study questions together, in order, at the end
 * Model Set questions are left out of every other paper unless "Model Set questions only" is chosen (gpSourceMatches).
 * No database change needed: the papers are saved in school_generated_question_papers (paper_config.modelSet). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>qbEsc(String(s==null?'':s));
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const HT='school_generated_question_papers';
const RE=/^\s*Model\s+MCQ\s+Set\s*(\d+)\s*[-–—:]\s*Q\s*(\d+)/i;
const ref=q=>{const m=RE.exec(String(q?.textbook_reference||''));return m?{set:Number(m[1]),no:Number(m[2])}:null};
const isCbse=q=>/\(\s*CBSE/i.test(String(q?.textbook_reference||''));
const isMcq=q=>String(q.question_type||'').trim().toUpperCase()==='MCQ';
let SETS=[],MADE=new Map(),MADE_ERR='',BUSY=false;

/* ---------- questions that share one passage ---------- */
const MIN=40; // a shared beginning shorter than this is not a passage
function textOf(q,l){return String((l==='AS'?q.question_text_as:q.question_text_en)||'').replace(/\r\n?/g,'\n')}
function balanced(s){return (s.match(/\\\(/g)||[]).length===(s.match(/\\\)/g)||[]).length&&(s.match(/\\\[/g)||[]).length===(s.match(/\\\]/g)||[]).length}
function sharedStart(a,b){ // the whole lines with which both texts begin
  let i=0;const n=Math.min(a.length,b.length);while(i<n&&a[i]===b[i])i++;
  let k=a.lastIndexOf('\n',i-1);
  while(k>0&&!balanced(a.slice(0,k)))k=a.lastIndexOf('\n',k-1);
  return k>0?a.slice(0,k+1):'';
}
function passage(a,b){ // {EN,AS} shared by two questions, or null
  const out={};let any=false;
  for(const l of ['EN','AS']){
    const x=textOf(a,l),y=textOf(b,l);if(!x&&!y){out[l]='';continue}
    const s=sharedStart(x,y);
    if(s.trim().length<MIN||!x.slice(s.length).trim()||!y.slice(s.length).trim())return null;
    out[l]=s;any=true;
  }
  return any?out:null;
}
/* list of {from,to,EN,AS}: neighbouring questions with the same passage */
function groups(qs){
  const out=[];
  for(let i=0;i<qs.length-1;){
    const a=qs[i];
    if(a._ms==null||!ref(a)||!ref(qs[i+1])){i++;continue}
    let p=passage(a,qs[i+1]);if(!p){i++;continue}
    let j=i+1;
    while(j+1<qs.length&&ref(qs[j+1])){
      const r=passage(a,qs[j+1]);if(!r)break;
      const s={};['EN','AS'].forEach(l=>s[l]=r[l].length<p[l].length?r[l]:p[l]);p=s;j++;
    }
    out.push({from:i,to:j,EN:p.EN,AS:p.AS});i=j+1;
  }
  return out;
}
window.msGroups=groups;

/* ---------- order of the MCQs in Sets B-D (called by makeSets in school-performance.js) ---------- */
window.msShuffle=function(mcqs,shuffle){
  if(!mcqs.some(q=>q._ms!=null))return null;
  const inCase=new Set();groups(mcqs).forEach(g=>{for(let i=g.from;i<=g.to;i++)inCase.add(mcqs[i].id)});
  const a=[],b=[],c=[];
  mcqs.forEach(q=>{(inCase.has(q.id)?c:isCbse(q)?b:a).push(q.id)});
  return [...shuffle(a),...shuffle(b),...c];
};

/* ---------- printing (called by previewQuestionPaper) ----------
 * Map: question id -> {q: question to print, before(num): heading / passage printed above it, noFig} */
window.msPrintPlan=function(mcqs,p,tx,dims){
  const M=new Map();if(!mcqs.some(q=>q._ms!=null))return M;
  const two=(en,as)=>p.lang==='AS'?as:p.lang==='BOTH'?en+' / '+as:en;
  const G=groups(mcqs),head=new Map();
  const firstB=mcqs.findIndex(isCbse);
  if(firstB>0&&mcqs.slice(firstB).every(isCbse))head.set(firstB,`<div class="section" style="break-after:avoid;page-break-after:avoid">${two('CBSE Pattern Questions','CBSE আৰ্হিৰ প্ৰশ্ন')}</div>`);
  const imgsOf=q=>qbPickPaperImages(p.blocks.filter(b=>b.question_id===q.id).sort((a,b)=>a.block_order-b.block_order),p.lang);
  const key=b=>String(b.alt_text||'').trim().toLowerCase()||String(b.image_url||'');
  G.forEach(g=>{
    const list=mcqs.slice(g.from,g.to+1),K=list.map(q=>imgsOf(q).map(key).join('|')),same=!!K[0]&&K.every(k=>k===K[0]);
    const figs=same?imgsOf(list[0]):[],fig=figs.length?qbPaperFigureHtml(figs,dims):{mode:'none',html:''};
    const en=tx(g.EN.trim()),as=tx(g.AS.trim());
    const text=p.lang==='AS'?(as||en):p.lang==='BOTH'?[en,as].filter(Boolean).join('<br>'):(en||as);
    const t=`<div class="q-block">${text}</div>`,inner=fig.mode==='block'?t+fig.html:fig.html+t;
    list.forEach((q,i)=>{
      const cut=(s,x)=>x?String(s||'').replace(/\r\n?/g,'\n').slice(x.length).trim():s;
      M.set(q.id,{q:{...q,question_text_en:cut(q.question_text_en,g.EN),question_text_as:cut(q.question_text_as,g.AS)},noFig:same,
        before:i?()=>'':num=>`<div class="ms-case" style="display:flow-root;border:1px solid #777;border-radius:4px;padding:6px 9px;margin:4px 0 9px;break-inside:avoid;page-break-inside:avoid;break-after:avoid;page-break-after:avoid"><div style="font-weight:700;margin-bottom:3px">${two(`Case Study (Questions ${num} to ${num+list.length-1}): Read the following and answer the questions.`,`ঘটনা অধ্যয়ন (প্ৰশ্ন ${num} ৰ পৰা ${num+list.length-1}): তলৰ কথাখিনি পঢ়ি প্ৰশ্নবোৰৰ উত্তৰ দিয়া।`)}</div>${inner}</div>`});
    });
  });
  head.forEach((h,i)=>{const q=mcqs[i],m=M.get(q.id)||{q,before:()=>''},old=m.before;M.set(q.id,{...m,before:n=>h+old(n)})});
  return M;
};

/* ---------- the sets of one subject ---------- */
function readSets(sid){
  const by=new Map();
  qbQuestions.forEach(q=>{const r=ref(q);if(!r||String(q.subject_id||'')!==String(sid))return;
    if(!by.has(r.set))by.set(r.set,new Map());const m=by.get(r.set);if(!m.has(r.no))m.set(r.no,[]);m.get(r.no).push(q)});
  const size=Math.max(0,...[...by.values()].map(m=>Math.max(...m.keys())));
  return [...by.entries()].sort((a,b)=>a[0]-b[0]).map(([set,m])=>{
    const miss=[],twice=[],qs=[];
    for(let n=1;n<=size;n++){const l=m.get(n);if(!l){miss.push(n);continue}
      if(l.length>1)twice.push(n);
      qs.push({...l.slice().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')))[0],_ms:n})} // the newest copy
    return {set,size,miss,twice,qs,marks:qs.reduce((a,q)=>a+Number(q.marks||0),0)};
  });
}
async function readMade(sid){
  MADE=new Map();MADE_ERR='';
  try{
    const {data,error}=await sb.from(HT).select('id,title,created_at,ms:paper_config->modelSet').eq('teacher_id',teacher.id).not('paper_config->modelSet->>set','is',null).order('created_at',{ascending:false});
    if(error)throw error;
    (data||[]).forEach(r=>{if(r.ms&&String(r.ms.subject_id||'')===String(sid)&&!MADE.has(Number(r.ms.set)))MADE.set(Number(r.ms.set),r)});
  }catch(e){console.error(e);MADE_ERR='Could not check which papers are already made: '+(e.message||e)}
}
const nums=a=>a.length>12?a.slice(0,12).join(', ')+' …':a.join(', ');
const subjectsWithSets=()=>{const s=new Set();qbQuestions.forEach(q=>{if(ref(q))s.add(String(q.subject_id||''))});return s};

/* ---------- screen ---------- */
window.modelSetsHome=async function(){
  try{await loadQuestionBank(true)}catch(e){return say(e.message||e)}
  if(!qbQuestions.length)return say('Add questions to the Question Bank first.');
  const has=subjectsWithSets(),maths=schoolSubjects.find(x=>x.name==='Mathematics')?.id||'';
  const sid=has.has(String(maths))||!has.size?maths:[...has][0];
  $('app').innerHTML=`${header('📄 Generate Question Paper')}${typeof gpTabsHtml==='function'?gpTabsHtml('model'):''}
  <div class="card"><h3 style="margin-top:0">🎯 Model Sets</h3><p class="small muted">Ready-made model papers. All questions of a set are printed in their fixed order. These questions are <b>left out of all other papers and assignments</b>, so that students do not see them early.</p>
   <div class="grid">
    <div><label>Subject</label><select id="msSubject" onchange="msDraw()">${schoolSubjectOptions(sid)}</select></div>
    <div><label>Class</label><input id="msClass" value="X"></div>
    <div><label>Name on the paper</label><input id="msName" value="Model MCQ Assignment"></div>
    <div><label>Time (optional)</label><input id="msTime" placeholder="e.g. 1 hour 30 min"></div>
   </div></div>
  <div class="card"><div id="msList"><span class="muted">Loading…</span></div></div>
  <div class="card" id="gpResult" style="display:none"></div>`;
  await msDraw();
};
window.msDraw=async function(){
  const box=$('msList'),sid=$('msSubject')?.value||'';if(!box)return;
  const r=$('gpResult');if(r){r.innerHTML='';r.style.display='none'}
  SETS=readSets(sid);
  if(!SETS.length){box.innerHTML=`<div class="notice"><b>No model set was found in ${E(schoolSubjectName(sid)||'this subject')}.</b><br>Upload the questions with the <b>Textbook_Reference</b> column written like this: <b>Model MCQ Set 1 - Q1</b>, <b>Model MCQ Set 1 - Q2</b> and so on.</div>`;return}
  box.innerHTML='<span class="muted">Loading…</span>';await readMade(sid);if($('msSubject')?.value!==sid)return;
  drawList();
};
function drawList(){
  const box=$('msList');if(!box)return;
  const todo=SETS.filter(s=>!MADE.has(s.set)&&!s.miss.length).length;
  box.innerHTML=`<div class="actions" style="justify-content:space-between;align-items:center"><h3 style="margin:0">${SETS.length} set${SETS.length>1?'s':''}</h3>${todo>1?`<button onclick="msMakeAll()">⚙ Make all ${todo} papers now</button>`:''}</div>
  ${MADE_ERR?`<div class="notice small" style="margin-top:8px">${E(MADE_ERR)}</div>`:''}<div id="msMsg" class="small" style="margin-top:6px"></div>
  <div style="overflow:auto;margin-top:8px"><table><thead><tr><th>Set</th><th>Questions</th><th>Marks</th><th>Paper</th><th></th></tr></thead><tbody>${SETS.map(s=>{const m=MADE.get(s.set);
    return `<tr><td><b>Set ${s.set}</b></td><td>${s.miss.length?`<span style="color:#b91c1c"><b>${s.qs.length} of ${s.size}</b><br><span class="small">Not in the bank: Q${nums(s.miss)}</span></span>`:`<span style="color:#15803d">✔ ${s.qs.length}</span>`}${s.twice.length?`<div class="small" style="color:#b45309">In the bank twice: Q${nums(s.twice)}. The newer copy is used.</div>`:''}</td><td>${s.marks}</td><td class="small">${m?`Made on ${E(new Date(m.created_at).toLocaleDateString('en-GB'))}`:'<span class="muted">Not made yet</span>'}</td>
    <td><div class="actions" style="margin:0"><button onclick="msOpen(${s.set})">${m?'📄 Open':'⚙ Make paper'}</button>${m?`<button class="secondary" onclick="msRemake(${s.set})" title="Use this after you have corrected questions in the Question Bank">🔄 Make again</button>`:''}</div></td></tr>`}).join('')}</tbody></table></div>`;
}
async function byIds(table,order,ids){
  const out=[];for(let i=0;i<ids.length;i+=100){const {data,error}=await sb.from(table).select('*').in('question_id',ids.slice(i,i+100)).order('question_id').order(order);if(error)throw error;out.push(...(data||[]))}return out;
}
async function make(s){
  const sid=$('msSubject').value,ids=s.qs.map(q=>q.id);
  const [blocks,opts]=await Promise.all([byIds('school_question_bank_blocks','block_order',ids),byIds('school_question_bank_options','display_order',ids)]);
  const noOpt=s.qs.filter(q=>isMcq(q)&&opts.filter(o=>o.question_id===q.id).length<2);
  if(noOpt.length)throw Error(`the options of Q${nums(noOpt.map(q=>q._ms))} are missing in the Question Bank`);
  const p={selected:s.qs.map(q=>({...q})),blocks,opts,lang:'BOTH',source:'',autoBoth:false,total:s.marks,report:[],chapterRules:[],chapterMarks:{},fixedIds:[],
    title:`${$('msName').value.trim()||'Model MCQ Assignment'} ${s.set}`,className:$('msClass').value.trim(),subject:schoolSubjectName(sid)||'',duration:$('msTime').value.trim(),modelSet:{set:s.set,subject_id:sid}};
  if(window.spMakeSets)p.sets=spMakeSets(p.selected);
  const saved=await saveSchoolGeneratedPaper(p);if(saved){p.historyId=saved.id;MADE.set(s.set,{id:saved.id,title:p.title,created_at:saved.created_at||new Date().toISOString(),ms:p.modelSet})}
  return {p,saved:!!saved};
}
async function busy(fn){if(BUSY)return;BUSY=true;document.querySelectorAll('#msList button').forEach(b=>b.disabled=true);
  try{await fn()}catch(e){console.error(e);say('Could not make the paper: '+(e.message||e))}finally{BUSY=false;document.querySelectorAll('#msList button').forEach(b=>b.disabled=false)}}
const okMiss=s=>!s.miss.length||confirm(`Set ${s.set} has only ${s.qs.length} of ${s.size} questions. Not in the bank: Q${nums(s.miss)}.\n\nMake the paper without them?`);
function show(set,saved){
  const r=$('gpResult'),p=window._generatedBankPaper;if(!r||!p)return;
  r.style.display='';r.innerHTML=`<h3 style="margin-top:0">${E(p.title)}</h3><div class="success">${p.selected.length} questions, ${Number(p.total||0)} marks.${saved?' Saved to Previous Papers.':' <b>The paper could not be saved to Previous Papers.</b>'}</div><div class="actions" style="margin-top:10px"><button class="secondary" onclick="gpReviewPaper()">✏ Review &amp; Edit Paper</button></div>`;
  previewBankPaper();r.scrollIntoView({behavior:'smooth',block:'start'});
}
window.msOpen=set=>busy(async()=>{
  const s=SETS.find(x=>x.set===set),m=MADE.get(set);if(!s)return;
  if(m){restoreSchoolPaperSnapshot(await getPreviousSchoolPaper(m.id));
    const p=window._generatedBankPaper,t=$('msTime').value.trim();if(t&&t!==p.duration){p.duration=t;await gpPersistPaper()} // Time may be written later
    return show(set,true)}
  if(!okMiss(s))return;
  const x=await make(s);window._generatedBankPaper=x.p;drawList();show(set,x.saved);
});
window.msRemake=set=>busy(async()=>{
  const s=SETS.find(x=>x.set===set);if(!s)return;
  if(!confirm(`Make Set ${set} again from the Question Bank?\n\nThe order of Sets B, C and D will be new. If you have already printed this paper, keep using the old one: it stays in Previous Papers.`)||!okMiss(s))return;
  await loadQuestionBank(true);SETS=readSets($('msSubject').value);
  const x=await make(SETS.find(y=>y.set===set));window._generatedBankPaper=x.p;drawList();show(set,x.saved);
});
window.msMakeAll=()=>busy(async()=>{
  const list=SETS.filter(s=>!MADE.has(s.set)&&!s.miss.length);let n=0,bad=[];
  for(const s of list){const m=$('msMsg');if(m)m.textContent=`Making Set ${s.set} (${++n} of ${list.length})…`;
    try{const x=await make(s);if(!x.saved)bad.push(`Set ${s.set}: could not be saved`)}catch(e){bad.push(`Set ${s.set}: ${e.message||e}`)}}
  drawList();const m=$('msMsg');if(m)m.innerHTML=bad.length?`<span style="color:#b91c1c">${E(bad.join('; '))}</span>`:`<span style="color:#15803d"><b>${list.length} papers made.</b> Press Open to print one.</span>`;
});
})();
