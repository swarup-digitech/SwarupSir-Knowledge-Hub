/* AISSEE (Sainik School) section: its own subjects, lessons, question bank,
 * Excel upload, tests and section-wise results. Uses separate aissee_* tables, so
 * JNVST questions and papers are never touched. Tests are saved as normal
 * assignments, so the student screens need no change. */
(function(){
'use strict';

const CLASSES={
  6:{label:'AISSEE VI',course:'AISSEE-6',key:'AISSEE-VI',minutes:150,assamese:true,
     subjects:[['Mathematics',50,3],['Language',25,2],['Intelligence',25,2],['General Knowledge',25,2]]},
  9:{label:'AISSEE IX',course:'AISSEE-9',key:'AISSEE-IX',minutes:180,assamese:false,
     subjects:[['Mathematics',50,4],['Intelligence',25,2],['English',25,2],['General Science',25,2],['Social Studies',25,2]]}
};
const LETTERS=['A','B','C','D'];
const S={level:6,subjects:[],lessons:[],questions:[],classes:[],filter:{subject:'',lesson:'',topic:'',search:''},upload:[],draft:null};

const $=id=>document.getElementById(id);
const t=v=>String(v??'').trim();
const E=v=>esc(String(v??''));
const cfg=()=>CLASSES[S.level];
const math=v=>t(v)?jnvstMathPreview(v):'';
const typeset=()=>{try{jnvstTypesetWhenReady([$('aiRoot')])}catch(_){}};

async function fetchAll(build){
  const out=[];
  for(let from=0;;from+=1000){
    const {data,error}=await build().range(from,from+999);
    if(error)throw error;
    out.push(...(data||[]));
    if(!data||data.length<1000)return out;
  }
}
const chunks=(a,n=100)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
async function must(q){const {data,error}=await q;if(error)throw error;return data;}

function page(title,body){
  render(`<div class="wrap" id="aiRoot">${header(title,false)}${body}</div>`);
  typeset();
}
const nav=()=>`<div class="card"><div class="actions">
  ${[6,9].map(n=>`<button class="${n===S.level?'':'secondary'}" onclick="aisseeHome(${n})">${CLASSES[n].label}</button>`).join('')}
  <button class="secondary" onclick="teacherHome()">← Dashboard</button></div></div>`;
const back=()=>`<button class="secondary" onclick="aisseeHome()">← ${cfg().label}</button>`;

function fail(e){
  const m=e?.message||String(e);
  if(/aissee_(subjects|lessons|questions|class|subject|marks|question_id)/.test(m)&&/does not exist|schema cache|could not find/i.test(m))
    return page('AISSEE',`<div class="card">${message('The AISSEE question bank is not set up yet. Run AISSEE_QUESTION_BANK_SETUP.sql in the Supabase SQL Editor, then try again.')}<button class="secondary" onclick="teacherHome()">← Dashboard</button></div>`);
  notify(m);
}
const guard=fn=>async(...a)=>{try{return await fn(...a)}catch(e){fail(e)}};

/* ---------- data ---------- */
async function load(){
  const mine=table=>sb.from(table).select('*').eq('teacher_id',current.id);
  const subjects=()=>must(mine('aissee_subjects').eq('class_level',S.level).order('sort_order').order('name'));
  let subs=await subjects();
  if(!subs.length){                       // first visit: the exam pattern subjects
    const {error}=await sb.from('aissee_subjects').insert(cfg().subjects.map(([name,question_count,marks_each],i)=>(
      {teacher_id:current.id,class_level:S.level,name,question_count,marks_each,sort_order:i+1})));
    if(error&&error.code!=='23505')throw error;
    subs=await subjects();
  }
  S.subjects=subs;
  const ids=new Set(subs.map(s=>s.id));
  S.lessons=(await fetchAll(()=>mine('aissee_lessons').order('name').order('id'))).filter(l=>ids.has(l.subject_id));
  S.questions=(await fetchAll(()=>mine('aissee_questions').order('created_at').order('id'))).filter(q=>ids.has(q.subject_id));
}

/* ---------- Group > Topic tags (kept apart from lessons / years) ---------- */
const topicsOf=sid=>S.lessons.filter(l=>l.subject_id===sid&&l.kind==='TOPIC');
const groupsOf=sid=>S.lessons.filter(l=>l.subject_id===sid&&l.kind==='GROUP').sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
const topicPath=id=>{const l=lesson(id);if(!l)return '';const p=lesson(l.parent_id);return p?`${p.name} › ${l.name}`:l.name;};
const topicOptions=(sid,selected,first,extra)=>`<option value="">${first}</option>${extra||''}`+groupsOf(sid).map(g=>{
  const kids=topicsOf(sid).filter(x=>x.parent_id===g.id).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  return `<optgroup label="${E(g.name)}">${kids.map(k=>`<option value="${E(k.id)}" ${k.id===selected?'selected':''}>${E(g.name)} › ${E(k.name)}</option>`).join('')}</optgroup>`;}).join('');
// sel: list of ids. A group id means every topic in it; '__none' means "no topic yet". Empty list = everything.
function inTopics(q,sel){
  if(!sel||!sel.length)return true;
  return sel.some(id=>id==='__none'?!q.topic_id:q.topic_id===id||(q.topic_id&&lesson(q.topic_id)?.parent_id===id));
}
const topicCount=(sid,id)=>S.questions.filter(q=>q.subject_id===sid&&inTopics(q,[id])).length;
// Tick-list for the paper generators. fn(subjectId,'topics',list) is called on every change.
function topicPicker(fn,s,selected){
  const sel=new Set(selected||[]),groups=groupsOf(s.id);
  if(!groups.length)return '<span class="small muted">No topics yet</span>';
  const open=S.topicOpen?.has(fn+'|'+s.id)?'open':'';
  const none=topicCount(s.id,'__none');
  const box=(id,label,n,indent,disabled)=>`<label style="display:flex;gap:6px;align-items:center;margin:2px 0 2px ${indent}px;font-weight:${indent?400:600}"><input type="checkbox" class="aiTopic" value="${E(id)}" data-group="${indent?'1':'0'}" style="width:18px;height:18px;flex:none" ${sel.has(id)||disabled?'checked':''} ${disabled?'disabled':''} onchange="aisseeTopicTick(this,'${fn}','${s.id}')"><span>${E(label)} <span class="muted">(${n})</span></span></label>`;
  return `<details ${open} ontoggle="aisseeTopicOpen('${fn}|${s.id}',this.open)"><summary style="cursor:pointer">${sel.size?`<b>${sel.size} chosen</b>`:'All topics'}</summary>
    <div style="max-height:240px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;padding:6px;margin-top:4px;background:#fff">
    ${groups.map(g=>{const ga=sel.has(g.id);return box(g.id,g.name,topicCount(s.id,g.id),0,false)+topicsOf(s.id).filter(x=>x.parent_id===g.id).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).map(k=>box(k.id,k.name,topicCount(s.id,k.id),18,ga)).join('');}).join('')}
    ${box('__none','No topic yet',none,0,false)}
    ${sel.size?`<button type="button" class="secondary" style="margin-top:6px" onclick="aisseeTopicClear('${fn}','${s.id}')">Clear</button>`:''}</div></details>`;
}
function topicTick(box,fn,sid){
  const d=box.closest('details');
  const list=[...d.querySelectorAll('input.aiTopic')].filter(x=>x.checked&&!x.disabled).map(x=>x.value);
  window[fn](sid,'topics',list);
}
const subject=id=>S.subjects.find(s=>s.id===id);
const lesson=id=>S.lessons.find(l=>l.id===id);
const lessonPath=id=>{const l=lesson(id);if(!l)return '';const p=lesson(l.parent_id);return p?`${p.name} › ${l.name}`:l.name;};
const isTopicLesson=l=>l.kind==='GROUP'||l.kind==='TOPIC';
const lessonOptions=(subjectId,selected,first,extra)=>`<option value="">${first}</option>${extra||''}`+S.lessons.filter(l=>l.subject_id===subjectId&&!isTopicLesson(l))
  .map(l=>[lessonPath(l.id),l.id]).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}))
  .map(([n,id])=>`<option value="${E(id)}" ${id===selected?'selected':''}>${E(n)}</option>`).join('');

/* ---------- language versions ---------- */
const opt=(q,L,lang)=>t(q[`option_${L.toLowerCase()}_${lang}`]);
const hasText=q=>t(q.question_en)||t(q.question_as);
function hasLang(q,lang){
  if(q.image_url&&!hasText(q))return true;                      // the picture holds everything
  if(lang==='BOTH')return hasLang(q,'EN')&&hasLang(q,'AS');
  if(lang==='AS')return !!t(q.question_as)&&LETTERS.every(L=>q.image_url||opt(q,L,'as')||opt(q,L,'en'));
  return !!t(q.question_en)&&LETTERS.every(L=>q.image_url||opt(q,L,'en'));
}
function textFor(q,lang){
  const pick=(en,as,join)=>lang==='EN'?en:lang==='AS'?(as||en):(en&&as&&en!==as?en+join+as:en||as);
  const out={question:pick(t(q.question_en),t(q.question_as),'\n\n')||'[IMAGE QUESTION]'};
  LETTERS.forEach(L=>out[L]=pick(opt(q,L,'en'),opt(q,L,'as'),' / ')||'Option '+L);
  return out;
}
function validate(q){
  if(!LETTERS.includes(q.correct_option))return 'Correct Option must be A, B, C or D.';
  const asUsed=t(q.question_as)||LETTERS.some(L=>opt(q,L,'as'));
  if(S.level===9&&asUsed)return 'AISSEE IX is English only. Leave the Assamese fields empty.';
  if(q.image_url&&!hasText(q))return '';
  if(t(q.question_en)&&!hasLang(q,'EN'))return 'Fill all four English options.';
  if(asUsed&&!hasLang(q,'AS'))return 'Fill the Assamese question and its options.';
  if(!hasText(q))return 'Enter the question (or attach a picture).';
  return '';
}

/* ---------- home ---------- */
async function home(level){
  if(level)S.level=Number(level);
  if(level)S.filter={subject:'',lesson:'',topic:'',search:''};
  page('AISSEE',`<div class="card"><p class="muted">Loading…</p></div>`);
  await load();
  const as=cfg().assamese;
  page(`${cfg().label} — Subjects, Questions & Tests`,`${nav()}
  <div class="card"><div class="actions">
    <button onclick="aisseeQuestionForm()">➕ Add Question</button>
    <button onclick="aisseeBulk()">📥 Bulk Upload (Excel)</button>
    <button onclick="aisseeEditor()" style="background:#7c3aed">🗂 Topics & Edit Questions</button>
    <button onclick="aisseeBank()">📚 Question Bank</button>
    <button onclick="aisseeTestForm('MOCK')" style="background:#b45309">📝 Create Mock Test</button>
    <button onclick="aisseeTestForm('PRACTICE')">+ Practice Assignment</button>
    <button onclick="aisseeTests()">📊 Tests & Results</button>
    <button onclick="aisseePractice()" style="background:#0369a1">🖨 Practice Paper</button>
    <button onclick="aisseeSaved()" style="background:#475569">📁 Saved Papers</button>
    <button onclick="aisseeOmr()" style="background:#0f766e">🧾 OMR Exams</button>
    <button onclick="aisseeDiscussPick()" style="background:#6d28d9">📽 Discuss PDF</button>
    <button onclick="aisseeErrorBank()" style="background:#b91c1c">⚠ Error Bank</button>
  </div><p class="small muted">Language: ${as?'English + Assamese':'English only'} · Full mock test: ${cfg().minutes} minutes</p></div>
  <div class="card"><h2>Subjects</h2><div style="overflow:auto"><table><thead><tr><th>Subject</th><th>In exam</th><th>Marks each</th><th>Total marks</th><th>In bank</th><th>Lessons</th><th></th></tr></thead><tbody>
  ${S.subjects.map(s=>`<tr><td><b>${E(s.name)}</b></td><td>${s.question_count}</td><td>${Number(s.marks_each)}</td><td>${s.question_count*s.marks_each}</td>
    <td>${S.questions.filter(q=>q.subject_id===s.id).length}</td><td>${S.lessons.filter(l=>l.subject_id===s.id).length}</td>
    <td><button class="secondary" onclick="aisseeSubject('${s.id}')">Lessons / Edit</button></td></tr>`).join('')}
  </tbody></table></div><div class="actions" style="margin-top:10px"><button class="secondary" onclick="aisseeNewSubject()">+ Add Subject</button></div></div>`);
}

/* ---------- subjects and lessons ---------- */
const subjectFields=s=>`<label>Subject name</label><input id="aiSName" value="${E(s?.name)}">
  <label>Questions in the exam</label><input id="aiSCount" type="number" min="0" value="${s?s.question_count:25}">
  <label>Marks per question</label><input id="aiSMarks" type="number" min="0.5" step="0.5" value="${s?Number(s.marks_each):2}">`;
function readSubject(){
  const name=t($('aiSName').value),question_count=Number($('aiSCount').value),marks_each=Number($('aiSMarks').value);
  if(!name)throw new Error('Enter the subject name.');
  if(!Number.isInteger(question_count)||question_count<0||!(marks_each>0))throw new Error('Enter a valid number of questions and marks.');
  if(S.subjects.some(x=>x.id!==S.editSubject&&x.name.toLowerCase()===name.toLowerCase()))throw new Error('This subject already exists.');
  return {name,question_count,marks_each};
}
function newSubject(){
  S.editSubject=null;
  page(`New ${cfg().label} Subject`,`<div class="card">${subjectFields(null)}<div class="actions"><button onclick="aisseeSaveSubject()">Save</button>${back()}</div></div>`);
}
function subjectPage(id){
  const s=subject(id);if(!s)return home();
  S.editSubject=id;
  const mains=S.lessons.filter(l=>l.subject_id===id&&!l.parent_id).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  const row=(l,child)=>`<div class="student-card" style="margin-left:${child?24:0}px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>${E(l.name)}</b> <span class="small muted">${S.questions.filter(q=>q.lesson_id===l.id).length} question(s)</span></div>
    <div class="actions">${child?'':`<button class="secondary" onclick="aisseeAddLesson('${l.id}')">+ Sub-lesson</button>`}<button class="secondary" onclick="aisseeRenameLesson('${l.id}')">Rename</button><button class="danger" onclick="aisseeDeleteLesson('${l.id}')">Delete</button></div></div></div>`;
  page(`${cfg().label} — ${s.name}`,`<div class="card">${subjectFields(s)}<div class="actions"><button onclick="aisseeSaveSubject()">Save Subject</button><button class="danger" onclick="aisseeDeleteSubject()">Delete Subject</button>${back()}</div></div>
  <div class="card"><h2>Lessons & Sub-lessons</h2>${mains.map(m=>row(m)+S.lessons.filter(l=>l.parent_id===m.id).map(l=>row(l,true)).join('')).join('')||'<p class="muted">No lessons yet.</p>'}
  <div class="actions"><button onclick="aisseeAddLesson('')">+ Add Lesson</button></div></div>`);
}
async function saveSubject(){
  const row=readSubject();
  if(S.editSubject)await must(sb.from('aissee_subjects').update(row).eq('id',S.editSubject));
  else await must(sb.from('aissee_subjects').insert({...row,teacher_id:current.id,class_level:S.level,sort_order:S.subjects.length+1}));
  await home();
}
async function deleteSubject(){
  const s=subject(S.editSubject);
  const n=S.questions.filter(q=>q.subject_id===s.id).length;
  if(n)return notify(`"${s.name}" has ${n} question(s). Delete or move them first.`);
  if(!confirm(`Delete subject "${s.name}" and its lessons?`))return;
  // Sub-lessons first: a lesson with sub-lessons cannot be removed.
  for(const l of S.lessons.filter(l=>l.subject_id===s.id).sort((a,b)=>!!b.parent_id-!!a.parent_id))await must(sb.from('aissee_lessons').delete().eq('id',l.id));
  await must(sb.from('aissee_subjects').delete().eq('id',s.id));
  await home();
}
async function addLesson(parentId){
  const name=t(prompt(parentId?'Sub-lesson name:':'Lesson name:'));if(!name)return;
  const sid=S.editSubject;
  if(S.lessons.some(l=>l.subject_id===sid&&(l.parent_id||'')===parentId&&l.name.toLowerCase()===name.toLowerCase()))return notify('This lesson already exists.');
  await must(sb.from('aissee_lessons').insert({teacher_id:current.id,subject_id:sid,parent_id:parentId||null,name}));
  await load();subjectPage(sid);
}
async function renameLesson(id){
  const l=lesson(id),name=t(prompt('New name:',l.name));if(!name||name===l.name)return;
  await must(sb.from('aissee_lessons').update({name}).eq('id',id));
  await load();subjectPage(l.subject_id);
}
async function deleteLesson(id){
  const l=lesson(id);
  if(S.lessons.some(x=>x.parent_id===id))return notify('Delete its sub-lessons first.');
  if(!confirm(`Delete "${l.name}"? Its questions stay in the subject.`))return;
  await must(sb.from('aissee_lessons').delete().eq('id',id));
  await load();subjectPage(l.subject_id);
}

/* ---------- add / edit one question ---------- */
function questionForm(id){
  const q=S.questions.find(x=>x.id===id)||{};
  S.editQuestion=q.id||null;S.editImage=q.image_url||null;
  const sid=q.subject_id||S.filter.subject||S.subjects[0]?.id;
  const lang=(code,name)=>`<div class="student-card"><h3>${name}</h3><label>Question</label><textarea id="aiQ_${code}" rows="3">${E(q['question_'+code])}</textarea>
    <div class="grid">${LETTERS.map(L=>`<div><label>Option ${L}</label><input id="ai${L}_${code}" value="${E(q[`option_${L.toLowerCase()}_${code}`])}"></div>`).join('')}</div></div>`;
  page(`${id?'Edit':'Add'} ${cfg().label} Question`,`<div class="card"><div class="grid">
    <div><label>Subject</label><select id="aiQSubject" onchange="aisseeFormSubject()">${S.subjects.map(s=>`<option value="${s.id}" ${s.id===sid?'selected':''}>${E(s.name)}</option>`).join('')}</select></div>
    <div><label>Lesson / Sub-lesson</label><select id="aiQLesson">${lessonOptions(sid,q.lesson_id,'— None —')}</select></div>
    <div><label>Group › Topic</label><select id="aiQTopic">${topicOptions(sid,q.topic_id,'— No topic yet —')}</select></div>
    <div><label>Difficulty</label><select id="aiQDiff">${['','Easy','Medium','Hard'].map(d=>`<option value="${d}" ${d===(q.difficulty||'')?'selected':''}>${d||'— Optional —'}</option>`).join('')}</select></div>
    <div><label>Correct Option</label><select id="aiQKey"><option value="">— Select —</option>${LETTERS.map(L=>`<option ${q.correct_option===L?'selected':''}>${L}</option>`).join('')}</select></div></div>
    ${lang('en','English')}${cfg().assamese?lang('as','Assamese'):''}
    <label>Picture (optional)</label><input id="aiQImage" type="file" accept="image/*">
    ${q.image_url?`<div><img src="${E(q.image_url)}" alt="Question picture" style="max-width:100%;max-height:220px"><br><button class="secondary" onclick="aisseeRemoveImage(this)">Remove picture</button></div>`:''}
    <label>Explanation (optional)</label><textarea id="aiQExp" rows="2">${E(q.explanation)}</textarea>
    <p class="small muted">Write maths between $ signs, for example <code>$\\frac{2}{3}$</code>.</p>
    <div class="actions"><button id="aiQSave" onclick="aisseeSaveQuestion(false)">Save</button>${id?'':'<button onclick="aisseeSaveQuestion(true)">Save & Add Another</button>'}<button class="secondary" onclick="aisseeBank()">Question Bank</button>${back()}</div></div>`);
}
async function saveQuestion(another){
  const val=id=>t($(id)?.value)||null;
  const q={subject_id:$('aiQSubject').value,lesson_id:$('aiQLesson').value||null,topic_id:$('aiQTopic')?.value||null,difficulty:val('aiQDiff'),correct_option:$('aiQKey').value,explanation:val('aiQExp'),image_url:S.editImage};
  ['en','as'].forEach(c=>{q['question_'+c]=val('aiQ_'+c);LETTERS.forEach(L=>q[`option_${L.toLowerCase()}_${c}`]=val(`ai${L}_${c}`));});
  const file=$('aiQImage').files?.[0];
  const problem=validate({...q,image_url:q.image_url||(file?'pending':null)});
  if(problem)return notify(problem);
  $('aiQSave').disabled=true;
  try{
    if(file){
      const ext=(file.name.split('.').pop()||'png').replace(/[^a-z0-9]/gi,'').toLowerCase();
      const path=`${current.id}/aissee/${crypto.randomUUID()}.${ext}`;
      const {error}=await sb.storage.from('assignment-question-images').upload(path,file,{contentType:file.type,upsert:false});
      if(error)throw error;
      q.image_url=sb.storage.from('assignment-question-images').getPublicUrl(path).data.publicUrl;
    }
    if(S.editQuestion)await must(sb.from('aissee_questions').update(q).eq('id',S.editQuestion));
    else await must(sb.from('aissee_questions').insert({...q,teacher_id:current.id}));
    S.filter.subject=q.subject_id;S.filter.lesson='';
    await load();
    if(another){questionForm();$('aiQLesson').value=q.lesson_id||'';if($('aiQTopic'))$('aiQTopic').value=q.topic_id||'';notify('Question saved.','success');}
    else bank();
  }finally{if($('aiQSave'))$('aiQSave').disabled=false;}
}

/* ---------- question bank ---------- */
function filtered(){
  const f=S.filter,needle=f.search.toLowerCase();
  return S.questions.filter(q=>(!f.subject||q.subject_id===f.subject)
    &&(!f.lesson||q.lesson_id===f.lesson||lesson(q.lesson_id)?.parent_id===f.lesson)&&inTopics(q,f.topic?[f.topic]:[])
    &&(!needle||Object.values(q).join(' ').toLowerCase().includes(needle)));
}
function bank(){
  const f=S.filter;
  page(`${cfg().label} Question Bank`,`<div class="card"><div class="grid">
    <div><label>Subject</label><select id="aiFSubject" onchange="aisseeFilter('subject',this.value)"><option value="">All subjects</option>${S.subjects.map(s=>`<option value="${s.id}" ${s.id===f.subject?'selected':''}>${E(s.name)}</option>`).join('')}</select></div>
    <div><label>Lesson</label><select onchange="aisseeFilter('lesson',this.value)">${lessonOptions(f.subject,f.lesson,'All lessons')}</select></div>
    <div><label>Group / Topic</label><select onchange="aisseeFilter('topic',this.value)">${(()=>{const sid=f.subject;if(!sid)return '<option value="">Choose a subject first</option>';const none=`<option value="__none" ${f.topic==='__none'?'selected':''}>No topic yet (${topicCount(sid,'__none')})</option>`;
      return `<option value="">All topics</option>${none}`+groupsOf(sid).map(g=>`<option value="${E(g.id)}" ${f.topic===g.id?'selected':''}>${E(g.name)} (all)</option>`+topicsOf(sid).filter(x=>x.parent_id===g.id).map(k=>`<option value="${E(k.id)}" ${f.topic===k.id?'selected':''}>&nbsp;&nbsp;${E(k.name)}</option>`).join('')).join('');})()}</select></div>
    <div><label>Search</label><input value="${E(f.search)}" onchange="aisseeFilter('search',this.value)" placeholder="Type and press Enter"></div></div>
    <div class="actions"><button onclick="aisseeQuestionForm()">➕ Add Question</button><button onclick="aisseeBulk()">📥 Bulk Upload</button>${back()}</div></div>
  <div class="card">${listHtml(filtered())}</div>`);
}
function listHtml(rows){
  if(!rows.length)return '<p class="muted">No questions found.</p>';
  return `<p class="small muted">${rows.length} question(s)${rows.length>200?' — showing the first 200; use the filters to narrow down':''}</p>`+rows.slice(0,200).map((q,i)=>`<div class="student-card">
    <div class="small muted">${i+1}. ${E(subject(q.subject_id)?.name)}${q.lesson_id?' · '+E(lessonPath(q.lesson_id)):''}${q.topic_id?' · 🏷 '+E(topicPath(q.topic_id)):''} · Answer ${q.correct_option} · ${[hasText(q)&&hasLang(q,'EN')?'English':'',hasText(q)&&hasLang(q,'AS')?'Assamese':'',q.image_url?'Picture':''].filter(Boolean).join(' + ')}</div>
    ${t(q.question_en)?`<div>${math(q.question_en)}</div>`:''}${t(q.question_as)?`<div>${math(q.question_as)}</div>`:''}
    ${q.image_url?`<img src="${E(q.image_url)}" alt="" style="max-width:100%;max-height:160px">`:''}
    <div class="actions"><button class="secondary" onclick="aisseeQuestionForm('${q.id}')">Edit</button><button class="danger" onclick="aisseeDeleteQuestion('${q.id}')">Delete</button></div></div>`).join('');
}
function setFilter(key,value){S.filter[key]=value;if(key==='subject'){S.filter.lesson='';S.filter.topic='';}bank();}
async function deleteQuestion(id){
  if(!confirm('Delete this question from the AISSEE bank? Tests already assigned keep their own copy.'))return;
  await must(sb.from('aissee_questions').delete().eq('id',id));
  await load();bank();
}

/* ---------- Excel bulk upload ---------- */
function columns(){
  const lang=suffix=>['Question',...LETTERS.map(L=>'Option '+L)].map(x=>`${x} (${suffix})`);
  return ['Subject','Lesson','Sub-lesson','Image File',...lang('English'),...(cfg().assamese?lang('Assamese'):[]),'Correct Option','Explanation','Difficulty'];
}
function template(){
  if(!window.XLSX)return notify('Excel support is still loading. Please try again.');
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([columns()]),'Questions');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([[`${cfg().label} bulk upload — one row per question. Fill the "Questions" sheet.`],
    ['Subject must be exactly one of:'],...S.subjects.map(s=>[s.name]),[''],
    ['Lesson and Sub-lesson are optional; new names are created automatically.'],
    [cfg().assamese?'Fill English, Assamese, or both. A blank Assamese option (for example a number) uses the English one.':'English only.'],
    ['Correct Option: A, B, C or D. Maths between $ signs.'],[''],
    ['PICTURE QUESTIONS: type the picture file name in "Image File" (for example q1.png). Choose the pictures on the upload screen together with this Excel file.'],
    ['Do not paste pictures into the Excel sheet. They are not read.'],
    ['If the picture holds the question and all four options, fill only Subject, Image File and Correct Option.']]),'Instructions');
  XLSX.writeFile(wb,`${cfg().label.replace(' ','_')}_Question_Upload_Template.xlsx`);
}
function bulk(){
  S.upload=[];S.rawRows=null;S.pictures=[];
  page(`${cfg().label} Bulk Upload`,`<div class="card"><div class="actions"><button class="secondary" onclick="aisseeTemplate()">⬇ Download Excel Template</button>${back()}</div>
    <label>1. Filled Excel file</label><input id="aiExcel" type="file" accept=".xlsx,.xls" onchange="aisseeReadExcel(this)">
    <label>2. Pictures (only for picture questions — select all of them together)</label><input id="aiPictures" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onchange="aisseePictures(this)">
    <p class="small muted">Each picture's file name must match the "Image File" column in the Excel sheet.</p><div id="aiUpload"></div></div>`);
}
const norm=v=>t(v).toLowerCase().replace(/\s+/g,' ');
const dupKey=q=>[q.subject_id,q.question_en,q.question_as,...['en','as'].flatMap(c=>LETTERS.map(L=>q[`option_${L.toLowerCase()}_${c}`]))].map(norm).join('|');
// Bulk pictures are stored under a fingerprint of their content, so a repeat upload is recognised.
const printOf=url=>String(url||'').match(/\/aissee\/([0-9a-f]{64})\./)?.[1]||'';
async function fingerprint(file){
  const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function findPicture(name){
  const exact=S.pictures.filter(p=>norm(p.file.name)===norm(name));
  const list=exact.length?exact:S.pictures.filter(p=>norm(p.file.name.replace(/\.[^.]+$/,''))===norm(name));
  if(list.length===1)return {picture:list[0]};
  return {problem:list.length?`More than one picture matches "${name}". Write the full name with its ending.`:`Picture "${name}" is not selected.`};
}
function parseRows(raw){
  const key=(q,print)=>dupKey(q)+'|'+print;
  const seen=new Set(S.questions.filter(q=>!q.image_url||printOf(q.image_url)).map(q=>key(q,printOf(q.image_url))));
  const ok=[],errors=[],used=new Set();let duplicates=0;
  raw.forEach((r,i)=>{
    const cell={};Object.entries(r).forEach(([k,v])=>cell[norm(k)]=t(v));
    if(!Object.values(cell).some(Boolean))return;
    const get=k=>cell[norm(k)]||null,row=i+2;
    const s=S.subjects.find(x=>norm(x.name)===norm(get('Subject')));
    if(!s)return errors.push(`Row ${row}: unknown Subject "${get('Subject')||''}"`);
    const q={subject_id:s.id,correct_option:t(get('Correct Option')).toUpperCase(),explanation:get('Explanation'),difficulty:get('Difficulty'),image_url:null};
    [['en','English'],['as','Assamese']].forEach(([c,n])=>{q['question_'+c]=get(`Question (${n})`);LETTERS.forEach(L=>q[`option_${L.toLowerCase()}_${c}`]=get(`Option ${L} (${n})`));});
    const lessonName=get('Lesson'),sub=get('Sub-lesson');
    const imageName=get('Image File');
    let picture=null;
    if(imageName){
      const found=findPicture(imageName);
      if(found.problem)return errors.push(`Row ${row}: ${found.problem}`);
      picture=found.picture;used.add(picture);
    }
    const problem=validate({...q,image_url:picture?'pending':null})||(sub&&!lessonName?'Sub-lesson needs a Lesson.':'');
    if(problem)return errors.push(`Row ${row}: ${problem}`);
    const k=key(q,picture?.print||'');
    if(seen.has(k)){duplicates++;return;}
    seen.add(k);
    ok.push({q,lessonName,sub,picture});
  });
  return {ok,errors,duplicates,unused:S.pictures.filter(p=>!used.has(p)).map(p=>p.file.name)};
}
function preview(){
  if(!S.rawRows)return;
  const {ok,errors,duplicates,unused}=parseRows(S.rawRows);
  S.upload=errors.length?[]:ok;
  const pictures=ok.filter(x=>x.picture).length;
  $('aiUpload').innerHTML=`${errors.length?message(`Nothing will be uploaded until these are corrected:\n${errors.slice(0,30).join('\n')}`):''}
    <p>${ok.length} new question(s) ready (${pictures} with pictures) · ${duplicates} duplicate(s) skipped · ${errors.length} error(s)</p>
    ${unused.length?`<p class="small muted">Selected but not named in the Excel: ${E(unused.slice(0,10).join(', '))}${unused.length>10?' …':''}</p>`:''}
    ${S.upload.length?`<button id="aiImport" onclick="aisseeImport()">Upload ${S.upload.length} Question(s)</button>`:''}`;
}
function readExcel(input){
  const file=input.files?.[0];if(!file)return;
  if(!window.XLSX)return notify('Excel support is still loading. Please try again.');
  const reader=new FileReader();
  reader.onload=e=>{try{
    const wb=XLSX.read(e.target.result,{type:'array'});
    const ws=wb.Sheets[wb.SheetNames.includes('Questions')?'Questions':wb.SheetNames[0]];
    S.rawRows=XLSX.utils.sheet_to_json(ws,{defval:'',raw:false});
    preview();
  }catch(err){notify('Could not read Excel: '+err.message)}};
  reader.readAsArrayBuffer(file);
}
async function readPictures(input){
  S.upload=[];
  const pictures=[];
  for(const file of input.files)pictures.push({file,print:await fingerprint(file)});
  S.pictures=pictures;
  preview();
}
async function uploadPicture({file,print}){
  const ext=(file.name.split('.').pop()||'png').replace(/[^a-z0-9]/gi,'').toLowerCase();
  const path=`${current.id}/aissee/${print}.${ext}`;
  const bucket=sb.storage.from('assignment-question-images');
  const {error}=await bucket.upload(path,file,{contentType:file.type,upsert:false});
  if(error&&!/exists|duplicate/i.test(error.message))throw new Error(`Picture "${file.name}" could not be uploaded: ${error.message}`);
  return bucket.getPublicUrl(path).data.publicUrl;
}
async function importRows(){
  if(!S.upload.length)return;
  const button=$('aiImport');button.disabled=true;
  try{await saveRows(button);}
  finally{button.disabled=false;}
}
async function saveRows(button){
  const find=async(subject_id,name,parent_id)=>{
    let l=S.lessons.find(x=>x.subject_id===subject_id&&(x.parent_id||null)===parent_id&&norm(x.name)===norm(name));
    if(!l){l=await must(sb.from('aissee_lessons').insert({teacher_id:current.id,subject_id,parent_id,name}).select('*').single());S.lessons.push(l);}
    return l.id;
  };
  // Pictures first: if one fails, no question is saved.
  const urls=new Map(),withPicture=S.upload.filter(x=>x.picture);
  for(const [i,{picture}] of withPicture.entries()){
    button.textContent=`Uploading picture ${i+1} of ${withPicture.length}…`;
    if(!urls.has(picture))urls.set(picture,await uploadPicture(picture));
  }
  button.textContent='Saving questions…';
  const rows=[];
  for(const {q,lessonName,sub,picture} of S.upload){
    let lesson_id=null;
    if(lessonName)lesson_id=await find(q.subject_id,lessonName,null);
    if(sub)lesson_id=await find(q.subject_id,sub,lesson_id);
    rows.push({...q,image_url:picture?urls.get(picture):null,lesson_id,teacher_id:current.id});
  }
  await must(sb.from('aissee_questions').insert(rows));   // one request: all rows or none
  S.upload=[];S.filter={subject:'',lesson:'',topic:'',search:''};
  await load();notify(`${rows.length} question(s) uploaded.`,'success');bank();
}

/* ---------- question paper: language, students, subjects, questions ---------- */
async function loadClasses(){
  const all=await must(sb.from('classes').select('id,name,course,jnvst_parent_id').eq('teacher_id',current.id).eq('course',cfg().course).order('name'));
  S.classes=(all||[]).sort((a,b)=>!!a.jnvst_parent_id-!!b.jnvst_parent_id||a.name.localeCompare(b.name));
}
async function loadStudents(){
  const ids=S.classes.map(c=>c.id);
  const members=ids.length?await fetchAll(()=>sb.from('class_students').select('student_id,class_id').in('class_id',ids).order('student_id').order('class_id')):[];
  const groups=new Map();
  members.forEach(m=>{if(!groups.has(m.student_id))groups.set(m.student_id,new Set());groups.get(m.student_id).add(m.class_id);});
  let people=[];
  for(const part of chunks([...groups.keys()]))people=people.concat(await must(sb.from('profiles').select('id,full_name,roll_no').in('id',part)));
  const byId=new Map(people.map(p=>[p.id,p]));
  S.students=[...groups].map(([id,classIds])=>({id,classIds,name:byId.get(id)?.full_name||'(no name)',roll:byId.get(id)?.roll_no||''}))
    .sort((a,b)=>String(a.roll).localeCompare(String(b.roll),undefined,{numeric:true})||a.name.localeCompare(b.name));
}
const LANG_NAMES={BOTH:'English + Assamese',EN:'English',AS:'Assamese'};
const isLanguage=s=>cfg().assamese&&/^language/i.test(t(s.name));
const secLang=s=>isLanguage(s)?S.P.langPart:S.P.lang;
const inLesson=(q,lid)=>!lid||q.lesson_id===lid||lesson(q.lesson_id)?.parent_id===lid;
const pool=s=>S.questions.filter(q=>q.subject_id===s.id&&hasLang(q,secLang(s))&&inLesson(q,S.P.rows[s.id].lesson)&&inTopics(q,S.P.rows[s.id].topics)
  &&!(S.P.hideGiven&&S.P.given.has(q.id)));
const question=id=>S.questions.find(q=>q.id===id);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const ticked=()=>S.subjects.filter(s=>S.P.rows[s.id].on);

async function testForm(kind){
  page(`${cfg().label} — Question Paper`,`<div class="card"><p class="muted">Loading…</p></div>`);
  await load();await loadClasses();await loadStudents();
  const mock=kind==='MOCK';
  S.draft=null;
  S.P={kind,lang:cfg().assamese?'BOTH':'EN',langPart:'EN',minutes:cfg().minutes,selected:new Set(),find:'',hideGiven:false,given:new Set(),
    tab:'',qfind:'',rows:Object.fromEntries(S.subjects.map(s=>[s.id,{on:mock&&s.question_count>0,count:mock?s.question_count:10,lesson:'',topics:[],chosen:[]}]))};
  const years=[...new Set(S.lessons.filter(l=>norm(lesson(l.parent_id)?.name)==='previous year papers').map(l=>l.name))].sort().reverse();
  page(`${cfg().label} — Question Paper`,`<div class="card"><h2>1. Paper and language</h2>
    <label>Question paper title (printed on the paper)</label><input id="aiTTitle" placeholder="For example: MOCK TEST FOR ARITHMETIC">
    <div class="grid"><div><label>Type</label><select id="aiTKind" onchange="aisseeKind(this.value)"><option value="MOCK" ${mock?'selected':''}>Mock Test</option><option value="PRACTICE" ${mock?'':'selected'}>Practice Assignment</option></select></div>
    <div><label>Language</label><select id="aiTLang" onchange="aisseeLang(this.value)">${(cfg().assamese?['BOTH','EN','AS']:['EN']).map(v=>`<option value="${v}">${LANG_NAMES[v]}</option>`).join('')}</select></div>
    <div id="aiTTimeBox" ${mock?'':'class="hidden" style="display:none"'}><label>Time (minutes)</label><input id="aiTTime" type="number" min="1" value="${cfg().minutes}"></div></div></div>
  <div class="card"><h2>2. Students <span class="small muted" id="aiSelCount"></span></h2>
    ${S.students.length?`<div>${S.classes.map(c=>{const n=S.students.filter(s=>s.classIds.has(c.id)).length;return n?`<label style="display:inline-block;margin:0 16px 6px 0"><input type="checkbox" class="aiTClass" value="${c.id}" style="width:auto;margin-right:6px" onchange="aisseeGroup('${c.id}',this.checked)">${c.jnvst_parent_id?'Sub-group':'Group'}: ${E(c.name)} (${n})</label>`:'';}).join('')}</div>
    <input id="aiTFind" placeholder="Search name or roll number" oninput="aisseeFind(this.value)">
    <div class="actions"><button class="secondary" onclick="aisseeAll(true)">Select all shown</button><button class="secondary" onclick="aisseeAll(false)">Clear all</button></div>
    <div id="aiStudents" style="max-height:260px;overflow:auto"></div>`
    :'<div class="notice">No students in the AISSEE groups yet. You can still build and print a paper.</div>'}</div>
  <div class="card"><h2>3. Subjects</h2>
    ${years.length?`<label>Previous year paper (optional)</label><select id="aiTYear" onchange="aisseeYear(this.value)"><option value="">— Choose my own —</option>${years.map(y=>`<option value="${E(y)}">${E(y)}</option>`).join('')}</select>`:''}
    <div id="aiSubjects"></div>
    <label style="display:block;margin-top:8px"><input type="checkbox" id="aiHide" style="width:auto;margin-right:8px" onchange="aisseeHide(this.checked)">Hide questions already given to the selected students</label></div>
  <div class="card"><h2>4. Questions</h2><p class="small muted">Tick the questions you want. Any places left are filled automatically when you press Preview.</p>
    <div id="aiTabs" class="actions"></div><input id="aiQFind" placeholder="Search questions, then press Enter" onchange="aisseeQFind(this.value)"><div id="aiPickList" style="max-height:420px;overflow:auto"></div></div>
  <div class="card"><div class="actions"><button onclick="aisseePick()">Preview Paper</button>${back()}</div></div><div id="aiDraft"></div><div id="aiOmr"></div>`);
  drawStudents();drawSubjects();drawPicker();
}

/* step 2: students */
const shownStudents=()=>{const f=S.P.find.toLowerCase();return S.students.filter(s=>!f||`${s.name} ${s.roll}`.toLowerCase().includes(f));};
function drawStudents(){
  const el=$('aiStudents');if(!el)return;
  el.innerHTML=shownStudents().map(s=>`<label style="display:block"><input type="checkbox" class="aiTStudent" value="${E(s.id)}" ${S.P.selected.has(s.id)?'checked':''} style="width:auto;margin-right:8px" onchange="aisseeStudent(this.value,this.checked)">${s.roll?E(s.roll)+' · ':''}${E(s.name)} <span class="small muted">${E([...s.classIds].map(id=>S.classes.find(c=>c.id===id)?.name).filter(Boolean).join(', '))}</span></label>`).join('')||'<p class="muted">No students match.</p>';
  $('aiSelCount').textContent=`${S.P.selected.size} selected`;
  document.querySelectorAll('.aiTClass').forEach(box=>{
    const members=S.students.filter(s=>s.classIds.has(box.value)),n=members.filter(s=>S.P.selected.has(s.id)).length;
    box.checked=!!n&&n===members.length;box.indeterminate=n>0&&n<members.length;
  });
}
async function studentsChanged(){
  drawStudents();
  if(S.P.hideGiven){await loadGiven();dropAuto();drawSubjects();drawPicker();}
}
async function toggleStudent(id,on){S.P.selected[on?'add':'delete'](id);await studentsChanged();}
async function toggleGroup(classId,on){S.students.filter(s=>s.classIds.has(classId)).forEach(s=>S.P.selected[on?'add':'delete'](s.id));await studentsChanged();}
async function toggleAll(on){if(on)shownStudents().forEach(s=>S.P.selected.add(s.id));else S.P.selected.clear();await studentsChanged();}
async function loadGiven(){
  const given=new Set();
  const mine=await fetchAll(()=>sb.from('assignments').select('id').eq('created_by',current.id).eq('aissee_class',S.level).order('id'));
  const ours=new Set(mine.map(a=>a.id)),had=new Set();
  for(const part of chunks([...S.P.selected]))(await fetchAll(()=>sb.from('assignment_students').select('assignment_id,student_id').in('student_id',part).order('assignment_id').order('student_id')))
    .forEach(l=>{if(ours.has(l.assignment_id))had.add(l.assignment_id);});
  for(const part of chunks([...had]))(await fetchAll(()=>sb.from('questions').select('id,aissee_question_id').in('assignment_id',part).order('id')))
    .forEach(q=>{if(q.aissee_question_id)given.add(q.aissee_question_id);});
  S.P.given=given;
}

/* step 3: subjects */
function drawSubjects(){
  $('aiSubjects').innerHTML=S.subjects.map(s=>{const r=S.P.rows[s.id];return `<div class="student-card">
    <label><input type="checkbox" class="aiTOn" data-subject="${s.id}" ${r.on?'checked':''} style="width:auto;margin-right:8px" onchange="aisseeRow('${s.id}','on',this.checked)"><b>${E(s.name)}</b> <span class="small muted">${pool(s).length} available</span></label>
    ${r.on?`<div class="grid"><div><label>Number of questions</label><input class="aiTCount" data-subject="${s.id}" type="number" min="1" value="${r.count}" onchange="aisseeRow('${s.id}','count',this.value)"></div>
      <div><label>Lesson / year</label><select class="aiTLesson" data-subject="${s.id}" onchange="aisseeRow('${s.id}','lesson',this.value)">${lessonOptions(s.id,r.lesson,'All lessons')}</select></div>
      <div><label>Group / Topic</label>${topicPicker('aisseeRow',s,r.topics)}</div>
      ${isLanguage(s)?`<div><label>Language of this section</label><select id="aiTLangPart" onchange="aisseeLangPart(this.value)">${['EN','AS'].map(v=>`<option value="${v}" ${v===S.P.langPart?'selected':''}>${LANG_NAMES[v]}</option>`).join('')}</select></div>`:''}</div>`:''}</div>`;}).join('');
}
function clearPreview(){S.draft=null;if($('aiDraft'))$('aiDraft').innerHTML='';if($('aiOmr'))$('aiOmr').innerHTML='';}
// Automatic picks are thrown away on any change; hand picks stay while their language still fits.
function dropAuto(){
  S.subjects.forEach(s=>{const r=S.P.rows[s.id];r.chosen=r.chosen.filter(x=>!x.auto&&question(x.id)&&hasLang(question(x.id),secLang(s)));});
  clearPreview();
}
function changed(){dropAuto();drawSubjects();drawPicker();}
function setRow(id,key,value){
  const r=S.P.rows[id];
  if(key==='count')r.count=Math.max(1,Math.floor(Number(value))||1);else r[key]=value;
  dropAuto();
  if(r.chosen.length>r.count)r.chosen.length=r.count;
  drawSubjects();drawPicker();
}
function setLang(lang){S.P.lang=lang;S.P.langPart=lang==='AS'?'AS':'EN';changed();}
function setLangPart(lang){S.P.langPart=lang;changed();}
function setKind(kind){
  S.P.kind=kind;
  $('aiTTimeBox').style.display=kind==='MOCK'?'':'none';$('aiTTimeBox').classList.toggle('hidden',kind!=='MOCK');
  clearPreview();
}
async function setHide(on){S.P.hideGiven=on;if(on)await loadGiven();changed();}
function setYear(year){
  S.subjects.forEach(s=>{
    const r=S.P.rows[s.id];r.chosen=[];
    if(!year){r.lesson='';return;}
    r.topics=[];
    const l=S.lessons.find(x=>x.subject_id===s.id&&x.name===year&&norm(lesson(x.parent_id)?.name)==='previous year papers');
    r.lesson=l?l.id:'';
    const n=l?pool(s).length:0;
    r.on=n>0;if(n)r.count=n;
  });
  changed();
}

/* step 4: questions */
const counter=s=>`${s.name}: ${S.P.rows[s.id].chosen.length} of ${S.P.rows[s.id].count}`;
function drawTabs(){
  $('aiTabs').innerHTML=ticked().map(s=>`<button class="${s.id===S.P.tab?'':'secondary'}" onclick="aisseeTab('${s.id}')">${E(counter(s))}</button>`).join('');
}
function drawPicker(){
  const list=ticked();
  if(!list.some(s=>s.id===S.P.tab))S.P.tab=list[0]?.id||'';
  drawTabs();
  const s=list.find(x=>x.id===S.P.tab);
  if(!s){$('aiPickList').innerHTML='<p class="muted">Tick a subject in step 3.</p>';return;}
  const r=S.P.rows[s.id],lang=secLang(s),chosen=new Set(r.chosen.map(x=>x.id)),needle=S.P.qfind.toLowerCase();
  const matches=q=>!needle||Object.values(q).join(' ').toLowerCase().includes(needle);
  const rows=[...r.chosen.map(x=>question(x.id)),...pool(s).filter(q=>!chosen.has(q.id))].filter(matches);
  $('aiPickList').innerHTML=(rows.slice(0,150).map(q=>{const x=textFor(q,lang);return `<label class="student-card" style="display:block;border-bottom:1px solid #e2e8f0;padding:8px 0"><input type="checkbox" class="aiTQ" value="${q.id}" ${chosen.has(q.id)?'checked':''} style="width:auto;margin-right:8px" onchange="aisseeChoose('${s.id}',this)">
    <span style="white-space:pre-wrap">${x.question==='[IMAGE QUESTION]'?'Picture question':math(x.question)}</span>
    ${q.image_url?`<br><img src="${E(q.image_url)}" alt="" style="max-width:100%;max-height:120px">`:''}
    <span class="small muted">Answer ${q.correct_option}${q.lesson_id?' · '+E(lessonPath(q.lesson_id)):''}${S.P.given.has(q.id)?' · given before':''}</span></label>`;}).join('')||'<p class="muted">No questions found for this language and lesson.</p>')
    +(rows.length>150?`<p class="small muted">Showing 150 of ${rows.length}. Search or choose a lesson to see others.</p>`:'');
  typeset();
}
function chooseQuestion(subjectId,box){
  const r=S.P.rows[subjectId];
  r.chosen=r.chosen.filter(x=>x.id!==box.value);
  if(box.checked){
    r.chosen.push({id:box.value,auto:false});
    if(r.chosen.length>r.count){r.count=r.chosen.length;drawSubjects();}
  }
  clearPreview();drawTabs();
}
function fill(){
  ticked().forEach(s=>{
    const r=S.P.rows[s.id],chosen=new Set(r.chosen.map(x=>x.id));
    const more=shuffle(pool(s).filter(q=>!chosen.has(q.id))).slice(0,Math.max(0,r.count-r.chosen.length));
    r.chosen.push(...more.map(q=>({id:q.id,auto:true})));
  });
}

/* preview, print and assign */
function pick(){
  if(!t($('aiTTitle').value)){$('aiTTitle').focus();return notify('Enter the question paper title in step 1.');}
  fill();drawPreview();drawPicker();
}
function pickAgain(){dropAuto();pick();}
function drawPreview(){
  const sections=ticked().map(s=>({subject:s,lang:secLang(s),items:S.P.rows[s.id].chosen.map(x=>question(x.id))})).filter(x=>x.items.length);
  const short=ticked().filter(s=>S.P.rows[s.id].chosen.length<S.P.rows[s.id].count).map(s=>`${s.name}: ${S.P.rows[s.id].chosen.length} of ${S.P.rows[s.id].count} available`);
  const total=sections.reduce((n,x)=>n+x.items.length,0);
  if(!total){S.draft=null;$('aiDraft').innerHTML=message(`No questions picked. ${short.join('; ')||'Tick a subject and enter how many questions you want.'}`);return;}
  const marks=sections.reduce((n,x)=>n+x.items.length*x.subject.marks_each,0);
  S.draft={sections,total,marks,lang:S.P.lang,assigned:false};
  const other=cfg().assamese&&S.P.lang!=='BOTH'?(S.P.lang==='EN'?'AS':'EN'):'';
  let n=0;
  $('aiDraft').innerHTML=`<div class="card"><h2>Preview: ${total} question(s) · ${marks} marks</h2>
    ${short.length?`<div class="notice"><b>Not enough questions:</b> ${E(short.join('; '))}</div>`:''}
    <div class="actions"><button id="aiAssign" onclick="aisseeAssign()">✅ Assign to Students</button><button class="secondary" onclick="aisseePickAgain()">↻ Pick Again</button>
    <button class="secondary" onclick="aisseePrint(false)">🖨 Question Paper</button><button class="secondary" onclick="aisseePrint(true)">🖨 Answer Key</button>
    ${other?`<button class="secondary" onclick="aisseeCopy('${other}')">Make ${LANG_NAMES[other]} copy</button>`:''}<button onclick="aisseeOmrPanel()" style="background:#b45309">📄 OMR Exam Sets</button></div>
    <p class="small muted">Pick Again keeps the questions you ticked yourself.</p>
    ${sections.map(sec=>`<h3>${E(sec.subject.name)} (${sec.items.length})${sec.lang!==S.P.lang?' — '+LANG_NAMES[sec.lang]:''}</h3>${sec.items.map(q=>{const x=textFor(q,sec.lang);return `<div class="student-card aiPQ" style="border-bottom:1px solid #e2e8f0;padding:10px 0"><b>${++n}.</b> <span style="white-space:pre-wrap">${x.question==='[IMAGE QUESTION]'?'':math(x.question)}</span>
      ${q.image_url?`<br><img src="${E(q.image_url)}" alt="" style="max-width:100%;max-height:160px">`:''}
      <div class="small">${LETTERS.map(L=>`(${L}) ${math(x[L])}`).join(' &nbsp; ')}</div>
      <span class="small muted">Answer ${q.correct_option}</span>
      <div class="actions"><button class="secondary" onclick="aisseeSwap('${sec.subject.id}','${q.id}')">Replace</button><button class="danger" onclick="aisseeRemove('${sec.subject.id}','${q.id}')">Remove</button></div></div>`;}).join('')}`).join('')}</div>`;
  typeset();
}
function swapQuestion(subjectId,id){
  const s=subject(subjectId),r=S.P.rows[subjectId],used=new Set(r.chosen.map(x=>x.id));
  const next=shuffle(pool(s).filter(q=>!used.has(q.id)))[0];
  if(!next)return notify('There is no other question for this subject and lesson.');
  r.chosen[r.chosen.findIndex(x=>x.id===id)]={id:next.id,auto:true};
  drawPreview();drawPicker();
}
function removeQuestion(subjectId,id){
  const r=S.P.rows[subjectId];
  r.chosen=r.chosen.filter(x=>x.id!==id);
  r.count=Math.max(1,r.chosen.length);
  if(!r.chosen.length)r.on=false;
  drawSubjects();drawPreview();drawPicker();
}
// Same questions in the other medium. Only the Language section gets different questions.
function otherCopy(lang){
  const before=LANG_NAMES[S.P.lang];let replaced=0;
  S.P.lang=lang;S.P.langPart=lang;
  S.subjects.forEach(s=>{const r=S.P.rows[s.id];
    if(isLanguage(s)){r.chosen=[];r.lesson=r.lesson&&pool(s).length?r.lesson:'';}
    else{const n=r.chosen.length;r.chosen=r.chosen.filter(x=>hasLang(question(x.id),lang)).map(x=>({id:x.id,auto:false}));if(r.on)replaced+=n-r.chosen.length;}
  });
  S.P.selected.clear();S.P.hideGiven=false;S.P.given=new Set();
  if($('aiHide'))$('aiHide').checked=false;
  $('aiTLang').value=lang;
  const title=$('aiTTitle');title.value=`${title.value.replace(new RegExp(`\\s*\\((English|Assamese)\\)$`),'')} (${LANG_NAMES[lang]})`;
  drawStudents();drawSubjects();pick();
  notify(`${LANG_NAMES[lang]} copy of the ${before} paper is ready. Now select its students.${replaced?` ${replaced} question(s) had no ${LANG_NAMES[lang]} version, so please check the preview.`:''}`,'success');
}
// Heading and first-page footer used on every printed AISSEE paper.
const FOOTER="Swarup Sir's Knowledge Hub, Ph: 98643-90279";
const HEAD_CSS=`.head{display:grid;grid-template-columns:24mm 1fr 24mm;align-items:center;text-align:center;font-family:'Times New Roman','Liberation Serif',serif}
  .head .brand{font-size:22px;font-weight:700;line-height:1.2}.head .exam{font-size:10.5pt;font-weight:700;margin-top:2px;white-space:nowrap}
  .head .date{align-self:start;text-align:left;font:10pt Arial;line-height:1.3}.head .title{font-size:13pt;font-weight:700;margin-top:3px;text-transform:uppercase}
  .head .set{justify-self:end;width:20mm;border:2px solid #000;font:11px Arial;padding:3px 0}.head .set b{display:block;font-size:24px}`;
// The date printed is the day the paper is printed.
const printDate=()=>{const d=new Date();return [d.getDate(),d.getMonth()+1].map(n=>String(n).padStart(2,'0')).join('-')+'-'+d.getFullYear();};
const paperHead=(set,title)=>`<div class="head"><div class="date">Exam Date:<br><b>${printDate()}</b></div><div><div class="brand">Swarup Sir's Knowledge Hub</div><div class="exam">ALL INDIA SAINIK SCHOOL ENTRANCE EXAM (AISSEE) for ${S.level===9?'IX':'VI'}</div><div class="title">${E(t(title).replace(/\s*\((English|Assamese)\)$/,''))}</div></div>${set?`<div class="set">SET<b>${set}</b></div>`:'<div></div>'}</div>`;
function printPaper(keyOnly){
  const d=S.draft;if(!d)return notify('Preview the paper first.');
  const A2=window.__aissee;if(!A2.buildPaperHtml)return notify('Please reload the page (Ctrl+Shift+R) and try again.');
  const title=t($('aiTTitle').value),minutes=S.P.kind==='MOCK'?Math.max(1,Number($('aiTTime').value)||cfg().minutes):null;
  const pc={title,lang:cfg().assamese?d.lang:'EN',assamese:!!cfg().assamese,minutes,font:'12',marksOn:true,key:false,keyOnly:!!keyOnly,
    subs:d.sections.map(sec=>({name:sec.subject.name,marks_each:Number(sec.subject.marks_each||1),part:isLanguage(sec.subject)?sec.lang:'',items:sec.items}))};
  A2.openPaperDoc(A2.buildPaperHtml(pc));
  pc.keyOnly=false;A2.savePaper('TEST',pc,d);          // a copy is kept in Saved Papers
}
async function assign(){
  const d=S.draft;if(!d||d.assigned)return;
  const title=t($('aiTTitle').value);
  if(!title)return notify('Enter a title.');
  const studentIds=[...S.P.selected];
  if(!studentIds.length)return notify('Select at least one student in step 2.');
  const button=$('aiAssign');button.disabled=true;
  let created=null;
  try{
    if(!confirm(`Give "${title}" (${d.total} questions) to ${studentIds.length} student(s)?`)){button.disabled=false;return;}
    const used=S.classes.filter(c=>S.students.some(s=>S.P.selected.has(s.id)&&s.classIds.has(c.id)));
    const subs=used.filter(c=>c.jnvst_parent_id);
    const main=S.classes.find(c=>!c.jnvst_parent_id);
    const mock=S.P.kind==='MOCK';
    created=await must(sb.from('assignments').insert({class_id:(subs[0]||used[0]).id,title,subject:d.sections.length===1?d.sections[0].subject.name:cfg().label,
      description:'',video_url:null,assignment_type:mock?'MOCK':'MCQ',time_limit:mock?Math.max(1,Number($('aiTTime').value)||cfg().minutes):null,shuffle_questions:false,shuffle_options:false,
      main_group:main?.name||cfg().label,sub_group:subs.map(c=>c.name).join(', '),created_by:current.id,aissee_class:S.level}).select('id').single());
    let order=0;
    const questions=d.sections.flatMap(sec=>sec.items.map(q=>{const x=textFor(q,sec.lang);return {assignment_id:created.id,question_text:x.question,
      option_a:x.A,option_b:x.B,option_c:x.C,option_d:x.D,correct_option:q.correct_option,explanation:q.explanation||null,image_url:q.image_url||null,
      question_order:++order,aissee_question_id:q.id,aissee_subject:sec.subject.name,aissee_marks:Number(sec.subject.marks_each)};}));
    await must(sb.from('questions').insert(questions));
    await must(sb.from('assignment_students').insert(studentIds.map(student_id=>({assignment_id:created.id,student_id}))));
    d.assigned=true;button.textContent=`Assigned to ${studentIds.length} student(s)`;
    notify(`Assigned to ${studentIds.length} student(s).`,'success');
  }catch(e){
    if(created){await sb.from('questions').delete().eq('assignment_id',created.id);await sb.from('assignments').delete().eq('id',created.id);}
    button.disabled=false;
    throw e;
  }
}

/* ---------- tests and section-wise results ---------- */
async function tests(){
  const list=await must(sb.from('assignments').select('id,title,assignment_type,sub_group,created_at').eq('created_by',current.id).eq('aissee_class',S.level).order('created_at',{ascending:false}));
  S.tests=list||[];
  page(`${cfg().label} Tests & Results`,`<div class="card"><div class="actions">${back()}</div>${S.tests.map(a=>`<div class="student-card"><b>${E(a.title)}</b>
    <div class="small muted">${a.assignment_type==='MOCK'?'Mock Test':'Practice'} · ${E(a.sub_group||'Main group')} · ${new Date(a.created_at).toLocaleDateString('en-IN')}</div>
    <div class="actions"><button onclick="aisseeResults('${a.id}')">Results</button><button class="danger" onclick="aisseeDeleteTest('${a.id}')">Delete</button></div></div>`).join('')||'<p class="muted">No AISSEE tests yet.</p>'}</div>`);
}
function score(questions,attempt,answers,names){
  const right=new Set(answers.filter(x=>x.attempt_id===attempt.id&&x.is_correct).map(x=>x.question_id));
  const by=Object.fromEntries(names.map(n=>[n,0]));let total=0;
  questions.forEach(q=>{if(right.has(q.id)){const m=Number(q.aissee_marks||1);by[q.aissee_subject||'Other']=(by[q.aissee_subject||'Other']||0)+m;total+=m;}});
  return {by,total};
}
async function results(id){
  const test=S.tests.find(a=>a.id===id);
  const questions=await must(sb.from('questions').select('id,aissee_subject,aissee_marks,question_order').eq('assignment_id',id).order('question_order'));
  const links=await fetchAll(()=>sb.from('assignment_students').select('student_id').eq('assignment_id',id).order('student_id'));
  const attempts=await fetchAll(()=>sb.from('attempts').select('*').eq('assignment_id',id).order('id'));
  let answers=[],people=[];
  for(const part of chunks(attempts.map(a=>a.id)))answers=answers.concat(await fetchAll(()=>sb.from('answers').select('attempt_id,question_id,is_correct').in('attempt_id',part).order('attempt_id').order('question_id')));
  for(const part of chunks(links.map(l=>l.student_id)))people=people.concat(await must(sb.from('profiles').select('id,full_name,roll_no').in('id',part)));
  const names=[...new Set(questions.map(q=>q.aissee_subject||'Other'))];
  const max=questions.reduce((n,q)=>n+Number(q.aissee_marks||1),0);
  const latest=new Map();
  attempts.forEach(a=>{const old=latest.get(a.student_id);if(!old||Number(a.attempt_number||1)>Number(old.attempt_number||1))latest.set(a.student_id,a);});
  const rows=links.map(l=>{const p=people.find(x=>x.id===l.student_id)||{},at=latest.get(l.student_id);
    return {name:p.full_name||'',roll:p.roll_no||'',score:at?score(questions,at,answers,names):null};})
    .sort((a,b)=>(b.score?.total??-1)-(a.score?.total??-1)||a.name.localeCompare(b.name));
  S.report={test,names,max,rows};
  page(`Results — ${test.title}`,`<div class="card"><div class="actions"><button onclick="aisseeExport()">⬇ Excel</button><button class="secondary" onclick="aisseeTests()">← Tests</button></div>
    <p class="small muted">Marks follow the AISSEE weight of each subject, with no negative marking. Latest attempt is shown.</p>
    <div style="overflow:auto"><table><thead><tr><th>Rank</th><th>Name</th><th>Roll No</th>${names.map(n=>`<th>${E(n)}</th>`).join('')}<th>Total / ${max}</th></tr></thead><tbody>
    ${rows.map((r,i)=>`<tr><td>${r.score?i+1:'—'}</td><td>${E(r.name)}</td><td>${E(r.roll)}</td>${names.map(n=>`<td>${r.score?r.score.by[n]:'—'}</td>`).join('')}<td><b>${r.score?r.score.total:'Not submitted'}</b></td></tr>`).join('')}
    </tbody></table></div></div>`);
}
function exportResults(){
  const r=S.report;if(!r||!window.XLSX)return notify('Excel support is still loading. Please try again.');
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Rank','Name','Roll No',...r.names,`Total (of ${r.max})`],
    ...r.rows.map((x,i)=>[x.score?i+1:'',x.name,x.roll,...r.names.map(n=>x.score?x.score.by[n]:''),x.score?x.score.total:'Not submitted'])]),'Results');
  XLSX.writeFile(wb,`${r.test.title.replace(/[^\w\- ]+/g,'-')}.xlsx`);
}
async function deleteTest(id){
  const a=S.tests.find(x=>x.id===id);
  if(!confirm(`Delete "${a.title}"?\n\nThis permanently removes it with all student answers and results.`))return;
  await deleteAssignmentCascade(id);
  await tests();
}

// Shared with aissee-omr.js
window.__aissee={S,cfg,t,E,math,must,fetchAll,chunks,page,back,textFor,hasLang,shuffle,guard,LETTERS,LANG_NAMES,
  load,loadClasses,loadStudents,lessonOptions,lessonPath,typeset,paperHead,HEAD_CSS,FOOTER,isLanguage,secLang,inLesson,inTopics,topicPicker,topicOptions,topicsOf,groupsOf,topicPath,topicCount,isTopicLesson,lesson,subject,norm,printOf,fingerprint,uploadPicture,testForm,drawStudents,drawSubjects,drawPicker,pick};
Object.assign(window,{
  aisseeHome:guard(home),aisseeNewSubject:newSubject,aisseeSubject:subjectPage,aisseeSaveSubject:guard(saveSubject),aisseeDeleteSubject:guard(deleteSubject),
  aisseeAddLesson:guard(addLesson),aisseeRenameLesson:guard(renameLesson),aisseeDeleteLesson:guard(deleteLesson),
  aisseeQuestionForm:questionForm,aisseeFormSubject:()=>{const v=$('aiQSubject').value;$('aiQLesson').innerHTML=lessonOptions(v,'','— None —');if($('aiQTopic'))$('aiQTopic').innerHTML=topicOptions(v,'','— No topic yet —')},
  aisseeRemoveImage:btn=>{S.editImage=null;btn.parentElement.remove()},aisseeSaveQuestion:guard(saveQuestion),
  aisseeBank:bank,aisseeFilter:setFilter,aisseeDeleteQuestion:guard(deleteQuestion),
  aisseeBulk:bulk,aisseeTemplate:template,aisseeReadExcel:readExcel,aisseePictures:guard(readPictures),aisseeImport:guard(importRows),
  aisseeTestForm:guard(testForm),aisseePick:pick,aisseePickAgain:pickAgain,aisseePrint:printPaper,aisseeAssign:guard(assign),
  aisseeKind:setKind,aisseeLang:setLang,aisseeLangPart:setLangPart,aisseeStudent:guard(toggleStudent),aisseeGroup:guard(toggleGroup),aisseeAll:guard(toggleAll),
  aisseeFind:v=>{S.P.find=v;drawStudents()},aisseeRow:setRow,aisseeTopicTick:topicTick,aisseeTopicOpen:(k,o)=>{(S.topicOpen=S.topicOpen||new Set())[o?'add':'delete'](k)},aisseeTopicClear:(fn,sid)=>window[fn](sid,'topics',[]),aisseeHide:guard(setHide),aisseeYear:setYear,aisseeTab:id=>{S.P.tab=id;drawPicker()},
  aisseeQFind:v=>{S.P.qfind=v;drawPicker()},aisseeChoose:chooseQuestion,aisseeSwap:swapQuestion,aisseeRemove:removeQuestion,aisseeCopy:otherCopy,
  aisseeTests:guard(tests),aisseeResults:guard(results),aisseeExport:exportResults,aisseeDeleteTest:guard(deleteTest)
});
})();
