/* AISSEE offline OMR exams: paper sets, Excel results, marks list, error bank and
 * class discussion PDF. Loaded after aissee.js. Reuses the JNVST Excel reader
 * (omrParseSheet) and discussion pages (omr-discussion.js). */
(function(){
'use strict';
const A=window.__aissee;
const {S,t,E,math,must,fetchAll,chunks,page,back,textFor,hasLang,shuffle,guard,LETTERS,LANG_NAMES}=A;
const cfg=A.cfg;
const $=id=>document.getElementById(id);
const O={exams:[],exam:null,results:[],check:null,bank:null};

const SUBJECT_AS={'mathematics':'গণিত','language':'ভাষা','intelligence':'বুদ্ধিমত্তা','general knowledge':'সাধাৰণ জ্ঞান'};
const setNames=exam=>Object.keys(exam.paper.sets).sort();
const keyOf=(exam,set,i)=>exam.paper.questions[exam.paper.sets[set].items[i].id].correct_option;
const date=v=>new Date(v).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
function omrFail(e){
  const m=e?.message||String(e);
  if(/aissee_omr_/.test(m)&&/does not exist|schema cache|could not find/i.test(m))
    return notify('OMR exams are not set up yet. Run AISSEE_OMR_SETUP.sql in the Supabase SQL Editor, then try again.');
  notify(m);
}
const safe=fn=>async(...a)=>{try{return await fn(...a)}catch(e){omrFail(e)}};

/* ---------- 1. make the sets from the previewed paper ---------- */
function panel(){
  if(!S.draft)return notify('Preview the paper first.');
  const media=cfg().assamese?['EN','AS']:['EN'];
  const first=S.P.lang==='BOTH'?media:[S.P.lang];
  $('aiOmr').innerHTML=`<div class="card"><h2>Offline OMR exam</h2>
    <label>Question papers in</label><div>${media.map(m=>`<label style="display:inline-block;margin-right:18px"><input type="checkbox" class="aiOMedium" value="${m}" ${first.includes(m)?'checked':''} style="width:auto;margin-right:6px">${LANG_NAMES[m]}</label>`).join('')}</div>
    <label>Sets in each language</label><select id="aiOSets"><option value="2">2 sets</option><option value="3">3 sets (one language only)</option><option value="4">4 sets (one language only)</option></select>
    <p class="small muted">${cfg().assamese?'With both languages: English is Set A and B, Assamese is Set C and D. The set letter on the OMR sheet tells the app which paper the student wrote. ':''}Your OMR sheet needs ${S.draft.total} answer rows.</p>
    <div class="actions"><button id="aiOCreate" onclick="aisseeOmrCreate()">Create OMR Exam</button></div><div id="aiOMsg"></div></div>`;
  $('aiOmr').scrollIntoView({behavior:'smooth'});
}
// Questions that share a picture (a passage) stay together.
function blocks(items){
  const by=new Map();
  items.forEach(q=>{const k=q.image_url||q.id;if(!by.has(k))by.set(k,[]);by.get(k).push(q);});
  return [...by.values()];
}
function buildPaper(media,count){
  const d=S.draft,questions={},sets={},problems=[],sections=d.sections.map(s=>({name:s.subject.name,marks:Number(s.subject.marks_each)}));
  const perMedium=media.map(m=>d.sections.map(sec=>{
    const s=sec.subject;
    if(!A.isLanguage(s)){
      const missing=sec.items.filter(q=>!hasLang(q,m)).length;
      if(missing)problems.push(`${s.name}: ${missing} question(s) have no ${LANG_NAMES[m]} version. Replace them in the preview.`);
      return {s,lang:m,items:sec.items};
    }
    // Language section: use the ticked questions when they are in this language, otherwise pick others.
    if(sec.lang===m)return {s,lang:m,items:sec.items};
    const lid=S.P.rows[s.id].lesson;
    const pool=S.questions.filter(q=>q.subject_id===s.id&&hasLang(q,m)&&A.inLesson(q,lid)&&A.inTopics(q,S.P.rows[s.id].topics)&&!(S.P.hideGiven&&S.P.given.has(q.id)));
    if(pool.length<sec.items.length)problems.push(`${s.name}: only ${pool.length} ${LANG_NAMES[m]} question(s) available, ${sec.items.length} needed.`);
    return {s,lang:m,items:shuffle(pool).slice(0,sec.items.length)};
  }));
  if(problems.length)return {problems:[...new Set(problems)]};
  // The same new order for Set B in every language, so the other subjects stay in step.
  const orders=new Map();
  let letter=0;
  media.forEach((m,mi)=>{
    for(let k=0;k<count;k++){
      const items=[];
      perMedium[mi].forEach(({s,lang,items:list},si)=>{
        const key=A.isLanguage(s)?`${m}:${k}:${si}`:`${k}:${si}`;
        if(!orders.has(key))orders.set(key,k===0?blocks(list).flat():shuffle(blocks(list)).flat());
        orders.get(key).forEach(q=>{
          items.push({id:q.id,lang,s:si});
          const copy={subject:s.name,marks:Number(s.marks_each),image_url:q.image_url||null,correct_option:q.correct_option,explanation:q.explanation||null};
          ['en','as'].forEach(c=>{copy['question_'+c]=q['question_'+c]||null;LETTERS.forEach(L=>copy[`option_${L.toLowerCase()}_${c}`]=q[`option_${L.toLowerCase()}_${c}`]||null);});
          questions[q.id]=copy;
        });
      });
      sets[LETTERS[letter++]]={medium:m,items};
    }
  });
  return {paper:{sections,questions,sets}};
}
async function create(){
  const media=[...document.querySelectorAll('.aiOMedium:checked')].map(x=>x.value);
  const count=Number($('aiOSets').value),title=t($('aiTTitle').value);
  if(!title)return notify('Enter a title.');
  if(!media.length)return notify('Tick at least one language.');
  if(media.length*count>4)return notify('An OMR sheet has set letters A to D only. With both languages, choose 2 sets.');
  const built=buildPaper(media,count);
  if(built.problems){$('aiOMsg').innerHTML=message(built.problems.join('\n'));return;}
  const d=new Date(),code=`AQ-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,'X')}`;
  $('aiOCreate').disabled=true;
  try{
    const row=await must(sb.from('aissee_omr_exams').insert({teacher_id:current.id,class_level:S.level,code,title,
      minutes:S.P.kind==='MOCK'?Math.max(1,Number($('aiTTime').value)||cfg().minutes):null,paper:built.paper}).select('*').single());
    O.exams=[row,...O.exams];
    await open(row.id);
    notify('OMR exam saved. Print each set below.','success');
  }finally{if($('aiOCreate'))$('aiOCreate').disabled=false;}
}

/* ---------- 1b. make the OMR exam from a paper kept in Saved Papers ---------- */
async function fromSaved(id){
  const r=(window.__savedRows||[]).find(x=>x.id===id);
  if(!r)return notify('Open Saved Papers again and retry.');
  const c=r.config||{},subs=c.subs||[];
  if(!subs.length)return notify('This saved paper has no questions.');
  // Already made once? Open it instead of creating a second copy.
  const old=(await must(sb.from('aissee_omr_exams').select('*').eq('teacher_id',current.id).eq('class_level',r.class_level))||[]).find(x=>x.paper&&x.paper.savedId===id);
  if(old){O.exams=[old,...O.exams.filter(e=>e.id!==old.id)];return open(old.id);}
  const letters=c.perms?['A','B','C','D']:['A'],medium=c.lang==='AS'?'AS':'EN';
  if(!confirm(`Create an OMR exam from "${r.title}"?\n\nSets: ${letters.join(', ')} (same question order as the printed paper). You can then upload the OMR result and make the Discussion PDF.`))return;
  const questions={},sets={};
  const sections=subs.map(x=>({name:x.name,marks:Number(x.marks_each||1)}));
  letters.forEach(L=>{
    const items=[];
    subs.forEach((sub,si)=>{
      const order=c.perms&&c.perms[L]?c.perms[L][si]:sub.items.map((_,k)=>k);
      order.forEach(k=>{
        const q=sub.items[k];if(!q)return;
        items.push({id:q.id,lang:medium,s:si});
        if(!questions[q.id]){
          const copy={subject:sub.name,marks:Number(sub.marks_each||1),image_url:q.image_url||null,correct_option:q.correct_option,explanation:q.explanation||null};
          ['en','as'].forEach(l=>{copy['question_'+l]=q['question_'+l]||null;LETTERS.forEach(X=>copy[`option_${X.toLowerCase()}_${l}`]=q[`option_${X.toLowerCase()}_${l}`]||null);});
          questions[q.id]=copy;
        }
      });
    });
    sets[L]={medium,items};
  });
  const d=new Date(),code=`AQ-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}-${Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,'X')}`;
  const row=await must(sb.from('aissee_omr_exams').insert({teacher_id:current.id,class_level:r.class_level,code,title:r.title,minutes:null,
    paper:{sections,questions,sets,savedId:id}}).select('*').single());
  O.exams=[row,...O.exams];
  await open(row.id);
  notify('OMR exam created from the saved paper. Upload the OMR result below.','success');
}

/* ---------- 2. exam list and exam page ---------- */
async function list(){
  O.exams=await must(sb.from('aissee_omr_exams').select('*').eq('teacher_id',current.id).eq('class_level',S.level).order('created_at',{ascending:false}))||[];
  page(`${cfg().label} OMR Exams`,`<div class="card"><div class="actions"><button onclick="aisseeTestForm('MOCK')">➕ New OMR Exam</button><button onclick="aisseeErrorBank()">⚠ Error Bank</button>${back()}</div>
    <p class="small muted">New exam: choose subjects and number of questions, press Preview Paper, then OMR Exam Sets.</p></div>
    <div class="card">${O.exams.map(x=>`<div class="student-card" style="border-bottom:1px solid #e2e8f0;padding:8px 0"><b>${E(x.title)}</b>
      <div class="small muted">${E(x.code)} · ${x.paper.sets[setNames(x)[0]].items.length} questions · Sets ${setNames(x).join(', ')} · ${date(x.created_at)}</div>
      <div class="actions"><button onclick="aisseeOmrOpen('${x.id}')">Open</button><button class="danger" onclick="aisseeOmrDelete('${x.id}')">Delete</button></div></div>`).join('')||'<p class="muted">No OMR exams yet.</p>'}</div>`);
}
async function open(id){
  O.exam=O.exams.find(x=>x.id===id)||await must(sb.from('aissee_omr_exams').select('*').eq('id',id).single());
  O.results=await fetchAll(()=>sb.from('aissee_omr_results').select('*').eq('exam_id',id).order('student_id'))||[];
  await A.loadClasses();await A.loadStudents();
  O.check=null;
  drawExam();
}
function drawExam(){
  const x=O.exam,sets=setNames(x),n=x.paper.sets[sets[0]].items.length;
  page(`OMR Exam — ${x.title}`,`<div class="card"><div class="actions"><button class="secondary" onclick="aisseeOmr()">← OMR Exams</button>${back()}</div>
      <p class="small muted">Paper code ${E(x.code)} · ${n} questions · ${x.minutes?x.minutes+' minutes · ':''}no negative marking</p></div>
    <div class="card"><h2>1. Print</h2><div class="actions">${sets.map(s=>`<button onclick="aisseeOmrPrint('${s}')">🖨 Set ${s} — ${LANG_NAMES[x.paper.sets[s].medium]}</button>`).join('')}<button class="secondary" onclick="aisseeOmrKey()">⬇ Answer Key (Excel)</button></div></div>
    <div class="card"><h2>2. Upload OMR result</h2><p class="small muted">Excel from your OMR scanner, with columns Roll No, Exam Set and Q 1 Options, Q 2 Options …</p>
      <input id="aiOFile" type="file" accept=".xlsx,.xls,.csv" onchange="aisseeOmrFile(this)"><div id="aiOCheck"></div></div>
    <div class="card"><h2>3. Results</h2>${marksHtml()}</div>
    <div class="card"><details><summary><b>Correct a wrong answer key</b></summary><p class="small muted">Marks, error bank and discussion PDF follow the new answer at once.</p>${keyEditor()}</details></div>`);
}
async function removeExam(id){
  const x=O.exams.find(e=>e.id===id);
  if(!confirm(`Delete "${x.title}"?\n\nThis also removes its OMR results and error bank entries.`))return;
  await must(sb.from('aissee_omr_exams').delete().eq('id',id));
  await list();
}

/* ---------- printing ---------- */
function printSet(letter){
  const x=O.exam,set=x.paper.sets[letter],as=set.medium==='AS',Q=x.paper.questions;
  const w=window.open('','_blank');if(!w)return notify('Allow pop-ups to print.');
  const marks=set.items.reduce((n,it)=>n+Q[it.id].marks,0);
  const rows=set.items.map((it,i)=>({it,q:Q[it.id],no:i+1,x:textFor(Q[it.id],it.lang)}));
  let body='',section=-1,shared='';
  rows.forEach((r,i)=>{
    if(r.it.s!==section){
      section=r.it.s;shared='';
      const sec=x.paper.sections[section],name=as?(SUBJECT_AS[sec.name.toLowerCase()]||sec.name):sec.name;
      body+=`<h2>${E(name)}</h2>`;
    }
    const img=r.q.image_url;
    let group=[];
    if(img)for(let j=i;j<rows.length&&rows[j].q.image_url===img&&rows[j].it.s===section;j++)group.push(rows[j].no);
    if(img&&img!==shared&&group.length>1){
      shared=img;
      body+=`<div class="pass"><p>${as?`প্ৰশ্ন ${group[0]} – ${group.at(-1)} তলৰ ছবিখনৰ ওপৰত আধাৰিত।`:`Questions ${group[0]} – ${group.at(-1)} are based on this picture.`}</p><img src="${E(img)}"></div>`;
    }
    const long=LETTERS.some(L=>String(r.x[L]).length>15);
    body+=`<div class="q"><div><b>${r.no}.</b> <span class="p">${r.x.question==='[IMAGE QUESTION]'?'':math(r.x.question)}</span></div>${img&&img!==shared?`<img src="${E(img)}"${r.x.question==='[IMAGE QUESTION]'?' class="whole"':''}>`:''}<div class="o${long?' one':''}">${LETTERS.map(L=>`<div>(${L}) ${math(r.x[L])}</div>`).join('')}</div></div>`;
  });
  const code=`${x.code}-${letter}`;
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${E(x.title)} — Set ${letter}</title>
  <style>@page{size:A4;margin:6mm 7mm 9mm;@bottom-center{content:"${code} · Page " counter(page);font-size:9px}}
  @page :first{@bottom-center{content:"${A.FOOTER}";font:700 11px Arial}@bottom-right{content:"${code} · Page 1";font-size:9px}}
  ${A.HEAD_CSS}
  body{font-family:'Noto Sans Bengali','Nirmala UI',Arial,sans-serif;font-size:12pt;line-height:1.25;margin:0}
    .meta{display:flex;justify-content:space-between;border-top:1.5px solid #000;border-bottom:1.5px solid #000;padding:3px 0;margin:6px 0;font-size:10.5pt;gap:8px;white-space:nowrap}
  .who{display:flex;gap:20px;margin:10px 0}.ins{border:1px solid #888;padding:5px 9px;margin-bottom:8px}
  .cols{column-count:2;column-gap:8mm;column-rule:1px solid #999}h2{column-span:all;text-align:center;font-size:12.5pt;margin:5px 0;break-after:avoid}
  .q{break-inside:avoid;margin:0 0 5px}.p{white-space:pre-wrap}img{width:72%;max-height:42mm;object-fit:contain;display:block;margin:3px auto}img.whole{width:auto;max-width:100%;max-height:80mm}
  .pass{column-span:all;text-align:center;break-inside:avoid;margin:6px 0}.pass img{width:72%;max-height:115mm}.pass p{font-weight:700;margin:3px}
  .o{display:grid;grid-template-columns:1fr 1fr;gap:1px 8px;margin:2px 0 0 18px}.o.one{grid-template-columns:1fr}</style>
  ${A.paperHead(letter,x.title)}
  <div class="meta"><span>${as?`প্ৰশ্ন: ${rows.length} · নম্বৰ: ${marks}${x.minutes?` · সময়: ${x.minutes} মিনিট`:''} · মাধ্যম: অসমীয়া`:`Questions: ${rows.length} · Marks: ${marks}${x.minutes?` · Time: ${x.minutes} minutes`:''} · Medium: English`}</span><span>Paper code: ${code}</span></div>
  <div class="who"><span style="flex:2">${as?'নাম':'Name'}: ______________________________</span><span style="flex:1">${as?'ৰোল নং':'Roll No'}: ____________</span></div>
  <div class="ins">${as?`OMR শ্বীটত ক'লা বা নীলা বল পেনেৰে বৃত্তটো পূৰ কৰা। তোমাৰ ৰোল নং লিখা আৰু ছেট <b>${letter}</b> চিহ্নিত কৰা। ভুল উত্তৰৰ বাবে নম্বৰ কটা নাযায়।`:`Fill the circle on the OMR sheet with a black or blue ball pen. Write your Roll No and mark Set <b>${letter}</b>. There is no negative marking.`}</div>
  <div class="cols">${body}</div>
  <script>window.MathJax={startup:{pageReady:()=>MathJax.startup.defaultPageReady().then(()=>Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})))).then(()=>print())}}<\/script><script src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-chtml.js"><\/script>`);
  w.document.close();
}
function answerKey(){
  if(!window.XLSX)return notify('Excel support is still loading. Please try again.');
  const x=O.exam,sets=setNames(x),n=x.paper.sets[sets[0]].items.length,wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Q No',...sets.map(s=>`Set ${s} (${LANG_NAMES[x.paper.sets[s].medium]})`)],
    ...Array.from({length:n},(_,i)=>[i+1,...sets.map(s=>keyOf(x,s,i))])]),'Answer Key');
  XLSX.writeFile(wb,`${x.code}-answer-key.xlsx`);
}
function keyEditor(){
  const x=O.exam,sets=setNames(x),where=new Map();
  sets.forEach(s=>x.paper.sets[s].items.forEach((it,i)=>{if(!where.has(it.id))where.set(it.id,[]);where.get(it.id).push(`${s}${i+1}`);}));
  return [...where].map(([id,at])=>{const q=x.paper.questions[id];return `<div style="display:flex;gap:10px;align-items:center;border-bottom:1px solid #e2e8f0;padding:4px 0">
    <span class="small" style="min-width:120px">${at.join(' · ')}</span><span class="small muted" style="flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${E(q.question_en||q.question_as||'Picture question')}</span>
    <select style="width:70px" aria-label="Correct answer" onchange="aisseeOmrSetKey('${id}',this.value)">${LETTERS.map(L=>`<option ${q.correct_option===L?'selected':''}>${L}</option>`).join('')}</select></div>`;}).join('');
}
async function setKey(id,value){
  const paper=O.exam.paper;
  paper.questions[id].correct_option=value;
  await must(sb.from('aissee_omr_exams').update({paper}).eq('id',O.exam.id));
  drawExam();notify('Answer key updated.','success');
}

/* ---------- 3. read the scanner's Excel and check it ---------- */
const rollKey=v=>{const s=String(v??'').trim().toUpperCase().replace(/\s+/g,'');return /^\d+$/.test(s)?String(Number(s)):s;};
function readFile(input){
  const file=input.files?.[0];if(!file)return;
  if(!window.XLSX||typeof omrParseSheet!=='function')return notify('Excel support is still loading. Please try again.');
  const reader=new FileReader();
  reader.onload=e=>{try{
    const wb=XLSX.read(e.target.result,{type:'array'});
    const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''});
    check(omrParseSheet(aoa),file.name,aoa);
  }catch(err){O.check=null;$('aiOCheck').innerHTML=message('Could not read the file: '+err.message);}};
  reader.readAsArrayBuffer(file);
}
function check(parsed,fileName,aoa){
  const x=O.exam,sets=setNames(x),n=x.paper.sets[sets[0]].items.length;
  if(parsed.N<n)throw new Error(`This exam has ${n} questions but the file has answers for only ${parsed.N}.`);
  if(!parsed.rows.length)throw new Error('No student answers were found in this file.');
  const keys=Object.fromEntries(sets.map(s=>[s,new Map(x.paper.sets[s].items.map((_,i)=>[i+1,keyOf(x,s,i)]))]));
  const otherCode=(`${fileName} ${aoa.slice(0,30).flat().join(' ')}`.toUpperCase().match(/AQ-\d{8}-[A-Z0-9]{4}/g)||[]).find(c=>c!==x.code);
  const rows=parsed.rows.map(r=>{
    const found=S.students.filter(s=>s.roll&&rollKey(s.roll)===rollKey(r.roll));
    let set=sets.includes(r.sheetSet)?r.sheetSet:'',note='';
    if(!set){
      const guess=omrDetectRowSet(r,keys,n);
      if(!r.sheetSet&&guess.sure){set=guess.set;note=`Set ${set} found from the answers`;}
      else note=r.sheetSet?`Sheet says set "${r.sheetSet}"`:'Set not marked';
    }
    return {roll:r.roll,name:r.name,answers:r.answers.slice(0,n),set,note,student:found.length===1?found[0].id:'',
      rollNote:found.length>1?'Two students have this Roll No':found.length?'':'Unknown Roll No'};
  });
  O.check={rows,absent:parsed.absent,otherCode};
  drawCheck();
}
function drawCheck(){
  const c=O.check,sets=setNames(O.exam);
  const problem=r=>!r.student||!r.set;
  const doubled=new Set(c.rows.map(r=>r.student).filter((id,i,all)=>id&&all.indexOf(id)!==i));
  const ready=c.rows.filter(r=>!problem(r)&&!doubled.has(r.student)).length;
  const had=new Set(O.results.map(r=>r.student_id)),again=c.rows.filter(r=>had.has(r.student)).length;
  const order=c.rows.map((r,i)=>[r,i]).sort((a,b)=>(problem(b[0])||doubled.has(b[0].student))-(problem(a[0])||doubled.has(a[0].student)));
  $('aiOCheck').innerHTML=`${c.otherCode?message(`The file mentions paper code ${c.otherCode}, but this exam is ${O.exam.code}. Check that you chose the right file.`):''}
    <p>${c.rows.length} sheet(s) read · <b>${ready} ready</b> · ${c.rows.length-ready} need attention${c.absent.length?` · ${c.absent.length} blank (absent)`:''}${again?` · ${again} will replace an earlier result`:''}</p>
    <div style="overflow:auto;max-height:380px"><table><thead><tr><th>Roll No</th><th>Student</th><th>Set</th><th>Answered</th><th>Note</th></tr></thead><tbody>
    ${order.map(([r,i])=>`<tr class="aiORow"><td>${E(r.roll)}</td>
      <td><select data-i="${i}" aria-label="Student" onchange="aisseeOmrFix(${i},'student',this.value)"><option value="">— Leave out —</option>${S.students.map(s=>`<option value="${E(s.id)}" ${s.id===r.student?'selected':''}>${E((s.roll?s.roll+' · ':'')+s.name)}</option>`).join('')}</select></td>
      <td><select aria-label="Set" onchange="aisseeOmrFix(${i},'set',this.value)"><option value="">?</option>${sets.map(s=>`<option ${s===r.set?'selected':''}>${s}</option>`).join('')}</select></td>
      <td>${r.answers.filter(Boolean).length}</td><td class="small">${E([doubled.has(r.student)?'Same student twice':'',r.student?'':r.rollNote,r.note].filter(Boolean).join(' · '))}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="actions"><button id="aiOSave" ${ready&&!doubled.size?'':'disabled'} onclick="aisseeOmrSave()">Save ${ready} result(s)</button></div>
    ${doubled.size?'<p class="small muted">Set one of the repeated rows to "Leave out" to continue.</p>':''}`;
}
function fix(i,key,value){O.check.rows[i][key]=value;if(key==='set')O.check.rows[i].note='';drawCheck();}
async function saveResults(){
  const rows=O.check.rows.filter(r=>r.student&&r.set);
  if(!rows.length)return;
  const left=O.check.rows.length-rows.length;
  if(left&&!confirm(`${left} sheet(s) will NOT be saved (no student or no set). Continue?`))return;
  $('aiOSave').disabled=true;
  await must(sb.from('aissee_omr_results').upsert(rows.map(r=>({exam_id:O.exam.id,teacher_id:current.id,student_id:r.student,set_code:r.set,answers:r.answers,imported_at:new Date().toISOString()})),{onConflict:'exam_id,student_id'}));
  await open(O.exam.id);
  notify(`${rows.length} result(s) saved. Error bank updated.`,'success');
}

/* ---------- marks list ---------- */
function scored(){
  const x=O.exam;
  return O.results.map(r=>{
    const by=x.paper.sections.map(()=>0);let total=0,right=0,wrong=0,skip=0;
    x.paper.sets[r.set_code]?.items.forEach((it,i)=>{
      const q=x.paper.questions[it.id],sel=t(r.answers[i]).toUpperCase();
      if(sel===q.correct_option){right++;total+=q.marks;by[it.s]+=q.marks;}else if(sel)wrong++;else skip++;
    });
    const s=S.students.find(p=>p.id===r.student_id)||{};
    return {id:r.student_id,name:s.name||'(student removed)',roll:s.roll||'',set:r.set_code,by,total,right,wrong,skip};
  }).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name));
}
const maxMarks=()=>{const x=O.exam;return x.paper.sets[setNames(x)[0]].items.reduce((n,it)=>n+x.paper.questions[it.id].marks,0);};
const rankOf=(rows,i)=>rows.findIndex(r=>r.total===rows[i].total)+1;
function marksHtml(){
  if(!O.results.length)return '<p class="muted">No results uploaded yet.</p>';
  const rows=scored(),names=O.exam.paper.sections.map(s=>s.name);
  return `<div class="actions"><button onclick="aisseeOmrDiscussion()">📽 Discussion PDF</button><button class="secondary" onclick="aisseeOmrMarks()">⬇ Marks (Excel)</button><button class="secondary" onclick="aisseeErrorBank()">⚠ Error Bank</button></div><div id="aiODisc"></div>
    <div style="overflow:auto"><table id="aiOMarks"><thead><tr><th>Rank</th><th>Name</th><th>Roll No</th><th>Set</th>${names.map(n=>`<th>${E(n)}</th>`).join('')}<th>Total / ${maxMarks()}</th><th>Wrong</th><th>Skipped</th><th></th></tr></thead><tbody>
    ${rows.map((r,i)=>`<tr><td>${rankOf(rows,i)}</td><td>${E(r.name)}</td><td>${E(r.roll)}</td><td>${r.set}</td>${r.by.map(v=>`<td>${v}</td>`).join('')}<td><b>${r.total}</b></td><td>${r.wrong}</td><td>${r.skip}</td><td><button class="danger" onclick="aisseeOmrRemove('${r.id}')">Remove</button></td></tr>`).join('')}
    </tbody></table></div>`;
}
function exportMarks(){
  if(!window.XLSX)return notify('Excel support is still loading. Please try again.');
  const rows=scored(),names=O.exam.paper.sections.map(s=>s.name),wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Rank','Name','Roll No','Set',...names,`Total (of ${maxMarks()})`,'Correct','Wrong','Skipped'],
    ...rows.map((r,i)=>[rankOf(rows,i),r.name,r.roll,r.set,...r.by,r.total,r.right,r.wrong,r.skip])]),'Marks');
  XLSX.writeFile(wb,`${O.exam.code}-marks.xlsx`);
}
async function removeResult(studentId){
  if(!confirm('Remove this student\'s result?'))return;
  await must(sb.from('aissee_omr_results').delete().eq('exam_id',O.exam.id).eq('student_id',studentId));
  await open(O.exam.id);
}

/* ---------- discussion PDF (same pages as JNVST) ---------- */
function discussionOptions(){
  const media=[...new Set(setNames(O.exam).map(s=>O.exam.paper.sets[s].medium))];
  const tick=(id,text,on)=>`<label style="display:flex;gap:8px;align-items:center"><input id="${id}" type="checkbox" style="width:auto" ${on?'checked':''}>${text}</label>`;
  $('aiODisc').innerHTML=`<div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin:10px 0">
    <div class="grid">${media.length>1?`<div><label>Students</label><select id="odMed"><option value="">Both languages together</option>${media.map(m=>`<option value="${m}">${LANG_NAMES[m]} paper only</option>`).join('')}</select></div>`:''}
    <div><label>Questions</label><select id="odWhich"><option value="mist">Only wrong or skipped by someone</option><option value="all">All questions</option></select></div>
    <div><label>Order</label><select id="odOrder"><option value="paper">Paper order</option><option value="most">Most mistakes first</option></select></div>
    <div><label>Page shape</label><select id="odShape"><option value="a4">A4 landscape</option><option value="wide">16:9 widescreen</option></select></div></div>
    ${tick('odAns','Mark the correct answer',1)}${tick('odCount','Show how many chose each option',1)}${tick('odNames','Show names of wrong / skipped students',1)}${tick('odRight','Show names of correct students',1)}${tick('odExpl','Show the explanation',0)}${tick('odSpace','Leave writing space',1)}
    <div class="actions"><button onclick="aisseeOmrDiscussionGo()">Create PDF</button></div></div>`;
}
function discussionData(medium){
  const x=O.exam,sets=setNames(x).filter(s=>!medium||x.paper.sets[s].medium===medium);
  const results=O.results.filter(r=>sets.includes(r.set_code));
  if(!results.length)throw new Error('No results for this language yet.');
  const items=new Map();
  sets.forEach(letter=>x.paper.sets[letter].items.forEach((it,i)=>{
    let item=items.get(it.id);
    if(!item){
      const q=x.paper.questions[it.id];
      const media=[...new Set(sets.filter(s=>x.paper.sets[s].items.some(y=>y.id===it.id)).map(s=>x.paper.sets[s].medium))];
      const text=textFor(q,media.length>1&&hasLang(q,'BOTH')?'BOTH':it.lang);
      item={key:it.id,correct:q.correct_option,where:new Map(),wrong:[],skip:[],right:[],pick:{A:0,B:0,C:0,D:0},first:it.s*10000+i+1,papers:0,
        row:{id:it.id,question_text:text.question,option_a:text.A,option_b:text.B,option_c:text.C,option_d:text.D,image_url:q.image_url,explanation:q.explanation}};
      items.set(it.id,item);
    }
    item.where.set(letter,i+1);
  }));
  results.forEach(r=>{
    const s=S.students.find(p=>p.id===r.student_id)||{};
    x.paper.sets[r.set_code].items.forEach((it,i)=>{
      const item=items.get(it.id),sel=t(r.answers[i]).toUpperCase();
      const who={name:s.name||'',roll:s.roll||'',no:i+1,set:r.set_code,sel};
      if(sel===item.correct)item.right.push(who);else if(sel)item.wrong.push(who);else item.skip.push(who);
      sel.split(/[^A-D]+/).filter(Boolean).forEach(L=>{if(item.pick[L]!=null)item.pick[L]++;});
    });
  });
  // A question that none of these students had (a set nobody wrote) gets no page.
  return {base:x.code,custom:false,items:[...items.values()].filter(i=>i.right.length+i.wrong.length+i.skip.length),bank:new Map(),title:x.title,subject:cfg().label,language:'',
    students:results.length,totalStudents:results.length,sets};
}
async function discussion(){
  const lib=window.__omrDiscussion;
  if(!lib||!lib.ensureLogo)return notify('Discussion PDF is not available. Please reload the page.');
  const medium=$('odMed')?.value||'',on=id=>$(id).checked;
  const o={shape:$('odShape').value,which:$('odWhich').value,order:$('odOrder').value,ans:on('odAns'),count:on('odCount'),names:on('odNames'),right:on('odRight'),expl:on('odExpl'),space:on('odSpace')};
  const data=discussionData(medium);
  const w=window.open('','_blank');if(!w)return notify('Allow pop-ups to make the PDF.');
  await lib.ensureLogo();
  // Keep the English and Assamese question on separate lines.
  w.document.open();w.document.write(lib.docHtml(data,o).replace('</style>','.qt{white-space:pre-line}</style>'));w.document.close();
}

/* ---------- Discuss PDF: tick questions from the bank and show them in class ---------- */
const D2={picked:[],subject:'',lesson:'',topic:'',find:'',title:'Class discussion',lang:'EN',level:0};
async function discussPick(){
  page(`${cfg().label} Discuss PDF`,'<div class="card"><p class="muted">Loading…</p></div>');
  await A.load();
  if(D2.level!==S.level)Object.assign(D2,{level:S.level,picked:[],subject:'',lesson:'',topic:'',find:'',title:'Class discussion',lang:cfg().assamese?'BOTH':'EN'});
  D2.picked=D2.picked.filter(id=>S.questions.some(q=>q.id===id));
  if(!S.subjects.some(s=>s.id===D2.subject))D2.subject=S.subjects[0]?.id||'';
  const tick=(id,text,on)=>`<label style="display:flex;gap:8px;align-items:center"><input id="${id}" type="checkbox" style="width:auto" ${on?'checked':''}>${text}</label>`;
  page(`${cfg().label} Discuss PDF`,`<div class="card"><div class="actions">${back()}<button class="secondary" onclick="aisseeDiscuss()">📊 Discuss test results (OMR / online)</button></div></div>
    <div class="card"><h2>1. Tick the questions</h2>
      <div class="grid"><div><label>Subject</label><select id="adSubject" onchange="aisseeDiscussFilter('subject',this.value)">${S.subjects.map(s=>`<option value="${s.id}" ${s.id===D2.subject?'selected':''}>${E(s.name)}</option>`).join('')}</select></div>
        <div><label>Lesson / year</label><select id="adLesson" onchange="aisseeDiscussFilter('lesson',this.value)"></select></div>
        <div><label>Group / Topic (chapter)</label><select id="adTopic" onchange="aisseeDiscussFilter('topic',this.value)"></select></div></div>
      <input id="adFind" placeholder="Search questions, then press Enter" value="${E(D2.find)}" onchange="aisseeDiscussFilter('find',this.value)">
      <div class="actions"><button class="secondary" onclick="aisseeDiscussAll(true)">Tick all shown</button><button class="secondary" onclick="aisseeDiscussAll(false)">Clear all</button><b id="adCount"></b></div>
      <div id="adList" style="max-height:420px;overflow:auto"></div></div>
    <div class="card"><h2>2. How to show them</h2>
      <label>Title</label><input id="adTitle" maxlength="80" value="${E(D2.title)}" onchange="aisseeDiscussSet('title',this.value)">
      <div class="grid">${cfg().assamese?`<div><label>Language</label><select id="adLang" onchange="aisseeDiscussSet('lang',this.value)">
        ${[['EN','English only'],['AS','Assamese only'],['BOTH','Both: English (Assamese) on one page'],['NEXT','Both: English, then Assamese on the next page']].map(([v,n])=>`<option value="${v}" ${v===D2.lang?'selected':''}>${n}</option>`).join('')}</select></div>`:''}
        <div><label>Page shape</label><select id="adShape"><option value="a4">A4 landscape</option><option value="wide">16:9 widescreen</option></select></div></div>
      ${tick('adAns','Show the answer on the next page',0)}${tick('adKey','Answer key on the last page',0)}${tick('adSpace','Leave writing space',1)}
      <div class="actions"><button onclick="aisseeDiscussMake()">📽 Create PDF</button></div></div>`);
  drawDiscussList();
}
// Group / Topic list for the chosen subject: "All topics", "No topic yet", then each group (all) with its topics.
function topicChoices(){
  const sid=D2.subject,n=id=>S.questions.filter(q=>q.subject_id===sid&&A.inTopics(q,[id])).length;
  const o=(v,label)=>`<option value="${E(v)}" ${D2.topic===v?'selected':''}>${label}</option>`;
  return o('','All topics')+o('__none',`No topic yet (${n('__none')})`)
    +A.groupsOf(sid).map(g=>o(g.id,`${E(g.name)} (all) (${n(g.id)})`)
      +A.topicsOf(sid).filter(x=>x.parent_id===g.id).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
        .map(k=>o(k.id,`&nbsp;&nbsp;${E(k.name)} (${n(k.id)})`)).join('')).join('');
}
function discussShown(){
  const needle=D2.find.toLowerCase();
  return S.questions.filter(q=>q.subject_id===D2.subject&&A.inLesson(q,D2.lesson)&&A.inTopics(q,D2.topic?[D2.topic]:[])&&(!needle||Object.values(q).join(' ').toLowerCase().includes(needle)));
}
// The English text, then the Assamese in ( ). Whatever exists is shown if one language is missing.
function discussText(q,lang){
  const field=(en,as)=>{en=t(en);as=t(as);
    if(lang==='AS')return as||en;
    if(lang==='BOTH')return en&&as&&en!==as?[en,as]:[en||as];
    return en||as;};
  const question=field(q.question_en,q.question_as),out={};
  out.question=(Array.isArray(question)?(question[1]?`${question[0]}\n(${question[1]})`:question[0]):question)||'[IMAGE QUESTION]';
  LETTERS.forEach(L=>{const v=field(q[`option_${L.toLowerCase()}_en`],q[`option_${L.toLowerCase()}_as`]);
    out[L]=(Array.isArray(v)?(v[1]?`${v[0]} (${v[1]})`:v[0]):v)||'Option '+L;});
  return out;
}
const hasAssamese=q=>!!t(q.question_as)||LETTERS.some(L=>t(q[`option_${L.toLowerCase()}_as`]));
const hasEnglish=q=>!!t(q.question_en)||LETTERS.some(L=>t(q[`option_${L.toLowerCase()}_en`]));
function drawDiscussList(){
  $('adLesson').innerHTML=A.lessonOptions(D2.subject,D2.lesson,'All lessons');
  $('adTopic').innerHTML=topicChoices();
  const rows=discussShown(),picked=new Set(D2.picked);
  $('adList').innerHTML=rows.slice(0,200).map(q=>{const x=discussText(q,cfg().assamese&&D2.lang!=='EN'?(D2.lang==='AS'?'AS':'BOTH'):'EN');
    return `<label style="display:block;border-bottom:1px solid #e2e8f0;padding:8px 0"><input type="checkbox" class="adQ" value="${q.id}" ${picked.has(q.id)?'checked':''} style="width:auto;margin-right:8px" onchange="aisseeDiscussTick(this.value,this.checked)">
      <span style="white-space:pre-line">${x.question==='[IMAGE QUESTION]'?'Picture question':math(x.question)}</span>
      ${q.image_url?`<br><img src="${E(q.image_url)}" alt="" style="max-width:100%;max-height:120px">`:''}
      <span class="small muted">${q.lesson_id?E(A.lessonPath(q.lesson_id)):''}${q.topic_id?' · 🏷 '+E(A.topicPath(q.topic_id)):''}</span></label>`;}).join('')
    +(rows.length>200?`<p class="small muted">Showing 200 of ${rows.length}. Choose a lesson, topic or search.</p>`:rows.length?'':'<p class="muted">No questions found.</p>');
  $('adCount').textContent=`${D2.picked.length} ticked`;
  A.typeset();
}
function discussFilter(key,value){D2[key]=value;if(key==='subject'){D2.lesson='';D2.topic='';}drawDiscussList();}
function discussSet(key,value){D2[key]=value;if(key==='lang')drawDiscussList();}
function discussTick(id,on){
  D2.picked=D2.picked.filter(x=>x!==id);if(on)D2.picked.push(id);
  $('adCount').textContent=`${D2.picked.length} ticked`;
}
function discussAll(on){
  if(!on)D2.picked=[];else discussShown().forEach(q=>{if(!D2.picked.includes(q.id))D2.picked.push(q.id);});
  drawDiscussList();
}
async function discussMake(){
  const lib=window.__omrDiscussion;
  if(!lib||!lib.ensureLogo)return notify('Discussion PDF is not available. Please reload the page.');
  const chosen=D2.picked.map(id=>S.questions.find(q=>q.id===id)).filter(Boolean);
  if(!chosen.length)return notify('Tick the questions you want to discuss.');
  const lang=cfg().assamese?D2.lang:'EN';
  const title=t($('adTitle').value)||'Class discussion';
  const o={shape:$('adShape').value,space:$('adSpace').checked,key:$('adKey').checked,ansPage:$('adAns').checked,ans:false,count:false,expl:false,names:false,right:false};
  const row=(q,mode)=>{const x=discussText(q,mode);return {id:q.id,aissee_question_id:q.id,question_text:x.question,option_a:x.A,option_b:x.B,option_c:x.C,option_d:x.D,image_url:q.image_url,explanation:q.explanation};};
  const items=chosen.map(q=>({key:q.id,correct:q.correct_option,where:new Map(),wrong:[],skip:[],right:[],pick:{A:0,B:0,C:0,D:0},
    chips:`<span class="sn">${E(subjectName(q.subject_id))}</span>`,
    row:row(q,lang==='NEXT'?'EN':lang),
    // second page in Assamese only when the question really has both languages
    next:lang==='NEXT'&&hasEnglish(q)&&hasAssamese(q)?row(q,'AS'):null}));
  const w=window.open('','_blank');if(!w)return notify('Allow pop-ups to make the PDF.');
  await lib.ensureLogo();
  w.document.open();w.document.write(lib.docHtml({bankMode:true,noIndex:true,items,title,subject:cfg().label,bank:new Map(),language:''},o));w.document.close();
}
const subjectName=id=>S.subjects.find(s=>s.id===id)?.name||'';

/* ---------- Discuss test results: every AISSEE test that has answers ---------- */
async function discussTab(){
  const exams=await must(sb.from('aissee_omr_exams').select('*').eq('teacher_id',current.id).eq('class_level',S.level).order('created_at',{ascending:false}));
  const tests=await must(sb.from('assignments').select('id,title,assignment_type,created_at').eq('created_by',current.id).eq('aissee_class',S.level).order('created_at',{ascending:false}));
  const written=async(table,column,ids)=>{
    const seen=new Map(ids.map(id=>[id,new Set()]));
    for(const part of chunks(ids))(await fetchAll(()=>sb.from(table).select(`${column},student_id`).in(column,part).order(column).order('student_id')))
      .forEach(r=>seen.get(r[column])?.add(r.student_id));
    return seen;
  };
  let omr=new Map(),omrError='';
  O.exams=exams||[];
  try{omr=await written('aissee_omr_results','exam_id',O.exams.map(x=>x.id));}catch(e){omrError=e.message;}
  const online=await written('attempts','assignment_id',(tests||[]).map(a=>a.id));
  O.tests=tests||[];
  const row=(title,info,n,call)=>`<div style="border-bottom:1px solid #e2e8f0;padding:10px 0"><b>${E(title)}</b>
    <div class="small muted">${info} · ${n?n+' student(s) wrote':'No answers yet'}</div>
    <div class="actions"><button ${n?'':'disabled style="opacity:.45"'} onclick="${call}">📽 Prepare PDF</button></div>`;
  page(`${cfg().label} Discuss test results`,`<div class="card"><div class="actions"><button class="secondary" onclick="aisseeDiscussPick()">← Discuss PDF</button>${back()}</div>
      <p class="small muted">One page for each question, to discuss in class: option counts and who got it wrong.</p></div>
    <div class="card"><h2>OMR exams</h2>${omrError?message(omrError):''}${O.exams.map(x=>row(x.title,`${E(x.code)} · ${date(x.created_at)}`,omr.get(x.id)?.size||0,`aisseeDiscussOmr('${x.id}')`)+`<div id="aiDisc-${x.id}"></div></div>`).join('')||'<p class="muted">No OMR exams yet.</p>'}</div>
    <div class="card"><h2>Online tests</h2>${O.tests.map(a=>row(a.title,`${a.assignment_type==='MOCK'?'Mock Test':'Practice'} · ${date(a.created_at)}`,online.get(a.id)?.size||0,`aisseeDiscussOnline('${a.id}')`)+'</div>').join('')||'<p class="muted">No online tests yet.</p>'}</div>`);
}
async function discussOmr(id){
  O.exam=O.exams.find(x=>x.id===id);
  O.results=await fetchAll(()=>sb.from('aissee_omr_results').select('*').eq('exam_id',id).order('student_id'))||[];
  await A.loadClasses();await A.loadStudents();
  document.querySelectorAll('#aiODisc').forEach(el=>{el.removeAttribute('id');el.innerHTML='';});
  const box=$('aiDisc-'+id);box.innerHTML='<div id="aiODisc"></div>';
  discussionOptions();
}
function discussOnline(id){
  // The pop-up uses the same field names as the OMR options, so close those first.
  document.querySelectorAll('#aiODisc').forEach(el=>el.remove());
  if(typeof assignmentDiscussionPdf!=='function')return notify('Discussion PDF is not available. Please reload the page.');
  assignmentDiscussionPdf([id],O.tests.find(a=>a.id===id)?.title);
}

/* ---------- error bank ---------- */
// A question stays in a student's error bank while the latest try was wrong or skipped.
async function errorBank(){
  await A.load();await A.loadClasses();await A.loadStudents();
  const exams=await must(sb.from('aissee_omr_exams').select('*').eq('teacher_id',current.id).eq('class_level',S.level).order('created_at'))||[];
  let results=[];
  for(const part of chunks(exams.map(e=>e.id)))results=results.concat(await fetchAll(()=>sb.from('aissee_omr_results').select('*').in('exam_id',part).order('exam_id').order('student_id')));
  const by=new Map(),medium=new Map();
  exams.forEach(x=>results.filter(r=>r.exam_id===x.id).forEach(r=>{
    const set=x.paper.sets[r.set_code];if(!set)return;
    medium.set(r.student_id,set.medium);
    if(!by.has(r.student_id))by.set(r.student_id,new Map());
    const mine=by.get(r.student_id);
    set.items.forEach((it,i)=>{
      const q=x.paper.questions[it.id],sel=t(r.answers[i]).toUpperCase(),e=mine.get(it.id)||{wrong:0};
      e.open=sel!==q.correct_option;if(e.open)e.wrong++;
      Object.assign(e,{q,lang:it.lang,last:x.title,sel});
      mine.set(it.id,e);
    });
  }));
  O.bank={by,medium,picked:new Set()};
  drawBank();
}
const openErrors=id=>[...(O.bank.by.get(id)||new Map())].filter(([,e])=>e.open);
function drawBank(){
  const students=S.students.filter(s=>O.bank.by.has(s.id)).map(s=>({...s,errors:openErrors(s.id)}));
  const common=new Map();
  students.forEach(s=>s.errors.forEach(([id,e])=>{const c=common.get(id)||{q:e.q,lang:e.lang,n:0};c.n++;common.set(id,c);}));
  const top=[...common.values()].sort((a,b)=>b.n-a.n).slice(0,30);
  page(`${cfg().label} Error Bank`,`<div class="card"><div class="actions"><button class="secondary" onclick="aisseeOmr()">← OMR Exams</button>${back()}</div>
      <p class="small muted">Wrong and skipped questions from OMR exams. A question leaves the bank when the student answers it correctly in a later exam.</p></div>
    <div class="card"><h2>Students</h2>${students.length?`<div style="overflow:auto"><table id="aiOBank"><thead><tr><th></th><th>Roll No</th><th>Name</th><th>Questions to correct</th><th></th></tr></thead><tbody>
      ${students.map(s=>`<tr><td><input type="checkbox" class="aiOPick" value="${E(s.id)}" style="width:auto" aria-label="Choose ${E(s.name)}"></td><td>${E(s.roll)}</td><td>${E(s.name)}</td><td>${s.errors.length}</td><td><button class="secondary" onclick="aisseeErrorStudent('${s.id}')">View</button></td></tr>`).join('')}
      </tbody></table></div><div class="actions"><button onclick="aisseeErrorPaper()">Make practice paper for ticked students</button></div>`:'<p class="muted">No OMR results yet.</p>'}</div>
    <div class="card"><h2>Most missed in the class</h2>${top.map(c=>`<div style="border-bottom:1px solid #e2e8f0;padding:6px 0"><b>${c.n} student(s)</b> · <span class="small muted">${E(c.q.subject)} · Answer ${c.q.correct_option}</span><div style="white-space:pre-wrap">${errorText(c)}</div></div>`).join('')||'<p class="muted">Nothing yet.</p>'}</div>`);
}
const errorText=c=>{const x=textFor(c.q,c.lang);return (x.question==='[IMAGE QUESTION]'?'':math(x.question))+(c.q.image_url?`<br><img src="${E(c.q.image_url)}" alt="" style="max-width:100%;max-height:140px">`:'');};
function studentErrors(id){
  const s=S.students.find(p=>p.id===id),errors=openErrors(id);
  page(`Error Bank — ${s?.name||''}`,`<div class="card"><div class="actions"><button class="secondary" onclick="aisseeErrorBack()">← Error Bank</button></div><p>${errors.length} question(s) to correct</p></div>
    <div class="card">${errors.map(([,e],i)=>{const x=textFor(e.q,e.lang);return `<div style="border-bottom:1px solid #e2e8f0;padding:8px 0"><b>${i+1}.</b> <span style="white-space:pre-wrap">${errorText(e)}</span>
      <div class="small">${LETTERS.map(L=>`(${L}) ${math(x[L])}`).join(' &nbsp; ')}</div>
      <div class="small muted">${E(e.q.subject)} · Marked ${E(e.sel||'nothing')} · Correct ${e.q.correct_option} · Wrong ${e.wrong} time(s) · ${E(e.last)}</div></div>`;}).join('')||'<p class="muted">All corrected.</p>'}</div>`);
}
// Opens the question paper screen with these students and their error questions already ticked.
async function errorPaper(){
  const ids=[...document.querySelectorAll('.aiOPick:checked')].map(x=>x.value);
  if(!ids.length)return notify('Tick at least one student.');
  const count=new Map();
  ids.forEach(id=>openErrors(id).forEach(([q])=>count.set(q,(count.get(q)||0)+1)));
  if(!count.size)return notify('These students have no questions to correct.');
  const media=[...new Set(ids.map(id=>O.bank.medium.get(id)))];
  await A.testForm('PRACTICE');
  const P=S.P;
  P.lang=media.length===1&&cfg().assamese?media[0]:(cfg().assamese?'BOTH':'EN');P.langPart=P.lang==='AS'?'AS':'EN';
  ids.forEach(id=>P.selected.add(id));
  let added=0;
  const wanted=[...count].sort((a,b)=>b[1]-a[1]).map(([id])=>S.questions.find(q=>q.id===id)).filter(Boolean);
  S.subjects.forEach(s=>{
    const mine=wanted.filter(q=>q.subject_id===s.id&&hasLang(q,A.secLang(s))),r=P.rows[s.id];
    r.chosen=mine.map(q=>({id:q.id,auto:false}));r.on=!!mine.length;if(mine.length)r.count=mine.length;
    added+=mine.length;
  });
  $('aiTLang').value=P.lang;
  $('aiTTitle').value=`${cfg().label} Correction Practice ${new Date().toLocaleDateString('en-IN')}`;
  A.drawStudents();A.drawSubjects();A.drawPicker();
  if(added)A.pick();
  const left=count.size-added;
  notify(`${added} error question(s) ticked for ${ids.length} student(s).${left?` ${left} left out (other language, or deleted from the bank).`:''}`,'success');
}

Object.assign(window,{
  aisseeOmrPanel:panel,aisseeOmrFromSaved:safe(fromSaved),aisseeOmrCreate:safe(create),aisseeOmr:safe(list),aisseeOmrOpen:safe(open),aisseeOmrDelete:safe(removeExam),
  aisseeOmrPrint:printSet,aisseeOmrKey:answerKey,aisseeOmrSetKey:safe(setKey),aisseeOmrFile:readFile,aisseeOmrFix:fix,aisseeOmrSave:safe(saveResults),
  aisseeOmrMarks:exportMarks,aisseeOmrRemove:safe(removeResult),aisseeOmrDiscussion:discussionOptions,aisseeOmrDiscussionGo:safe(discussion),
  aisseeDiscussPick:safe(discussPick),aisseeDiscussFilter:discussFilter,aisseeDiscussSet:discussSet,aisseeDiscussTick:discussTick,
  aisseeDiscussAll:discussAll,aisseeDiscussMake:safe(discussMake),aisseeDiscuss:safe(discussTab),aisseeDiscussOmr:safe(discussOmr),aisseeDiscussOnline:discussOnline,
  aisseeErrorBank:safe(errorBank),aisseeErrorBack:drawBank,aisseeErrorStudent:studentErrors,aisseeErrorPaper:safe(errorPaper)
});
})();
