/* Swarup Sir's Knowledge Hub — Previous-knowledge Test (School Course)
 * Question bank (Excel + pictures), paper generation with 4 sets, OMR result import, report cards, class analysis,
 * student analysis by skill and personal remedial tests.
 * Needs the pk_... tables (Previous_Knowledge_Test_database.sql, then Previous_Knowledge_Test_upgrade_v5.sql). Loaded by teacher-dashboard.html. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{try{notify(m)}catch(_){alert(m)}};
const L=['A','B','C','D'];
const S={tests:[],test:null,topics:[],qs:[],attempts:[],students:new Map(),group:'',pre:null,all:[],sec:'Previous knowledge'};
/* two separate tests share this screen; questions, papers, results and analysis of one never mix with the other */
const SECS=['Previous knowledge','Calculation skills'],secOf=r=>r.section||SECS[0],isCalc=()=>S.sec===SECS[1];
const pack=(a,b)=>({get en(){return isCalc()?{...a.en,...b.en}:a.en},get as(){return isCalc()?{...a.as,...b.as}:a.as}});
const LEVELS0={4:{min:80,en:'Ready',as:'প্ৰস্তুত',bg:'#dcfce7'},3:{min:60,en:'Nearly ready',as:'প্ৰায় প্ৰস্তুত',bg:'#e0f2fe'},2:{min:40,en:'Needs support',as:'সহায়ৰ প্ৰয়োজন',bg:'#fef3c7'},1:{min:0,en:'Needs foundation work',as:'ভেটি মজবুত কৰিব লাগিব',bg:'#fee2e2'}};
const LEVELS1={4:{...LEVELS0[4],en:'Fast and accurate',as:'খৰতকীয়া আৰু শুদ্ধ'},3:{...LEVELS0[3],en:'Good',as:'ভাল'},2:{...LEVELS0[2],en:'Needs practice',as:'অভ্যাসৰ প্ৰয়োজন'},1:{...LEVELS0[1],en:'Learn the rules again',as:'নিয়মবোৰ পুনৰ শিকিব লাগিব'}};
const LEVELS=new Proxy(LEVELS0,{get:(t,k)=>(isCalc()?LEVELS1:t)[k]});
const TX=pack({en:{title:'Previous-knowledge Test: Report Card',name:'Name',roll:'Roll No',group:'Class',date:'Date',marks:'Marks',pc:'Percentage',level:'Readiness level',topic:'Topic',correct:'Correct',result:'Result',strong:'Strong',dev:'Developing',weak:'Needs more practice',before:'Before',pre:'Pre-test',mist:'Likely mistakes to correct',qn:'Q',chapter:'Needed for chapter',sug:'Suggestions',rev:'Questions to revise',none:'Good work in all topics. Keep practising.',remark:"Teacher's remark",prev:'Earlier test',teacher:'Teacher',guardian:'Guardian',few:'Few questions in this topic, so read this result with care.'},
 as:{title:'পূৰ্বজ্ঞান পৰীক্ষা: প্ৰগতি পত্ৰ',name:'নাম',roll:'ক্ৰমিক নং',group:'শ্ৰেণী',date:'তাৰিখ',marks:'নম্বৰ',pc:'শতাংশ',level:'প্ৰস্তুতিৰ স্তৰ',topic:'বিষয়',correct:'শুদ্ধ',result:'ফলাফল',strong:'ভাল',dev:'উন্নতিশীল',weak:'অধিক অভ্যাসৰ প্ৰয়োজন',before:'আগতে',pre:'পূৰ্ব পৰীক্ষা (Pre-test)',mist:'শুধৰাবলগীয়া সম্ভাৱ্য ভুল',qn:'প্ৰশ্ন',chapter:'কোন অধ্যায়ৰ বাবে লাগে',sug:'পৰামৰ্শ',rev:'পুনৰ চাবলগীয়া প্ৰশ্ন',none:'সকলো বিষয়তে ভাল কৰিছা। অভ্যাস চলাই ৰাখা।',remark:'শিক্ষকৰ মন্তব্য',prev:'আগৰ পৰীক্ষা',teacher:'শিক্ষক',guardian:'অভিভাৱক',few:'এই বিষয়ত প্ৰশ্ন কম, সেয়ে ফলাফলটো সাৱধানে চাব।'}},
 {en:{title:'Calculation Skills Test (timed): Report Card',level:'Level',att:'Attempted',acc:'Accuracy',time:'Time',min:'minutes'},as:{title:'গণনা কৌশলৰ পৰীক্ষা (সময়বদ্ধ): প্ৰগতি পত্ৰ',level:'স্তৰ',att:'চেষ্টা কৰা প্ৰশ্ন',acc:'শুদ্ধতাৰ হাৰ',time:'সময়',min:'মিনিট'}});
/* automatic teacher's remark; a remark typed by the teacher replaces it */
const REMARK=pack({en:{4:'Very good result. You are ready for the new class. Keep practising and try harder problems.',3:'Good effort. You are nearly ready. A little more practice in some topics will make you fully ready.',2:'You can do better. Revise the topics that need more practice regularly and ask your doubts in class.',1:'Do not lose heart. Start from the basic lessons and practise a little every day. I will help you.',up:'You have improved since the last test.',best:'Your best topic',first:'First give attention to'},
 as:{4:'অতি ভাল ফলাফল। তুমি নতুন শ্ৰেণীৰ বাবে প্ৰস্তুত। অভ্যাস চলাই ৰাখা আৰু কঠিন অংকো চেষ্টা কৰা।',3:'ভাল চেষ্টা। তুমি প্ৰায় প্ৰস্তুত। কেইটামান বিষয়ত অলপ বেছি অভ্যাস কৰিলে সম্পূৰ্ণ প্ৰস্তুত হ’বা।',2:'তুমি আৰু ভাল কৰিব পাৰিবা। অধিক অভ্যাসৰ প্ৰয়োজন থকা বিষয়বোৰ নিয়মীয়াকৈ পুনৰ অভ্যাস কৰা আৰু শ্ৰেণীত সন্দেহবোৰ সোধা।',1:'হতাশ নহ’বা। মৌলিক পাঠৰ পৰা আৰম্ভ কৰা আৰু প্ৰতিদিনে অলপ অলপ অভ্যাস কৰা। মই তোমাক সহায় কৰিম।',up:'আগৰ পৰীক্ষাতকৈ তোমাৰ উন্নতি হৈছে।',best:'তোমাৰ আটাইতকৈ ভাল বিষয়',first:'প্ৰথমে গুৰুত্ব দিয়া'}},
 {en:{4:'Excellent. You are fast and accurate. Try bigger numbers now.',3:'Good work. Practise the shortcuts a little every day to become faster.',2:'You can do better. Learn each shortcut well first, and then try to be fast.',1:'Do not lose heart. Learn one shortcut at a time. I will help you.'},
  as:{4:'অতি সুন্দৰ। তোমাৰ গণনা খৰতকীয়া আৰু শুদ্ধ। এতিয়া ডাঙৰ সংখ্যাৰে চেষ্টা কৰা।',3:'ভাল কৰিছা। আৰু খৰতকীয়া হ’বলৈ চমু নিয়মবোৰ প্ৰতিদিনে অলপ অলপ অভ্যাস কৰা।',2:'তুমি আৰু ভাল কৰিব পাৰিবা। প্ৰথমে প্ৰতিটো চমু নিয়ম ভালদৰে শিকা, তাৰ পিছত খৰকৈ কৰিবলৈ চেষ্টা কৰা।',1:'হতাশ নহ’বা। এবাৰত এটাকৈ চমু নিয়ম শিকা। মই তোমাক সহায় কৰিম।'}});
function autoRemark(r,prev,lang){
  const R=REMARK[lang],name=o=>lang==='as'?o.topic.name_as:o.topic.name_en,by=r.topics.slice().sort((a,b)=>b.p-a.p||b.n-a.n),best=by[0],weak=by[by.length-1],stop=lang==='as'?'।':'.';
  return [R[r.level],prev&&r.percent>prev.percent?R.up:'',best&&best.p>=70?`${R.best}: ${name(best)}${/[.।]$/.test(name(best))?'':stop}`:'',weak&&weak.p<70?`${R.first}: ${name(weak)}${/[.।]$/.test(name(weak))?'':stop}`:''].filter(Boolean).join(' ');
}
/* general suggestions: one for the level, three for everyone */
const SUG=pack({en:{4:'Solve higher-order and word problems to grow further.',3:'Give more time to the topics marked Developing or Needs more practice.',2:'Revise the basics of the topics that need more practice before starting new chapters.',1:'Begin with easy examples from your earlier class books, one topic at a time.',
  all:['Practise mathematics for at least 30 minutes every day.','Learn formulas and rules with understanding, and revise them every week.','Write every step, check your answer, and ask your teacher when in doubt.']},
 as:{4:'আৰু আগবাঢ়িবলৈ উচ্চ চিন্তন আৰু বাক্যত দিয়া অংক সমাধান কৰা।',3:'উন্নতিশীল বা অধিক অভ্যাসৰ প্ৰয়োজন বুলি দেখুওৱা বিষয়বোৰত বেছি সময় দিয়া।',2:'নতুন অধ্যায় আৰম্ভ কৰাৰ আগতে অধিক অভ্যাসৰ প্ৰয়োজন থকা বিষয়বোৰৰ মূল কথাখিনি পুনৰ পঢ়া।',1:'আগৰ শ্ৰেণীৰ কিতাপৰ সহজ উদাহৰণেৰে আৰম্ভ কৰা, এবাৰত এটা বিষয়।',
  all:['প্ৰতিদিনে অতি কমেও 30 মিনিট গণিত অভ্যাস কৰা।','সূত্ৰ আৰু নিয়মবোৰ বুজি লোৱা আৰু প্ৰতি সপ্তাহে পুনৰ পঢ়া।','প্ৰতিটো ঢাপ লিখা, উত্তৰটো মিলাই চোৱা আৰু সন্দেহ হ’লে শিক্ষকক সোধা।']}},
 {en:{4:'Try the same shortcuts with bigger numbers.',3:'Time yourself, and try to finish a little faster each week.',2:'Practise one shortcut each day until you can do it without mistakes.',1:'Start with one easy rule, such as multiplying by 11, and learn the next rule after that.',all:['Do 10 quick sums every day with a clock.','First be correct, and then be fast.','Check every answer by its unit digit and its size.']},
  as:{4:'একে চমু নিয়মেৰে ডাঙৰ সংখ্যাৰ অংক চেষ্টা কৰা।',3:'ঘড়ী চাই অভ্যাস কৰা আৰু প্ৰতি সপ্তাহত অলপ কম সময়ত শেষ কৰিবলৈ চেষ্টা কৰা।',2:'ভুল নোহোৱালৈকে প্ৰতিদিনে এটাকৈ চমু নিয়ম অভ্যাস কৰা।',1:'11 ৰে পূৰণ কৰাৰ দৰে এটা সহজ নিয়মেৰে আৰম্ভ কৰা, তাৰ পিছত পিছৰ নিয়মটো শিকা।',all:['ঘড়ী চাই প্ৰতিদিনে 10 টা খৰতকীয়া অংক কৰা।','প্ৰথমে শুদ্ধকৈ কৰা, তাৰ পিছত খৰকৈ কৰা।','এককৰ অংক আৰু আনুমানিক মান চাই প্ৰতিটো উত্তৰ পৰীক্ষা কৰা।']}});
/* problem areas in easy words: what the student finds hard, by topic name */
const HARD={
 'integers, primes, hcf and lcm':['working with + and − numbers, prime numbers, HCF and LCM','যোগ-বিয়োগ চিনযুক্ত সংখ্যা, মৌলিক সংখ্যা, গ.সা.উ. আৰু ল.সা.গু.ৰ অংক কৰাত'],
 'fractions, rational numbers and decimals':['adding, subtracting, multiplying and dividing fractions and decimals','ভগ্নাংশ আৰু দশমিকৰ যোগ, বিয়োগ, পূৰণ আৰু হৰণত'],
 'roots and exponents':['finding squares, cubes and roots, and using powers','বৰ্গ, ঘন, মূল উলিওৱা আৰু ঘাতৰ ব্যৱহাৰত'],
 'percentage, profit and interest':['solving sums on percentage, profit, loss and interest','শতকৰা, লাভ-লোকচান আৰু সুতৰ অংক কৰাত'],
 'algebraic expressions and identities':['working with letters (x, y) and using formulas in algebra','আখৰ (x, y) থকা ৰাশিৰ অংক আৰু বীজগণিতৰ সূত্ৰ প্ৰয়োগ কৰাত'],
 'linear equations in one variable':['finding the value of x in an equation','সমীকৰণৰ পৰা x ৰ মান উলিওৱাত'],
 'coordinates and graphs':['marking points and reading graphs','লেখত বিন্দু বহুওৱা আৰু লেখ পঢ়াত'],
 'lines and angles':['finding angles made by lines','ৰেখাই সৃষ্টি কৰা কোণ উলিওৱাত'],
 'triangles':['using the rules of triangles to find sides and angles','ত্ৰিভুজৰ নিয়ম খটুৱাই বাহু আৰু কোণ উলিওৱাত'],
 'quadrilaterals and circles':['knowing the properties of four-sided shapes and circles','চতুৰ্ভুজ আৰু বৃত্তৰ ধৰ্মবোৰ জনাত'],
 'mensuration: perimeter, area and volume':['finding perimeter, area and volume','পৰিসীমা, কালি আৰু আয়তন উলিওৱাত'],
 'data and probability':['finding the average and simple probability','গড় আৰু সৰল সম্ভাৱিতা উলিওৱাত']};
/* the line beside a problem topic: built-in wording for Class IX, else the "Help Line" from the Excel Topics sheet */
function problemAreas(r,lang,cls){
  const as=lang==='as';
  const list=(min,max)=>r.topics.filter(o=>o.p>=min&&o.p<max).sort((a,b)=>a.p-b.p).map(o=>{
    const t=o.topic,h=cls==='IX'&&HARD[String(t.name_en).trim().toLowerCase()];
    const line=h?h[as?1:0]+(as?' অসুবিধা হৈছে।':'.'):String((as?t.suggestion_as:t.suggestion_en)||'').trim();
    return `<li><b>${E(as&&t.name_as||t.name_en)}</b>${line?' — '+E(line):''}</li>`;}).join('');
  const block=(kind,head,items)=>items?`<div class="pkbox ${kind}"><div class="pkh">${head}</div><ul>${items}</ul></div>`:'';
  const out=block('red',as?'বেছি সহায়ৰ প্ৰয়োজন':'You need more help in',list(0,40))+block('amber',as?'অলপ বেছি অভ্যাসৰ প্ৰয়োজন':'You need a little more practice in',list(40,70));
  return `<div class="pkt">${as?'সমস্যা থকা বিষয়':'Problem areas'}</div>${out||`<div class="pkbox green">${as?'ডাঙৰ কোনো সমস্যা পোৱা হোৱা নাই।':'No big problem was found.'}</div>`}`;
}
const levelOf=p=>p>=80?4:p>=60?3:p>=40?2:1;
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
/* a sub-division (group) always belongs to one class. S.group: '' all, 'c:<class id>' whole class, else sub-division id */
const classList=()=>typeof classes==='undefined'?[]:classes||[];
const inSel=s=>!S.group||(S.group.startsWith('c:')?s.class_id===S.group.slice(2):s.school_group_id===S.group);
const classGroup=s=>[s.className||classList().find(c=>c.id===s.class_id)?.name,(groups||[]).find(g=>g.id===s.school_group_id)?.name].filter(Boolean).join(' – ')||'—';
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const fmtDate=s=>s?new Date(s).toLocaleDateString('en-IN'):'';
const math=t=>typeof qbMathHtml==='function'?qbMathHtml(t):E(t);
const typeset=el=>{try{qbTypeset(el).catch(()=>{})}catch(_){}};
const fail=(e,what)=>{console.error(e);say(/does not exist|schema cache|PGRST20[45]|42703/i.test((e&&(e.message||e.code))||'')?'Run sql/Previous_Knowledge_Test_upgrade_v5.sql once in Supabase → SQL Editor, then refresh.':what+': '+(e.message||e))};
async function fetchAll(q){const out=[];for(let f=0;;f+=1000){const {data,error}=await q().range(f,f+999);if(error)throw error;out.push(...(data||[]));if(!data||data.length<1000)break}return out}
const mine=(t,cols='*')=>sb.from(t).select(cols).eq('teacher_id',teacher.id);

/* ---------- marking ---------- */
function analyse(marked,P=S){
  const t=new Map(P.topics.map(x=>[x.id,{topic:x,ok:0,n:0,wrong:[]}]));let score=0;
  P.qs.forEach((q,i)=>{const o=t.get(q.topic_id),ok=marked[i]===q.answer;if(o){o.n++;if(ok)o.ok++;else o.wrong.push(q.q_no)}if(ok)score++});
  const percent=pct(score,P.qs.length);
  return {score,percent,level:levelOf(percent),topics:[...t.values()].filter(o=>o.n).map(o=>Object.assign(o,{p:pct(o.ok,o.n)}))};
}
const reportRow=(attemptId,a)=>({teacher_id:teacher.id,attempt_id:attemptId,percent:a.percent,level:a.level,
  topic_result:a.topics.map(o=>({code:o.topic.code,ok:o.ok,n:o.n,percent:o.p})),
  suggestions:a.topics.filter(o=>o.p<70).map(o=>({code:o.topic.code,en:o.topic.suggestion_en,as:o.topic.suggestion_as}))});

/* ---------- loading ---------- */
async function loadTest(id){
  S.test=S.tests.find(t=>t.id===id)||null;if(!S.test)return;
  S.topics=await fetchAll(()=>mine('pk_topics').eq('test_id',id).order('code'));
  S.qs=await fetchAll(()=>mine('pk_questions').eq('test_id',id).order('q_no'));
  S.attempts=await fetchAll(()=>mine('pk_attempts').eq('test_id',id).order('id'));
  S.pre=null;const pid=S.test.pre_test_id,pt=pid&&S.tests.find(t=>t.id===pid);
  if(pt)S.pre={test:pt,topics:await fetchAll(()=>mine('pk_topics').eq('test_id',pid).order('code')),
    qs:await fetchAll(()=>mine('pk_questions','id,topic_id,q_no,answer,question_en,question_as,options_en').eq('test_id',pid).order('q_no')),
    attempts:await fetchAll(()=>mine('pk_attempts').eq('test_id',pid).order('id'))};
}
/* latest attempt of each student, optionally one group */
function latest(){
  const m=new Map();S.attempts.forEach(a=>{const o=m.get(a.student_id);if(!o||a.attempt_no>o.attempt_no)m.set(a.student_id,a)});
  return [...m.values()].map(a=>({a,s:S.students.get(a.student_id),r:analyse(a.marked)})).filter(x=>x.s&&inSel(x.s))
    .sort((x,y)=>String(x.s.roll_no||'').localeCompare(String(y.s.roll_no||''),undefined,{numeric:true}));
}
const prevOf=a=>S.attempts.filter(x=>x.student_id===a.student_id&&x.attempt_no<a.attempt_no).sort((x,y)=>y.attempt_no-x.attempt_no)[0];

/* the result to compare with: an earlier attempt of this paper, else the linked pre-test */
function beforeOf(a){
  const p=prevOf(a);if(p)return {r:analyse(p.marked),date:p.uploaded_at,total:S.qs.length,pre:false};
  const q=S.pre&&S.pre.attempts.filter(x=>x.student_id===a.student_id).sort((x,y)=>y.attempt_no-x.attempt_no)[0];
  return q?{r:analyse(q.marked,S.pre),date:q.uploaded_at,total:S.pre.qs.length,pre:true}:null;
}
const topicBefore=(bf,o)=>bf?.r.topics.find(t=>nk(t.topic.name_en)===nk(o.topic.name_en));
const arrow=d=>d>0?`<span style="color:#15803d">▲ ${Math.round(d*10)/10}</span>`:d<0?`<span style="color:#b91c1c">▼ ${Math.round(-d*10)/10}</span>`:'=';
const LV={Easy:0,Medium:1,Hard:2},lvRank=q=>LV[q.level]??1;
/* \\(\\dfrac{1}{2}\\) -> 1/2, for places where MathJax is not used */
const flat=t=>String(t||'').replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g,'$1/$2').replace(/\\[()]/g,'');
/* wrong answers of one student, with the likely mistake behind the option he or she marked */
function wrongOf(x,lang){
  const pos=new Map(orderOf(x.a.set_code||'A').map((q,i)=>[q.id,i+1])),tp=new Map(x.r.topics.map(o=>[o.topic.id,o]));
  return S.qs.map((q,i)=>({q,m:x.a.marked[i],no:pos.get(q.id)||q.q_no,o:tp.get(q.topic_id)})).filter(w=>w.m!==w.q.answer).map(w=>{const k=L.indexOf(w.m);
    w.text=k<0?'':String((lang==='as'&&w.q.mistakes_as?.[k])||w.q.mistakes_en?.[k]||'');return w})
    .sort((a,b)=>(a.o?.p||0)-(b.o?.p||0)||lvRank(a.q)-lvRank(b.q)||a.no-b.no);
}
/* for the report card: at most two from a topic, five in all */
function mistakeBox(x,lang){
  const used={},list=wrongOf(x,lang).filter(w=>w.text&&(used[w.q.topic_id]=(used[w.q.topic_id]||0)+1)<=2).slice(0,5);
  return list.length?`<div class="pkt">${TX[lang].mist}</div><div class="pkbox amber"><ul>${list.map(w=>`<li><b>${TX[lang].qn} ${w.no}, ${E(lang==='as'&&w.o.topic.name_as||w.o.topic.name_en)}:</b> ${E(flat(w.text))}</li>`).join('')}</ul></div>`:'';
}

/* ---------- home of the tab ---------- */
window.pkHub=async function(testId,tab){
  try{
    S.students=new Map((students||[]).map(s=>[s.id,s]));
    S.all=await fetchAll(()=>mine('pk_tests').order('class_level').order('set_name'));S.tests=S.all.filter(t=>secOf(t)===S.sec);
    const id=testId||S.test?.id||S.tests[0]?.id;
    if(S.tests.length)await loadTest(S.tests.some(t=>t.id===id)?id:S.tests[0].id);else S.test=null;
    await draw(tab||(S.tests.length?'reports':'bank'));
  }catch(e){fail(e,'Could not open the Previous-knowledge Test')}
};
window.pkSec=(sec,tab)=>{S.sec=sec;S.test=null;S.pre=null;S.attempts=[];S.qs=[];S.topics=[];B.use='';Object.assign(G,{use:null,pre:'',counts:{},fixed:new Set(),draft:null,note:'',total:isCalc()?10:40,min:isCalc()?10:50});return pkHub(null,tab)};
const attempted=m=>[...m].filter(c=>c!=='-').length;
const accuracy=x=>pct(x.r.score,attempted(x.a.marked));
const testSelect=tab=>`<label>Paper</label><select onchange="pkHub(this.value,'${tab}')">${S.tests.map(x=>`<option value="${x.id}" ${x.id===S.test.id?'selected':''}>Class ${E(x.class_level)} — ${E(x.set_name)} (${x.full_marks} marks)</option>`).join('')}</select>`;
function draw(tab){
  const tabs=[['bank','1. Question bank'],['generate','2. Generate paper'],['upload','3. Upload OMR'],['reports','4. Report cards'],['class','5. Class analysis'],['student','6. Student analysis']];
  const needs=['upload','reports','class','student'].includes(tab);
  $('app').innerHTML=`${header(isCalc()?'⚡ Calculation Skills Test (timed)':'🧠 Previous-knowledge Test')}<div class="card"><div class="tabs" style="margin:0 0 10px">${SECS.map((x,i)=>`<button class="${x===S.sec?'active':'secondary'}" onclick="pkSec('${x}','${tab}')">${i?'⚡ Calculation skills (timed)':'🧠 Previous knowledge'}</button>`).join('')}</div><div class="tabs" style="margin:0">${tabs.map(([k,n])=>`<button class="${k===tab?'active':'secondary'}" onclick="pkTab('${k}')">${n}</button>`).join('')}</div>${needs&&S.test?testSelect(tab):''}</div><div id="pkBody"></div>`;
  if(needs&&!S.test){$('pkBody').innerHTML='<div class="card"><div class="notice">No paper is saved yet. Make one in “2. Generate paper”.</div></div>';return}
  return ({bank:tabBank,generate:tabGenerate,upload:tabUpload,reports:tabReports,class:tabClass,student:tabStudent})[tab]();
}
window.pkTab=draw;
const groupSelect=fn=>{const opt=(v,t)=>`<option value="${v}" ${v===S.group?'selected':''}>${E(t)}</option>`;return `<label>Class / Sub-division</label><select onchange="${fn}(this.value)">${opt('','All classes')}${classList().map(c=>`<optgroup label="${E(c.name)}">${opt('c:'+c.id,c.name+' (whole class)')}${(groups||[]).filter(g=>g.class_id===c.id).map(g=>opt(g.id,c.name+' – '+g.name)).join('')}</optgroup>`).join('')}</select>`};

/* ---------- 1. paper and answer key ---------- */
function tabPaper(){
  if(!$('pkKeyBox'))return;
  const name=new Map(S.topics.map(x=>[x.id,x.name_en]));
  $('pkKeyBox').innerHTML=`<div class="card"><h3 style="margin-top:0">Answer key</h3><p class="small muted">Check each answer before the first upload. A = ক, B = খ, C = গ, D = ঘ.</p><div style="overflow:auto"><table><thead><tr><th>Q</th><th>Question</th><th>Options</th><th>Topic</th><th>Answer</th></tr></thead><tbody>${S.qs.map(q=>`<tr><td>${q.q_no}</td><td>${math(q.question_en)}<br><span class="muted">${math(q.question_as)}</span>${q.image_en?(q.image_en.startsWith('data:')?`<br><img src="${E(q.image_en)}" alt="" style="max-height:70px">`:'<br><span class="tag">Figure in printed paper</span>'):''}</td><td>${L.map((l,i)=>`${l}. ${math(q.options_en[i])}`).join('<br>')}</td><td>${E(name.get(q.topic_id))}</td><td><select id="pkK_${q.id}" style="width:75px">${L.map(l=>`<option ${l===q.answer?'selected':''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div><div class="actions" style="margin-top:10px"><button onclick="pkSaveKey()">💾 Save answer key</button></div></div>`;
  typeset($('pkKeyBox'));
}
window.pkSaveKey=async function(){
  const changed=S.qs.filter(q=>$('pkK_'+q.id).value!==q.answer);if(!changed.length)return say('No answer was changed.');
  if(S.attempts.length&&!confirm(`Change ${changed.length} answer(s)? All saved results of this test will be marked again.`))return;
  try{
    for(const q of changed){const answer=$('pkK_'+q.id).value;const {error}=await sb.from('pk_questions').update({answer}).eq('id',q.id).eq('teacher_id',teacher.id);if(error)throw error;q.answer=answer}
    for(const a of S.attempts){const r=analyse(a.marked);let x=await sb.from('pk_attempts').update({score:r.score}).eq('id',a.id).eq('teacher_id',teacher.id);if(x.error)throw x.error;a.score=r.score;
      x=await sb.from('pk_reports').upsert(reportRow(a.id,r),{onConflict:'attempt_id'});if(x.error)throw x.error}
    say('Answer key saved.');
  }catch(e){fail(e,'Could not save')}
};

/* ---------- 2. upload OMR result ---------- */
function tabUpload(){
  S.rows=[];
  $('pkBody').innerHTML=`<div class="card"><div class="notice"><b>Upload the Excel exported by your OMR software</b>, the same type you use for school papers. Needed columns: <b>Roll No</b> and <b>Q 1 Options … Q ${S.qs.length} Options</b>. Students are matched by Roll No.${S.test.sets?' The file must also have <b>Exam Set</b> (A, B, C or D).':''}</div>
  <div class="grid" style="margin-top:8px"><div>${groupSelect('pkSetGroup')}</div><div><label>Medium of the paper</label><select id="pkMed"><option value="en">English</option><option value="as">Assamese</option></select></div><div><label>Test date</label><input type="date" id="pkDate" value="${today()}"></div><div><label>Which test is this?</label><select id="pkNo" onchange="pkClearPreview()"><option value="1">First test</option><option value="2">Retest 1</option><option value="3">Retest 2</option></select></div></div>
  <p class="small muted">If a student already has a result for the same test, the new upload replaces it. If some students wrote in Assamese and others in English, upload two files.</p>
  <label>OMR Excel</label><input type="file" id="pkFile" accept=".xlsx,.xls,.csv" onchange="pkRead(event)"><div id="pkPrev" style="margin-top:12px"></div></div>`;
}
window.pkSetGroup=g=>{S.group=g;pkClearPreview()};
window.pkClearPreview=()=>{S.rows=[];if($('pkPrev'))$('pkPrev').innerHTML='';if($('pkFile'))$('pkFile').value=''};
window.pkRead=async function(ev){
  const f=ev.target.files?.[0];if(!f)return;S.rows=[];
  try{
    if(!window.XLSX)await skhLib('xlsx');
    const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:false});
    const byRoll=new Map();(students||[]).filter(inSel).forEach(s=>{const r=String(s.roll_no||'').trim();if(r)byRoll.set(r,(byRoll.get(r)||[]).concat(s))});
    const unmatched=[],double=[],repeated=[],keys=new Map(),seen=new Set(),otherSet=[],noSet=[];let cols=0;
    raw.forEach(row=>{
      const H={};Object.keys(row).forEach(k=>H[String(k).trim().toLowerCase().replace(/\s+/g,' ')]=row[k]);
      const roll=String(H['roll no']||H['roll']||H['roll number']||'').trim();if(!roll)return;
      const list=byRoll.get(roll);if(!list){unmatched.push(roll);return}
      if(list.length>1){double.push(roll);return}
      if(seen.has(roll)){repeated.push(roll);return}seen.add(roll);
      let set=String(H['exam set']||H['set']||'').trim().toUpperCase().replace(/^SET\s*/,'');
      if(S.test.sets){if(!S.test.sets[set]){noSet.push(roll);return}}else{if(set&&set!=='A')otherSet.push(roll);set='A'}
      /* the sheet follows the order of its set; answers are saved in Set A order */
      let found=0;const got=Array(S.qs.length).fill('-');
      orderOf(set).forEach((q,i)=>{const v=H[`q ${i+1} options`]??H[`q${i+1} options`];if(v!==undefined)found++;
        const k=String(H[`q ${i+1} key`]??'').trim().toUpperCase();if(k&&k!==q.answer)keys.set(`Set ${set} Q${i+1}`,k);
        const m=String(v??'').trim().toUpperCase();got[q.q_no-1]=m===''||m==='-'?'-':L.includes(m)?m:'*'});
      const marked=got.join('');cols=Math.max(cols,found);S.rows.push({s:list[0],set,marked,r:analyse(marked)});
    });
    if(S.rows.length&&cols<S.qs.length){S.rows=[];$('pkPrev').innerHTML=`<div class="notice">The file has only ${cols} of the ${S.qs.length} “Q n Options” columns. Please check that you chose the correct file.</div>`;return}
    const no=Number($('pkNo').value),old=S.rows.filter(x=>S.attempts.some(a=>a.student_id===x.s.id&&a.attempt_no===no)).length;
    const warn=(t,v)=>v.length?`<div class="notice" style="margin-top:8px"><b>${t}</b> ${E(v.join(', '))}</div>`:'';
    $('pkPrev').innerHTML=`<div class="success"><b>${S.rows.length}</b> student(s) ready.${old?` <b>${old}</b> earlier result(s) will be replaced.`:''}</div>${warn('Roll numbers not found (skipped):',unmatched)}${warn('Same Roll No in more than one class or sub-division (skipped; choose one):',[...new Set(double)])}${warn('Roll No repeated in the file (only the first row is used):',repeated)}${warn('Exam Set is not A (this paper has one set only, please check):',otherSet)}${warn('No valid Exam Set (skipped):',noSet)}${warn('Key in the file differs from the saved key (saved key is used):',[...keys].map(([n,k])=>`${n} (file ${k})`))}
    <div style="overflow:auto;max-height:280px;margin-top:8px"><table><thead><tr><th>Roll</th><th>Name</th><th>Set</th><th>Marks</th><th>%</th><th>Level</th></tr></thead><tbody>${S.rows.map(x=>`<tr><td>${E(x.s.roll_no)}</td><td>${E(x.s.full_name)}</td><td>${x.set}</td><td>${x.r.score}/${S.qs.length}</td><td>${x.r.percent}</td><td>${x.r.level} — ${LEVELS[x.r.level].en}</td></tr>`).join('')}</tbody></table></div>
    <div class="actions" style="margin-top:10px"><button id="pkImp" onclick="pkImport()" ${S.rows.length?'':'disabled'}>✅ Save ${S.rows.length} result(s)</button></div>`;
  }catch(e){console.error(e);$('pkPrev').innerHTML=`<div class="notice">Could not read the file: ${E(e.message||e)}</div>`}
};
window.pkImport=async function(){
  if(!S.rows.length)return;$('pkImp').disabled=true;
  const no=Number($('pkNo').value),medium=$('pkMed').value,date=$('pkDate').value||today();
  try{
    const rows=S.rows.map(x=>({teacher_id:teacher.id,test_id:S.test.id,student_id:x.s.id,attempt_no:no,medium,set_code:x.set,marked:x.marked,score:x.r.score,uploaded_at:date+'T12:00:00+05:30'}));
    let {data,error}=await sb.from('pk_attempts').upsert(rows,{onConflict:'test_id,student_id,attempt_no'}).select('id,student_id');if(error)throw error;
    const ids=new Map(data.map(d=>[d.student_id,d.id]));
    ({error}=await sb.from('pk_reports').upsert(S.rows.map(x=>Object.assign(reportRow(ids.get(x.s.id),x.r),{teacher_remark:null})),{onConflict:'attempt_id'}));if(error)throw error;
    say(`${rows.length} result(s) saved.`);await loadTest(S.test.id);draw('reports');
  }catch(e){fail(e,'Could not save the results');if($('pkImp'))$('pkImp').disabled=false}
};

/* ---------- 3. report cards ---------- */
function tabReports(){
  const list=latest();
  $('pkBody').innerHTML=`<div class="card"><div class="grid"><div>${groupSelect('pkGroupReports')}</div><div><label>Language of report card</label><select id="pkRLang"><option value="">Student's medium</option><option value="en">English</option><option value="as">Assamese</option></select></div></div>
  <div class="actions" style="margin-top:10px"><button onclick="pkPrint()" ${list.length?'':'disabled'}>🖨 Print all report cards (${list.length})</button><button class="secondary" onclick="pkDiscussion()" ${list.length?'':'disabled'}>📽 Discussion PDF</button><button class="secondary" onclick="pkPractice('all')" ${list.length?'':'disabled'}>📝 Practice sheets for all</button></div>${S.pre?`<p class="small muted">Compared with the pre-test “${E(S.pre.test.set_name)}”.</p>`:''}
  <div style="overflow:auto;margin-top:10px"><table><thead><tr><th>Roll</th><th>Name</th><th>Class / Sub-division</th><th>Marks</th>${isCalc()?'<th>Attempted</th><th>Accuracy %</th>':''}<th>Before %</th><th>%</th><th>Level</th><th></th></tr></thead><tbody>${list.map(x=>{const bf=beforeOf(x.a);return `<tr><td>${E(x.s.roll_no)}</td><td>${E(x.s.full_name)}</td><td>${E(classGroup(x.s))}</td><td>${x.r.score}/${S.qs.length}</td>${isCalc()?`<td>${attempted(x.a.marked)}</td><td>${accuracy(x)}</td>`:''}<td>${bf?bf.r.percent:'—'}</td><td>${x.r.percent} ${bf?arrow(x.r.percent-bf.r.percent):''}</td><td style="background:${LEVELS[x.r.level].bg}">${x.r.level} — ${LEVELS[x.r.level].en}</td><td><div class="actions"><button class="secondary" onclick="pkView('${x.a.id}')">View</button><button onclick="pkPrint('${x.a.id}')" title="Print">🖨</button><button onclick="pkImage('${x.a.id}')" title="Image for WhatsApp">📱</button><button class="secondary" onclick="pkPractice('${x.a.id}')" title="Practice sheet">📝</button><button class="danger" onclick="pkDelete('${x.a.id}')">✕</button></div></td></tr>`}).join('')||'<tr><td colspan="8" class="muted">No result yet. Use “3. Upload OMR”.</td></tr>'}</tbody></table></div></div><div id="pkOne"></div>`;
}
window.pkGroupReports=g=>{S.group=g;tabReports()};
function card(x,lang,remark){
  const T=TX[lang],{s,a,r}=x,lv=LEVELS[r.level],bf=beforeOf(a),pr=bf?.r;
  const tn=o=>lang==='as'&&o.topic.name_as||o.topic.name_en;
  const band=v=>v>=70?[T.strong,'green','#16a34a']:v>=40?[T.dev,'amber','#d97706']:[T.weak,'red','#dc2626'];
  const tile=(label,value,extra,bg)=>`<div class="pktile"${bg?` style="background:${bg}"`:''}><div>${label}</div><b>${value}</b>${extra?`<div>${extra}</div>`:''}</div>`;
  return `<div class="pkc">
  <div class="pkhead"><div class="pkbrand">Swarup Sir's Knowledge Hub</div><div>${T.title} · Class ${E(S.test.class_level)}</div></div>
  <div class="pkwho"><div class="pkname">${E(s.full_name)}</div><div class="pkmeta"><span>${T.roll}: <b>${E(s.roll_no)}</b></span><span>${T.group}: <b>${E(classGroup(s))}</b></span>${S.test.sets?`<span>Set <b>${E(a.set_code||'A')}</b></span>`:''}<span>${T.date}: <b>${fmtDate(a.uploaded_at)}</b></span>${isCalc()&&S.test.minutes?`<span>${T.time}: <b>${S.test.minutes} ${T.min}</b></span>`:''}</div></div>
  <div class="pktiles">${tile(T.marks,`${r.score}/${S.qs.length}`)}${tile(T.pc,`${r.percent}%`)}${isCalc()?tile(T.att,`${attempted(a.marked)}/${S.qs.length}`,`${T.acc}: ${accuracy(x)}%`):''}${tile(T.level,`${r.level}`,lv[lang],lv.bg)}</div>
  ${pr?`<div class="pksmall" style="font-size:14px"><b>${bf.pre?T.pre:T.prev}</b> (${fmtDate(bf.date)}): ${pr.score}/${bf.total}, ${pr.percent}% → <b>${r.percent}%</b> ${arrow(r.percent-pr.percent)}</div>`:''}
  <table><thead><tr><th>${T.topic}</th>${pr?`<th class="num">${T.before} %</th>`:''}<th class="num">${T.correct}</th><th class="barcol">%</th><th>${T.result}</th></tr></thead><tbody>${r.topics.map(o=>{const b=band(o.p),o0=topicBefore(bf,o);return `<tr><td>${E(tn(o))}${o.n<4?' *':''}</td>${pr?`<td class="num">${o0?o0.p+' '+arrow(o.p-o0.p):'—'}</td>`:''}<td class="num">${o.ok}/${o.n}</td><td class="barcol"><div class="pkpc">${o.p}</div><div class="pkbar" style="background:linear-gradient(to right,${b[2]} ${o.p}%,#e5e7eb ${o.p}%)"></div></td><td class="res ${b[1]}">${b[0]}</td></tr>`}).join('')}</tbody></table>
  ${r.topics.some(o=>o.n<4)?`<div class="pksmall">* ${T.few}</div>`:''}
  ${problemAreas(r,lang,S.test.class_level)}
  ${mistakeBox(x,lang)}
  <div class="pkt">${T.sug}</div><div class="pkbox blue"><ul>${[SUG[lang][r.level],...SUG[lang].all].map(t=>`<li>${E(t)}</li>`).join('')}</ul></div>
  <div class="pkbox remark"><b>${T.remark}:</b> ${E(remark||autoRemark(r,pr,lang))}</div>
  <div class="pksign"><span>${T.teacher}</span><span>${T.guardian}</span></div></div>`;
}
/* one style for the screen preview, the A4 print and the WhatsApp picture; :not(#_) outranks the dashboard and print rules */
const CARD_CSS=`& {font-size:15px;line-height:1.35;color:#111827;background:#fff;text-align:left}
& *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
& b{font-weight:700}
& .pkhead{background:#123a63;color:#fff;border-radius:10px;padding:9px 14px;text-align:center;font-size:15px;font-weight:700}
& .pkbrand{font-size:23px}
& .pkwho{padding:7px 2px 6px}
& .pkname{font-size:21px;font-weight:700;color:#123a63}
& .pkmeta{display:flex;flex-wrap:wrap;column-gap:18px}
& .pktiles{display:flex;gap:8px;margin-bottom:8px}
& .pktile{flex:1;border:1.5px solid #123a63;border-radius:10px;padding:4px 6px;text-align:center;font-size:13.5px;font-weight:700}
& .pktile>b{display:block;font-size:27px;line-height:1.15;color:#111827}
& table{width:100%;border-collapse:collapse;margin:0}
& th,& td{font-size:14.5px;border:1px solid #9aa5b1;padding:3px 7px;text-align:left;vertical-align:middle;color:#111827}
& th{background:#e3ecf6;font-weight:700}
& .num{text-align:center;white-space:nowrap;width:1%}
& .barcol{width:112px}
& .pkpc{display:inline-block;width:38px;font-weight:700}
& .pkbar{display:inline-block;width:56px;height:9px;vertical-align:middle}
& .res{font-weight:700;width:1%;white-space:nowrap;text-align:center}
& td.green{background:#dcfce7}& td.amber{background:#fef3c7}& td.red{background:#fee2e2}
& .pksmall{font-size:12px;color:#374151;margin:2px 0}
& .pkt{font-size:16.5px;font-weight:700;color:#123a63;margin:8px 0 3px}
& .pkbox{border-radius:8px;padding:4px 10px;margin-bottom:5px;border-left:5px solid #9aa5b1;break-inside:avoid;page-break-inside:avoid}
& .pkbox.red{background:#fef2f2;border-color:#dc2626}& .pkbox.amber{background:#fffbeb;border-color:#d97706}& .pkbox.green{background:#f0fdf4;border-color:#16a34a}
& .pkbox.blue{background:#f0f6fc;border-color:#2563eb}& .pkbox.remark{background:#f8fafc;border-color:#123a63;margin-top:8px}
& .pkh{font-weight:700}
& ul{margin:1px 0;padding-left:19px}& li{margin:0}
& .pksign{display:flex;justify-content:space-between;margin-top:34px;font-weight:700;break-inside:avoid}
& .pksign span{border-top:1px solid #374151;padding:2px 22px 0}`.replace(/&/g,'.pkc:not(#_)');
function cardStyle(){if($('pkCardCss'))return;const st=document.createElement('style');st.id='pkCardCss';st.textContent=CARD_CSS;document.head.appendChild(st)}
const PRINT_CSS='.pkc{break-after:page;page-break-after:always}.pkc:last-child{break-after:auto;page-break-after:auto}@page{size:A4;margin:10mm}';
function offscreen(width,html){cardStyle();const d=document.createElement('div');d.style.cssText=`position:absolute;left:-10000px;top:0;width:${width}px;background:#fff`;d.innerHTML=html;document.body.appendChild(d);return d}
/* shrink a long card (many topics) a little so that it stays on one A4 page */
function fitA4(html){const d=offscreen(680,html),el=d.firstElementChild,h=el.offsetHeight,z=h>1030?Math.max(.76,Math.floor(1020/h*100)/100):1;if(z<1)el.style.zoom=z;const out=d.innerHTML;d.remove();return out}
async function remarks(ids){
  const all=await fetchAll(()=>mine('pk_reports').order('id'));
  return new Map(all.filter(x=>ids.includes(x.attempt_id)).map(x=>[x.attempt_id,x.teacher_remark]));
}
const langFor=a=>$('pkRLang')?.value||a.medium;
/* for the teacher only: every wrong or blank answer of the student */
function wrongTable(x){
  const list=wrongOf(x,'en').sort((a,b)=>a.no-b.no);if(!list.length)return '';
  return `<div class="card"><h3 style="margin-top:0">Wrong and blank answers (for the teacher)</h3><div style="overflow:auto"><table><thead><tr><th>Q</th><th>Question</th><th>Topic / Skill</th><th>Marked</th><th>Answer</th><th>Likely mistake</th><th>Solution</th></tr></thead><tbody>${list.map(w=>`<tr><td>${w.no}</td><td>${math(w.q.question_en||w.q.question_as)}</td><td>${E(w.o?.topic.name_en)}${w.q.skill?`<br><span class="muted">${E(w.q.skill)}${w.q.level?' · '+w.q.level:''}</span>`:''}</td><td>${w.m==='-'?'Blank':w.m==='*'?'Not clear':w.m}</td><td>${w.q.answer}</td><td>${math(w.text)||'—'}</td><td>${math(w.q.solution_en)||'—'}</td></tr>`).join('')}</tbody></table></div></div>`;
}
window.pkView=async function(id){
  try{const x=latest().find(x=>x.a.id===id);if(!x)return;const rm=(await remarks([id])).get(id)||'';
    cardStyle();$('pkOne').innerHTML=`<div class="card"><div style="max-width:680px;overflow:auto">${card(x,langFor(x.a),rm)}</div><label>Teacher's remark</label><textarea id="pkRem" rows="3" placeholder="Leave empty to use the automatic remark, in the language of the report card.">${E(rm)}</textarea><div class="actions" style="margin-top:8px"><button onclick="pkSaveRemark('${id}')">💾 Save remark</button><button class="secondary" onclick="pkPrint('${id}')">🖨 Print / PDF</button><button class="secondary" onclick="pkImage('${id}')">📱 Image for WhatsApp</button><button class="secondary" onclick="pkPractice('${id}')">📝 Practice sheet</button></div></div>${wrongTable(x)}`;typeset($('pkOne'));
    $('pkOne').scrollIntoView({behavior:'smooth'});
  }catch(e){fail(e,'Could not open the report card')}
};
window.pkSaveRemark=async function(id){
  try{const x=latest().find(x=>x.a.id===id);
    const {error}=await sb.from('pk_reports').upsert(Object.assign(reportRow(id,x.r),{teacher_remark:$('pkRem').value.trim()}),{onConflict:'attempt_id'});if(error)throw error;
    say('Remark saved.');pkView(id);
  }catch(e){fail(e,'Could not save the remark')}
};
window.pkPrint=async function(id){
  try{const list=latest().filter(x=>!id||x.a.id===id);if(!list.length)return say('Nothing to print.');
    const rm=await remarks(list.map(x=>x.a.id));
    await qbOpenPrintWindow('Report Cards Class '+S.test.class_level,list.map(x=>fitA4(card(x,langFor(x.a),rm.get(x.a.id)))).join(''),PRINT_CSS);
  }catch(e){fail(e,'Could not print')}
};
window.pkImage=async function(id){
  let box;
  try{const x=latest().find(x=>x.a.id===id);if(!x)return;const rm=(await remarks([id])).get(id);
    if(!window.html2canvas)await loadScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js');
    /* narrower than A4, so the letters look bigger on a phone */
    box=offscreen(560,card(x,langFor(x.a),rm));box.style.padding='14px';await document.fonts.ready;
    const canvas=await window.html2canvas(box,{scale:2,backgroundColor:'#ffffff'});
    const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
    const name=`Report_${x.s.roll_no}_${x.s.full_name}`.replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'_')+'.png';
    const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
    }
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    say('Image saved in Downloads. Attach it in WhatsApp.');
  }catch(e){fail(e,'Could not make the image')}finally{if(box)box.remove()}
};
window.pkDelete=async function(id){
  const x=latest().find(x=>x.a.id===id);if(!x||!confirm(`Delete the latest result of ${x.s.full_name}? This cannot be undone.`))return;
  try{const {error}=await sb.from('pk_attempts').delete().eq('id',id).eq('teacher_id',teacher.id);if(error)throw error;await loadTest(S.test.id);draw('reports')}catch(e){fail(e,'Could not delete')}
};

/* ---------- 4. class analysis ---------- */
function classData(){
  const list=latest(),both=list.map(x=>({x,b:beforeOf(x.a)})).filter(o=>o.b);
  const sumOf=(rs)=>pct(rs.reduce((a,o)=>a+o.ok,0),rs.reduce((a,o)=>a+o.n,0));
  const topics=S.topics.map(t=>{const rs=list.map(x=>x.r.topics.find(o=>o.topic.id===t.id)).filter(Boolean);
    return {t,n:S.qs.filter(q=>q.topic_id===t.id).length,avg:pct(rs.reduce((a,o)=>a+o.ok,0),rs.reduce((a,o)=>a+o.n,0)),help:list.filter(x=>x.r.topics.some(o=>o.topic.id===t.id&&o.p<40)),
      ...(()=>{const ps=both.map(({x,b})=>{const o=x.r.topics.find(o=>o.topic.id===t.id);return [o&&topicBefore(b,o),o]}).filter(p=>p[0]&&p[1]);return ps.length?{b0:sumOf(ps.map(p=>p[0])),b1:sumOf(ps.map(p=>p[1]))}:{}})()}}).sort((a,b)=>a.avg-b.avg);
  const qs=S.qs.map((q,i)=>{const c={};list.forEach(x=>c[x.a.marked[i]]=(c[x.a.marked[i]]||0)+1);const wrong=L.filter(l=>l!==q.answer&&c[l]).sort((a,b)=>c[b]-c[a])[0]||'';
    return {q,p:pct(c[q.answer]||0,list.length),wrong,wn:wrong?c[wrong]:0,blank:c['-']||0}}).sort((a,b)=>a.p-b.p);
  return {list,topics,qs,both};
}
const mistakeText=o=>o.wrong?String(o.q.mistakes_en?.[L.indexOf(o.wrong)]||''):'';
function tabClass(){
  const {list,topics,qs,both}=classData(),avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);const tn=new Map(S.topics.map(t=>[t.id,t.name_en]));
  $('pkBody').innerHTML=`<div class="card">${groupSelect('pkGroupClass')}<p class="small muted">The latest test of each student is counted.</p>${list.length?`<div class="grid">${[4,3,2,1].map(k=>`<div style="background:${LEVELS[k].bg};border-radius:12px;padding:12px"><div class="small">Level ${k} — ${LEVELS[k].en}</div><div class="stat">${list.filter(x=>x.r.level===k).length}</div></div>`).join('')}</div><p><b>${list.length}</b> students · class average <b>${(list.reduce((a,x)=>a+x.r.percent,0)/list.length).toFixed(1)}%</b></p>${isCalc()&&list.length?`<p>Average attempted: <b>${avg(list.map(x=>attempted(x.a.marked)))}</b> of ${S.qs.length} · Average accuracy: <b>${avg(list.map(accuracy))}%</b>${S.test.minutes?` · Time: <b>${S.test.minutes} minutes</b>`:''}<br><span class="small muted">Few attempted but high accuracy: needs speed. Many attempted but low accuracy: needs to learn the rules.</span></p>`:''}${both.length?`<p>Compared with the earlier test (<b>${both.length}</b> student(s) took both): <b>${avg(both.map(o=>o.b.r.percent))}%</b> → <b>${avg(both.map(o=>o.x.r.percent))}%</b></p>`:''}<div class="actions"><button onclick="pkExcel()">⬇ Excel</button></div>`:'<div class="muted">No result yet.</div>'}</div>
  ${list.length?`<div class="card"><h3 style="margin-top:0">Topics, lowest result first</h3><div style="overflow:auto"><table><thead><tr><th>Topic</th><th>Questions</th><th>Class average</th>${both.length?'<th>Before → Now<br><span class="small">(students with both tests)</span></th>':''}<th>Remedial group (below 40%)</th><th></th></tr></thead><tbody>${topics.map(o=>`<tr><td>${E(o.t.name_en)}</td><td>${o.n}${o.n<4?' ⚠':''}</td><td><b>${o.avg}%</b></td>${both.length?`<td>${o.b0===undefined?'—':`${o.b0}% → ${o.b1}% ${arrow(o.b1-o.b0)}`}</td>`:''}<td>${o.help.length?`<b>${o.help.length}:</b> ${E(o.help.map(x=>`${x.s.full_name} (${x.s.roll_no})`).join(', '))}`:'—'}</td><td><button class="secondary" onclick="pkPractice('topic:${o.t.id}')" title="Practice sheet on this topic">📝</button></td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3 style="margin-top:0">10 hardest questions</h3><div style="overflow:auto"><table><thead><tr><th>Q${S.test.sets?' (Set A)':''}</th><th>Question</th><th>Topic</th><th>% correct</th><th>Answer</th><th>Most chosen wrong option</th><th>Blank</th></tr></thead><tbody>${qs.slice(0,10).map(o=>`<tr><td>${o.q.q_no}</td><td>${math(o.q.question_en)}</td><td>${E(tn.get(o.q.topic_id))}</td><td><b>${o.p}%</b></td><td>${o.q.answer}</td><td>${o.wrong?`${o.wrong} (${o.wn})${mistakeText(o)?'<br><span class="muted">'+math(mistakeText(o))+'</span>':''}`:'—'}</td><td>${o.blank}</td></tr>`).join('')}</tbody></table></div></div>`:''}`;
  typeset($('pkBody'));
}
window.pkGroupClass=g=>{S.group=g;tabClass()};
window.pkExcel=async function(){
  try{if(!window.XLSX)await skhLib('xlsx');const {list,topics,qs}=classData(),wb=XLSX.utils.book_new(),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(r),n);
    const order=S.topics;
    add('Students',[['Roll No','Name','Class / Sub-division','Marks','Out of',...(isCalc()?['Attempted','Accuracy %']:[]),'Before %','%','Level',...order.map(t=>t.name_en+' %')],...list.map(x=>[x.s.roll_no,x.s.full_name,classGroup(x.s),x.r.score,S.qs.length,...(isCalc()?[attempted(x.a.marked),accuracy(x)]:[]),beforeOf(x.a)?.r.percent??'',x.r.percent,x.r.level,...order.map(t=>x.r.topics.find(o=>o.topic.id===t.id)?.p??'')])]);
    add('Topics',[['Topic','Questions','Class average %','Before % (both tests)','Now % (both tests)','Students below 40%'],...topics.map(o=>[o.t.name_en,o.n,o.avg,o.b0??'',o.b1??'',o.help.map(x=>x.s.full_name).join(', ')])]);
    add('Questions',[['Q No','% correct','Answer','Most chosen wrong','Likely mistake','Blank'],...qs.slice().sort((a,b)=>a.q.q_no-b.q.q_no).map(o=>[o.q.q_no,o.p,o.q.answer,o.wrong,flat(mistakeText(o)),o.blank])]);
    XLSX.writeFile(wb,'PK_Test_Class_'+S.test.class_level+'_Analysis.xlsx');
  }catch(e){fail(e,'Could not make the Excel')}
};
/* ---------- question bank ---------- */
const MAXQ=75;
const clean=v=>String(v??'').trim();
const tex=v=>clean(v).replace(/\$([^$]+)\$/g,'\\($1\\)');
const nk=v=>clean(v).toLowerCase().replace(/\s+/g,' ');
const qKey=q=>nk(q.question_en||q.question_as)+'|'+(q.options_en||[]).map(nk).join('|');
const bankKey=q=>q.class_level+'|'+qKey(q)+'|'+(q.image_en||'');
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const HEAD=['Class','Part','Topic','Question English','Question Assamese','Option A English','Option A Assamese','Option B English','Option B Assamese','Option C English','Option C Assamese','Option D English','Option D Assamese','Correct Answer','Image File English','Image File Assamese','Question ID','Use In','Level','Skill','Solution English','Solution Assamese',...L.flatMap(l=>[`Mistake ${l} English`,`Mistake ${l} Assamese`]),'Test Type'],BANKID='Bank ID';
const THEAD=['Class','Part','Part Assamese','Topic','Topic Assamese','Needed For Chapter','Help Line English','Help Line Assamese'];
const B={rows:[],topics:[],cls:'',use:'',up:null};
/* one class at a time and without pictures; a picture is fetched only when it is needed */
const BCOL='id,class_level,part,topic,question_en,question_as,options_en,options_as,answer,question_id,use_in,level,skill,solution_en,solution_as,mistakes_en,mistakes_as,has_image,section';
const bankRows=cls=>fetchAll(()=>mine('pk_bank',BCOL).eq('class_level',cls).order('id'));
async function loadTopics(){B.topics=await fetchAll(()=>mine('pk_bank_topics').order('sort').order('id'))}
async function loadBank(cls){await loadTopics();const cl=bankClasses();if(!cl.includes(cls))cls=cl[0]||'';B.rows=cls?(await bankRows(cls)).filter(r=>secOf(r)===S.sec):[];return cls}
async function pics(rows){
  const need=rows.filter(r=>r.has_image&&r.image_en===undefined);
  for(let i=0;i<need.length;i+=20){const part=need.slice(i,i+20),{data,error}=await mine('pk_bank','id,image_en,image_as').in('id',part.map(r=>r.id));if(error)throw error;
    const m=new Map((data||[]).map(d=>[d.id,d]));part.forEach(r=>{const d=m.get(r.id);r.image_en=d?.image_en||null;r.image_as=d?.image_as||null})}
}
const bankClasses=()=>[...new Set(B.topics.map(r=>r.class_level))].sort();
const topicOf=(cls,name,part)=>{const l=B.topics.filter(t=>t.class_level===cls&&nk(t.name_en)===nk(name));return l.find(t=>nk(t.part)===nk(part))||l[0]};
const partAs=(cls,part)=>B.topics.find(t=>t.class_level===cls&&nk(t.part)===nk(part)&&t.part_as)?.part_as||'';

/* questions of the chosen Use, topic by topic and in the order of Question ID */
const shownRows=()=>{const at=r=>topicOf(r.class_level,r.topic,r.part)?.sort??1e9;return B.rows.filter(r=>!B.use||(B.use==='none'?!r.use_in:r.use_in===B.use)).sort((a,b)=>at(a)-at(b)||nk(a.question_id||'~').localeCompare(nk(b.question_id||'~'),undefined,{numeric:true}))};
window.pkFind=function(v){const k=nk(v);let n=0;document.querySelectorAll('#pkList tr').forEach(tr=>{const ok=!k||nk(tr.dataset.f).includes(k);tr.style.display=ok?'':'none';if(ok)n++});$('pkFn').textContent=k?`${n} found`:''};
async function tabBank(){
  try{B.cls=await loadBank(B.cls)}catch(e){return fail(e,'Could not load the question bank')}
  B.up=null;const cl=bankClasses(),all=B.rows,n=u=>all.filter(r=>(r.use_in||'')===u).length;
  const rows=shownRows(),parts=partsOf(B.cls);
  const opt=(v,t)=>`<option value="${v}" ${v===B.use?'selected':''}>${t}</option>`;
  $('pkBody').innerHTML=`<div class="card"><h3 style="margin-top:0">Upload questions</h3><p class="small muted">One question in each row. Picture names in the Excel must be the same as the files in the images zip. A question that is already saved is updated, not added again. A question without a saved copy is added as new.</p>
  <div class="actions"><button class="secondary" onclick="pkTemplate()">⬇ Excel template</button></div>
  <label>New or changed pictures (one .zip, or select many pictures). Not needed for pictures that are already saved.</label><input type="file" id="pkBi" accept=".zip,image/*" multiple onchange="pkBankCheck()"><label>Questions (Excel)</label><input type="file" id="pkBx" accept=".xlsx,.xls,.zip" onchange="pkBankCheck()"><div id="pkBp" style="margin-top:10px"></div></div>
  <div class="card"><h3 style="margin-top:0">Saved questions</h3>${cl.length?`<div class="grid"><div><label>Class</label><select onchange="pkBankClass(this.value)">${cl.map(c=>`<option ${c===B.cls?'selected':''}>${E(c)}</option>`).join('')}</select></div><div><label>Use</label><select onchange="pkBankUse(this.value)">${opt('','All')}${USES.map(u=>opt(u,`${u} (${n(u)})`)).join('')}${n('')?opt('none',`Not marked (${n('')})`):''}</select></div></div>
  <p><b>${all.length}</b> questions — ${parts.map(p=>`${E(p.part)}: ${p.rows.length}`).join(' · ')}</p>
  ${rows.length?`<div class="success" style="margin-bottom:10px"><b>Edit in Excel:</b> download, change or add rows, save, and upload the Excel above.<div class="actions" style="margin-top:6px"><button id="pkDz" onclick="pkBankDownload(true)">⬇ Download ${rows.length} questions with pictures (.zip)</button><button class="secondary" onclick="pkBankDownload(false)">⬇ Excel only</button><span id="pkDm" class="small"></span></div></div>
  <div class="notice" style="margin-bottom:10px"><b>Check and correct the questions:</b> every question with its options, correct answer, topic, skill, use and level.<div class="actions" style="margin-top:6px"><button onclick="pkCheck('word')">⬇ Correction copy (Word)</button><button class="secondary" onclick="pkCheck('pdf')">🖨 Checking copy (PDF)</button></div>
  <label style="margin-top:8px">Corrected Word file: type your corrections in the Word copy, save it, and upload it here</label><input type="file" id="pkWf" accept=".docx" onchange="pkWordRead(this)"><div id="pkWm" class="small"></div></div>
  <div class="actions" style="align-items:center;margin-bottom:8px"><input placeholder="Find by Question ID or words, for example VIII-PA-18" style="max-width:420px" oninput="pkFind(this.value)"><span id="pkFn" class="small"></span></div>`:''}
  <div style="overflow:auto;max-height:420px"><table><thead><tr><th>ID</th><th>Question</th><th>Part / Topic</th><th>Use / Level</th><th>Answer</th><th></th></tr></thead><tbody id="pkList">${rows.map(q=>`<tr data-f="${E([q.question_id,q.question_en,q.question_as,q.topic,q.skill].join(' '))}"><td>${E(q.question_id||'—')}</td><td>${math(q.question_en||q.question_as)}${q.has_image?`<br><span id="pkPic_${q.id}"><button class="secondary" onclick="pkPic('${q.id}')">🖼 Show figure</button></span>`:''}</td><td>${E(q.part)}<br><span class="muted">${E(q.topic)}${q.skill?' · '+E(q.skill):''}</span></td><td>${E(q.use_in||'—')}<br><span class="muted">${E(q.level||'')}</span></td><td>${q.answer}</td><td style="white-space:nowrap"><button class="secondary" title="Edit" onclick="pkEdit('${q.id}')">✎</button> <button class="danger" title="Delete" onclick="pkBankDelete('${q.id}')">✕</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="muted">No question yet.</div>'}</div>`;
  typeset($('pkBody'));
}
const USES=['Pre-test','Post-test','Practice','Remedial'];
window.pkBankClass=c=>{B.cls=c;B.use='';tabBank()};
window.pkBankUse=u=>{B.use=u;tabBank()};
window.pkPic=async function(id){
  try{const q=B.rows.find(r=>r.id===id);await pics([q]);const src=q.image_en||q.image_as;if(src&&$('pkPic_'+id))$('pkPic_'+id).innerHTML=`<img src="${E(src)}" alt="" style="max-height:110px">`}catch(e){fail(e,'Could not load the figure')}
};
window.pkBankDelete=async function(id){
  if(!confirm('Delete this question from the bank? Saved papers are not changed.'))return;
  try{const {error}=await sb.from('pk_bank').delete().eq('id',id).eq('teacher_id',teacher.id);if(error)throw error;tabBank()}catch(e){fail(e,'Could not delete')}
};
window.pkTemplate=async function(){
  if(!window.XLSX)await skhLib('xlsx');const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([HEAD,['IX','A. Numbers and arithmetic','Roots and exponents','$\\sqrt{196}=$','$\\sqrt{196}=$','12','12','13','13','14','14','16','16','C','','','IX-RE-01','Pre-test','Easy','Square root','$14\\times14=196$','$14\\times14=196$','Took the root of 144','','Took the root of 169','','','','Took the root of 256','']]),'Questions');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([THEAD,['IX','A. Numbers and arithmetic','ক-শাখা: সংখ্যা আৰু পাটীগণিত','Roots and exponents','মূল আৰু ঘাত','Number Systems','Finding squares, cubes and roots.','২০ লৈকে বৰ্গ আৰু ঘন মনত ৰাখা।']]),'Topics');
  XLSX.writeFile(wb,'PK_Question_Template.xlsx');
};
/* ---------- checking copy: every question with its answer, for the teacher to check ---------- */
window.pkCheck=function(mode='pdf'){const word=mode==='word';
  $('pkDiscDlg')?.remove();const rows=shownRows(),d=document.createElement('div'),tops=[...new Map(rows.map(r=>[nk(r.part)+'|'+nk(r.topic),r])).entries()];
  d.id='pkDiscDlg';d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  const tick=(id,l)=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="${id}" type="checkbox" style="width:auto" checked> ${l}</label>`;
  d.innerHTML=`<div class="card" style="max-width:520px;width:100%;margin:0;max-height:92vh;overflow:auto"><h2 style="margin-top:0">${word?'⬇ Correction copy (Word)':'🖨 Checking copy (PDF)'}</h2><p class="small muted" style="margin-top:0">${S.sec}, Class ${E(B.cls)}, Use: ${B.use==='none'?'Not marked':B.use||'All'} (${rows.length} questions). For the teacher only: it shows the answers.</p>
  <label>Topic</label><select id="ckT"><option value="">All topics (${rows.length})</option>${tops.map(([k,r])=>`<option value="${E(k)}">${E(r.topic)} (${rows.filter(x=>nk(x.part)+'|'+nk(x.topic)===k).length})</option>`).join('')}</select>
  <label>Language</label><select id="ckL"><option value="both">English and Assamese, side by side</option><option value="en">English</option><option value="as">Assamese</option></select>
  <div style="margin-top:6px">${tick('ckS','Show the solution')}${tick('ckM','Show the likely mistake beside each wrong option')}${word?'':tick('ckN','Give a line for notes')}</div>
  <div class="actions" style="margin-top:14px"><button id="ckGo" onclick="pkCheckGo('${mode}')">${word?'⬇ Download Word file':'🖨 Print / PDF'}</button><button class="secondary" onclick="document.getElementById('pkDiscDlg').remove()">Cancel</button></div><div id="ckMsg" class="small"></div></div>`;
  document.body.appendChild(d);
};
const CK_CSS='#qbPrintStage{font-size:12.5px;line-height:1.38;color:#111}#qbPrintStage *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}#qbPrintStage h1{font-size:21px;margin:0;text-align:center}#qbPrintStage .cks{text-align:center;margin:2px 0 10px}#qbPrintStage .ckt{width:100%;border-collapse:collapse;margin:8px 0}#qbPrintStage .ckt th,#qbPrintStage .ckt td{border:1px solid #94a3b8;padding:3px 7px;text-align:left}#qbPrintStage .ckt th{background:#e2e8f0}#qbPrintStage .ckt .n{text-align:right}#qbPrintStage .ckh{font-size:16px;font-weight:700;color:#fff;background:#123a63;padding:5px 10px;border-radius:6px;margin:14px 0 8px;break-after:avoid;page-break-after:avoid}#qbPrintStage .ckh.np{break-before:page;page-break-before:always;margin-top:0}#qbPrintStage .ckq{border:1px solid #94a3b8;border-radius:6px;margin:0 0 9px;break-inside:avoid;page-break-inside:avoid;overflow:hidden}#qbPrintStage .ckb{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:baseline;background:#eaf1f8;border-bottom:1px solid #94a3b8;padding:4px 9px}#qbPrintStage .ckb .id{font-size:14px;font-weight:700}#qbPrintStage .ckb .an{margin-left:auto;font-weight:700;color:#166534}#qbPrintStage .ckg{display:grid;gap:0}#qbPrintStage .ckg.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}#qbPrintStage .ckg>div{padding:6px 9px}#qbPrintStage .ckg.two>div+div{border-left:1px solid #cbd5e1}#qbPrintStage .cko{padding:1px 5px;border-radius:4px}#qbPrintStage .cko.ok{background:#dcfce7;font-weight:700}#qbPrintStage .cko i{font-style:normal;color:#92400e;font-size:11px;font-weight:400}#qbPrintStage .ckx{margin-top:4px;padding-top:3px;border-top:1px dashed #cbd5e1}#qbPrintStage .ckn{border-top:1px solid #cbd5e1;padding:5px 9px 7px;display:flex;gap:14px}#qbPrintStage .ckn span:last-child{flex:1;border-bottom:1px solid #64748b}#qbPrintStage .ckq img{max-width:75%;max-height:3.4cm;display:block;margin:4px 0}@page{size:A4;margin:11mm}';
function checkHtml(rows,o){
  const langs=o.lang==='both'?['en','as']:[o.lang],tops=new Map();rows.forEach(r=>{const k=nk(r.part)+'|'+nk(r.topic);if(!tops.has(k))tops.set(k,[]);tops.get(k).push(r)});
  const side=(q,g)=>{const x=g==='as',text=x?q.question_as:q.question_en,op=x?q.options_as:q.options_en,mi=(x?q.mistakes_as:q.mistakes_en)||[],so=x?q.solution_as:q.solution_en,img=x?(q.image_as||q.image_en):(q.image_en||q.image_as),lt=x?PP.as.o:L;
    if(!clean(text))return `<div><i>${x?'No Assamese question':'No English question'}</i></div>`;
    return `<div><b>${math(text)}</b>${img&&/^(data:|https?:)/.test(img)?`<img src="${E(img)}" alt="">`:''}${L.map((l,i)=>`<div class="cko${l===q.answer?' ok':''}">(${lt[i]}) ${math(op?.[i]||'—')}${l===q.answer?' ✓':o.mis&&clean(mi[i])?` <i>— ${math(mi[i])}</i>`:''}</div>`).join('')}${o.sol?`<div class="ckx"><b>${x?'সমাধান':'Solution'}:</b> ${clean(so)?math(so):'—'}</div>`:''}</div>`};
  const n=(l,f,v)=>l.filter(q=>(q[f]||'')===v).length,uses=[...USES,...(n(rows,'use_in','')?['']:[])],lv=Object.keys(LV);
  const line=(name,l,b)=>`<tr${b?' style="font-weight:700"':''}><td>${name}</td>${uses.map(u=>`<td class="n">${n(l,'use_in',u)}</td>`).join('')}${lv.map(v=>`<td class="n">${n(l,'level',v)}</td>`).join('')}<td class="n"><b>${l.length}</b></td></tr>`;
  let no=0;return `<h1>Swarup Sir's Knowledge Hub</h1><div class="cks"><b>${S.sec==='Calculation skills'?'Calculation Skills':'Previous-knowledge Test'} — Checking copy of the question bank</b><br>Class ${E(B.cls)} · ${rows.length} questions · ${fmtDate(new Date().toISOString())} · For the teacher only</div>
  <table class="ckt"><thead><tr><th>Topic</th>${uses.map(u=>`<th class="n">${u||'Not marked'}</th>`).join('')}${lv.map(v=>`<th class="n">${v}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${[...tops.values()].map(l=>line(E(l[0].topic),l)).join('')}${tops.size>1?line('Total',rows,true):''}</tbody></table>
  <div>The correct option is green with ✓.${o.mis?' The words after a wrong option show the likely mistake behind it.':''} Note the <b>Question ID</b> (for example ${E(rows[0].question_id||'VIII-WN-01')}) of a question that needs a change.</div>
  ${[...tops.values()].map((l,ti)=>`<h2 class="ckh${ti?' np':''}">${E(l[0].topic)}${partTopicAs(l[0])} <span style="font-weight:400;font-size:12.5px">— ${E(l[0].part)}, ${l.length} questions</span></h2>${l.map(q=>{no++;return `<div class="ckq"><div class="ckb"><span>${no}.</span><span class="id">${E(q.question_id||'No ID')}</span><span>${E(q.skill||q.topic)}</span><span><b>${E(q.use_in||'Not marked')}</b></span><span>${E(q.level||'No level')}</span><span class="an">Answer: ${E(q.answer)}</span></div><div class="ckg${langs.length>1?' two':''}">${langs.map(g=>side(q,g)).join('')}</div>${o.note?'<div class="ckn"><span>☐ Correct</span><span>☐ Change:</span><span></span></div>':''}</div>`}).join('')}`).join('')}`;
}
const partTopicAs=q=>{const a=topicOf(q.class_level,q.topic,q.part)?.name_as;return a&&a!==q.topic?' · '+E(a):''};
window.pkCheckGo=async function(mode='pdf'){
  const o={lang:$('ckL').value,sol:$('ckS').checked,mis:$('ckM').checked,note:!!$('ckN')?.checked},t=$('ckT').value,msg=m=>{if($('ckMsg'))$('ckMsg').textContent=m};$('ckGo').disabled=true;
  try{
    const rows=shownRows().filter(r=>!t||nk(r.part)+'|'+nk(r.topic)===t),p=rows.filter(r=>r.has_image);if(!rows.length){msg('No question to print.');return}
    for(let i=0;i<p.length;i+=20){msg(`Getting pictures ${Math.min(i+20,p.length)} of ${p.length}…`);await pics(p.slice(i,i+20))}
    msg('Making the pages… A large file can take a minute.');await new Promise(r=>setTimeout(r,50));
    if(mode==='word'){await zipLib();const blob=await wordFile(rows,o),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${isCalc()?'Calculation_Skills':'PK'}_Class_${B.cls}${B.use?'_'+(B.use==='none'?'Not_marked':B.use):''}${t?'_'+rows[0].topic:''}_Correction_Copy.docx`.replace(/[^A-Za-z0-9_.-]+/g,'_');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);$('pkDiscDlg').remove();say(`Word file made with ${rows.length} questions.`);return}
    const html=checkHtml(rows,o);$('pkDiscDlg').remove();
    await qbOpenPrintWindow(`${isCalc()?'Calculation Skills':'PK'} Class ${B.cls} Checking copy${t?' '+rows[0].topic:''}`,html,CK_CSS);
  }catch(e){fail(e,'Could not make the checking copy')}finally{if($('ckGo'))$('ckGo').disabled=false}
};

/* ---------- correction copy in MS Word: download, type the corrections, upload it again ---------- */
const xe=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* LaTeX used in the questions <-> Word equations. What is not known stays as $…$ text. */
const MSYM={times:'×',div:'÷',cdot:'·',pm:'±',le:'≤',leq:'≤',ge:'≥',geq:'≥',ne:'≠',neq:'≠',approx:'≈',pi:'π',theta:'θ',alpha:'α',beta:'β',gamma:'γ',angle:'∠',triangle:'△',circ:'°',degree:'°',parallel:'∥',perp:'⊥',therefore:'∴',because:'∵',rightarrow:'→',to:'→',infty:'∞',ldots:'…',dots:'…',cdots:'⋯','%':'%','{':'{','}':'}',',':' ',';':' ','!':'',' ':' ',quad:'  '},MBACK=Object.fromEntries(Object.entries(MSYM).filter(([k,v])=>/^[a-z]+$/.test(k)&&v.trim()&&!/^(leq|geq|neq|degree|to|dots)$/.test(k)).map(([k,v])=>[v,'\\'+k+' ']));
function texOmml(src){
  let i=0;const s=src,run=t=>`<m:r><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${xe(t)}</m:t></m:r>`;
  const arg=()=>{while(s[i]===' ')i++;if(s[i]==='{'){i++;const r=seq('}');i++;return r}return atom()};
  const atom=()=>{const c=s[i];if(c==='{')return arg();if(c==='\\'){const m=/^\\([a-zA-Z]+|.)\s*/.exec(s.slice(i));if(!m)throw 0;i+=m[0].length;const n=m[1];
      if(/^[dt]?frac$/.test(n)){const a=arg(),b=arg();return `<m:f><m:num>${a}</m:num><m:den>${b}</m:den></m:f>`}
      if(n==='sqrt'){let d='';if(s[i]==='['){i++;d=seq(']');i++}return `<m:rad>${d?'':'<m:radPr><m:degHide m:val="1"/></m:radPr>'}<m:deg>${d}</m:deg><m:e>${arg()}</m:e></m:rad>`}
      if(/^(text|mathrm|mathbf)$/.test(n)){const m2=/^\{([^{}]*)\}/.exec(s.slice(i));if(!m2)throw 0;i+=m2[0].length;return run(m2[1])}
      if(n==='left'||n==='right'){const c2=s[i++];return c2==='.'?'':run(c2)}
      if(n in MSYM)return MSYM[n]?run(MSYM[n]):'';throw 0}
    if(c==='}'||c===undefined)throw 0;const m=/^(\d[\d.,]*\d|.)/s.exec(s.slice(i));i+=m[0].length;return run(m[0])};
  const seq=end=>{let o='';while(i<s.length&&s[i]!==end){let a=atom(),up='',dn='';while(s[i]==='^'||s[i]==='_'){const c=s[i++];if(c==='^')up=arg();else dn=arg()}
      if(up&&dn)a=`<m:sSubSup><m:e>${a}</m:e><m:sub>${dn}</m:sub><m:sup>${up}</m:sup></m:sSubSup>`;else if(up)a=`<m:sSup><m:e>${a}</m:e><m:sup>${up}</m:sup></m:sSup>`;else if(dn)a=`<m:sSub><m:e>${a}</m:e><m:sub>${dn}</m:sub></m:sSub>`;o+=a}
    if(end&&s[i]!==end)throw 0;return o};
  try{return `<m:oMath>${seq('')}</m:oMath>`}catch(_){return null}
}
const kid=(e,n)=>[...e.children].find(c=>c.localName===n),kids=(e,n)=>[...e.children].filter(c=>c.localName===n);
function ommlTex(e){
  if(!e)return '';const all=x=>x?[...x.children].map(ommlTex).join(''):'',b=x=>{const t=all(x);return /^([a-zA-Z]|\d[\d.,]*)$/.test(t.trim())?t.trim():`{${t}}`};
  switch(e.localName){
    case 't':return [...e.textContent].map(c=>MBACK[c]||c).join('');
    case 'r':return kids(e,'t').map(ommlTex).join('');
    case 'f':return `\\dfrac{${all(kid(e,'num')).trim()}}{${all(kid(e,'den')).trim()}}`;
    case 'sSup':return `${b(kid(e,'e'))}^{${all(kid(e,'sup')).trim()}}`;
    case 'sSub':return `${b(kid(e,'e'))}_{${all(kid(e,'sub')).trim()}}`;
    case 'sSubSup':return `${b(kid(e,'e'))}_{${all(kid(e,'sub')).trim()}}^{${all(kid(e,'sup')).trim()}}`;
    case 'rad':{const d=all(kid(e,'deg')).trim();return `\\sqrt${d?`[${d}]`:''}{${all(kid(e,'e')).trim()}}`}
    case 'd':return `(${all(kid(e,'e'))})`;
    default:return /Pr$/.test(e.localName)?'':all(e)}
}
const WPR=(o={})=>`<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Nirmala UI"/>${o.b?'<w:b/><w:bCs/>':''}${o.c?`<w:color w:val="${o.c}"/>`:''}<w:sz w:val="${o.s||22}"/><w:szCs w:val="${o.s||22}"/><w:lang w:val="en-IN" w:bidi="as-IN"/></w:rPr>`;
const wt=(t,o)=>t===''||t==null?'':`<w:r>${WPR(o)}<w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
const wrun=(t,o)=>untex(t).split(/\$([^$]+)\$/).map((p,i)=>i%2?(texOmml(p)??wt('$'+p+'$',o)):wt(p,o)).join('');
const wpar=(x,o={})=>`<w:p><w:pPr>${o.keep===0?'':'<w:keepNext/>'}${o.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>`:''}<w:spacing w:before="${o.b||0}" w:after="${o.a??40}"${o.thin?' w:line="160" w:lineRule="exact"':''}/></w:pPr>${x}</w:p>`;
const wcell=(x,w,span,fill)=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span>1?`<w:gridSpan w:val="${span}"/>`:''}${fill?`<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`:''}</w:tcPr>${x}</w:tc>`,wrow=x=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${x}</w:tr>`;
const wtable=(rows,cols)=>`<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a,b)=>a+b)}" w:type="dxa"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(s=>`<w:${s} w:val="single" w:sz="6" w:space="0" w:color="8FA3B8"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="110" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="110" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(c=>`<w:gridCol w:w="${c}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
const WHINT={en:'Type the English correction here',as:'অসমীয়া শুদ্ধৰূপ ইয়াত লিখক'},WREMOVE='Remove this question';
const wkey=q=>q.question_id&&q.question_id.length<=36&&!q.question_id.includes('|')?q.question_id:q.id;
/* short mark of the saved text, to see later whether the question was changed in the bank after the Word file was made */
const wmark=q=>{let h=2166136261;for(const c of JSON.stringify([q.question_en,q.question_as,q.options_en,q.options_as,q.answer,q.solution_en,q.solution_as].map(v=>v||''))){h=Math.imul(h^c.codePointAt(0),16777619)}return (h>>>0).toString(36)};
const wside=(q,g,o,pic='')=>{const x=g==='as',lt=x?PP.as.o:L,op=(x?q.options_as:q.options_en)||[],mi=(x?q.mistakes_as:q.mistakes_en)||[],so=x?q.solution_as:q.solution_en;
  return wpar(wrun(x?q.question_as:q.question_en,{b:1}),{a:60})+(pic?wpar(pic):'')+L.map((l,i)=>{const ok=l===q.answer;return wpar(wt(`(${lt[i]}) `,{b:ok})+wrun(op[i],{b:ok})+(ok?wt('  ✓',{b:1,c:'166534'}):o.mis&&clean(mi[i])?wt('  — ',{s:18,c:'92400E'})+wrun(mi[i],{s:18,c:'92400E'}):''),{fill:ok?'DCFCE7':'',a:20})}).join('')+(o.sol?wpar(wt((x?'সমাধান':'Solution')+': ',{b:1,s:20})+wrun(so,{s:20}),{b:60}):'')};
async function wordFile(rows,o){
  const W=9746,langs=o.lang==='both'?['en','as']:[o.lang],cols=langs.length>1?[W/2,W/2]:[W],media=new Map(),files=[];let n=1000;const nid=()=>++n;
  const pic=async src=>{if(!src)return '';if(!media.has(src)){let m=null;try{const ex=/^data:image\/(png|jpe?g)/i.exec(src),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=src});if(ex){const k=files.length+1,name=`image${k}.${/png/i.test(ex[1])?'png':'jpg'}`;files.push([name,Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))]);const s=Math.min(6.6/im.width,3.6/im.height)*360000;m={rid:'rIdP'+k,cx:Math.round(im.width*s),cy:Math.round(im.height*s)}}}catch(_){}media.set(src,m)}
    const m=media.get(src);if(!m)return wt('[Figure: see it on the website]',{c:'B91C1C'});const i=nid();
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${m.cx}" cy="${m.cy}"/><wp:docPr id="${i}" name="Figure ${i}" descr="Figure of the question"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i}" name="fig"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${m.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${m.cx}" cy="${m.cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`};
  const drop=(tag,name,list)=>`<w:sdt><w:sdtPr>${WPR({b:1,c:'9A3412'})}<w:alias w:val="${name}"/><w:tag w:val="${xe(tag)}"/><w:id w:val="${nid()}"/><w:dropDownList>${list.map(i=>`<w:listItem w:displayText="${i}" w:value="${i}"/>`).join('')}</w:dropDownList></w:sdtPr><w:sdtContent>${wt(list[0],{b:1,c:'9A3412'})}</w:sdtContent></w:sdt>`;
  const box=(key,g)=>`<w:sdt><w:sdtPr><w:alias w:val="Correction"/><w:tag w:val="${xe(key)}|${g}"/><w:id w:val="${nid()}"/><w:showingPlcHdr/></w:sdtPr><w:sdtContent>${wpar(wt(WHINT[g],{c:'777777'}),{keep:0,b:30,a:160})}</w:sdtContent></w:sdt>`;
  const tops=[...new Map(rows.map(r=>[nk(r.part)+'|'+nk(r.topic),r])).entries()],title=`${isCalc()?'Calculation Skills':'Previous-knowledge Test'}: Correction copy`,H=(t,a='')=>`<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:pageBreakBefore/></w:pPr>${a}<w:r><w:t xml:space="preserve">${xe(t)}</w:t></w:r></w:p>`,nameOf=r=>{const a=topicOf(r.class_level,r.topic,r.part)?.name_as;return r.topic+(a&&a!==r.topic?' · '+a:'')};
  let b=wpar(wt(title,{b:1,s:36,c:'123A63'}),{a:60})+wpar(wt(`Class ${B.cls}  |  ${rows.length} questions  |  ${fmtDate(new Date().toISOString())}  |  For the teacher only`),{a:200})+wpar(wt('How to use this file',{b:1,s:26,c:'123A63'}),{a:80});
  for(const t of ['1.  Read the question. If it is right, go to the next one.','2.  For a small change, correct the words directly in the question, option or solution.','3.  Or type the change in the yellow box below it. Start the line with the part to be changed, for example:','       Option B: 28 cm²','       Question: the full new sentence','       Solution: the full new solution','4.  You can also write any other note in the yellow box. The program will show it to you beside the question.','5.  To change a figure, paste the new picture in the yellow box.','6.  “Result” and “New correct answer” are lists. Click the word to choose. “'+WREMOVE+'” takes it out of the bank.','7.  Do not change the Question ID, the letters (A) (B) (C) (D), or the word “Solution:”.','8.  Save the file and upload it in “1. Question bank”. You will see every change before it is saved.'])b+=wpar(wt(t),{keep:0,a:/^ /.test(t)?30:80});
  b+=wpar(wt('Topics (Ctrl + click to open)',{b:1,s:26,c:'123A63'}),{b:160,a:80})+wtable([wrow(wcell(wpar(wt('Topic',{b:1}),{a:0}),8246,1,'E3ECF5')+wcell(wpar(wt('Questions',{b:1}),{a:0}),1500,1,'E3ECF5')),...tops.map(([k,r],i)=>wrow(wcell(wpar(`<w:hyperlink w:anchor="topic${i}">${wt(nameOf(r),{c:'1D4ED8'})}</w:hyperlink>`,{a:0}),8246)+wcell(wpar(wt(rows.filter(x=>nk(x.part)+'|'+nk(x.topic)===k).length),{a:0}),1500)))],[8246,1500]);
  let no=0;for(let i=0;i<tops.length;i++){const [k,r]=tops[i];b+=H(nameOf(r),`<w:bookmarkStart w:id="${i+1}" w:name="topic${i}"/><w:bookmarkEnd w:id="${i+1}"/>`);
    for(const q of rows.filter(x=>nk(x.part)+'|'+nk(x.topic)===k)){no++;const key=wkey(q),sep='   |   ',side=[];
      for(const g of langs)side.push(wcell(wside(q,g,o,await pic(g==='as'?q.image_as||q.image_en:q.image_en||q.image_as)),cols[0]));
      b+=wtable([wrow(wcell(wpar(wt(`${no}.  `)+wt(q.question_id||'No ID',{b:1,s:24,c:'123A63'})+wt([ '',q.skill||q.topic,q.use_in||'Not marked',q.level||'No level',''].join(sep),{s:20})+wt('Answer: '+q.answer,{b:1,c:'166534'}),{a:20}),W,cols.length,'E3ECF5')),wrow(side.join('')),
        wrow(wcell(wpar(wt('Result: ',{b:1})+drop(`${key}|Result|${wmark(q)}`,'Result',['Not checked','Correct','Change needed',WREMOVE])+wt('          New correct answer: ',{b:1})+drop(`${key}|New answer`,'New answer',['No change',...L]),{a:20}),W,cols.length,'FFF3D6')),
        wrow(langs.map(g=>wcell(box(key,g),cols[0],1,'FFFBEB')).join(''))],cols)+wpar('',{keep:0,a:60,thin:1})}
    if(i%2)await new Promise(r=>setTimeout(r))}
  b+=H('Other notes')+wpar(wt('Write here anything that applies to many questions, for example an Assamese word to be changed everywhere.'),{a:100})+wtable([wrow(wcell(box('GENERAL','en'),W,1,'FFFBEB'))],[W])+wpar('',{keep:0});
  const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',OD='http://schemas.openxmlformats.org/officeDocument/2006/relationships/',CT='application/vnd.openxmlformats-officedocument.wordprocessingml.',PK='http://schemas.openxmlformats.org/package/2006/';
  const font='<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Nirmala UI"/>',z=new JSZip(),add=(k,v,x)=>z.file(k,v,{createFolders:false,...x});
  add('[Content_Types].xml',`${XH}<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${CT}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}styles+xml"/><Override PartName="/word/settings.xml" ContentType="${CT}settings+xml"/><Override PartName="/word/footer1.xml" ContentType="${CT}footer+xml"/></Types>`);
  add('_rels/.rels',`${XH}<Relationships xmlns="${PK}relationships"><Relationship Id="rId1" Type="${OD}officeDocument" Target="word/document.xml"/></Relationships>`);
  add('word/document.xml',`${XH}<w:document ${NS}><w:body>${b}<w:sectPr><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="907" w:right="1077" w:bottom="907" w:left="1077" w:header="454" w:footer="454" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  add('word/_rels/document.xml.rels',`${XH}<Relationships xmlns="${PK}relationships"><Relationship Id="rIdS" Type="${OD}styles" Target="styles.xml"/><Relationship Id="rIdT" Type="${OD}settings" Target="settings.xml"/><Relationship Id="rIdF" Type="${OD}footer" Target="footer1.xml"/>${files.map(([f],i)=>`<Relationship Id="rIdP${i+1}" Type="${OD}image" Target="media/${f}"/>`).join('')}</Relationships>`);
  add('word/styles.xml',`${XH}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-IN" w:eastAsia="en-US" w:bidi="as-IN"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="160"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr>${font}<w:b/><w:bCs/><w:color w:val="123A63"/><w:sz w:val="34"/><w:szCs w:val="34"/></w:rPr></w:style></w:styles>`);
  add('word/settings.xml',`${XH}<w:settings ${NS}><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  add('word/footer1.xml',`${XH}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr>${wt(title+' — Page ',{s:17})}<w:fldSimple w:instr=" PAGE "><w:r>${WPR({s:17})}<w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>`);
  files.forEach(([f,d])=>add('word/media/'+f,d,{compression:'STORE'}));
  return z.generateAsync({type:'blob',compression:'DEFLATE',mimeType:CT+'document'});
}
/* ---- reading the corrected Word file ---- */
const WSKIP=/^(pPr|rPr|sdtPr|del|moveFrom|drawing|pict|instrText|tblPr|tcPr|trPr)$/;
const wtext=e=>{let o='';for(const c of e.children){const n=c.localName;if(WSKIP.test(n))continue;if(n==='oMath')o+='$'+ommlTex(c).trim()+'$';else if(n==='t')o+=c.textContent;else if(n==='tab'||n==='br'||n==='cr')o+=' ';else if(n==='AlternateContent')o+=wtext(kid(c,'Choice')||c);else o+=wtext(c)}return o};
const wparas=e=>[...e.getElementsByTagName('w:p')].map(wtext),sq=s=>clean(String(s).replace(/\s+/g,' ')).replace(/ ।$/,'।');
/* paragraphs of one language: question, four options with the likely mistakes, solution */
function wread(ps){
  const r={q:'',o:[null,null,null,null],m:[null,null,null,null],s:null,ok:true};let at=-1;
  for(const p of ps){const t=sq(p);if(!t)continue;let m;
    if((m=/^(?:Solution|সমাধান)\s*:\s*(.*)$/i.exec(t))&&at>=0){r.s=m[1];at=9;continue}
    if(at===9){r.s+=' '+t;continue}
    if((m=/^\(\s*([A-Dকখগঘ])\s*\)\s*(.*)$/.exec(t))){const k=L.includes(m[1])?L.indexOf(m[1]):PP.as.o.indexOf(m[1]);if(r.o[k]!==null)r.ok=false;const x=/^(.*?)(?:^|\s+)—\s+(.*)$/.exec(m[2].replace(/\s*✓\s*$/,'')),v=m[2].replace(/\s*✓\s*$/,'');r.o[k]=sq(x?x[1]:v);r.m[k]=x?sq(x[2]):null;at=k;continue}
    if(at<0)r.q=sq(r.q+' '+t);else r.ok=false}
  if(r.o.some(v=>v===null)||!r.q)r.ok=false;return r;
}
const xmlDoc=s=>new DOMParser().parseFromString(s,'application/xml');
const wsaved=(q,g)=>wread(wparas(xmlDoc(`<x xmlns:w="w" xmlns:m="m">${wside(q,g,{sol:1,mis:1})}</x>`).documentElement)); // the saved question, read in the same way
/* the values of the edit form, as written in Excel ($…$) */
const vals=q=>({question_en:untex(q.question_en),question_as:untex(q.question_as),options_en:L.map((_,i)=>untex(q.options_en?.[i])),options_as:L.map((_,i)=>untex(q.options_as?.[i])),mistakes_en:L.map((_,i)=>untex(q.mistakes_en?.[i])),mistakes_as:L.map((_,i)=>untex(q.mistakes_as?.[i])),solution_en:untex(q.solution_en),solution_as:untex(q.solution_as),answer:q.answer,level:q.level||'',use_in:q.use_in||'',skill:q.skill||''});
/* lines such as "Option B: 28 cm²" in the yellow box; other lines stay as notes */
function wnote(line,g,v){
  const t=sq(line),lt=c=>L.includes(c.toUpperCase())?L.indexOf(c.toUpperCase()):PP.as.o.indexOf(c),val=s=>s.replace(/^(change (it )?to|should be|must be)\s+/i,'').trim();let m;
  if((m=/^(?:new |correct |right )*(?:answer|ans\.?|উত্তৰ|শুদ্ধ উত্তৰ)\s*(?:[:=–-]|is|should be)\s*\(?\s*(?:option\s*)?([A-Da-dকখগঘ])\s*\)?\.?$/i.exec(t))){v.answer=L[lt(m[1])];return true}
  if((m=/^(?:option|opt\.?|বিকল্প)\s*\(?\s*([A-Da-dকখগঘ])\s*\)?\s*(?:[:=–-]|should be|is)\s*(.+)$/i.exec(t))||(m=/^\(\s*([A-Dকখগঘ])\s*\)\s*(.+)$/.exec(t))){const k=lt(m[1]),n=val(m[2]);if(g==='en'&&sq(v.options_as[k])===sq(v.options_en[k]))v.options_as[k]=n;v['options_'+g][k]=n;return true}
  if((m=/^(?:new )?(?:question|প্ৰশ্ন)\s*[:=–-]\s*(.+)$/i.exec(t))){v['question_'+g]=val(m[1]);return true}
  if((m=/^(?:new )?(?:solution|সমাধান)\s*[:=–-]\s*(.+)$/i.exec(t))){v['solution_'+g]=val(m[1]);return true}
  return false;
}
window.pkWordRead=async function(inp){
  const f=inp.files?.[0],msg=$('pkWm');if(!f)return;msg.innerHTML='Reading the Word file…';
  try{
    if(!/\.docx$/i.test(f.name))throw Error('choose the .docx file (in Word: File → Save As → Word Document)');
    await zipLib();const z=await JSZip.loadAsync(await f.arrayBuffer()),part=z.file('word/document.xml');if(!part)throw Error('this is not a Word file');
    const doc=xmlDoc(await part.async('string')),rels=new Map([...xmlDoc(await z.file('word/_rels/document.xml.rels')?.async('string')||'<x/>').getElementsByTagName('Relationship')].map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
    const byKey=new Map();B.rows.forEach(r=>{byKey.set(nk(r.id),r);if(r.question_id)byKey.set(nk(r.question_id),r)});
    const rev=[],lost=[],noMath=new Set();let general='',seen=0;
    for(const t of doc.getElementsByTagName('w:tbl')){
      const tags=[...t.getElementsByTagName('w:tag')].map(x=>({p:(x.getAttribute('w:val')||'').split('|'),s:x.parentNode.parentNode}));if(!tags.length)continue;
      const key=tags[0].p[0],get=n=>tags.find(x=>x.p[1]===n),free=c=>wparas(c).map(p=>p.replace(WHINT.en,'').replace(WHINT.as,'')).filter(p=>clean(p));
      if(key==='GENERAL'){general=free(t).map(sq).join('\n');continue}
      seen++;const q=byKey.get(nk(key));if(!q){lost.push(key);continue}
      const tr=kids(t,'tr'),v=vals(q),c={q,v,notes:[],bad:[],pics:{},remove:false,stale:false},txt=n=>get(n)?sq(wtext(get(n).s)):'';
      const mark=get('Result')?.p[2];c.stale=!!mark&&mark!==wmark(q);
      for(const cell of tr[1]?kids(tr[1],'tc'):[]){const ps=wparas(cell),g=ps.some(p=>/^\s*\(\s*[কখগঘ]\s*\)/.test(p))?'as':'en',n=wread(ps),o=wsaved(q,g),G=g==='as'?'Assamese':'English';
        /* some programs drop the equations when they save; such a loss is not a correction */
        const bare=s=>sq(String(s??'').replace(/\$[^$]+\$/g,' ')).replace(/\s+/g,''),gone=(a,b)=>/\$[^$]+\$/.test(a||'')&&!/\$/.test(b||'')&&bare(a)===bare(b);
        const fix=(a,b)=>{if(gone(a,b)){noMath.add(q.id);return a}return b};n.q=fix(o.q,n.q);n.s=fix(o.s,n.s);n.o=n.o.map((x,i)=>fix(o.o[i],x));n.m=n.m.map((x,i)=>fix(o.m[i],x));
        if(!o.q&&!n.q)continue;if(!n.ok){if(o.ok||n.q!==o.q)c.bad.push(`The ${G} side could not be read: one of the letters (A)–(D) is missing or there is an extra line.`);continue}
        if(n.q!==o.q)v['question_'+g]=n.q;n.o.forEach((x,i)=>{if(x!==o.o[i])v['options_'+g][i]=x;if(n.m[i]!==null&&n.m[i]!==o.m[i])v['mistakes_'+g][i]=n.m[i]});if(n.s!==null&&n.s!==o.s)v['solution_'+g]=n.s}
      const boxes=tr[3]?[...tr[3].getElementsByTagName('w:tc')]:[],gOf=(cell,i)=>{for(const x of [...cell.getElementsByTagName('w:tag'),...(cell.closest?[...tr[3].getElementsByTagName('w:tag')].filter(x=>x.parentNode.parentNode.contains(cell)):[])]){const g=x.getAttribute('w:val').split('|')[1];if(g==='en'||g==='as')return g}return i?'as':'en'};
      for(const cell of boxes){const g=gOf(cell,boxes.indexOf(cell));
        for(const l of free(cell))if(!wnote(l,g,v))c.notes.push(sq(l));
        const im=[...cell.getElementsByTagName('a:blip')].pop();if(im){const tg=rels.get(im.getAttribute('r:embed'))||'',fl=z.file(/^\//.test(tg)?tg.slice(1):'word/'+tg);try{const ext=tg.split('.').pop().toLowerCase();if(!fl||!/^(png|jpe?g|gif|webp|bmp)$/.test(ext))throw 0;c.pics[g]=await dataUrl(new Blob([await fl.async('arraybuffer')],{type:'image/'+ext.replace('jpg','jpeg')}))}catch(_){c.bad.push('The pasted picture could not be read. Save it as a PNG picture and choose it below.')}}}
      const o0=vals(q),dg=s=>(String(s).match(/\d+/g)||[]).join();
      if(clean(q.question_en)&&clean(q.question_as))L.forEach((l,i)=>{const e=dg(v.options_en[i])!==dg(o0.options_en[i]),s=dg(v.options_as[i])!==dg(o0.options_as[i]);if(e!==s)c.bad.push(`Option ${l} is changed only in ${e?'English':'Assamese'}. Change it in ${e?'Assamese':'English'} also.`)});
      const a=txt('New answer');if(L.includes(a))v.answer=a;const res=txt('Result');c.remove=res===WREMOVE;
      if(res==='Change needed'&&!c.notes.length&&!changed(q,v).length&&!Object.keys(c.pics).length)c.bad.push('Marked “Change needed”, but no correction is written.');
      if(c.remove||c.notes.length||c.bad.length||Object.keys(c.pics).length||changed(q,v).length)rev.push(c);
    }
    if(!seen)throw Error('this is not a correction copy made by this program');
    if(lost.length===seen)throw Error(`these questions are not in ${S.sec}, Class ${B.cls}. Choose the correct test and class at the top, and upload it again`);
    B.rev=rev;B.revInfo={seen,lost,general,name:f.name,noMath:noMath.size};inp.value='';msg.textContent='';if(!rev.length&&!general&&!lost.length&&!noMath.size){msg.innerHTML=`<div class="success">${seen} questions read. There is no correction in this file.</div>`;return}
    await pics(rev.filter(c=>c.q.has_image).map(c=>c.q));reviewScreen();
  }catch(e){msg.textContent='';inp.value='';fail(e,'Could not read the Word file')}
};
/* names of the changed fields, old and new text */
function changed(q,v){
  const o=vals(q),out=[],N={question:'Question',solution:'Solution',answer:'Correct answer',level:'Level',use_in:'Use',skill:'Skill'};
  for(const k of Object.keys(o)){const g=/_(en|as)$/.exec(k)?.[1],b=k.replace(/_(en|as)$/,''),G=g?(g==='as'?' (Assamese)':' (English)'):'';
    if(Array.isArray(o[k]))o[k].forEach((x,i)=>{if(sq(x)!==sq(v[k][i]))out.push({k,i,n:`${b==='options'?'Option':'Mistake'} ${L[i]}${G}`,a:x,b:v[k][i]})});
    else if(sq(o[k])!==sq(v[k]))out.push({k,n:N[k]||N[b]+G,a:o[k],b:v[k]})}
  return out;
}
const formHtml=(v,id)=>{const ar=(k,i,rows=1)=>{const x=i==null?v[k]:v[k][i];return `<textarea data-k="${k}"${i==null?'':` data-i="${i}"`} rows="${rows}" style="width:100%;margin:0;min-height:0">${E(x)}</textarea>`},sel=(k,l)=>`<select data-k="${k}" style="margin:0">${l.map(x=>`<option value="${x}"${x===v[k]?' selected':''}>${x||'—'}</option>`).join('')}</select>`,line=(n,a,b)=>`<tr><td style="white-space:nowrap"><b>${n}</b></td><td>${a}</td><td>${b}</td></tr>`;
  return `<table class="pkf" data-form="${id}" style="width:100%"><thead><tr><th></th><th style="width:46%">English</th><th style="width:46%">Assamese</th></tr></thead><tbody>${line('Question',ar('question_en',null,3),ar('question_as',null,3))}${L.map((l,i)=>line('Option '+l,ar('options_en',i),ar('options_as',i))).join('')}${line('Solution',ar('solution_en',null,3),ar('solution_as',null,3))}${L.map((l,i)=>line(`<span class="small muted">Mistake ${l}</span>`,ar('mistakes_en',i),ar('mistakes_as',i))).join('')}${line('New picture',`<input type="file" accept="image/*" data-pic="en" style="margin:0">`,`<input type="file" accept="image/*" data-pic="as" style="margin:0">`)}</tbody></table>
  <div class="grid"><div><label>Correct answer</label>${sel('answer',L)}</div><div><label>Level</label>${sel('level',['',...Object.keys(LV)])}</div><div><label>Use</label>${sel('use_in',['',...USES])}</div><div><label>Skill</label><input data-k="skill" value="${E(v.skill)}" style="margin:0"></div></div><p class="small muted">Write a fraction as $\\dfrac{3}{4}$ and a power as $x^{2}$.</p>`};
/* what must be saved for one question; an error text if it cannot be saved */
async function readForm(root,q,pic={}){
  const v=vals(q);root.querySelectorAll('[data-k]').forEach(e=>{const k=e.dataset.k,x=clean(e.value);if(e.dataset.i===undefined)v[k]=x;else v[k][e.dataset.i]=x});
  const p={...pic};for(const e of root.querySelectorAll('[data-pic]'))if(e.files?.[0])p[e.dataset.pic]=await dataUrl(e.files[0]);
  const id=q.question_id||'this question';if(!v.question_en&&!v.question_as)return {err:`${id}: the question is empty`};
  const ch0=changed(q,v);
  if(ch0.some(c=>/^(question|options|answer)/.test(c.k)))for(const g of ['en','as'])if(v['question_'+g]){const o=v['options_'+g].map(sq);if(o.some(x=>!x))return {err:`${id}: an ${g==='as'?'Assamese':'English'} option is empty`};if(new Set(o).size<4)return {err:`${id}: two ${g==='as'?'Assamese':'English'} options are the same`}}
  if(v.answer!==q.answer){const i=L.indexOf(v.answer);v.mistakes_en[i]='';v.mistakes_as[i]=''}
  const patch={};changed(q,v).forEach(c=>{patch[c.k]=Array.isArray(v[c.k])?v[c.k].map(tex):(tex(v[c.k])||(/^question/.test(c.k)?'':null))});
  if(p.en){patch.image_en=p.en;if(!p.as&&(!q.image_as||q.image_as===q.image_en))patch.image_as=p.en}
  if(p.as){patch.image_as=p.as;if(!p.en&&!q.image_en)patch.image_en=p.as}
  return {patch};
}
/* changed questions whose remedial papers are printed but not marked yet */
const waitingIn=async ids=>{if(!ids.length)return 0;const ks=new Set(ids);return new Set((await fetchAll(()=>mine('pk_remedial','id,items,marked').order('id'))).filter(p=>p.marked==null).flatMap(p=>p.items.map(x=>x.id)).filter(id=>ks.has(id))).size};
const waitOk=async list=>{const n=await waitingIn(list.filter(x=>x.patch.options_en||x.patch.options_as||x.patch.answer).map(x=>x.q.id));return !n||confirm(`${n} of these questions are in remedial papers whose results are not uploaded yet. Those papers are marked with the old key. Save the changes now?`)};
const saveOne=async(q,patch)=>{const {error}=await sb.from('pk_bank').update(patch).eq('id',q.id).eq('teacher_id',teacher.id);if(error)throw error};
function reviewScreen(){
  const R=B.rev,I=B.revInfo,show=t=>math(tex(t))||'<i>empty</i>';
  $('pkBody').innerHTML=`<div class="card"><h3 style="margin-top:0">Corrections from ${E(I.name)}</h3><p><b>${I.seen}</b> questions read · <b>${R.length}</b> with a correction or a note. Nothing is saved yet. Take off the tick of a change that you do not want.</p>
  ${I.general?`<div class="notice"><b>Your general notes:</b><br>${E(I.general).replace(/\n/g,'<br>')}<br><span class="small">These are not done by the program. Correct them in Excel, or question by question.</span></div>`:''}${I.lost.length?`<div class="notice" style="margin-top:8px"><b>${I.lost.length}</b> question(s) are not in ${E(S.sec)}, Class ${E(B.cls)}: ${E(I.lost.slice(0,20).join(', '))}${I.lost.length>20?' …':''}</div>`:''}${I.noMath?`<div class="notice" style="margin-top:8px">The fractions are missing in <b>${I.noMath}</b> question(s) of this file. The program that saved the file has dropped them. The fractions in the bank are kept. Please use MS Word to correct this file.</div>`:''}</div>
  ${R.map((c,i)=>{const ch=changed(c.q,c.v),auto=ch.length||Object.keys(c.pics).length,need=c.notes.length||c.bad.length,src=c.q.image_en||c.q.image_as;return `<div class="card" id="rv${i}"><div class="actions" style="align-items:center"><label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" id="rvc${i}" style="width:auto" ${c.stale||c.remove?'':'checked'}> <b>${E(c.q.question_id||'No ID')}</b></label><span class="small muted">${E(c.q.topic)}${c.q.skill?' · '+E(c.q.skill):''}</span></div>
    <p style="margin:6px 0">${math(c.q.question_en||c.q.question_as)}</p>${src?`<img src="${E(src)}" alt="" style="max-height:110px">`:''}
    ${c.stale?'<div class="notice small">This question was changed in the bank after the Word file was made. Saving will put the text of the Word file in place of the newer text. Tick it only if that is right.</div>':''}
    ${c.remove?'<div class="notice"><b>Remove this question from the bank.</b> Tick it to confirm.</div>':`${c.notes.map(n=>`<div class="notice" style="margin:6px 0"><b>Your note:</b> ${math(tex(n))}</div>`).join('')}${c.bad.map(n=>`<div class="notice small" style="margin:6px 0">⚠ ${E(n)}</div>`).join('')}
    ${ch.length?`<table><thead><tr><th>Part</th><th>Before</th><th>After</th></tr></thead><tbody>${ch.map(x=>`<tr><td>${x.n}</td><td>${show(x.a)}</td><td style="background:#dcfce7"><b>${show(x.b)}</b></td></tr>`).join('')}</tbody></table>`:''}${['en','as'].filter(g=>c.pics[g]).map(g=>`<p>New ${g==='as'?'Assamese':'English'} picture: <img src="${c.pics[g]}" alt="" style="max-height:110px;vertical-align:middle"></p>`).join('')}
    <details ${need?'open':''} style="margin-top:8px"><summary><b>${need?'✎ Make the change here':'✎ Edit more'}</b></summary>${formHtml(c.v,i)}</details>`}</div>`}).join('')}
  <div class="card"><div class="actions"><button id="rvS" onclick="pkRevSave()">✅ Save the ticked corrections</button><button class="secondary" onclick="pkTab('bank')">Cancel</button></div><div id="rvM" class="small" style="margin-top:8px"></div></div>`;
  typeset($('pkBody'));
}
window.pkRevSave=async function(){
  const m=$('rvM'),err=t=>{m.innerHTML=`<div class="notice">${E(t)}</div>`};$('rvS').disabled=true;m.textContent='Checking…';
  try{
    const up=[],del=[],todo=[];
    for(let i=0;i<B.rev.length;i++){const c=B.rev[i];if(!$('rvc'+i)?.checked)continue;if(c.remove){del.push(c);continue}
      const r=await readForm($('rv'+i),c.q,c.pics);if(r.err){err(r.err);$('rv'+i).scrollIntoView({block:'center'});return}
      if(Object.keys(r.patch).length)up.push({q:c.q,patch:r.patch,c});else todo.push(c.q.question_id||'No ID')}
    if(!up.length&&!del.length){err(todo.length?`No change is made yet in: ${todo.join(', ')}. Open “Make the change here” and correct the text.`:'Nothing is ticked.');return}
    if(del.length&&!confirm(`Remove ${del.length} question(s) from the question bank? This cannot be undone.\n${del.map(c=>c.q.question_id||'No ID').join(', ')}`)){m.textContent='';return}
    if(!await waitOk(up)){m.textContent='';return}
    let n=0;for(const x of up){m.textContent=`Saving ${++n} of ${up.length}…`;await saveOne(x.q,x.patch);Object.assign(x.q,x.patch);x.c.pics={};x.c.v=vals(x.q)}
    for(let i=0;i<del.length;i+=50){const {error}=await sb.from('pk_bank').delete().in('id',del.slice(i,i+50).map(c=>c.q.id)).eq('teacher_id',teacher.id);if(error)throw error}
    say(`${up.length} question(s) corrected${del.length?`, ${del.length} removed`:''}.${todo.length?` Not changed yet: ${todo.join(', ')}.`:''}`);tabBank();
  }catch(e){m.textContent='';fail(e,'Could not save all the corrections')}finally{if($('rvS'))$('rvS').disabled=false}
};
window.pkEdit=async function(id){
  const q=B.rows.find(r=>r.id===id);try{if(q.has_image)await pics([q])}catch(e){return fail(e,'Could not load the figure')}
  $('pkDiscDlg')?.remove();const d=document.createElement('div'),src=[...new Set([q.image_en,q.image_as].filter(Boolean))];d.id='pkDiscDlg';d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:980px;width:100%;margin:0;max-height:92vh;overflow:auto"><h2 style="margin-top:0">✎ ${E(q.question_id||'Edit question')}</h2>${src.map(s=>`<img src="${E(s)}" alt="" style="max-height:120px;margin-right:12px">`).join('')}${formHtml(vals(q),'e')}<div class="actions" style="margin-top:12px"><button id="edS" onclick="pkEditSave('${id}')">Save</button><button class="secondary" onclick="document.getElementById('pkDiscDlg').remove()">Cancel</button></div><div id="edM" class="small" style="color:#b91c1c"></div></div>`;
  document.body.appendChild(d);
};
window.pkEditSave=async function(id){
  const q=B.rows.find(r=>r.id===id);$('edS').disabled=true;
  try{const r=await readForm($('pkDiscDlg'),q);if(r.err){$('edM').textContent=r.err;return}if(!Object.keys(r.patch).length){$('edM').textContent='Nothing is changed.';return}
    if(!await waitOk([{q,patch:r.patch}]))return;await saveOne(q,r.patch);$('pkDiscDlg').remove();say('Question saved. Saved papers are not changed.');tabBank()}catch(e){fail(e,'Could not save')}finally{if($('edS'))$('edS').disabled=false}
};

/* ---------- download, edit and upload again ---------- */
/* \\( … \\) is shown as $ … $ in Excel, as in the upload format */
const untex=v=>{const s=String(v??'');return s.includes('$')?s:s.replace(/\\\(([\s\S]+?)\\\)/g,(_,m)=>'$'+m+'$')};
/* fixed name of a saved picture without its ending; the Assamese picture has _as */
const picStem=r=>{const id=nk(r.question_id),s=id.replace(/[^a-z0-9_-]+/g,'-');return s&&s===id?s:(s||'q')+'-'+String(r.id)};
const stemOf=n=>n.replace(/\.[a-z0-9]+$/i,'');
const zipLib=async()=>{if(!window.JSZip)await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')};
window.pkBankDownload=async function(withPics){
  const msg=t=>{if($('pkDm'))$('pkDm').textContent=t},btn=$('pkDz');if(btn)btn.disabled=true;
  try{
    if(!window.XLSX)await skhLib('xlsx');if(withPics)await zipLib();
    const rows=shownRows();
    const withP=rows.filter(r=>r.has_image);
    for(let i=0;i<withP.length;i+=20){msg(`Getting pictures ${Math.min(i+20,withP.length)} of ${withP.length}…`);await pics(withP.slice(i,i+20))}
    msg('Making the file…');const files=new Map(),lost=[];
    const file=async(r,src,as)=>{if(!src)return '';let ext=(/^data:image\/([a-z0-9]+)/i.exec(src)?.[1]||'png').toLowerCase().replace('jpeg','jpg'),name=picStem(r)+(as?'_as':'')+'.'+ext;
      if(withPics)try{const m=/^data:[^,]*;base64,(.*)$/s.exec(src);files.set(name,m?Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)):new Uint8Array(await (await fetch(src)).arrayBuffer()))}catch(_){lost.push(name)}return name};
    const data=[];for(const r of rows){
      const en=await file(r,r.image_en,false),as=r.image_as&&r.image_as!==r.image_en?await file(r,r.image_as,true):'';
      data.push([r.class_level,r.part,r.topic,untex(r.question_en),untex(r.question_as),...L.flatMap((_,i)=>[untex(r.options_en?.[i]),untex(r.options_as?.[i])]),r.answer,en,as,r.question_id||'',r.use_in||'',r.level||'',r.skill||'',untex(r.solution_en),untex(r.solution_as),...L.flatMap((_,i)=>[untex(r.mistakes_en?.[i]),untex(r.mistakes_as?.[i])]),secOf(r),r.id]);
    }
    const used=new Set(rows.map(r=>nk(r.part)+'|'+nk(r.topic))),tp=B.topics.filter(t=>t.class_level===B.cls&&used.has(nk(t.part)+'|'+nk(t.name_en))).map(t=>[t.class_level,t.part,t.part_as,t.name_en,t.name_as,t.prepares_for,t.suggestion_en,t.suggestion_as].map(v=>v||''));
    const text=(head,list,wide)=>{const ws=XLSX.utils.aoa_to_sheet([head,...list]);Object.keys(ws).forEach(k=>{if(k[0]!=='!')ws[k].z='@'});ws['!cols']=head.map(h=>({wch:/Question (Eng|Ass)|Solution|Help/.test(h)?45:/Option|Mistake/.test(h)?18:/Part|Topic|Skill/.test(h)?26:/Bank/.test(h)?38:wide}));ws['!autofilter']={ref:XLSX.utils.encode_range({s:{c:0,r:0},e:{c:head.length-1,r:list.length}})};return ws};
    /* 100 empty rows are kept as text cells, so that 1/2 typed in a new row does not become a date */
    const cols=HEAD.length+1,wb=XLSX.utils.book_new(),ws=text([...HEAD,BANKID],data,14);
    for(let r=data.length+1;r<=data.length+100;r++)for(let c=0;c<cols;c++)ws[XLSX.utils.encode_cell({r,c})]={t:'s',v:'',z:'@'};
    ws['!ref']=XLSX.utils.encode_range({s:{c:0,r:0},e:{c:cols-1,r:data.length+100}});
    XLSX.utils.book_append_sheet(wb,ws,'Questions');XLSX.utils.book_append_sheet(wb,text(THEAD,tp,20),'Topics');
    XLSX.utils.book_append_sheet(wb,text(['How to edit and upload again'],[
      ['1. To change a question, change its cells. Do not change "Bank ID" (last column); the program finds the saved question by it.'],
      ['2. To add a question, write it in an empty row below the last question. Leave "Bank ID" empty and give a new Question ID.'],
      ['3. You can also copy a row and change it. Give the copy a new Question ID and empty its "Bank ID".'],
      ['4. Write fractions and powers between dollar signs, for example $\\dfrac{3}{4}$.'],
      ['5. Pictures already saved need not be uploaded again. Keep the picture name in the row.'],
      ['6. To change a picture or add one, write its file name in "Image File English" and upload that picture with the Excel. Use "Image File Assamese" only if the Assamese picture is different.'],
      ['7. To remove a picture from a question, empty its two image cells.'],
      ['8. A row that you delete here is NOT deleted from the question bank. Delete it on the screen with ✕.'],
      ['9. A new topic also needs a row in the "Topics" sheet for its Assamese name and help line.'],
      ['10. Papers that you have already saved do not change.']],110),'How to edit');
    const base=`${isCalc()?'Calculation_Skills':'PK'}_Class_${B.cls.replace(/[^A-Za-z0-9]+/g,'_')}${B.use?'_'+(B.use==='none'?'Not_marked':B.use.replace('-','_')):''}`,xl=XLSX.write(wb,{bookType:'xlsx',type:'array',compression:true});let blob,name;
    if(withPics){const z=new JSZip();z.file(base+'_Questions.xlsx',xl);files.forEach((v,k)=>z.file('images/'+k,v,{compression:'STORE'}));blob=await z.generateAsync({type:'blob',compression:'DEFLATE'});name=`${base}_${today()}.zip`}
    else{blob=new Blob([xl],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});name=base+'_Questions.xlsx'}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
    msg(`${rows.length} questions${withPics?` and ${files.size} pictures`:''} downloaded.${lost.length?` ${lost.length} picture(s) could not be copied: ${lost.slice(0,5).join(', ')}`:''}`);
  }catch(e){msg('');fail(e,'Could not download the questions')}finally{if(btn)btn.disabled=false}
};
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('Could not load a helper file. Check the internet connection.'));document.head.appendChild(s)})}
/* picture -> small data URL, so no storage bucket is needed */
async function dataUrl(blob){
  const u=URL.createObjectURL(blob);
  try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error('bad picture'));i.src=u});
    const k=Math.min(1,700/im.naturalWidth),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/png');
  }finally{URL.revokeObjectURL(u)}
}
async function readImages(files){
  const m=new Map(),base=n=>n.split(/[\\/]/).pop().toLowerCase();
  for(const f of files){
    if(/\.zip$/i.test(f.name)){
      await zipLib();
      const z=await JSZip.loadAsync(await f.arrayBuffer());
      for(const e of Object.values(z.files))if(!e.dir&&/\.(png|jpe?g|gif|webp)$/i.test(e.name)&&!e.name.includes('__MACOSX')){
        const ext=e.name.split('.').pop().toLowerCase().replace('jpg','jpeg');m.set(base(e.name),new Blob([await e.async('uint8array')],{type:'image/'+ext}))}
    }else m.set(base(f.name),f);
  }
  return m;
}
const sheetRows=ws=>ws?XLSX.utils.sheet_to_json(ws,{defval:'',raw:false}).map(r=>{const H={};Object.keys(r).forEach(k=>H[nk(k)]=r[k]);Object.defineProperty(H,'__row',{value:(r.__rowNum__??0)+1});return H}):[];
window.pkBankCheck=async function(){
  let f=$('pkBx').files?.[0];B.up=null;if(!f)return;const out=$('pkBp');out.innerHTML='Checking…';
  try{
    if(!window.XLSX)await skhLib('xlsx');await loadTopics();
    const given=[...($('pkBi').files||[])];
    if(/\.zip$/i.test(f.name)){ // the downloaded zip can be uploaded as it is
      await zipLib();const z=await JSZip.loadAsync(await f.arrayBuffer()),x=Object.values(z.files).filter(e=>!e.dir&&/\.xlsx?$/i.test(e.name)&&!/(^|\/)(~\$|\._)|__MACOSX/.test(e.name));
      if(x.length!==1)throw Error(x.length?'the zip has more than one Excel file':'there is no Excel file in this zip');given.unshift(f);f=await x[0].async('blob')}
    const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),imgs=await readImages(given),cache=new Map(),saved=new Map();
    /* a picture in the uploaded files comes first; then a picture already saved in the bank under this name */
    const base=name=>clean(name).split(/[\\/]/).pop().toLowerCase(),savedRow=n=>saved.get(stemOf(n))||saved.get(stemOf(n).replace(/_as$/,''));
    const pic=async name=>{const n=base(name);if(!n)return null;if(imgs.has(n)){if(!cache.has(n))cache.set(n,await dataUrl(imgs.get(n)));return cache.get(n)}
      const s=stemOf(n);return saved.get(s)?.image_en||(/_as$/.test(s)&&saved.get(s.replace(/_as$/,''))?.image_as)||undefined};
    const qsheet=wb.Sheets[wb.SheetNames.find(n=>nk(n)==='questions')||wb.SheetNames[0]],tsheet=wb.Sheets[wb.SheetNames.find(n=>nk(n)==='topics')];
    const problems=[],rows=new Map(),topics=new Map(),sheet=sheetRows(qsheet);let i=1;
    const oldRows=[];for(const c of new Set(sheet.map(H=>clean(H['class']).toUpperCase()).filter(Boolean)))oldRows.push(...await bankRows(c));
    oldRows.forEach(r=>{if(r.has_image)saved.set(picStem(r),r)});
    {const need=new Set(sheet.flatMap(H=>[H['image file english']||H['image file'],H['image file assamese']]).map(base).filter(Boolean).map(savedRow).filter(Boolean));out.innerHTML='Checking the pictures…';await pics([...need])}
    await pics(oldRows.filter(r=>!r.question_id)); // questions without an ID are recognised by their text and picture
    const idKey=r=>r.class_level+'|'+nk(r.question_id),byId=new Map(oldRows.filter(r=>r.question_id).map(r=>[idKey(r),r])),byText=new Map(oldRows.filter(r=>!r.question_id).map(r=>[bankKey(r),r])),byPlain=new Map(oldRows.map(r=>[r.class_level+'|'+qKey(r)+'|'+!!r.has_image,r]));
    /* Bank ID: if a row was copied with its Bank ID, only one row keeps it; the copies are read as new questions */
    const bk=nk(BANKID),byBank=new Map(oldRows.map(r=>[r.id,r])),owner=new Map();
    {const same=(H,r)=>r.question_id?nk(H['question id'])===nk(r.question_id):nk(tex(H['question english'])||tex(H['question assamese']))===nk(r.question_en||r.question_as);
      sheet.forEach(H=>{const r=byBank.get(clean(H[bk]));if(!r)return;const o=owner.get(r.id);if(!o||(!same(o,r)&&same(H,r)))owner.set(r.id,H)})}
    const kept=new Set([...owner.keys()]);
    const pick=(v,list)=>{const k=nk(v).replace(/[^a-z]/g,'');return k?list.find(x=>nk(x).replace(/[^a-z]/g,'')===k)||(k==='pre'?'Pre-test':k==='post'?'Post-test':undefined):null};
    for(const H of sheet){
      i=H.__row||i+1;const cls=clean(H['class']).toUpperCase(),part=clean(H['part']),topic=clean(H['topic']),ans=clean(H['correct answer']).toUpperCase().replace(/[()]/g,'');
      const q={teacher_id:teacher.id,class_level:cls,part,topic,question_en:tex(H['question english']),question_as:tex(H['question assamese']),options_en:L.map(l=>tex(H[`option ${l.toLowerCase()} english`])),options_as:L.map(l=>tex(H[`option ${l.toLowerCase()} assamese`])),answer:ans};
      if(!cls&&!q.question_en&&!q.question_as)continue;
      const use=pick(H['use in'],USES),level=pick(H['level'],Object.keys(LV)),sec=pick(H['test type'],SECS),qid=clean(H['question id'])||null;
      const why=!cls?'no Class':!part?'no Part':!topic?'no Topic':!q.question_en&&!q.question_as?'no question':!L.includes(ans)?'Correct Answer must be A, B, C or D':(q.question_en&&q.options_en.some(o=>!o))||(q.question_as&&q.options_as.some(o=>!o))?'an option is missing':use===undefined?'Use In must be Pre-test, Post-test, Practice or Remedial':level===undefined?'Level must be Easy, Medium or Hard':sec===undefined?'Test Type must be Previous knowledge or Calculation skills':'';
      if(why){problems.push(`Row ${i}: ${why}`);continue}
      const ne=clean(H['image file english']||H['image file']),na=clean(H['image file assamese'])||ne;
      let en=await pic(ne||na),as=await pic(na);const own=byBank.get(clean(H[bk])),mineRow=own&&owner.get(own.id)===H?own:null;
      if(en===undefined||as===undefined){problems.push(`Row ${i}: picture ${en===undefined?(ne||na):na} is not in the images and not in the question bank`);continue}
      q.image_en=en;q.image_as=as;
      const free=r=>r&&(!kept.has(r.id)||r===mineRow)?r:undefined; // a saved question that belongs to another row is not taken
      const old=mineRow||free(qid?byId.get(cls+'|'+nk(qid))||byText.get(bankKey(q)):byText.get(bankKey(q))||byPlain.get(cls+'|'+qKey(q)+'|'+!!(en||as)));
      if(old&&!('image file english' in H)&&!('image file' in H)&&!('image file assamese' in H)&&old.has_image){await pics([old]);q.image_en=old.image_en;q.image_as=old.image_as}
      if(!old&&qid){const o=byId.get(cls+'|'+nk(qid));if(o){problems.push(`Row ${i}: Question ID ${qid} already belongs to another saved question. Give a new Question ID`);continue}}
      /* a column that is not in the Excel keeps its saved value */
      const keep=(head,field,v)=>head in H?v:old?.[field]??null;
      const mis=g=>L.map(l=>{const v=tex(H[`mistake ${l.toLowerCase()} ${g}`]);return l===ans||/^correct\.?$/i.test(v)?'':v});
      q.question_id=qid||(mineRow?null:old?.question_id)||null;q.use_in=keep('use in','use_in',use);q.level=keep('level','level',level);q.section=keep('test type','section',sec);q.skill=keep('skill','skill',clean(H['skill'])||null);
      q.solution_en=keep('solution english','solution_en',tex(H['solution english'])||null);q.solution_as=keep('solution assamese','solution_as',tex(H['solution assamese'])||null);
      q.mistakes_en=keep('mistake a english','mistakes_en',mis('english'));q.mistakes_as=keep('mistake a assamese','mistakes_as',mis('assamese'));
      if(old){q.id=old.id;q._old=old}const k=q.question_id?'id|'+idKey(q):'text|'+bankKey(q);
      if(rows.has(k)&&q.question_id){problems.push(`Row ${i}: Question ID ${q.question_id} is used twice in this file`);continue}
      rows.set(k,q);
    }
    {const ids=new Set();rows.forEach((q,k)=>{if(q.id&&ids.has(q.id)){problems.push(`${q.question_id||q.question_en}: the same saved question matches two rows`);rows.delete(k)}else if(q.id)ids.add(q.id)})}
    sheetRows(tsheet).forEach(H=>{const cls=clean(H['class']).toUpperCase(),name=clean(H['topic']);if(!cls||!name)return;
      topics.set(cls+'|'+nk(H['part'])+'|'+nk(name),{teacher_id:teacher.id,class_level:cls,part:clean(H['part']),part_as:clean(H['part assamese']),name_en:name,name_as:clean(H['topic assamese'])||name,prepares_for:clean(H['needed for chapter']),suggestion_en:clean(H['help line english']||H['suggestion english']),suggestion_as:clean(H['help line assamese']||H['suggestion assamese'])})});
    let noInfo=0;rows.forEach(q=>{const k=q.class_level+'|'+nk(q.part)+'|'+nk(q.topic);if(!topics.has(k)&&!topicOf(q.class_level,q.topic)){noInfo++;topics.set(k,{teacher_id:teacher.id,class_level:q.class_level,part:q.part,part_as:'',name_en:q.topic,name_as:q.topic,prepares_for:'',suggestion_en:'',suggestion_as:''})}});
    let s=B.topics.length;const tp=[...topics.values()].map(t=>{const o=B.topics.find(x=>x.class_level===t.class_level&&nk(x.part)===nk(t.part)&&nk(x.name_en)===nk(t.name_en));return Object.assign(t,o?{sort:o.sort}:{sort:++s})});
    /* only new and changed questions are saved; a picture that has not changed is not sent again */
    const list=[...rows.values()],oldPics=list.filter(q=>q._old&&(q._old.has_image||q.image_en||q.image_as)).map(q=>q._old);await pics(oldPics);
    const nv=v=>Array.isArray(v)?(v.some(x=>clean(x))?JSON.stringify(v.map(clean)):''):clean(v),FIELDS=['part','topic','question_en','question_as','options_en','options_as','answer','question_id','use_in','level','skill','solution_en','solution_as','mistakes_en','mistakes_as','section'];
    const addN=[],chg=[],keyChg=[];let same=0;
    list.forEach(q=>{const o=q._old;delete q._old;if(!o)return addN.push(q);
      const p=(q.image_en||null)!==(o.image_en||null)||(q.image_as||null)!==(o.image_as||null),d=FIELDS.filter(f=>f==='section'?secOf(q)!==secOf(o):nv(q[f])!==nv(o[f]));
      if(!p){delete q.image_en;delete q.image_as}if(!p&&!d.length)return same++;if(d.some(f=>/^(options|answer)/.test(f)))keyChg.push(q.id);chg.push(q)});
    const topicChg=tp.filter(t=>{const o=B.topics.find(x=>x.class_level===t.class_level&&nk(x.part)===nk(t.part)&&nk(x.name_en)===nk(t.name_en));return !o||['part_as','name_as','prepares_for','suggestion_en','suggestion_as'].some(f=>clean(t[f])!==clean(o[f]))}).length;
    const wait=await waitingIn(keyChg);
    const first=list[0];B.up={rows:[...addN,...chg],topics:tp,sec:first&&secOf(first),cls:first?.class_level};const work=B.up.rows.length+topicChg;
    out.innerHTML=`<div class="success"><b>${list.length}</b> question(s) ready: <b>${addN.length}</b> new, <b>${chg.length}</b> changed, <b>${same}</b> without any change.${topicChg?` <b>${topicChg}</b> topic(s) new or changed.`:''}${chg.length&&chg.length<=40?`<br><span class="small">Changed: ${chg.map(q=>E(q.question_id||String(q.question_en||q.question_as).slice(0,40))).join(', ')}</span>`:''}</div>${wait?`<div class="notice" style="margin-top:8px">The options or the answer of <b>${wait}</b> question(s) used in remedial papers were changed, and the results of those papers are not uploaded yet. Upload those results first, because the papers are marked with the old key.</div>`:''}${problems.length?`<div class="notice" style="margin-top:8px"><b>${problems.length} row(s) will be left out:</b><br>${problems.slice(0,30).map(E).join('<br>')}${problems.length>30?'<br>…':''}</div>`:''}${noInfo?`<div class="notice" style="margin-top:8px">${noInfo} topic(s) have no row in the “Topics” sheet, so they have no Assamese name or suggestion.</div>`:''}<div class="actions" style="margin-top:8px"><button id="pkBs" onclick="pkBankSave()" ${work?'':'disabled'}>✅ ${work?`Save ${B.up.rows.length} question(s)${topicChg&&!B.up.rows.length?' and the topics':''}`:'Nothing to save'}</button></div>`;
  }catch(e){console.error(e);out.innerHTML=`<div class="notice">Could not read the files: ${E(e.message||e)}</div>`}
};
window.pkBankSave=async function(){
  if(!B.up)return;$('pkBs').disabled=true;
  try{
    let {error}=await sb.from('pk_bank_topics').upsert(B.up.topics,{onConflict:'teacher_id,class_level,part,name_en'});if(error)throw error;
    const add=B.up.rows.filter(r=>!r.id),upd=B.up.rows.filter(r=>r.id);
    for(let i=0;i<add.length;i+=50){({error}=await sb.from('pk_bank').insert(add.slice(i,i+50)));if(error)throw error}
    /* rows with and without pictures go separately, so that a saved picture is never emptied */
    for(const part of [upd.filter(r=>'image_en' in r),upd.filter(r=>!('image_en' in r))])for(let i=0;i<part.length;i+=50){({error}=await sb.from('pk_bank').upsert(part.slice(i,i+50),{onConflict:'id'}));if(error)throw error}
    const sec=B.up.sec||S.sec;say(`${add.length} new question(s) added, ${upd.length} changed.`);B.cls=B.up.cls||B.cls;B.use='';if(sec!==S.sec)await pkSec(sec,'bank');else tabBank();
  }catch(e){fail(e,'Could not save the questions');if($('pkBs'))$('pkBs').disabled=false}
};

/* ---------- generate paper ---------- */
const G={cls:'',use:null,pre:'',note:'',balance:true,total:40,min:50,skip:false,manual:false,counts:{},fixed:new Set(),draft:null,used:new Set()};
function partsOf(cls){
  const sort=q=>topicOf(cls,q.topic,q.part)?.sort??1e9,m=new Map();
  B.rows.filter(r=>r.class_level===cls).forEach(r=>{let p=m.get(r.part);if(!p)m.set(r.part,p={part:r.part,rows:[]});p.rows.push(r)});
  const out=[...m.values()].sort((a,b)=>a.part.localeCompare(b.part,undefined,{numeric:true}));
  out.forEach(p=>p.rows.sort((a,b)=>sort(a)-sort(b)));return out;
}
const poolOf=p=>p.rows.filter(r=>(G.use?r.use_in===G.use:r.use_in!=='Remedial')&&(!G.skip||!(G.used.has(qKey(r))||(r.question_id&&G.used.has('#'+nk(r.question_id))))));
const preList=()=>S.tests.filter(t=>t.class_level===G.cls&&t.kind!=='Post-test');
const defUse=()=>{G.use=USES.slice(0,3).find(u=>B.rows.some(r=>r.use_in===u))||''};
async function tabGenerate(){
  try{
    const was=G.cls;G.cls=await loadBank(G.cls);if(G.use===null||was!==G.cls||(G.use&&!B.rows.some(r=>r.use_in===G.use)))defUse();
    if(was!==G.cls){G.counts={};G.fixed=new Set()}
    G.used=new Set((await fetchAll(()=>mine('pk_questions','id,question_id,question_en,question_as,options_en').order('id'))).flatMap(q=>q.question_id?[qKey(q),'#'+nk(q.question_id)]:[qKey(q)]));
  }catch(e){return fail(e,'Could not load the question bank')}
  G.draft=null;drawGenerate();
}
function paperName(){
  const base=(isCalc()?'Calculation ':'')+(G.use==='Pre-test'||G.use==='Post-test'?`${G.use} ${new Date().getFullYear()}`:`Paper ${S.tests.filter(t=>t.class_level===G.cls).length+1}`),has=n=>S.all.some(t=>t.class_level===G.cls&&t.set_name===n);
  let n=base,k=2;while(has(n))n=`${base} (${k++})`;return n;
}
function drawGenerate(){
  const parts=partsOf(G.cls),pres=preList(),lev=B.rows.some(r=>r.level);if(!pres.some(t=>t.id===G.pre))G.pre=(pres.filter(t=>t.kind==='Pre-test').pop()||{}).id||'';
  $('pkBody').innerHTML=`<div class="card"><h3 style="margin-top:0">Make a new paper</h3>${parts.length?`<div class="grid"><div><label>Class</label><select onchange="pkGen('cls',this.value)">${bankClasses().map(c=>`<option ${c===G.cls?'selected':''}>${E(c)}</option>`).join('')}</select></div><div><label>Type of paper</label><select onchange="pkGen('use',this.value)">${[...USES.slice(0,3),''].map(u=>`<option value="${u}" ${u===G.use?'selected':''}>${u?(u==='Practice'?'Practice test':u):'Any (all questions)'}</option>`).join('')}</select></div>${G.use==='Post-test'?`<div><label>Compare with pre-test</label><select onchange="pkGen('pre',this.value)"><option value="">— none —</option>${pres.map(t=>`<option value="${t.id}" ${t.id===G.pre?'selected':''}>${E(t.set_name)} (${t.full_marks} marks)</option>`).join('')}</select></div>`:''}<div><label>Total questions (up to ${MAXQ})</label><input type="number" id="pkTot" min="1" max="${MAXQ}" value="${G.total}" oninput="pkGen('total',this.value)"></div><div><label>Time (minutes)</label><input type="number" value="${G.min}" oninput="pkGen('min',this.value)"></div><div><label>Paper name</label><input id="pkName" value="${E(paperName())}"></div></div>
  ${G.use==='Post-test'&&G.pre?'<div class="success" style="margin-top:10px"><b>Easiest way:</b> take one post-test question on the same skill for every question of the pre-test. <button onclick="pkMatch()">🔗 Use matching questions</button></div>':''}
  <table style="margin-top:10px"><thead><tr><th>Part</th><th>In bank</th><th>Take</th></tr></thead><tbody>${parts.map((p,i)=>`<tr><td>${E(p.part)}</td><td>${poolOf(p).length}</td><td><input type="number" min="0" style="width:90px" id="pkN${i}" value="${G.counts[p.part]??0}" oninput="pkCount(${i},this.value)"></td></tr>`).join('')}</tbody></table>
  <div class="actions" style="align-items:center;margin-top:8px"><button class="secondary" onclick="pkDivide()">Divide automatically</button><b id="pkSum"></b></div>
  <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" ${G.skip?'checked':''} onchange="pkGen('skip',this.checked)"> Skip questions used in earlier papers</label>
  <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" ${G.manual?'checked':''} onchange="pkGen('manual',this.checked)"> Choose some questions myself</label>
  ${lev?`<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" style="width:auto" ${G.balance?'checked':''} onchange="pkGen('balance',this.checked)"> Balance levels in each topic (2 Easy : 2 Medium : 1 Hard)</label>`:''}
  ${G.manual?`<div style="max-height:320px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;padding:8px">${parts.map(p=>`<b>${E(p.part)}</b>${poolOf(p).map(q=>`<label style="display:flex;gap:8px;font-weight:400"><input type="checkbox" style="width:auto" ${G.fixed.has(q.id)?'checked':''} onchange="pkFix('${q.id}',this.checked)"><span>${math(q.question_en||q.question_as)} <span class="muted">(${E(q.topic)})</span></span></label>`).join('')}`).join('')}</div>`:''}
  <div class="actions" style="margin-top:10px"><button onclick="pkMake()">Generate paper</button></div>`:'<div class="notice">Upload questions in “1. Question bank” first.</div>'}</div><div id="pkDraft"></div><div id="pkSaved"></div>`;
  sum();drawSaved();typeset($('pkBody'));
}
window.pkGen=(k,v)=>{
  if(k==='total'||k==='min'){G[k]=Math.max(0,Math.round(Number(v)||0));return sum()}
  G[k]=v;G.draft=null;if(k==='pre'||k==='balance')return drawGenerate();
  if(k==='cls'||k==='use'){G.counts={};G.fixed=new Set()}if(k==='cls'){G.use=null;return tabGenerate()}drawGenerate();
};
window.pkFix=(id,on)=>{on?G.fixed.add(id):G.fixed.delete(id)};
window.pkCount=(i,v)=>{G.counts[partsOf(G.cls)[i].part]=Math.max(0,Math.round(Number(v)||0));sum()};
function sum(){
  const e=$('pkSum');if(!e)return;const parts=partsOf(G.cls),n=parts.reduce((a,p)=>a+(G.counts[p.part]||0),0),over=parts.some(p=>(G.counts[p.part]||0)>poolOf(p).length);
  e.textContent=`Selected ${n} of ${G.total}`+(G.total>MAXQ?` — the OMR sheet takes only ${MAXQ}`:over?' — a part has too few questions':n===G.total&&n?' — ready':' — does not match');
  e.style.color=n===G.total&&n&&!over&&G.total<=MAXQ?'#166534':'#b91c1c';
}
window.pkDivide=function(){
  const parts=partsOf(G.cls),all=parts.reduce((a,p)=>a+poolOf(p).length,0),n=Math.min(G.total,all,MAXQ),x=parts.map(p=>all?poolOf(p).length*n/all:0),k=x.map(Math.floor);let left=n-k.reduce((a,b)=>a+b,0);
  x.map((v,i)=>[v-k[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(left>0&&k[i]<poolOf(parts[i]).length){k[i]++;left--}});
  parts.forEach((p,i)=>{G.counts[p.part]=k[i];if($('pkN'+i))$('pkN'+i).value=k[i]});sum();
};
/* the next question for a topic: keeps 2 Easy : 2 Medium : 1 Hard and avoids repeating a skill */
const SHARE={Easy:.4,Medium:.4,Hard:.2};
function takeOne(got,free,balance){
  let c=free;const k=got.length+1,lv=balance?Object.keys(SHARE).filter(l=>free.some(q=>q.level===l)):[];
  if(lv.length){const need=l=>Math.round((SHARE[l]*k-got.filter(q=>q.level===l).length)*100);const l=lv.sort((a,b)=>need(b)-need(a))[0];c=free.filter(q=>q.level===l)}
  const seen=new Set(got.map(q=>nk(q.skill)));return c.find(q=>!q.skill||!seen.has(nk(q.skill)))||c[0];
}
/* post-test: one question on the same topic, skill and level for each question of the pre-test */
window.pkMatch=async function(){
  try{
    const pt=S.tests.find(t=>t.id===G.pre);if(!pt)return say('Choose the pre-test first.');
    const tp=new Map((await fetchAll(()=>mine('pk_topics').eq('test_id',pt.id).order('code'))).map(t=>[t.id,t.name_en]));
    const pq=await fetchAll(()=>mine('pk_questions','id,q_no,topic_id,level,skill,question_en,question_as,options_en').eq('test_id',pt.id).order('q_no'));
    const inPre=new Set(pq.map(qKey)),free=partsOf(G.cls).flatMap(poolOf).filter(q=>!inPre.has(qKey(q))),out=[],loose=[],none=[];
    pq.forEach(q=>{
      const t=nk(tp.get(q.topic_id)),score=x=>(q.skill&&nk(x.skill)===nk(q.skill)?2:0)+(q.level&&x.level===q.level?1:0);
      const x=free.filter(x=>nk(x.topic)===t).sort((a,b)=>score(b)-score(a))[0];
      if(!x)return none.push(q.q_no);if(score(x)<2)loose.push(q.q_no);free.splice(free.indexOf(x),1);out.push(x);
    });
    if(!out.length)return say('No post-test question was found on the topics of this pre-test.');
    G.note=`${out.length-loose.length} of ${pq.length} questions match the pre-test in skill.${loose.length?` Same topic only, for pre-test question(s): ${loose.join(', ')}.`:''}${none.length?` No question was found for pre-test question(s): ${none.join(', ')}.`:''}`;
    G.min=pt.minutes||G.min;G.draft=out;await showDraft();$('pkDraft').scrollIntoView({behavior:'smooth'});
  }catch(e){fail(e,'Could not match the questions')}
};
/* n questions of one part, spread evenly over its topics; ticked questions come first */
function choose(p,n){
  const pool=poolOf(p),names=[...new Set(pool.map(q=>q.topic))],got=pool.filter(q=>G.fixed.has(q.id));
  if(got.length>n)throw Error(`${p.part}: you ticked ${got.length} questions but take only ${n}.`);
  const left=new Map(names.map(t=>[t,shuffle(pool.filter(q=>q.topic===t&&!G.fixed.has(q.id)))]));
  while(got.length<n){
    const t=names.filter(t=>left.get(t).length).sort((a,b)=>got.filter(q=>q.topic===a).length-got.filter(q=>q.topic===b).length||Math.random()-.5)[0];
    if(!t)throw Error(`${p.part}: only ${pool.length} questions are available.`);
    const q=takeOne(got.filter(q=>q.topic===t),left.get(t),G.balance);left.set(t,left.get(t).filter(x=>x!==q));got.push(q);
  }
  got.sort((a,b)=>lvRank(a)-lvRank(b)||nk(a.question_id).localeCompare(nk(b.question_id),undefined,{numeric:true}));
  return names.flatMap(t=>got.filter(q=>q.topic===t));
}
/* sets B–D: topics change order inside their part, questions change order inside their topic */
function makeSets(list){
  const group=(a,key)=>{const m=new Map();a.forEach(i=>{const k=key(list[i]);if(!m.has(k))m.set(k,[]);m.get(k).push(i)});return [...m.values()]};
  const base=list.map((_,i)=>i),sets={A:base.map(i=>i+1)},seen=new Set([sets.A.join()]);
  for(const c of ['B','C','D']){let o,t=0;do{o=group(base,q=>q.part).flatMap(p=>shuffle(group(p,q=>q.topic)).flatMap(g=>shuffle(g.slice()))).map(i=>i+1);t++}while(seen.has(o.join())&&t<50);sets[c]=o;seen.add(o.join())}
  return sets;
}
window.pkMake=async function(){
  try{
    const parts=partsOf(G.cls),n=parts.reduce((a,p)=>a+(G.counts[p.part]||0),0);
    if(!n||n!==G.total)return say('The numbers taken from the parts must add up to the total.');
    if(n>MAXQ)return say(`The OMR sheet takes only ${MAXQ} questions.`);
    G.draft=parts.flatMap(p=>choose(p,G.counts[p.part]||0));G.note='';await showDraft();$('pkDraft').scrollIntoView({behavior:'smooth'});
  }catch(e){say(e.message)}
};
async function showDraft(){
  try{await pics(G.draft)}catch(e){return fail(e,'Could not load the figures')}
  const d=G.draft,count=t=>d.filter(q=>q.topic===t).length,few=[...new Set(d.map(q=>q.topic))].filter(t=>count(t)<4);
  const noAs=d.filter(q=>!q.question_as).length,noEn=d.filter(q=>!q.question_en).length;
  $('pkDraft').innerHTML=`<div class="card"><h3 style="margin-top:0">Review the paper (${d.length} questions${d.some(q=>q.level)?': '+Object.keys(LV).map(l=>`${d.filter(q=>q.level===l).length} ${l}`).join(', '):''})</h3>${G.note?`<div class="success small">${E(G.note)}</div>`:''}${few.length?`<div class="notice small">Fewer than 4 questions, so the topic result is less reliable: ${E(few.join(', '))}</div>`:''}${noAs?`<div class="notice small">${noAs} question(s) have no Assamese text.</div>`:''}${noEn?`<div class="notice small">${noEn} question(s) have no English text.</div>`:''}
  <div style="overflow:auto;max-height:420px"><table><thead><tr><th>Q</th><th>Question</th><th>Topic / Skill</th><th>Level</th><th>Answer</th><th></th></tr></thead><tbody>${d.map((q,i)=>`<tr><td>${i+1}</td><td>${math(q.question_en||q.question_as)}${q.image_en||q.image_as?`<br><img src="${E(q.image_en||q.image_as)}" alt="" style="max-height:60px">`:''}</td><td>${E(q.topic)}${q.skill?`<br><span class="muted">${E(q.skill)}</span>`:''}</td><td>${E(q.level||'—')}</td><td>${q.answer}</td><td><button class="secondary" onclick="pkReplace(${i})">Replace</button></td></tr>`).join('')}</tbody></table></div>
  <div class="actions" style="margin-top:10px"><button id="pkSv" onclick="pkSavePaper()">💾 Save paper with 4 sets</button></div></div>`;
  typeset($('pkDraft'));
}
window.pkReplace=function(i){
  const q=G.draft[i],inp=new Set(G.draft.map(x=>x.id)),p=partsOf(G.cls).find(p=>p.part===q.part),free=poolOf(p).filter(x=>!inp.has(x.id)),same=free.filter(x=>x.topic===q.topic);
  const near=[same.filter(x=>x.skill&&nk(x.skill)===nk(q.skill)&&x.level===q.level),same.filter(x=>x.level===q.level),same,free].find(a=>a.length)||[],list=near;if(!list.length)return say('No other question is left in this part.');
  const x=list[Math.floor(Math.random()*list.length)];
  if(x.topic===q.topic)G.draft[i]=x;else{G.draft.splice(i,1);const at=G.draft.map(r=>r.topic).lastIndexOf(x.topic);const end=G.draft.map(r=>r.part).lastIndexOf(x.part);G.draft.splice(at>=0?at+1:end>=0?end+1:i,0,x)}
  showDraft();
};
window.pkSavePaper=async function(){
  const d=G.draft;if(!d)return;const name=$('pkName').value.trim()||'Paper';
  if(S.all.some(t=>t.class_level===G.cls&&t.set_name===name))return say('A paper with this name is already saved. Give another name.');
  $('pkSv').disabled=true;let id=null;
  try{
    let {data,error}=await sb.from('pk_tests').insert({teacher_id:teacher.id,class_level:G.cls,title:`Previous Knowledge Test: Class ${G.cls} Mathematics`,set_name:name,full_marks:d.length,minutes:G.min,sets:makeSets(d),section:S.sec,kind:G.use==='Pre-test'||G.use==='Post-test'?G.use:null,pre_test_id:G.use==='Post-test'&&G.pre||null}).select('id').single();if(error)throw error;id=data.id;
    const names=[...new Set(d.map(q=>q.topic))];
    ({data,error}=await sb.from('pk_topics').insert(names.map((n,i)=>{const q=d.find(q=>q.topic===n),t=topicOf(G.cls,n,q.part)||{};return {teacher_id:teacher.id,test_id:id,code:'T'+String(i+1).padStart(2,'0'),name_en:n,name_as:t.name_as||n,part:q.part,part_as:partAs(G.cls,q.part),prepares_for:t.prepares_for||'',suggestion_en:t.suggestion_en||'',suggestion_as:t.suggestion_as||''}})).select('id,name_en'));if(error)throw error;
    const tid=new Map(data.map(t=>[t.name_en,t.id]));
    ({error}=await sb.from('pk_questions').insert(d.map((q,i)=>({teacher_id:teacher.id,test_id:id,topic_id:tid.get(q.topic),q_no:i+1,part:q.part,part_as:partAs(G.cls,q.part),question_en:q.question_en,question_as:q.question_as,options_en:q.options_en,options_as:q.options_as,answer:q.answer,image_en:q.image_en||null,image_as:q.image_as||null,question_id:q.question_id,level:q.level,skill:q.skill,solution_en:q.solution_en,solution_as:q.solution_as,mistakes_en:q.mistakes_en,mistakes_as:q.mistakes_as}))));if(error)throw error;
  }catch(e){if(id)await sb.from('pk_tests').delete().eq('id',id).eq('teacher_id',teacher.id);fail(e,'Could not save the paper');if($('pkSv'))$('pkSv').disabled=false;return}
  say('Paper saved. Now print the sets and the keys.');await pkHub(id,'generate');$('pkSaved')?.scrollIntoView({behavior:'smooth'});
};

/* ---------- saved papers: print, keys, delete ---------- */
function drawSaved(){
  const t=S.test;if(!t||!$('pkSaved'))return;
  $('pkSaved').innerHTML=`<div class="card"><h3 style="margin-top:0">Saved papers</h3>${testSelect('generate')}
  ${t.sets?`<label>Language of the printed paper</label><select id="pkPL"><option value="en">English</option><option value="as">Assamese</option></select>
  <div class="actions" style="margin-top:8px"><button onclick="pkPaper()">🖨 All 4 sets (one PDF)</button>${L.map(c=>`<button class="secondary" onclick="pkPaper('${c}')">Set ${c}</button>`).join('')}</div>
  <div class="actions" style="margin-top:8px"><button class="secondary" onclick="pkKeys()">📊 OMR keys A–D (Excel)</button><button class="secondary" onclick="pkKeyPrint()">🔑 Answer keys (PDF)</button><button class="danger" onclick="pkDropPaper()">Delete this paper</button></div>`:'<p class="small muted">This paper was added from your own PDF, so print it from that file. It has one set only.</p>'}
  <label style="margin-top:12px">Compare the results of this paper with an earlier paper (pre-test)</label><select onchange="pkLink(this.value)"><option value="">— no comparison —</option>${S.tests.filter(x=>x.class_level===t.class_level&&x.id!==t.id&&x.pre_test_id!==t.id).map(x=>`<option value="${x.id}" ${x.id===t.pre_test_id?'selected':''}>${E(x.set_name)} (${x.full_marks} marks)</option>`).join('')}</select></div><div id="pkKeyBox"></div>`;
  tabPaper();
}
window.pkLink=async function(v){
  try{const {error}=await sb.from('pk_tests').update({pre_test_id:v||null}).eq('id',S.test.id).eq('teacher_id',teacher.id);if(error)throw error;
    S.test.pre_test_id=v||null;await loadTest(S.test.id);say(v?'Papers linked. Report cards now show the progress.':'Link removed.')}catch(e){fail(e,'Could not link the papers')}
};
const orderOf=c=>(S.test.sets?.[c]||S.qs.map(q=>q.q_no)).map(n=>S.qs.find(q=>q.q_no===n));
function paperHtml(code,lang){
  const as=lang==='as',topic=new Map(S.topics.map(t=>[t.id,t])),list=orderOf(code);
  const T=as?{h:isCalc()?'গণনা কৌশলৰ পৰীক্ষা (সময়বদ্ধ)':'পূৰ্বজ্ঞান পৰীক্ষাৰ প্ৰশ্নকাকত',c:`শ্ৰেণী ${S.test.class_level} : গণিত`,ct:'যোগাযোগ নং',nm:'নাম',rl:'ক্ৰমিক নং',dt:'তাৰিখ',tm:'সময়',mi:'মিনিট',fm:'পূৰ্ণাংক',ins:`সকলো প্ৰশ্ন বাধ্যতামূলক। প্ৰতিটো প্ৰশ্নৰ মান 1; ভুল উত্তৰৰ বাবে নম্বৰ কটা নাযায়। উত্তৰ OMR পত্ৰত চিহ্নিত কৰা আৰু তাত Set ${code} লিখিবা।${isCalc()?` সময় মাত্ৰ ${S.test.minutes} মিনিট, গতিকে চমু নিয়ম ব্যৱহাৰ কৰিবা। কোনো প্ৰশ্নত বেছি সময় লাগিলে পিছৰটোলৈ যাবা।`:S.test.kind?' যি বিষয় এতিয়ালৈকে পঢ়া নাই, তাৰ প্ৰশ্ন খালী ৰাখিবা।':''}`,tp:'বিষয়',end:'সমাপ্ত',o:['ক','খ','গ','ঘ']}
    :{h:isCalc()?'CALCULATION SKILLS TEST (TIMED)':'PREVIOUS KNOWLEDGE QUESTION PAPER',c:`Class ${S.test.class_level} Mathematics`,ct:'Contact No',nm:'Name',rl:'Roll No',dt:'Date',tm:'Time',mi:'minutes',fm:'Full marks',ins:`All questions are compulsory. Each carries 1 mark, with no negative marking. Mark your answers on the OMR sheet and write Set ${code} on it.${isCalc()?` You have only ${S.test.minutes} minutes, so use the shortcuts. If a question takes too long, go to the next one.`:S.test.kind?' If you have not learnt a topic, leave the question blank.':''}`,tp:'Topic',end:'End of paper',o:L};
  let part=null,tid=null,body='';
  list.forEach((q,i)=>{
    const t=topic.get(q.topic_id),text=(as?q.question_as:q.question_en)||q.question_en||q.question_as,op=as&&q.options_as?.[0]?q.options_as:(q.options_en?.[0]?q.options_en:q.options_as),img=(as?q.image_as:q.image_en)||q.image_en;
    let head='';if(q.part&&q.part!==part){part=q.part;tid=null;head+=`<div class="pksec">${E(as&&q.part_as?q.part_as:q.part)}</div>`}
    if(t.id!==tid){tid=t.id;head+=`<div class="pktop">${T.tp}: ${E(as?t.name_as:t.name_en)}</div>`}
    const len=Math.max(...op.map(o=>String(o).replace(/\\[()\[\]]|[{}$^_]/g,'').replace(/\\[a-z]+/g,'x').length)),cols=len<=7?4:len<=18?2:1;
    body+=`<div class="pkq">${head}<div class="pkl"><b>${i+1}.</b><div>${math(text)}${img&&String(img).startsWith('data:')?`<div class="pkimg"><img src="${E(img)}" alt=""></div>`:''}<div class="pko" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${op.map((o,k)=>`<div>(${T.o[k]}) ${math(o)}</div>`).join('')}</div></div></div></div>`;
  });
  return `<div class="pkp" style="page:pkset${code}"><div style="text-align:center"><div style="font-size:21px;font-weight:700">Swarup Sir's Knowledge Hub</div><div style="font-weight:700">${T.ct}: 9864390279</div><div style="font-size:15px;font-weight:700">${T.h}</div><div>${T.c}${S.test.kind?' — '+S.test.kind:''} — SET ${code}</div></div>
  <div style="display:flex;gap:12px;margin:12px 0 6px"><span style="flex:3;border-bottom:1px solid #000">${T.nm}:</span><span style="flex:1;border-bottom:1px solid #000">${T.rl}:</span><span style="flex:1;border-bottom:1px solid #000">${T.dt}:</span></div>
  <div style="display:flex;justify-content:space-between;font-weight:700;border-bottom:1px solid #000"><span>${T.tm}: ${S.test.minutes||''} ${T.mi}</span><span>${T.fm}: ${list.length}</span></div><div style="font-style:italic;border-bottom:1px solid #000;padding:2px 0;margin-bottom:6px">${T.ins}</div>
  <div class="pkcols">${body}<div style="text-align:center;font-weight:700">— ${T.end} —</div></div></div>`;
}
const paperCss=()=>'#qbPrintStage .pkp{font-size:12px;break-after:page;page-break-after:always}#qbPrintStage .pkp:last-child{break-after:auto;page-break-after:auto}#qbPrintStage .pkcols{column-count:2;column-gap:8mm;column-rule:1px solid #000}#qbPrintStage .pkq{break-inside:avoid;page-break-inside:avoid;margin:0 0 9px}#qbPrintStage .pksec{font-weight:700;font-size:13.5px;border-bottom:1px solid #000;margin:2px 0 4px}#qbPrintStage .pktop{display:inline-block;font-weight:700;font-size:10px;background:#e6e6e6;border-radius:3px;padding:1px 6px;margin-bottom:3px;-webkit-print-color-adjust:exact;print-color-adjust:exact}#qbPrintStage .pkl{display:grid;grid-template-columns:22px minmax(0,1fr);gap:3px}#qbPrintStage .pko{display:grid;gap:2px 8px;margin-top:3px}#qbPrintStage .pkimg{text-align:center;margin:3px 0}#qbPrintStage .pkimg img{max-width:65%;max-height:2.3cm}'
  +L.map(c=>`@page pkset${c}{size:A4;margin:12mm 12mm 14mm;@top-right{content:"SET ${c}";font:bold 10px Arial;border:1px solid #000;width:16mm;text-align:center;vertical-align:middle;margin:2mm 0}@bottom-left{content:"Swarup Sir's Knowledge Hub";font:9px Arial}@bottom-center{content:none}@bottom-right{content:"Page " counter(page);font:9px Arial}}`).join('');
window.pkPaper=async function(code){
  try{const lang=$('pkPL').value;await qbOpenPrintWindow(`PK Test Class ${S.test.class_level} ${S.test.set_name} ${code?'Set '+code:'Sets A-D'}`,(code?[code]:L).map(c=>paperHtml(c,lang)).join(''),paperCss())}catch(e){fail(e,'Could not print')}
};
window.pkKeys=async function(){
  try{if(!window.XLSX)await skhLib('xlsx');const wb=XLSX.utils.book_new(),orders=L.map(orderOf),topic=new Map(S.topics.map(t=>[t.id,t.name_en]));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Q.No',...L.map(c=>`Set ${c} Key`)],...S.qs.map((_,i)=>[i+1,...orders.map(o=>o[i].answer)])]),'Keys A-D');
    L.forEach((c,k)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Q.No','Correct Option','Marks','Chapter','Cognitive Level'],...orders[k].map((q,i)=>[i+1,q.answer,1,topic.get(q.topic_id),''])]),'Set '+c));
    XLSX.writeFile(wb,`PK_Class_${S.test.class_level}_${S.test.set_name.replace(/\W+/g,'_')}_OMR_Keys_A-D.xlsx`);
  }catch(e){fail(e,'Could not make the Excel')}
};
window.pkKeyPrint=async function(){
  try{const orders=L.map(orderOf);
    await qbOpenPrintWindow('PK Test Answer Keys',`<h2 style="text-align:center">Class ${E(S.test.class_level)} — ${E(S.test.set_name)}: Answer keys</h2><table class="pkk"><tr><th>Q</th>${L.map(c=>`<th>Set ${c}</th>`).join('')}</tr>${S.qs.map((_,i)=>`<tr><th>${i+1}</th>${orders.map(o=>`<td>${o[i].answer}</td>`).join('')}</tr>`).join('')}</table>`,'#qbPrintStage .pkk{width:100%;border-collapse:collapse;font-size:12px}#qbPrintStage .pkk td,#qbPrintStage .pkk th{border:1px solid #888;text-align:center;padding:1px 4px}');
  }catch(e){fail(e,'Could not print')}
};
window.pkDropPaper=async function(){
  if(S.attempts.length)return say('This paper has saved results. Delete the results first (Report cards).');
  if(!confirm(`Delete “${S.test.set_name}”? Printed copies of it can then not be marked.`))return;
  try{const {error}=await sb.from('pk_tests').delete().eq('id',S.test.id).eq('teacher_id',teacher.id);if(error)throw error;S.test=null;pkHub(null,'generate')}catch(e){fail(e,'Could not delete')}
};

/* ---------- practice sheets: one student, all students, or one topic for a group ---------- */
window.pkPractice=function(who){
  $('pkDiscDlg')?.remove();const d=document.createElement('div'),one=!/^(all|topic:)/.test(who),t=who.startsWith('topic:')&&S.topics.find(t=>t.id===who.slice(6)),x=one&&latest().find(x=>x.a.id===who);
  d.id='pkDiscDlg';d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  const tick=(id,l)=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="${id}" type="checkbox" style="width:auto" checked> ${l}</label>`;
  d.innerHTML=`<div class="card" style="max-width:520px;width:100%;margin:0;max-height:92vh;overflow:auto"><h2 style="margin-top:0">📝 Practice sheet</h2><p class="small muted" style="margin-top:0">${t?`Topic: <b>${E(t.name_en)}</b>, for the whole remedial group.`:one?`For <b>${E(x?.s.full_name)}</b>.`:`For all ${latest().length} students, each with his or her own topics.`} Questions marked “Practice” in the bank are used; questions of the test are not repeated as new questions.</p>
  <label>Language</label><select id="ppLang">${one||who==='all'?'<option value="">Student\'s medium</option>':''}<option value="en">English</option><option value="as">Assamese</option></select>
  ${t?'':'<label>Topics</label><select id="ppMax"><option value="70">Below 70% (Developing and Needs more practice)</option><option value="40">Below 40% (Needs more practice)</option></select><label>How many topics (lowest result first)</label><select id="ppTop"><option value="2">2 topics</option><option value="3" selected>3 topics</option><option value="5">5 topics</option><option value="99">All</option></select>'}
  <label>New questions in each topic (up to)</label><input type="number" id="ppN" min="1" max="20" value="5">
  <div style="margin-top:6px">${t?'':tick('ppRedo','Also give the questions the student got wrong, to solve again')}${tick('ppEasy',t?'Leave out Hard questions':'Leave out Hard questions in topics below 40%')}${tick('ppKey','Add an answer key with solutions for the teacher')}</div>
  <div class="actions" style="margin-top:14px"><button id="ppGo" onclick="pkPracticeGo('${who}')">🖨 Print / PDF</button><button class="secondary" onclick="document.getElementById('pkDiscDlg').remove()">Cancel</button></div><div id="ppMsg" class="small" style="color:#b91c1c"></div></div>`;
  document.body.appendChild(d);
};
const PP={en:{t:'Practice Sheet',nm:'Name',rl:'Roll No',cl:'Class',dt:'Date',ins:'Work out each question in your notebook. Then choose the correct answer.',redo:'Solve again (from your test)',o:L},
 as:{t:'অভ্যাস পত্ৰ',nm:'নাম',rl:'ক্ৰমিক নং',cl:'শ্ৰেণী',dt:'তাৰিখ',ins:'প্ৰতিটো প্ৰশ্ন বহীত সমাধান কৰা। তাৰ পিছত শুদ্ধ উত্তৰটো বাছি উলিওৱা।',redo:'পুনৰ সমাধান কৰা (তোমাৰ পৰীক্ষাৰ পৰা)',o:['ক','খ','গ','ঘ']}};
const PP_CSS='#qbPrintStage .pp{font-size:13.5px;line-height:1.4;break-after:page;page-break-after:always}#qbPrintStage .pp:last-child{break-after:auto;page-break-after:auto}#qbPrintStage .pph{text-align:center;font-weight:700}#qbPrintStage .ppw{display:flex;gap:14px;margin:10px 0 6px}#qbPrintStage .ppw span{flex:1;border-bottom:1px solid #000}#qbPrintStage .ppt{font-weight:700;font-size:15px;border-bottom:1.5px solid #000;margin:12px 0 4px;break-after:avoid;page-break-after:avoid}#qbPrintStage .pps{font-weight:700;margin:6px 0 2px;break-after:avoid;page-break-after:avoid}#qbPrintStage .ppq{display:grid;grid-template-columns:34px minmax(0,1fr);break-inside:avoid;page-break-inside:avoid;margin:0 0 10px}#qbPrintStage .ppo{display:grid;gap:2px 8px;margin-top:2px}#qbPrintStage .ppq img{max-width:60%;max-height:3cm;display:block;margin:4px 0}#qbPrintStage .ppk{width:100%;border-collapse:collapse;margin-bottom:8px}#qbPrintStage .ppk td,#qbPrintStage .ppk th{border:1px solid #888;padding:3px 6px;text-align:left;vertical-align:top}@page{size:A4;margin:12mm}';
const qHtml=(q,no,lang)=>{const as=lang==='as',P=PP[lang],text=(as?q.question_as:q.question_en)||q.question_en||q.question_as,op=as&&q.options_as?.[0]?q.options_as:(q.options_en?.[0]?q.options_en:q.options_as),img=(as?q.image_as:q.image_en)||q.image_en||q.image_as,len=Math.max(...op.map(o=>flat(o).length));
      return `<div class="ppq"><b>${no}.</b><div>${math(text)}${img&&String(img).startsWith('data:')?`<img src="${E(img)}" alt="">`:''}<div class="ppo" style="grid-template-columns:repeat(${len<=14?4:len<=32?2:1},minmax(0,1fr))">${op.map((o,k)=>`<div>(${P.o[k]}) ${math(o)}</div>`).join('')}</div></div></div>`};
window.pkPracticeGo=async function(who){
  const lang0=$('ppLang').value,max=Number($('ppMax')?.value||70),n=Math.min(20,Math.max(1,Math.round(Number($('ppN').value)||5))),top=Number($('ppTop')?.value||99),redo=$('ppRedo')?.checked,easy=$('ppEasy').checked,withKey=$('ppKey').checked,group=who.startsWith('topic:');
  $('ppGo').disabled=true;const stop=m=>{$('ppMsg').textContent=m;$('ppGo').disabled=false};
  try{
    const cls=S.test.class_level;await loadBank(cls);
    if(B.rows.length&&B.rows[0].class_level!==cls)B.rows=[];
    const done=new Set([...S.qs,...(S.pre?.qs||[])].map(qKey)),pool=B.rows.filter(q=>(q.use_in==='Practice'||!q.use_in)&&!done.has(qKey(q))).sort((a,b)=>lvRank(a)-lvRank(b)||nk(a.question_id).localeCompare(nk(b.question_id),undefined,{numeric:true}));
    const lists=new Map(),listOf=(t,low)=>{const k=t.id+'|'+low;if(!lists.has(k)){let free=pool.filter(q=>nk(q.topic)===nk(t.name_en)&&!(low&&q.level==='Hard'));const got=[];
      while(got.length<n&&free.length){const q=takeOne(got,free,true);got.push(q);free=free.filter(x=>x!==q)}
      lists.set(k,{t,low,qs:got.sort((a,b)=>lvRank(a)-lvRank(b))})}return lists.get(k)};
    const people=group?[null]:latest().filter(x=>who==='all'||x.a.id===who),T0=group&&S.topics.find(t=>t.id===who.slice(6)),sheets=[],shown=new Set();
    people.forEach(x=>{
      const lang=lang0||x?.a.medium||'en';
      const blocks=(group?[{t:T0,low:easy,redo:[]}]:x.r.topics.filter(o=>o.p<max).sort((a,b)=>a.p-b.p).map(o=>({t:o.topic,low:easy&&o.p<40,redo:redo?wrongOf(x,lang).filter(w=>w.q.topic_id===o.topic.id).sort((a,b)=>a.no-b.no):[]}))).map(b=>Object.assign(b,{list:listOf(b.t,b.low).qs})).filter(b=>b.list.length||b.redo.length).slice(0,top);
      blocks.forEach(b=>shown.add(b.t.id+'|'+b.low));
      if(blocks.length)sheets.push({x,lang,blocks});
    });
    if(!sheets.length)return stop(group?'The bank has no practice question on this topic. Upload some with Use In = Practice.':'Nothing to print: no topic is below this mark, or the bank has no practice question on these topics.');
    await pics([...lists.values()].filter(l=>shown.has(l.t.id+'|'+l.low)).flatMap(l=>l.qs));
    const page=({x,lang,blocks})=>{const P=PP[lang],as=lang==='as';return `<div class="pp"><div class="pph"><div style="font-size:20px">Swarup Sir's Knowledge Hub</div><div>${P.t} · ${P.cl} ${E(cls)}</div></div><div class="ppw"><span style="flex:3">${P.nm}: ${x?E(x.s.full_name):''}</span><span>${P.rl}: ${x?E(x.s.roll_no):''}</span><span>${P.dt}:</span></div><i>${P.ins}</i>${blocks.map(b=>{const help=as?b.t.suggestion_as:b.t.suggestion_en;return `<div class="ppt">${E(as&&b.t.name_as||b.t.name_en)}</div>${help?`<div>${E(help)}</div>`:''}${b.redo.length?`<div class="pps">${P.redo}</div>${b.redo.map(w=>qHtml(w.q,'Q'+w.no,lang)).join('')}`:''}${b.list.length&&b.redo.length?'<div style="border-top:1px dashed #888;margin:4px 0 8px"></div>':''}${b.list.map((q,i)=>qHtml(q,i+1,lang)).join('')}`}).join('')}</div>`};
    const keyRows=(a)=>`<table class="ppk"><tr><th>Q</th><th>Answer</th><th>Solution</th></tr>${a.map(([no,q])=>`<tr><td>${no}</td><td><b>${q.answer}</b></td><td>${math(q.solution_en)||'—'}</td></tr>`).join('')}</table>`;
    const key=!withKey?'':`<div class="pp"><div class="pph"><div style="font-size:20px">Practice Sheet: Answer key (teacher only)</div><div>Class ${E(cls)} · ${E(S.test.set_name)}</div></div>${group?(()=>{const h=latest().filter(x=>x.r.topics.some(o=>o.topic.id===T0.id&&o.p<40));return h.length?`<p><b>Remedial group (${h.length}):</b> ${E(h.map(x=>`${x.s.full_name} (${x.s.roll_no})`).join(', '))}</p>`:''})():''}
      ${[...lists.values()].filter(l=>l.qs.length&&shown.has(l.t.id+'|'+l.low)).sort((a,b)=>a.t.code.localeCompare(b.t.code)).map(l=>`<div class="ppt">${E(l.t.name_en)}${!group&&easy?(l.low?' — sheet for students below 40%':' — sheet for students at 40% or above'):''}</div>${keyRows(l.qs.map((q,i)=>[i+1,q]))}`).join('')}
      ${sheets.length===1&&sheets[0].blocks.some(b=>b.redo.length)?`<div class="ppt">Questions from the test (${E(sheets[0].x.s.full_name)}, Set ${E(sheets[0].x.a.set_code||'A')})</div>${keyRows(sheets[0].blocks.flatMap(b=>b.redo.map(w=>['Q'+w.no,w.q])))}`:sheets.some(s=>s.blocks.some(b=>b.redo.length))?'<p>For the questions marked Q (from the test), use “Answer keys (PDF)” of the paper, for the set of the student.</p>':''}</div>`;
    $('pkDiscDlg').remove();
    await qbOpenPrintWindow(`PK Practice Class ${cls}${sheets.length===1&&sheets[0].x?' '+sheets[0].x.s.full_name:''}`,sheets.map(page).join('')+key,PP_CSS);
  }catch(e){fail(e,'Could not make the practice sheet');if($('ppGo'))$('ppGo').disabled=false}
};

/* ---------- 6. Student analysis and personal remedial tests ----------
 * A skill group = same class + topic + skill. A remedial paper takes questions of the groups in which the student
 * made a mistake, never one that is in a saved paper of the class or was in an earlier remedial paper of the student. */
const R={papers:[],given:new Map(),inPapers:new Set(),bank:new Map(),view:'students',stu:'',rows:[]};
const gk=(topic,skill)=>nk(topic)+'|'+nk(skill);
const RST={known:['Known','#dcfce7'],need:['Remedial class needed','#fee2e2'],wait:['Test given, result awaited','#e0f2fe'],clear:['Cleared','#dcfce7'],again:['Practise again','#fef3c7'],reteach:['Reteach','#fee2e2']};
const rTag=k=>`<span style="background:${RST[k][1]};padding:2px 8px;border-radius:8px;white-space:nowrap">${RST[k][0]}</span>`;
const papersOf=id=>R.papers.filter(p=>p.student_id===id).sort((a,b)=>a.round-b.round);
async function loadRemedial(){
  const cls=S.test.class_level,ids=new Set(S.tests.filter(t=>t.class_level===cls).map(t=>t.id));
  const got=await loadBank(cls);if(got!==cls)B.rows=[];
  const all=await fetchAll(()=>mine('pk_remedial').order('id'));
  const pq=await fetchAll(()=>mine('pk_questions','id,test_id,question_id,question_en,question_as,options_en').order('id'));
  R.papers=all.filter(p=>p.test_id===S.test.id);R.bank=new Map(B.rows.map(q=>[q.id,q]));
  R.given=new Map();all.forEach(p=>{const s=R.given.get(p.student_id)||new Set();p.items.forEach(i=>s.add(i.id));R.given.set(p.student_id,s)});
  const mineQ=pq.filter(q=>ids.has(q.test_id));R.inPapers=new Set([...mineQ.map(qKey),...mineQ.filter(q=>q.question_id).map(q=>'#'+nk(q.question_id))]);
}
/* every skill of the test for one student */
function skillsOf(x){
  const tp=new Map(S.topics.map(t=>[t.id,t])),w=new Map(wrongOf(x,'en').map(o=>[o.q.id,o])),m=new Map();
  S.qs.forEach(q=>{const t=tp.get(q.topic_id);if(!t)return;const k=gk(t.name_en,q.skill),o=m.get(k)||{k,topic:t,skill:q.skill||'',level:q.level,n:0,ok:0,wrong:[],rounds:[]};
    o.n++;const e=w.get(q.id);if(e)o.wrong.push(e);else o.ok++;if(lvRank(q)>lvRank(o))o.level=q.level;m.set(k,o)});
  papersOf(x.s.id).forEach(p=>{const by=new Map();p.items.forEach((it,i)=>{const k=gk(it.topic,it.skill),r=by.get(k)||{p,n:0,ok:0,done:p.marked!=null};r.n++;if(r.done&&p.marked[i]===it.answer)r.ok++;by.set(k,r)});
    by.forEach((r,k)=>{const o=m.get(k);if(o)o.rounds.push(r)})});
  m.forEach(o=>{const l=o.rounds[o.rounds.length-1];o.st=!o.wrong.length?'known':!l?'need':!l.done?'wait':l.ok===l.n?'clear':l.ok?'again':'reteach'});
  return [...m.values()].sort((a,b)=>String(a.topic.code).localeCompare(String(b.topic.code))||lvRank(a)-lvRank(b));
}
const TODO=['need','again','reteach'];
/* unused questions of a skill group for this student: "Remedial" first, then (if allowed) "Practice" */
function freeOf(o,id,practice){
  const given=R.given.get(id)||new Set();
  const list=B.rows.filter(q=>nk(q.topic)===nk(o.topic.name_en)&&(!o.skill||nk(q.skill)===nk(o.skill))&&!given.has(q.id)&&!R.inPapers.has(qKey(q))&&!(q.question_id&&R.inPapers.has('#'+nk(q.question_id))));
  const mix=a=>a.map(q=>[Math.random(),q]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
  return [...mix(list.filter(q=>q.use_in==='Remedial')),...(practice?mix(list.filter(q=>q.use_in==='Practice'||!q.use_in)):[])];
}
async function tabStudent(){
  $('pkBody').innerHTML='<div class="card muted">Loading…</div>';
  try{await loadRemedial()}catch(e){$('pkBody').innerHTML='<div class="card"><div class="notice">Student analysis could not be opened. If this is the first time, run sql/Previous_Knowledge_Test_upgrade_v5.sql once in Supabase → SQL Editor, then refresh.</div></div>';return fail(e,'Could not open the student analysis')}
  drawStudents();
}
function drawStudents(){
  const list=latest().map(x=>{const sk=skillsOf(x),c=k=>sk.filter(o=>o.st===k).length,ps=papersOf(x.s.id);return {x,sk,todo:sk.filter(o=>TODO.includes(o.st)).length,clear:c('clear'),wait:ps.find(p=>p.marked==null),ps}});
  const waiting=list.filter(o=>o.wait).length,can=list.filter(o=>o.todo&&!o.wait).length,tab=(k,n)=>`<button class="${R.view===k?'active':'secondary'}" onclick="pkRmView('${k}')">${n}</button>`;
  let body='';
  if(R.view==='skills'){
    const m=new Map();list.forEach(({x,sk})=>sk.forEach(o=>{if(!TODO.includes(o.st))return;const g=m.get(o.k)||{o,who:[],mis:new Map()};g.who.push(x);o.wrong.forEach(w=>{const t=w.text||(w.m==='-'?'Left blank':'');if(t)g.mis.set(t,(g.mis.get(t)||0)+1)});m.set(o.k,g)}));
    const rows=[...m.values()].sort((a,b)=>b.who.length-a.who.length||String(a.o.topic.code).localeCompare(String(b.o.topic.code)));
    body=`<p class="small muted">Students who need the same skill, for forming a remedial class. The largest group is first.</p><div style="overflow:auto"><table><thead><tr><th>Topic / Skill</th><th>Students who need it</th><th>Likely mistakes</th><th>Questions in the group</th></tr></thead><tbody>${rows.map(g=>{const all=B.rows.filter(q=>gk(q.topic,g.o.skill?q.skill:'')===g.o.k),rem=all.filter(q=>q.use_in==='Remedial').length;return `<tr><td><b>${E(g.o.skill||'All skills')}</b><br><span class="muted">${E(g.o.topic.name_en)}${g.o.level?' · '+g.o.level:''}</span></td><td><b>${g.who.length}:</b> ${E(g.who.map(x=>`${x.s.full_name} (${x.s.roll_no})`).join(', '))}</td><td>${[...g.mis].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([t,n])=>`${math(t)} <b>(${n})</b>`).join('<br>')||'—'}</td><td>${all.length} <span class="muted">(${rem} remedial)</span></td></tr>`}).join('')||'<tr><td colspan="4" class="muted">No student needs a remedial class now.</td></tr>'}</tbody></table></div>`;
  }else body=`<div style="overflow:auto"><table><thead><tr><th>Roll</th><th>Name</th><th>Class / Sub-division</th><th>Test %</th><th>Skills to learn</th><th>Cleared</th><th>Remedial test</th><th></th></tr></thead><tbody>${list.map(o=>{const l=o.ps[o.ps.length-1];return `<tr><td>${E(o.x.s.roll_no)}</td><td>${E(o.x.s.full_name)}</td><td>${E(classGroup(o.x.s))}</td><td>${o.x.r.percent}</td><td><b>${o.todo}</b></td><td>${o.clear}</td><td>${!l?'—':l.marked==null?`Round ${l.round}: awaited`:`Round ${l.round}: ${l.score}/${l.items.length}`}</td><td><div class="actions"><button onclick="pkRmOpen('${o.x.s.id}')">Analyse</button>${o.todo&&!o.wait?`<button class="secondary" onclick="pkRmMake('${o.x.s.id}')">➕ Make test</button>`:''}${o.wait?`<button class="secondary" onclick="pkRmPrint(['${o.wait.id}'])" title="Print the paper">🖨</button>`:''}</div></td></tr>`}).join('')||'<tr><td colspan="8" class="muted">No result yet. Use “3. Upload OMR”.</td></tr>'}</tbody></table></div>`;
  $('pkBody').innerHTML=`<div class="card"><div class="grid"><div>${groupSelect('pkRmGroup')}</div></div><div class="tabs" style="margin:10px 0">${tab('students','👤 Students')}${tab('skills','👥 Remedial groups by skill')}</div>
  <div class="actions" style="margin-bottom:10px"><button onclick="pkRmMake('all')" ${can?'':'disabled'}>➕ Make remedial tests (${can})</button><button class="secondary" onclick="pkRmPrintAll()" ${waiting?'':'disabled'}>🖨 Print awaited papers (${waiting})</button><button class="secondary" onclick="pkRmPrintAll(true)" ${waiting?'':'disabled'}>🔑 Answer keys</button></div>${body}</div>
  <div class="card"><h3 style="margin-top:0">Upload the OMR result of remedial tests</h3><p class="small muted">Use the same type of Excel as before, with <b>Roll No</b> and <b>Q 1 Options, Q 2 Options …</b> Each student is marked with the key of his or her own paper. Exam Set is not needed, and the marks calculated by the OMR software are not used.</p>
  <div class="grid"><div><label>Test date</label><input type="date" id="pkRmDate" value="${today()}"></div><div><label>OMR Excel</label><input type="file" id="pkRmFile" accept=".xlsx,.xls,.csv" onchange="pkRmRead(event)"></div></div><div id="pkRmPrev" style="margin-top:10px"></div></div>`;
  typeset($('pkBody'));
}
window.pkRmView=v=>{R.view=v;drawStudents()};
window.pkRmGroup=g=>{S.group=g;drawStudents()};

/* one student */
window.pkRmOpen=function(id){
  const x=latest().find(x=>x.s.id===id);if(!x)return drawStudents();R.stu=id;
  const sk=skillsOf(x),bad=sk.filter(o=>o.wrong.length),ok=sk.filter(o=>!o.wrong.length),ps=papersOf(id),wait=ps.find(p=>p.marked==null),n=k=>sk.filter(o=>o.st===k).length,todo=bad.filter(o=>TODO.includes(o.st)).length;
  $('pkBody').innerHTML=`<div class="card" id="pkRmOne"><div class="actions" data-noprint><button class="secondary" onclick="pkTab('student')">← All students</button>${todo&&!wait?`<button onclick="pkRmMake('${id}')">➕ Make remedial test</button>`:''}<button class="secondary" onclick="pkPractice('${x.a.id}')">📝 Practice sheet</button><button class="secondary" onclick="pkRmReport('${id}')">🖨 Print analysis</button></div>
  <h2 style="margin:12px 0 4px">${E(x.s.full_name)} <span class="muted" style="font-size:16px">Roll ${E(x.s.roll_no)} · ${E(classGroup(x.s))}</span></h2>
  <p>${E(S.test.set_name)}: <b>${x.r.score}/${S.qs.length} (${x.r.percent}%)</b>${isCalc()?` · Attempted: <b>${attempted(x.a.marked)}</b> · Accuracy: <b>${accuracy(x)}%</b>`:''} · Known: <b>${ok.length}</b> · Cleared: <b>${n('clear')}</b> · Still to learn: <b>${todo}</b>${n('wait')?` · Awaited: <b>${n('wait')}</b>`:''}</p>
  ${rTable(bad,ps,id)}
  ${ok.length?`<p class="small"><b>Skills already known:</b> ${E(ok.map(o=>o.skill?`${o.skill} (${o.topic.name_en})`:o.topic.name_en).join(', '))}</p>`:''}</div>
  ${ps.length?`<div class="card"><h3 style="margin-top:0">Remedial tests of this student</h3><table><thead><tr><th>Round</th><th>Made on</th><th>Questions</th><th>Result</th><th></th></tr></thead><tbody>${ps.map(p=>`<tr><td>${p.round}</td><td>${fmtDate(p.created_at)}</td><td>${p.items.length}</td><td>${p.marked==null?'Awaited':`<b>${p.score}/${p.items.length}</b> (${fmtDate(p.tested_at)})`}</td><td><div class="actions"><button class="secondary" onclick="pkRmPrint(['${p.id}'])">🖨 Paper</button><button class="secondary" onclick="pkRmPrint(['${p.id}'],true)">🔑 Key</button><button class="secondary" onclick="pkRmType('${p.id}')">✎ Type answers</button>${p===ps[ps.length-1]?`<button class="danger" onclick="pkRmDelete('${p.id}')">✕</button>`:''}</div></td></tr>${p.marked!=null?rWrong(p):''}`).join('')}</tbody></table><div id="pkRmTypeBox"></div></div>`:''}`;
  typeset($('pkBody'));
};
function rTable(bad,ps,id){
  const cell=(o,p)=>{const r=o.rounds.find(r=>r.p===p);return !r?'–':!r.done?'…':`<b>${r.ok}/${r.n}</b>`};
  return bad.length?`<div style="overflow:auto"><table class="ppk"><thead><tr><th>Topic</th><th>Skill</th><th>In the test</th><th>Likely mistake</th>${ps.map(p=>`<th>Round ${p.round}</th>`).join('')}<th>Status</th>${id?'<th>New questions left</th>':''}</tr></thead><tbody>${bad.map((o,i)=>{const f=freeOf(o,id||R.stu,true),rem=f.filter(q=>q.use_in==='Remedial').length;return `<tr><td>${i&&bad[i-1].topic===o.topic?'':`<b>${E(o.topic.name_en)}</b>`}</td><td>${E(o.skill||'—')}${o.level?` <span class="muted">(${o.level})</span>`:''}</td><td>${o.n===1?(o.wrong[0].m==='-'?'Blank':'✗'):`${o.ok}/${o.n}`} <span class="muted">Q${o.wrong.map(w=>w.no).join(', ')}</span></td><td>${[...new Set(o.wrong.map(w=>w.text||(w.m==='-'?(isCalc()?'Left blank: no time, or not learnt':'Left blank: may not have learnt it'):w.m==='*'?'Mark not clear':'—')))].map(math).join('<br>')}</td>${ps.map(p=>`<td>${cell(o,p)}</td>`).join('')}<td>${rTag(o.st)}</td>${id?`<td>${f.length} <span class="muted">(${rem} remedial)</span></td>`:''}</tr>`}).join('')}</tbody></table></div>`:'<div class="success">No mistake in this test.</div>';
}
/* mistakes made in a remedial test */
function rWrong(p){
  const w=p.items.map((it,i)=>({it,i,m:p.marked[i]})).filter(o=>o.m!==o.it.answer);if(!w.length)return '';
  return `<tr><td></td><td colspan="4"><details><summary>Mistakes in Round ${p.round} (${w.length})</summary><ul>${w.map(o=>{const q=R.bank.get(o.it.id),k=L.indexOf(o.m);return `<li><b>Q${o.i+1}</b> ${E(o.it.skill||o.it.topic)}: ${q?math(q.question_en||q.question_as):'(question deleted from the bank)'} — marked ${o.m==='-'?'nothing':o.m==='*'?'not clear':o.m}, answer ${o.it.answer}${k>=0&&q?.mistakes_en?.[k]?`. <i>${math(q.mistakes_en[k])}</i>`:''}</li>`}).join('')}</ul></details></td></tr>`;
}
window.pkRmReport=async function(id){
  const x=latest().find(x=>x.s.id===id);if(!x)return;const sk=skillsOf(x),bad=sk.filter(o=>o.wrong.length),n=k=>sk.filter(o=>o.st===k).length;R.stu=id;
  await qbOpenPrintWindow(`PK Student analysis ${x.s.full_name}`,`<div class="pp"><div class="pph"><div style="font-size:20px">Swarup Sir's Knowledge Hub</div><div>Student Analysis · Class ${E(S.test.class_level)} ${isCalc()?'Calculation Skills':'Mathematics'}</div></div><div class="ppw"><span style="flex:3">Name: ${E(x.s.full_name)}</span><span>Roll No: ${E(x.s.roll_no)}</span><span>Date: ${fmtDate(new Date())}</span></div><p>${E(S.test.set_name)}: <b>${x.r.score}/${S.qs.length} (${x.r.percent}%)</b>.${isCalc()?` Attempted: <b>${attempted(x.a.marked)}</b>. Accuracy: <b>${accuracy(x)}%</b>.`:''} Skills known: <b>${n('known')}</b>. Cleared after remedial class: <b>${n('clear')}</b>. Still to learn: <b>${bad.filter(o=>TODO.includes(o.st)).length}</b>.</p>${rTable(bad,papersOf(id),'')}</div>`,PP_CSS+'#qbPrintStage .ppk{font-size:12px}#qbPrintStage .ppk tr{break-inside:avoid}');
};

/* make papers */
window.pkRmMake=function(who){
  $('pkDiscDlg')?.remove();const d=document.createElement('div'),one=who!=='all'&&latest().find(x=>x.s.id===who);
  d.id='pkDiscDlg';d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card" style="max-width:520px;width:100%;margin:0;max-height:92vh;overflow:auto"><h2 style="margin-top:0">➕ Remedial test</h2><p class="small muted" style="margin-top:0">${one?`For <b>${E(one.s.full_name)}</b>.`:'One personal paper for every student who still has a skill to learn. A student whose last remedial test has no result yet is left out.'} Make the test after the remedial class. Basic topics come first and Hard skills last; skills that do not fit go to the next test.</p>
  <label>Questions for each skill</label><select id="rmN"><option value="1">1</option><option value="2" selected>2 (recommended)</option><option value="3">3</option></select>
  <label>Skills in one test (up to)</label><input type="number" id="rmMax" min="1" max="30" value="10">
  <label>Language</label><select id="rmLang"><option value="">Student's medium</option><option value="en">English</option><option value="as">Assamese</option></select>
  <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input id="rmPr" type="checkbox" style="width:auto" checked> If Remedial questions are not enough, use Practice questions</label>
  <div class="actions" style="margin-top:14px"><button id="rmGo" onclick="pkRmMakeGo('${who}')">Make and save</button><button class="secondary" onclick="document.getElementById('pkDiscDlg').remove()">Cancel</button></div><div id="rmMsg" class="small" style="margin-top:8px"></div></div>`;
  document.body.appendChild(d);
};
window.pkRmMakeGo=async function(who){
  const n=Number($('rmN').value),max=Math.min(30,Math.max(1,Math.round(Number($('rmMax').value)||10))),lang=$('rmLang').value,practice=$('rmPr').checked;$('rmGo').disabled=true;
  try{
    await loadRemedial();
    const rows=[],short=new Map();
    latest().filter(x=>who==='all'||x.s.id===who).forEach(x=>{
      const ps=papersOf(x.s.id);if(ps.some(p=>p.marked==null))return;
      const todo=skillsOf(x).filter(o=>TODO.includes(o.st)).sort((a,b)=>(a.level==='Hard')-(b.level==='Hard')),pick=[];
      for(const o of todo){if(pick.length>=max)break;const f=freeOf(o,x.s.id,practice);if(f.length<n){const k=`${o.skill||'All skills'} (${o.topic.name_en})`;short.set(k,(short.get(k)||0)+1);continue}pick.push({o,qs:f.slice(0,n)})}
      if(!pick.length)return;
      /* topic by topic, but the questions of one skill are not kept together */
      const items=pick.flatMap(p=>p.qs.map(q=>({r:Math.random(),c:String(p.o.topic.code),it:{id:q.id,question_id:q.question_id||null,topic:p.o.topic.name_en,skill:p.o.skill||'',level:q.level||null,answer:q.answer}}))).sort((a,b)=>a.c.localeCompare(b.c)||a.r-b.r).map(a=>a.it);
      if(items.length>MAXQ)items.length=MAXQ;
      rows.push({teacher_id:teacher.id,test_id:S.test.id,student_id:x.s.id,round:(ps[ps.length-1]?.round||0)+1,medium:lang||x.a.medium||'en',items});
    });
    const note=short.size?`Not enough new questions in ${short.size} skill group(s), so these were left out: ${[...short].map(([k,c])=>`${k} – ${c} student(s)`).join('; ')}. Add questions with the same Topic and Skill and Use In = Remedial.`:'';
    if(!rows.length){$('rmMsg').innerHTML=`<div class="notice">No test was made. ${E(note||'No student has a skill to learn, or the last result is awaited.')}</div>`;$('rmGo').disabled=false;return}
    const {data,error}=await sb.from('pk_remedial').insert(rows).select('id');if(error)throw error;
    R.last=data.map(d=>d.id);await loadRemedial();drawStudents();if(who!=='all'&&R.stu===who)pkRmOpen(who);
    const c=rows.map(r=>r.items.length),lo=Math.min(...c),hi=Math.max(...c);
    $('rmGo').closest('.card').innerHTML=`<h2 style="margin-top:0">✅ ${rows.length} paper(s) saved</h2><p>${lo===hi?lo:lo+' to '+hi} questions in each paper.</p>${note?`<div class="notice small">${E(note)}</div>`:''}<div class="notice small" style="margin-top:8px">Every paper is different. Give each student the paper with his or her own name, and check the Roll No on the OMR sheet.</div><div class="actions" style="margin-top:12px"><button onclick="pkRmPrint(null)">🖨 Print papers</button><button class="secondary" onclick="pkRmPrint(null,true)">🔑 Answer keys</button><button class="secondary" onclick="document.getElementById('pkDiscDlg').remove()">Close</button></div>`;
  }catch(e){fail(e,'Could not make the remedial tests');if($('rmGo'))$('rmGo').disabled=false}
};
window.pkRmPrintAll=function(key){const ok=new Set(latest().map(x=>x.s.id)),ids=R.papers.filter(p=>p.marked==null&&ok.has(p.student_id)).map(p=>p.id);if(ids.length)pkRmPrint(ids,key)};
const RP={en:{t:'Remedial Test',r:'Round',m:'Mathematics',fm:'Full marks',ins:'Answer all the questions. Each question carries 1 mark. Mark your answers on the OMR sheet and write your own Roll No on it. If you do not know an answer, leave it blank; do not guess.',end:'End'},
 as:{t:'প্ৰতিকাৰমূলক পৰীক্ষা',r:'পৰ্যায়',m:'গণিত',fm:'পূৰ্ণাংক',ins:'সকলো প্ৰশ্নৰ উত্তৰ দিয়া। প্ৰতিটো প্ৰশ্নৰ মান 1। উত্তৰ OMR পত্ৰত চিহ্নিত কৰা আৰু তাত নিজৰ ক্ৰমিক নং লিখা। উত্তৰ নাজানিলে খালী ৰাখিবা, অনুমান নকৰিবা।',end:'সমাপ্ত'}};
window.pkRmPrint=async function(ids,key){
  try{
    ids=ids||R.last||[];const cmp=(a,b)=>String(a||'').localeCompare(String(b||''),undefined,{numeric:true});
    const ps=R.papers.filter(p=>ids.includes(p.id)).map(p=>({p,s:S.students.get(p.student_id)})).filter(o=>o.s).sort((a,b)=>cmp(a.s.roll_no,b.s.roll_no));if(!ps.length)return say('No paper to print.');
    const lost=ps.flatMap(o=>o.p.items).filter(i=>!R.bank.has(i.id)).length;if(lost)return say(`${lost} question(s) of these papers were deleted from the question bank, so they cannot be printed.`);
    const cls=S.test.class_level;let html;
    if(key)html=`<div class="pp"><div class="pph"><div style="font-size:20px">Remedial Test: Answer keys (teacher only)</div><div>Class ${E(cls)} · ${E(S.test.set_name)}</div></div><table class="ppk" style="margin-top:10px"><tr><th>Roll</th><th>Name</th><th>Round</th><th>Answers</th></tr>${ps.map(({p,s})=>`<tr><td>${E(s.roll_no)}</td><td>${E(s.full_name)}</td><td>${p.round}</td><td>${p.items.map((it,i)=>`<span style="display:inline-block;min-width:44px">${i+1}. <b>${it.answer}</b></span>`).join('')}</td></tr>`).join('')}</table>${ps.length===1?`<table class="ppk"><tr><th>Q</th><th>Skill</th><th>Answer</th><th>Solution</th></tr>${ps[0].p.items.map((it,i)=>`<tr><td>${i+1}</td><td>${E(it.skill||it.topic)}</td><td><b>${it.answer}</b></td><td>${math(R.bank.get(it.id).solution_en)||'—'}</td></tr>`).join('')}</table>`:''}</div>`;
    else{
      await pics([...new Set(ps.flatMap(o=>o.p.items.map(i=>R.bank.get(i.id))))]);
      html=ps.map(({p,s})=>{const T=RP[p.medium],P=PP[p.medium],as=p.medium==='as';let last='';
        return `<div class="pp"><table class="rmt"><thead><tr><td><div class="rmh"><span>${P.nm}: <b>${E(s.full_name)}</b></span><span>${P.rl}: <b>${E(s.roll_no)}</b></span><span>${T.t} · ${T.r} ${p.round}</span></div></td></tr></thead><tbody><tr><td><div class="pph"><div style="font-size:20px">Swarup Sir's Knowledge Hub</div><div>${T.t} · ${P.cl} ${E(cls)} · ${isCalc()?(as?'গণনা কৌশল':'Calculation Skills'):T.m}</div></div><div class="ppw"><span>${T.fm}: ${p.items.length}</span>${isCalc()&&S.test.minutes?`<span>${TX[p.medium].time}: <b>${Math.max(1,Math.ceil(p.items.length*S.test.minutes/S.qs.length))} ${TX[p.medium].min}</b></span>`:''}<span>${P.dt}:</span></div><i>${T.ins}</i>${p.items.map((it,i)=>{const t=it.topic!==last?S.topics.find(t=>t.name_en===it.topic):null;last=it.topic;return (t?`<div class="ppt">${E(as&&t.name_as||t.name_en)}</div>`:'')+qHtml(R.bank.get(it.id),i+1,p.medium)}).join('')}<div class="pph">— ${T.end} —</div></td></tr></tbody></table></div>`}).join('');
    }
    $('pkDiscDlg')?.remove();
    await qbOpenPrintWindow(`PK Remedial Class ${cls}${key?' keys':''}${ps.length===1?' '+ps[0].s.full_name:''}`,html,PP_CSS+'#qbPrintStage .rmt{width:100%;border-collapse:collapse}#qbPrintStage .rmt>thead>tr>td,#qbPrintStage .rmt>tbody>tr>td{padding:0;border:0}#qbPrintStage .rmh{display:flex;justify-content:space-between;gap:12px;border:1.5px solid #000;padding:4px 8px;margin-bottom:8px}');
  }catch(e){fail(e,'Could not print')}
};
window.pkRmDelete=async function(id){
  const p=R.papers.find(p=>p.id===id);if(!p||!confirm(p.marked==null?`Delete the Round ${p.round} paper? Do this only if the student has not written it.`:`Delete Round ${p.round} with its result (${p.score}/${p.items.length})?`))return;
  try{const {error}=await sb.from('pk_remedial').delete().eq('id',id).eq('teacher_id',teacher.id);if(error)throw error;await loadRemedial();pkRmOpen(p.student_id)}catch(e){fail(e,'Could not delete')}
};

/* results */
async function saveMarks(list,date){
  for(const {p,marked} of list){const score=p.items.filter((it,i)=>marked[i]===it.answer).length;
    const {error}=await sb.from('pk_remedial').update({marked,score,tested_at:(date||today())+'T12:00:00+05:30'}).eq('id',p.id).eq('teacher_id',teacher.id);if(error)throw error}
  await loadRemedial();
}
window.pkRmType=function(id){
  const p=R.papers.find(p=>p.id===id);
  $('pkRmTypeBox').innerHTML=`<div class="notice" style="margin-top:10px"><b>Round ${p.round}:</b> type the ${p.items.length} answers in order. Use A, B, C, D and - for blank.<input id="pkRmAns" maxlength="${p.items.length*2}" value="${p.marked||''}" style="letter-spacing:4px;text-transform:uppercase;font-family:monospace" oninput="pkRmCount(${p.items.length})"><div class="actions" style="margin-top:8px"><button onclick="pkRmTypeSave('${id}')">Save result</button><span id="pkRmCnt" class="small muted"></span></div></div>`;pkRmCount(p.items.length);$('pkRmAns').focus();
};
const typed=()=>$('pkRmAns').value.toUpperCase().replace(/[\s,]/g,'').replace(/[–—−]/g,'-');
window.pkRmCount=n=>{$('pkRmCnt').textContent=`${typed().length} of ${n}`};
window.pkRmTypeSave=async function(id){
  const p=R.papers.find(p=>p.id===id),v=typed();if(v.length!==p.items.length||/[^ABCD*-]/.test(v))return say(`Please type exactly ${p.items.length} answers using A, B, C, D or -`);
  try{await saveMarks([{p,marked:v}],p.tested_at?String(p.tested_at).slice(0,10):'');say('Result saved.');pkRmOpen(p.student_id)}catch(e){fail(e,'Could not save the result')}
};
window.pkRmRead=async function(ev){
  const f=ev.target.files?.[0];if(!f)return;R.rows=[];
  try{
    if(!window.XLSX)await skhLib('xlsx');
    const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:'',raw:false});
    const byRoll=new Map();(students||[]).filter(inSel).forEach(s=>{const r=String(s.roll_no||'').trim();if(r)byRoll.set(r,(byRoll.get(r)||[]).concat(s))});
    const bad={un:[],dbl:[],rep:[],none:[],few:[],more:[]},seen=new Set();
    raw.forEach(row=>{
      const H={};Object.keys(row).forEach(k=>H[String(k).trim().toLowerCase().replace(/\s+/g,' ')]=row[k]);
      const roll=String(H['roll no']||H['roll']||H['roll number']||'').trim();if(!roll)return;
      let list=byRoll.get(roll);if(!list)return bad.un.push(roll);
      if(list.length>1){const w=list.filter(s=>papersOf(s.id).length);if(w.length!==1)return bad.dbl.push(roll);list=w}
      if(seen.has(roll))return bad.rep.push(roll);seen.add(roll);
      const ps=papersOf(list[0].id),p=ps.find(p=>p.marked==null)||ps[ps.length-1];if(!p)return bad.none.push(roll);
      const val=i=>H[`q ${i} options`]??H[`q${i} options`],norm=v=>{const m=String(v??'').trim().toUpperCase();return m===''||m==='-'?'-':L.includes(m)?m:'*'};
      if(p.items.some((_,i)=>val(i+1)===undefined))return bad.few.push(roll);
      const marked=p.items.map((_,i)=>norm(val(i+1))).join('');
      for(let i=p.items.length+1;i<=MAXQ;i++)if(val(i)!==undefined&&norm(val(i))!=='-'){bad.more.push(roll);break}
      R.rows.push({s:list[0],p,marked,score:p.items.filter((it,i)=>marked[i]===it.answer).length});
    });
    const warn=(t,v)=>v.length?`<div class="notice" style="margin-top:8px"><b>${t}</b> ${E(v.join(', '))}</div>`:'',again=R.rows.filter(r=>r.p.marked!=null);
    $('pkRmPrev').innerHTML=`<div class="success"><b>${R.rows.length}</b> student(s) ready.</div>${warn('A result is already saved for the last round; it will be replaced:',again.map(r=>r.s.roll_no))}${warn('Marks were found after the last question. The student may have used another student’s paper; please check:',bad.more)}${warn('No remedial paper was made for (skipped):',bad.none)}${warn('Roll numbers not found (skipped):',bad.un)}${warn('Same Roll No in more than one class; choose the class above (skipped):',[...new Set(bad.dbl)])}${warn('Roll No repeated (only the first row is used):',bad.rep)}${warn('The file has fewer “Q n Options” columns than the paper (skipped):',bad.few)}
    <div style="overflow:auto;max-height:280px;margin-top:8px"><table><thead><tr><th>Roll</th><th>Name</th><th>Round</th><th>Marks</th></tr></thead><tbody>${R.rows.map(r=>`<tr><td>${E(r.s.roll_no)}</td><td>${E(r.s.full_name)}</td><td>${r.p.round}</td><td>${r.score}/${r.p.items.length}</td></tr>`).join('')}</tbody></table></div><div class="actions" style="margin-top:10px"><button id="pkRmSave" onclick="pkRmSaveAll()" ${R.rows.length?'':'disabled'}>✅ Save ${R.rows.length} result(s)</button></div>`;
  }catch(e){console.error(e);$('pkRmPrev').innerHTML=`<div class="notice">Could not read the file: ${E(e.message||e)}</div>`}
};
window.pkRmSaveAll=async function(){
  if(!R.rows.length)return;$('pkRmSave').disabled=true;const n=R.rows.length;
  try{await saveMarks(R.rows,$('pkRmDate').value);R.rows=[];say(`${n} remedial result(s) saved.`);drawStudents()}catch(e){fail(e,'Could not save the results');if($('pkRmSave'))$('pkRmSave').disabled=false}
};

/* ---------- Class discussion PDF (big pages for projector / smart board / A4) ---------- */
window.pkDiscussion=function(){
  const list=latest();if(!list.length)return say('Upload the OMR result first, then create the discussion PDF.');
  const old=$('pkDiscDlg');if(old)old.remove();
  const d=document.createElement('div');d.id='pkDiscDlg';
  d.style.cssText='position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
  const opt=(id,t,c)=>`<label style="display:flex;gap:8px;align-items:center;margin:4px 0"><input id="${id}" type="checkbox" style="width:auto" ${c?'checked':''}> ${t}</label>`;
  d.innerHTML=`<div class="card" style="max-width:560px;width:100%;margin:0;max-height:92vh;overflow:auto"><h2 style="margin-top:0">📽 Class discussion PDF</h2>
  <p class="small muted" style="margin-top:0">One big page per question: how many chose each option, the question number in every set, and who was wrong, skipped or right. ${list.length} student(s) are included (latest result of each). In the print window choose “Save as PDF”.</p>
  <label>Page shape</label><select id="pdShape"><option value="wide">16:9 widescreen (projector / smart board)</option><option value="a4">A4 landscape</option></select>
  <label>Medium</label><select id="pdLang"><option value="EN">English</option><option value="AS">Assamese</option><option value="BOTH">English + Assamese</option></select>
  <label>Questions</label><select id="pdWhich"><option value="mist">Only questions someone got wrong or skipped</option><option value="all">All questions</option></select>
  <label>Order</label><select id="pdOrder"><option value="most">Most mistakes first</option><option value="paper">Paper order (Set A numbering)</option></select>
  <div style="margin-top:6px">${opt('pdAns','Mark the correct answer',1)}${opt('pdCount','Show how many chose each option',1)}${opt('pdNames','Show names of students who were wrong / skipped',1)}${opt('pdRight','Show names of students who answered correctly',0)}${opt('pdSum','Add a topic-wise result page at the start',1)}${opt('pdAnsPage','Add an answer page after each question',0)}${opt('pdSpace','Leave writing space on the question page (pen tablet)',0)}</div>
  <div style="margin-top:8px;padding:8px;background:#f8fafc;border-radius:8px">${opt('pdTwo','<b>Large class: 2 pages for each question</b>',0)}<div class="small muted" style="margin-left:26px">Page 1: question, options and names of students. Page 2: only the question and options, answer not marked, for discussion.</div></div>
  <div class="actions" style="margin-top:14px"><button onclick="pkDiscGo()">📽 Create PDF</button><button class="secondary" onclick="document.getElementById('pkDiscDlg').remove()">Cancel</button></div><div id="pdMsg" class="small muted"></div></div>`;
  document.body.appendChild(d);
};
window.pkDiscGo=async function(){
  const cfg={shape:$('pdShape').value,lang:$('pdLang').value,which:$('pdWhich').value,order:$('pdOrder').value,ans:$('pdAns').checked,count:$('pdCount').checked,names:$('pdNames').checked,right:$('pdRight').checked,sum:$('pdSum').checked,ansPage:$('pdAnsPage').checked,space:$('pdSpace').checked,two:$('pdTwo').checked};
  try{
    const html=pkDiscHtml(latest(),cfg);
    if(!html)return $('pdMsg').textContent='No question matches (nobody got any wrong?). Choose “All questions”.';
    $('pkDiscDlg').remove();
    const extra=cfg.shape==='a4'?'@page{size:297mm 210mm;margin:0}#qbPrintStage .dq-page{height:210mm}':'';
    await qbOpenPrintWindow(`PK Discussion Class ${S.test.class_level} ${S.test.set_name}`,html,(typeof DD_CSS!=='undefined'?DD_CSS:'')+(window.spDiscCss||'')+PKD_CSS+extra);
  }catch(e){fail(e,'Could not make the discussion PDF')}
};
const PKD_CSS=`#qbPrintStage .dq-opt.ok .bar i{background:#1a9b4b}#qbPrintStage .dq-write.pk{flex:1;min-height:12mm;margin-top:10px;border:2px dashed #b9c4d3;border-radius:10px}
#qbPrintStage .dq-tag{display:inline-block;background:#e0a526;color:#fff;border-radius:6px;padding:0 10px;font-size:.8em}`;
function pkDiscHtml(list,cfg){
  const lang=cfg.lang,N=list.length,tot=S.qs.length;
  const nm=x=>`${E(x.s.roll_no||'')} ${E(String(x.s.full_name||'').split(' ')[0])}`;
  const codes=S.test.sets?L.filter(c=>S.test.sets[c]):['A'];
  const pos=new Map(codes.map(c=>[c,new Map(orderOf(c).map((q,i)=>[q.id,i+1]))]));
  const tn=new Map(S.topics.map(t=>[t.id,lang==='AS'?(t.name_as||t.name_en):t.name_en]));
  const bi=(en,as)=>typeof ddBi==='function'?ddBi(lang,en,as):math(lang==='AS'?(as||en):(en||as));
  let items=S.qs.map((q,i)=>{
    const right=[],wrong=[],skipped=[],cnt={A:0,B:0,C:0,D:0,'*':0,'-':0};
    list.forEach(x=>{const m=String(x.a.marked||'')[i]||'-';cnt[m]=(cnt[m]||0)+1;
      if(m===q.answer)right.push(x);else if(m==='-')skipped.push(x);else wrong.push({x,m})});
    const used=[...new Set(list.map(x=>x.a.set_code||'A'))].sort();
    const setNos=used.filter(c=>pos.has(c)).map(c=>[c,pos.get(c).get(q.id)]);
    return {q,i,right,wrong,skipped,cnt,setNos,bad:wrong.length+skipped.length};
  });
  if(cfg.which==='mist')items=items.filter(x=>x.bad>0);
  if(cfg.order==='most')items.sort((a,b)=>b.bad-a.bad||a.q.q_no-b.q.q_no);
  if(!items.length)return '';
  const pages=[],avg=(list.reduce((a,x)=>a+x.r.percent,0)/N).toFixed(1);
  pages.push(`<div class="dq-page"><div class="dq-title"><div class="brand">SWARUP SIR'S KNOWLEDGE HUB</div><h1>${isCalc()?'Calculation Skills Test':'Previous-knowledge Test'} — Discussion</h1><p>Class ${E(S.test.class_level)} · ${E(S.test.set_name)}</p><p>${N} student${N===1?'':'s'} · class average ${avg}%</p><p>${items.length} question${items.length===1?'':'s'} to discuss</p></div></div>`);
  if(cfg.sum){
    const rows=classData().topics;
    pages.push(`<div class="dq-page"><div class="dq-top"><span>Topic-wise result</span><span>${N} students</span></div><table class="dq-sum"><thead><tr><th>Topic</th><th>% correct</th><th class="pb"></th></tr></thead><tbody>${rows.map(o=>`<tr><td>${E(tn.get(o.t.id)||o.t.name_en)}</td><td><b>${o.avg}%</b></td><td class="pb"><span style="width:${o.avg}%;background:${o.avg<40?'#c0392b':o.avg<70?'#e0a526':'#1a9b4b'}"></span></td></tr>`).join('')}</tbody></table></div>`);
  }
  const page=(it,plain,answerOnly)=>{
    const q=it.q,op=(lang==='AS'&&q.options_as?.[0]?q.options_as:(q.options_en?.[0]?q.options_en:q.options_as))||[];
    const textEn=q.question_en,textAs=q.question_as,qt=bi(textEn,textAs);
    const img=[lang==='AS'?q.image_as:q.image_en,q.image_en,q.image_as,q.image_url,q.image].map(v=>String(v==null?'':v).trim()).find(v=>v&&v!=='null'&&v!=='undefined'),hasImg=!!img;
    const fig=hasImg?`<div class="dq-fig" style="width:${cfg.shape==='a4'?'9cm':'8.5cm'}"><img src="${String(img).replace(/"/g,'&quot;')}" alt="Figure" style="display:block;width:100%;height:auto;max-height:${cfg.shape==='a4'?'8cm':'6.2cm'};object-fit:contain"></div>`:'';
    const raw=v=>String(v??'').replace(/<[^>]+>/g,'');
    const len=raw(textEn||textAs).length+op.reduce((s,o)=>s+raw(o).length*0.55,0),fs=typeof ddFs==='function'?ddFs(len*1.45,hasImg):'fs2';
    const showAns=!plain&&cfg.ans||answerOnly;
    const optHtml=`<div class="dq-opts">${op.map((o,k)=>{const lab=L[k],ok=showAns&&lab===it.q.answer,c=it.cnt[lab]||0;
      return `<div class="dq-opt ${ok?'ok':''}"><div class="ot"><b>${lab}.</b>${math(o)}${ok?' ✔':''}${!plain&&!answerOnly&&cfg.count?`<span class="bar"><i style="width:${pct(c,N)}%"></i></span>`:''}</div>${!plain&&!answerOnly&&cfg.count?`<div class="cnt">${c}<br>${pct(c,N)}%</div>`:''}</div>`}).join('')}</div>`;
    const names=(cls,lab,a,withOpt)=>a.length?`<div class="row"><span class="tag ${cls}">${lab} ${a.length}</span><div class="nm">${a.map(o=>{const x=o.x||o;return `<span>${nm(x)}${withOpt?' ('+(o.m==='*'?'more than one':E(o.m))+')':''}</span>`}).join('')}</div></div>`:'';
    const people=!plain&&!answerOnly&&(cfg.names||cfg.right)?`<div class="dq-people">${cfg.names?names('w','✖ Wrong',it.wrong,true)+names('s','➖ Skipped',it.skipped,false):''}${cfg.right?names('r','✔ Correct',it.right,false):''}</div>`:'';
    const setTxt=it.setNos.map(([c,n])=>(S.test.sets?`Set ${c} `:'')+`Q${n}`).join(' · ');
    const tag=E(tn.get(q.topic_id)||'');
    const write=plain?'<div class="dq-write pk"></div>':(cfg.space&&!people?'<div class="dq-write pk"></div>':'');
    const stat=`${pct(it.right.length,N)}% correct (${it.right.length}/${N})`;
    return `<div class="dq-page ${fs}"><div class="dq-top${answerOnly?' ans':''}"><span>${tag}</span><span>${answerOnly?'ANSWER · ':''}${setTxt}${plain?' &nbsp;·&nbsp; <span class="dq-tag">Discussion</span>':` &nbsp;·&nbsp; <span class="dq-stat">${stat}</span>`}</span></div><div class="dq-main">${fig}<div class="dq-q"><span class="dq-num">${q.q_no}.</span>${qt}</div>${optHtml}${answerOnly?`<div><span class="dq-badge">Answer: ${E(q.answer)}</span></div>`:''}</div>${people}${write}</div>`;
  };
  items.forEach(it=>{
    pages.push(page(it,false,false));
    if(cfg.two)pages.push(page(it,true,false));
    if(cfg.ansPage)pages.push(page(it,false,true));
  });
  return pages.join('');
}

})();
