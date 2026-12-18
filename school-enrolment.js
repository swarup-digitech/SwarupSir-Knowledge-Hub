/* Swarup Sir's Knowledge Hub — School Course subject enrolment.
   A student with no saved subject studies ALL subjects.
   Needs sql/STUDENT_SUBJECTS.sql. Used by teacher-dashboard.html and main.html (teacher). */
(function(root){
'use strict';
const notReady=err=>!!err&&(['42P01','PGRST205','PGRST202'].includes(err.code)||/student_school_subjects|set_student_school_subjects/.test(err.message||'')&&/does not exist|not find|schema cache/i.test(err.message||''));
const isId=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(v||''));
let ready=true;

// Map studentId -> Set of subject ids (only students who have a restricted list)
async function load(ids){
  const map=new Map();ids=[...new Set((ids||[]).filter(Boolean))];
  for(let i=0;i<ids.length;i+=50){
    const {data,error}=await sb.from('student_school_subjects').select('student_id,subject_id').in('student_id',ids.slice(i,i+50)).order('student_id').limit(1000);
    if(error){if(notReady(error)){ready=false;return new Map();}throw error;}
    (data||[]).forEach(r=>{if(!map.has(r.student_id))map.set(r.student_id,new Set());map.get(r.student_id).add(String(r.subject_id));});
  }
  ready=true;return map;
}
// accepts a subject id or a subject name
async function subjectId(v){
  v=String(v||'').trim();if(!v||isId(v))return v;
  const {data,error}=await sb.from('school_subjects').select('id,name');if(error)throw error;
  const hit=(data||[]).find(s=>String(s.name||'').trim().toLowerCase()===v.toLowerCase());return hit?String(hit.id):'';
}
// keep only the students who study this subject (no subject chosen = keep all)
async function filter(ids,subject){
  const sid=await subjectId(subject);if(!sid||!(ids||[]).length)return ids||[];
  const map=await load(ids);return ids.filter(id=>!map.has(id)||map.get(id).has(sid));
}
async function assignmentSubject(assignmentId){
  const {data,error}=await sb.from('assignments').select('*').eq('id',assignmentId).single();if(error)throw error;
  return data.school_subject_id||data.subject||'';
}
async function save(studentId,subjectIds){
  const {error}=await sb.rpc('set_student_school_subjects',{p_student:studentId,p_subjects:subjectIds||[]});
  if(error)throw new Error(notReady(error)?'Please run STUDENT_SUBJECTS.sql in Supabase first.':error.message);
}

/* ------------------------------- teacher dashboard screens ------------------------------- */
const subjects=()=>(typeof schoolSubjects!=='undefined'?schoolSubjects:[]);
const label=set=>!set?'All':subjects().filter(s=>set.has(String(s.id))).map(s=>s.name).join(', ')||'Other (inactive)';

// tick boxes inside the Add / Edit student form
function boxes(set){
  if(!subjects().length)return '<div class="small muted">Add subjects first (📚 Subjects).</div>';
  return `<label>Subjects of this student</label><div style="display:flex;flex-wrap:wrap;gap:14px">${subjects().map(s=>`<label style="margin:0;font-weight:500"><input type="checkbox" class="enrol-box" value="${esc(s.id)}" ${!set||set.has(String(s.id))?'checked':''} style="width:auto;margin-right:6px">${esc(s.name)}</label>`).join('')}</div><div class="small muted">All ticked = all subjects, including subjects you add later.</div>`;
}
// returns null when the form has no boxes, [] for "all subjects"; throws if nothing is ticked
function read(){
  const all=[...document.querySelectorAll('.enrol-box')];if(!all.length)return null;
  const on=all.filter(x=>x.checked).map(x=>x.value);
  if(!on.length)throw new Error('Tick at least one subject.');
  return on.length===all.length?[]:on;
}
async function fillForm(boxId,studentId){
  const el=document.getElementById(boxId);if(!el)return;
  try{const map=studentId?await load([studentId]):await load([]);
    el.innerHTML=ready?boxes(map.get(studentId)):'<div class="notice">To choose subjects, first run STUDENT_SUBJECTS.sql in Supabase.</div>';}
  catch(e){el.innerHTML=`<div class="notice">Could not load subjects: ${esc(e.message)}</div>`;}
}
// the "Subjects" column of the student list
let shown=new Map(),shownFor='';
async function fillColumn(){
  const cells=[...document.querySelectorAll('[data-enrol]')];if(!cells.length)return;
  const ids=cells.map(c=>c.dataset.enrol),key=ids.join();
  try{if(key!==shownFor){shown=await load(ids);shownFor=key;}}catch(_){return;}
  cells.forEach(c=>{if(c.isConnected)c.textContent=ready?label(shown.get(c.dataset.enrol)):'—';});
}
function forget(){shownFor='';}

// one screen to tick subjects for a whole class
let grid={ids:[],before:new Map()};
function manage(classId){
  forget();
  const cid=classId||classes[0]?.id||'';
  document.getElementById('app').innerHTML=`${header('☑ Student Subjects')}<div class="card"><label>Class</label><select onchange="SchoolEnrol.manage(this.value)">${classes.map(c=>`<option value="${esc(c.id)}" ${c.id===cid?'selected':''}>${esc(c.name)}</option>`).join('')}</select><div id="enrolGrid" style="overflow:auto;margin-top:12px">Loading…</div><div class="actions" style="margin-top:12px"><button id="enrolSave" onclick="SchoolEnrol.saveGrid()" disabled>💾 Save</button><button class="secondary" onclick="home()">← Dashboard</button></div></div>`;
  drawGrid(cid);
}
async function drawGrid(cid){
  const box=document.getElementById('enrolGrid'),subs=subjects();
  const list=students.filter(s=>s.class_id===cid).sort((a,b)=>String(a.roll_no||'').localeCompare(String(b.roll_no||''),undefined,{numeric:true}));
  if(!subs.length){box.innerHTML='<div class="notice">Add subjects first (📚 Subjects).</div>';return;}
  if(!list.length){box.innerHTML='<div class="notice">No students in this class.</div>';return;}
  let map;try{map=await load(list.map(s=>s.id));}catch(e){box.innerHTML=`<div class="notice">${esc(e.message)}</div>`;return;}
  if(!ready){box.innerHTML='<div class="notice">First run <b>STUDENT_SUBJECTS.sql</b> in Supabase > SQL Editor, then open this page again.</div>';return;}
  if(!box.isConnected)return;
  grid={ids:list.map(s=>s.id),before:new Map()};
  list.forEach(s=>grid.before.set(s.id,subs.filter(x=>!map.has(s.id)||map.get(s.id).has(String(x.id))).map(x=>String(x.id)).join()));
  box.innerHTML=`<p class="small muted">Untick the subjects a student does <b>not</b> study. The box at the top of a column ticks or unticks everyone.</p><table><thead><tr><th>Roll No</th><th>Student</th>${subs.map((x,i)=>`<th><label style="margin:0">${esc(x.name)}<br><input type="checkbox" style="width:auto" onchange="document.querySelectorAll('.eg-${i}').forEach(b=>b.checked=this.checked)"></label></th>`).join('')}</tr></thead><tbody>${list.map(s=>`<tr><td>${esc(s.roll_no||'—')}</td><td><b>${esc(s.full_name)}</b></td>${subs.map((x,i)=>`<td><input type="checkbox" class="eg-${i}" data-s="${esc(s.id)}" value="${esc(x.id)}" ${grid.before.get(s.id).split(',').includes(String(x.id))?'checked':''} style="width:auto"></td>`).join('')}</tr>`).join('')}</tbody></table>`;
  document.getElementById('enrolSave').disabled=false;
}
async function saveGrid(){
  const btn=document.getElementById('enrolSave'),changed=[];
  for(const id of grid.ids){
    const all=[...document.querySelectorAll(`#enrolGrid input[data-s="${id}"]`)],on=all.filter(x=>x.checked).map(x=>x.value);
    if(on.join()===grid.before.get(id))continue;
    if(!on.length)return notify('Every student needs at least one subject. Please check the list.');
    changed.push([id,on.length===all.length?[]:on,on.join()]);
  }
  if(!changed.length)return notify('Nothing was changed.');
  btn.disabled=true;let done=0;
  try{for(const [id,list,sig] of changed){await save(id,list);grid.before.set(id,sig);done++;}notify(`Subjects saved for ${done} student(s).`);}
  catch(e){notify(`Saved ${done} of ${changed.length}. ${e.message}`);}
  btn.disabled=false;forget();
}

/* ------------------------------- bulk upload from Excel ------------------------------- */
// "Mathematics, Science" -> ids; blank or "All" -> [] (all subjects); unknown names are returned in bad
function parseList(text){
  const names=String(text||'').split(/[,;\n]+/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean),ids=new Set(),bad=[];
  if(!names.length||names.some(n=>n.toLowerCase()==='all'))return {ids:[],bad};
  names.forEach(n=>{const s=subjects().find(x=>String(x.name||'').trim().replace(/\s+/g,' ').toLowerCase()===n.toLowerCase());if(s)ids.add(String(s.id));else bad.push(n);});
  return {ids:ids.size===subjects().length?[]:[...ids],bad};
}
// run before any student is created; returns one subject list for every row
async function checkBulk(rows){
  const lists=[],errs=[];
  rows.forEach(r=>{const p=parseList(r.subjects);lists.push(p.ids);if(p.bad.length)errs.push(`Row ${r.row}: unknown subject "${p.bad.join('", "')}"`);});
  if(errs.length)throw new Error(`${errs.join('\n')}\n\nYour subjects: ${subjects().map(s=>s.name).join(', ')||'none'}`);
  if(lists.some(l=>l.length)){
    const {error}=await sb.from('student_school_subjects').select('student_id').limit(1);
    if(error)throw new Error(notReady(error)?'Please run STUDENT_SUBJECTS.sql in Supabase first, or leave the Subjects column empty.':error.message);
  }
  return lists;
}
// after creation (students list reloaded): save the subjects of the students that were created
async function saveBulk(results,lists){
  const failed=[];
  for(let i=0;i<results.length;i++){
    const r=results[i];if(!r.success||!lists[i]?.length)continue;
    try{const s=students.find(x=>x.class_id===r.class_id&&String(x.roll_no)===String(r.roll_no));if(!s)throw new Error('student not found');await save(s.id,lists[i]);}
    catch(e){failed.push(`${r.name||''} — Roll ${r.roll_no||''}: ${e.message}`);}
  }
  forget();return failed;
}
function template(){
  const subs=subjects().map(s=>s.name),cls=classes[0]?.name||'Class X';
  const wb=XLSX.utils.book_new();
  const ws=XLSX.utils.aoa_to_sheet([['Name','Roll No','Class','Password','Subdivision','Subjects']]);ws['!cols']=[{wch:24},{wch:10},{wch:14},{wch:12},{wch:16},{wch:36}];
  XLSX.utils.book_append_sheet(wb,ws,'Students');
  const help=XLSX.utils.aoa_to_sheet([['How to fill the Students sheet'],['Name, Roll No, Class and Password are required. Password: at least 6 characters.'],['Subjects: write one or more names with commas. Leave empty (or write All) for all subjects.'],[`Example row: Anu Das | 001 | ${cls} | abc123 | | ${subs.slice(0,2).join(', ')||'All'}`],[],['Your classes'],...classes.map(c=>[c.name]),[],['Your subjects'],...subs.map(n=>[n])]);help['!cols']=[{wch:90}];
  XLSX.utils.book_append_sheet(wb,help,'Help');
  XLSX.writeFile(wb,'Students_Upload_Template.xlsx');
}


/* ------------------------------- download students as Excel ------------------------------- */
async function exportStudents(list,fileTag){
  list=list||students;
  if(!list.length)return notify('No students to download.');
  if(window.skhLib)await window.skhLib('xlsx');
  if(typeof XLSX==='undefined')return notify('Excel library could not load. Check internet and try again.');
  let map=new Map(),subNote='';
  try{map=await load(list.map(s=>s.id));if(!ready)subNote='Subjects not available (run STUDENT_SUBJECTS.sql).';}catch(e){subNote='Subjects could not be loaded.';}
  const subs=subjects(),all=subs.map(s=>s.name).join(', ');
  const sorted=[...list].sort((a,b)=>String(a.className||'').localeCompare(String(b.className||''),undefined,{numeric:true})||String(a.roll_no||'').localeCompare(String(b.roll_no||''),undefined,{numeric:true}));
  const gname=id=>(typeof groups!=='undefined'?groups:[]).find(g=>g.id===id)?.name||'';
  const head=['Sr No','Student Name','Roll No','Login ID','Password','Class','Subdivision','Subjects'];
  const rows=sorted.map((s,i)=>[i+1,s.full_name||'',s.roll_no||'',s.email||s.username||'',s.password||'',s.className||'',gname(s.school_group_id),subNote?'':(map.has(s.id)?label(map.get(s.id)):(all||'All'))]);
  const ws=XLSX.utils.aoa_to_sheet([head,...rows]);
  ws['!cols']=[{wch:6},{wch:28},{wch:10},{wch:26},{wch:14},{wch:14},{wch:16},{wch:44}];
  ws['!freeze']={xSplit:0,ySplit:1};
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Students');
  const d=new Date().toISOString().slice(0,10);
  XLSX.writeFile(wb,`School_Students_${(fileTag||'All').replace(/[^A-Za-z0-9]+/g,'_')}_${d}.xlsx`);
  notify(`Downloaded ${rows.length} student(s).${subNote?'\n'+subNote:''}`);
}

root.SchoolEnrol={exportStudents,checkBulk,saveBulk,template,parseList,load,filter,subjectId,assignmentSubject,save,boxes,read,fillForm,fillColumn,forget,manage,saveGrid};
})(window);
