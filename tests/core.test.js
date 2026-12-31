const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path=require('node:path');
const C=require('../core.js');
test('valid and invalid timestamps, roundtrip', ()=>{
  for(const ms of [0,1,999,1000,60000,3600000,99999999]){
    assert.equal(C.parseTime(C.formatTime(ms)),ms);
  }
  assert.equal(C.parseTime('01:02:03.4'),3723400);
  assert.equal(C.parseTime('00:71:00,000'),null);
  assert.equal(C.parseTime('99:00:61,000'),null);
  assert.equal(C.parseTime(''),null);
  assert.equal(C.formatTime(-3),'');
});
test('UTF-8 Burmese SRT roundtrip including BOM, CRLF, blank separator and multiline', ()=>{
  const original=fs.readFileSync(path.join(__dirname,'../sample/demo.srt'),'utf8');
  const cues=C.parseSRT('\uFEFF'+original.replace(/\n/g,'\r\n'));
  assert.equal(cues.length,3);
  assert.equal(cues[0].text,'မင်္ဂလာပါ။\nဒီနေ့ ဇာတ်လမ်းလေးတစ်ပုဒ် ပြောပြမယ်။');
  assert.equal(C.exportSRT(cues),original);
  assert.deepEqual(C.parseSRT(C.exportSRT(cues)),cues);
});
test('SRT accepts optional indices and rejects malformed blocks',()=>{
  assert.deepEqual(C.parseSRT('00:00:00.000 --> 00:00:02.000\nစာ'),[{start:0,end:2000,text:'စာ'}]);
  assert.throws(()=>C.parseSRT('1\nNot a timestamp\nစာ'),/timestamp/);
  assert.throws(()=>C.parseSRT('1\n00:61:00,000 --> 00:00:01,000\nစာ'),/invalid time/);
});
test('validation detects blank captions, invalid time, overlap, ordering and end past video', ()=>{
  const check=C.validate([{start:1000,end:2000,text:'A'},{start:500,end:1500,text:'B'},{start:3000,end:2999,text:''}],1800);
  assert.equal(check.errors.length,2);
  assert(check.warnings.some(x=>x.message.includes('Overlaps')));
  assert(check.warnings.some(x=>x.message.includes('order')));
  assert(check.warnings.some(x=>x.message.includes('after the loaded')));
  assert.throws(()=>C.exportSRT([{start:10,end:10,text:'x'}]),/validation/);
  assert.throws(()=>C.exportSRT([{start:0,end:1000,text:'x\n\ny'}]),/validation/);
});
test('preview uses inclusive start and exclusive end',()=>{
  const a={start:0,end:1000,text:'A'},b={start:1000,end:2000,text:'B'};
  assert.deepEqual(C.findActive([a,b],0),[a]);
  assert.deepEqual(C.findActive([a,b],1000),[b]);
  assert.deepEqual(C.findActive([a,b],2000),[]);
});
test('offset is atomic and rejects negative resulting times',()=>{
  const cues=[{start:500,end:1000,text:'စမ်းကြည့်ပါ'}];
  assert.equal(C.shift(cues,1000)[0].start,1500);
  assert.equal(cues[0].start,500);
  assert.throws(()=>C.shift(cues,-501),/negative/);
});
test('project JSON verifies schema and preserves Unicode',()=>{
  const project={version:1,name:'မြန်မာစာ',cues:[{start:0,end:1000,text:'စမ်းကြည့်ပါ။'}]};
  assert.deepEqual(C.parseProject(JSON.stringify(project)),project);
  assert.throws(()=>C.parseProject('{"version":2}'),/supported/);
  assert.throws(()=>C.parseProject({version:1,name:'x',cues:[{start:null,end:1,text:'a'}]}),/Invalid cue/);
});
test('SRT export sorts without changing original cue array',()=>{
  const a={start:2000,end:3000,text:'Later'},b={start:0,end:1000,text:'First'};
  assert(C.exportSRT([a,b]).includes('First\n\n2\n00:00:02,000'));
  assert.equal(a.start,2000);
});
