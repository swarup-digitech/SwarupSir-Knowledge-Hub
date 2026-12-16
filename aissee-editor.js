/* AISSEE: Topics (Group > Topic) upload, and Download / Edit / Upload of questions.
 * Download = Excel (one row per question) + ZIP of the pictures. Upload = the edited Excel
 * (+ pictures). Rows with a Question ID update that question; rows without one are new.
 * Nothing is deleted unless the Action column says DELETE. A preview comes before saving. */
(function(){
'use strict';
const A=window.__aissee;
const {S,t,E,page,back,must,chunks,guard,LETTERS,cfg,norm,printOf,fingerprint,uploadPicture,hasLang,lesson,subject,groupsOf,topicsOf,topicPath,topicCount,load,typeset}=A;
const $=id=>document.getElementById(id);
const gk=n=>norm(String(n||'').replace(/^\s*(?:group\s*)?\d+\s*[.):\-–]\s*/i,''));
const message=m=>`<div class="notice" style="white-space:pre-line">${E(m)}</div>`;
const X={topic:null,dl:{subjects:new Set(),topic:'',lesson:'',pics:true},up:null,pictures:[],raw:null};

const needSql=()=>(S.lessons.length&&!('kind' in S.lessons[0]))||(S.questions.length&&!('topic_id' in S.questions[0]));
const SQL_MSG='One-time setup needed: run the file AISSEE_TOPICS.sql in the Supabase SQL Editor, then reload this page.';
async function xlsx(){if(!window.XLSX&&typeof skhLib==='function')await skhLib('xlsx');if(!window.XLSX)throw new Error('Excel support did not load. Check the internet and try again.');}
async function zipLib(){
  if(window.JSZip)return window.JSZip;
  if(window.qbBulkImgLoadZip)return window.qbBulkImgLoadZip();
  await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';s.onload=res;s.onerror=()=>rej(new Error('Could not load the ZIP tool (internet?).'));document.head.appendChild(s);});
  return window.JSZip;
}
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}
const ext=url=>(String(url||'').split('?')[0].match(/\.([a-z0-9]{2,5})$/i)||[,'png'])[1].toLowerCase();
const picName=q=>`q_${q.id.replace(/-/g,"").slice(-12)}.${ext(q.image_url)}`;

/* ================= main screen ================= */
async function screen(){
  page(`${cfg().label} — Topics & Edit Questions`,'<div class="card"><p class="muted">Loading…</p></div>');
  await load();
  const maths=S.subjects.find(s=>/math/i.test(s.name))||S.subjects[0];
  if(!X.topic)X.topic={subject:maths?.id,rows:null};
  if(!X.dl.subjects.size)X.dl.subjects=new Set(S.subjects.map(s=>s.id));
  X.up=null;X.raw=null;X.pictures=[];
  draw();
}
function topicSummary(){
  return S.subjects.map(s=>{const g=groupsOf(s.id);return g.length?`<tr><td><b>${E(s.name)}</b></td><td>${g.length}</td><td>${topicsOf(s.id).length}</td><td>${S.questions.filter(q=>q.subject_id===s.id&&q.topic_id).length} / ${S.questions.filter(q=>q.subject_id===s.id).length}</td></tr>`:'';}).join('');
}
function draw(){
  const sum=topicSummary();
  page(`${cfg().label} — Topics & Edit Questions`,`<div class="card"><div class="actions">${back()}<button class="secondary" onclick="aisseeBank()">📚 Question Bank</button></div>
    ${needSql()?message(SQL_MSG):''}</div>
  <div class="card"><h2>1. Topics (Group → Topic)</h2>
    <p class="small muted">Upload your topic Excel file: columns <b>Group Name</b> (or Group) and <b>Topic</b>; a <b>Subject</b> column is optional. Groups and topics that already exist are reused, so nothing is doubled.</p>
    ${sum?`<div style="overflow:auto"><table><thead><tr><th>Subject</th><th>Groups</th><th>Topics</th><th>Questions with a topic</th></tr></thead><tbody>${sum}</tbody></table></div>`:'<p class="muted">No topics uploaded yet.</p>'}
    <label>Subject for this file (used when the file has no Subject column)</label>
    <select id="edTSubject" onchange="aisseeEdTopicSubject(this.value)">${S.subjects.map(s=>`<option value="${s.id}" ${s.id===X.topic.subject?'selected':''}>${E(s.name)}</option>`).join('')}</select>
    <label>Topic Excel file</label><input type="file" accept=".xlsx,.xls" onchange="aisseeEdTopicFile(this)">
    <div id="edTopicOut"></div></div>
  <div class="card"><h2>2. Download questions</h2>
    <p class="small muted">You get one Excel file (one row per question) and a ZIP with the pictures. The Excel names each picture file.</p>
    <div>${S.subjects.map(s=>`<label style="display:inline-block;margin:0 16px 6px 0"><input type="checkbox" style="width:auto;margin-right:6px" ${X.dl.subjects.has(s.id)?'checked':''} onchange="aisseeEdSubject('${s.id}',this.checked)">${E(s.name)} (${S.questions.filter(q=>q.subject_id===s.id).length})</label>`).join('')}</div>
    <div class="grid"><div><label>Only this Group / Topic</label><select onchange="aisseeEdFilter('topic',this.value)">${topicFilterOptions()}</select></div>
    <div><label>Only this lesson / paper (for example 2023)</label><select onchange="aisseeEdFilter('lesson',this.value)">${lessonFilterOptions()}</select></div></div>
    <label style="display:block;margin-top:8px"><input type="checkbox" style="width:auto;margin-right:8px" ${X.dl.pics?'checked':''} onchange="aisseeEdFilter('pics',this.checked)">Also download the pictures (ZIP)</label>
    <p id="edDlCount" class="muted">${dlRows().length} question(s) selected</p>
    <div class="actions"><button id="edDl" onclick="aisseeEdDownload()">⬇ Download Excel${X.dl.pics?' + Pictures':''}</button></div><div id="edDlOut"></div></div>
  <div class="card"><h2>3. Upload the edited questions</h2>
    <p class="small muted">A row with a Question ID updates that question. A row with no Question ID is a new question. Nothing is deleted unless the Action column says <b>DELETE</b>. You see a preview before anything is saved.</p>
    <label>Edited Excel file</label><input id="edUpExcel" type="file" accept=".xlsx,.xls" onchange="aisseeEdUpExcel(this)">
    <label>Pictures: select the pictures, or the ZIP you downloaded (new pictures too)</label><input id="edUpPics" type="file" accept="image/*,.zip" multiple onchange="aisseeEdUpPics(this)">
    <div id="edUpOut"></div></div>`);
}

/* ================= 1. topic upload ================= */
function readSheet(file){
  return new Promise((res,rej)=>{const r=new FileReader();r.onerror=()=>rej(new Error('Could not read the file.'));
    r.onload=e=>{try{res(XLSX.read(e.target.result,{type:'array'}))}catch(err){rej(err)}};r.readAsArrayBuffer(file);});
}
const cellOf=(row,...names)=>{for(const n of names){const k=Object.keys(row).find(k=>norm(k)===norm(n));if(k&&t(row[k]))return t(row[k]);}return '';};
async function topicFile(input){
  const file=input.files?.[0];if(!file)return;
  await xlsx();
  const wb=await readSheet(file);
  // the sheet that has a Topic column (the "Topic-wise List" sheet in your syllabus file)
  let rows=[];
  for(const name of wb.SheetNames){
    const r=XLSX.utils.sheet_to_json(wb.Sheets[name],{defval:'',raw:false});
    if(r.length&&Object.keys(r[0]).some(k=>norm(k)==='topic')){rows=r;break;}
  }
  const errors=[],list=[];
  if(!rows.length)errors.push('No sheet with a "Topic" column was found.');
  rows.forEach((r,i)=>{
    const group=cellOf(r,'Group Name','Group','Lesson'),topic=cellOf(r,'Topic','Sub-lesson'),sname=cellOf(r,'Subject');
    if(!group&&!topic)return;
    const s=sname?S.subjects.find(x=>norm(x.name)===norm(sname)):subject(X.topic.subject);
    if(!s)return errors.push(`Row ${i+2}: unknown Subject "${sname}"`);
    if(!group||!topic)return errors.push(`Row ${i+2}: both Group and Topic are needed`);
    const no=cellOf(r,'Group No','Group Number');
    list.push({sid:s.id,sname:s.name,group,topic,no});
  });
  X.topic.rows=errors.length?null:list;X.topic.hasNo=list.some(x=>x.no);
  // what is new
  const nm=(x,parent)=>parent?norm(x):gk(x);
  const have=(sid,name,parent)=>S.lessons.find(l=>l.subject_id===sid&&(l.parent_id||null)===parent&&nm(l.name,parent)===nm(name,parent));
  const newG=new Set(),newT=new Set();
  list.forEach(x=>{const g=have(x.sid,x.group,null);if(!g)newG.add(x.sid+'|'+gk(x.group));
    const tp=g?have(x.sid,x.topic,g.id):null;if(!tp)newT.add(x.sid+'|'+norm(x.group)+'|'+norm(x.topic));});
  const groups=new Set(list.map(x=>x.sid+'|'+gk(x.group))),topics=new Set(list.map(x=>x.sid+'|'+gk(x.group)+'|'+norm(x.topic)));
  $('edTopicOut').innerHTML=`${errors.length?message('Please correct the file:\n'+errors.slice(0,20).join('\n')):''}
    ${list.length&&X.topic.hasNo?`<label style="display:block"><input id="edTNo" type="checkbox" checked style="width:auto;margin-right:8px">Write the Group No before the group name (for example "3. Fractions and Decimals") so groups stay in order</label>`:''}
    ${list.length?`<p>${groups.size} group(s) (${newG.size} new) · ${topics.size} topic(s) (${newT.size} new)</p>
    <button id="edTopicSave" onclick="aisseeEdTopicSave()">Save Topics</button>`:''}`;
}
async function topicSave(){
  const rows=X.topic.rows;if(!rows?.length)return;
  const btn=$('edTopicSave');btn.disabled=true;
  try{
    const numbered=!!$('edTNo')?.checked;
    const find=async(sid,name,parent,kind)=>{
      const same=x=>parent?norm(x)===norm(name):gk(x)===gk(name);
      let l=S.lessons.find(x=>x.subject_id===sid&&(x.parent_id||null)===parent&&same(x.name));
      if(!l){l=await must(sb.from('aissee_lessons').insert({teacher_id:current.id,subject_id:sid,parent_id:parent,name,kind}).select('*').single());S.lessons.push(l);}
      else{const patch={};if(l.kind!==kind)patch.kind=kind;if(!parent&&l.name!==name)patch.name=name;
        if(Object.keys(patch).length){await must(sb.from('aissee_lessons').update(patch).eq('id',l.id));Object.assign(l,patch);}}
      return l;
    };
    let n=0;
    for(const x of rows){
      btn.textContent=`Saving topic ${++n} of ${rows.length}…`;
      const g=await find(x.sid,numbered&&x.no?`${x.no}. ${x.group.replace(/^\s*\d+\s*[.):\-–]\s*/,'')}`:x.group,null,'GROUP');
      await find(x.sid,x.topic,g.id,'TOPIC');
    }
    X.topic.rows=null;
    await load();notify('Topics saved.','success');draw();
  }catch(e){
    if(/kind/i.test(e.message||''))notify(SQL_MSG);else throw e;
  }finally{if($('edTopicSave'))$('edTopicSave').disabled=false;}
}

/* ================= 2. download ================= */
function topicFilterOptions(){
  const ids=[...X.dl.subjects];
  const seen=new Map();
  ids.forEach(sid=>groupsOf(sid).forEach(g=>{
    seen.set('G|'+gk(g.name),{label:g.name+' (all)',val:'G|'+g.name});
    topicsOf(sid).filter(x=>x.parent_id===g.id).forEach(k=>seen.set('T|'+gk(g.name)+'|'+norm(k.name),{label:'   '+g.name+' › '+k.name,val:'T|'+g.name+'|'+k.name}));
  }));
  const none=`<option value="__none" ${X.dl.topic==='__none'?'selected':''}>No topic yet</option>`;
  return `<option value="">All</option>${none}`+[...seen.values()].sort((a,b)=>a.label.localeCompare(b.label,undefined,{numeric:true}))
    .map(o=>`<option value="${E(o.val)}" ${X.dl.topic===o.val?'selected':''}>${E(o.label)}</option>`).join('');
}
function lessonFilterOptions(){
  const names=new Map();
  S.lessons.filter(l=>X.dl.subjects.has(l.subject_id)&&!A.isTopicLesson(l)).forEach(l=>{const p=A.lessonPath(l.id);names.set(norm(p),p);});
  return '<option value="">All</option>'+[...names.values()].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(p=>`<option value="${E(p)}" ${X.dl.lesson===p?'selected':''}>${E(p)}</option>`).join('');
}
function matchesTopic(q,f){
  if(!f)return true;
  if(f==='__none')return !q.topic_id;
  const [kind,g,k]=f.split('|'),tl=lesson(q.topic_id);if(!tl)return false;
  const grp=lesson(tl.parent_id);
  return kind==='G'?gk(grp?.name)===gk(g):gk(grp?.name)===gk(g)&&norm(tl.name)===norm(k);
}
function dlRows(){
  const order=new Map(S.subjects.map((s,i)=>[s.id,i]));
  return S.questions.filter(q=>X.dl.subjects.has(q.subject_id)&&matchesTopic(q,X.dl.topic)
    &&(!X.dl.lesson||(q.lesson_id&&norm(A.lessonPath(q.lesson_id))===norm(X.dl.lesson)))).sort((a,b)=>order.get(a.subject_id)-order.get(b.subject_id));
}
function columns(){
  const lang=suffix=>['Question',...LETTERS.map(L=>'Option '+L)].map(x=>`${x} (${suffix})`);
  return ['Question ID','Action','Subject','Group','Topic','Lesson','Sub-lesson','Picture File',...lang('English'),...(cfg().assamese?lang('Assamese'):[]),'Correct Option','Explanation','Difficulty'];
}
function rowOf(q,withPic){
  const tl=lesson(q.topic_id),ls=lesson(q.lesson_id),parent=ls&&lesson(ls.parent_id);
  const r={'Question ID':q.id,'Action':'','Subject':subject(q.subject_id)?.name||'',
    'Group':tl?lesson(tl.parent_id)?.name||'':'','Topic':tl?.name||'',
    'Lesson':ls?(parent?parent.name:ls.name):'','Sub-lesson':ls&&parent?ls.name:'',
    'Picture File':q.image_url?picName(q):'',
    'Correct Option':q.correct_option||'','Explanation':q.explanation||'','Difficulty':q.difficulty||''};
  [['en','English'],['as','Assamese']].forEach(([c,n])=>{if(c==='as'&&!cfg().assamese)return;
    r[`Question (${n})`]=q['question_'+c]||'';LETTERS.forEach(L=>r[`Option ${L} (${n})`]=q[`option_${L.toLowerCase()}_${c}`]||'');});
  return r;
}
async function download(){
  const rows=dlRows();if(!rows.length)return notify('No questions match.');
  const btn=$('edDl');btn.disabled=true;
  try{
    await xlsx();
    const cols=columns();
    const wb=XLSX.utils.book_new();
    const ws=XLSX.utils.json_to_sheet(rows.map(q=>rowOf(q)),{header:cols});
    ws['!cols']=cols.map(c=>({wch:/^Question \(|^Explanation/.test(c)?42:/^Option/.test(c)?24:c==='Question ID'?12:16,hidden:c==='Question ID'}));
    ws['!freeze']={xSplit:0,ySplit:1};
    XLSX.utils.book_append_sheet(wb,ws,'Questions');
    // valid Group / Topic names
    const ref=[['Subject','Group','Topic']];
    S.subjects.forEach(s=>groupsOf(s.id).forEach(g=>topicsOf(s.id).filter(x=>x.parent_id===g.id).forEach(k=>ref.push([s.name,g.name,k.name]))));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(ref),'Topics');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([
      [`${cfg().label} questions — edit the "Questions" sheet and upload it again.`],[''],
      ['The hidden first column "Question ID" links each row to its question. Do not change or delete it.'],
      ['A row with no Question ID is a NEW question.'],
      ['To remove a question, type DELETE in the Action column. Nothing else is ever deleted.'],
      ['Group and Topic must be written as on the "Topics" sheet.'],
      ['Picture File: the name of the picture. For a new picture, type its file name and select the picture when you upload. Type REMOVE to take the picture off.'],
      ['If a picture holds the whole question and options, leave the text empty and fill Correct Option.'],
      ['Maths between $ signs, for example $\\frac{2}{3}$.']]),'Instructions');
    const stamp=new Date().toISOString().slice(0,10);
    const base=`${cfg().label.replace(' ','_')}_Questions_${stamp}`;
    XLSX.writeFile(wb,`${base}.xlsx`);
    let msg=`Excel downloaded (${rows.length} questions).`;
    const withPics=rows.filter(q=>q.image_url);
    if(X.dl.pics&&withPics.length){
      const JSZip=await zipLib(),zip=new JSZip();let ok=0,bad=[];
      for(const [i,q] of withPics.entries()){
        btn.textContent=`Getting picture ${i+1} of ${withPics.length}…`;
        try{const r=await fetch(q.image_url);if(!r.ok)throw new Error(r.status);zip.file(picName(q),await r.blob());ok++;}
        catch(_){bad.push(picName(q));}
      }
      btn.textContent='Making ZIP…';
      if(ok)saveBlob(await zip.generateAsync({type:'blob'}),`${base}_Pictures.zip`);
      msg+=` Pictures: ${ok} of ${withPics.length} in the ZIP.`+(bad.length?` Not fetched: ${bad.slice(0,8).join(', ')}${bad.length>8?' …':''} (their pictures stay as they are).`:'');
    }
    $('edDlOut').innerHTML=message(msg);
  }finally{btn.disabled=false;btn.textContent='⬇ Download Excel'+(X.dl.pics?' + Pictures':'');}
}

/* ================= 3. upload, preview, save ================= */
async function upExcel(input){
  const file=input.files?.[0];if(!file)return;
  await xlsx();
  const wb=await readSheet(file);
  const ws=wb.Sheets[wb.SheetNames.includes('Questions')?'Questions':wb.SheetNames[0]];
  X.raw=XLSX.utils.sheet_to_json(ws,{defval:'',raw:false});
  buildPlan();
}
async function upPics(input){
  const out=[];
  for(const f of input.files){
    if(/\.zip$/i.test(f.name)){
      const JSZip=await zipLib(),zip=await JSZip.loadAsync(f);
      for(const e of Object.values(zip.files)){
        if(e.dir||!/\.(png|jpe?g|webp|gif)$/i.test(e.name)||/__MACOSX/.test(e.name))continue;
        const name=e.name.split('/').pop();if(name.startsWith('.'))continue;
        const blob=await e.async('blob');
        out.push({file:new File([blob],name,{type:blob.type||({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'})[ext(name)]||'image/png'})});
      }
    }else out.push({file:f});
  }
  for(const p of out)p.print=await fingerprint(p.file);
  X.pictures=out;
  buildPlan();
}
function findPic(name){
  const hit=X.pictures.filter(p=>norm(p.file.name)===norm(name));
  return hit[0]||null;
}
const same=(a,b)=>t(a)===t(b);
// Pictures saved one by one (not by bulk upload) have no content fingerprint in their address:
// fetch the stored picture once to see whether the selected file is really different.
const origPrints=new Map();
async function warmPrints(){
  for(const r of X.raw){
    const id=t(Object.entries(r).find(([k])=>norm(k)==='question id')?.[1]),old=id&&S.questions.find(q=>q.id===id);
    const pf=t(Object.entries(r).find(([k])=>norm(k)==='picture file')?.[1]);
    if(!old||!old.image_url||printOf(old.image_url)||!pf||origPrints.has(old.id))continue;
    if(!findPic(pf))continue;
    try{const res=await fetch(old.image_url);if(!res.ok)throw 0;origPrints.set(old.id,await fingerprint(new File([await res.blob()],'x')));}catch(_){origPrints.set(old.id,'');}
  }
}
let planRun=0;
async function buildPlan(){
  if(!X.raw)return;
  const run=++planRun;
  $('edUpOut').innerHTML='<p class="muted">Checking…</p>';
  await warmPrints();
  if(run!==planRun)return;
  const byId=new Map(S.questions.map(q=>[q.id,q]));
  const seenKey=new Set(S.questions.map(q=>key(q)));
  const plan={update:[],add:[],del:[],same:0,errors:[],dups:0,used:new Set()};
  X.raw.forEach((r,i)=>{
    const cell={};Object.entries(r).forEach(([k,v])=>cell[norm(k)]=t(v));
    if(!Object.values(cell).some(Boolean))return;
    const get=k=>cell[norm(k)]||'',row=i+2,id=get('Question ID'),action=get('Action').toUpperCase();
    const old=id?byId.get(id):null;
    if(id&&!old)return plan.errors.push(`Row ${row}: Question ID not found in the bank (maybe deleted already).`);
    if(action==='DELETE'){if(!old)return plan.errors.push(`Row ${row}: DELETE needs a Question ID.`);plan.del.push(old);return;}
    if(action&&action!=='KEEP')return plan.errors.push(`Row ${row}: Action must be DELETE or empty.`);
    const s=old?subject(old.subject_id):S.subjects.find(x=>norm(x.name)===norm(get('Subject')));
    const sub=S.subjects.find(x=>norm(x.name)===norm(get('Subject')))||s;
    if(!sub)return plan.errors.push(`Row ${row}: unknown Subject "${get('Subject')}".`);
    const q={subject_id:sub.id,correct_option:get('Correct Option').toUpperCase(),explanation:get('Explanation')||null,difficulty:get('Difficulty')||null};
    [['en','English'],['as','Assamese']].forEach(([c,n])=>{if(c==='as'&&!cfg().assamese)return;
      q['question_'+c]=get(`Question (${n})`)||null;LETTERS.forEach(L=>q[`option_${L.toLowerCase()}_${c}`]=get(`Option ${L} (${n})`)||null);});
    // topic
    const g=get('Group'),tp=get('Topic');q.topic_id=null;
    if(tp||g){
      if(!g||!tp)return plan.errors.push(`Row ${row}: Group and Topic must both be filled (or both empty).`);
      const grp=groupsOf(sub.id).find(x=>gk(x.name)===gk(g));
      const topic=grp&&topicsOf(sub.id).find(x=>x.parent_id===grp.id&&norm(x.name)===norm(tp));
      if(!topic)return plan.errors.push(`Row ${row}: Group "${g}" › Topic "${tp}" is not in ${sub.name}. Upload it in step 1 first.`);
      q.topic_id=topic.id;
    }
    // lesson / paper
    const ln=get('Lesson'),sl=get('Sub-lesson');
    if(sl&&!ln)return plan.errors.push(`Row ${row}: Sub-lesson needs a Lesson.`);
    let lessonNames=null;
    if(ln){
      const top=S.lessons.find(x=>x.subject_id===sub.id&&!x.parent_id&&!A.isTopicLesson(x)&&norm(x.name)===norm(ln));
      const l=sl?(top&&S.lessons.find(x=>x.parent_id===top.id&&norm(x.name)===norm(sl))):top;
      if(l)q.lesson_id=l.id;else{q.lesson_id=null;lessonNames={ln,sl};}
    }else q.lesson_id=null;
    // picture
    const pf=get('Picture File');let picture=null,image_url=old?.image_url||null;
    if(/^remove$/i.test(pf))image_url=null;
    else if(pf){
      const p=findPic(pf);
      if(p){plan.used.add(p);
        if(old?.image_url&&(printOf(old.image_url)||origPrints.get(old.id))===p.print)image_url=old.image_url;else{picture=p;image_url='pending';}}
      else if(old?.image_url&&norm(pf)===norm(picName(old)))image_url=old.image_url;       // unchanged picture, not re-selected
      else return plan.errors.push(`Row ${row}: picture "${pf}" is not selected.`);
    }
    q.image_url=image_url;
    const problem=validateQ(q);
    if(problem)return plan.errors.push(`Row ${row}: ${problem}`);
    if(old){
      const patch={};
      Object.keys(q).forEach(k=>{if(k==='image_url'){if(picture||(q.image_url||null)!==(old.image_url||null))patch.image_url=q.image_url;}
        else if(!same(q[k],old[k]))patch[k]=q[k]??null;});
      if(!Object.keys(patch).length){plan.same++;return;}
      plan.update.push({old,patch,picture,lessonNames,row});
    }else{
      const k=key({...q,image_url:picture?picture.print:image_url});
      if(seenKey.has(k)){plan.dups++;return;}
      seenKey.add(k);
      plan.add.push({q,picture,lessonNames,row});
    }
  });
  X.plan=plan;
  const labels=n=>n.toString();
  $('edUpOut').innerHTML=`${plan.errors.length?message('Nothing will be saved until these are corrected:\n'+plan.errors.slice(0,40).join('\n')+(plan.errors.length>40?`\n… and ${plan.errors.length-40} more`:'')):''}
    <div style="overflow:auto"><table><tbody>
    <tr><td>✏️ Questions to update</td><td><b>${labels(plan.update.length)}</b></td></tr>
    <tr><td>➕ New questions</td><td><b>${labels(plan.add.length)}</b> <span class="small muted">(${plan.add.filter(x=>x.picture).length} with new pictures)</span></td></tr>
    <tr><td>Unchanged</td><td>${plan.same}</td></tr>
    <tr><td>🗑 To delete</td><td><b style="color:#b91c1c">${plan.del.length}</b></td></tr>
    <tr><td>Duplicates skipped</td><td>${plan.dups}</td></tr></tbody></table></div>
    ${plan.update.length?`<details><summary>What will change (first 15)</summary>${plan.update.slice(0,15).map(u=>`<div class="small" style="padding:4px 0;border-bottom:1px solid #e2e8f0">Row ${u.row}: ${E(Object.keys(u.patch).map(fieldName).join(', '))}</div>`).join('')}</details>`:''}
    ${!plan.errors.length&&(plan.update.length||plan.add.length||plan.del.length)?`<button id="edUpSave" onclick="aisseeEdUpSave()">Save these changes</button>`:''}`;
}
const fieldName=k=>({topic_id:'Topic',lesson_id:'Lesson',image_url:'Picture',correct_option:'Correct Option',explanation:'Explanation',difficulty:'Difficulty',subject_id:'Subject'})[k]||k.replace(/^question_(\w+)$/,'Question ($1)').replace(/^option_(\w)_(\w+)$/,(m,l,c)=>`Option ${l.toUpperCase()} (${c})`);
const key=q=>[q.subject_id,q.question_en,q.question_as,...['en','as'].flatMap(c=>LETTERS.map(L=>q[`option_${L.toLowerCase()}_${c}`])),printOf(q.image_url)||(q.image_url||'')].map(norm).join('|');
function validateQ(q){
  const hasText=t(q.question_en)||t(q.question_as);
  if(!LETTERS.includes(q.correct_option))return 'Correct Option must be A, B, C or D.';
  const asUsed=t(q.question_as)||LETTERS.some(L=>t(q[`option_${L.toLowerCase()}_as`]));
  if(S.level===9&&asUsed)return 'AISSEE IX is English only. Leave the Assamese fields empty.';
  if(q.image_url&&!hasText)return '';
  if(t(q.question_en)&&!hasLang(q,'EN'))return 'Fill all four English options.';
  if(asUsed&&!hasLang(q,'AS'))return 'Fill the Assamese question and its options.';
  if(!hasText)return 'Enter the question (or give a picture).';
  return '';
}
async function upSave(){
  const plan=X.plan;if(!plan||plan.errors.length)return;
  if(plan.del.length&&!confirm(`Delete ${plan.del.length} question(s) from the AISSEE bank? Tests already assigned keep their own copy. This cannot be undone.`))return;
  const btn=$('edUpSave');btn.disabled=true;
  try{
    // 1. pictures (a failure here saves nothing)
    const urls=new Map(),need=[...plan.update,...plan.add].filter(x=>x.picture);
    for(const [i,{picture}] of need.entries()){
      btn.textContent=`Uploading picture ${i+1} of ${need.length}…`;
      if(!urls.has(picture))urls.set(picture,await uploadPicture(picture));
    }
    // 2. lessons that do not exist yet
    const lessonFor=async(sid,names)=>{
      const find=async(name,parent)=>{let l=S.lessons.find(x=>x.subject_id===sid&&(x.parent_id||null)===parent&&!A.isTopicLesson(x)&&norm(x.name)===norm(name));
        if(!l){l=await must(sb.from('aissee_lessons').insert({teacher_id:current.id,subject_id:sid,parent_id:parent,name}).select('*').single());S.lessons.push(l);}return l.id;};
      const top=await find(names.ln,null);return names.sl?find(names.sl,top):top;
    };
    btn.textContent='Saving new questions…';
    const rows=[];
    for(const {q,picture,lessonNames} of plan.add){
      const r={...q,image_url:picture?urls.get(picture):(q.image_url==='pending'?null:q.image_url),teacher_id:current.id};
      if(lessonNames)r.lesson_id=await lessonFor(q.subject_id,lessonNames);
      rows.push(r);
    }
    for(const part of chunks(rows,100))await must(sb.from('aissee_questions').insert(part));
    // 3. updates
    let n=0;
    for(const u of plan.update){
      btn.textContent=`Updating question ${++n} of ${plan.update.length}…`;
      const patch={...u.patch};
      if(u.picture)patch.image_url=urls.get(u.picture);
      if(u.lessonNames)patch.lesson_id=await lessonFor(u.old.subject_id,u.lessonNames);
      await must(sb.from('aissee_questions').update(patch).eq('id',u.old.id));
    }
    // 4. deletes
    if(plan.del.length){btn.textContent='Deleting…';
      for(const part of chunks(plan.del.map(q=>q.id),100))await must(sb.from('aissee_questions').delete().in('id',part));}
    const done=`${plan.add.length} added, ${plan.update.length} updated, ${plan.del.length} deleted.`;
    X.raw=null;X.plan=null;X.pictures=[];
    await load();notify(done,'success');draw();$('edUpOut').innerHTML=message('Saved: '+done);
  }catch(e){
    if(/topic_id|kind/i.test(e.message||'')&&/column/i.test(e.message||''))notify(SQL_MSG);else throw e;
  }finally{if($('edUpSave')){$('edUpSave').disabled=false;$('edUpSave').textContent='Save these changes';}}
}

Object.assign(window,{
  aisseeEditor:guard(screen),aisseeEdTopicSubject:v=>{X.topic.subject=v},aisseeEdTopicFile:guard(topicFile),aisseeEdTopicSave:guard(topicSave),
  aisseeEdSubject:(id,on)=>{X.dl.subjects[on?'add':'delete'](id);X.dl.topic='';X.dl.lesson='';draw()},
  aisseeEdFilter:(k,v)=>{X.dl[k]=v;if(k==='pics'){$('edDl').textContent='⬇ Download Excel'+(v?' + Pictures':'');}else $('edDlCount').textContent=dlRows().length+' question(s) selected';},
  aisseeEdDownload:guard(download),aisseeEdUpExcel:guard(upExcel),aisseeEdUpPics:guard(upPics),aisseeEdUpSave:guard(upSave)
});
})();
