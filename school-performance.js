/* Swarup Sir's Knowledge Hub — V60 School Course: 4 paper sets, OMR result import, descriptive grades,
 * performance reports and the Error Bank (per group, optionally shared).
 * Needs sql/school/V60_PAPER_SETS_PERFORMANCE_ERROR_BANK.sql. Loaded by teacher-dashboard.html (optional). */
(function(){
'use strict';
const SETS=['A','B','C','D'], $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isMcq=q=>String(q.question_type||'').toUpperCase()==='MCQ';
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const GR={GOOD:'Good',NEEDS_IMPROVEMENT:'Needs Improvement',POOR:'Poor'};
const SQLMSG='Run sql/school/V60_PAPER_SETS_PERFORMANCE_ERROR_BANK.sql in Supabase → SQL Editor once, then refresh.';
let ACTIVE='A';

/* ---------- 4 sets: MCQ order differs per set, descriptive questions stay the same ---------- */
const _sort=window.qbPaperSortQuestions;
window.qbPaperSortQuestions=function(qs){
  let r=_sort(qs);const p=window._generatedBankPaper;
  if(p&&p.classTest){const ids=new Set(qs.map(q=>q.id)),rest=(p.selected||[]).filter(q=>!isMcq(q)&&ids.has(q.id));
    if(rest.length&&rest.length===r.filter(q=>!isMcq(q)).length){const byId=new Map(qs.map(q=>[q.id,q]));r=r.filter(isMcq).concat(rest.map(q=>byId.get(q.id)||q))}}
  if(ACTIVE==='A'||!p||!p.sets||!p.sets[ACTIVE])return r;
  const mc=r.filter(isMcq),rest=r.filter(q=>!isMcq(q)),pos=new Map(p.sets[ACTIVE].map((id,i)=>[id,i]));
  mc.sort((a,b)=>(pos.has(a.id)?pos.get(a.id):1e9)-(pos.has(b.id)?pos.get(b.id):1e9));
  return mc.concat(rest);
};
const _opw=window.qbOpenPrintWindow;
/* Each page of an MCQ paper / key: small SET box (top-right, 9px) + footer line. Margins kept small. */
function pageCss(){
  const foot='"Swarup Sir\'s Knowledge Hub  |  Ph No: 9864390279"';
  return SETS.map(c=>`@page set${c}{size:A4;margin:8mm 15mm 10mm;
 @top-right{content:"SET ${c}";font:9px Arial,sans-serif;color:#000;border:1px solid #000;width:15mm;text-align:center;vertical-align:middle;margin:1mm 0}
 @top-left{content:none}@top-center{content:none}
 @bottom-center{content:${foot};font:9px Arial,sans-serif;color:#000;vertical-align:bottom;border-top:.5px solid #000;padding-top:.8mm}
 @bottom-right{content:"Page " counter(page) " of " counter(pages);font:9px Arial,sans-serif;color:#444;vertical-align:bottom;white-space:nowrap}
 @bottom-left{content:none}}`).join('\n');
}
function setWrap(b,code){return `<div style="page:set${code}">${b}</div>`}
function wantsSetBox(t){const p=window._generatedBankPaper;return (t==='Question Paper'||t==='Model Answer Key')&&p&&(p.selected||[]).some(isMcq)}
window.qbOpenPrintWindow=function(t,b,c){
  if(window._spCollect){window._spCollect.push({b:setWrap(b,ACTIVE),c});return Promise.resolve()}
  if(wantsSetBox(t))return _opw(t,setWrap(b,ACTIVE),pageCss()+(c||''));
  return _opw(t,b,c);
};
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function makeSets(selected){
  const mcqs=_sort(selected).filter(isMcq),base=mcqs.map(q=>q.id),sets={A:base},seen=[base.join()];
  /* V83: Model Sets keep the case-study questions together (model-sets.js) */
  for(const c of ['B','C','D']){let o,t=0;do{o=window.msShuffle&&window.msShuffle(mcqs,shuffle)||shuffle(base.slice());t++}while(base.length>1&&seen.includes(o.join())&&t<30);sets[c]=o;seen.push(o.join())}
  return sets;
}
/* V64: keep the saved set orders in step with the paper. A = current paper order; B–D keep their order,
   a replaced question takes the old one's place, removed ones are dropped, new ones go to the end. */
window.spMakeSets=makeSets;
window.spSwapInSets=function(oldId,newId){const p=window._generatedBankPaper;if(!p||!p.sets)return;
  for(const c of ['B','C','D']){const a=p.sets[c];if(!Array.isArray(a))continue;const i=a.indexOf(oldId);if(i>=0)a[i]=newId}};
function syncSets(p){if(!p||!p.sets||!p.sets.A)return false;const base=_sort(p.selected||[]).filter(isMcq).map(q=>q.id),have=new Set(base);let ch=false;
  if(p.sets.A.join()!==base.join()){p.sets.A=base.slice();ch=true}
  for(const c of ['B','C','D']){const a=p.sets[c];if(!Array.isArray(a))continue;const k=a.filter(id=>have.has(id));base.forEach(id=>{if(!k.includes(id))k.push(id)});if(k.join()!==a.join()){p.sets[c]=k;ch=true}}
  return ch}
window.spEnsureSets=function(p,persist){if(p&&syncSets(p)&&persist&&typeof gpPersistPaper==='function')gpPersistPaper();if(!p)return;if(!p.sets||!p.sets.A||SETS.some(c=>!p.sets[c])){p.sets=makeSets(p.selected||[]);if(persist&&typeof gpPersistPaper==='function')gpPersistPaper()}return p.sets};
window.spSetBarHtml=function(){
  const p=window._generatedBankPaper,lk=!!(p&&p.setsLocked);
  return `<div id="spSetBar" style="margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1"><b>4 Sets (A–D)</b> <span class="small muted">— MCQs are in a different order in each set; descriptive questions are the same.</span>
  <div class="small" style="margin:6px 0;padding:6px 8px;border-radius:8px;background:${lk?'#dcfce7':'#fef3c7'}">${lk?'🔒 <b>Sets are locked</b> — the printed order and OMR keys can no longer change. (Locked automatically when a set was printed / downloaded, or results were imported.)':'🔓 <b>Sets are not locked yet.</b> You can still re-shuffle. They lock automatically after the first print / key download.'}</div>
  <div style="margin:6px 0"><label class="small" style="margin:0">Language of the printed sets <select id="spSetLang" style="width:auto"><option value="EN" ${p&&p.lang==='EN'?'selected':''}>English</option><option value="AS" ${p&&p.lang==='AS'?'selected':''}>Assamese</option><option value="BOTH" ${p&&p.lang==='BOTH'?'selected':''}>English + Assamese</option></select></label> <span class="small muted">Same questions and same set order in every language.</span></div><div class="actions"><button onclick="spPrintAllSets('paper')">🖨 All 4 Question Papers (one PDF)</button><button class="secondary" onclick="spPrintAllSets('key')">🔑 All 4 Answer Keys (PDF)</button><button class="secondary" onclick="spKeyExcelAll()">📊 OMR Keys A–D (Excel)</button>
  ${SETS.map(c=>`<button class="secondary" onclick="spPrintSet('${c}')">Set ${c}</button>`).join('')}
  ${lk?'<button class="secondary" onclick="spUnlockSets()">🔓 Unlock…</button>':'<button class="secondary" onclick="spReshuffle()">🔀 Re-shuffle</button><button class="secondary" onclick="spLockSets()">🔒 Lock now</button>'}</div></div>`;
};
function refreshBar(){const o=$('spSetBar');if(o)o.outerHTML=spSetBarHtml()}
async function persistLock(p,on){p.setsLocked=on;if(p.historyId||p.id){const id=p.historyId||p.id;const {data}=await sb.from('school_generated_question_papers').select('paper_config').eq('id',id).eq('teacher_id',teacher.id).single();
  if(data){const cfg=Object.assign({},data.paper_config||{},{setsLocked:on,sets:p.sets||data.paper_config?.sets||null});await sb.from('school_generated_question_papers').update({paper_config:cfg}).eq('id',id).eq('teacher_id',teacher.id)}}else if(typeof gpPersistPaper==='function')await gpPersistPaper();refreshBar()}
async function autoLock(p){if(p&&!p.setsLocked){try{await persistLock(p,true)}catch(e){console.warn('lock failed',e)}}}
window.spLockSets=async function(){const p=window._generatedBankPaper;if(!p)return;spEnsureSets(p,false);await persistLock(p,true);say('Sets locked.')};
window.spUnlockSets=async function(){
  const p=window._generatedBankPaper;if(!p)return;const id=p.historyId||p.id;
  try{const {count}=await sb.from('school_paper_results').select('id',{count:'exact',head:true}).eq('paper_id',id).eq('teacher_id',teacher.id);
    if(count>0)return say('Cannot unlock: OMR results for '+count+' student(s) are already imported against these sets. Changing the order now would make them wrong. Create a new paper instead.');}catch(_){}
  if(!confirm('Unlock the sets?\n\nOnly do this if NO set has been printed or given to students. Any printed copies and OMR keys would become wrong after a re-shuffle.'))return;
  await persistLock(p,false);say('Sets unlocked.');
};
window.spReshuffle=async function(){const p=window._generatedBankPaper;if(!p)return;if(p.setsLocked)return say('Sets are locked (a set was already printed or used). Unlock first, or create a new paper.');if(!confirm('Re-shuffle the sets? The OMR answer keys will change.'))return;p.sets=makeSets(p.selected);await gpPersistPaper();say('Sets re-shuffled and saved.')};
window.spPrintSet=async function(code){
  const _p=window._generatedBankPaper,_l=document.getElementById('spSetLang')?.value;if(_p&&_l&&_l!==_p.lang){const o=_p.lang;_p.lang=_l;try{return await _spPrintSet0(code)}finally{_p.lang=o}}
  return _spPrintSet0(code)};
async function _spPrintSet0(code){
  const p=window._generatedBankPaper;if(!p)return;spEnsureSets(p,true);ACTIVE=code;const t=p.title;p.title=(t||'Question Paper')+' — SET '+code;
  try{await previewQuestionPaper();await autoLock(p)}finally{p.title=t;ACTIVE='A'}
};
window.spPrintAllSets=async function(kind){
  const _p=window._generatedBankPaper,_l=document.getElementById('spSetLang')?.value;if(_p&&_l&&_l!==_p.lang){const o=_p.lang;_p.lang=_l;try{return await _spPrintAll0(kind)}finally{_p.lang=o}}
  return _spPrintAll0(kind)};
async function _spPrintAll0(kind){
  const p=window._generatedBankPaper;if(!p)return;spEnsureSets(p,true);const out=[];window._spCollect=out;const t=p.title;
  try{for(const c of SETS){ACTIVE=c;p.title=(t||'Question Paper')+' — SET '+c;await(kind==='key'?previewModelAnswerKey():previewQuestionPaper())}}
  finally{window._spCollect=null;ACTIVE='A';p.title=t}
  if(!out.length)return say('Nothing to print.');
  await autoLock(p);
  await _opw(kind==='key'?'Answer Keys — Sets A–D':'Question Papers — Sets A–D',out.map(x=>x.b).join(''),pageCss()+(out[0].c||''));
};
function keyOf(q,opts){const o=(opts||[]).find(x=>x.question_id===q.id&&x.is_correct);return String(o?.option_label||q.correct_answer||'').trim().toUpperCase()}
function orderFor(P,code){
  const saved=window.qbPaperSortQuestions;const old=ACTIVE;
  const base=_sort(P.selected).filter(isMcq);
  /* V64: Set A is always printed in the normal paper order, so its key must use that same order
     (the saved P.sets.A can be stale after Review & Edit replaces/adds/edits questions). */
  if(code==='A')return base;
  const ids=P.sets&&P.sets[code];
  if(!ids)return null;
  const pos=new Map(ids.map((id,i)=>[id,i]));return base.slice().sort((a,b)=>(pos.has(a.id)?pos.get(a.id):1e9)-(pos.has(b.id)?pos.get(b.id):1e9));
}
window.spOrderFor=orderFor;window.spAutoLock=autoLock;
window.spKeyExcelAll=function(){
  const p=window._generatedBankPaper;if(!p)return;if(!window.XLSX){skhLib('xlsx');return say('Excel library is loading — try again.')}
  spEnsureSets(p,true);const wb=XLSX.utils.book_new(),rows=[['Q.No','Correct Option','Marks','Chapter','Cognitive Level']];
  const sheets=SETS.map(c=>{const mc=orderFor({selected:p.selected,sets:p.sets},c);return [c,mc]});
  const head=['Q.No',...SETS.map(c=>'Set '+c+' Key')];const n=sheets[0][1].length;const comb=[head];
  for(let i=0;i<n;i++)comb.push([i+1,...sheets.map(([c,mc])=>keyOf(mc[i],p.opts))]);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(comb),'Keys A-D');
  sheets.forEach(([c,mc])=>{const r=[['Q.No','Correct Option','Marks','Chapter','Cognitive Level']];mc.forEach((q,i)=>{const ch=qbChapters.find(x=>x.id===q.chapter_id);r.push([i+1,keyOf(q,p.opts),Number(q.marks||0),ch?qbChapterCode(ch):'',q.cognitive_level||''])});XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),'Set '+c)});
  XLSX.writeFile(wb,String(p.title||'Paper').replace(/[^A-Za-z0-9]+/g,'_').slice(0,50)+'_OMR_Keys_A-D.xlsx');
  autoLock(p);
};

/* ---------- helpers ---------- */
async function loadPaper(id){
  if(!qbChapters.length)await loadQuestionBank(true);
  const {data,error}=await sb.from('school_generated_question_papers').select('*').eq('id',id).eq('teacher_id',teacher.id).single();if(error)throw error;
  const c=data.paper_config||{};return {id,title:c.title||data.title,subject:c.subject||data.subject||'',className:c.className||data.class_name||'',selected:c.selected||[],blocks:c.blocks||[],opts:c.opts||[],sets:c.sets||null,lang:c.lang||'EN',row:data,classTest:!!c.classTest,
    mcq:null};
}
function qMeta(q){const ch=qbChapters.find(c=>c.id===q.chapter_id);const root=ch&&ch.parent_chapter_id?qbChapters.find(c=>c.id===ch.parent_chapter_id)||ch:ch;
  return {chapter_id:root?.id||q.chapter_id||null,chapter_name:root?`${qbChapterCode(root)}. ${root.chapter_name}`:'',cognitive_level:q.cognitive_level||'',q_text:String(q.question_text_en||q.question_text_as||'').replace(/\s+/g,' ').slice(0,200)}}
function descQs(P){const all=P.classTest?_sort(P.selected).filter(isMcq).concat((P.selected||[]).filter(q=>!isMcq(q))):_sort(P.selected);const m=all.filter(isMcq).length;return all.filter(q=>!isMcq(q)).map((q,i)=>({q,no:m+i+1}))}
function studentByRoll(r){r=String(r||'').trim();return (students||[]).find(s=>String(s.roll_no||'').trim()===r)}
function groupName(id){return (groups||[]).find(g=>g.id===id)?.name||'—'}
async function fetchAll(q){const out=[];for(let f=0;;f+=1000){const {data,error}=await q().range(f,f+999);if(error)throw error;out.push(...(data||[]));if(!data||data.length<1000)break}return out}
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
function barCss(p){return p<40?'#fee2e2':p<60?'#fef3c7':'#dcfce7'}
function mathCell(t){return typeof qbMathHtml==='function'?qbMathHtml(String(t||'').slice(0,150)):E(t)}
function typeset(el){try{qbTypeset(el)}catch(_){}}
function norm(h){return String(h||'').trim().toLowerCase().replace(/\s+/g,' ')}

/* ---------- Performance hub ---------- */
window.spHub=async function(){
  document.getElementById('app').innerHTML=`${header('📈 Performance & Error Bank')}<div class="card"><div class="actions"><button onclick="spErrorBank()">⚠ Error Bank</button><button class="secondary" onclick="home()">← Dashboard</button></div></div><div class="card"><h3 style="margin-top:0">Papers</h3><div id="spPapers">Loading…</div></div>`;
  const {data,error}=await sb.from('school_generated_question_papers').select('id,title,subject,class_name,total_questions,total_marks,created_at').eq('teacher_id',teacher.id).eq('course_type','SCHOOL').order('created_at',{ascending:false});
  $('spPapers').innerHTML=error?`<div class="notice">${E(error.message)}</div>`:(data||[]).map(p=>`<div class="school-paper-history-row"><div style="flex:1"><b>${E(p.title)}</b><div class="small muted">${E(p.subject||'')} · ${p.total_questions} questions · ${p.total_marks} marks · ${new Date(p.created_at).toLocaleDateString('en-IN')}</div></div><button onclick="spReport('${p.id}')">📈 Results & Report</button></div>`).join('')||'<div class="muted">No papers yet.</div>';
};

/* ---------- Paper report ---------- */
window.spReport=async function(pid,gid){
  try{
    const P=await loadPaper(pid);let group=gid||'';
    document.getElementById('app').innerHTML=`${header('📈 '+E(P.title)+' — Results & Report')}<div class="card"><div class="actions"><button onclick="spUploadMcq('${pid}')">📥 Upload OMR Result (MCQ)</button><button onclick="spUploadDesc('${pid}')">📝 Upload Descriptive Grades</button><button onclick="spDiscussion('${pid}')">📽 Discussion PDF</button><button class="secondary" onclick="spReportExcel('${pid}')">⬇ Report (Excel)</button><button class="secondary" onclick="spHub()">← Papers</button></div><div style="margin-top:10px"><label>Group</label><select id="spGrp" onchange="spReport('${pid}',this.value)"><option value="">All groups</option>${(groups||[]).map(g=>`<option value="${g.id}" ${g.id===group?'selected':''}>${E(g.name)}</option>`).join('')}</select></div></div><div id="spRep"><div class="card">Loading…</div></div>`;
    const ans=await fetchAll(()=>{let q=sb.from('school_paper_answers').select('*').eq('paper_id',pid).eq('teacher_id',teacher.id);if(group)q=q.eq('school_group_id',group);return q.order('id')});
    const res=await fetchAll(()=>{let q=sb.from('school_paper_results').select('*').eq('paper_id',pid).eq('teacher_id',teacher.id);if(group)q=q.eq('school_group_id',group);return q.order('roll_no')});
    const gr=await fetchAll(()=>{let q=sb.from('school_descriptive_grades').select('*').eq('paper_id',pid).eq('teacher_id',teacher.id);if(group)q=q.eq('school_group_id',group);return q.order('id')});
    window._spRep={P,res,ans,gr};
    const nS=res.length;const avg=nS?res.reduce((a,r)=>a+(r.max_marks?r.total_marks/r.max_marks:0),0)/nS*100:0;
    const hi=nS?Math.max(...res.map(r=>r.max_marks?r.total_marks/r.max_marks*100:0)):0,lo=nS?Math.min(...res.map(r=>r.max_marks?r.total_marks/r.max_marks*100:0)):0;
    // per question
    const qm=new Map();ans.forEach(a=>{let o=qm.get(a.question_id);if(!o)qm.set(a.question_id,o={n:0,ok:0,A:0,B:0,C:0,D:0,blank:0,txt:a.q_text,ch:a.chapter_name,lv:a.cognitive_level});o.n++;if(a.is_correct)o.ok++;const m=String(a.marked||'').toUpperCase();if(!a.attempted)o.blank++;else if('ABCD'.includes(m)&&m.length===1)o[m]++;})
    const qrows=[...qm.entries()].map(([id,o])=>({id,...o,p:pct(o.ok,o.n)})).sort((a,b)=>a.p-b.p);
    const keyOfQ=id=>{const q=P.selected.find(x=>x.id===id);return q?keyOf(q,P.opts):''};
    const chm=new Map(),lvm=new Map();ans.forEach(a=>{const k=a.chapter_name||'—';let o=chm.get(k);if(!o)chm.set(k,o={n:0,ok:0});o.n++;if(a.is_correct)o.ok++;const l=a.cognitive_level||'—';let m=lvm.get(l);if(!m)lvm.set(l,m={n:0,ok:0});m.n++;if(a.is_correct)m.ok++});
    const chRows=s=>[...s.entries()].map(([k,o])=>`<tr><td>${E(k)}</td><td>${o.n}</td><td style="background:${barCss(pct(o.ok,o.n))}"><b>${pct(o.ok,o.n)}%</b></td></tr>`).join('');
    const weakByStu=new Map();ans.forEach(a=>{if(!a.student_id)return;let m=weakByStu.get(a.student_id);if(!m)weakByStu.set(a.student_id,m=new Map());let o=m.get(a.chapter_name||'—');if(!o)m.set(a.chapter_name||'—',o={n:0,ok:0});o.n++;if(a.is_correct)o.ok++});
    const dq=descQs(P);
    $('spRep').innerHTML=`<div class="card"><div class="grid"><div><div class="small muted">Students</div><h2 style="margin:0">${nS}</h2></div><div><div class="small muted">Average</div><h2 style="margin:0">${avg.toFixed(1)}%</h2></div><div><div class="small muted">Highest / Lowest</div><h2 style="margin:0">${hi.toFixed(0)}% / ${lo.toFixed(0)}%</h2></div></div>${nS?'':'<div class="notice" style="margin-top:10px">No OMR result uploaded yet. Press “Upload OMR Result (MCQ)”.</div>'}</div>
    <div class="card"><h3 style="margin-top:0">MCQ — question-wise (hardest first)</h3><div style="overflow:auto"><table><thead><tr><th>Question</th><th>Chapter</th><th>Level</th><th>Key</th><th>Attempts</th><th>% Correct</th><th>A</th><th>B</th><th>C</th><th>D</th><th>Blank</th></tr></thead><tbody>${qrows.map(o=>`<tr><td class="qb-math-cell">${mathCell(o.txt)}</td><td>${E(o.ch||'')}</td><td>${E(o.lv||'')}</td><td><b>${E(keyOfQ(o.id))}</b></td><td>${o.n}</td><td style="background:${barCss(o.p)}"><b>${o.p}%</b></td>${['A','B','C','D'].map(l=>`<td ${l===keyOfQ(o.id)?'style="background:#dcfce7"':''}>${pct(o[l],o.n)}%</td>`).join('')}<td>${pct(o.blank,o.n)}%</td></tr>`).join('')||'<tr><td colspan="11" class="muted">No data</td></tr>'}</tbody></table></div></div>
    <div class="grid"><div class="card"><h3 style="margin-top:0">Chapter-wise (MCQ)</h3><table><thead><tr><th>Chapter</th><th>Answers</th><th>% Correct</th></tr></thead><tbody>${chRows(chm)||'<tr><td colspan="3" class="muted">—</td></tr>'}</tbody></table></div><div class="card"><h3 style="margin-top:0">Cognitive level (MCQ)</h3><table><thead><tr><th>Level</th><th>Answers</th><th>% Correct</th></tr></thead><tbody>${chRows(lvm)||'<tr><td colspan="3" class="muted">—</td></tr>'}</tbody></table></div></div>
    <div class="card"><h3 style="margin-top:0">Students</h3><div style="overflow:auto"><table><thead><tr><th>Roll</th><th>Name</th><th>Group</th><th>Set</th><th>Marks</th><th>%</th><th>Right</th><th>Wrong</th><th>Blank</th><th>Weak chapters (&lt;50%)</th><th></th></tr></thead><tbody>${res.map(r=>{const w=[...(weakByStu.get(r.student_id)||new Map()).entries()].filter(([k,o])=>o.n&&o.ok/o.n<.5).map(([k])=>E(k.split('.')[0]?k:k)).join('; ');const pc=pct(r.total_marks,r.max_marks);return `<tr><td>${E(r.roll_no)}</td><td>${E(r.student_name||'')}</td><td>${E(groupName(r.school_group_id))}</td><td>${E(r.set_code)}</td><td>${r.total_marks}/${r.max_marks}</td><td style="background:${barCss(pc)}"><b>${pc}%</b></td><td>${r.correct}</td><td>${r.incorrect}</td><td>${r.not_attempted}</td><td class="small">${w||'—'}</td><td>${r.student_id?`<button class="secondary" onclick="spStudentErrors('${r.student_id}')">⚠ Errors</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="11" class="muted">No results</td></tr>'}</tbody></table></div></div>
    <div class="card"><h3 style="margin-top:0">Descriptive questions — grades</h3>${dq.length?`<table><thead><tr><th>Q</th><th>Question</th><th>Marks</th><th>Good</th><th>Needs Improvement</th><th>Poor</th></tr></thead><tbody>${dq.map(({q,no})=>{const g=gr.filter(x=>x.question_id===q.id);const c=k=>g.filter(x=>x.grade===k).length;return `<tr><td>${no}</td><td class="qb-math-cell">${mathCell(q.question_text_en||q.question_text_as)}</td><td>${q.marks}</td><td style="background:#dcfce7">${c('GOOD')}</td><td style="background:#fef3c7">${c('NEEDS_IMPROVEMENT')}</td><td style="background:#fee2e2">${c('POOR')}</td></tr>`}).join('')}</tbody></table>`:'<div class="muted">This paper has no descriptive questions.</div>'}</div>`;
    typeset($('spRep'));
  }catch(e){console.error(e);say(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Could not load report: '+(e.message||e))}
};
window.spReportExcel=function(){
  const R=window._spRep;if(!R)return;if(!window.XLSX){skhLib('xlsx');return say('Excel library loading — try again.')}
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Roll','Name','Group','Set','Marks','Out of','%','Correct','Wrong','Not attempted'],...R.res.map(r=>[r.roll_no,r.student_name,groupName(r.school_group_id),r.set_code,r.total_marks,r.max_marks,pct(r.total_marks,r.max_marks),r.correct,r.incorrect,r.not_attempted])]),'Students');
  const qm=new Map();R.ans.forEach(a=>{let o=qm.get(a.question_id);if(!o)qm.set(a.question_id,o={n:0,ok:0,t:a.q_text,c:a.chapter_name,l:a.cognitive_level});o.n++;if(a.is_correct)o.ok++});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Question','Chapter','Level','Attempts','% Correct'],...[...qm.values()].map(o=>[o.t,o.c,o.l,o.n,pct(o.ok,o.n)])]),'Questions');
  const stu=new Map((students||[]).map(s=>[s.id,s]));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Roll','Name','Question No','Question','Grade'],...R.gr.map(g=>[g.roll_no,stu.get(g.student_id)?.full_name||'',g.qno,g.q_text,GR[g.grade]])]),'Descriptive');
  XLSX.writeFile(wb,'Performance_Report.xlsx');
};

/* ---------- Upload MCQ result (OMR software export) ---------- */
window.spUploadMcq=async function(pid){
  const P=await loadPaper(pid);const n=orderFor(P,'A').length;
  if(!n)return say('This paper has no MCQ questions, so there is no OMR sheet to upload. Use “Upload Descriptive Grades” for its Short / Long questions.');
  document.getElementById('app').innerHTML=`${header('📥 Upload OMR Result — '+E(P.title))}<div class="card"><div class="notice"><b>Upload the Excel exported by your OMR software.</b> Required columns: <b>Roll No</b>, <b>Exam Set</b> (A/B/C/D) and <b>Q 1 Options … Q ${n} Options</b>. The answer key is taken from this paper's saved set keys; if the file's <b>Key</b> columns differ, the differing questions are listed. Students are matched by Roll No. Re-uploading replaces the earlier result of the same student for this paper.</div>${P.sets?'':'<div class="notice" style="margin-top:8px">This paper was made before the 4-set feature; only <b>Set A</b> (the printed order) can be matched.</div>'}<input type="file" accept=".xlsx,.xls,.csv" onchange="spReadMcq(event,'${pid}')" style="margin-top:10px"><div id="spMcqPrev" style="margin-top:12px"></div><div class="actions" style="margin-top:10px"><button class="secondary" onclick="spReport('${pid}')">← Report</button></div></div>`;
  window._spMcqP=P;
};
window.spReadMcq=function(ev,pid){
  const f=ev.target.files?.[0];if(!f)return;if(!window.XLSX)return skhLib('xlsx').then(()=>spReadMcq(ev,pid));
  const r=new FileReader();r.onload=e=>{try{
    const wb=XLSX.read(e.target.result,{type:'array'}),raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:false});
    const P=window._spMcqP,orders={};SETS.forEach(c=>{const o=orderFor(P,c);if(o)orders[c]=o});
    const rows=[],unmatched=[],mism=new Map(),bad=[];
    raw.forEach((row,ri)=>{
      const H={};Object.keys(row).forEach(k=>H[norm(k)]=row[k]);const roll=String(H['roll no']||H['roll']||H['roll number']||'').trim();if(!roll)return;
      const set=String(H['exam set']||H['set']||'A').trim().toUpperCase()||'A';const ord=orders[set];if(!ord){bad.push(`Roll ${roll}: set "${set}" not available for this paper`);return}
      const st=studentByRoll(roll);if(!st){unmatched.push(roll+(H['name']?' ('+H['name']+')':''));return}
      const ans=[];let ok=0,wr=0,na=0,tm=0,mx=0;
      ord.forEach((q,i)=>{const n=i+1,m=String(H[`q ${n} options`]??H[`q${n} options`]??'').trim().toUpperCase(),key=keyOf(q,P.opts),fk=String(H[`q ${n} key`]??'').trim().toUpperCase(),mk=Number(q.marks||0);
        if(fk&&key&&fk!==key){const k=set+'|'+n;mism.set(k,(mism.get(k)||0)+1)}
        const att=m!==''&&m!=='-',corr=att&&m===key;mx+=mk;if(corr){ok++;tm+=mk}else if(att)wr++;else na++;
        ans.push({qno:n,question_id:q.id,marked:att?m:null,key,is_correct:corr,attempted:att,marks:corr?mk:0,...qMeta(q)})});
      rows.push({roll,name:st.full_name,student_id:st.id,group:st.school_group_id||null,set,exam:String(H['exam']||''),ok,wr,na,tm,mx,ans});
    });
    window._spMcqRows=rows;
    const mm=[...mism.entries()].map(([k,v])=>`Set ${k.split('|')[0]} Q${k.split('|')[1]} (${v} sheet${v>1?'s':''})`);
    $('spMcqPrev').innerHTML=`<div class="success"><b>${rows.length}</b> student(s) ready · Sets: ${SETS.map(c=>c+' '+rows.filter(r=>r.set===c).length).join(' · ')}</div>
    ${unmatched.length?`<div class="notice" style="margin-top:8px"><b>Roll numbers not found (skipped):</b> ${E(unmatched.join(', '))}</div>`:''}${bad.length?`<div class="notice" style="margin-top:8px">${E(bad.slice(0,8).join('; '))}</div>`:''}
    ${mm.length?`<div class="notice" style="margin-top:8px"><b>Key in the file differs from this paper's key</b> for: ${E(mm.slice(0,25).join(', '))}${mm.length>25?' …':''}. The paper's key is used. If the file's key is right, correct the question in the bank first.</div>`:'<div class="small muted" style="margin-top:8px">✓ File keys match the paper keys.</div>'}
    <div style="overflow:auto;max-height:260px;margin-top:8px"><table><thead><tr><th>Roll</th><th>Name</th><th>Set</th><th>Right</th><th>Wrong</th><th>Blank</th><th>Marks</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${E(r.roll)}</td><td>${E(r.name)}</td><td>${r.set}</td><td>${r.ok}</td><td>${r.wr}</td><td>${r.na}</td><td>${r.tm}/${r.mx}</td></tr>`).join('')}</tbody></table></div>
    <div class="actions" style="margin-top:10px"><button onclick="spImportMcq('${pid}')" ${rows.length?'':'disabled'}>✅ Import ${rows.length} result(s)</button></div>`;
  }catch(err){$('spMcqPrev').innerHTML=`<div class="notice">Could not read the file: ${E(err.message)}</div>`}};r.readAsArrayBuffer(f);
};
window.spImportMcq=async function(pid){
  const rows=window._spMcqRows||[],P=window._spMcqP;if(!rows.length)return;const st=$('spMcqPrev');
  try{
    st.insertAdjacentHTML('beforeend','<div id="spProg" class="small" style="margin-top:8px">Importing…</div>');
    const rolls=rows.map(r=>r.roll);
    for(let i=0;i<rolls.length;i+=100){const {error}=await sb.from('school_paper_results').delete().eq('paper_id',pid).eq('teacher_id',teacher.id).in('roll_no',rolls.slice(i,i+100));if(error)throw error}
    const ins=rows.map(r=>({teacher_id:teacher.id,paper_id:pid,set_code:r.set,student_id:r.student_id,school_group_id:r.group,roll_no:r.roll,student_name:r.name,exam_code:r.exam,paper_title:P.title,total_marks:r.tm,max_marks:r.mx,correct:r.ok,incorrect:r.wr,not_attempted:r.na}));
    await sb.from('school_generated_question_papers').select('paper_config').eq('id',pid).eq('teacher_id',teacher.id).single().then(async({data})=>{if(data){await sb.from('school_generated_question_papers').update({paper_config:Object.assign({},data.paper_config||{},{setsLocked:true})}).eq('id',pid).eq('teacher_id',teacher.id)}}).catch(()=>{});
    const idByRoll=new Map();
    for(let i=0;i<ins.length;i+=100){const {data,error}=await sb.from('school_paper_results').insert(ins.slice(i,i+100)).select('id,roll_no');if(error)throw error;(data||[]).forEach(d=>idByRoll.set(d.roll_no,d.id))}
    const all=[];rows.forEach(r=>r.ans.forEach(a=>all.push({result_id:idByRoll.get(r.roll),teacher_id:teacher.id,paper_id:pid,student_id:r.student_id,school_group_id:r.group,set_code:r.set,...a})));
    for(let i=0;i<all.length;i+=500){const {error}=await sb.from('school_paper_answers').insert(all.slice(i,i+500));if(error)throw error;$('spProg').textContent=`Importing… ${Math.min(i+500,all.length)}/${all.length}`}
    $('spProg').innerHTML=`<div class="success"><b>Imported ${rows.length} result(s).</b> The report and Error Bank are updated.</div><button onclick="spReport('${pid}')">📈 Open Report</button> <button class="secondary" onclick="spDiscussion('${pid}')">📽 Create Discussion PDF</button>`;
  }catch(e){console.error(e);$('spProg').innerHTML=`<div class="notice">${E(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Import failed: '+e.message)}</div>`}
};

/* ---------- Descriptive grades (Good / Needs Improvement / Poor, per question) ---------- */
function parseGrade(v){const t=String(v||'').trim().toLowerCase();if(!t)return null;if(/^(g|good|2|a)$/.test(t))return 'GOOD';if(/^(ni|n\.i\.?|needs?( improvement)?|avg|average|1|b|improve)$/.test(t))return 'NEEDS_IMPROVEMENT';if(/^(p|poor|0|c|weak)$/.test(t))return 'POOR';return undefined}
window.spUploadDesc=async function(pid){
  const P=await loadPaper(pid);const dq=descQs(P);
  document.getElementById('app').innerHTML=`${header('📝 Descriptive Grades — '+E(P.title))}<div class="card">${dq.length?`<div class="notice"><b>One grade per student per question:</b> <b>Good</b>, <b>Needs Improvement</b> or <b>Poor</b> (also accepted: G / NI / P). Download the template for a group, fill the grades and upload it. Columns: Roll No, then ${dq.map(d=>'Q'+d.no).join(', ')}. A <b>Long format</b> (Roll No | Q No | Grade) is also accepted.</div>
    <div class="grid" style="margin-top:10px"><div><label>Group for the template</label><select id="spDGrp"><option value="">All students</option>${(groups||[]).map(g=>`<option value="${g.id}">${E(g.name)}</option>`).join('')}</select></div></div>
    <div class="actions" style="margin-top:10px"><button class="secondary" onclick="spDescTemplate('${pid}')">⬇ Download Template</button></div>
    <label style="margin-top:12px">Filled Excel</label><input type="file" accept=".xlsx,.xls,.csv" onchange="spReadDesc(event,'${pid}')"><div id="spDPrev" style="margin-top:12px"></div>`:'<div class="notice">This paper has no descriptive questions.</div>'}<div class="actions" style="margin-top:10px"><button class="secondary" onclick="spReport('${pid}')">← Report</button></div></div>`;
  window._spDP=P;
};
window.spDescTemplate=function(pid){
  const P=window._spDP,dq=descQs(P),g=$('spDGrp')?.value||'';if(!window.XLSX){skhLib('xlsx');return say('Excel library loading — try again.')}
  const list=(students||[]).filter(s=>!g||s.school_group_id===g).sort((a,b)=>String(a.roll_no).localeCompare(String(b.roll_no),undefined,{numeric:true}));
  const ws=XLSX.utils.aoa_to_sheet([['Roll No','Name',...dq.map(d=>'Q'+d.no)],...list.map(s=>[s.roll_no,s.full_name,...dq.map(()=>'')])]);
  const ws2=XLSX.utils.aoa_to_sheet([['Q No','Marks','Question','Allowed grades'],...dq.map(d=>[d.no,d.q.marks,String(d.q.question_text_en||d.q.question_text_as||'').replace(/\s+/g,' ').slice(0,300),'Good / Needs Improvement / Poor'])]);
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Grades');XLSX.utils.book_append_sheet(wb,ws2,'Questions');XLSX.writeFile(wb,'Descriptive_Grades_Template.xlsx');
};
window.spReadDesc=function(ev,pid){
  const f=ev.target.files?.[0];if(!f)return;if(!window.XLSX)return skhLib('xlsx').then(()=>spReadDesc(ev,pid));
  const r=new FileReader();r.onload=e=>{try{
    const P=window._spDP,dq=descQs(P),byNo=new Map(dq.map(d=>[d.no,d.q]));
    const wb=XLSX.read(e.target.result,{type:'array'}),raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:false});
    const out=[],bad=[],unmatched=new Set();
    raw.forEach((row,ri)=>{const H={};Object.keys(row).forEach(k=>H[norm(k)]=row[k]);const roll=String(H['roll no']||H['roll']||'').trim();if(!roll)return;const st=studentByRoll(roll);if(!st){unmatched.add(roll);return}
      const push=(no,g)=>{const q=byNo.get(Number(no));if(!q){bad.push(`Row ${ri+2}: Q${no} is not a descriptive question of this paper`);return}const gr=parseGrade(g);if(gr===null)return;if(gr===undefined){bad.push(`Row ${ri+2} Q${no}: "${g}" is not Good / Needs Improvement / Poor`);return}out.push({st,q,no:Number(no),grade:gr})};
      if(H['q no']!==undefined&&H['grade']!==undefined)push(String(H['q no']).replace(/\D/g,''),H['grade']);
      else Object.keys(H).forEach(k=>{const m=k.match(/^q\s*(\d+)$/);if(m)push(m[1],H[k])})});
    window._spDRows=out;const c=k=>out.filter(x=>x.grade===k).length;
    $('spDPrev').innerHTML=`<div class="success"><b>${out.length}</b> grade(s) ready — Good ${c('GOOD')} · Needs Improvement ${c('NEEDS_IMPROVEMENT')} · Poor ${c('POOR')}</div>${unmatched.size?`<div class="notice" style="margin-top:8px"><b>Roll numbers not found:</b> ${E([...unmatched].join(', '))}</div>`:''}${bad.length?`<div class="notice" style="margin-top:8px">${E(bad.slice(0,10).join('; '))}${bad.length>10?' …':''}</div>`:''}<div class="actions" style="margin-top:10px"><button onclick="spImportDesc('${pid}')" ${out.length?'':'disabled'}>✅ Import grades</button></div><div id="spDProg"></div>`;
  }catch(err){$('spDPrev').innerHTML=`<div class="notice">Could not read the file: ${E(err.message)}</div>`}};r.readAsArrayBuffer(f);
};
window.spImportDesc=async function(pid){
  const rows=window._spDRows||[],P=window._spDP;if(!rows.length)return;
  try{
    const payload=rows.map(x=>({teacher_id:teacher.id,paper_id:pid,student_id:x.st.id,school_group_id:x.st.school_group_id||null,roll_no:String(x.st.roll_no||''),question_id:x.q.id,qno:x.no,paper_title:P.title,grade:x.grade,marks:Number(x.q.marks||0),...qMeta(x.q)}));
    for(let i=0;i<payload.length;i+=500){const {error}=await sb.from('school_descriptive_grades').upsert(payload.slice(i,i+500),{onConflict:'paper_id,student_id,question_id'});if(error)throw error}
    $('spDProg').innerHTML=`<div class="success" style="margin-top:8px"><b>${payload.length} grade(s) saved.</b></div><button onclick="spReport('${pid}')">📈 Open Report</button>`;
  }catch(e){console.error(e);$('spDProg').innerHTML=`<div class="notice" style="margin-top:8px">${E(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Import failed: '+e.message)}</div>`}
};

/* ---------- Error Bank ---------- */
const EB={group:'',shared:true,minAtt:3,minPct:40,chapter:'',hots:false,kind:'',pick:new Set(),stu:''};
window.spErrorBank=async function(){
  try{
    if(!qbQuestions.length)await loadQuestionBank(true);
    const share=await sb.from('school_error_bank_share').select('*').eq('teacher_id',teacher.id);if(share.error)throw share.error;
    window._spShare=new Map((share.data||[]).map(x=>[x.school_group_id,x.shared]));
    document.getElementById('app').innerHTML=`${header('⚠ Error Bank')}<div class="card"><div class="notice small">Most missed first: questions your students get wrong (MCQ) or are graded <b>Poor / Needs Improvement</b> (descriptive). Each group has its own Error Bank. A group can be <b>shared</b> so other groups can use its errors too.</div>
    <div class="searchgrid" style="margin-top:10px"><div><label>Group</label><select id="ebGrp" onchange="spEbChange()"><option value="">All groups</option>${(groups||[]).map(g=>`<option value="${g.id}" ${g.id===EB.group?'selected':''}>${E(g.name)}</option>`).join('')}</select></div>
    <div><label>Min. answers</label><select id="ebAtt" onchange="spEbChange()">${[1,2,3,5,10].map(n=>`<option ${n===EB.minAtt?'selected':''}>${n}</option>`).join('')}</select></div>
    <div><label>Wrong at least</label><select id="ebPct" onchange="spEbChange()">${[0,20,30,40,50,60,70].map(n=>`<option value="${n}" ${n===EB.minPct?'selected':''}>${n}%</option>`).join('')}</select></div>
    <div><label>Chapter</label><select id="ebCh" onchange="spEbChange()">${qbChapterOptions(EB.chapter,true,'')}</select></div>
    <div><label>Type</label><select id="ebKind" onchange="spEbChange()"><option value="">MCQ + Descriptive</option><option value="MCQ">MCQ only</option><option value="DESC">Descriptive only</option></select></div></div>
    <div class="actions" style="margin-top:8px;align-items:center"><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="ebShared" ${EB.shared?'checked':''} onchange="spEbChange()"> Include groups that shared their Error Bank</label><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="ebHots" ${EB.hots?'checked':''} onchange="spEbChange()"> HOTS only</label>
    <span id="ebShareBox"></span><button class="secondary" onclick="spHub()">← Back</button></div></div><div id="ebList" class="card">Loading…</div>`;
    window._spEbRows=null;await spEbChange(true);
  }catch(e){console.error(e);say(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Could not open Error Bank: '+(e.message||e))}
};
window.spEbShareToggle=async function(on){const g=EB.group;if(!g)return;const {error}=await sb.from('school_error_bank_share').upsert({teacher_id:teacher.id,school_group_id:g,shared:on,updated_at:new Date().toISOString()},{onConflict:'teacher_id,school_group_id'});if(error)return say(error.message);_spShare.set(g,on);say(on?'This group’s Error Bank is now shared with all groups.':'Sharing switched off.')};
window.spEbChange=async function(first){
  EB.group=$('ebGrp')?.value||'';EB.minAtt=Number($('ebAtt')?.value||3);EB.minPct=Number($('ebPct')?.value||0);EB.chapter=$('ebCh')?.value||'';EB.kind=$('ebKind')?.value||'';EB.shared=!!$('ebShared')?.checked;EB.hots=!!$('ebHots')?.checked;
  $('ebShareBox').innerHTML=EB.group?`<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" ${_spShare.get(EB.group)?'checked':''} onchange="spEbShareToggle(this.checked)"> Share this group's Error Bank with all groups</label>`:'';
  try{
    if(!window._spEbRows){const ans=await fetchAll(()=>sb.from('school_paper_answers').select('question_id,school_group_id,is_correct,attempted,student_id,result_id').eq('teacher_id',teacher.id).order('id'));
      const rs=await fetchAll(()=>sb.from('school_paper_results').select('id,created_at').eq('teacher_id',teacher.id).order('id'));window._spEbT=new Map(rs.map(r=>[r.id,r.created_at||'']));
      const gr=await fetchAll(()=>sb.from('school_descriptive_grades').select('question_id,school_group_id,grade,student_id,created_at').eq('teacher_id',teacher.id).order('id'));window._spEbRows={ans,gr}}
    const {ans,gr}=window._spEbRows,okG=g=>!EB.group||g===EB.group||(EB.shared&&_spShare.get(g));
    const m=new Map();const get=id=>{let o=m.get(id);if(!o)m.set(id,o={n:0,bad:0,dn:0,dbad:0,sn:0,sbad:0,dsn:0,dsbad:0});return o};
    /* latest result of each student on each question: a student leaves the list once answered correctly later */
    const T=window._spEbT||new Map(),last=new Map(),lastD=new Map();
    ans.filter(a=>okG(a.school_group_id)).forEach(a=>{const k=a.question_id+'|'+a.student_id,t=T.get(a.result_id)||'',o=last.get(k);if(!o||t>=o.t)last.set(k,{q:a.question_id,t,bad:!a.is_correct})});
    gr.filter(a=>okG(a.school_group_id)).forEach(a=>{const k=a.question_id+'|'+a.student_id,t=a.created_at||'',o=lastD.get(k);if(!o||t>=o.t)lastD.set(k,{q:a.question_id,t,bad:a.grade!=='GOOD'})});
    last.forEach(v=>{const o=get(v.q);o.sn++;if(v.bad)o.sbad++});lastD.forEach(v=>{const o=get(v.q);o.dsn++;if(v.bad)o.dsbad++});
    ans.filter(a=>okG(a.school_group_id)).forEach(a=>{const o=get(a.question_id);o.n++;if(!a.is_correct)o.bad++});
    gr.filter(a=>okG(a.school_group_id)).forEach(a=>{const o=get(a.question_id);o.dn++;if(a.grade!=='GOOD')o.dbad++});
    const allowed=EB.chapter?qbDescendantIds(EB.chapter):null;const qmap=new Map(qbQuestions.map(q=>[q.id,q]));
    let rows=[...m.entries()].map(([id,o])=>{const q=qmap.get(id);if(!q)return null;const isM=String(q.question_type||'').toUpperCase()==='MCQ';const n=isM?o.n:o.dn,bad=isM?o.bad:o.dbad;const sn=isM?o.sn:o.dsn,sbad=isM?o.sbad:o.dsbad;return {q,n,bad,p:pct(bad,n),isM,sn,sbad,sp:pct(sbad,sn)}}).filter(Boolean)
      .filter(r=>r.n>=EB.minAtt&&r.p>=EB.minPct&&(!allowed||allowed.has(r.q.chapter_id))&&(!EB.hots||r.q.cognitive_level==='HOTS')&&(!EB.kind||(EB.kind==='MCQ'?r.isM:!r.isM))).sort((a,b)=>b.sp-a.sp||b.sbad-a.sbad||b.p-a.p||b.n-a.n);
    window._spEbShown=rows;
    $('ebList').innerHTML=`<div class="actions" style="align-items:center"><b>${rows.length} question(s)</b><button class="secondary" onclick="spEbAll(true)">Select all</button><button class="secondary" onclick="spEbAll(false)">Clear</button><span id="ebCnt" class="small muted"></span></div>
    <div class="grid" style="margin:10px 0"><div><label>Paper title</label><input id="ebTitle" value="Error Bank Practice Paper"></div><div><label>Medium</label><select id="ebLang"><option value="EN">English</option><option value="AS">Assamese</option><option value="BOTH">English + Assamese</option></select></div><div style="display:flex;align-items:end;gap:6px"><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="ebSim" checked> Use a similar question (same Variation Group) instead of the same one</label></div></div>
    <div class="actions"><button onclick="spEbPaper()">📄 Generate paper from selected (4 sets)</button><button class="secondary" onclick="spEbExcel()">⬇ Excel</button></div>
    <div style="overflow:auto;margin-top:10px"><table><thead><tr><th></th><th>Question</th><th>Chapter</th><th>Type</th><th>Marks</th><th>Level</th><th>Answered</th><th>Wrong / Weak</th><th>Students still wrong</th></tr></thead><tbody>${rows.map(r=>{const ch=qbChapters.find(c=>c.id===r.q.chapter_id);return `<tr><td><input type="checkbox" ${EB.pick.has(r.q.id)?'checked':''} onchange="spEbTick('${r.q.id}',this.checked)"></td><td class="qb-math-cell">${mathCell(r.q.question_text_en||r.q.question_text_as)}</td><td>${ch?E(qbChapterCode(ch)+'. '+ch.chapter_name):''}</td><td>${E(r.q.question_type)}</td><td>${r.q.marks}</td><td>${E(r.q.cognitive_level||'')}</td><td>${r.n}</td><td style="background:${barCss(100-r.p)}"><b>${r.p}%</b> (${r.bad})</td><td style="background:${barCss(100-r.sp)}"><b>${r.sbad} of ${r.sn}</b> (${r.sp}%)</td></tr>`}).join('')||'<tr><td colspan="9" class="muted">No questions match. Upload OMR results / grades first, or lower the filters.</td></tr>'}</tbody></table></div>`;
    spEbCnt();typeset($('ebList'));
  }catch(e){console.error(e);$('ebList').innerHTML=`<div class="notice">${E(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:e.message)}</div>`}
};
function spEbCnt(){const e=$('ebCnt');if(e)e.textContent=EB.pick.size+' selected'}
window.spEbTick=(id,on)=>{on?EB.pick.add(id):EB.pick.delete(id);spEbCnt()};
window.spEbAll=on=>{(window._spEbShown||[]).forEach(r=>on?EB.pick.add(r.q.id):EB.pick.delete(r.q.id));spEbChange()};
window.spEbExcel=function(){if(!window.XLSX){skhLib('xlsx');return say('Excel library loading — try again.')}const rows=window._spEbShown||[];if(!rows.length)return say('Nothing to export.');
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Question','Chapter','Type','Marks','Level','Answered','Wrong/Weak %','Wrong/Weak count','Students still wrong','Students tried','Students wrong %'],...rows.map(r=>{const ch=qbChapters.find(c=>c.id===r.q.chapter_id);return [r.q.question_text_en||r.q.question_text_as,ch?qbChapterCode(ch)+'. '+ch.chapter_name:'',r.q.question_type,r.q.marks,r.q.cognitive_level,r.n,r.p,r.bad,r.sbad,r.sn,r.sp]})]),'Error Bank');XLSX.writeFile(wb,'Error_Bank.xlsx')};

/* per-student error list (from a report row) */
window.spStudentErrors=async function(sid){
  try{
    const s=(students||[]).find(x=>x.id===sid);
    const ans=await fetchAll(()=>sb.from('school_paper_answers').select('question_id,is_correct,paper_id').eq('student_id',sid).eq('teacher_id',teacher.id).eq('is_correct',false).order('id'));
    const gr=await fetchAll(()=>sb.from('school_descriptive_grades').select('question_id,grade').eq('student_id',sid).eq('teacher_id',teacher.id).neq('grade','GOOD').order('id'));
    const ids=[...new Set([...ans.map(a=>a.question_id),...gr.map(g=>g.question_id)])];const qmap=new Map(qbQuestions.map(q=>[q.id,q]));
    const rows=ids.map(id=>qmap.get(id)).filter(Boolean);EB.pick=new Set(rows.map(q=>q.id));
    document.getElementById('app').innerHTML=`${header('⚠ Personal Error Bank — '+E(s?.full_name||''))}<div class="card"><div class="actions"><button onclick="spEbPaperFor()">📄 Generate remedial paper (4 sets)</button><button class="secondary" onclick="history.back?spHub():0">← Papers</button></div><div class="grid" style="margin-top:8px"><div><label>Paper title</label><input id="ebTitle" value="Remedial Practice — ${E(s?.full_name||'')}"></div><div><label>Medium</label><select id="ebLang"><option value="EN">English</option><option value="AS">Assamese</option><option value="BOTH">English + Assamese</option></select></div><div style="display:flex;align-items:end"><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="ebSim" checked> Similar question (same Variation Group)</label></div></div></div>
    <div class="card"><b>${rows.length} question(s) to revise</b><div style="overflow:auto;margin-top:8px"><table><thead><tr><th>Question</th><th>Type</th><th>Marks</th></tr></thead><tbody>${rows.map(q=>`<tr><td class="qb-math-cell">${mathCell(q.question_text_en||q.question_text_as)}</td><td>${E(q.question_type)}</td><td>${q.marks}</td></tr>`).join('')||'<tr><td colspan="3" class="muted">No errors recorded.</td></tr>'}</tbody></table></div></div>`;typeset(document.getElementById('app'));
  }catch(e){say('Could not load: '+(e.message||e))}
};
window.spEbPaperFor=()=>spEbPaper();

/* ---------- Generate paper from Error Bank ---------- */
window.spEbPaper=async function(){
  const ids=[...EB.pick];if(!ids.length)return say('Select at least one question.');
  try{
    if(!qbQuestions.length)await loadQuestionBank(true);await qbEnsureDetails();
    const sim=!!$('ebSim')?.checked,lang=$('ebLang')?.value||'EN',title=$('ebTitle')?.value.trim()||'Error Bank Practice Paper';
    const byId=new Map(qbQuestions.map(q=>[q.id,q])),chosen=[],used=new Set();let swapped=0;
    ids.forEach(id=>{let q=byId.get(id);if(!q)return;
      if(sim&&q.variation_group){const c=qbQuestions.filter(x=>x.id!==q.id&&!qbIsOld(x)&&!qbIsModelSet(x)&&x.variation_group===q.variation_group&&x.question_type===q.question_type&&Number(x.marks)===Number(q.marks)&&!ids.includes(x.id)&&!used.has(x.id));if(c.length){q=c[Math.floor(Math.random()*c.length)];swapped++}}
      if(!used.has(q.id)){used.add(q.id);chosen.push(q)}});
    const ok=new Set(chosen.map(q=>q.id)),sub=schoolSubjectName(chosen[0]?.subject_id)||'Mathematics';
    const paper={selected:chosen,blocks:(qbBlocks||[]).filter(b=>ok.has(b.question_id)),opts:(qbOptions||[]).filter(o=>ok.has(o.question_id)),lang,total:chosen.reduce((a,q)=>a+Number(q.marks||0),0),report:[],chapterRules:[],chapterMarks:{},fixedIds:[],title,className:'',subject:sub,duration:''};
    paper.sets=makeSets(chosen);window._generatedBankPaper=paper;
    const saved=await saveSchoolGeneratedPaper(paper);if(saved){paper.historyId=saved.id;await gpPersistPaper()}
    document.getElementById('app').innerHTML=`${header('📄 '+E(title))}<div class="card"><div id="gpResult"><div class="success"><b>Paper generated:</b> ${chosen.length} questions = ${paper.total} marks.${swapped?` ${swapped} replaced by a similar question from the same Variation Group.`:''}${saved?' <b>Saved to Previous Papers.</b>':' <span class="small">Could not be saved to history (run the generated-paper migration).</span>'}</div><div class="actions" style="margin-top:10px"><button onclick="gpReviewPaper()">✏ Review &amp; Edit Paper</button><button class="secondary" onclick="previewBankPaper()">👁 PDF Options (+ 4 sets)</button><button class="secondary" onclick="spErrorBank()">← Error Bank</button></div></div></div>`;
  }catch(e){console.error(e);say('Could not generate the paper: '+(e.message||e))}
};

/* ---------- hook into the existing generator / history screens ---------- */
const _pbp=window.previewBankPaper;
window.previewBankPaper=function(){_pbp.apply(this,arguments);const p=window._generatedBankPaper;if(!p)return;spEnsureSets(p,true);const c=$('gpPdfOutputCard');if(c&&!$('spSetBar'))c.insertAdjacentHTML('beforeend',spSetBarHtml())};
window.spOpenSets=async function(id){
  try{if(!qbChapters.length)await loadQuestionBank(true);const p=await getPreviousSchoolPaper(id);restoreSchoolPaperSnapshot(p);spEnsureSets(window._generatedBankPaper,true);
    let o=$('spSetModal');if(!o){o=document.createElement('div');o.id='spSetModal';o.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';document.body.appendChild(o)}
    o.innerHTML=`<div style="background:#fff;border-radius:14px;padding:18px;max-width:760px;width:100%"><div style="display:flex;justify-content:space-between;gap:10px"><h3 style="margin:0">${E(window._generatedBankPaper.title)}</h3><button class="secondary" onclick="document.getElementById('spSetModal').remove()">✕</button></div>${spSetBarHtml()}</div>`;
  }catch(e){say('Could not open the sets: '+(e.message||e))}
};

/* ---------- locked paper: no structural changes in Review & Edit ---------- */
const locked=()=>!!window._generatedBankPaper?.setsLocked;
const LMSG='🔒 This paper\'s sets are locked (already printed / results imported). Removing, replacing or adding questions, or changing a correct answer, would make the printed copies and OMR keys wrong. Unlock the sets first, or create a new paper (Duplicate).';
const _rm=window.gpRvRemove;window.gpRvRemove=function(){if(locked())return say(LMSG);return _rm.apply(this,arguments)};
const _pk=window.gpRvPicker;window.gpRvPicker=function(){if(locked())return say(LMSG);return _pk.apply(this,arguments)};
const _es=window.gpRvEditSave;
window.gpRvEditSave=function(id){
  const p=window._generatedBankPaper;
  if(p&&p.setsLocked){const q=p.selected.find(x=>x.id===id);
    if(q&&isMcq(q)){const os=p.opts.filter(o=>o.question_id===id).sort((a,b)=>Number(a.display_order||0)-Number(b.display_order||0)),cur=os.findIndex(o=>o.is_correct),r=document.querySelector('input[name="gpEdCorrect"]:checked');
      if(r&&cur>=0&&Number(r.value)!==cur)return say('🔒 Sets are locked: the correct option of an MCQ cannot be changed (it would change the OMR key). Typo fixes in the text are allowed.')}}
  return _es.apply(this,arguments);
};
const _rr=window.gpRvRender;
window.gpRvRender=function(){_rr.apply(this,arguments);if(!locked())return;const m=document.getElementById('gpReviewModal');
  if(m&&!document.getElementById('spLockNote'))(m.firstElementChild||m).insertAdjacentHTML('afterbegin','<div id="spLockNote" class="notice" style="margin:8px 0"><b>🔒 Sets locked.</b> You can fix typos and explanations, but Remove / Replace / Add and changing an MCQ\'s correct option are blocked.</div>')};

/* ---------- Class discussion PDF after OMR import (JNVST-style: one wide page per question) ---------- */
window.spDiscussion=async function(pid){
  try{
    const P=await loadPaper(pid);
    const res=await fetchAll(()=>sb.from('school_paper_results').select('*').eq('paper_id',pid).eq('teacher_id',teacher.id).order('roll_no'));
    if(!res.length)return say('Import the OMR result first, then create the discussion PDF.');
    window._spDisc={P,res};
    const old=$('spDiscDlg');if(old)old.remove();const d=document.createElement('div');d.id='spDiscDlg';
    d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
    const opt=(id,t,c)=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="${id}" type="checkbox" style="width:auto" ${c?'checked':''}> ${t}</label>`;
    d.innerHTML=`<div class="card" style="max-width:560px;width:100%;margin:0;max-height:92vh;overflow:auto"><h2 style="margin-top:0">📽 Class discussion PDF</h2>
    <p class="small muted" style="margin-top:0">One wide page per MCQ in big letters: how many chose each option, the question number in every set, and who was wrong, skipped or right. Print window → Save as PDF.</p>
    <label>Page shape</label><select id="sdShape"><option value="wide">16:9 widescreen (projector / smart board)</option><option value="a4">A4 landscape</option></select>
    <label>Medium</label><select id="sdLang"><option value="EN" ${P.lang==='EN'?'selected':''}>English</option><option value="AS" ${P.lang==='AS'?'selected':''}>Assamese</option><option value="BOTH" ${P.lang==='BOTH'?'selected':''}>English + Assamese</option></select>
    <label>Questions</label><select id="sdWhich"><option value="mist">Only questions someone got wrong or skipped</option><option value="all">All MCQs</option></select>
    <label>Order</label><select id="sdOrder"><option value="most">Most mistakes first</option><option value="paper">Paper order (Set A numbering)</option></select>
    <div style="margin-top:6px">${opt('sdAns','Mark the correct answer',1)}${opt('sdCount','Show how many chose each option',1)}${opt('sdNames','Show names of students who were wrong / skipped',1)}${opt('sdRight','Show names of students who answered correctly',0)}${opt('sdExpl','Add an answer + explanation page after each question',1)}${opt('sdGen','✨ Generate missing explanations (AI) before creating the PDF',0)}${opt('sdSave','↳ Save generated explanations to the Question Bank (check them later)',0)}${opt('sdSpace','Leave writing space for the pen tablet',0)}${opt('sdSum','Add a chapter-wise summary page',1)}</div>
    <label style="margin-top:8px">Group</label><select id="sdGrp" onchange="spDiscStudents()"><option value="">All groups</option>${(groups||[]).filter(g=>res.some(r=>r.school_group_id===g.id)).map(g=>`<option value="${g.id}">${E(g.name)}</option>`).join('')}</select>
    <div id="sdStu" style="max-height:150px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;padding:6px;margin-top:6px"></div>
    <div class="actions" style="margin-top:14px"><button onclick="spDiscGo()">📽 Create PDF</button><button class="secondary" onclick="document.getElementById('spDiscDlg').remove()">Cancel</button></div><div id="sdMsg" class="small muted"></div></div>`;
    document.body.appendChild(d);spDiscStudents();
  }catch(e){console.error(e);say(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Could not open: '+(e.message||e))}
};
window.spDiscStudents=function(){
  const g=$('sdGrp')?.value||'',D=window._spDisc;const rows=D.res.filter(r=>!g||r.school_group_id===g);
  $('sdStu').innerHTML=`<div class="small muted" style="margin-bottom:4px">Students included (${rows.length})</div>`+rows.map(r=>`<label style="display:flex;gap:6px;align-items:center;margin:2px 0;font-size:13px"><input type="checkbox" class="sdPick" value="${r.student_id||r.roll_no}" checked style="width:auto"> ${E(r.roll_no)} · ${E(r.student_name||'')}</label>`).join('');
};
window.spDiscGo=async function(){
  const D=window._spDisc;if(!D)return;const picked=new Set([...document.querySelectorAll('.sdPick:checked')].map(x=>x.value));
  if(!picked.size){$('sdMsg').textContent='Tick at least one student.';return}
  const cfg={shape:$('sdShape').value,lang:$('sdLang').value,which:$('sdWhich').value,order:$('sdOrder').value,ans:$('sdAns').checked,count:$('sdCount').checked,names:$('sdNames').checked,right:$('sdRight').checked,expl:$('sdExpl').checked||$('sdGen').checked,gen:$('sdGen').checked,save:$('sdSave').checked,space:$('sdSpace').checked,sum:$('sdSum').checked};
  $('sdMsg').textContent='Preparing…';
  try{
    const ans=await fetchAll(()=>sb.from('school_paper_answers').select('*').eq('paper_id',D.P.id).eq('teacher_id',teacher.id).order('id'));
    const res=D.res.filter(r=>picked.has(r.student_id||r.roll_no));const ids=new Set(res.map(r=>r.id));
    if(cfg.gen){const warn=await genExplanations(D.P,ans.filter(a=>ids.has(a.result_id)),cfg);if(warn&&warn.length)say('⚠ AI could not confirm the key of: '+warn.join(', ')+'. Check these questions in the bank.')}
    const _f=fillAs(D.P.opts);let html;try{html=discHtml(D.P,res,ans.filter(a=>ids.has(a.result_id)),cfg)}finally{undoAs(_f)}
    if(!html)return $('sdMsg').textContent='No question matches (nobody got any wrong?). Choose "All MCQs".';
    $('spDiscDlg').remove();
    const extra=cfg.shape==='a4'?'@page{size:297mm 210mm;margin:0}#qbPrintStage .dq-page{height:210mm}':'';
    await qbOpenPrintWindow('Discussion PDF',html,DD_CSS+DISC_CSS+extra);
  }catch(e){console.error(e);$('sdMsg').textContent='Failed: '+(e.message||e)}
};
const DISC_CSS=`
#qbPrintStage .dq-opt{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
#qbPrintStage .dq-opt .ot{flex:1;min-width:0}
#qbPrintStage .dq-opt .cnt{flex:none;text-align:right;font-weight:700;font-size:.62em;line-height:1.15;color:#1f3a5f;white-space:nowrap}
#qbPrintStage .dq-opt.ok .cnt{color:#127a3d}
#qbPrintStage .dq-opt .bar{display:block;height:5px;border-radius:3px;background:#d2dbe8;margin-top:3px;position:relative;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#qbPrintStage .dq-opt .bar i{display:block;height:5px;border-radius:3px;background:#5b7fb3;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#qbPrintStage .dq-opt.ok .bar i{background:#1a9b4b}
#qbPrintStage .dq-stat{font-weight:700}
#qbPrintStage .dq-people{margin-top:10px;font-size:24px;line-height:1.4;flex:1;min-height:0;overflow:hidden}
#qbPrintStage .dq-people .row{display:flex;gap:6px;align-items:baseline;margin:1px 0}
#qbPrintStage .dq-people .tag{flex:none;font-weight:700;border-radius:6px;padding:0 10px;font-size:.8em;color:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#qbPrintStage .dq-people .tag.w{background:#c0392b}#qbPrintStage .dq-people .tag.s{background:#8a6d1d}#qbPrintStage .dq-people .tag.r{background:#1a9b4b}
#qbPrintStage .dq-people .nm{display:flex;flex-wrap:wrap;gap:2px 22px}
#qbPrintStage .dq-people .nm span{white-space:nowrap}
#qbPrintStage .dq-sum{width:100%;border-collapse:collapse;font-size:17px;margin-top:6px}
#qbPrintStage .dq-sum td,#qbPrintStage .dq-sum th{border-bottom:1px solid #d5dbe5;padding:3px 8px;text-align:left}
#qbPrintStage .dq-sum .pb{width:40%}#qbPrintStage .dq-sum .pb span{display:block;height:11px;border-radius:5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
`;
function discHtml(P,res,ans,cfg){
  const lang=cfg.lang,optsOf=id=>(P.opts||[]).filter(o=>o.question_id===id).sort((a,b)=>Number(a.display_order||0)-Number(b.display_order||0));
  const blocksOf=id=>(P.blocks||[]).filter(b=>b.question_id===id).sort((a,b)=>Number(a.block_order||0)-Number(b.block_order||0));
  const orderA=orderFor(P,'A')||[];const posA=new Map(orderA.map((q,i)=>[q.id,i+1]));
  const by=new Map();ans.forEach(a=>{let o=by.get(a.question_id);if(!o)by.set(a.question_id,o=[]);o.push(a)});
  const nm=a=>{const r=res.find(x=>x.id===a.result_id);return r?`${r.roll_no} ${String(r.student_name||'').split(' ')[0]}`:''};
  let items=orderA.map(q=>{const rows=by.get(q.id)||[];const right=rows.filter(a=>a.is_correct),skipped=rows.filter(a=>!a.attempted),wrong=rows.filter(a=>a.attempted&&!a.is_correct);
    const setNos=[...new Map(rows.map(a=>[a.set_code,a.qno])).entries()].sort((x,y)=>String(x[0]).localeCompare(y[0]));
    return {q,rows,right,skipped,wrong,setNos,n:posA.get(q.id)}}).filter(x=>x.rows.length);
  if(cfg.which==='mist')items=items.filter(x=>x.wrong.length+x.skipped.length>0);
  if(cfg.order==='most')items.sort((a,b)=>(b.wrong.length+b.skipped.length)/b.rows.length-(a.wrong.length+a.skipped.length)/a.rows.length||a.n-b.n);
  if(!items.length)return '';
  const pages=[];const tot=res.reduce((a,r)=>a+(r.max_marks?r.total_marks/r.max_marks:0),0)/res.length*100;
  const setsUsed=SETS.map(c=>c+' '+res.filter(r=>r.set_code===c).length).join(' · ');
  pages.push(`<div class="dq-page"><div class="dq-title"><div class="brand">SWARUP SIR'S KNOWLEDGE HUB</div><h1>${E(P.title)} — Discussion</h1><p>${res.length} students · class average ${tot.toFixed(1)}%</p><p>${items.length} question${items.length>1?'s':''} to discuss · Sets: ${E(setsUsed)}</p></div></div>`);
  if(cfg.sum){const chm=new Map();ans.forEach(a=>{const k=a.chapter_name||'—';let o=chm.get(k);if(!o)chm.set(k,o={n:0,ok:0});o.n++;if(a.is_correct)o.ok++});
    pages.push(`<div class="dq-page"><div class="dq-top"><span>Chapter-wise result (MCQ)</span><span>${res.length} students</span></div><table class="dq-sum"><thead><tr><th>Chapter</th><th>% correct</th><th class="pb"></th></tr></thead><tbody>${[...chm.entries()].sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).map(([k,o])=>{const p=pct(o.ok,o.n);return `<tr><td>${E(k)}</td><td><b>${p}%</b></td><td class="pb"><span style="width:${p}%;background:${p<40?'#e74c3c':p<60?'#f0b429':'#2ecc71'}"></span></td></tr>`}).join('')}</tbody></table></div>`)}
  items.forEach(it=>{
    const q=it.q,os=optsOf(q.id),bs=blocksOf(q.id),N=it.rows.length;
    let qt=ddBi(lang,q.question_text_en,q.question_text_as);if(!qt)qt=bs.filter(b=>b.block_type==='TEXT').map(b=>ddBi(lang,b.text_en,b.text_as)).filter(Boolean).join('<br>');
    const optT=o=>lang==='BOTH'?(qbSameBilingualText(o.option_text_en,o.option_text_as)?ddText(o.option_text_en):ddBi('BOTH',o.option_text_en,o.option_text_as)):(lang==='AS'?ddText(o.option_text_as||o.option_text_en):ddText(o.option_text_en||o.option_text_as));
    const imgs=qbPickPaperImages(bs,lang),fig=imgs.length?`<div class="dq-fig" style="width:7cm">${imgs.map(b=>`<img src="${E(b.image_url)}" alt="" style="max-height:5cm">`).join('')}</div>`:'';
    const raw=v=>String(v??'').replace(/<[^>]+>/g,'');
    const len=raw(qt).length+os.reduce((s,o)=>s+raw(optT(o)).length*0.55,0);const fs=ddFs(len*1.45,!!imgs.length);
    const key=keyOf(q,P.opts),cnt={A:0,B:0,C:0,D:0,blank:0};it.rows.forEach(a=>{const m=String(a.marked||'').toUpperCase();if(!a.attempted)cnt.blank++;else if(cnt[m]!==undefined)cnt[m]++});
    const ch=qbChapters.find(c=>c.id===q.chapter_id);const tag=ch?E(qbChapterCode(ch)+'. '+ch.chapter_name):'';
    const optHtml=os.length?`<div class="dq-opts">${os.map((o,k)=>{const lab=String(o.option_label||String.fromCharCode(65+k)).toUpperCase(),ok=cfg.ans&&lab===key;const c=cnt[lab]||0;
      return `<div class="dq-opt ${ok?'ok':''}"><div class="ot"><b>${E(lab)}.</b>${optT(o)}${ok?' ✔':''}${cfg.count?`<span class="bar"><i style="width:${pct(c,N)}%"></i></span>`:''}</div>${cfg.count?`<div class="cnt">${c}<br>${pct(c,N)}%</div>`:''}</div>`}).join('')}</div>`:'';
    const nameRows=(cls,lab,list,withOpt)=>list.length?`<div class="row"><span class="tag ${cls}">${lab} ${list.length}</span><div class="nm">${list.map(a=>`<span>${E(nm(a))}${withOpt&&a.marked?' ('+E(a.marked)+')':''}</span>`).join('')}</div></div>`:'';
    const people=cfg.names||cfg.right?`<div class="dq-people">${cfg.names?nameRows('w','✖ Wrong',it.wrong,true)+nameRows('s','➖ Skipped',it.skipped,false):''}${cfg.right?nameRows('r','✔ Correct',it.right,false):''}</div>`:'';
    const setTxt=it.setNos.map(([c,n])=>`Set ${c} Q${n}`).join(' · ');
    pages.push(`<div class="dq-page ${fs}"><div class="dq-top"><span>${tag}</span><span>${setTxt} &nbsp;·&nbsp; <span class="dq-stat">${pct(it.right.length,N)}% correct (${it.right.length}/${N})</span></span></div><div class="dq-main">${fig}<div class="dq-q"><span class="dq-num">${it.n}.</span>${qt}</div>${optHtml}</div>${people}${cfg.space?'<div class="dq-write" style="max-height:30mm"><span>Discussion</span></div>':''}</div>`);
    if(cfg.expl){const expl=ddText(q.explanation||'');
      pages.push(`<div class="dq-page ${ddFs(len*1.25,!!imgs.length)}"><div class="dq-top ans"><span>${tag}</span><span>ANSWER · ${setTxt}</span></div><div class="dq-main">${fig}<div class="dq-q" style="font-weight:500"><span class="dq-num">${it.n}.</span>${qt}</div>${optHtml}<div><span class="dq-badge">Answer: ${E(key||'—')}</span></div></div><div class="dq-exp"><div class="lbl">EXPLANATION</div>${expl||'<span style="color:#888">No explanation added in the Question Bank.</span>'}</div></div>`)}
  });
  return pages.join('');
}
window.spDiscHtml=discHtml;
window.spDiscCss=DISC_CSS;

/* ---------- Assamese fallback for stock options (e.g. "None of these") when the bank has no Assamese text ---------- */
const AS_STOCK=[
 [/^none of (these|the above|them)$/,'ইয়াৰ কোনোটোৱেই নহয়'],[/^all of (these|the above|them)$/,'ওপৰৰ সবকেইটাই'],
 [/^(both|all) (of )?(a|\(a\)) and (b|\(b\))( are (true|correct))?$/,'(A) আৰু (B) দুয়োটা'],
 [/^both \((i|ii|iii|iv)\) and \((i|ii|iii|iv)\)( are (true|correct))?$/,m=>`(${m[1]}) আৰু (${m[2]}) দুয়োটা`],
 [/^neither \((i|ii|iii)\) nor \((i|ii|iii)\)$/,m=>`(${m[1]}) বা (${m[2]}) কোনোটোৱেই নহয়`],
 [/^(i|ii|iii) only$/,m=>`কেৱল (${m[1]})`],[/^cannot be determined$/,'নিৰ্ণয় কৰিব নোৱাৰি'],[/^not defined$/,'সংজ্ঞাবদ্ধ নহয়'],
 [/^(true)$/,'শুদ্ধ'],[/^(false)$/,'অশুদ্ধ'],[/^(yes)$/,'হয়'],[/^(no)$/,'নহয়']
];
window.spAsOpt=function(en){
  const t=String(en||'').trim().replace(/[.\s]+$/,'').toLowerCase().replace(/\s+/g,' ');if(!t)return '';
  for(const [re,out] of AS_STOCK){const mm=t.match(re);if(mm)return typeof out==='function'?out(mm):out}
  return '';
};
function fillAs(opts){const done=[];(opts||[]).forEach(o=>{if(o&&!String(o.option_text_as||'').trim()){const a=spAsOpt(o.option_text_en);if(a){o.option_text_as=a;done.push(o)}}});return done}
function undoAs(done){done.forEach(o=>{o.option_text_as=null})}
function wrapFill(name,getOpts){const f=window[name];if(typeof f!=='function')return;window[name]=async function(){const done=fillAs(getOpts());try{return await f.apply(this,arguments)}finally{undoAs(done)}}}
wrapFill('previewQuestionPaper',()=>window._generatedBankPaper?.opts);
wrapFill('previewModelAnswerKey',()=>window._generatedBankPaper?.opts);
wrapFill('ddCreate',()=>qbOptions);
const _dh=discHtml;window.spDiscHtml=function(P){const d=fillAs(P.opts);try{return _dh.apply(this,arguments)}finally{undoAs(d)}};
window.spDiscHtmlInner=_dh;

/* ---------- AI explanations for the Discussion PDF ---------- */
async function genExplanations(P,ans,cfg){
  const need=new Set();const by=new Map();ans.forEach(a=>{let o=by.get(a.question_id);if(!o)by.set(a.question_id,o={bad:0});if(!a.is_correct)o.bad++});
  P.selected.filter(isMcq).forEach(q=>{const o=by.get(q.id);if(!o)return;if(cfg.which==='mist'&&!o.bad)return;if(!String(q.explanation||'').trim())need.add(q.id)});
  const list=P.selected.filter(q=>need.has(q.id));if(!list.length){$('sdMsg').textContent='All needed questions already have explanations.';return []}
  const optsOf=id=>(P.opts||[]).filter(o=>o.question_id===id).sort((a,b)=>Number(a.display_order||0)-Number(b.display_order||0));
  const txt=(en,as)=>cfg.lang==='AS'?(as||en||''):(en||as||'');
  const payload=list.map(q=>({id:q.id,text:txt(q.question_text_en,q.question_text_as),options:optsOf(q.id).map(o=>txt(o.option_text_en,o.option_text_as)),answer:keyOf(q,P.opts)}));
  const bad=[];let done=0;
  for(let i=0;i<payload.length;i+=6){
    $('sdMsg').textContent=`Generating explanations… ${done}/${payload.length}`;
    const {data,error}=await sb.functions.invoke('generate-explanations',{body:{questions:payload.slice(i,i+6),lang:cfg.lang}});
    if(error||data?.error)throw new Error('Explanation service: '+((data&&data.error)||error.message)+' (deploy the generate-explanations function and set ANTHROPIC_API_KEY — see README)');
    for(const r of data.results||[]){
      const q=list.find(x=>x.id===r.id);if(!q||!r.explanation)continue;q.explanation=r.explanation;done++;
      if(r.key_ok===false){const k=P.selected.findIndex(x=>x.id===q.id);bad.push('Q'+(orderFor(P,'A').findIndex(x=>x.id===q.id)+1))}
      if(cfg.save){try{await sb.from('school_question_bank_questions').update({explanation:r.explanation}).eq('id',q.id).eq('teacher_id',teacher.id)}catch(_){}}
    }
  }
  $('sdMsg').textContent=`Generated ${done} explanation(s).`;return bad;
}
})();
