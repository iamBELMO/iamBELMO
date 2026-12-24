import React,{useState,useRef,useEffect} from 'react';
import {boards,c5} from './firmware';
import {promptFor,parsePlan,responseText,Result,allowed,planSchema} from './ai-plan';
import AIWiring from './AIWiring';
type SDK={ai:{chat:(p:string,o:Record<string,unknown>)=>Promise<unknown>},auth:{isSignedIn:()=>boolean;signIn:()=>Promise<unknown>}};
declare global{interface Window{puter?:SDK}}
let pending:Promise<SDK>|null=null;
function sdk():Promise<SDK>{
 if(window.puter?.ai)return Promise.resolve(window.puter);
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const tag=document.createElement('script');tag.src='https://js.puter.com/v2/';tag.async=true;
  let timer=window.setTimeout(()=>fail(),12000);
  function fail(){clearTimeout(timer);tag.remove();pending=null;reject(Error('تعذّر تحميل خدمة Puter. استخدم خيار ChatGPT اليدوي أو أعد المحاولة.'))}
  tag.onerror=fail;tag.onload=()=>{clearTimeout(timer);if(window.puter?.ai)resolve(window.puter);else fail()};document.head.appendChild(tag);
 });return pending;
}
function saveFile(name:string,src:string,mime='text/plain'){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([src],{type:mime}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
type Saved={id:string;idea:string;board:string;raw:string;title:string};
function saved():Saved[]{try{const a:unknown=JSON.parse(localStorage.getItem('belmo_ai_projects_v1')||'[]');if(!Array.isArray(a))return [];return a.filter(v=>v&&typeof v.idea==='string'&&v.idea.length<=1800&&typeof v.raw==='string'&&typeof v.id==='string'&&typeof v.title==='string'&&allowed[v.board]&&v.raw.length<100000).slice(0,12)}catch{return []}}
const suggestions=['نظام ري للنباتات مع قياس رطوبة التربة ومضخة صغيرة 5V، وسجل القراءات على OLED','محطة طقس بشاشة OLED وحساس BME280 وتخزين القراءات عبر Serial','عداد أشخاص بحساسَي IR وشاشة لإظهار عدد الداخلين والخارجين','منبه اقتراب مع حساس HC-SR04 وLED وBuzzer'];
export default function AILab(){
 const [idea,I]=useState(''),[board,B]=useState(c5),[bound,BB]=useState(c5),[boundIdea,BI]=useState(''),[busy,U]=useState(''),[ready,RD]=useState(false),[result,R]=useState<Result|null>(null),[raw,RAW]=useState(''),[manual,MAN]=useState(false),[input,IN]=useState(''),[error,E]=useState(''),[notice,N]=useState(''),[tab,T]=useState(0),[check,C]=useState<string[]>([]),[projects,P]=useState(saved),[show,S]=useState(false);
 const controller=useRef<AbortController|null>(null), alive=useRef(true), lock=useRef(false), out=useRef<HTMLDivElement>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;controller.current?.abort()}},[]);
 const enabled=idea.trim().length>=8&&!!allowed[board]&&!busy;
 function clear(){E('');N('')}
 function invalidate(){R(null);RAW('');C([]);clear()}
 function revise(v:string){I(v);invalidate()}
 function receive(text:string,b:string,q:string){
  if(!alive.current)return;
  try{const v=parsePlan(text,b);R(v);RAW(text);BB(b);BI(q);T(0);C([]);E('');setTimeout(()=>out.current?.scrollIntoView({behavior:'smooth',block:'start'}),80)}catch(e){E((e as Error).message);R(null);RAW(text)}
 }
 async function prepare(){
  if(lock.current)return;lock.current=true;clear();U('جاري تهيئة الاتصال…');
  try{await sdk();if(alive.current){RD(true);N('الاتصال جاهز. اضغط توليد المشروع للبدء.')}}catch(e){if(alive.current)E((e as Error).message)}finally{lock.current=false;if(alive.current)U('')}
 }
 async function generate(repair=false){
  if(!enabled||lock.current)return;
  if(!window.puter){await prepare();return;}lock.current=true;clear();U('جاري الاتصال بالنموذج…');
  const c=new AbortController();controller.current=c;let timer:number|undefined;
  const b=board,q=idea.trim(),feedback=repair&&result?result.errors.join('\n'):'';
  try{
   const api=window.puter;
   if(!api.auth.isSignedIn())await api.auth.signIn();
   if(c.signal.aborted||!alive.current)return;
   U('الذكاء الاصطناعي يصمم الدائرة ويكتب الكود…');
   timer=window.setTimeout(()=>c.abort(),110000);
   const response=await api.ai.chat(promptFor(q,b,feedback),{model:'gpt-5-mini',normalize:true,stream:false,reasoning_effort:"low",outputFormat:{type:"json_schema",name:"belmo_esp_project",schema:planSchema,strict:true},max_tokens:11000,signal:c.signal});
   if(c.signal.aborted||!alive.current)throw Error('تم إيقاف الطلب أو انتهت المهلة.');
   receive(responseText(response),b,q);
  }catch(e:any){if(alive.current)E(c.signal.aborted?'تم إلغاء الطلب. قد يكون المزود بدأ بحساب الاستعمال.':('تعذر التوليد لدى Puter: '+String(e?.message||e?.error?.message||'راجع تسجيل الدخول والحصة المتاحة أو استخدم الاستيراد اليدوي.').slice(0,240)))}finally{if(timer)clearTimeout(timer);controller.current=null;lock.current=false;if(alive.current)U('')}
 }
 async function copy(txt:string){try{await navigator.clipboard.writeText(txt);N('تم النسخ.')}catch{window.prompt('انسخ النص',txt)}}
 function save(){if(!result||result.plan.status!=='ready'||result.errors.length)return;const item={id:Date.now().toString(),idea:boundIdea,board:bound,raw,title:result.plan.title};try{const all=[item,...projects.filter(p=>p.raw!==raw)].slice(0,12);localStorage.setItem('belmo_ai_projects_v1',JSON.stringify(all));P(all);N('تم حفظ المشروع محليًا.')}catch{E('التخزين المحلي غير متاح. نزّل نسخة JSON بدلًا من ذلك.')}}
 function remove(id:string){const all=projects.filter(p=>p.id!==id);try{localStorage.setItem('belmo_ai_projects_v1',JSON.stringify(all));P(all)}catch{E('تعذّر حذف المشروع المحلي.')}}
 const p=result?.plan,ok=!!p&&p.status==='ready'&&result!.errors.length===0; 
 return <section className="ai-lab">
 <div className="ai-head"><div><small>AI PROJECT DESIGNER</small><h1>حوّل فكرتك إلى دائرة</h1><p>اكتب المشروع كما تتخيله. النموذج يختار القطع ويولّد خريطة التوصيل وكود Arduino جديدًا بناءً على فكرتك.</p></div><div className="ai-orbit" aria-hidden="true"><b>AI</b></div></div>
 <div className="ai-compose"><label htmlFor="project-idea">وصف المشروع</label><textarea id="project-idea" value={idea} disabled={!!busy} onChange={e=>revise(e.target.value)} placeholder="مثلاً بدي أعمل نظام ري يقرأ رطوبة التربة ويشغّل مضخة 5V ويعرض النسبة على الشاشة…" rows={4} maxLength={1800}/><div className="ai-chips">{suggestions.map((s,i)=><button key={s} disabled={!!busy} onClick={()=>revise(s)}>{['ري ذكي','محطة طقس','عداد أشخاص','حساس اقتراب'][i]}</button>)}</div>
 <label className="ai-board">لوحة التطوير<select disabled={!!busy} dir="ltr" value={board} onChange={e=>{B(e.target.value);invalidate()}}>{Object.keys(boards).map(b=><option key={b}>{b}</option>)}</select></label>
 <p className="provider-note">التوليد الفعلي عبر Puter (GPT-5 Mini). يتطلب اتصالًا بحساب Puter وحصة متاحة لكل مستخدم. له حصة مجانية محدودة وقد يطلب ترقية عند نفادها. وصف الفكرة يُرسل إلى المزوّد عند التوليد، فلا تكتب مفاتيح أو كلمات مرور.</p>
 <div className="row"><button className="accent ai-generate" disabled={!enabled} onClick={()=>generate()}>{ready?'ولّد المشروع بالذكاء الاصطناعي':'اتصل بالذكاء الاصطناعي'}</button><button onClick={()=>MAN(!manual)} disabled={!!busy}>{manual?'إخفاء الاستيراد':'استخدام ChatGPT يدويًا'}</button><button onClick={()=>S(!show)} disabled={!!busy}>مشاريعي المخصصة ({projects.length})</button></div>
 {busy&&<div className="ai-wait" role="status"><span className="spin"/>{busy}<button onClick={()=>{controller.current?.abort();N('طلب الإلغاء؛ انتظر انتهاء الاتصال.')}}>إلغاء الطلب</button></div>}
 </div>
 {manual&&<div className="ai-panel"><h2>بدون حساب Puter</h2><p>انسخ طلب التصميم إلى ChatGPT أو أي نموذج تستخدمه، ثم الصق رد JSON هنا. ستعمل نفس الرسومات وفحوص التوصيل والتنزيل. لا يتطلب هذا المسار اشتراك API من BELMO.</p><div className="row"><button disabled={!enabled} onClick={()=>copy(promptFor(idea.trim(),board))}>نسخ طلب التصميم</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">فتح ChatGPT</a></div><label htmlFor="json-import">رد النموذج (JSON)</label><textarea id="json-import" rows={4} maxLength={100000} value={input} onChange={e=>IN(e.target.value)} disabled={!!busy} placeholder="الصق استجابة JSON كاملة هنا" dir="ltr"/><button disabled={!enabled||!input.trim()} onClick={()=>receive(input,board,idea.trim())}>تحليل الرد ورسم الدائرة</button></div>}
 {show&&<div className="ai-panel"><h2>المشاريع المخصصة المحفوظة على هذا الجهاز</h2>{!projects.length&&<p>لا توجد مشاريع محفوظة بعد.</p>}{projects.map(s=><div key={s.id} className="row"><button disabled={!!busy} onClick={()=>{I(s.idea);B(s.board);receive(s.raw,s.board,s.idea)}}>{s.title}</button><button onClick={()=>remove(s.id)} disabled={!!busy}>حذف</button></div>)}</div>}
 {error&&<div className="ai-error" role="alert">{error}</div>}{notice&&<p role="status" className="ai-notice">{notice}</p>}
 <div ref={out}/>
 {p&&<div className="ai-output"><div className="ai-result-head"><div><small>{bound}</small><h2>{p.title}</h2><p>{p.summary}</p></div><span className={'status-pill '+(ok?'pass':'review')}>{ok?'مسودة جاهزة للمراجعة':p.status==='clarify'?'نحتاج تفاصيل':p.status==='unsupported'?'التصميم غير متاح':'راجع الأخطاء'}</span></div>
 {p.status!=='ready'?<><ul>{p.questions.map((x,i)=><li key={i}>{x}</li>)}</ul><p>عدّل وصف المشروع وأعد التوليد بعد تحديد التفاصيل.</p></>:<>
 {result!.errors.length>0&&<div className="ai-error"><h3>مشاكل يجب إصلاحها قبل تنزيل الكود</h3><ul>{result!.errors.map((e,i)=><li key={i}>{e}</li>)}</ul><div className="row"><button disabled={!enabled||!ready} onClick={()=>generate(true)}>اطلب من AI تصحيح التصميم</button><button disabled={!!busy} onClick={()=>copy(promptFor(idea,board,result!.errors.join('\n')))}>نسخ طلب التصحيح</button></div></div>}
 <nav className="ai-tabs">{['القطع','التوصيل','كود Arduino','خطوات التركيب'].map((name,i)=><button className={tab===i?'active':''} onClick={()=>T(i)} key={name}>{name}</button>)}</nav>
 <div className="ai-panel ai-output-panel">
 {tab===0&&<><div className="row"><h3>قائمة التجهيز</h3><span className="muted">{check.length} / {p.parts.length+p.extras.length+1}</span></div>{[{name:bound,quantity:'1',purpose:'لوحة التحكم',id:'board'},...p.parts.map(m=>({name:m.model,quantity:'1',purpose:m.purpose,id:m.id})),...p.extras.map((m,i)=>({...m,id:'extra'+i}))].map(m=><label className="item" key={m.id}><input type="checkbox" checked={check.includes(m.id)} onChange={()=>C(check.includes(m.id)?check.filter(x=>x!==m.id):[...check,m.id])}/><div><strong dir="ltr">{m.name}</strong><p>{m.purpose}</p></div><b dir="ltr">× {m.quantity}</b></label>)}</>}
 {tab===1&&(ok?<AIWiring key={raw} plan={p} board={bound}/>:<p>تم إيقاف الرسم لتنبيهك إلى الأخطاء. اطلب التصحيح أولًا.</p>)}
 {tab===2&&<><h3>البرنامج المولّد</h3><p>لم يُجمّع هذا الكود على Arduino CLI. استخدم Verify في Arduino IDE على اللابتوب، ثم Upload يدويًا بعد فحص التوصيلات.</p><div className="row"><button className="accent" disabled={!ok} onClick={()=>saveFile('BELMO_Custom.ino',p.code)}>تنزيل Arduino .ino</button><button disabled={!ok} onClick={()=>copy(p.code)}>نسخ الكود</button></div><pre dir="ltr">{p.code}</pre>{p.libraries.length>0&&<><h3>المكتبات المطلوبة</h3><ul>{p.libraries.map((s,i)=><li key={i} dir="ltr">{s}</li>)}</ul></>}</>}
 {tab===3&&<><h3>التركيب والاختبار</h3><p>افصل التغذية الخارجية. افحص الموديل والجهد وتيار الحمل مع مصادر القطع الأصلية. ابدأ بإخراج آمن دون حركة ثم ارفع الكود بنفسك من الكمبيوتر. لا تعتمد على الكود المولّد كنظام أمان.</p><ol>{p.steps.map((s,i)=><li key={i}>{s}</li>)}</ol></>}
 <div className="warn"><b>قبل التوصيل</b><ul>{result!.notes.concat(p.warnings).map((s,i)=><li key={i}>{s}</li>)}</ul></div>
 <div className="row"><button disabled={!ok} onClick={save}>حفظ المشروع</button><button disabled={!ok} onClick={()=>saveFile('BELMO_Custom.json',JSON.stringify(p,null,2),'application/json')}>تحميل المشروع JSON</button>{tab<3&&<button onClick={()=>T(tab+1)}>التالي</button>}</div>
 </div></>}
 </div>}
 </section>
}
