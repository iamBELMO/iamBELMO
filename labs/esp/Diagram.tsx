import React,{useState,useRef} from 'react';
type Point=[number,number];
const metal='url(#metal)',ink='#11243a',dark='#1b293b',gold='#eab85b';
function rect(x:number,y:number,w:number,h:number,c:string,r=5){return <rect x={x} y={y} width={w} height={h} fill={c} rx={r}/>}
function circle(x:number,y:number,r:number,c:string){return <circle cx={x} cy={y} r={r} fill={c}/>}
function label(x:number,y:number,s:string,size=15,c='white',anchor:'middle'|'start'|'end'='middle'){return <text x={x} y={y} fontSize={size} fontFamily="Arial,sans-serif" fontWeight="bold" fill={c} textAnchor={anchor}>{s}</text>}
function pin(x:number,y:number){return <>{circle(x,y,7,gold)}{circle(x,y,4,'#162538')}</>}
function resistor(x:number,y:number,ohm=1000){return <g>{rect(x-38,y-9,76,18,'#e1b47a',7)}{['#844329',ohm===15000?'#16803b':'#151515',ohm===1000?'#e54136':'#f68225','#844329'].map((c,i)=><rect key={i} x={x-26+i*15} y={y-9} width="6" height="18" fill={c}/>)}</g>}
export default function Diagram({board,parts,nets}:{board:string,parts:string[],nets:string[][]}){
 const [focus,set]=useState(-1),[zoom,Z]=useState(1),ref=useRef<SVGSVGElement>(null);
 const c5=board.includes('C5'),has=(x:string)=>parts.includes(x),power=has('SG90')||has('DC Motor')||has('HC-SR04');
 const anchors:Record<string,Point>={},art:React.ReactNode[]=[];
 const point=(k:string,x:number,y:number)=>{anchors[k]=[x,y];return pin(x,y)};
 const boardY=115;
 const side=c5?['3V3','RST','IO2','IO3','IO0','IO1','IO6','IO7','IO8','IO9','IO10','IO26','IO25','5V','GND']:Array.from(new Set(nets.map(n=>n[0])));
 const right=['GND','TX','RX','4','','15','27','','','NC','28','G','14','13','G'];
 art.push(<g key="esp">{rect(657,boardY,214,463,'#0d1724',13)}{rect(709,boardY-30,110,49,'#223344',3)}
 <path d="M720 112V96h13v12h14V96h14v12h14V96h14v12h13V96" fill="none" stroke="#928358" strokeWidth="3"/>
 {rect(708,141,112,155,metal)}{circle(720,154,4,'#344353')}{label(764,193,'ESP32',21,ink)}{label(764,219,board.split(' ')[0].replace('ESP32-',''),16,ink)}{label(764,272,'Wi-Fi',14,ink)}
 {side.map((s,i)=><g key={i}>{point(s,669,134+i*26)}{label(682,139+i*26,s.replace('IO',''),13,'white','start')}</g>)}
 {c5&&right.map((s,i)=><g key={i}>{pin(859,134+i*26)}{label(846,139+i*26,s,12,'#a1b1bc','end')}</g>)}
 {rect(732,320,63,70,'#334257')}{Array.from({length:6},(_,i)=><g key={i}>{rect(721,324+i*11,12,6,metal)}{rect(795,324+i*11,12,6,metal)}</g>)}
 {c5&&<>{rect(749,409,32,32,'white')}{circle(765,425,11,has('RGB')?'#40efd6':'#b3bcc1')}{label(765,458,'RGB · IO27',12)}</>}
 {[723,817].map((x,i)=><g key={x}>{rect(x-14,469,28,27,metal)}{circle(x,482,10,'#343942')}{label(x,511,i?'BOOT':'RST',10)}</g>)}
 {(c5?[715,813]:[765]).map((x,i)=><g key={x}>{rect(x-30,534,60,50,metal)}{rect(x-25,569,50,10,'#253545')}{label(x,529,c5&&!i?'UART':'USB',11)}</g>)}{label(764,613,board,15,ink)}</g>);
 let y=power?130:60;
 if(power)art.push(<g key="power">{rect(21,18,284,73,dark,10)}{label(163,47,'REGULATED  5 V  DC',18)}{label(170,72,'External supply',13,'#b2d4ef')}{point('PSU +',39,80)}{point('PSU −',76,80)}{label(39,63,'+',20,'#ff7a72')}{label(76,63,'−',20)}</g>);
 if(has('HC-SR04')){
 const a=y;art.push(<g key="hc" transform={undefined}>{rect(123,a,294,147,'#1163ab',9)}{label(270,a+24,'HC-SR04',18)}
 {[190,350].map((x,i)=><g key={x}>{circle(x,a+77,51,metal)}{circle(x,a+77,43,'#172432')}{circle(x,a+77,38,'url(#mesh)')}{circle(x,a+77,15,'#34404a')}{label(x,a+83,i?'R':'T',16,'#c9d4d9')}</g>)}
 {['VCC','TRIG','ECHO','GND'].map((s,i)=><g key={s}>{label(168+68*i,a+142,s,13)}{rect(165+68*i,a+147,6,19,gold)}{point('HC · '+s,168+68*i,a+167)}</g>)}
 {point('R1 · A',285,a+232)}{point('R1 · B',365,a+232)}{resistor(325,a+232,10000)}{label(325,a+219,'R1   10 kΩ',14,ink)}
 {point('J1',435,a+232)}{label(435,a+216,'J1',14,ink)}
 {point('R2 · A',365,a+288)}{point('R2 · B',285,a+288)}{resistor(325,a+288,15000)}{label(325,a+316,'R2   15 kΩ',14,ink)}</g>);y+=355}
 if(has('SG90')){
 const a=y;art.push(<g key="servo">{rect(135,a+44,245,28,'#146dcb')}{rect(164,a+15,182,136,'#1361b8',9)}{rect(172,a+32,166,108,'#2687df')}{rect(188,a+58,132,62,'#113562')}{label(254,a+84,'SG90',21)}{label(254,a+105,'MICRO SERVO',12,'#ffd054')}{circle(213,a+16,27,metal)}{rect(121,a+4,184,23,'#e6ebf0',10)}{circle(213,a+15,8,'#708094')}{[139,155,171,187,239,255,271,287].map(x=><g key={x}>{circle(x,a+15,3,'#718498')}</g>)}
 {['SIG','+5V','GND'].map((s,i)=><g key={s}><path d={'M346 '+(a+100+i*9)+' Q375 '+(a+100+i*9)+' 402 '+(a+58+i*33)} stroke={['#df7300','#e53c4e','#784937'][i]} strokeWidth="6" fill="none"/>{rect(396,a+42+i*33,78,32,dark,2)}{label(426,a+63+i*33,s,13)}{point('SG90 · '+s,470,a+58+i*33)}</g>)}</g>);y+=220}
 if(has('DC Motor')){
 const a=y;art.push(<g key="motor">
 {has('2WD')&&<>{rect(115,a+193,140,24,metal)}{rect(140,a+171,122,73,metal,14)}{rect(241,a+171,27,73,'#cc8635')}{label(192,a+211,'B · 5V',16,ink)}{point('Right · −',265,a+177)}{point('Right · +',265,a+198)}</>}{rect(115,a+116,159,34,metal)}{rect(140,a+81,122,103,metal,20)}{rect(241,a+81,27,103,'#cc8635')}{label(192,a+137,has('2WD')?'A · 5V':'DC 5V',16,ink)}{point('Motor · A',265,a+120)}{point('Motor · B',265,a+146)}
 {rect(316,a,202,214,'#1157a1',8)}{rect(396,a+57,42,101,dark)}{<text x="417" y={a+107} textAnchor="middle" fill="white" fontSize="14" transform={'rotate(-90 417 '+(a+107)+')'}>DRV8833</text>}
 {[['GND','VIN','VMM','GND','AOUT1','AOUT2','BOUT2','BOUT1'],['GND','SLP','FLT','BIN1','BIN2','AIN2','AIN1','GND']].map((col,j)=>col.map((s,i)=>{let x=j?506:328,yy=a+16+i*26;return <g key={i+j*8}>{s==='GND'&&(i!==0||j===1)?pin(x,yy):point('DRV · '+s,x,yy)}{label(x+(j?-32:32),yy+4,s,12)}</g>}))}{label(389,a+255,'Pololu #2130  •  label side',15,ink)}</g>);y+=300}
 if(has('SSD1306')){
 const a=y;art.push(<g key="oled">{rect(144,a+28,294,186,'#1959a2',8)}{rect(159,a+68,264,132,'#091620')}{label(291,a+139,'SSD1306',24,'#63cbe4')}{label(291,a+166,'128 × 64',14,'#63cbe4')}{['GND','VCC','SCL','SDA'].map((s,i)=><g key={s}>{label(181+i*73,a+57,s,14)}{point('OLED · '+s,181+i*73,a+28)}</g>)}</g>);y+=250}
 if(has('LED')){
 const a=y;art.push(<g key="led">{rect(217,a+48,70,80,'#e33146',30)}{rect(209,a+106,86,18,'#af2337')}{rect(230,a+65,10,31,'#ff8e8f')}{rect(229,a+124,5,48,metal)}{rect(271,a+124,5,22,metal)}{rect(274,a+142,75,5,metal)}{point('LED −',350,a+144)}{rect(229,a+171,125,4,metal)}{resistor(315,a+173)}{point('1 kΩ → LED +',357,a+173)}{label(318,a+201,'1 kΩ',15,ink)}{label(213,a+148,'+',19,ink)}{label(305,a+139,'−',19,ink)}</g>);y+=232}
 for(const part of ['Button','Reed'])if(has(part)){
 const a=y;art.push(<g key={part}>{rect(185,a+19,160,63,part==='Button'?dark:'#a1bfba',15)}{part==='Button'?circle(264,a+50,26,metal):rect(201,a+45,126,7,metal)}{label(264,a+110,part,17,ink)}{point(part+' · A',344,a+32)}{point(part+' · B',344,a+69)}</g>);y+=135}
 const height=Math.max(655,y+32);
 if(power)art.push(<g key="rails"><path d={'M39 80V'+(height-24)} stroke="#e53c4e" strokeWidth="5"/><path d={'M76 80V'+(height-24)} stroke="#4d627e" strokeWidth="5"/>{label(39,height-8,'+',19,ink)}{label(76,height-8,'−',19,ink)}</g>);
 const wires=nets.map(([a,b,c],i)=>{
 if(a==='IO27')return <g key={i}>{circle(765,425,7,'#bb73ff')}</g>;
 let [x,h]=anchors[a],[xx,hh]=anchors[b],d='';
 const supply=(s:string)=>s.startsWith('PSU');
 if(supply(a)||supply(b)){
 if(supply(a)){[xx,x]=[x,xx];h=anchors[b][1]}
 let route=h;
 if(a==='GND')route=100;
 if(b==='HC · VCC')route=h+12;
 if(a==='HC · GND')route=h+23;
 if(b.includes('SG90'))route=h+(b.endsWith('GND')?48:66);
 
 if(b.includes('OLED'))route=h-21;
 if(a==='GND')d='M'+x+' '+h+' H639 V'+route+' H'+xx;
 else if(b.includes('SG90')||b==='LED −'||b.endsWith(' · B'))d='M'+x+' '+h+' H'+(x+(b.endsWith('GND')?14:27))+' V'+(route===h?h+65:route)+' H'+xx;
 else d='M'+x+' '+h+' V'+route+' H'+xx;
 hh=route===h&&(b==='LED −'||b.endsWith(' · B'))?h+65:route;
 }else if(a.startsWith('IO')||a==='3V3'||a==='GND'){
 let lane=536+['IO0','IO8','IO9','IO10','IO6','3V3','IO3','IO2','GND'].indexOf(a)*11; if(!c5)lane=532+i*13;
 if(b.includes('OLED')){let offset=hh-(b.endsWith('SCL')?20:b.endsWith('VCC')?33:b.endsWith('GND')?46:7);d='M'+x+' '+h+' H'+lane+' V'+offset+' H'+xx+' V'+hh}
 else if(b==='HC · TRIG')d='M'+x+' '+h+' H'+lane+' V'+(hh+35)+' H'+xx+' V'+hh;
 else d='M'+x+' '+h+' H'+lane+' V'+hh+' H'+xx;
 }else if(a==='DRV · BOUT2')d='M'+x+' '+h+' H291 V'+hh+' H'+xx;
 else if(b==='IO1')d='M'+x+' '+h+' H520 V'+hh+' H'+xx;
 else if(a==='HC · ECHO')d='M'+x+' '+h+' V'+(hh-36)+' H'+xx+' V'+hh;
 else if(b==='R2 · A')d='M'+x+' '+h+' V'+hh+' H'+xx;
 else d='M'+x+' '+h+' L'+xx+' '+hh;
 return <g key={i} opacity={focus<0||focus===i?1:.14} strokeLinejoin="round"><path d={d} stroke="#f3f7f9" strokeWidth="8" fill="none"/><path d={d} stroke={c} strokeWidth={focus===i?6:4} fill="none"/>{circle(x,h,5,c)}{circle(xx,hh,5,c)}</g>
 });
 function download(){if(!ref.current)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(ref.current)],{type:'image/svg+xml'}));a.download='BELMO-wiring.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
 return <div className="drawing"><p>{c5?'وجّه الهوائي للأعلى ومنفذَي USB للأسفل. اتبع أرقام المنافذ المطبوعة.':'رسم وظيفي للوحة، مواقع أطرافها تقريبية. طابق أسماء GPIO المطبوعة.'} افصل التغذية قبل التركيب.</p>
 <div className="row"><button onClick={()=>Z(zoom===1?2.6:1)}>{zoom===1?'تكبير':'تصغير'}</button><button onClick={()=>set(-1)}>كل الأسلاك</button><button onClick={download}>حفظ SVG</button></div>
 <div style={{overflow:'auto',borderRadius:14,background:'#f2f6fa',direction:'ltr'}}><svg xmlns="http://www.w3.org/2000/svg" ref={ref} viewBox={'0 0 900 '+height} width={zoom*100+'%'} style={{display:'block',direction:'ltr'}}>
 <defs><linearGradient id="metal" x2="1" y2=".3">{['#8897a2','#fafafa','#bac5cd','#e8edef','#83949f'].map((s,i)=><stop key={s} offset={i/4} stopColor={s}/>)}</linearGradient><pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse">{circle(2,2,1.3,'#738597')}</pattern></defs>
 {rect(0,0,900,height,'#f2f6fa')}{art}{wires}</svg></div>
 <p>اضغط أي سلك في القائمة لعزله. نقطة الاتصال الملوّنة تعني وصلة، والتقاطع بلا نقطة لا يربط السلكين.</p>
 {power&&<p>غذِّ ESP عبر USB. استخدم مصدر 5V منظمًا مستقلًا للمكونات، مع أرضي مشترك وسكّتي توزيع. لا توصل الموجب إلى ESP. احسب التيار وفق تيار التوقف للمحركات.</p>}
 {has('HC-SR04')&&<p>HC-SR04 • لا توصل Echo مباشرة. R1 بقيمة 10 kΩ بين Echo و J1، وR2 بقيمة 15 kΩ بين J1 والأرضي. استخدم مقاومات 1%، والجهد الاسمي عند J1 يساوي 3V.</p>}
 {has('SG90')&&<p>SG90 • إشارة برتقالية، موجب أحمر وأرضي بني. تأكد أن نسختك تقبل إشارة 3.3V وتغذية 5V.</p>}
 {has('DC Motor')&&<p>المثال لمحرك DC بفرش 5V مع Pololu DRV8833 #2130. الرسم من جهة الكتابة، مع VIN على اليسار تحت GND. طابق أسماء الأرجل مع لوحة الشركة. تحقق من تيار التوقف والتبريد قبل التوصيل. لا توصل المحرك مباشرة باللوحة.</p>}
 {has('SSD1306')&&<p>الشاشة هنا بترتيب GND وVCC وSCL وSDA. تأكد من قبول 3.3V وتطابق الترتيب مع قطعتك.</p>}
 {nets.map(([a,b,c],i)=><button className="net" key={i} onClick={()=>set(focus===i?-1:i)} style={{borderRight:'5px solid '+c,opacity:focus<0||focus===i?1:.6}}>{a} ↔ {b}</button>)}</div>
}
