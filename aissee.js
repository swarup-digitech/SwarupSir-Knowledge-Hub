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
const S={level:6,subjects:[],lessons:[],questions:[],classes:[],filter:{subject:'',lesson:'',search:''},upload:[],draft:null};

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
const subject=id=>S.subjects.find(s=>s.id===id);
const lesson=id=>S.lessons.find(l=>l.id===id);
const lessonPath=id=>{const l=lesson(id);if(!l)return '';const p=lesson(l.parent_id);return p?`${p.name} › ${l.name}`:l.name;};
const lessonOptions=(subjectId,selected,first)=>`<option value="">${first}</option>`+S.lessons.filter(l=>l.subject_id===subjectId)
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
  if(level)S.filter={subject:'',lesson:'',search:''};
  page('AISSEE',`<div class="card"><p class="muted">Loading…</p></div>`);
  await load();
  const as=cfg().assamese;
  page(`${cfg().label} — Subjects, Questions & Tests`,`${nav()}
  <div class="card"><div class="actions">
    <button onclick="aisseeQuestionForm()">➕ Add Question</button>
    <button onclick="aisseeBulk()">📥 Bulk Upload (Excel)</button>
    <button onclick="aisseeBank()">📚 Question Bank</button>
    <button onclick="aisseeTestForm('MOCK')" style="background:#b45309">📝 Create Mock Test</button>
    <button onclick="aisseeTestForm('PRACTICE')">+ Practice Assignment</button>
    <button onclick="aisseeTests()">📊 Tests & Results</button>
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
  const q={subject_id:$('aiQSubject').value,lesson_id:$('aiQLesson').value||null,difficulty:val('aiQDiff'),correct_option:$('aiQKey').value,explanation:val('aiQExp'),image_url:S.editImage};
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
    if(another){questionForm();$('aiQLesson').value=q.lesson_id||'';notify('Question saved.','success');}
    else bank();
  }finally{if($('aiQSave'))$('aiQSave').disabled=false;}
}

/* ---------- question bank ---------- */
function filtered(){
  const f=S.filter,needle=f.search.toLowerCase();
  return S.questions.filter(q=>(!f.subject||q.subject_id===f.subject)
    &&(!f.lesson||q.lesson_id===f.lesson||lesson(q.lesson_id)?.parent_id===f.lesson)
    &&(!needle||Object.values(q).join(' ').toLowerCase().includes(needle)));
}
function bank(){
  const f=S.filter;
  page(`${cfg().label} Question Bank`,`<div class="card"><div class="grid">
    <div><label>Subject</label><select id="aiFSubject" onchange="aisseeFilter('subject',this.value)"><option value="">All subjects</option>${S.subjects.map(s=>`<option value="${s.id}" ${s.id===f.subject?'selected':''}>${E(s.name)}</option>`).join('')}</select></div>
    <div><label>Lesson</label><select onchange="aisseeFilter('lesson',this.value)">${lessonOptions(f.subject,f.lesson,'All lessons')}</select></div>
    <div><label>Search</label><input value="${E(f.search)}" onchange="aisseeFilter('search',this.value)" placeholder="Type and press Enter"></div></div>
    <div class="actions"><button onclick="aisseeQuestionForm()">➕ Add Question</button><button onclick="aisseeBulk()">📥 Bulk Upload</button>${back()}</div></div>
  <div class="card">${listHtml(filtered())}</div>`);
}
function listHtml(rows){
  if(!rows.length)return '<p class="muted">No questions found.</p>';
  return `<p class="small muted">${rows.length} question(s)${rows.length>200?' — showing the first 200; use the filters to narrow down':''}</p>`+rows.slice(0,200).map((q,i)=>`<div class="student-card">
    <div class="small muted">${i+1}. ${E(subject(q.subject_id)?.name)}${q.lesson_id?' · '+E(lessonPath(q.lesson_id)):''} · Answer ${q.correct_option} · ${[hasText(q)&&hasLang(q,'EN')?'English':'',hasText(q)&&hasLang(q,'AS')?'Assamese':'',q.image_url?'Picture':''].filter(Boolean).join(' + ')}</div>
    ${t(q.question_en)?`<div>${math(q.question_en)}</div>`:''}${t(q.question_as)?`<div>${math(q.question_as)}</div>`:''}
    ${q.image_url?`<img src="${E(q.image_url)}" alt="" style="max-width:100%;max-height:160px">`:''}
    <div class="actions"><button class="secondary" onclick="aisseeQuestionForm('${q.id}')">Edit</button><button class="danger" onclick="aisseeDeleteQuestion('${q.id}')">Delete</button></div></div>`).join('');
}
function setFilter(key,value){S.filter[key]=value;if(key==='subject')S.filter.lesson='';bank();}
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
  S.upload=[];S.filter={subject:'',lesson:'',search:''};
  await load();notify(`${rows.length} question(s) uploaded.`,'success');bank();
}

/* ---------- create a mock test or practice assignment ---------- */
async function loadClasses(){
  const all=await must(sb.from('classes').select('id,name,course,jnvst_parent_id').eq('teacher_id',current.id).eq('course',cfg().course).order('name'));
  S.classes=(all||[]).sort((a,b)=>!!a.jnvst_parent_id-!!b.jnvst_parent_id||a.name.localeCompare(b.name));
}
async function testForm(kind){
  await load();await loadClasses();
  S.draft=null;S.kind=kind;
  const mock=kind==='MOCK';
  page(`${cfg().label} — ${mock?'Mock Test':'Practice Assignment'}`,`<div class="card">
    <label>Title</label><input id="aiTTitle" value="${E(`${cfg().label} ${mock?'Mock Test':'Practice'} ${new Date().toLocaleDateString('en-IN')}`)}">
    <div class="grid"><div><label>Language</label><select id="aiTLang">${cfg().assamese?'<option value="BOTH">English + Assamese</option><option value="EN">English</option><option value="AS">Assamese</option>':'<option value="EN">English</option>'}</select></div>
    ${mock?`<div><label>Time (minutes)</label><input id="aiTTime" type="number" min="1" value="${cfg().minutes}"></div>`:''}</div>
    <h3>Questions per subject</h3><div class="grid">${S.subjects.map(s=>`<div><label>${E(s.name)} <span class="small muted">(${S.questions.filter(q=>q.subject_id===s.id).length} in bank)</span></label>
      <input class="aiTCount" data-subject="${s.id}" type="number" min="0" value="${mock?s.question_count:0}">
      ${mock?'':`<select class="aiTLesson" data-subject="${s.id}">${lessonOptions(s.id,'','All lessons')}</select>`}</div>`).join('')}</div>
    <h3>Give to</h3>${S.classes.map(c=>`<label style="display:block"><input type="checkbox" class="aiTClass" value="${c.id}" style="width:auto;margin-right:8px">${c.jnvst_parent_id?'Sub-group: ':'Everyone directly in '}${E(c.name)}</label>`).join('')||'<div class="notice">No AISSEE group yet. Open the Dashboard once so the fixed groups are created.</div>'}
    <div class="actions"><button onclick="aisseePick()">Pick Questions & Preview</button>${back()}</div></div><div id="aiDraft"></div>`);
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function pick(){
  const lang=$('aiTLang').value,title=t($('aiTTitle').value);
  const classIds=[...document.querySelectorAll('.aiTClass:checked')].map(x=>x.value);
  if(!title)return notify('Enter a title.');
  const sections=[],short=[];
  S.subjects.forEach(s=>{
    const want=Number(document.querySelector(`.aiTCount[data-subject="${s.id}"]`)?.value||0);
    if(want<=0)return;
    const lid=document.querySelector(`.aiTLesson[data-subject="${s.id}"]`)?.value||'';
    const pool=S.questions.filter(q=>q.subject_id===s.id&&hasLang(q,lang)&&(!lid||q.lesson_id===lid||lesson(q.lesson_id)?.parent_id===lid));
    if(pool.length<want)short.push(`${s.name}: ${pool.length} of ${want} available`);
    const items=shuffle(pool).slice(0,want);
    if(items.length)sections.push({subject:s,items});
  });
  const total=sections.reduce((n,x)=>n+x.items.length,0);
  if(!total){S.draft=null;$('aiDraft').innerHTML=message(`No questions picked. ${short.join('; ')||'Enter how many questions you want.'}`);return;}
  const marks=sections.reduce((n,x)=>n+x.items.length*x.subject.marks_each,0);
  S.draft={title,lang,classIds,sections,total,marks,short,kind:S.kind,minutes:S.kind==='MOCK'?Math.max(1,Number($('aiTTime').value)||cfg().minutes):null};
  let n=0;
  $('aiDraft').innerHTML=`<div class="card"><h2>${total} question(s) · ${marks} marks</h2>
    ${short.length?`<div class="notice"><b>Not enough questions:</b> ${E(short.join('; '))}</div>`:''}
    <div class="actions"><button id="aiAssign" onclick="aisseeAssign()">✅ Assign to Students</button><button class="secondary" onclick="aisseePick()">↻ Pick Again</button>
    <button class="secondary" onclick="aisseePrint(false)">🖨 Question Paper</button><button class="secondary" onclick="aisseePrint(true)">🖨 Answer Key</button></div>
    ${sections.map(sec=>`<h3>${E(sec.subject.name)} (${sec.items.length})</h3>${sec.items.map(q=>`<div class="student-card"><b>${++n}.</b> <span style="white-space:pre-wrap">${math(textFor(q,lang).question)}</span> <span class="small muted">Answer ${q.correct_option}</span></div>`).join('')}`).join('')}</div>`;
  typeset();
}
function printPaper(keyOnly){
  const d=S.draft;if(!d)return notify('Pick the questions first.');
  const w=window.open('','_blank');if(!w)return notify('Allow pop-ups to print.');
  let n=0;
  const body=d.sections.map(sec=>`<h2>${E(sec.subject.name)}</h2>`+sec.items.map(q=>{
    const x=textFor(q,d.lang);n++;
    if(keyOnly)return `<span class="k">${n}. <b>${q.correct_option}</b></span>`;
    return `<div class="q"><div><b>${n}.</b> <span class="p">${x.question==='[IMAGE QUESTION]'?'':math(x.question)}</span></div>${q.image_url?`<img src="${E(q.image_url)}">`:''}<div class="o">${LETTERS.map(L=>`<div>(${L}) ${math(x[L])}</div>`).join('')}</div></div>`;
  }).join('')).join('');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${E(d.title)}</title><style>body{font-family:'Noto Sans Bengali',Arial,sans-serif;margin:24px}h1,h2{text-align:center;margin:8px}h2{font-size:17px}.q{break-inside:avoid;margin:12px 0}.p{white-space:pre-wrap}img{max-width:70%;max-height:260px}.o{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:4px 0 0 24px}.k{display:inline-block;width:80px;margin:3px 0}</style>
  <h1>${E(d.title)}${keyOnly?' — Answer Key':''}</h1><p style="text-align:center">Questions: ${d.total} · Marks: ${d.marks}${d.minutes?` · Time: ${d.minutes} minutes`:''}</p>${body}
  <script>window.MathJax={startup:{pageReady:()=>MathJax.startup.defaultPageReady().then(()=>print())}}<\/script><script src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-chtml.js"><\/script>`);
  w.document.close();
}
async function assign(){
  const d=S.draft;if(!d)return;
  // Read the ticks again: they may have changed since the preview.
  d.classIds=[...document.querySelectorAll('.aiTClass:checked')].map(x=>x.value);
  if(!d.classIds.length)return notify('Tick at least one group under "Give to".');
  $('aiAssign').disabled=true;
  let created=null;
  try{
    const members=await fetchAll(()=>sb.from('class_students').select('student_id,class_id').in('class_id',d.classIds).order('student_id'));
    const studentIds=[...new Set(members.map(m=>m.student_id))];
    if(!studentIds.length){$('aiAssign').disabled=false;return notify('There are no students in the ticked group(s).');}
    if(!confirm(`Give "${d.title}" (${d.total} questions) to ${studentIds.length} student(s)?`)){$('aiAssign').disabled=false;return;}
    const chosen=d.classIds.map(id=>S.classes.find(c=>c.id===id));
    const main=S.classes.find(c=>!c.jnvst_parent_id);
    const mock=d.kind==='MOCK';
    created=await must(sb.from('assignments').insert({class_id:chosen[0].id,title:d.title,subject:d.sections.length===1?d.sections[0].subject.name:cfg().label,
      description:'',video_url:null,assignment_type:mock?'MOCK':'MCQ',time_limit:d.minutes,shuffle_questions:false,shuffle_options:false,
      main_group:main?.name||cfg().label,sub_group:chosen.filter(c=>c.jnvst_parent_id).map(c=>c.name).join(', '),created_by:current.id,aissee_class:S.level}).select('id').single());
    let order=0;
    const questions=d.sections.flatMap(sec=>sec.items.map(q=>{const x=textFor(q,d.lang);return {assignment_id:created.id,question_text:x.question,
      option_a:x.A,option_b:x.B,option_c:x.C,option_d:x.D,correct_option:q.correct_option,explanation:q.explanation||null,image_url:q.image_url||null,
      question_order:++order,aissee_question_id:q.id,aissee_subject:sec.subject.name,aissee_marks:Number(sec.subject.marks_each)};}));
    await must(sb.from('questions').insert(questions));
    await must(sb.from('assignment_students').insert(studentIds.map(student_id=>({assignment_id:created.id,student_id}))));
    notify(`Assigned to ${studentIds.length} student(s).`,'success');
    S.draft=null;await tests();
  }catch(e){
    if(created){await sb.from('questions').delete().eq('assignment_id',created.id);await sb.from('assignments').delete().eq('id',created.id);}
    if($('aiAssign'))$('aiAssign').disabled=false;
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

Object.assign(window,{
  aisseeHome:guard(home),aisseeNewSubject:newSubject,aisseeSubject:subjectPage,aisseeSaveSubject:guard(saveSubject),aisseeDeleteSubject:guard(deleteSubject),
  aisseeAddLesson:guard(addLesson),aisseeRenameLesson:guard(renameLesson),aisseeDeleteLesson:guard(deleteLesson),
  aisseeQuestionForm:questionForm,aisseeFormSubject:()=>{$('aiQLesson').innerHTML=lessonOptions($('aiQSubject').value,'','— None —')},
  aisseeRemoveImage:btn=>{S.editImage=null;btn.parentElement.remove()},aisseeSaveQuestion:guard(saveQuestion),
  aisseeBank:bank,aisseeFilter:setFilter,aisseeDeleteQuestion:guard(deleteQuestion),
  aisseeBulk:bulk,aisseeTemplate:template,aisseeReadExcel:readExcel,aisseePictures:guard(readPictures),aisseeImport:guard(importRows),
  aisseeTestForm:guard(testForm),aisseePick:pick,aisseePrint:printPaper,aisseeAssign:guard(assign),
  aisseeTests:guard(tests),aisseeResults:guard(results),aisseeExport:exportResults,aisseeDeleteTest:guard(deleteTest)
});
})();
