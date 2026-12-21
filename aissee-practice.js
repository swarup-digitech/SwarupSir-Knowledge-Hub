/* AISSEE printed PRACTICE PAPER: two columns, English on the left, Assamese on the right.
 * Loaded after aissee.js. Opened by the "🖨 Practice Paper" button of the AISSEE home page. */
(function(){
'use strict';
const A=window.__aissee;
const {inTopics,topicPicker,S,t,E,math,page,back,must,fetchAll,LANG_NAMES,hasLang,shuffle,guard,LETTERS,cfg,lessonOptions,lessonPath,inLesson,isLanguage,paperHead,HEAD_CSS,FOOTER,typeset,load}=A;
const $=id=>document.getElementById(id);
const P={rows:{},o:{},made:false,pickMode:false,find:{}};
const qOf=id=>S.questions.find(q=>q.id===id);
const both=()=>!!cfg().assamese;
const message=m=>`<div class="notice">${m}</div>`;

function defaults(){
  P.rows=Object.fromEntries(S.subjects.map(s=>[s.id,{on:s.question_count>0,count:Math.min(10,s.question_count||10),lesson:'',topics:[],part:'EN',chosen:[]}]));
  P.o={title:'',lang:both()?'BOTH':'EN',needBoth:both(),mode:'random',marks:true,sheet:false,sets:true,font:'12',newpage:false,shuffleOpt:false};
  P.made=false;P.find={};
}
const rowOn=()=>S.subjects.filter(s=>P.rows[s.id].on);
/* which questions may be used for a subject */
function pool(s){
  const r=P.rows[s.id];
  return S.questions.filter(q=>{
    if(q.subject_id!==s.id||!inLesson(q,r.lesson)||!inTopics(q,r.topics))return false;
    const L=P.o.lang;
    if(isLanguage(s))return hasLang(q,L==='BOTH'?r.part:L);        // Language part: English part or Assamese part
    if(L!=='BOTH')return hasLang(q,L);
    return P.o.needBoth?hasLang(q,'BOTH'):(hasLang(q,'EN')||hasLang(q,'AS'));
  });
}

async function practice(){
  page(`${cfg().label} — Practice Paper`,`<div class="card"><p class="muted">Loading…</p></div>`);
  await load();defaults();draw();
}
function draw(){
  const o=P.o;
  page(`${cfg().label} — Printed Practice Paper`,`<div class="card"><div class="actions">${back()}</div>
  <h2>1. Paper</h2>
  <label>Title (printed on the paper)</label><input id="apTitle" value="${E(o.title)}" placeholder="For example: PRACTICE PAPER — ARITHMETIC" oninput="aisseePracticeOpt('title',this.value)">
  <div class="grid">
   <div><label>Font size</label><select onchange="aisseePracticeOpt('font',this.value)">${['11','12','12.5','13'].map(v=>`<option ${v===o.font?'selected':''}>${v}</option>`).join('')}</select></div>
   <div><label>How to get the questions</label><select onchange="aisseePracticeOpt('mode',this.value)"><option value="random" ${o.mode==='random'?'selected':''}>Pick at random</option><option value="manual" ${o.mode==='manual'?'selected':''}>I will tick the questions myself</option></select></div></div>
  <div style="margin-top:8px">
   ${both()?`<div class="grid"><div><label>Paper language</label><select onchange="aisseePracticeOpt('lang',this.value)"><option value="BOTH" ${o.lang==='BOTH'?'selected':''}>English + Assamese (English left | Assamese right)</option><option value="EN" ${o.lang==='EN'?'selected':''}>English only (two columns)</option><option value="AS" ${o.lang==='AS'?'selected':''}>Assamese only (two columns)</option></select></div></div>`+(o.lang==='BOTH'?chk('needBoth','Use only questions that have both English and Assamese',o.needBoth):''):'<div class="small muted">AISSEE IX is English only. The paper is printed in two columns.</div>'}
   ${chk('marks','Show the marks of each subject',o.marks)}
   ${chk('newpage','Start every subject on a new page',o.newpage)}
   ${chk('sheet','Add Name / Roll No / Date lines',o.sheet)}
   ${chk('sets','Make 4 sets (A, B, C, D): same questions, different order. An Excel answer sheet is prepared.',o.sets)}
   <div class="small muted">The answers are not printed on the question paper.</div>
  </div></div>
  <div class="card"><h2>2. Subjects</h2><div style="overflow:auto"><table><thead><tr><th>Use</th><th>Subject</th><th>Questions</th><th>Lesson</th><th>Group / Topic</th><th>Available</th></tr></thead><tbody>
  ${S.subjects.map(s=>{const r=P.rows[s.id];return `<tr><td><input type="checkbox" style="width:22px;height:22px" ${r.on?'checked':''} onchange="aisseePracticeRow('${s.id}','on',this.checked)"></td>
    <td><b>${E(s.name)}</b>${isLanguage(s)&&P.o.lang==='BOTH'?`<br><select style="width:auto" onchange="aisseePracticeRow('${s.id}','part',this.value)"><option value="EN" ${r.part==='EN'?'selected':''}>English language part</option><option value="AS" ${r.part==='AS'?'selected':''}>Assamese language part</option></select>`:''}</td>
    <td><input type="number" min="1" max="200" style="width:80px" value="${r.count}" onchange="aisseePracticeRow('${s.id}','count',this.value)"></td>
    <td><select onchange="aisseePracticeRow('${s.id}','lesson',this.value)">${lessonOptions(s.id,r.lesson,'All lessons')}</select></td>
    <td style="min-width:190px">${topicPicker('aisseePracticeRow',s,r.topics)}</td>
    <td id="apAv_${s.id}">${pool(s).length}</td></tr>`}).join('')}
  </tbody></table></div>
  <div class="actions" style="margin-top:10px"><button onclick="aisseePracticeMake()">${o.mode==='manual'?'☑ Choose questions':'🎲 Make question list'}</button></div></div>
  <div id="apOut"></div>`);
  if(P.made)drawOut();
}
const chk=(k,label,v)=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" style="width:22px;height:22px" ${v?'checked':''} onchange="aisseePracticeOpt('${k}',this.checked)"> ${label}</label>`;

function opt(k,v){P.o[k]=v;if(['needBoth','mode','lang','sets'].includes(k)){P.made=false;draw()}}
function row(id,k,v){
  const r=P.rows[id];
  r[k]=k==='on'?!!v:k==='count'?Math.max(1,Math.min(200,Number(v)||1)):v;
  if(k==='lesson'||k==='part'||k==='topics'){r.chosen=[];P.made=false;draw()}
}

/* ---------- 3. choose questions ---------- */
function make(){
  if(!t($('apTitle')?.value))P.o.title=P.o.title||'';
  const subs=rowOn();
  if(!subs.length)return notify('Tick at least one subject.');
  P.made=true;
  subs.forEach(s=>{
    const r=P.rows[s.id],p=pool(s);
    if(P.o.mode==='random'){r.chosen=shuffle(p.slice()).slice(0,r.count).map(q=>q.id);}
    else r.chosen=r.chosen.filter(id=>p.some(q=>q.id===id));
  });
  drawOut();
}
function qText(q,lang){
  if(P.o.lang!=='BOTH'&&lang==='EN')lang=P.o.lang;
  const v=lang==='AS'?(t(q.question_as)||t(q.question_en)):(t(q.question_en)||t(q.question_as));
  return v||'[Picture question]';
}
function drawOut(){
  const subs=rowOn();let total=0,marks=0;
  subs.forEach(s=>{const n=P.rows[s.id].chosen.length;total+=n;marks+=n*Number(s.marks_each||1)});
  if(P.o.mode==='manual'){
    $('apOut').innerHTML=`<div class="card"><h2>3. Tick the questions <span class="small muted">(${total} chosen · ${marks} marks)</span></h2>
     ${subs.map(s=>{const r=P.rows[s.id],list=pool(s),needle=(P.find[s.id]||'').toLowerCase(),ch=new Set(r.chosen);
       const shown=list.filter(q=>!needle||(t(q.question_en)+' '+t(q.question_as)).toLowerCase().includes(needle)).slice(0,300);
       return `<h3>${E(s.name)} <span class="small muted">— ${r.chosen.length} chosen of ${list.length}</span></h3>
        <input placeholder="Search in ${E(s.name)}…" value="${E(P.find[s.id]||'')}" onchange="aisseePracticeFind('${s.id}',this.value)" style="max-width:340px">
        <div style="max-height:320px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;margin-top:6px">${shown.map(q=>`<label style="display:flex;gap:8px;padding:6px 8px;border-bottom:1px solid #e2e8f0;cursor:pointer"><input type="checkbox" style="width:20px;height:20px;flex:none" ${ch.has(q.id)?'checked':''} onchange="aisseePracticeTick('${s.id}','${q.id}',this.checked)"><span class="small">${E(qText(q,'EN').slice(0,160))}${q.lesson_id?` <span class="muted">· ${E(lessonPath(q.lesson_id))}</span>`:''}</span></label>`).join('')||'<div class="muted" style="padding:8px">No questions.</div>'}</div>`}).join('')}
     <div class="actions" style="margin-top:10px">${printBtns(total)}</div></div>`;
    return;
  }
  $('apOut').innerHTML=`<div class="card"><h2>3. Question list <span class="small muted">(${total} questions · ${marks} marks)</span></h2>
    <div class="actions">${printBtns(total)}<button class="secondary" onclick="aisseePracticeMake()">↻ Pick again</button></div>
    ${subs.map(s=>{const r=P.rows[s.id];return `<h3>${E(s.name)} (${r.chosen.length})</h3>${r.chosen.map((id,i)=>{const q=qOf(id);if(!q)return '';return `<div class="student-card" style="border-bottom:1px solid #e2e8f0;padding:6px 0">
      <b>${i+1}.</b> <span class="small">${E(qText(q,'EN').slice(0,200))}</span>${P.o.lang==='BOTH'&&t(q.question_as)&&t(q.question_en)?`<div class="small muted">${E(qText(q,'AS').slice(0,200))}</div>`:''}
      <div class="actions"><button class="secondary" onclick="aisseePracticeSwap('${s.id}','${id}')">Replace</button><button class="danger" onclick="aisseePracticeDrop('${s.id}','${id}')">Remove</button></div></div>`}).join('')}`}).join('')}</div>`;
}
const printBtns=total=>P.o.sets
  ?`<button onclick="aisseePracticePrint('ALL')" ${total?'':'disabled'}>🖨 Print all 4 sets</button>${['A','B','C','D'].map(l=>`<button class="secondary" onclick="aisseePracticePrint('${l}')" ${total?'':'disabled'}>Set ${l}</button>`).join('')}<button class="secondary" onclick="aisseePracticeExcel()" ${total?'':'disabled'}>⬇ Answer Sheet (Excel)</button><button class="secondary" onclick="aisseePracticeReroll()">🔀 New random order</button>`
  :`<button onclick="aisseePracticePrint('ONE')" ${total?'':'disabled'}>🖨 Print Practice Paper</button><button class="secondary" onclick="aisseePracticeExcel()" ${total?'':'disabled'}>⬇ Answer Sheet (Excel)</button>`;
function tick(sid,id,on){
  const r=P.rows[sid];r.chosen=on?[...new Set([...r.chosen,id])]:r.chosen.filter(x=>x!==id);drawOut();
}
function swap(sid,id){
  const s=S.subjects.find(x=>x.id===sid),r=P.rows[sid],used=new Set(r.chosen);
  const next=shuffle(pool(s).filter(q=>!used.has(q.id)))[0];
  if(!next)return notify('There is no other question for this subject and lesson.');
  r.chosen[r.chosen.indexOf(id)]=next.id;drawOut();
}
function drop(sid,id){const r=P.rows[sid];r.chosen=r.chosen.filter(x=>x!==id);drawOut()}

/* ---------- 4. the printed paper ---------- */
function cell(q,lang){
  const L=lang.toLowerCase(),txt=t(q['question_'+L]);
  const o=LETTERS.map(l=>t(q[`option_${l.toLowerCase()}_${L}`])||t(q[`option_${l.toLowerCase()}_en`]));
  return {txt,o};
}
/* cfg = {title, lang:'BOTH'|'EN'|'AS', subs:[{name,marks_each,part,items:[question objects]}], marks, newpage, sheet, key, expl, font, keyOnly, minutes, set}
   One layout for every AISSEE paper: narrow margins, one-line heading, two columns. */
function buildHtml(cfg){
  const title=cfg.title||'Practice Paper';
  const L1=cfg.assamese===false?'EN':(cfg.lang||'EN'),two=L1==='BOTH';
  let n=0,marks=0;const key=[];
  const html=cfg.subs.map((s,si)=>{
    const each=Number(s.marks_each||1),lang=s.part&&two?s.part:'';
    const head=`<div class="sh ${cfg.newpage&&si?'np':''}"><b>${E(s.name)}</b>${cfg.marksOn!==false?` <span>(${s.items.length} × ${each} = ${s.items.length*each} marks)</span>`:''}</div>`;
    const cols=two&&!lang?`<div class="q colhead"><div></div><div>ENGLISH</div><div>অসমীয়া</div></div>`:'';
    const qs=s.items.map(q=>{
      n++;marks+=each;key.push({n,s:s.name,a:q.correct_option,e:t(q.explanation)});
      if(cfg.keyOnly)return '';
      const pictureOnly=!t(q.question_en)&&!t(q.question_as);
      const img=q.image_url?`<div class="im"><img src="${E(q.image_url)}" class="${pictureOnly?'whole':''}"></div>`:'';
      const opts=(c)=>c.o.map((v,i)=>`<div class="o">(${LETTERS[i]}) ${math(v)}</div>`).join('');
      if(pictureOnly)return two?`<div class="q"><div class="n">${n}.</div><div class="c full">${img}<div class="oo">(A) &nbsp; (B) &nbsp; (C) &nbsp; (D)</div></div></div>`:`<div class="s1"><div class="n">${n}.</div><div>${img}<div class="oo">(A) &nbsp; (B) &nbsp; (C) &nbsp; (D)</div></div></div>`;
      if(two&&!lang&&t(q.question_en)&&t(q.question_as)){
        const en=cell(q,'EN'),as=cell(q,'AS');
        return `<div class="q"><div class="n">${n}.</div><div class="c"><div class="p">${math(en.txt)}</div>${opts(en)}</div><div class="c as"><div class="asq"><b class="an">${n}.</b><div class="p">${math(as.txt)}</div></div>${opts(as)}</div>${img?`<div class="c full im2">${img}</div>`:''}</div>`;
      }
      const L=two?(lang||(t(q.question_en)?'EN':'AS')):L1,c=cell(q,L);
      if(!two){const short=c.o.every(v=>v.length<=18);return `<div class="s1"><div class="n">${n}.</div><div><div class="p">${math(c.txt)}</div>${img}<div class="${short?'og':'ol'}">${opts(c)}</div></div></div>`}
      return `<div class="q"><div class="n">${n}.</div><div class="c full"><div class="p">${math(c.txt)}</div>${img}<div class="og">${opts(c)}</div></div></div>`;
    }).join('');
    return cfg.keyOnly?'':head+cols+(two?qs:`<div class="cols">${qs}</div>`);
  }).join('');
  const keyHtml=(cfg.key||cfg.keyOnly)?`<div class="${cfg.keyOnly?'':'np '}keypage"><h2 style="text-align:center;margin:6px 0">Answer Key</h2>${cfg.expl?
    key.map(k=>`<div class="ke"><b>${k.n}. ${k.a}</b>${k.e?` <span class="small">${math(k.e)}</span>`:''}</div>`).join(''):
    `<div class="kg">${key.map(k=>`<span><b>${k.n}.</b> ${k.a}</span>`).join('')}</div>`}</div>`:'';
  const fs=Number(cfg.font)||12;
  return `<!doctype html><meta charset="utf-8"><title>${E(title)}</title><style>
  body{font-family:'Noto Sans Bengali',Arial,sans-serif;font-size:${fs}pt;line-height:1.25;margin:0}
  .sh{margin:8px 0 4px;padding:2px 6px;background:#e2e8f0;border-left:5px solid #0f172a;font-size:${fs+0.5}pt;break-after:avoid}.sh span{font-weight:400;font-size:${fs-1.5}pt}
  .np{break-before:page}
  .q{display:grid;grid-template-columns:7mm 1fr 1fr;break-inside:avoid;margin:0 0 5px}
  .colhead{font:700 9.5pt Arial;color:#334155;border-bottom:1.5px solid #000;margin-bottom:4px;padding-bottom:1px;break-inside:avoid}.colhead div:nth-child(3){padding-left:4mm}
  .n{font-weight:700}.c{padding-right:4mm}.c.as{border-left:1px solid #94a3b8;padding-left:4mm;padding-right:0}.c.full{grid-column:2/4;padding-right:0}.im2{grid-column:2/4;padding:0}
  .cols{column-count:2;column-gap:9mm;column-rule:1px solid #94a3b8}.s1{display:grid;grid-template-columns:7mm 1fr;break-inside:avoid;margin:0 0 5px}
  .p{white-space:pre-wrap}.o{margin:1px 0 0 3mm}.og{display:grid;grid-template-columns:1fr 1fr;gap:0 4mm;margin:2px 0 0 3mm}.og .o{margin:0}.ol .o{margin:0 0 0 3mm}
  .asq{display:grid;grid-template-columns:7mm 1fr}.c.as .o{margin-left:7mm}.c.as .og{margin-left:7mm}
  img{max-width:70%;max-height:40mm;margin:3px 0}img.whole{max-width:95%;max-height:75mm}.oo{margin:2px 0 0 3mm;font-weight:700}
  .nm{display:flex;justify-content:space-between;gap:12px;border:1px solid #000;padding:4px 8px;margin:6px 0;font:10.5pt Arial}.nm span{flex:1}
  .kg{display:grid;grid-template-columns:repeat(8,1fr);gap:3px}.ke{margin:4px 0}.small{font-size:${fs-1.5}pt}
  @page{margin:6mm 7mm 8mm}@page :first{@bottom-center{content:"${FOOTER}";font:700 10px Arial}}${HEAD_CSS}
  .head{grid-template-columns:24mm 1fr 24mm}.head .brand{font-size:22px}.head .exam{font-size:10.5pt;white-space:nowrap;margin-top:2px}.head .title{font-size:13pt;margin-top:3px}.head .date{font-size:10pt;line-height:1.3}</style>
  ${paperHead(cfg.set||'',title)}${cfg.sheet?'<div class="nm"><span>Name: ____________________________</span><span>Roll No: ________</span><span>Date: __________</span></div>':''}
  <p style="text-align:center;border-top:1.5px solid #000;padding-top:2px;margin:4px 0;font-size:10.5pt">${cfg.keyOnly?'<b>Answer Key</b> · ':''}Questions: ${n} · Marks: ${marks}${cfg.minutes?` · Time: ${cfg.minutes} minutes`:''} · Medium: ${two?'English + Assamese':(L1==='AS'?'Assamese':'English')}</p>
  ${html}${keyHtml}
  <script>window.MathJax={startup:{pageReady:()=>MathJax.startup.defaultPageReady().then(()=>Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})))).then(()=>print())}}<\/script><script src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-chtml.js"><\/script>`;
}
function openDoc(html){
  const w=window.open('','_blank');if(!w)return notify('Allow pop-ups to print.');
  w.document.write(html);w.document.close();
}
function cfgFromPractice(){
  const subs=rowOn().filter(s=>P.rows[s.id].chosen.length);
  if(!subs.length)return null;
  return {title:t($('apTitle')?.value)||t(P.o.title)||'Practice Paper',lang:both()?P.o.lang:'EN',assamese:both(),marksOn:P.o.marks,newpage:P.o.newpage,sheet:P.o.sheet,key:false,expl:false,font:P.o.font,
    subs:subs.map(s=>({name:s.name,marks_each:Number(s.marks_each||1),part:isLanguage(s)?P.rows[s.id].part:'',items:P.rows[s.id].chosen.map(qOf).filter(Boolean)}))};
}
/* ----- sets: same questions, different order inside every subject ----- */
function shufflePerm(n,avoid){
  let a;for(let k=0;k<30;k++){a=shuffle([...Array(n).keys()]);if(n<2||!avoid.some(b=>b.join()===a.join()))break}return a;
}
function makePerms(cfg){
  const perms={A:cfg.subs.map(x=>[...Array(x.items.length).keys()])};
  ['B','C','D'].forEach(L=>{perms[L]=cfg.subs.map((x,i)=>shufflePerm(x.items.length,Object.values(perms).map(p=>p[i])))});
  return perms;
}
function forSet(cfg,L){
  const c=snap(cfg);c.set=L;c.key=false;c.keyOnly=false;
  if(cfg.perms&&cfg.perms[L])c.subs=cfg.subs.map((x,i)=>({...x,items:cfg.perms[L][i].map(k=>x.items[k])}));
  return c;
}
function cfgReady(){
  const cfg=cfgFromPractice();if(!cfg)return null;
  cfg.key=false;
  if(P.o.sets){const sig=JSON.stringify(cfg.subs.map(x=>x.items.map(q=>q.id)));if(P.setSig!==sig||!P.perms){P.perms=makePerms(cfg);P.setSig=sig;P.savedId=null}cfg.perms=P.perms}
  return cfg;
}
async function printPaper(which){
  const cfg=cfgReady();
  if(!cfg)return notify('Choose some questions first.');
  if(cfg.perms){
    const list=which==='ALL'||!which?['A','B','C','D']:[which];
    openDoc(buildMany(list.map(L=>forSet(cfg,L))));
  }else openDoc(buildHtml(cfg));
  await savePaper('PRACTICE',cfg,P);
}
function buildMany(list){
  if(list.length===1)return buildHtml(list[0]);
  const parts=list.map(c=>buildHtml(c));
  const css=parts[0].split('<style>')[1].split('</style>')[0];
  const bodies=parts.map((h,i)=>`<section style="${i?'break-before:page':''}">${h.split('</style>')[1].split('<script>window.MathJax')[0]}</section>`);
  return `<!doctype html><meta charset="utf-8"><title>${E(list[0].title)}</title><style>${css}</style>${bodies.join('')}<script>window.MathJax`+parts[0].split('<script>window.MathJax')[1];
}
/* Excel answer sheet: answers of every set + which question of Set A each position is */
async function answerExcel(cfg,title){
  if(typeof skhLib==='function')await skhLib('xlsx');
  if(!window.XLSX)return notify('Excel library did not load. Check internet and try again.');
  const sets=cfg.perms?['A','B','C','D']:['A'],per={};
  sets.forEach(L=>{per[L]=forSet(cfg,L)});
  const key=[],map=[];let no=0;
  cfg.subs.forEach((sub,si)=>sub.items.forEach((_,pos)=>{
    no++;const row={'Q No':no,'Subject':sub.name,'Marks':Number(sub.marks_each||1)},m={'Q No':no,'Subject':sub.name};
    sets.forEach(L=>{const q=per[L].subs[si].items[pos];row['Set '+L]=q.correct_option||'';
      const a=cfg.subs[si].items.indexOf(q)+1+cfg.subs.slice(0,si).reduce((n,x)=>n+x.items.length,0);m['Set '+L+' = Set A Q#']=a;});
    key.push(row);map.push(m);
  }));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(key),'Answer Key');
  if(sets.length>1)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(map),'Question Map');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet([{Paper:title||cfg.title,'Printed on':new Date().toLocaleDateString('en-IN'),Sets:sets.join(', '),Questions:no}]),'Info');
  XLSX.writeFile(wb,'Answer_Sheet_'+(title||cfg.title||'Practice').replace(/[^\w.-]+/g,'_')+'.xlsx');
}
async function practiceExcel(){
  const cfg=cfgReady();if(!cfg)return notify('Choose some questions first.');
  await answerExcel(cfg);await savePaper('PRACTICE',cfg,P);
}

/* ---------- saved papers (question paper + answer key can be printed again later) ---------- */
let SAVE_WARNED=false;
function snap(cfg){return JSON.parse(JSON.stringify(Object.assign({},cfg)))}
async function savePaper(kind,cfg,holder){
  try{
    const c=snap(cfg);
    const total=c.subs.reduce((a,x)=>a+x.items.length,0),marks=c.subs.reduce((a,x)=>a+x.items.length*Number(x.marks_each||1),0);
    const row={teacher_id:current.id,class_level:S.level,kind,title:c.title,config:c,total_questions:total,total_marks:marks};
    if(holder&&holder.savedId){await must(sb.from('aissee_saved_papers').update(row).eq('id',holder.savedId));return}
    const d=await must(sb.from('aissee_saved_papers').insert(row).select('id').single());
    if(holder)holder.savedId=d.id;
  }catch(e){
    if(!SAVE_WARNED){SAVE_WARNED=true;notify(/aissee_saved_papers/.test(e?.message||'')?'Paper printed, but it was not saved. Run AISSEE_SAVED_PAPERS.sql once in Supabase SQL Editor to keep a saved copy.':'Paper printed, but saving a copy failed: '+(e?.message||e))}
  }
}
async function savedList(){
  page(`${cfg0().label} — Saved Papers`,`<div class="card"><p class="muted">Loading…</p></div>`);
  let rows=[];
  try{rows=await fetchAll(()=>sb.from('aissee_saved_papers').select('id,kind,title,total_questions,total_marks,created_at,config').eq('teacher_id',current.id).eq('class_level',S.level).order('created_at',{ascending:false}))}
  catch(e){return page(`${cfg0().label} — Saved Papers`,`<div class="card"><div class="actions">${back()}</div>${message('Saved papers are not set up yet. Run AISSEE_SAVED_PAPERS.sql once in the Supabase SQL Editor, then try again.')}</div>`)}
  window.__savedRows=rows;
  page(`${cfg0().label} — Saved Papers`,`<div class="card"><div class="actions">${back()}</div>
   <p class="small muted">Every question paper you print is kept here with its answer key. You can print it again, exactly the same.</p>
   ${rows.map(r=>{const c=r.config||{};const langs=cfg0().assamese?`<select id="svL_${r.id}" style="width:auto"><option value="">As saved (${LANG_NAMES[c.lang]||'English'})</option><option value="BOTH">English + Assamese</option><option value="EN">English only</option><option value="AS">Assamese only</option></select>`:'';
     return `<div class="student-card"><b>${E(r.title)}</b>
     <div class="small muted">${r.kind==='PRACTICE'?'Practice paper':'Test paper'} · ${r.total_questions} questions · ${r.total_marks} marks · ${new Date(r.created_at).toLocaleString('en-IN')}</div>
     <div class="actions" style="align-items:center">${langs}${c.perms?`<select id="svS_${r.id}" style="width:auto"><option value="ALL">All 4 sets</option>${['A','B','C','D'].map(l=>`<option value="${l}">Set ${l}</option>`).join('')}</select>`:''}<button onclick="aisseeSavedPrint('${r.id}',false)">🖨 Question Paper</button><button class="secondary" onclick="aisseeSavedExcel('${r.id}')">⬇ Answer Sheet (Excel)</button><button class="secondary" onclick="aisseeSavedPrint('${r.id}',true)">🔑 Answer Key</button><button style="background:#0f766e" onclick="aisseeOmrFromSaved('${r.id}')">🧾 OMR Result &amp; Discussion PDF</button><button class="danger" onclick="aisseeSavedDelete('${r.id}')">🗑 Delete</button></div></div>`}).join('')||'<p class="muted">No saved papers yet. Print a paper and it will appear here.</p>'}</div>`);
}
const cfg0=cfg;
function savedPrint(id,keyOnly){
  const r=(window.__savedRows||[]).find(x=>x.id===id);if(!r)return;
  const c=snap(r.config),l=document.getElementById('svL_'+id)?.value;
  if(l)c.lang=l;
  const sv=document.getElementById('svS_'+id)?.value;
  if(c.perms&&!keyOnly){openDoc(buildMany((sv==='ALL'||!sv?['A','B','C','D']:[sv]).map(L=>forSet(c,L))));return}
  c.keyOnly=!!keyOnly;
  if(c.perms&&sv&&sv!=='ALL')return openDoc(buildHtml({...forSet(c,sv),keyOnly:true}));
  openDoc(buildHtml(c));
}
async function savedExcel(id){const r=(window.__savedRows||[]).find(x=>x.id===id);if(r)await answerExcel(snap(r.config),r.title)}
async function savedDelete(id){
  if(!confirm('Delete this saved paper and its answer key?'))return;
  await must(sb.from('aissee_saved_papers').delete().eq('id',id));await savedList();
}
A.buildPaperHtml=buildHtml;A.openPaperDoc=openDoc;A.savePaper=savePaper;

Object.assign(window,{
  aisseeSaved:guard(savedList),aisseeSavedPrint:savedPrint,aisseeSavedExcel:guard(savedExcel),aisseeSavedDelete:guard(savedDelete),aisseePractice:guard(practice),aisseePracticeOpt:opt,aisseePracticeRow:row,aisseePracticeMake:make,aisseePracticeTick:tick,
  aisseePracticeSwap:swap,aisseePracticeDrop:drop,aisseePracticePrint:printPaper,aisseePracticeExcel:guard(practiceExcel),aisseePracticeReroll:()=>{P.setSig=null;P.perms=null;notify('New random order will be used when you print.')},
  aisseePracticeFind:(sid,v)=>{P.find[sid]=v;drawOut()}
});
})();
