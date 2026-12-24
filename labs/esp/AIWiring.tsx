import React,{useRef,useState} from 'react';
import {Plan,Kind} from './ai-plan';
const palette=['#3c946f','#853cb6','#197ba5','#db8a14','#c13c79','#417bd4','#82621a','#277978','#954d30'];
function shape(kind:Kind,model:string,x:number,y:number){
 const name=model.toLowerCase();
 return <g transform={'translate('+x+' '+y+')'}>
 {kind==='motor'?<><rect x="5" y="18" width="61" height="45" rx="10" fill="#9daab4"/><rect x="52" y="18" width="17" height="45" fill="#ba8a38"/><rect x="-9" y="35" width="16" height="9" fill="#71818e"/></>:
 kind==='servo'?<><rect x="10" y="17" width="58" height="50" rx="5" fill="#277bbd"/><rect x="0" y="22" width="78" height="12" rx="3" fill="#1f5887"/><circle cx="36" cy="18" r="13" fill="#d5e0e7"/><rect x="10" y="13" width="59" height="8" rx="4" fill="#e5eaf0"/></>:
 kind==='display'?<><rect width="78" height="70" rx="5" fill="#2378b2"/><rect x="5" y="13" width="68" height="48" rx="4" fill="#091e2c"/><path d="M12 24h50m-50 11h35m-35 11h44" stroke="#51cfe3" strokeWidth="3"/></>:
 kind==='led'?<><rect x="25" y="0" width="31" height="44" rx="15" fill="#e94552"/><path d="M31 44v25m19-25v18" stroke="#82939e" strokeWidth="5"/></>:
 kind==='resistor'?<><path d="M0 35h78" stroke="#8797a2" strokeWidth="4"/><rect x="12" y="25" width="54" height="20" rx="9" fill="#d8ad76"/></>:
 kind==='sensor'&&/hc-sr04|ultrasonic/.test(name)?<><rect width="78" height="60" rx="5" fill="#256aac"/>{[21,57].map(n=><g key={n}><circle cx={n} cy="30" r="16" fill="#b4c4ce"/><circle cx={n} cy="30" r="12" fill="#1d3444" stroke="#647684" strokeDasharray="1 2" strokeWidth="4"/></g>)}</>:
 kind==='switch'?<><rect width="76" height="70" rx="5" fill="#48778c"/><rect x="8" y="6" width="61" height="57" rx="8" fill="#202f3b"/><circle cx="38" cy="34" r="20" fill="#afbac4"/></>:
 kind==='supply'?<><rect width="78" height="60" rx="5" fill="#293a4b"/><text x="39" y="36" fill="#d9e7f0" textAnchor="middle" fontSize="18">DC</text><circle cx="14" cy="60" r="5" fill="#c13d48"/><circle cx="61" cy="60" r="5" fill="#7a8491"/></>:
 <><rect width="78" height="70" rx="5" fill={kind==='driver'?'#17647b':'#276f64'}/><rect x="25" y="17" width="28" height="34" rx="3" fill="#26343e"/>{Array.from({length:7},(_,i)=><g key={i}><rect x="2" y={5+i*9} width="9" height="5" fill="#d3ac56"/><rect x="67" y={5+i*9} width="9" height="5" fill="#d3ac56"/></g>)}</>}
 </g>
}
export default function AIWiring({plan,board}:{plan:Plan;board:string}){
 const [focus,F]=useState(''),[zoom,Z]=useState(false),ref=useRef<SVGSVGElement>(null);
 const netMap=new Map<string,typeof plan.nets[number]>();
 for(const net of plan.nets)for(const e of net.endpoints)netMap.set(e,net);
 const color=(n:typeof plan.nets[number])=>n.kind==='ground'?'#526376':n.kind==='power'?'#d43b43':palette[plan.nets.indexOf(n)%palette.length];
 const pins=Array.from(netMap.keys()).filter(e=>e.startsWith('esp.')).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const leftW=265,rightW=338, middle=Math.max(230,plan.nets.length*15+50),rightX=leftW+middle,w=rightX+rightW+22;
 const boardH=Math.max(190,114+pins.length*28);
 let y=18;
 const points=new Map<string,[number,number]>();
 const boxes=plan.parts.map(p=>{
   const wired=p.terminals.filter(t=>netMap.has(p.id+'.'+t.name));
   const top=y,h=Math.max(124,67+wired.length*28);y+=h+24;
   return {p,wired,top,h};
 });
 const h=Math.max(y,boardH+40);
 const boardView=<g><rect x="16" y="18" width={leftW-16} height={boardH} rx="10" fill="#122735"/><rect x="28" y="31" width="92" height="77" rx="5" fill="#566a7b"/><path d="M40 52h68m-68 12h68" stroke="#cfb875" strokeWidth="3"/><rect x="46" y="100" width="56" height="16" rx="3" fill="#c5ced2"/><text x="136" y="50" fill="#ecfaff" fontSize="17" fontWeight="bold">ESP32</text><text x="136" y="73" fill="#88d7cb" fontSize="12">{board.split(' ')[0]}</text><text x="136" y="94" fill="#88d7cb" fontSize="11">USB · 3.3V logic</text>{pins.map((e,i)=>{let yy=126+i*28;points.set(e,[leftW,yy]);return <g key={e}><circle cx={leftW} cy={yy} r="6" fill={color(netMap.get(e)!)} stroke="white" strokeWidth="1.5"/><text x={leftW-12} y={yy+4} textAnchor="end" fill="white" fontSize="14">{e.slice(4)}</text></g>})}</g>;
 const pieces=boxes.map(({p,wired,top,h})=><g key={p.id}><rect x={rightX} y={top} width={rightW} height={h} rx="10" fill="#fff" stroke="#718696" strokeWidth="1.5"/><text x={rightX+16} y={top+24} fill="#0e2634" fontWeight="bold" fontSize="14">{p.model.length>37?p.model.slice(0,34)+'…':p.model}</text><text x={rightX+16} y={top+43} fill="#506775" fontSize="12">{p.id.toUpperCase()} · {p.kind}</text>{shape(p.kind,p.model,rightX+rightW-94,top+49)}{wired.map((t,i)=>{const yy=top+67+i*28,e=p.id+'.'+t.name;points.set(e,[rightX,yy]);return <g key={e}><circle cx={rightX} cy={yy} r="6" fill={color(netMap.get(e)!)} stroke="white" strokeWidth="1.5"/><text x={rightX+11} y={yy+4} fill="#1c3444" fontSize="13" fontWeight="bold">{t.name}</text><text x={rightX+149} y={yy+4} fill="#546b7c" fontSize="11">{netMap.get(e)!.id}</text></g>})}</g>);
 const wires=plan.nets.map((n,i)=>{let pts=n.endpoints.map(e=>points.get(e)).filter(Boolean) as [number,number][];if(pts.length<2)return null;const lane=leftW+25+i*15,min=Math.min(...pts.map(p=>p[1])),max=Math.max(...pts.map(p=>p[1])),c=color(n);return <g key={n.id} opacity={!focus||focus===n.id?1:.09}><path d={'M'+lane+' '+min+'V'+max} stroke={c} strokeWidth={focus===n.id?4:2.8} fill="none"/>{pts.map(([x,y],j)=><g key={j}><path d={'M'+x+' '+y+'H'+lane} stroke="#f0f4f6" strokeWidth="6"/><path d={'M'+x+' '+y+'H'+lane} stroke={c} strokeWidth={focus===n.id?4:2.8}/><circle cx={lane} cy={y} r="4" fill={c}/></g>)}</g>});
 function exportSvg(){if(!ref.current)return;const copy=ref.current.cloneNode(true) as SVGSVGElement;copy.setAttribute('width',String(w));copy.setAttribute('height',String(h));const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='BELMO_Custom_Wiring.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
 return <><p>رسم وظيفي حسب أسماء الأرجل. الرموز تقرّب شكل القطع، وترتيب الأرجل في الرسم لا يمثل ترتيبها الفعلي. استخدم رقم الموديل والكتابة المطبوعة قبل التوصيل.</p><div className="row"><button onClick={()=>Z(!zoom)}>{zoom?'تصغير':'تكبير الرسم'}</button><button onClick={()=>F('')}>جميع الأسلاك</button><button onClick={()=>{if(focus){F('');requestAnimationFrame(()=>exportSvg())}else exportSvg()}}>حفظ SVG</button></div><div className="ai-svg" dir="ltr"><svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 '+w+' '+h} width={zoom?w*1.2:'100%'} style={{display:'block',minWidth:zoom?w*1.2:540}}><rect width={w} height={h} fill="#f0f4f6"/>{boardView}{pieces}{wires}</svg></div>
 <div className="ai-netlist">{plan.nets.map(n=><button key={n.id} onClick={()=>F(focus===n.id?'':n.id)} className={'ai-net '+(focus===n.id?'selnet':'')} style={{borderRight:'5px solid '+color(n)}}><strong dir="ltr">{n.id.toUpperCase()} · {n.voltage} V · {n.endpoints.join(' ↔ ')}</strong><span>{n.note}</span></button>)}</div></>
}
