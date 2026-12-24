import {make,ids,boards} from './firmware.ts'
import assert from 'node:assert/strict'
let count=0
for(const id of ids)for(const board of Object.keys(boards))for(const guard of [true,false]){
 const draw=()=>make(id,guard,25,40,board)
 if(board!==Object.keys(boards)[0]&&!['oled','light','home'].includes(id)){assert.throws(draw);continue}
 const m=draw(), wires=m.nets.map(([a,b])=>a+':'+b)
 assert(m.code.includes('void loop()')&&m.code.includes('void setup()'))
 assert.equal(new Set(wires).size,wires.length)
 if(m.hc){assert(wires.includes('J1:IO1'));assert(wires.includes('IO0:HC · TRIG'));assert(m.code.includes('TRIG=0, ECHO=1'))}
 if(m.car){assert(m.code.includes('{9,10,2,3}'));assert.equal(m.hc,guard);assert(wires.includes('IO3:DRV · BIN2'));assert(wires.includes('IO2:DRV · BIN1'));assert.equal(wires.filter(x=>x.includes('OUT')).length,4)}
 if(m.motor){assert(wires.includes('GND:PSU −'));assert(m.code.includes('millis()-last>400'));new Function(m.code.split('<script>')[1].split('</script>')[0])}
 count++
}
assert.throws(()=>make('car',true,2,90));assert.throws(()=>make('invalid'))
console.log(count,'configurations passed')
