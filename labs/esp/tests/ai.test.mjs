import assert from 'node:assert/strict';
import {parsePlan,promptFor,responseText,allowed,planSchema} from '../ai-plan.ts';
const board=Object.keys(allowed)[0];
const p={status:'ready',title:'اختبار حساس حرارة',summary:'حساس DHT22 على IO6',questions:[],parts:[
{id:'dht',model:'DHT22 bare sensor',kind:'sensor',purpose:'حساس حرارة ورطوبة 3.3V',terminals:[{name:'VCC',role:'power-in',maxV:3.3},{name:'DATA',role:'bidirectional',maxV:3.3},{name:'GND',role:'ground',maxV:0}]},
{id:'r',model:'10k resistor',kind:'resistor',purpose:'مقاومة Pull-up',terminals:[{name:'A',role:'passive',maxV:3.3},{name:'B',role:'passive',maxV:3.3}]}],
extras:[{name:'USB cable',quantity:'1',purpose:'تغذية'}],
nets:[{id:'vcc',kind:'power',voltage:3.3,endpoints:['esp.3V3','dht.VCC','r.A'],note:'التغذية والمقاومة'},{id:'gnd',kind:'ground',voltage:0,endpoints:['esp.GND','dht.GND'],note:'أرضي'},{id:'signal',kind:'signal',voltage:3.3,endpoints:['esp.GPIO6','dht.DATA','r.B'],note:'إشارة البيانات'}],
libraries:['DHT sensor library by Adafruit'],code:'#include <DHT.h>\nDHT dht(6,DHT22);\nvoid setup(){Serial.begin(115200);dht.begin();}\nvoid loop(){Serial.println(dht.readTemperature());delay(2000);}',steps:['ثبت المكتبة ثم Verify'],warnings:['طابق أرجل الحساس']};
const check=(v)=>parsePlan(JSON.stringify(v),board);
const mutate=(fn)=>{const v=structuredClone(p);fn(v);return v};
assert.deepEqual(check(p).errors,[]);
assert.deepEqual(parsePlan('\x60\x60\x60json\n'+JSON.stringify(p)+'\n\x60\x60\x60',board).errors,[]);
assert(check(mutate(v=>v.nets[2].voltage=5)).errors.some(e=>e.includes('يتجاوز')));
assert(check(mutate(v=>v.nets[2].endpoints[0]='esp.GPIO13')).errors.some(e=>e.includes('غير موجود')));
assert(check(mutate(v=>v.nets[2].endpoints.push('dht.VCC'))).errors.some(e=>e.includes('أكثر من مسار')));
assert(check(mutate(v=>v.nets[0].endpoints[0]='esp.GPIO2')).errors.some(e=>e.includes('مصدر')));
assert(check(mutate(v=>v.nets.splice(1,1))).errors.some(e=>e.includes('الأرضي')));
assert(check(mutate(v=>v.parts[0].kind='motor')).errors.some(e=>e.includes('المحرك')));
assert(check(mutate(v=>{v.parts[0].model='HC-SR04';v.parts[0].terminals[1].name='ECHO';v.nets[2].endpoints[1]='dht.ECHO'})).errors.some(e=>e.includes('Echo')));
assert(check(mutate(v=>v.code='void setup(){}')).errors.some(e=>e.includes('setup')));
assert(check(mutate(v=>v.code+='\npinMode(14, OUTPUT);')).errors.some(e=>e.includes('GPIO14')));
assert.throws(()=>check(mutate(v=>v.parts[0].terminals=null)));
assert.throws(()=>check(mutate(v=>v.nets[0].id='__proto__')));
assert.throws(()=>parsePlan('<html>oops</html>',board));
assert.equal(check({...p,status:'clarify',parts:[],nets:[],code:'',questions:['ما الموديل؟']}).plan.status,'clarify');
assert.strictEqual(responseText({message:{content:[{type:'text',text:'one'},{type:'text',text:'two'}]}}),'onetwo');
assert.strictEqual(responseText({message:{content:'ready'}}),'ready');
assert.throws(()=>responseText({}));
assert(promptFor('محطة طقس BME280',board).includes('BME280'));
assert(promptFor('مضخة',board,'تحقق من GPIO').includes('تحقق من GPIO'));
assert.equal(planSchema.additionalProperties,false);
console.log('21 custom project contract, safety and provider-response tests passed');
if(process.argv.includes('--fixture'))console.log(JSON.stringify(p));
