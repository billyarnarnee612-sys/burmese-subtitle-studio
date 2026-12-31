/* MIT License — see LICENSE. All time values are integer milliseconds. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SubtitleCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function parseTime(value) {
    if (typeof value !== 'string') return null;
    const normalized = value.trim();
    const m = /^(\d{1,6}):([0-5]\d):([0-5]\d)(?:[.,](\d{1,3}))?$/.exec(normalized);
    if (!m) return null;
    return ((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] || '').padEnd(3, '0'));
  }
  function formatTime(ms, separator = ',') {
    if (!Number.isFinite(ms) || ms < 0 || !Number.isSafeInteger(Math.round(ms))) return '';
    const n = Math.round(ms);
    const h = Math.floor(n / 3600000), m = Math.floor(n / 60000) % 60, s = Math.floor(n / 1000) % 60;
    return [h, m, s].map(x => String(x).padStart(2, '0')).join(':') + separator + String(n % 1000).padStart(3, '0');
  }
  function parseSRT(raw) {
    const text = String(raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!text) return [];
    return text.split(/\n[ \t]*\n+/).map((block, i) => {
      const lines = block.split('\n');
      if (/^\s*\d+\s*$/.test(lines[0])) lines.shift();
      const times = /^\s*(\S+)\s*-->\s*(\S+)(?:\s+.*)?$/.exec(lines.shift() || '');
      if (!times) throw new Error('Cue ' + (i + 1) + ': missing or invalid timestamp line.');
      const start = parseTime(times[1]), end = parseTime(times[2]);
      if (start === null || end === null) throw new Error('Cue ' + (i + 1) + ': invalid time. Use HH:MM:SS,mmm.');
      return { start, end, text: lines.join('\n').trim() };
    });
  }
  function validate(cues, duration = null) {
    const errors = [], warnings = [];
    cues.forEach((c, i) => {
      if (!Number.isSafeInteger(c.start) || c.start < 0 || !Number.isSafeInteger(c.end) || c.end <= c.start) {
        errors.push({ index: i, message: 'Start must be non-negative and end must be after start.' });
      }
      if (typeof c.text !== 'string' || !c.text.trim()) errors.push({ index: i, message: 'Caption is empty.' });
      else if (/\n\s*\n/.test(c.text)) errors.push({ index: i, message: 'Remove blank lines inside captions (SRT separates blocks with blank lines).' });
      if (Number.isFinite(duration) && c.end > duration + 100) warnings.push({ index: i, message: 'Caption ends after the loaded video.' });
      if (Number.isSafeInteger(c.start) && Number.isSafeInteger(c.end) && c.end - c.start < 500) warnings.push({ index: i, message: 'Shorter than 0.5 seconds; check readability.' });
    });
    let prev = null;
    const ordered = cues.map((c, index) => ({...c, index})).filter(c => Number.isSafeInteger(c.start) && Number.isSafeInteger(c.end) && c.end > c.start).sort((a,b) => a.start-b.start || a.end-b.end);
    for (const c of ordered) {
      if (prev && prev.end > c.start) warnings.push({index:c.index, message:'Overlaps cue ' + (prev.index+1) + '.'});
      if (!prev || c.end > prev.end) prev = c;
    }
    for (let i=1;i<cues.length;i++) if (Number.isSafeInteger(cues[i].start) && Number.isSafeInteger(cues[i-1].start) && cues[i].start < cues[i-1].start) warnings.push({index:i,message:'Out of chronological order; export will sort by start time.'});
    return { errors, warnings };
  }
  function exportSRT(cues) {
    const check = validate(cues);
    if (check.errors.length) throw new Error('Fix validation errors before exporting.');
    return [...cues].sort((a,b)=>a.start-b.start||a.end-b.end).map((c,i) => (i+1)+'\n'+formatTime(c.start)+' --> '+formatTime(c.end)+'\n'+c.text.trim()).join('\n\n') + (cues.length ? '\n' : '');
  }
  function findActive(cues, ms) {
    return cues.filter(c => Number.isSafeInteger(c.start) && Number.isSafeInteger(c.end) && c.start <= ms && ms < c.end).sort((a,b)=>a.start-b.start);
  }
  function shift(cues, delta) {
    if (!Number.isSafeInteger(delta)) throw new Error('Offset must be a valid whole number of milliseconds.');
    if (cues.some(c => !Number.isSafeInteger(c.start) || !Number.isSafeInteger(c.end) || c.start + delta < 0 || !Number.isSafeInteger(c.end + delta))) throw new Error('Offset would make a time invalid or negative.');
    return cues.map(c=>({...c,start:c.start+delta,end:c.end+delta}));
  }
  function parseProject(raw) {
    const data=typeof raw==='string'?JSON.parse(raw):raw;
    if (!data || data.version!==1 || typeof data.name!=='string' || !Array.isArray(data.cues) || data.cues.length>10000) throw new Error('Not a supported Subtitle Studio project.');
    const cues=data.cues.map((c,i)=>{
      if(!c || !Number.isSafeInteger(c.start) || !Number.isSafeInteger(c.end) || typeof c.text!=='string') throw new Error('Invalid cue '+(i+1)+' in project.');
      return {start:c.start,end:c.end,text:c.text};
    });
    return {version:1,name:data.name.slice(0,120),cues};
  }
  return { parseTime, formatTime, parseSRT, validate, exportSRT, findActive, shift, parseProject };
});
