// A dependency-free DOM contract test of the actual app and both entry points.
// This tests event wiring and generated downloads, not real video decoding or rendering.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const C=require('../core.js');
const root=path.join(__dirname,'..');
function harness(html, source){
  const registered={};
  class E {
    constructor(tag='div'){this.tagName=tag;this.children=[];this.listeners={};this.dataset={};this.attributes={};this.value='';this.textContent='';this.className='';this.hidden=false;this.disabled=false;this.files=[];this.currentTime=0;this.duration=12;this.classList={toggle:(name,enabled)=>{const s=new Set(this.className.split(/\s+/).filter(Boolean));if(enabled)s.add(name);else s.delete(name);this.className=[...s].join(' ')},add:name=>this.classList.toggle(name,true),remove:(...names)=>names.forEach(n=>this.classList.toggle(n,false))}}
    set id(v){this._id=v;registered[v]=this} get id(){return this._id}
    append(...items){this.children.push(...items)}replaceChildren(...items){this.children=items}
    get lastChild(){return this.children.at(-1)}
    addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
    setAttribute(k,v){this.attributes[k]=v}
    click(){return this.fire('click')}
    focus(){return this.fire('focus')}
    remove(){/* anchor lifecycle only */}
    load(){return this.fire('loadedmetadata')}
    fire(k){const event={target:this};for(const h of this.listeners[k]||[])h(event);return this['on'+k]?.(event)}
  }
  for(const m of html.matchAll(/\bid="([^"]+)"/g))new E().id=m[1];
  const $=id=>registered[id];
  $('projectName').value='Untitled subtitles';
  $('offset').value='0';
  const memory=new Map();const blobs=[];
  const sandbox={
    window:{SubtitleCore:C},document:{getElementById:$,createElement:t=>new E(t),querySelectorAll:()=> $('cues').children.filter(n=>n.className.includes('cue')),body:new E('body')},
    localStorage:{setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)||null},
    confirm:()=>true,Blob,URL:{createObjectURL:b=>{blobs.push(b);return 'blob:local'},revokeObjectURL:()=>{}},
    setTimeout:()=>{},console
  };
  vm.runInNewContext(source,sandbox);
  return {$,blobs,memory};
}
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const standalone=fs.readFileSync(path.join(root,'burmese-subtitle-studio.html'),'utf8');
for(const [name,html] of [['index',index],['standalone',standalone]])test(name+' editor event wiring and SRT/project exports',async()=>{
  const appSource=name==='standalone' ? [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1] : source;
  const {$,blobs}=harness(html,appSource);
  assert.equal($('saveSrt').disabled,true);
  $('sample').click();
  assert.equal($('cues').children.length,3);
  assert($('captionOverlay').textContent.includes('မင်္ဂလာပါ'));
  $('cue-0-text').value='စာတန်းထိုး စမ်းကြည့်ပါ။';$('cue-0-text').fire('input');
  assert.equal($('captionOverlay').textContent,'စာတန်းထိုး စမ်းကြည့်ပါ။');
  $('cue-0-end').value='invalid';$('cue-0-end').fire('input');
  assert.equal($('saveSrt').disabled,true);
  $('cue-0-end').value='00:00:03,500';$('cue-0-end').fire('input');
  assert.equal($('saveSrt').disabled,false);
  $('previewTime').value='00:00:04,000';$('seekPreview').click();
  assert($('captionOverlay').textContent.includes('တံခါးနောက်မှာ'));
  $('saveSrt').click();
  const srt=await blobs.at(-1).text();
  assert(srt.includes('စာတန်းထိုး စမ်းကြည့်ပါ။'));
  assert.equal(C.parseSRT(srt).length,3);
  $('saveProject').click();
  assert.equal(JSON.parse(await blobs.at(-1).text()).cues.length,3);
  $('srtFile').files=[{name:'demo.srt',size:100,text:async()=>fs.readFileSync(path.join(root,'sample/demo.srt'),'utf8')}];
  await $('srtFile').fire('change');
  assert($('cue-0-text').value.includes('မင်္ဂလာပါ'));
  $('offset').value='0.5';$('shift').click();
  assert.equal($('cue-0-start').value,'00:00:00,500');
  $('addCue').click();
  assert.equal($('cues').children.length,4);
  assert.equal($('saveSrt').disabled,true);
});
test('standalone bundles scripts and two fonts with no external asset URLs', ()=>{
  assert(standalone.includes('data:font/ttf;base64,'));
  assert(standalone.includes("window.SubtitleCore"));
  assert(!/<script\s[^>]*src=/i.test(standalone));
  assert(!/<link\s[^>]*href=/i.test(standalone));
  assert(standalone.includes('SIL OPEN FONT LICENSE'));
});
