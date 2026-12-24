// BELMO ESP | ESP32-C5 DevKit V2.0 | car
#include <Arduino.h>
const int TRIG=0, ECHO=1, threshold=25;
int readCm(){
  digitalWrite(TRIG,LOW); delayMicroseconds(3);
  digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW);
  unsigned long us=pulseIn(ECHO,HIGH,25000);
  return us>=116 && us<=23200 ? us/58 : -1;
}
void sonar(){pinMode(TRIG,OUTPUT); digitalWrite(TRIG,LOW); pinMode(ECHO,INPUT);}
#include <WiFi.h>
#include <WebServer.h>
#include <esp_system.h>
WebServer http(80);
const int pins[]={9,10,2,3};
constexpr int duty=102;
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
 if(millis()-sample>=80){cm=readCm();sample=millis();}
}
void monitorDrive(void*){
 for(;;){
  xSemaphoreTake(lock,portMAX_DELAY);
  refreshRange();
  if(active!='S'&&(millis()-last>400||!WiFi.softAPgetStationNum()||(active=='F'&&(cm<0||cm<=threshold))))halt();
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
 if(!strchr("FBLR",d)||!d||(d=='F'&&(cm<0||cm<=threshold)))d='S';
 if(active!=d){halt();delay(15);}
 if(d!='S'){
 pairDrive(0,d=='B'?-1:(d=='L'?0:1));
 pairDrive(2,d=='B'?-1:(d=='R'?0:1));
 active=d;last=millis();
 }
 String reply=String(active)+" / "+String(cm)+" cm";
 xSemaphoreGive(lock);http.send(200,"text/plain",reply);
}
const char page[] PROGMEM=R"html(<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#07131d;color:white;text-align:center;font:20px Arial;margin:12vh auto;max-width:420px}button{background:#53edc7;border:none;border-radius:18px;padding:24px;margin:6px;font:bold 22px Arial;touch-action:none;user-select:none;-webkit-touch-callout:none}button:active{background:white}</style><h2>BELMO / DRIVE</h2>اضغط باستمرار للحركة<p id="statusBox">—</p><button data-d="F">أمام</button><br><button data-d="R">يمين</button><button style="background:#ff876a" data-d="S">قف</button><button data-d="L">يسار</button><br><button data-d="B">خلف</button>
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
 sonar();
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
}
