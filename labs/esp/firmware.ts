export const profiles={
 car:'سيارة بتحكّم لاسلكي',gate:'بوابة تستجيب للمسافة',home:'مؤشر إغلاق الباب',range:'قياس المسافة',motor:'محرك بسرعات قابلة للضبط',servo:'اختبار زاوية السيرفو',light:'إضاءة بزر ضغط',rgb:'وميض الإضاءة المدمجة',oled:'شاشة وقت التشغيل'
};
export type Id=keyof typeof profiles;
export const ids=Object.keys(profiles) as Id[];
export const boards:Record<string,number[]>={
 'ESP32-C5 DevKit V2.0':[6,10,2,3], 'ESP32-S3 DevKitC-1':[11,10,8,9],'ESP32 DevKitC V4 WROOM':[19,18,21,22],'ESP32-C3 DevKitM-1':[7,6,4,5],'ESP32-C6 DevKitC-1':[11,10,6,7],'ESP32-S2 Saola-1':[11,10,8,9]
};
export const c5=Object.keys(boards)[0];
export function make(id:Id,guard=true,limit=25,speed=40,board=c5){
 if(!Object.hasOwn(profiles,id)||!Object.hasOwn(boards,board)||![limit,speed].every(Number.isInteger)||limit<10||limit>80||speed<20||speed>80||typeof guard!=='boolean')throw Error('إعداد غير صالح');
 if(board!==c5&&!['home','light','oled'].includes(id))throw Error('يتطلب هذا التصميم لوحة C5');
 const car=id==='car',motor=car||id==='motor',servo=['servo','gate'].includes(id),hc=id==='range'||id==='gate'||car&&guard,power=motor||hc||servo;
 const [led,key,sda,scl]=boards[board],parts:string[]=[],nets:string[][]=[],bom:string[][]=[[board,'1','لوحة التحكم'],['USB data cable','1','التغذية ورفع الملف من الكمبيوتر'],['Jumper wires','طقم','أسلاك للإشارات فقط']];
 const g='#445875',v='#df3540',add=(a:string,b:string,c='#087cb9')=>nets.push([a,b,c]);
 if(power){bom.push(['Regulated 5V DC','1','مصدر مستقل مع مفتاح فصل، أسلاك وتوزيع يتحمّلان تيار الحمل'],['Power distribution','1','سكّتان منفصلتان للموجب والأرضي']);add('GND','PSU −',g)}
 if(hc){parts.push('HC-SR04');bom.push(['HC-SR04','1','حساس مسافة 5V'],['10 kΩ + 15 kΩ','1 + 1','مقاومتان بدقة 1% لتخفيض Echo'],['Breadboard','1','لتجميع نقطة J1 وإشارات الحساس فقط']);add('PSU +','HC · VCC',v);add('IO0','HC · TRIG','#008466');add('HC · ECHO','R1 · A','#d57800');add('R1 · B','J1','#a447b8');add('J1','IO1','#a447b8');add('J1','R2 · A','#a447b8');add('R2 · B','PSU −',g);add('HC · GND','PSU −',g)}
 if(servo){parts.push('SG90');bom.push(['SG90 · 5V','1','نسخة تقبل إشارة 3.3V مع ذراع تثبيت']);add('IO8','SG90 · SIG','#d76811');add('PSU +','SG90 · +5V',v);add('PSU −','SG90 · GND','#784937')}
 if(motor){parts.push('DC Motor');bom.push(['Brushed DC · 5V',car?'2':'1',car?'محركان بتروس متطابقان، A يسار وB يمين':'محرك صغير بفرش'],['Pololu DRV8833 #2130','1','يتحكم بالاتجاه والسرعة ويتحمل تيار المحرك ضمن مواصفاته']);add('IO9','DRV · AIN1');add('IO10','DRV · AIN2','#008779');add('PSU +','DRV · VIN',v);add('PSU −','DRV · GND',g);add('DRV · AOUT1','Motor · A');add('DRV · AOUT2','Motor · B','#b54476');
 if(car){parts.push('2WD');bom.push(['2WD chassis','1','هيكل وحوامل وبراغي'],['Wheels + caster','2 + 1','عجلتان وعجلة حرّة للتوازن']);add('IO2','DRV · BIN1','#7c43bf');add('IO3','DRV · BIN2','#b9620d');add('DRV · BOUT1','Right · +','#086c94');add('DRV · BOUT2','Right · −','#bc4f99')}}
 let code='#include <Arduino.h>\n';
 if(hc)code+=`const int TRIG=0, ECHO=1, threshold=${limit};
int readCm(){
  digitalWrite(TRIG,LOW); delayMicroseconds(3);
  digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW);
  unsigned long us=pulseIn(ECHO,HIGH,25000);
  return us>=116 && us<=23200 ? us/58 : -1;
}
void sonar(){pinMode(TRIG,OUTPUT); digitalWrite(TRIG,LOW); pinMode(ECHO,INPUT);}
`;
 if(motor)code+=drive(car,hc,speed);
 else if(servo)code+=`constexpr int servoPin=8;
void angle(int degrees){ledcWrite(servoPin,map(constrain(degrees,0,180),0,180,819,1638));}
void setup(){
 Serial.begin(115200); ${hc?'sonar();':''}
 if(!ledcAttach(servoPin,50,14)){Serial.println("PWM unavailable");while(true)delay(100);}
 angle(90);
}
void loop(){
 ${hc?'int cm=readCm(); Serial.println(cm); if(cm>0)angle(cm<threshold?135:45); delay(150);':'if(Serial.available()){int c=Serial.read(); if(c==49)angle(45); if(c==50)angle(90); if(c==51)angle(135);} delay(10);'}
}`;
 else if(hc)code+='void setup(){Serial.begin(115200); sonar();}\nvoid loop(){Serial.println(readCm()); delay(150);}';
 else if(id==='rgb'){parts.push('RGB');add('IO27','RGB · onboard');code+='void setup(){}\nvoid loop(){rgbLedWrite(27,0,25,16);delay(500);rgbLedWrite(27,0,0,0);delay(500);}'}
 else if(id==='oled'){parts.push('SSD1306');bom.push(['SSD1306 · 128×64','1','I²C · 0x3C · 3.3V']);add('3V3','OLED · VCC',v);add('GND','OLED · GND',g);add('IO'+sda,'OLED · SDA','#117458');add('IO'+scl,'OLED · SCL');code+=`#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 screen(128,64,&Wire,-1);
void setup(){Wire.begin(${sda},${scl});if(!screen.begin(SSD1306_SWITCHCAPVCC,0x3C,true,false))while(true)delay(100);}
void loop(){screen.clearDisplay();screen.setTextColor(SSD1306_WHITE);screen.setTextSize(2);screen.setCursor(0,0);screen.println("BELMO");screen.print(millis()/1000);screen.println(" s");screen.display();delay(250);}`}
 else {const sw=id==='light'?'Button':'Reed';parts.push('LED',sw);bom.push([sw,'1','تلامس جاف بطرفين'],['LED + 1 kΩ','1 + 1','مؤشر أحمر مع مقاومة تسلسلية']);if(sw==='Reed')bom.push(['Magnet','1','يثبت مقابل الحساس']);add('IO'+led,'1 kΩ → LED +',v);add('GND','LED −',g);add('IO'+key,sw+' · A');add('GND',sw+' · B',g);code+=`void setup(){pinMode(${led},OUTPUT);pinMode(${key},INPUT_PULLUP);}
void loop(){digitalWrite(${led},digitalRead(${key})==LOW);delay(20);}`}
 return {parts,nets,bom,code:'// BELMO ESP | '+board+' | '+id+'\n'+code+'\n',power,motor,car,hc,servo};
}
function drive(car:boolean,hc:boolean,speed:number){
return `#include <WiFi.h>
#include <WebServer.h>
#include <esp_system.h>
WebServer http(80);
const int pins[]={9,10${car?',2,3':''}};
constexpr int duty=${Math.round(speed*255/100)};
String pass,token;
SemaphoreHandle_t lock;
char active='S';
unsigned long last=0,seq=0,sample=0;
int cm=-1;
void halt(){
 for(int p:pins)ledcWrite(p,0);
 active='S';
}
void pairDrive(int i,int direction){
 ledcWrite(pins[i],direction>0?duty:0);
 ledcWrite(pins[i+1],direction<0?duty:0);
}
void refreshRange(){
 ${hc?'if(millis()-sample>=80){cm=readCm();sample=millis();}':''}
}
void monitorDrive(void*){
 for(;;){
  xSemaphoreTake(lock,portMAX_DELAY);
  refreshRange();
  if(active!='S'&&(millis()-last>400||!WiFi.softAPgetStationNum()${hc?"||(active=='F'&&(cm<0||cm<=threshold))":''}))halt();
  xSemaphoreGive(lock);
  vTaskDelay(pdMS_TO_TICKS(15)+1);
 }
}
void command(){
 if(!token.length()||http.header("X-Key")!=token){http.send(403);return;}
 unsigned long n=strtoul(http.arg("n").c_str(),nullptr,10);
 if(n<=seq){http.send(409);return;} seq=n;
 String val=http.arg("d");
 char d=val.length()==1?val[0]:'S';
 xSemaphoreTake(lock,portMAX_DELAY);
 refreshRange();
 if(!strchr("${car?'FBLR':'FB'}",d)||!d${hc?"||(d=='F'&&(cm<0||cm<=threshold))":''})d='S';
 if(active!=d){halt();delay(15);}
 if(d!='S'){
 pairDrive(0,d=='B'?-1:(d=='L'?0:1));
 ${car?"pairDrive(2,d=='B'?-1:(d=='R'?0:1));":''}
 active=d;last=millis();
 }
 String reply=String(active)${hc?'+" / "+String(cm)+" cm"':''};
 xSemaphoreGive(lock);http.send(200,"text/plain",reply);
}
const char page[] PROGMEM=R"html(<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#07131d;color:white;text-align:center;font:20px Arial;margin:12vh auto;max-width:420px}button{background:#53edc7;border:none;border-radius:18px;padding:24px;margin:6px;font:bold 22px Arial;touch-action:none;user-select:none;-webkit-touch-callout:none}button:active{background:white}</style><h2>BELMO / DRIVE</h2>اضغط باستمرار للحركة<p id="statusBox">—</p><button data-d="F">أمام</button><br>${car?'<button data-d="R">يمين</button>':''}<button style="background:#ff876a" data-d="S">قف</button>${car?'<button data-d="L">يسار</button>':''}<br><button data-d="B">خلف</button>
<script>
let timer=0,n=0,busy=false,held=false;
async function send(d){
 if(busy&&d!='S')return;
 busy=true;let k=++n;
 try{let r=await fetch('/drive?d='+d+'&n='+k,{method:'POST',headers:{'X-Key':'@KEY@'}});
 let t=await r.text();if(k===n)document.getElementById('statusBox').textContent=r.ok?t:'Reload';
 }catch(e){document.getElementById('statusBox').textContent='Offline'}finally{if(k===n)busy=false}
}
function stopDrive(){clearInterval(timer);held=false;send('S')}
document.querySelectorAll('button').forEach(b=>{b.onpointerdown=e=>{let d=b.dataset.d;if(d=='S')return stopDrive();if(held)return;held=true;b.setPointerCapture(e.pointerId);send(d);timer=setInterval(()=>send(d),130)};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{if(held)stopDrive()}});
window.onblur=window.onpagehide=document.onvisibilitychange=stopDrive;
</script></html>)html";
String randomKey(){char buf[25];snprintf(buf,sizeof(buf),"%08lx%08lx%08lx",(unsigned long)esp_random(),(unsigned long)esp_random(),(unsigned long)esp_random());return String(buf);}
void setup(){
 Serial.begin(115200);
 for(int p:pins){pinMode(p,OUTPUT);digitalWrite(p,LOW);}
 for(int p:pins){if(!ledcAttach(p,5000,8))while(true)delay(500);ledcWrite(p,0);}
 ${hc?'sonar();':''}
 WiFi.mode(WIFI_AP);pass=randomKey().substring(0,16);
 if(!WiFi.softAP("BELMO-Drive",pass.c_str(),1,0,1))while(true)delay(500);
 delay(1600);Serial.println("BELMO-Drive password: "+pass);Serial.println(WiFi.softAPIP());
 lock=xSemaphoreCreateMutex(); if(!lock||xTaskCreate(monitorDrive,"motor",4096,nullptr,2,nullptr)!=pdPASS)while(true)delay(500);
 const char* headers[]={"X-Key"};http.collectHeaders(headers,1);
 http.on("/",HTTP_GET,[]{xSemaphoreTake(lock,portMAX_DELAY);halt();xSemaphoreGive(lock);seq=0;token=randomKey();String html(page);html.replace("@KEY@",token);http.sendHeader("Cache-Control","no-store");http.send(200,"text/html; charset=utf-8",html);});
 http.on("/drive",HTTP_POST,command);http.begin();
}
void loop(){
 if(Serial.available()&&Serial.read()=='?')Serial.println(pass);
 http.handleClient();delay(2);
}`.replace('if(!token.length()||http.header','if(!token.length()||http.header');
}
