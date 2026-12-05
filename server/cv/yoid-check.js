'use strict';
/* The Yo-ID check (spec docs/superpowers/specs/2026-12-01-yoid-qr-design.md, sections 6 and 7).
   buildYoidCheck turns a session into the record behind the Yo-ID QR: every completion and credential Yoma holds
   (a credential replaces its linked completion, as the CV paper prints it) and the skills Yoma lists on them, the
   distinct vouch sources with no count, and the person's own lines. Lines from a CV must pass checkBullet against a
   session entry again (AGENTS rule 5, through checkedExperience); without a CV each reviewed entry gives its own
   "what" answer, left out when it holds a contact or a word of the entry's place or the person's town. Only the first name is copied from the user: no phone, email, town, place or other field.
   yoidCheckPage renders the employer's page in Yoma's look, phone first, server-rendered and with no script. */
const {checkedExperience,confirmedLearning}=require('./verify.js');
const {escapeHtml:E,STRINGS}=require('../card/render.js');

const YOID_CHECK_DAYS=90,DAY_MS=24*3600*1000;
const str=v=>v==null?'':String(v);
const trim=v=>str(v).trim();
const list=v=>Array.isArray(v)?v:[];
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fill=(t,v={})=>str(t).replace(/\{(\w+)\}/g,(m,k)=>v[k]==null?'':String(v[k]));
const codeOf=id=>id.slice(0,4).toUpperCase()+'-'+id.slice(4,8).toUpperCase();
const dateOf=ms=>new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(ms));

// Skill names Yoma lists on the completions (objects with a name) and credentials (plain names), first seen first.
function yomaSkills(record){
  const out=[];
  for(const item of [...list(record?.completions),...list(record?.credentials)])
    for(const s of list(item?.skills)){const name=trim(isObject(s)?s.name:s);if(name&&!out.includes(name))out.push(name);}
  return out;
}

// The words of three or more letters in a place name, lower case: "Khayelitsha, Cape Town" gives three.
const placeWords=v=>str(v).toLowerCase().split(/[^\p{L}]+/u).filter(w=>w.length>=3);
// True when an own-words answer names one of the words as a whole word, ignoring case.
const namesAny=(text,words)=>{const own=new Set(str(text).toLowerCase().split(/[^\p{L}]+/u));return words.some(w=>own.has(w));};

// Returns {record} or {status, code, fields, message} for the first thing the server will not stand behind.
function buildYoidCheck({session,cv,vouches,role,checkBullet,copy,checkId,nowMs,monthsOf,hasContact=()=>false}){
  const record=session.record;
  let experience=[];
  if(cv!=null){
    if(!isObject(cv)||!Array.isArray(cv.experience))return {status:400,code:'invalid_input',fields:['cv'],message:copy.errBody};
    if(!Array.isArray(session.entries))return {status:409,code:'not_reviewed',fields:[],message:copy.errVerifyReview};
    const checked=checkedExperience({session,experience:cv.experience,checkBullet,copy,monthsOf});
    if(!checked.experience)return checked;
    experience=checked.experience;
  }else{
    // The own words never passed a contact or town check, so an answer that holds either is left out whole.
    const town=placeWords(record?.user?.city);
    experience=list(session.entries).filter(e=>trim(e?.title)&&trim(e?.what)&&!hasContact(e.what)&&!namesAny(e.what,[...placeWords(e.place),...town]))
      .map(e=>({title:trim(e.title),months:monthsOf(e.months),bullets:[trim(e.what)]}));
  }
  const vouched=[];
  for(const v of list(vouches)){
    const name=trim(v?.name),label=trim(v?.label);
    if(name&&label&&!vouched.some(x=>x.name===name&&x.label===label))vouched.push({name,label});
  }
  const all={completions:list(record?.completions).map(c=>c.evidenceId),credentials:list(record?.credentials).map(c=>c.id)};
  return {record:{v:1,kind:'yoid',checkId,code:codeOf(checkId),madeAt:new Date(nowMs).toISOString(),expiresAt:new Date(nowMs+YOID_CHECK_DAYS*DAY_MS).toISOString(),
    sample:record?.source!=='token',firstName:trim(record?.user?.firstName),role:trim(role),
    yoma:{learning:confirmedLearning(record,all,copy),skills:yomaSkills(record)},
    vouched,self:{experience}}};
}

const FONTS='https://fonts.googleapis.com/css2?family=Nunito:wght@700;800&family=Open+Sans:wght@400;600;700&display=swap';
const CSS='*{box-sizing:border-box}body{margin:0;background:#f3f6fa;color:#020304;font:16px/1.5 "Open Sans",system-ui,sans-serif}'
  +'header{background:#41204b;height:64px;display:flex;align-items:center;padding:0 16px}'
  +'.wordmark{color:#fff;font:800 28px/1 "Nunito",system-ui,sans-serif}'
  +'main{max-width:640px;margin:0 auto;padding:16px;overflow-wrap:anywhere}'
  +'h1,h2,h3{font-family:"Nunito",system-ui,sans-serif;font-weight:800;margin:0 0 8px}h1{font-size:24px}h2{font-size:20px}h3{font-size:16px;margin:12px 0 4px}'
  +'.card{background:#fff;border-radius:12px;box-shadow:0 2px 15px -3px rgba(0,0,0,.07),0 10px 20px -2px rgba(0,0,0,.04);padding:16px;margin:0 0 16px}'
  +'.yoma{border-left:6px solid #2b6a57}.vouched{border-left:6px solid #d48414}.self{border-left:6px solid #8a8f98}'
  +'p{margin:0 0 8px}ul{margin:0 0 8px;padding-left:20px}.name{font-size:20px;font-weight:700}.code{font-weight:700}'
  +'.small,footer{font-size:14px;color:#545859}a{color:#387f6a}footer{padding:8px 0 32px}'
  +'.again{display:inline-block;min-height:44px;line-height:44px;padding:0 20px;border-radius:9999px;border:1px solid #387f6a;color:#387f6a;font-weight:700;text-decoration:none}';

// The employer's page: state ok, bad (the signature failed), expired, withdrawn or missing.
function yoidCheckPage({state,record,copy,withdrawnAt=null}){
  const p=(t,cls)=>'<p'+(cls?' class="'+cls+'"':'')+'>'+E(t)+'</p>',ul=items=>'<ul>'+items.map(t=>'<li>'+E(t)+'</li>').join('')+'</ul>';
  const none=p(copy.checkNone,'small');
  const r=state==='ok'?record:null;
  const doc=(title,cards)=>'<!doctype html><html lang="en"><head><meta charset="utf-8">'
    +'<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">'
    +'<title>'+E(title)+'</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    +'<link rel="stylesheet" href="'+FONTS+'"><style>'+CSS+'</style></head><body>'
    +'<header><span class="wordmark">yoma</span></header><main>'+cards
    +'<footer>'+p(STRINGS.whoCanSee)+p(STRINGS.footer)+(r?.sample?p(copy.footerFictional):'')
    +(r?'<p><a href="/yoid-check/'+E(r.checkId)+'.json">'+E(copy.checkJson)+'</a> · <a href="/.well-known/jwks.json">'+E(copy.checkKey)+'</a></p>':'')
    +'</footer></main></body></html>';
  const say=text=>doc(copy.yoidCheckTitle,'<section class="card">'+p(text)+'</section>');
  if(state==='missing')return say(copy.yoidCheckMissing);
  if(state==='expired')return say(copy.yoidCheckExpired);
  if(state==='withdrawn')return say(fill(copy.yoidQrRevoked,{date:withdrawnAt?dateOf(Date.parse(withdrawnAt)):''}));
  if(!r)return say(copy.checkBad);
  const first=r.firstName;
  const group=(heading,note,cls,inner)=>'<section class="card '+cls+'"><h2>'+E(heading)+'</h2>'+p(note,'small')+inner+'</section>';
  const learning=r.yoma.learning.map(l=>l.line),skills=r.yoma.skills;
  const yoma=(learning.length?ul(learning):'')+(skills.length?'<h3>'+E(copy.checkSkillsLabel)+'</h3>'+ul(skills):'');
  const vouched=r.vouched.map(v=>fill(copy.yoidVouchLine,v));
  const self=r.self.experience.map(e=>'<h3>'+E(e.title)+'</h3>'+(e.months?p(e.months,'small'):'')+ul(e.bullets)).join('');
  const cards='<section class="card"><h1>'+E(copy.yoidCheckTitle)+'</h1>'
    +'<p class="name">'+E(first)+(r.role?' · '+E(r.role):'')+'</p>'
    +p(fill(copy.yoidCheckLead,{first}))+p(fill(copy.verifyCode,{code:r.code}),'code')
    +p(fill(copy.yoidCheckRead,{date:dateOf(Date.parse(r.madeAt)),until:dateOf(Date.parse(r.expiresAt))}),'small')+'</section>'
    +group(copy.checkConfirmed,copy.checkConfirmedNote,'yoma',yoma||none)
    +group(copy.checkVouched,copy.checkVouchedNote,'vouched',vouched.length?ul(vouched):none)
    +group(copy.checkSelf,fill(copy.yoidSelfNote,{first}),'self',self||none)
    +'<section class="card">'+p(copy.yoidCheckNotice)+'<a class="again" href="/yoid-check/'+E(r.checkId)+'">'+E(copy.yoidCheckAgain)+'</a></section>';
  return doc(copy.yoidCheckTitle+' · '+first,cards);
}

module.exports={buildYoidCheck,yoidCheckPage,YOID_CHECK_DAYS};
