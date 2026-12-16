/* AISSEE printed PRACTICE PAPER: two columns, English on the left, Assamese on the right.
 * Loaded after aissee.js. Opened by the "🖨 Practice Paper" button of the AISSEE home page. */
(function(){
'use strict';
const A=window.__aissee;
const {S,t,E,math,page,back,hasLang,shuffle,guard,LETTERS,cfg,lessonOptions,lessonPath,inLesson,isLanguage,paperHead,HEAD_CSS,FOOTER,typeset,load}=A;
const $=id=>document.getElementById(id);
const P={rows:{},o:{},made:false,pickMode:false,find:{}};
const qOf=id=>S.questions.find(q=>q.id===id);
const both=()=>!!cfg().assamese;

function defaults(){
  P.rows=Object.fromEntries(S.subjects.map(s=>[s.id,{on:s.question_count>0,count:Math.min(10,s.question_count||10),lesson:'',part:'EN',chosen:[]}]));
  P.o={title:'',cols:both(),needBoth:both(),mode:'random',marks:true,sheet:false,key:true,expl:false,font:'12',newpage:false,shuffleOpt:false};
  P.made=false;P.find={};
}
const rowOn=()=>S.subjects.filter(s=>P.rows[s.id].on);
/* which questions may be used for a subject */
function pool(s){
  const r=P.rows[s.id];
  return S.questions.filter(q=>{
    if(q.subject_id!==s.id||!inLesson(q,r.lesson))return false;
    if(isLanguage(s))return hasLang(q,r.part);                   // Language part: English part or Assamese part
    if(!both())return hasLang(q,'EN');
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
   ${both()?chk('cols','Two columns: English on the left, Assamese on the right',o.cols)+chk('needBoth','Use only questions that have both English and Assamese',o.needBoth):'<div class="small muted">AISSEE IX is English only, so the paper has one column.</div>'}
   ${chk('marks','Show the marks of each subject',o.marks)}
   ${chk('newpage','Start every subject on a new page',o.newpage)}
   ${chk('sheet','Add Name / Roll No / Date lines',o.sheet)}
   ${chk('key','Add the answer key on the last page',o.key)}
   ${chk('expl','…and include explanations in the key',o.expl)}
  </div></div>
  <div class="card"><h2>2. Subjects</h2><div style="overflow:auto"><table><thead><tr><th>Use</th><th>Subject</th><th>Questions</th><th>Lesson</th><th>Available</th></tr></thead><tbody>
  ${S.subjects.map(s=>{const r=P.rows[s.id];return `<tr><td><input type="checkbox" style="width:22px;height:22px" ${r.on?'checked':''} onchange="aisseePracticeRow('${s.id}','on',this.checked)"></td>
    <td><b>${E(s.name)}</b>${isLanguage(s)?`<br><select style="width:auto" onchange="aisseePracticeRow('${s.id}','part',this.value)"><option value="EN" ${r.part==='EN'?'selected':''}>English language part</option><option value="AS" ${r.part==='AS'?'selected':''}>Assamese language part</option></select>`:''}</td>
    <td><input type="number" min="1" max="200" style="width:80px" value="${r.count}" onchange="aisseePracticeRow('${s.id}','count',this.value)"></td>
    <td><select onchange="aisseePracticeRow('${s.id}','lesson',this.value)">${lessonOptions(s.id,r.lesson,'All lessons')}</select></td>
    <td id="apAv_${s.id}">${pool(s).length}</td></tr>`}).join('')}
  </tbody></table></div>
  <div class="actions" style="margin-top:10px"><button onclick="aisseePracticeMake()">${o.mode==='manual'?'☑ Choose questions':'🎲 Make question list'}</button></div></div>
  <div id="apOut"></div>`);
  if(P.made)drawOut();
}
const chk=(k,label,v)=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input type="checkbox" style="width:22px;height:22px" ${v?'checked':''} onchange="aisseePracticeOpt('${k}',this.checked)"> ${label}</label>`;

function opt(k,v){P.o[k]=v;if(['needBoth','mode','cols'].includes(k)){P.made=false;draw()}}
function row(id,k,v){
  const r=P.rows[id];
  r[k]=k==='on'?!!v:k==='count'?Math.max(1,Math.min(200,Number(v)||1)):v;
  if(k==='lesson'||k==='part'){r.chosen=[];P.made=false;draw()}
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
     <div class="actions" style="margin-top:10px"><button onclick="aisseePracticePrint(false)" ${total?'':'disabled'}>🖨 Print Practice Paper</button></div></div>`;
    return;
  }
  $('apOut').innerHTML=`<div class="card"><h2>3. Question list <span class="small muted">(${total} questions · ${marks} marks)</span></h2>
    <div class="actions"><button onclick="aisseePracticePrint(false)">🖨 Print Practice Paper</button><button class="secondary" onclick="aisseePracticeMake()">↻ Pick again</button></div>
    ${subs.map(s=>{const r=P.rows[s.id];return `<h3>${E(s.name)} (${r.chosen.length})</h3>${r.chosen.map((id,i)=>{const q=qOf(id);if(!q)return '';return `<div class="student-card" style="border-bottom:1px solid #e2e8f0;padding:6px 0">
      <b>${i+1}.</b> <span class="small">${E(qText(q,'EN').slice(0,200))}</span>${P.o.cols&&t(q.question_as)&&t(q.question_en)?`<div class="small muted">${E(qText(q,'AS').slice(0,200))}</div>`:''}
      <div class="actions"><button class="secondary" onclick="aisseePracticeSwap('${s.id}','${id}')">Replace</button><button class="danger" onclick="aisseePracticeDrop('${s.id}','${id}')">Remove</button></div></div>`}).join('')}`}).join('')}</div>`;
}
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
function printPaper(){
  const subs=rowOn().filter(s=>P.rows[s.id].chosen.length);
  if(!subs.length)return notify('Choose some questions first.');
  const title=t($('apTitle')?.value)||t(P.o.title)||'Practice Paper';
  const two=both()&&P.o.cols;
  let n=0,marks=0;const key=[];
  const html=subs.map((s,si)=>{
    const r=P.rows[s.id],each=Number(s.marks_each||1),lang=isLanguage(s)?r.part:'';
    const head=`<div class="sh ${P.o.newpage&&si?'np':''}"><b>${E(s.name)}</b>${P.o.marks?` <span>(${r.chosen.length} × ${each} = ${r.chosen.length*each} marks)</span>`:''}</div>`;
    const cols=two&&!lang?`<div class="q colhead"><div></div><div>ENGLISH</div><div>অসমীয়া</div></div>`:'';
    const qs=r.chosen.map(id=>qOf(id)).filter(Boolean).map(q=>{
      n++;marks+=each;key.push({n,s:s.name,a:q.correct_option,e:t(q.explanation)});
      const pictureOnly=!t(q.question_en)&&!t(q.question_as);
      const img=q.image_url?`<div class="im"><img src="${E(q.image_url)}" class="${pictureOnly?'whole':''}"></div>`:'';
      const opts=(c)=>c.o.map((v,i)=>`<div class="o">(${LETTERS[i]}) ${math(v)}</div>`).join('');
      if(pictureOnly)return `<div class="q"><div class="n">${n}.</div><div class="c full">${img}<div class="oo">(A) &nbsp; (B) &nbsp; (C) &nbsp; (D)</div></div></div>`;
      if(two&&!lang&&t(q.question_en)&&t(q.question_as)){
        const en=cell(q,'EN'),as=cell(q,'AS');
        return `<div class="q"><div class="n">${n}.</div><div class="c"><div class="p">${math(en.txt)}</div>${opts(en)}</div><div class="c as"><div class="asq"><b class="an">${n}.</b><div class="p">${math(as.txt)}</div></div>${opts(as)}</div>${img?`<div class="c full im2">${img}</div>`:''}</div>`;
      }
      const L=lang||(t(q.question_en)?'EN':'AS'),c=cell(q,L);
      return `<div class="q"><div class="n">${n}.</div><div class="c full"><div class="p">${math(c.txt)}</div>${img}<div class="og">${opts(c)}</div></div></div>`;
    }).join('');
    return head+cols+qs;
  }).join('');
  const keyHtml=P.o.key?`<div class="np keypage"><h2>Answer Key</h2>${P.o.expl?
    key.map(k=>`<div class="ke"><b>${k.n}. ${k.a}</b>${k.e?` <span class="small">${math(k.e)}</span>`:''}</div>`).join(''):
    `<div class="kg">${key.map(k=>`<span><b>${k.n}.</b> ${k.a}</span>`).join('')}</div>`}</div>`:'';
  const w=window.open('','_blank');if(!w)return notify('Allow pop-ups to print.');
  const fs=Number(P.o.font)||12;
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${E(title)}</title><style>
  body{font-family:'Noto Sans Bengali',Arial,sans-serif;font-size:${fs}pt;margin:18px}
  .sh{margin:14px 0 6px;padding:3px 6px;background:#e2e8f0;border-left:5px solid #0f172a;font-size:${fs+0.5}pt}.sh span{font-weight:400;font-size:${fs-1.5}pt}
  .np{break-before:page}
  .q{display:grid;grid-template-columns:9mm 1fr 1fr;break-inside:avoid;margin:0 0 9px}
  .colhead{font:700 10pt Arial;color:#334155;border-bottom:1.5px solid #000;margin-bottom:6px;padding-bottom:2px;break-inside:avoid}.colhead div:nth-child(3){padding-left:5mm}
  .n{font-weight:700}.c{padding-right:5mm}.c.as{border-left:1px solid #94a3b8;padding-left:5mm;padding-right:0}.c.full{grid-column:2/4;padding-right:0}.im2{grid-column:2/4;padding:0}
  .asq{display:grid;grid-template-columns:8mm 1fr}.c.as .o{margin-left:8mm}.an{font-family:Arial,sans-serif}.p{white-space:pre-wrap}.o{margin:2px 0 0 4mm}.og{display:grid;grid-template-columns:1fr 1fr;gap:2px 8mm;margin:3px 0 0 4mm}.og .o{margin:0}
  img{max-width:60%;max-height:44mm;margin:4px 0}img.whole{max-width:92%;max-height:85mm}.oo{margin:3px 0 0 4mm;font-weight:700}
  .nm{display:flex;justify-content:space-between;gap:12px;border:1px solid #000;padding:5px 8px;margin:8px 0;font:11pt Arial}.nm span{flex:1}
  .kg{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}.ke{margin:5px 0}.small{font-size:${fs-1.5}pt}
  @page{margin:12mm 11mm 14mm}@page :first{@bottom-center{content:"${FOOTER}";font:700 11px Arial}}${HEAD_CSS}</style>
  ${paperHead('',title)}${P.o.sheet?'<div class="nm"><span>Name: ____________________________</span><span>Roll No: ________</span><span>Date: __________</span></div>':''}
  <p style="text-align:center;border-top:1.5px solid #000;padding-top:4px;margin:6px 0">Questions: ${n} · Marks: ${marks} · Medium: ${two?'English + Assamese':(both()?'English / Assamese':'English')}</p>
  ${html}${keyHtml}
  <script>window.MathJax={startup:{pageReady:()=>MathJax.startup.defaultPageReady().then(()=>print())}}<\/script><script src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-chtml.js"><\/script>`);
  w.document.close();
}

Object.assign(window,{
  aisseePractice:guard(practice),aisseePracticeOpt:opt,aisseePracticeRow:row,aisseePracticeMake:make,aisseePracticeTick:tick,
  aisseePracticeSwap:swap,aisseePracticeDrop:drop,aisseePracticePrint:printPaper,
  aisseePracticeFind:(sid,v)=>{P.find[sid]=v;drawOut()}
});
})();
