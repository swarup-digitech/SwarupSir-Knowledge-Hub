/* Swarup Sir's Knowledge Hub — V61 School Course: design a question paper from a subject blueprint.
 * Blueprint = chapters (rows) x objective (Knowledge / Understanding / Application / Skill=HOTS) x marks (1,2,3,4,5) -> number of questions.
 * 1-mark questions are MCQs. Needs sql/school/V61_BLUEPRINTS.sql. Loaded by teacher-dashboard.html (optional). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const SQLMSG='Run sql/school/V61_BLUEPRINTS.sql in Supabase → SQL Editor once, then refresh.';
const OBJ=[['Knowledge','Knowledge'],['Understanding','Understanding'],['Application','Application'],['Skill','HOTS']]; // [column label, bank cognitive level]
const MARKS=[1,2,3,4,5];
// other names used in board blueprints (English: Comprehension, Expression) -> template column label
const ALIAS={comprehension:'Understanding',expression:'Application',hots:'Skill'};
let VSA=false; // allow 1-mark Short (VSA) questions in place of MCQ
const NEAR={Knowledge:['Understanding','Application','HOTS'],Understanding:['Knowledge','Application','HOTS'],Application:['Understanding','HOTS','Knowledge'],HOTS:['Application','Understanding','Knowledge']};
const isMcq=q=>String(q.question_type||'').toUpperCase()==='MCQ';
const rootsOf=sid=>qbChapters.filter(c=>!c.parent_chapter_id&&(!c.subject_id||String(c.subject_id)===String(sid))).sort((a,b)=>String(qbChapterCode(a)).localeCompare(String(qbChapterCode(b)),undefined,{numeric:true}));
const subjName=id=>(schoolSubjects||[]).find(x=>String(x.id)===String(id))?.name||'';
function typeOk(q,m){const t=String(q.question_type||'').toUpperCase();if(Number(q.marks)!==m)return false;if(m===1)return t==='MCQ'||t==='FIB'||t==='TF'||t==='ONEWORD'||(VSA&&t==='SHORT');if(m===2)return t==='SHORT';if(m===3)return t==='SHORT'||t==='LONG';return t==='LONG'||t==='SHORT'}
function diffClass(q){const d=String(q.difficulty||'').toLowerCase();return /easy/.test(d)?'E':/hard|diff/.test(d)?'H':'A'}
let CUR={subject:'',list:[]};
async function load(sid){
  const {data,error}=await sb.from('school_blueprints').select('*').eq('teacher_id',teacher.id).eq('subject_id',sid).order('created_at',{ascending:false});
  if(error)throw error;return data||[];
}
/* ================= Blueprint manager (School Course -> Subjects -> Blueprint) ================= */
window.bpManager=async function(sid){
  try{
    if(!qbChapters.length)await loadQuestionBank(true);
    sid=sid||CUR.subject||schoolSubjects[0]?.id||'';CUR.subject=sid;
    const list=await load(sid);CUR.list=list;
    document.getElementById('app').innerHTML=`${header('📐 School Course — Blueprints')}<div class="card"><div class="grid"><div><label>Subject</label><select onchange="bpManager(this.value)">${schoolSubjectOptions(sid,false)}</select></div></div>
      <div class="notice small" style="margin-top:10px">A blueprint says, for each <b>chapter</b>, how many questions of each <b>objective</b> (Knowledge, Understanding, Application, Skill = HOTS) and <b>marks</b> (1, 2, 3, 4, 5) the paper must have. Download the template, fill in the <b>number of questions</b>, and upload it. 1-mark questions are MCQs.</div>
      <div class="actions" style="margin-top:10px"><button class="secondary" onclick="bpTemplate('${sid}')">⬇ Download Template for ${E(subjName(sid))}</button><button class="secondary" onclick="manageSchoolSubjects()">← Subjects</button></div>
      <h3>Upload a blueprint</h3><div class="grid"><div><label>Blueprint name</label><input id="bpName" placeholder="e.g. Annual Examination 90 marks"></div><div><label>Filled Excel</label><input type="file" accept=".xlsx,.xls" onchange="bpRead(event,'${sid}')"></div></div><div id="bpPrev" style="margin-top:10px"></div></div>
      <div class="card"><h3 style="margin-top:0">Saved blueprints — ${E(subjName(sid))}</h3>${list.length?list.map(b=>{const s=b.settings||{};const q=(b.cells||[]).reduce((a,c)=>a+Number(c.count||0),0);return `<div class="school-paper-history-row"><div style="flex:1"><b>${E(b.name)}</b><div class="small muted">${s.total_marks||'—'} marks · ${q} questions · ${new Date(b.created_at).toLocaleDateString('en-IN')}</div></div><button onclick="bpGenerate('${sid}','${b.id}')">📄 Generate Paper</button><button class="secondary" onclick="bpView('${b.id}')">👁 View</button><button class="secondary" onclick="bpDelete('${b.id}')">🗑 Delete</button></div>`}).join(''):'<div class="muted">No blueprint yet.</div>'}<div id="bpView" style="margin-top:10px"></div></div>`;
  }catch(e){console.error(e);say(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Could not open blueprints: '+(e.message||e))}
};
window.bpTemplate=async function(sid){
  if(!window.XLSX)await skhLib('xlsx');
  const head=['Chapter No','Chapter Name'];OBJ.forEach(([l])=>MARKS.forEach(m=>head.push(`${l} ${m}m`)));
  const rows=rootsOf(sid).map(c=>[qbChapterCode(c),c.chapter_name,...Array(OBJ.length*MARKS.length).fill('')]);
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([head,...rows]),'Blueprint');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Setting','Value'],['Total Marks',90],['Pass Marks',27],['Time','3 hours'],['Easy %',30],['Average %',60],['Hard %',10],['Internal options (number of 2/3-mark questions that get an OR question)',0]]),'Settings');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['How to fill'],['Each cell = NUMBER OF QUESTIONS of that objective and marks for that chapter. Example: Knowledge 1m = 2 means two 1-mark MCQs (Knowledge level).'],['Skill questions use the HOTS questions of your bank. For English blueprints you may name columns Comprehension (= Understanding) and Expression (= Application).'],['1-mark questions are MCQs. If the board blueprint says MCQ/VSA, tick the VSA option when generating.'],['Leave blank for 0. A cell may also be written as 1(2) = 1 mark, 2 questions.'],['Settings sheet: totals and difficulty split are checked against the grid.']]),'Guide');
  XLSX.writeFile(wb,`Blueprint_Template_${subjName(sid).replace(/\W+/g,'_')}.xlsx`);
};
function parseCell(v,m){const t=String(v==null?'':v).trim();if(!t)return 0;const mm=t.match(/^(\d+)\s*\(\s*(\d+)\s*\)$/);if(mm)return Number(mm[1])===m?Number(mm[2]):0;const n=Number(t);return Number.isFinite(n)&&n>0?Math.floor(n):0}
window.bpRead=function(ev,sid){
  const f=ev.target.files?.[0];if(!f)return;if(!window.XLSX)return skhLib('xlsx').then(()=>bpRead(ev,sid));
  const r=new FileReader();r.onload=e=>{try{
    const wb=XLSX.read(e.target.result,{type:'array'});const ws=wb.Sheets['Blueprint']||wb.Sheets[wb.SheetNames[0]];
    const raw=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false});const H=raw[0].map(h=>String(h||'').trim());
    const colIdx=[];H.forEach((h,i)=>{const m=h.match(/^(knowledge|understanding|comprehension|application|expression|skill|hots)\s*(\d)\s*m/i);if(m){const key=(ALIAS[m[1].toLowerCase()]||m[1]).toLowerCase();const o=OBJ.find(([l,lv])=>l.toLowerCase()===key||(key==='hots'&&lv==='HOTS'));colIdx.push({i,level:o[1],label:o[0],marks:Number(m[2])})}});
    if(!colIdx.length)throw new Error('No columns like "Knowledge 1m" found. Use the template.');
    const roots=rootsOf(sid),cells=[],errs=[];
    raw.slice(1).forEach((row,ri)=>{const no=String(row[0]||'').trim(),nm=String(row[1]||'').trim();if(!no&&!nm)return;
      const key=s=>String(s).replace(/^0+(?=\d)/,'').toLowerCase();
      const nz=x=>String(x||'').toLowerCase().replace(/\(.*?\)/g,' ').replace(/[^a-z0-9\u0980-\u09ff]+/g,' ').trim();
      const ch=roots.find(c=>nm&&nz(c.chapter_name)===nz(nm))||roots.find(c=>nm&&nz(nm).length>3&&(nz(c.chapter_name).includes(nz(nm))||nz(nm).includes(nz(c.chapter_name))&&nz(c.chapter_name).length>3))||(no?roots.find(c=>key(qbChapterCode(c))===key(no)):null);
      if(!ch){errs.push(`Row ${ri+2}: chapter "${no} ${nm}" not found in ${subjName(sid)}`);return}
      colIdx.forEach(c=>{const n=parseCell(row[c.i],c.marks);if(n)cells.push({chapter_id:ch.id,level:c.level,marks:c.marks,count:n})})});
    const S={};if(wb.Sheets['Settings']){XLSX.utils.sheet_to_json(wb.Sheets['Settings'],{header:1,defval:'',raw:false}).slice(1).forEach(r=>{const k=String(r[0]||'').toLowerCase();const v=r[1];
      if(k.startsWith('total'))S.total_marks=Number(v)||0;else if(k.startsWith('pass'))S.pass_marks=Number(v)||0;else if(k.startsWith('time'))S.time=String(v);else if(k.startsWith('easy'))S.easy=Number(v)||0;else if(k.startsWith('average'))S.average=Number(v)||0;else if(k.startsWith('hard'))S.hard=Number(v)||0;else if(k.startsWith('internal'))S.internal_options=Number(v)||0})}
    window._bpDraft={sid,cells,settings:S};
    const tot=cells.reduce((a,c)=>a+c.marks*c.count,0),nq=cells.reduce((a,c)=>a+c.count,0);
    const warn=[];const want=S.total_marks||90;S.total_marks=want;const bad=tot!==want;if(bad)warn.push(`BLUEPRINT TOTAL IS ${tot} MARKS, BUT IT MUST BE ${want}. Correct the Excel (difference ${tot-want>0?'+':''}${tot-want}) and upload again.`);window._bpDraft.bad=bad;
    if((S.easy||0)+(S.average||0)+(S.hard||0)&&(S.easy+S.average+S.hard)!==100)warn.push('Easy + Average + Hard should be 100%.');
    $('bpPrev').innerHTML=`${errs.length?`<div class="notice">${E(errs.join('; '))}</div>`:''}${warn.length?`<div class="notice" style="margin-top:6px">${E(warn.join(' '))}</div>`:''}<div class="${bad?'notice':'success'}" style="margin-top:6px"><b>${nq} questions · ${tot} marks ${bad?'✗':'✓'}</b></div>${gridHtml(cells,sid,S)}<div class="actions" style="margin-top:10px"><button onclick="bpSave()" ${cells.length&&!bad?'':'disabled'}>💾 Save blueprint</button></div>`;
  }catch(err){$('bpPrev').innerHTML=`<div class="notice">${E(err.message)}</div>`}};r.readAsArrayBuffer(f);
};
function gridHtml(cells,sid,S){
  const roots=rootsOf(sid),cols=[];OBJ.forEach(([l,lv])=>MARKS.forEach(m=>{if(cells.some(c=>c.level===lv&&c.marks===m))cols.push([l,lv,m])}));
  const cnt=(ch,lv,m)=>cells.filter(c=>c.chapter_id===ch&&c.level===lv&&c.marks===m).reduce((a,c)=>a+c.count,0);
  const tot=cells.reduce((a,c)=>a+c.marks*c.count,0)||1;
  const lvMarks=lv=>cells.filter(c=>c.level===lv).reduce((a,c)=>a+c.marks*c.count,0);
  return `<div style="overflow:auto;margin-top:8px"><table><thead><tr><th>Chapter</th>${cols.map(([l,lv,m])=>`<th>${l}<br>${m}m</th>`).join('')}<th>Marks</th></tr></thead><tbody>${roots.map(c=>{const mk=cells.filter(x=>x.chapter_id===c.id).reduce((a,x)=>a+x.marks*x.count,0);return `<tr><td>${E(qbChapterCode(c)+'. '+c.chapter_name)}</td>${cols.map(([l,lv,m])=>`<td>${cnt(c.id,lv,m)||''}</td>`).join('')}<td><b>${mk}</b></td></tr>`}).join('')}<tr><td><b>Total questions</b></td>${cols.map(([l,lv,m])=>`<td><b>${cells.filter(c=>c.level===lv&&c.marks===m).reduce((a,c)=>a+c.count,0)}</b></td>`).join('')}<td><b>${tot}</b></td></tr></tbody></table></div>
  <div class="small muted" style="margin-top:6px">${OBJ.map(([l,lv])=>`${l}: <b>${lvMarks(lv)}</b> (${(lvMarks(lv)*100/tot).toFixed(1)}%)`).join(' · ')}${S&&S.internal_options?` · Internal options: <b>${S.internal_options}</b>`:''}</div>`;
}
window.bpSave=async function(){
  const d=window._bpDraft,name=($('bpName')?.value||'').trim();if(!d||!d.cells.length)return say('Upload a blueprint first.');if(d.bad)return say('Blueprint total must equal the Total Marks in Settings (90).');if(!name)return say('Give the blueprint a name.');
  try{const {error}=await sb.from('school_blueprints').insert({teacher_id:teacher.id,subject_id:d.sid,name,settings:d.settings,cells:d.cells});if(error)throw error;say('Blueprint saved.');bpManager(d.sid)}
  catch(e){console.error(e);say(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Save failed: '+e.message)}
};
window.bpView=function(id){const b=CUR.list.find(x=>x.id===id);if(b)$('bpView').innerHTML=`<h4>${E(b.name)}</h4>`+gridHtml(b.cells||[],b.subject_id,b.settings||{})};
window.bpDelete=async function(id){if(!confirm('Delete this blueprint? Papers already generated are not affected.'))return;const {error}=await sb.from('school_blueprints').delete().eq('id',id).eq('teacher_id',teacher.id);if(error)return say(error.message);bpManager(CUR.subject)};

/* ================= Generate by blueprint ================= */
window.bpGenerate=async function(sid,bid){
  try{
    if(!qbQuestions.length||!qbChapters.length)await loadQuestionBank(true);
    sid=sid||document.getElementById('gpSubject')?.value||CUR.subject||schoolSubjects[0]?.id||'';CUR.subject=sid;
    const list=await load(sid);CUR.list=list;
    document.getElementById('app').innerHTML=`${header('📐 Generate Paper by Blueprint')}<div class="card"><div class="grid">
      <div><label>Subject</label><select onchange="bpGenerate(this.value)">${schoolSubjectOptions(sid,false)}</select></div>
      <div><label>Blueprint</label><select id="bgBp">${list.map(b=>`<option value="${b.id}" ${b.id===bid?'selected':''}>${E(b.name)}</option>`).join('')||'<option value="">— none saved —</option>'}</select></div>
      <div><label>Paper title</label><input id="bgTitle" placeholder="e.g. General Science — Model Paper"></div><div><label>Class</label><input id="bgClass" placeholder="e.g. X"></div>
      <div><label>Medium</label><select id="bgLang"><option value="EN">English Medium</option><option value="AS">Assamese Medium</option><option value="BOTH">Both Medium</option></select></div><div><label>Duration</label><input id="bgDur" placeholder="3 Hours"></div></div>
      <div style="margin-top:8px"><label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="bgNear" type="checkbox" checked style="width:auto"> If the bank has too few questions of an objective, use the nearest cognitive level (same chapter and marks)</label>
      <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="bgOther" type="checkbox" style="width:auto"> Still short? Take a question of the same marks from another chapter</label>
      <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="bgVsa" type="checkbox" style="width:auto"> 1-mark questions may also be Short (VSA), not only MCQ</label>
      <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="bgOr" type="checkbox" checked style="width:auto"> Print internal options (<b>OR</b> question, 2–5 marks) as set in the blueprint</label></div>
      <label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="bgOld" type="checkbox" style="width:auto"> Include OLD questions (removed from the new book)</label><div class="actions" style="margin-top:10px"><button class="secondary" onclick="bpCheck()">🔍 Check bank availability</button><button onclick="bpRun()">⚙ Generate Paper</button><button class="secondary" onclick="bpManager('${sid}')">📐 Blueprints</button><button class="secondary" onclick="generateBankPaper()">← Normal generator</button></div></div><div class="card" id="gpResult"><div class="muted">Choose a blueprint and press Check or Generate.</div></div>`;
  }catch(e){console.error(e);say(/does not exist|schema cache/i.test(e.message||'')?SQLMSG:'Could not open: '+(e.message||e))}
};
function bpCur(){const id=$('bgBp')?.value;return CUR.list.find(b=>b.id===id)}
function descendants(id){try{return qbDescendantIds(id)}catch(_){return new Set([id])}}
function candidatesFor(sid,lang){return qbQuestions.filter(q=>!qbIsModelSet(q)&&(!!$('bgOld')?.checked||!qbIsOld(q))&&String(q.subject_id||'')===String(sid)&&(lang==='BOTH'?qbLanguageAvailable(q,'BOTH'):(qbLanguageAvailable(q,'EN')&&qbLanguageAvailable(q,'AS'))))}  /* same questions in English and Assamese */
window.bpCheck=async function(){
  const b=bpCur();if(!b)return say('Select a blueprint.');await (typeof qbEnsureDetails==='function'?qbEnsureDetails():0);
  VSA=!!$('bgVsa')?.checked;const lang=$('bgLang').value,pool=candidatesFor(CUR.subject,lang);
  const rows=(b.cells||[]).map(c=>{const ds=descendants(c.chapter_id);const av=pool.filter(q=>ds.has(q.chapter_id)&&q.cognitive_level===c.level&&typeOk(q,c.marks)).length;return {...c,av,short:Math.max(0,c.count-av)}});
  const sh=rows.filter(r=>r.short>0);
  $('gpResult').innerHTML=`<div class="${sh.length?'notice':'success'}"><b>${sh.length?`${sh.length} cell(s) have fewer questions than needed`:'The bank has enough questions for every cell.'}</b></div>${sh.length?`<div style="overflow:auto"><table><thead><tr><th>Chapter</th><th>Objective</th><th>Marks</th><th>Need</th><th>Bank has</th></tr></thead><tbody>${sh.map(r=>{const ch=qbChapters.find(c=>c.id===r.chapter_id);return `<tr><td>${E(ch?qbChapterCode(ch)+'. '+ch.chapter_name:'')}</td><td>${E(OBJ.find(o=>o[1]===r.level)[0])}</td><td>${r.marks}</td><td>${r.count}</td><td style="background:#fee2e2"><b>${r.av}</b></td></tr>`}).join('')}</tbody></table></div><div class="small muted">Generate will use the nearest level / other chapters if you ticked those options; otherwise the missing questions are listed after generating.</div>`:''}`;
};
window.bpRun=async function(){
  const b=bpCur();if(!b)return say('Select a blueprint.');
  try{
    await (typeof qbEnsureDetails==='function'?qbEnsureDetails():0);
    VSA=!!$('bgVsa')?.checked;const lang=$('bgLang').value,sid=CUR.subject,near=$('bgNear').checked,other=$('bgOther').checked,wantOr=$('bgOr').checked;
    const pool=candidatesFor(sid,lang),used=new Set(),usedKeys=new Set(),chosen=[],short=[],relaxed=[];
    const S=b.settings||{},tgt={E:(S.easy||0)/100,A:(S.average||0)/100,H:(S.hard||0)/100},has=S.easy||S.average||S.hard;
    const cur={E:0,A:0,H:0};
    const free=q=>!used.has(q.id)&&!gpDupKeys(q).some(k=>usedKeys.has(k));
    const take=q=>{used.add(q.id);gpDupKeys(q).forEach(k=>usedKeys.add(k));chosen.push(q);cur[diffClass(q)]++};
    const pickFrom=arr=>{if(!arr.length)return null;if(!has)return arr[Math.floor(Math.random()*arr.length)];const n=chosen.length||1;
      const w=arr.map(q=>Math.max(.05,(tgt[diffClass(q)]||0)-cur[diffClass(q)]/n+.2));let r=Math.random()*w.reduce((a,x)=>a+x,0);for(let i=0;i<arr.length;i++){r-=w[i];if(r<=0)return arr[i]}return arr[arr.length-1]};
    // scarce cells first
    const demands=(b.cells||[]).map(c=>({...c,ds:descendants(c.chapter_id)}));
    demands.forEach(d=>d.av=pool.filter(q=>d.ds.has(q.chapter_id)&&q.cognitive_level===d.level&&typeOk(q,d.marks)).length/Math.max(1,d.count));
    demands.sort((a,b)=>a.av-b.av);
    for(const d of demands){
      for(let k=0;k<d.count;k++){
        let q=pickFrom(pool.filter(x=>free(x)&&d.ds.has(x.chapter_id)&&x.cognitive_level===d.level&&typeOk(x,d.marks)));
        if(!q&&near){for(const lv of NEAR[d.level]){q=pickFrom(pool.filter(x=>free(x)&&d.ds.has(x.chapter_id)&&x.cognitive_level===lv&&typeOk(x,d.marks)));if(q){relaxed.push({c:d,how:'level '+lv});break}}}
        if(!q&&other){for(const lv of [d.level,...NEAR[d.level]]){q=pickFrom(pool.filter(x=>free(x)&&x.cognitive_level===lv&&typeOk(x,d.marks)));if(q){relaxed.push({c:d,how:'other chapter, '+lv});break}}}
        if(q)take(q);else short.push(d);
      }
    }
    // internal options: merge an alternative question (same chapter + marks, no figure) into some 2/3-mark questions
    let ors=0,orWanted=0;
    if(wantOr&&S.internal_options>0){
      orWanted=S.internal_options;const hasImg=q=>(qbBlocks||[]).some(x=>x.question_id===q.id&&x.block_type==='IMAGE');
      const cand=chosen.filter(q=>!isMcq(q)&&Number(q.marks)>=2&&Number(q.marks)<=5&&!hasImg(q));
      const byCh={};cand.forEach(q=>{(byCh[q.chapter_id]=byCh[q.chapter_id]||[]).push(q)});
      const order=[];Object.values(byCh).forEach(a=>a.sort(()=>Math.random()-.5));
      for(let more=true;more;){more=false;for(const a of Object.values(byCh)){if(a.length){order.push(a.shift());more=true}}}
      for(const q of order){if(ors>=orWanted)break;
        const root=rootOfChapter(q.chapter_id),ds=descendants(root);
        const alts=pool.filter(x=>free(x)&&x.id!==q.id&&ds.has(x.chapter_id)&&Number(x.marks)===Number(q.marks)&&String(x.question_type)===String(q.question_type)&&!hasImg(x)&&x.cognitive_level===q.cognitive_level);
        const alt=pickFrom(alts)||pickFrom(pool.filter(x=>free(x)&&x.id!==q.id&&ds.has(x.chapter_id)&&Number(x.marks)===Number(q.marks)&&String(x.question_type)===String(q.question_type)&&!hasImg(x)));
        if(!alt)continue;
        used.add(alt.id);gpDupKeys(alt).forEach(k=>usedKeys.add(k));
        const i=chosen.indexOf(q);
        chosen[i]=Object.assign({},q,{question_text_en:[q.question_text_en,alt.question_text_en].every(Boolean)?q.question_text_en+'<br>— OR —<br>'+alt.question_text_en:q.question_text_en,
          question_text_as:[q.question_text_as,alt.question_text_as].every(Boolean)?q.question_text_as+'<br>— OR —<br>'+alt.question_text_as:q.question_text_as,_bpOr:alt.id});
        ors++;
      }
    }
    if(!chosen.length)return say('No questions could be selected. Add questions to the bank first.');
    const total=chosen.reduce((a,q)=>a+Number(q.marks||0),0),ids=new Set(chosen.map(q=>q.id));
    const lvls=['Knowledge','Understanding','Application','HOTS'];
    const report=lvls.map(l=>({level:l,actual:chosen.filter(q=>q.cognitive_level===l).reduce((a,q)=>a+Number(q.marks||0),0),target:(b.cells||[]).filter(c=>c.level===l).reduce((a,c)=>a+c.marks*c.count,0)}));
    const chapterMarks={};chosen.forEach(q=>{const r=rootOfChapter(q.chapter_id);chapterMarks[r]=(chapterMarks[r]||0)+Number(q.marks||0)});
    const paper={selected:chosen,blocks:(qbBlocks||[]).filter(x=>ids.has(x.question_id)),opts:(qbOptions||[]).filter(o=>ids.has(o.question_id)),lang,total,report,chapterRules:[],chapterMarks,fixedIds:[],
      title:$('bgTitle').value.trim()||b.name,className:$('bgClass').value||'',subject:subjName(sid)||'',duration:$('bgDur').value||S.time||''};
    window._generatedBankPaper=paper;
    const saved=await saveSchoolGeneratedPaper(paper);if(saved){paper.historyId=saved.id;try{await gpPersistPaper()}catch(_){}}
    const planned=(b.cells||[]).reduce((a,c)=>a+c.marks*c.count,0);
    $('gpResult').innerHTML=`<div class="${short.length?'notice':'success'}"><b>Paper generated from blueprint “${E(b.name)}”.</b> ${chosen.length} questions = ${total} marks${total!==planned?` (blueprint plans ${planned})`:''}.${saved?' <b>Saved to Previous Papers.</b>':' <span class="small">Could not be saved to history.</span>'}<br><span class="small">${report.map(r=>`${r.level==='HOTS'?'Skill (HOTS)':r.level}: ${r.actual}/${r.target}`).join(' · ')}${orWanted?` · Internal options (OR): ${ors}/${orWanted}`:''}</span>${relaxed.length?`<br><span class="small">${relaxed.length} question(s) used a nearby level / other chapter because the bank was short.</span>`:''}</div>
      ${short.length?`<div class="notice" style="margin-top:8px"><b>Could not fill:</b> ${short.map(d=>{const ch=qbChapters.find(c=>c.id===d.chapter_id);return `${E(ch?qbChapterCode(ch):'')} · ${E(OBJ.find(o=>o[1]===d.level)[0])} · ${d.marks}m`}).join('; ')}. Add these questions to the bank and generate again, or use Review &amp; Edit.</div>`:''}
      <div class="actions" style="margin-top:10px"><button onclick="gpReviewPaper()">✏ Review &amp; Edit Paper</button><button class="secondary" onclick="previewBankPaper()">👁 PDF Options (+ 4 sets)</button></div>`;
  }catch(e){console.error(e);say('Could not generate: '+(e.message||e))}
};
function rootOfChapter(id){let c=qbChapters.find(x=>x.id===id);while(c&&c.parent_chapter_id)c=qbChapters.find(x=>x.id===c.parent_chapter_id);return c?c.id:id}
/* link from the normal generator and the Subjects page */
const _gb=window.generateBankPaper;
if(typeof _gb==='function')window.generateBankPaper=async function(){const r=await _gb.apply(this,arguments);try{const app=document.getElementById('app');if(app&&!document.getElementById('bpBanner')&&document.getElementById('gpTitle'))app.insertAdjacentHTML('afterbegin','<div id="bpBanner" class="notice" style="margin:8px 0">Have a subject blueprint? <button class="secondary" onclick="bpGenerate(document.getElementById(\'gpSubject\')?.value)">📐 Design by Blueprint</button></div>')}catch(_){}return r};
const _ms=window.manageSchoolSubjects;
if(typeof _ms==='function')window.manageSchoolSubjects=async function(){const r=await _ms.apply(this,arguments);try{const a=document.querySelector('#app .actions');if(a&&!document.getElementById('bpBtn'))a.insertAdjacentHTML('beforeend','<button id="bpBtn" class="secondary" onclick="bpManager()">📐 Blueprints</button>')}catch(_){}return r};
/* A question holding an internal OR option is a merge of two bank questions: editing it would overwrite the bank. */
const _ed=window.gpRvEdit;
if(typeof _ed==='function')window.gpRvEdit=function(id){const q=(window._generatedBankPaper?.selected||[]).find(x=>x.id===id);if(q&&q._bpOr)return say('This question has an internal OR option (two bank questions merged). Edit the two questions in the Question Bank instead, or remove this question.');return _ed.apply(this,arguments)};
})();
