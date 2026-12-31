(function () {
  'use strict';
  const C=window.SubtitleCore, $=id=>document.getElementById(id);
  const KEY='burmese-subtitle-studio-v1';
  const SAMPLE=[
    {start:0,end:3500,text:'မင်္ဂလာပါ။\nဒီနေ့ ဇာတ်လမ်းလေးတစ်ပုဒ် ပြောပြမယ်။'},
    {start:3500,end:7000,text:'တံခါးနောက်မှာ အံ့ဩစရာတစ်ခု ရှိနေတယ်။'},
    {start:7000,end:10500,text:'သူ ဘာတွေ့သွားမလဲဆိုတာ ကြည့်လိုက်ရအောင်။'}
  ];
  let cues=[], selected=-1, previewMs=0, videoUrl=null, duration=null, busy=false;
  const video=$('video');
  function message(text){$('saveStatus').textContent=text}
  function project(){return {version:1,name:$('projectName').value.trim()||'Untitled subtitles',cues:cues.map(c=>({start:c.start,end:c.end,text:c.text}))}}
  function saveLocal(){
    if(cues.some(c=>!Number.isSafeInteger(c.start)||!Number.isSafeInteger(c.end))){message('Fix times to autosave');return}
    try{localStorage.setItem(KEY,JSON.stringify(project()));message('Saved on device')}catch{message('Autosave unavailable')}
  }
  function currentTime(){return videoUrl && Number.isFinite(video.currentTime)?Math.round(video.currentTime*1000):previewMs}
  function make(tag, cls, label){const e=document.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;return e}
  function button(label, handler, cls='secondary small', title=''){const b=make('button',cls,label);b.type='button';if(title)b.title=title;b.addEventListener('click',handler);return b}
  function updatePreview(){
    const t=currentTime();if(document.activeElement!==$('previewTime'))$('previewTime').value=C.formatTime(t);
    const active=C.findActive(cues,t);
    $('captionOverlay').textContent=active.map(c=>c.text).join('\n');
    document.querySelectorAll('.cue').forEach((el,i)=>{el.classList.toggle('selected',i===selected);el.classList.toggle('active',active.includes(cues[i]))});
  }
  function refreshStatus(){
    $('cueCount').textContent=cues.length+' caption'+(cues.length===1?'':'s');
    const end=cues.reduce((m,c)=>Number.isSafeInteger(c.end)?Math.max(m,c.end):m,0);
    $('durationLabel').textContent=C.formatTime(Math.round(duration ?? end)).slice(0,-4);
    const result=C.validate(cues,duration);
    const el=$('validation');el.replaceChildren();el.className='validation';
    $('saveSrt').disabled=!cues.length||result.errors.length>0;
    $('saveProject').disabled=cues.some(c=>!Number.isSafeInteger(c.start)||!Number.isSafeInteger(c.end));
    if(!cues.length){el.textContent='Add, import, or try some sample captions.';return}
    if(result.errors.length||result.warnings.length){
      el.classList.add(result.errors.length?'bad':'warn');
      el.append(make('strong','',result.errors.length+' error(s) · '+result.warnings.length+' warning(s)'));
      const list=make('ul');
      [...result.errors,...result.warnings].slice(0,8).forEach(e=>{list.append(make('li','', 'Cue '+(e.index+1)+': '+e.message))});
      if(result.errors.length+result.warnings.length>8)list.append(make('li','','Additional issues exist.'));
      el.append(list);
    }else el.textContent='✓ All caption times and text look valid.';
  }
  function touch(){refreshStatus();updatePreview();saveLocal()}
  function seek(ms){
    if(!Number.isSafeInteger(ms)||ms<0){message('Enter a valid preview timestamp.');return}
    previewMs=ms;
    if(videoUrl && Number.isFinite(video.duration)){
      video.currentTime=Math.min(ms/1000,video.duration);
      previewMs=Math.round(video.currentTime*1000);
    }
    $('previewTime').value=C.formatTime(currentTime());updatePreview();
  }
  function videoTimeField(cue, index, field, label) {
    const wrap=make('div'), l=make('label','',label), row=make('div','time-cell'), input=make('input');
    input.id='cue-'+index+'-'+field;input.type='text';input.placeholder='00:00:00,000';input.value=C.formatTime(cue[field]);input.autocomplete='off';input.spellcheck=false;l.htmlFor=input.id;
    input.addEventListener('input',()=>{cue[field]=C.parseTime(input.value);touch()});
    input.addEventListener('change',()=>{if(cue[field]!==null)input.value=C.formatTime(cue[field])});
    const set=button('Set',()=>{cue[field]=currentTime();input.value=C.formatTime(cue[field]);touch()},'secondary small','Set '+label.toLowerCase()+' to current preview time');
    set.setAttribute('aria-label','Set '+label.toLowerCase()+' of cue '+(index+1)+' to preview time');
    row.append(input,set);wrap.append(l,row);return wrap;
  }
  function renderCues(){
    const list=$('cues');list.replaceChildren();
    if(!cues.length)list.append(make('div','empty','Start with a caption, import an SRT, or try the Burmese sample.'));
    cues.forEach((cue,index)=>{
      const card=make('article','cue');card.dataset.index=String(index);
      const head=make('div','cue-top');
      const controls=make('div','button-row');
      controls.append(button('Jump',()=>{selected=index;if(Number.isSafeInteger(cue.start))seek(cue.start);updatePreview()},'secondary small','Preview this cue'),button('Delete',()=>{cues.splice(index,1);selected=Math.min(selected,cues.length-1);renderCues();touch()},'danger small','Delete this cue'));
      controls.lastChild.setAttribute('aria-label','Delete cue '+(index+1));
      head.append(make('span','cue-index','CAPTION '+String(index+1).padStart(2,'0')),controls);
      const timing=make('div','cue-times');
      timing.append(videoTimeField(cue,index,'start','Start'),videoTimeField(cue,index,'end','End'));
      const label=make('label','caption-label','Caption text (Unicode Burmese or any language)');const box=make('textarea');
      box.id='cue-'+index+'-text';label.htmlFor=box.id;box.rows=2;box.value=cue.text;box.lang='my';box.placeholder='မြန်မာစာတန်းထိုး ရေးပါ…';
      box.addEventListener('focus',()=>{selected=index;updatePreview()});
      box.addEventListener('input',()=>{cue.text=box.value;touch()});
      card.append(head,timing,label,box);list.append(card);
    });
    refreshStatus();updatePreview();
  }
  function replaceProject(data){cues=data.cues.map(c=>({...c}));$('projectName').value=data.name;selected=cues.length?0:-1;previewMs=0;renderCues();saveLocal()}
  function canReplace(){return !cues.length||confirm('Replace the current captions? Save a project backup first if you want to keep them.')}
  function download(name,content,type){
    const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=make('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function filename(ext){const name=($('projectName').value.trim()||'subtitles').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');return name+ext}
  function sortCues(){cues.sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));selected=-1;renderCues();saveLocal()}
  $('openVideo').onclick=()=>$('videoFile').click();
  $('openSrt').onclick=()=>$('srtFile').click();
  $('loadProject').onclick=()=>$('projectFile').click();
  $('videoFile').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    if(videoUrl)URL.revokeObjectURL(videoUrl);
    videoUrl=URL.createObjectURL(file);duration=null;video.src=videoUrl;video.hidden=false;$('placeholder').hidden=true;$('videoName').textContent=file.name+' • stays on your device';video.load();e.target.value='';refreshStatus();
  };
  video.addEventListener('loadedmetadata',()=>{duration=Number.isFinite(video.duration)?Math.round(video.duration*1000):null;previewMs=0;refreshStatus();updatePreview();message('Video loaded')});
  video.addEventListener('error',()=>{message('Video cannot be played in this browser.');video.hidden=true;$('placeholder').hidden=false;if(videoUrl){URL.revokeObjectURL(videoUrl);videoUrl=null}duration=null;refreshStatus()});
  video.addEventListener('timeupdate',updatePreview);video.addEventListener('seeked',updatePreview);
  $('seekPreview').onclick=()=>seek(C.parseTime($('previewTime').value));
  $('previewTime').addEventListener('keydown',e=>{if(e.key==='Enter')seek(C.parseTime(e.target.value))});
  $('previewSize').onchange=e=>{$('videoStage').classList.remove('landscape','square');if(e.target.value!=='portrait')$('videoStage').classList.add(e.target.value)};
  $('captionColor').onchange=e=>{$('captionOverlay').classList.toggle('white',e.target.value==='white')};
  $('projectName').addEventListener('input',saveLocal);
  $('addCue').onclick=()=>{
    const start=videoUrl?currentTime():Math.max(previewMs,cues.reduce((m,c)=>Number.isSafeInteger(c.end)?Math.max(m,c.end):m,0));
    cues.push({start,end:start+2000,text:''});selected=cues.length-1;renderCues();touch();$('cue-'+selected+'-text').focus();
  };
  $('sample').onclick=()=>{if(canReplace())replaceProject({name:'Burmese demo',cues:SAMPLE})};
  $('sortCues').onclick=sortCues;
  $('shift').onclick=()=>{
    try {
      if($('offset').value.trim()==='')throw new Error('Enter a numeric offset.');
      const delta=Math.round(Number($('offset').value)*1000);
      cues=C.shift(cues,delta);renderCues();touch();message('Shifted '+(delta/1000)+' seconds');
    }catch(e){message(e.message)}
  };
  async function importFile(e,parse){
    const file=e.target.files[0];e.target.value='';if(!file||busy)return;
    if(!canReplace())return;
    busy=true;
    try{
      if(file.size>10*1024*1024)throw new Error('Subtitle or project file is larger than 10 MB.');
      const text=await file.text();const data=parse(text,file);
      if(data.cues.length>10000)throw new Error('This version supports up to 10,000 captions.');
      replaceProject(data);message('Imported '+data.cues.length+' captions');
    }catch(err){message('Import failed: '+err.message)}finally{busy=false}
  }
  $('srtFile').onchange=e=>importFile(e,(text,file)=>({name:file.name.replace(/\.srt$/i,''),cues:C.parseSRT(text)}));
  $('projectFile').onchange=e=>importFile(e,text=>C.parseProject(text));
  $('saveProject').onclick=()=>{try{const data=C.parseProject(project());download(filename('.json'),JSON.stringify(data,null,2),'application/json');message('Project exported')}catch(e){message(e.message)}};
  $('saveSrt').onclick=()=>{try{download(filename('.srt'),C.exportSRT(cues),'text/plain;charset=utf-8');message('SRT exported')}catch(e){message(e.message)}};
  try{const cached=localStorage.getItem(KEY);if(cached){const data=C.parseProject(cached);replaceProject(data)}}catch{message('Saved draft could not be restored.')}
  renderCues();
})();
