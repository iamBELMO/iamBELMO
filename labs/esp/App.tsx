import React,{useState} from 'react';
import Diagram from './Diagram';
import AILab from './AILab';
import Car from './Car';
import {make,profiles,ids,c5,boards,Id} from './firmware';
import './style.css';
const tabs=['القطع المطلوبة','التوصيل','كود Arduino','الرفع والتجربة'];
const tips=['قُدها من متصفّح الهاتف، وأضف حساسًا لإيقاف التقدّم قرب العوائق.','يتحرك ذراع خفيف عند اقتراب جسم من الحساس.','تضيء لمبة عند إغلاق التلامس المغناطيسي.','اقرأ المسافة بالسنتيمتر في Serial Monitor.','جرّب الاتجاهين من هاتفك عبر شبكة اللوحة.','اختبر ثلاث زوايا من الكمبيوتر.','تضيء LED عند الضغط على الزر.','اختبر الإضاءة المدمجة دون أسلاك إضافية.','اعرض وقت التشغيل بالثواني على شاشة صغيرة.'];
const titles=['2WD Rover','Mini Gate','Door Contact','Sonar','DC Bench','Servo Lab','Push Light','RGB Pulse','OLED Clock'];
type Conf={id:Id,guard:boolean,limit:number,speed:number,board:string};
const base:Conf={id:'car',guard:true,limit:25,speed:40,board:c5};
function fromLink():Conf{try{const [id,g,a,b,j]=location.hash.slice(1).split('.');let board=Object.keys(boards)[+j];if(!board||!['0','1'].includes(g))return base;make(id as Id,g==='1',+a,+b,board);return {id:id as Id,guard:g==='1',limit:+a,speed:+b,board}}catch{return base}}
function key(c:Conf){return [c.id,+c.guard,c.limit,c.speed,Object.keys(boards).indexOf(c.board)].join('.')}
function download(code:string,id:string){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([code],{type:'text/plain;charset=utf-8'}));a.download='BELMO_'+id+'.ino';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function saved():Conf[]{try{return JSON.parse(localStorage.getItem('belmo4')||'[]').filter((c:Conf)=>{try{return !!make(c.id,c.guard,c.limit,c.speed,c.board)}catch{return false}})}catch{return []}}
export default function App(){
 const [mode,MODE]=useState(!location.hash||location.hash.startsWith('#ai')?'ai':'library');
 const [c,set]=useState(fromLink),[tab,T]=useState(0),[q,Q]=useState(''),[msg,M]=useState(''),[list,L]=useState(saved),[open,O]=useState(false),[done,D]=useState<number[]>([]);
 const {id,guard,speed,limit,board}=c,i=ids.indexOf(id),m=make(id,guard,limit,speed,board);
 function update(a:Partial<Conf>){const n={...c,...a};set(n);history.replaceState(null,'','#'+key(n));M('');D([]);if(a.id){T(0);O(false);Q('')}}
 function choose(id:Id){update({...base,id})}
 function suggest(){
 let x=q.trim().toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');
 if(!x)return;
 const hc=/سونيك|سونك|مساف|ultrasonic|hc-?sr04/.test(x),servo=/سيرفو|servo|sg90/.test(x),car=/سيار|عربيه|car|rover/.test(x);
 if(/220|relay|ريليه|درون|drone|l298|stepper|brushless|سحب|كاميرا/.test(x)||car&&servo)return M('المزيج المطلوب غير مدعوم. اختر نموذجًا من القائمة وطابق القطع قبل التوصيل.');
 const match=car?'car':/بواب|gate/.test(x)||hc&&servo?'gate':servo?'servo':/شاش|oled|ssd1306/.test(x)?'oled':/باب|reed|منزل/.test(x)?'home':/محرك|موتور|ماتور|motor/.test(x)?'motor':hc?'range':/rgb|مدمج/.test(x)?'rgb':/led|ضو|زر|button/.test(x)?'light':null;
 if(!match)return M('ما لقينا نموذج مطابق. جرّب «سيارة» أو «بوابة بسيرفو وحساس مسافة».');
 update({...base,id:match,guard:!/بدون|بلا حساس/.test(x)});M('هذا أقرب نموذج من المكتبة. راجع قائمة القطع، فالاقتراح يدعم المكونات المذكورة فيها فقط.')
 }
 async function copy(txt:string){try{await navigator.clipboard.writeText(txt);M('تم النسخ')}catch{window.prompt('انسخ النص',txt)}}
 function save(next:Conf[]){try{localStorage.setItem('belmo4',JSON.stringify(next));L(next);M('تم تحديث المشاريع على هذا الجهاز')}catch{M('التخزين المحلي غير متاح. انسخ رابط التصميم.')}}
 const help=[guard?'ارفع العجلات عن الأرض. وجّه الحساس للأمام. يمنع البرنامج التقدّم إذا تعذرت القراءة أو وصلت للمسافة المحددة. الرجوع والالتفاف بلا حماية.':'ارفع العجلات أولاً. هذه النسخة لا تتحقق من العوائق.','جرّب ذراعًا خفيفًا دون حمل. ينتقل بين 45° و135° ويحافظ على آخر وضع عند فقد القراءة.','قرّب المغناطيس وأبعده، وتحقّق من تغيّر ضوء LED.','افتح Serial Monitor بسرعة 115200. تعني القراءة −1 أن القياس غير صالح.','ثبّت المحرك دون حمل ثم اختبر الاتجاهين.','أرسل 1 أو 2 أو 3 عبر Serial Monitor بسرعة 115200 لاختيار 45° أو 90° أو 135°.','اضغط الزر وتحقق من إضاءة المؤشر أثناء الضغط.','راقب وميض RGB كل نصف ثانية.','راقب زيادة عداد الثواني. تحقق من العنوان 0x3C عند غياب الصورة.'][i];
 return <main dir="rtl">
 <header><b dir="ltr"><i>◩</i> BELMO <em>ESP</em></b><button onClick={()=>{if(mode==='ai'){MODE('library');history.replaceState(null,'','#'+key(c));O(true)}else O(!open)}}>مشاريعي · {list.length}</button></header>
 <div className="studio-switch"><button className={mode==='ai'?'selected':''} onClick={()=>{MODE('ai');history.replaceState(null,'','#ai')}}>✦ مشروع بالذكاء الاصطناعي</button><button className={mode==='library'?'selected':''} onClick={()=>{MODE('library');history.replaceState(null,'','#'+key(c))}}>المشاريع الجاهزة</button></div>
 <div hidden={mode!=='ai'}><AILab/></div>
 <div hidden={mode!=='library'}>
 {open&&<section><h3>المحفوظ على هذا الجهاز</h3>{!list.length&&<p>احفظ أول تصميم للعودة إليه هنا.</p>}{list.map((v,j)=><div className="row" key={j}><button onClick={()=>update(v)}>{profiles[v.id]} · {v.board} {v.guard?' +':''} · {v.speed}% · {v.limit}cm</button><button onClick={()=>save(list.filter((_,k)=>j!==k))}>حذف</button></div>)}</section>}
 <form onSubmit={e=>{e.preventDefault();suggest()}}><input value={q} onChange={e=>Q(e.target.value)} placeholder="شو بدك تبني؟ جرّب سيارة أو بوابة بسيرفو" aria-label="فكرة المشروع" maxLength={160}/><button className="accent">ابحث في المشاريع</button></form>
 <div className="layout"><aside><small>مكتبة المشاريع</small><div className="library">{ids.map((v,j)=><button className={v===id?'sel':''} key={v} onClick={()=>choose(v)}><span dir="ltr">0{j+1}</span>{profiles[v]}</button>)}</div></aside>
 <article><div className="hero"><div><small dir="ltr">BELMO LABS　/　{titles[i]}</small><h1>{profiles[id]}</h1><p>{tips[i]}</p><div className="row"><button onClick={()=>save([c,...list.filter(v=>key(v)!==key(c))].slice(0,40))}>＋ حفظ</button><button onClick={()=>copy(location.href.split('#')[0]+'#'+key(c))}>نسخ الرابط ↗</button></div></div>{m.car?<Car guard={guard}/>:<div className="chip">{titles[i]}<br/><small>{board.split(' ')[0]}</small></div>}</div>
 <section className="setup"><label>اللوحة<select dir="ltr" value={board} onChange={e=>update({board:e.target.value})}>{Object.keys(boards).map(b=><option key={b} disabled={b!==c5&&!['light','home','oled'].includes(id)}>{b}</option>)}</select></label>
 {m.car&&<label className="check"><input type="checkbox" checked={guard} onChange={()=>update({guard:!guard})}/>حساس أمامي</label>}
 {m.motor&&<label>قدرة الدفع · {speed}%<input type="range" min="20" max="80" value={speed} onChange={e=>update({speed:+e.target.value})}/></label>}
 {m.hc&&id!=='range'&&<label>العتبة · {limit} سم<input type="range" min="10" max="80" value={limit} onChange={e=>update({limit:+e.target.value})}/></label>}</section>
 <nav>{tabs.map((t,j)=><button className={tab===j?'active':''} key={t} onClick={()=>{T(j);M('')}}>{t}</button>)}</nav>
 <section className="body" key={tab}>
 {tab===0&&<><div className="row"><h2>قائمة التجهيز</h2><small>{done.length} / {m.bom.length} جاهز</small></div>
 {m.bom.map(([name,num,note],j)=><label className="item" key={name}><input type="checkbox" checked={done.includes(j)} onChange={()=>D(done.includes(j)?done.filter(x=>x!==j):[...done,j])}/><div><strong dir="ltr">{name}</strong><p>{note}</p></div><b dir="ltr">{num} ×</b></label>)}</>}
 {tab===1&&<Diagram key={key(c)} parts={m.parts} board={board} nets={m.nets}/>}
 {tab===2&&<><h2>ملف المشروع</h2><p>التحميل من اللابتوب. راجع التوصيل قبل رفع الملف. أي تعديل يحتاج تنزيل نسخة جديدة.</p><div className="row"><button className="accent" onClick={()=>download(m.code,id)}>تنزيل .ino ↓</button><button onClick={()=>copy(m.code)}>نسخ الكود</button></div><pre dir="ltr">{m.code}</pre></>}
 {tab===3&&<><h2>من اللابتوب إلى اللوحة</h2><ol>
 <li>احتفظ بالكود القديم. رفع الملف سيستبدل برنامج اللوحة الحالي ويوقف اتصالها بتحكم V3.</li>
 <li>نزّل الملف على الكمبيوتر وافتحه في Arduino IDE. وافق على إنشاء مجلد بنفس الاسم. ثبّت esp32 by Espressif Systems من Boards Manager. استُخدم الإصدار 4.0.0 مع C5.</li>
 {id==='oled'&&<li>ثبّت Adafruit SSD1306 مع Adafruit GFX وAdafruit BusIO من Library Manager.</li>}
 <li>افصل التغذية الخارجية. وصّل USB بالكمبيوتر، واختر {board===c5?'ESP32C5 Dev Module مع USB CDC On Boot = Enabled':board} والمنفذ المناسب. اضغط Verify ثم Upload بنفسك.</li>
 <li>{help}</li>
 {m.motor&&<><li>افتح Serial Monitor بسرعة 115200 وأرسل ? لمعرفة كلمة مرور الشبكة الخاصة بهذه الجلسة. تتغير بعد كل إعادة تشغيل.</li><li>شغّل مصدر المحركات بعد تثبيت التجهيز. اتصل من الهاتف بشبكة BELMO-Drive وابقَ متصلًا دون إنترنت. افتح <bdi>http://192.168.4.1</bdi> واضغط باستمرار للحركة. الصفحة المحلية لمستخدم واحد.</li><li>ارفع إصبعك لاختبار التوقف. إذا انعكس اتجاه محرك افصل كل التغذية ثم بدّل طرفيه. عند أي خلل افصل تغذية المحركات فورًا.</li></>}
 </ol><button className="accent" onClick={()=>download(m.code,id)}>تنزيل ملف Arduino ↓</button></>}
 {m.power&&<div className="warn">افصل الطاقة قبل التوصيل. غذِّ اللوحة عبر USB والمكونات من مصدر 5V منظم بأرضي مشترك. لا توصل 5V إلى GPIO. {m.motor&&<>تحقق من تيار التوقف لكل محرك ومن مجموع الحمل. اختر محركات دون حد الدرايفر المستمر 1.2A للقناة مع هامش حراري، واستخدم مفتاح فصل فعلي. لا تمرر تيار المحركات عبر Breadboard. التوقف البرمجي ليس نظام أمان. <a href="https://www.pololu.com/product/2130">مواصفات الدرايفر</a></>}</div>}
 {tab<3&&<button className="next" onClick={()=>{T(tab+1);document.querySelector('nav')?.scrollIntoView()}}>التالي · {tabs[tab+1]} ←</button>}
 </section></article></div>
 {msg&&<button className="toast" role="status" onClick={()=>M('')}>{msg}　×</button>}
 </div>
 <footer> BELMO LABS　/　تصاميم تعليمية · طابق موديل كل قطعة قبل الشراء والتركيب.</footer></main>
}
