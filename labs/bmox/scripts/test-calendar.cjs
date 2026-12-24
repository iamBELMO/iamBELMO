const fs=require('node:fs');const ts=require('typescript');const vm=require('node:vm');const assert=require('node:assert/strict');
const scope={exports:{},Date};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/calendar.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,scope);
const value=scope.exports.interviewICS({id:'example',title:'Interview\nBEGIN:VEVENT; unsafe, title',starts_at:'2026-10-20T14:00:00+03:00',duration_minutes:30,location_text:'Office'});
assert.ok(value.includes('DTSTART:20261020T110000Z'));assert.ok(value.includes('DTEND:20261020T113000Z'));assert.equal(value.split('\r\nBEGIN:VEVENT').length,2);assert.ok(value.includes('TRIGGER:-PT30M'));
assert.throws(()=>scope.exports.interviewICS({starts_at:'bad'}));console.log('PASS calendar: timezone conversion, duration, escaped injected lines and calendar reminder.');
