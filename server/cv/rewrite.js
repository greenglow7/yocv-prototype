'use strict';
// Try another version (spec 2026-12-01 section 6): one proposal per current line, never more, and nothing saved.
// With a model, the provider rewrites the line from the masked answers, the masked current line and the masked
// instruction; the names come back from the answers only, so a name or number typed into the instruction is still
// refused by the checks. Without a model, or when the model's line fails, the template variant of that line is proposed.
// Every proposal passes checkBullet against the person's own answers, and no proposal repeats a line on the CV.
const core=require('../../core.js');
const {checkBullet,RULES}=require('./validate.js');
const {normalise,dedupe}=require('../validate.js');
const {fieldsOf,highlightOf}=require('./draft.js');

const str=v=>v==null?'':String(v);
const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const PLACEHOLDER=/\[(name|contact)(\d+)\]/g;

// Masks a text the answers' map does not cover: every name the answers masked gets the same placeholder, and any other
// name or contact gets a new one numbered after the last placeholder in map. Returns the text and the new placeholders.
function maskMore(text,map,{role,known}){
  let s=str(text);
  for(const [p,raw] of Object.entries(map).sort((a,b)=>b[1].length-a[1].length))
    s=s.replace(new RegExp('(?<![\\p{L}\\p{N}])'+escapeRe(raw)+'(?![\\p{L}\\p{N}])','gu'),p);
  // Placeholders already in the text are hidden from the second pass, so its numbering cannot collide with them.
  const held=[];s=s.replace(PLACEHOLDER,m=>{held.push(m);return ''+(held.length-1)+'';});
  const {fields:{what},map:extra}=core.maskNames({what:s},{role,verbs:RULES.verbs,known});
  const offset=Object.keys(map).length,renamed={};
  const out=what.replace(PLACEHOLDER,(m,kind,n)=>{const p='['+kind+(+n+offset)+']';renamed[p]=extra[m];return p;})
    .replace(/(\d+)/g,(m,i)=>held[+i]);
  return {text:out,map:renamed};
}

function instructionOf(i){return i.kind==='skill'?{kind:'skill',skill:str(i.skill)}:i.kind==='custom'?{kind:'custom',text:str(i.text)}:{kind:'shorter'};}

async function rewriteLines({role,maskRole=role,entries,lines,instruction,provider,known=[],now=Date.now,signal}={}){
  const started=now(),nowIso=new Date(started).toISOString(),r0=str(role),m0=str(maskRole),ins=instructionOf(instruction||{});
  const useModel=Boolean(provider)&&provider.name!=='local'&&typeof provider.rewriteBullet==='function';
  const list=Array.isArray(lines)?lines:[],current=new Set(list.map(l=>normalise(l.text))),seenAt={};
  const proposals=[],refused=[];
  // The lines are prepared in order (the position of a line within its entry picks the template variant), then the
  // model is asked for every line at once: the page gives up after 30 s, and one call takes most of that.
  const prepared=list.map(line=>{
    const key=str(line.key),i=line.entryIndex,position=seenAt[i]=(seenAt[i]??-1)+1;
    const fields=fieldsOf(entries?.[i]);
    return {key,position,fields,ctx:{fields,role:r0},was:normalise(line.text),text:line.text};
  });
  let answers=[];
  if(useModel){
    // The first call that fails aborts the others, so no slot is held for a result nobody reads.
    const ac=new AbortController(),sig=signal?AbortSignal.any([signal,ac.signal]):ac.signal;
    answers=await Promise.all(prepared.map(async p=>{
      const {fields:masked,map}=core.maskNames(p.fields,{role:m0,verbs:RULES.verbs,known});
      const cur=maskMore(p.text,map,{role:m0,known}),back={...map,...cur.map};
      // The instruction's own names are never restored: a line that uses one fails the name check as a placeholder.
      // A skill name reaches this point only when the route matched it to the session's skills.
      const masked2=ins.kind==='custom'?{kind:'custom',text:maskMore(ins.text,back,{role:m0,known}).text}:ins;
      try{return {out:await provider.rewriteBullet({role:r0,entry:masked,current:cur.text,instruction:masked2,nowIso},{signal:sig}),back};}
      catch(err){if(err?.code!=='provider_bad_output'){ac.abort();throw err;}return {out:null,back};}
    }));
  }
  prepared.forEach((p,n)=>{
    const {key,position,fields,ctx,was}=p;
    // A proposal that changes nothing is not shown; one that repeats another line on the CV is refused.
    const offer=(b,origin)=>{
      const text=str(b?.text).trim();
      if(!text||normalise(text)===was)return false;
      const r=current.has(normalise(text))?{ok:false,reason:'duplicate'}:checkBullet({text,sourceQuote:str(b.sourceQuote)},ctx);
      if(!r.ok){refused.push({key,text,reason:r.reason});return false;}
      proposals.push({key,text,origin,checks:r.checks,sourceQuote:str(b.sourceQuote),sourceFields:[...(b.sourceFields||[])],usedNumbers:core.numbersIn(text).map(n=>n.raw),highlight:highlightOf(text,fields)});
      return true;
    };
    const a=answers[n];
    if(a?.out&&str(a.out.text).trim()){
      const b={...a.out,text:core.restoreNames(str(a.out.text),a.back).trim(),sourceQuote:core.restoreNames(str(a.out.sourceQuote),a.back)};
      if(offer(b,'model'))return;
    }
    const t=core.rewriteTemplate(fields,RULES,{kind:ins.kind,skill:ins.skill,position,nowIso});
    // A custom instruction has no template: in sample mode it is refused up front; with a model, a failed line is refused above.
    if(t.refusal==='instruction_needs_model'){if(!useModel)refused.push({key,text:'',reason:t.refusal});return;}
    if(t.refusal)refused.push({key,text:'',reason:t.refusal});
    if(t.bullet)offer({text:t.bullet.text,sourceQuote:fields.what.trim(),sourceFields:t.bullet.sourceFields},'template');
  });
  const {kept,rejected}=dedupe(proposals);
  for(const d of rejected)refused.push({key:d.key,text:d.text,reason:'duplicate'});
  const generation={mode:useModel?'live':'sample',provider:useModel?str(provider.name):'local',model:useModel?(provider.model??null):null,
    durationMs:Math.max(0,now()-started),kind:ins.kind,skill:ins.kind==='skill'?ins.skill:null,atIso:nowIso,proposed:kept.length,refused:refused.length};
  return {proposals:kept,refused,generation};
}

module.exports={rewriteLines,maskMore};
