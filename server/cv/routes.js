'use strict';
/* The YoCV routes (spec 5, 8). Every JSON answer is no-store.
     GET  /api/cv/config        copy, rules, roles, sample accounts, model mode
     GET  /api/cv/menu?role=    the role's skill menu, checked against Yoma's taxonomy
     POST /api/cv/record        reads the Yoma record and opens a session
     POST /api/cv/review        drafts the bullets and combines the skills
     POST /api/cv/check         checks the person's own edit of a bullet or the profile line
     POST /api/cv/skills        recombines the skills with fresh vouches, no model call
     POST /api/cv/rewrite       Try another version: one checked proposal per current line (spec 2026-12-01 section 6)
     POST /api/cv/docx          the CV the page built, as a Word file. No session, nothing stored.
     POST /api/cv/pdf           the same CV as a PDF, with its QR check when the page sends a valid one (spec 2026-12-01 section 7)
     POST /api/cv/verify        a signed CV check for employers, with its QR (spec 2026-11-25-yocv-qr-verify-design)
     POST /api/cv/verify/:id/withdraw  ends a check early with its withdraw secret (spec 2026-11-25-yocv-journey-close-design)
     GET  /cv-check/:id         the employer's page; /cv-check/:id.json the signed record. Both only with a sign key.
     POST /api/yoid/qr          the Yo-ID check behind the person's QR; withdraws their previous one (spec 2026-12-01-yoid-qr-design)
     POST /api/yoid/qr/:id/withdraw  ends it early with its withdraw secret, or with a session of the person who made it
     GET  /yoid-check/:id       the employer's page; /yoid-check/:id.json the signed record. All three only with a sign
                                key and the Yo-ID check store. One live Yo-ID check per person, kept in memory.
     POST /api/cv/draft         the RapidPro webhook: no account, no session, S3 skills only. Mounted only with
                                YOCV_SERVICE_SECRET, which x-yocv-service-secret must match.
     GET  /demo/cv-rejected     the prepared refused suggestion (plan Task 17), only when YOVOUCH_SIM=1 and no gateway
                                secret, as every /demo page. It runs tests/fixtures/cv-rejected.json through the real checks.
   Sessions live in memory, 30 minutes from their last use. A session holds the record without the phone number,
   which goes to the browser only for the contact prefill (plan Deviations 9). The place an entry names and its
   confirm choice never reach draftEntries: the place only adds words to mask. Nothing here is saved to disk. */
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {copyFor,t}=require('./copy.js');
const {RULES,checkBullet,checkProfile}=require('./validate.js');
const {draftEntry,draftEntries}=require('./draft.js');
const {rewriteLines}=require('./rewrite.js');
const {buildSkillMenu,roleList,roleOf}=require('./menu.js');
const {readCvRecord}=require('./record.js');
const {vouchSources,combineSkills}=require('./skills.js');
const {ProviderError}=require('../providers/errors.js');
const {gatewaySecretOk,sendPage}=require('../card/vouch-routes.js');
const {flowPage}=require('../card/pages.js');
const {createLocalProvider}=require('../providers/local.js');
const {cvToDocx}=require('./docx.js');
const {cvToPdf}=require('./pdf.js');
const {buildCheck,checkPage,CHECK_ID,MAX_CHECKS_PER_SESSION}=require('./verify.js');
const {signRecord,verifyJwt}=require('../card/sign.js');
const {buildYoidCheck,yoidCheckPage}=require('./yoid-check.js');
const {qrSvg}=require('../qr.js');

const SESSION_TTL_MS=30*60*1000;
const MAX_SESSIONS=1000;
const SESSION_ID=/^[0-9a-f]{24}$/;
const MAX_ENTRIES=3,MAX_NUMBER=100000,MAX_WORDS=40,MAX_WORD=60,MAX_HAND=20,MAX_CHECK_TEXT=1000,MAX_MONTHS=1200;
const CONFIRM_KINDS=['none','person','completion','vouch'];
const REWRITE_KINDS=['shorter','skill','custom'],MAX_INSTRUCTION=200,MAX_LINES=12;
const COPY=copyFor();
const DOCX_TYPE='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PDF_TYPE='application/pdf';
// The QR check the page sends back for the PDF: an http(s) URL and the server's own rectangles-only SVG, the same
// pattern verifyFor applies in core.js. Anything else is dropped, never rejected.
const VERIFY_URL=/^https?:\/\/[^\s"<>]+$/i;
const QR_SVG=/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^<]*><rect [^<]*\/><path d="[Mhvz0-9 -]*" fill="#[0-9a-f]{6}"\/><\/svg>$/;
const MAX_SVG=24000,MAX_CODE=40; // a server QR SVG is under 10000 characters; the body limit is 64 KB
const DRAFT_NOTICE='Draft. Nothing is saved until the person confirms it.';
// The listing the CV is sent to at the end of Step 4 (spec 2026-11-25-yocv-journey-close-design, section 2).
const JOURNEY=Object.freeze(JSON.parse(fs.readFileSync(path.join(__dirname,'..','..','data','journey.json'),'utf8')));
// Halima's entry (the team's shared person); tests/fixtures/cv-rejected.json stays for the unit tests built on it.
const PREPARED_FILE=path.join(__dirname,'..','..','tests','fixtures','cv-rejected-halima.json');
const YM=/^(\d{4})-(0[1-9]|1[0-2])$/;
const str=v=>v==null?'':String(v);
const list=v=>Array.isArray(v)?v:[];
const points=s=>[...s].length;
const words=s=>String(s??'').split(/[\s,]+/).filter(Boolean);
const ymOf=v=>{const m=YM.exec(v);return m?+m[1]*12+(+m[2]-1):null;};
const isPlainObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const isUnavailable=err=>err?.code==='yoma_unavailable'||err?.name==='YomaUnavailable';
const isProviderError=err=>err instanceof ProviderError||(err&&typeof err.code==='string'&&err.code.startsWith('provider_'));
const stringList=(v,max,maxLength)=>Array.isArray(v)&&v.length<=max&&v.every(w=>typeof w==='string'&&points(w)<=maxLength);
const fieldsOf=({confirm,...fields})=>fields;
// A trimmed string of min to max code points; absent counts as ''. null when it does not fit.
function text(v,min,max){
  if(v==null)v='';
  if(typeof v!=='string')return null;
  const t=v.trim(),n=points(t);
  return n<min||n>max?null:t;
}

// The Step 2 entries (spec 5). Returns {entries} without place, or {fields:[path], message} for the first field that fails.
function validateEntries(entries,{include,now=Date.now,webhook=false}={}){
  const bad=(field,key)=>({fields:[field],message:COPY[key]});
  if(!Array.isArray(entries)||entries.length<1||entries.length>MAX_ENTRIES)return bad('entries','errEntries');
  const d=new Date(now()),current=d.getUTCFullYear()*12+d.getUTCMonth(),ticked=new Set(list(include?.completions).map(str));
  const out=[];
  for(const [i,e] of entries.entries()){
    const at=k=>'entries.'+i+(k?'.'+k:'');
    if(!isPlainObject(e))return bad(at(''),'errEntries');
    const title=text(e.title,2,60),what=text(e.what,20,400),forWhom=text(e.forWhom,0,80),outcome=text(e.outcome,0,200);
    if(title===null)return bad(at('title'),'errTitle');
    if(text(e.place,0,60)===null)return bad(at('place'),'errPlace');
    if(what===null)return bad(at('what'),'errWhat');
    if(forWhom===null)return bad(at('forWhom'),'errForWhom');
    const frequency=e.frequency??'';
    if(frequency!==''&&!COPY.frequencyChips.includes(frequency))return bad(at('frequency'),'errFrequency');
    const m=e.months??{},start=m.start??'',end=m.end??'';
    if(!isPlainObject(m)||![start,end].every(v=>v===''||(typeof v==='string'&&YM.test(v))))return bad(at('months'),'errMonths');
    const a=ymOf(start),b=ymOf(end);
    if((end&&!start)||a>current||b>current||(b!=null&&a>b))return bad(at('months'),'errMonths');
    let number=null;
    if(e.number!=null){
      const n=e.number;
      if(!isPlainObject(n)||!Number.isInteger(n.value)||n.value<0||n.value>MAX_NUMBER)return bad(at('number.value'),'errNumber');
      if(!COPY.unitChips.includes(n.unit))return bad(at('number.unit'),'errNumber');
      if(!COPY.hedgeChips.includes(n.hedge))return bad(at('number.hedge'),'errNumber');
      number={value:n.value,unit:n.unit,hedge:n.hedge};
    }
    if(outcome===null)return bad(at('outcome'),'errOutcome');
    const entry={title,what,forWhom,frequency,months:{start,end},number,outcome};
    if(!webhook){
      const c=e.confirm;
      if(!isPlainObject(c))return bad(at('confirm'),'errConfirm');
      if(!CONFIRM_KINDS.includes(c.kind))return bad(at('confirm.kind'),'errConfirm');
      if(c.kind==='completion'&&!ticked.has(str(c.completionId)))return bad(at('confirm.completionId'),'errConfirm');
      entry.confirm=c.kind==='completion'?{kind:c.kind,completionId:str(c.completionId)}:{kind:c.kind};
    }
    out.push(entry);
  }
  return {entries:out};
}

// The Step 1 ticks: ids from this record only. Returns {include} or {fields:[path]}.
function validateInclude(include,record){
  if(include!=null&&!isPlainObject(include))return {fields:['include']};
  const ids={completions:list(record.completions).map(c=>c.evidenceId),credentials:list(record.credentials).map(c=>c.id),selfAttested:list(record.selfAttested).map(a=>a.evidenceId)};
  const out={};
  for(const [k,known] of Object.entries(ids)){
    const v=include?.[k]??[];
    if(!Array.isArray(v)||!v.every(id=>typeof id==='string'&&known.includes(id)))return {fields:['include.'+k]};
    out[k]=[...new Set(v)];
  }
  return {include:out};
}

// The Cv the page built (plan Task 14), for the Word file: strings and lists of strings only, the photo dropped.
// Returns the Cv, or null when a field is not in that form. With verify:true (the PDF), cv.verify is kept as
// {url, code, qrSvg, expiresAt} when its URL and SVG pass the patterns above, else it is null.
function validateCv(cv,{verify=false}={}){
  let ok=isPlainObject(cv);
  const s=v=>v==null?'':typeof v==='string'?v:(ok=false,'');
  const obj=v=>v==null?{}:isPlainObject(v)?v:(ok=false,{});
  const arr=(v,f)=>v==null?[]:Array.isArray(v)?v.map(f):(ok=false,[]);
  if(!ok)return null;
  const c=obj(cv.contact),o=obj(cv.optional);
  const out={name:s(cv.name),contact:{phone:s(c.phone),email:s(c.email),town:s(c.town)},profile:cv.profile==null?null:s(cv.profile),
    experience:arr(cv.experience,e=>{const x=obj(e);return {title:s(x.title),place:s(x.place),months:s(x.months),bullets:arr(x.bullets,s)};}),
    skills:arr(cv.skills,k=>{const x=obj(k);return {name:s(x.name),label:s(x.label)};}),
    learning:arr(cv.learning,s),education:s(cv.education),
    optional:{photo:'',dateOfBirth:s(o.dateOfBirth),idNumber:s(o.idNumber),stateOfOrigin:s(o.stateOfOrigin)},sample:cv.sample!==false};
  if(verify){
    const v=isPlainObject(cv.verify)?cv.verify:null,url=str(v?.url),svg=str(v?.qrSvg);
    out.verify=v&&VERIFY_URL.test(url)&&svg.length<=MAX_SVG&&QR_SVG.test(svg)?{url,code:str(v.code).trim().slice(0,MAX_CODE),qrSvg:svg,expiresAt:str(v.expiresAt).trim().slice(0,MAX_CODE)}:null;
  }
  return ok?out:null;
}

function sendJSON(res,status,payload){
  const body=JSON.stringify(payload);
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','content-length':Buffer.byteLength(body),'cache-control':'no-store','x-content-type-options':'nosniff'});
  res.end(body);
}
function sendError(res,status,code,message,retryable=false,details={}){sendJSON(res,status,{error:{code,message,retryable:Boolean(retryable),...details}});}
const invalid=(res,fields,message)=>sendError(res,400,'invalid_input',message,false,{fields});

function createCvRouter({config,provider,core,yoma,roleSkills,accountSource,cardStore,vouchStore,chipSkills,now=Date.now,readJSONBody,maxInFlight=4,random=crypto.randomBytes,signKey=null,checkStore=null,publicUrl='',yoidStore=null}={}){
  if(!accountSource||!core||typeof readJSONBody!=='function')throw new Error('createCvRouter needs accountSource, core and readJSONBody');
  const roleKeys=Object.keys(roleSkills||{});
  const serviceSecret=str(config?.yocv?.serviceSecret);
  const live=Boolean(provider)&&provider.name!=='local'&&typeof provider.cvBullets==='function';
  let localProvider=provider?.name==='local'&&typeof provider.cvBullets==='function'?provider:null;
  const getLocal=()=>localProvider||(localProvider=createLocalProvider(core));
  const sessions=new Map();
  let inFlight=0;

  function prune(){
    const t=now();
    for(const [id,s] of sessions)if(t-s.usedAt>SESSION_TTL_MS)sessions.delete(id);
    while(sessions.size>MAX_SESSIONS)sessions.delete(sessions.keys().next().value);
  }
  // Every route that names a session renews it, and moves it to the back of the eviction order.
  function sessionOf(id){
    prune();
    const s=typeof id==='string'&&SESSION_ID.test(id)?sessions.get(id):null;
    if(!s)return null;
    s.usedAt=now();
    sessions.delete(id);sessions.set(id,s);
    return s;
  }
  async function readBody(req,res){
    let body;
    try{body=await readJSONBody(req);}
    catch(err){
      if(err?.code==='invalid_input'||err?.name==='InputError'){invalid(res,[],err.message);return null;}
      throw err;
    }
    if(!isPlainObject(body)){invalid(res,[],COPY.errBody);return null;}
    return body;
  }
  // A body with a live session, or null once the answer is sent.
  async function withSession(req,res){
    const body=await readBody(req,res);
    if(!body)return null;
    const s=sessionOf(body.sessionId);
    if(!s){sendError(res,410,'session_expired',COPY.errSession,false);return null;}
    return {body,s};
  }
  async function withSlot(res,fn){
    if(inFlight>=maxInFlight)return sendError(res,503,'busy',COPY.errBusy,true);
    inFlight++;
    try{return await fn();}finally{inFlight--;}
  }
  const ownerOf=s=>({source:s.record.source,personaId:s.record.source==='sample'?s.selector.persona:null,userId:s.record.source==='token'?s.record.user.id:null});
  const vouchesOf=s=>vouchSources({cardStore,vouchStore,owner:ownerOf(s),chipSkills,copy:COPY,nowMs:now()}).sources;

  function cvConfig(res){
    const sample=accountSource.kind==='sample';
    sendJSON(res,200,{copy:COPY,rules:RULES,roles:roleList(roleSkills),
      accounts:{source:accountSource.kind,personas:sample?accountSource.listPersonas().map(p=>({id:p.id,displayName:p.displayName,firstName:p.firstName??null,trade:p.trade,city:p.city??null})):[]},
      mode:{mode:live?'live':'sample',provider:live?str(provider.name):'local',model:live?(provider.model??null):null},
      journey:JOURNEY});
  }

  async function menu(res,url){
    const raw=url.searchParams.get('role');
    const role=roleOf(raw,{roleSkills,core});
    if(role===null)return invalid(res,['role'],raw?COPY.errRoleTyped:COPY.errRole);
    if(!roleKeys.includes(role))return sendJSON(res,200,{menu:[],source:'none'});
    sendJSON(res,200,await buildSkillMenu(role,{yoma,roleSkills}));
  }

  async function record(req,res){
    const body=await readBody(req,res);
    if(!body)return;
    const selector=accountSource.kind==='sample'?{persona:body.persona}:{};
    let rec;
    try{rec=await readCvRecord({accountSource,selector});}
    catch(err){
      if(err?.code==='unknown_persona')return sendError(res,400,'unknown_persona',COPY.errPersona,false,{fields:['persona']});
      if(err?.code==='yoma_auth')return sendError(res,502,'yoma_auth',err.message,false);
      if(isUnavailable(err))return sendError(res,502,'yoma_unavailable',COPY.errYoma,true);
      throw err;
    }
    prune();
    const sessionId=random(12).toString('hex'),{phoneNumber,...user}=rec.user;
    sessions.set(sessionId,{record:{...rec,user},selector,usedAt:now()});
    sendJSON(res,200,{sessionId,record:rec});
  }

  async function review(req,res){
    const got=await withSession(req,res);
    if(!got)return;
    const {body,s}=got;
    const role=roleOf(body.role,{roleSkills,core});
    if(role===null)return invalid(res,['role'],body.role?COPY.errRoleTyped:COPY.errRole);
    const inc=validateInclude(body.include,s.record);
    if(inc.fields)return invalid(res,inc.fields,COPY.errInclude);
    const v=validateEntries(body.entries,{include:inc.include,now});
    if(v.fields)return invalid(res,v.fields,v.message);
    const knownWords=body.knownWords??[];
    if(!stringList(knownWords,MAX_WORDS,MAX_WORD))return invalid(res,['knownWords'],COPY.errBody);
    const mode=body.mode??null;
    if(mode!==null&&mode!=='live'&&mode!=='sample')return invalid(res,['mode'],COPY.errBody);
    if(mode==='live'&&!live)return sendError(res,502,'provider_not_configured',new ProviderError('provider_not_configured').message,false);
    const chosen=mode!=='sample'&&live?provider:getLocal();
    const u=s.record.user,{completions,credentials}=inc.include;
    const known=[u.firstName,...words(u.displayName),...words(u.city),...knownWords,...body.entries.flatMap(e=>words(e.place))].filter(Boolean);
    const learningTitles=[...new Set([...s.record.completions.filter(c=>completions.includes(c.evidenceId)),...s.record.credentials.filter(c=>credentials.includes(c.id))].map(x=>str(x.title)).filter(Boolean))];
    // The newest review of a session is the one its check and skills calls read: an older one that answers later
    // still gets its own reply, but writes nothing (the page has dropped it).
    const run=s.reviewRun=(s.reviewRun||0)+1;
    return withSlot(res,async()=>{
      try{
        const {menu:items}=await buildSkillMenu(role,{yoma,roleSkills});
        const {entries:drafts,generation}=await draftEntries({role,maskRole:roleKeys.includes(role)?role:'',entries:v.entries.map(fieldsOf),provider:chosen,menu:items,learningTitles,known,now});
        const interview=drafts.flatMap(d=>d.skills.map(k=>({entryIndex:d.index,...k})));
        const {skills,rejected}=combineSkills({record:s.record,include:inc.include,vouches:vouchesOf(s),interview,menu:items,copy:COPY});
        if(s.reviewRun===run)Object.assign(s,{role,include:inc.include,entries:v.entries,interview,menu:items,skills,known});
        sendJSON(res,200,{entries:drafts,skills,skillsRejected:rejected,menu:items,generation});
      }catch(err){
        if(isProviderError(err))return sendError(res,502,err.code,err.message,err.retryable);
        throw err;
      }
    });
  }

  // The entry the profile line names: the one with these months, else the longest, as profileLine picks.
  function profileFields(entries,months){
    const nowIso=new Date(now()).toISOString(),span=e=>core.monthsBetween(e.months.start,e.months.end,nowIso);
    const match=months==null?null:entries.find(e=>span(e)===months);
    if(match)return fieldsOf(match);
    let best=null,most=null;
    for(const e of entries){const n=span(e);if(n!=null&&(most==null||n>most)){best=e;most=n;}}
    return best?fieldsOf(best):{};
  }

  async function check(req,res){
    const got=await withSession(req,res);
    if(!got)return;
    const {body,s}=got,entries=s.entries||[];
    if(typeof body.text!=='string'||points(body.text)>MAX_CHECK_TEXT)return invalid(res,['text'],COPY.errBody);
    let r;
    if(body.kind==='bullet'){
      const e=Number.isInteger(body.entryIndex)?entries[body.entryIndex]:null;
      if(!e)return invalid(res,['entryIndex'],COPY.errBody);
      r=checkBullet({text:body.text,sourceQuote:e.what.trim()},{fields:fieldsOf(e),role:s.role});
    }else if(body.kind==='profile'){
      const months=body.months??null,skillNames=body.skillNames??[];
      if(months!==null&&!(Number.isInteger(months)&&months>=1&&months<=MAX_MONTHS))return invalid(res,['months'],COPY.errBody);
      if(!stringList(skillNames,MAX_HAND,MAX_WORD))return invalid(res,['skillNames'],COPY.errBody);
      r=checkProfile(body.text,{fields:profileFields(entries,months),role:s.role,kind:'profile',extraNumbers:months===null?[]:[months],extraNames:skillNames.flatMap(words)});
    }else return invalid(res,['kind'],COPY.errBody);
    sendJSON(res,200,r.ok?{ok:true,checks:r.checks}:{ok:false,reason:r.reason,message:COPY['reason_'+r.reason]??r.reason});
  }

  async function skills(req,res){
    const got=await withSession(req,res);
    if(!got)return;
    const {body,s}=got;
    const inc=validateInclude(body.include,s.record);
    if(inc.fields)return invalid(res,inc.fields,COPY.errInclude);
    const handAdded=body.handAdded??[];
    if(!Array.isArray(handAdded)||handAdded.length>MAX_HAND||!handAdded.every(h=>isPlainObject(h)&&typeof h.name==='string'))return invalid(res,['handAdded'],COPY.errBody);
    // Only the name is taken: a hand-added skill must be on the menu, and its Yoma id comes from there.
    const {skills:out,rejected}=combineSkills({record:s.record,include:inc.include,vouches:vouchesOf(s),interview:s.interview||[],
      handAdded:handAdded.map(h=>({name:h.name})),menu:s.menu||[],copy:COPY});
    if(s.entries)Object.assign(s,{include:inc.include,skills:out});
    sendJSON(res,200,{skills:out,skillsRejected:rejected});
  }

  // Try another version (spec 2026-12-01 section 6). The lines are the page's printed lines: each key is
  // "entry:line" and must name an entry of the last review. The line number is only an echo for the page (the page
  // appends accepted lines, and a re-opened session has no record of them), so it is bounded by its form, not by a
  // count kept here. Nothing is stored.
  async function rewrite(req,res){
    const got=await withSession(req,res);
    if(!got)return;
    const {body,s}=got,entries=s.entries||[];
    const ins=body.instruction;
    if(!isPlainObject(ins)||!REWRITE_KINDS.includes(ins.kind))return invalid(res,['instruction.kind'],COPY.errBody);
    const instruction={kind:ins.kind};
    // The skill is one of the session's skills, as the page's select offers them: the route is the boundary, and a
    // skill name goes to the model unmasked, so free text is refused here rather than masked.
    if(ins.kind==='skill'){const k=text(ins.skill,1,MAX_WORD);if(!k||!(s.skills||[]).some(x=>x.name===k))return invalid(res,['instruction.skill'],COPY.errBody);instruction.skill=k;}
    if(ins.kind==='custom'){const k=text(ins.text,1,MAX_INSTRUCTION);if(!k)return invalid(res,['instruction.text'],COPY.errBody);instruction.text=k;}
    const lines=body.lines;
    if(!Array.isArray(lines)||!lines.length||lines.length>MAX_LINES)return invalid(res,['lines'],COPY.errBody);
    const seen=new Set();
    for(const [n,l] of lines.entries()){
      const m=isPlainObject(l)&&typeof l.key==='string'?/^(\d{1,2}):(\d{1,3})$/.exec(l.key):null,i=m?+m[1]:-1;
      if(!m||l.entryIndex!==i||!entries[i]||seen.has(l.key)||typeof l.text!=='string'||points(l.text)>MAX_CHECK_TEXT)return invalid(res,['lines.'+n],COPY.errBody);
      seen.add(l.key);
    }
    // When the page gives up (its 30 s deadline) or closes, the model calls are aborted and the slot is freed.
    const ac=new AbortController();
    res.on('close',()=>{if(!res.writableFinished)ac.abort();});
    return withSlot(res,async()=>{
      try{
        const out=await rewriteLines({role:s.role,maskRole:roleKeys.includes(s.role)?s.role:'',entries:entries.map(fieldsOf),lines:lines.map(l=>({key:l.key,entryIndex:l.entryIndex,text:l.text})),
          instruction,provider:live?provider:getLocal(),known:s.known||[],now,signal:ac.signal});
        sendJSON(res,200,out);
      }catch(err){
        if(isProviderError(err))return sendError(res,502,err.code,err.message,err.retryable);
        throw err;
      }
    });
  }

  // The Word file (spec 10). Only a record read with a token can leave out the sample line: with sample accounts
  // every CV is a sample, whatever the page sent.
  async function docx(req,res){
    const body=await readBody(req,res);
    if(!body)return;
    const cv=validateCv(body.cv);
    if(!cv)return invalid(res,['cv'],COPY.errBody);
    if(accountSource.kind!=='token')cv.sample=true;
    const file=cvToDocx(cv,COPY);
    res.writeHead(200,{'content-type':DOCX_TYPE,'content-disposition':'attachment; filename="cv.docx"','content-length':file.length,'cache-control':'no-store','x-content-type-options':'nosniff'});
    res.end(file);
  }
  // The PDF (spec 2026-12-01 section 7): as the Word file, plus the QR check the page sends back, re-validated.
  async function pdf(req,res){
    const body=await readBody(req,res);
    if(!body)return;
    const cv=validateCv(body.cv,{verify:true});
    if(!cv)return invalid(res,['cv'],COPY.errBody);
    if(accountSource.kind!=='token')cv.sample=true;
    const file=cvToPdf(cv,COPY);
    res.writeHead(200,{'content-type':PDF_TYPE,'content-disposition':'attachment; filename="cv.pdf"','content-length':file.length,'cache-control':'no-store','x-content-type-options':'nosniff'});
    res.end(file);
  }

  // The webhook (spec 8): the same draft as Step 3, with no account, so the skills are the interview's only (S3).
  // The place only adds words to mask. Nothing is stored.
  async function draft(req,res){
    if(!gatewaySecretOk(String(req.headers['x-yocv-service-secret']||''),serviceSecret))return sendError(res,403,'forbidden','Unknown service.');
    const body=await readBody(req,res);
    if(!body)return;
    const role=roleOf(body.role,{roleSkills,core});
    if(role===null)return invalid(res,['role'],body.role?COPY.errRoleTyped:COPY.errRole);
    const v=validateEntries(body.entries,{now,webhook:true});
    if(v.fields)return invalid(res,v.fields,v.message);
    const known=body.entries.flatMap(e=>words(e.place));
    return withSlot(res,async()=>{
      try{
        const {menu:items}=await buildSkillMenu(role,{yoma,roleSkills});
        const {entries:drafts,generation}=await draftEntries({role,maskRole:roleKeys.includes(role)?role:'',entries:v.entries,provider:live?provider:getLocal(),menu:items,learningTitles:[],known,now});
        const seen=new Set(),skillsOut=[];
        for(const k of drafts.flatMap(d=>d.skills))if(!seen.has(k.name)){seen.add(k.name);skillsOut.push({name:k.name,yomaSkill:k.yomaSkill,level:'S3'});}
        sendJSON(res,200,{draft:true,
          bullets:drafts.flatMap(d=>d.proposals.map(p=>({entryIndex:d.index,text:p.text,checks:p.checks}))),
          skills:skillsOut,
          rejected:drafts.flatMap(d=>d.rejected.filter(r=>r.kind==='bullet').map(r=>({entryIndex:d.index,text:r.text,reason:r.reason}))),
          generation:{mode:generation.mode,provider:generation.provider,model:generation.model},
          notice:DRAFT_NOTICE});
      }catch(err){
        if(isProviderError(err))return sendError(res,502,err.code,err.message,err.retryable);
        throw err;
      }
    });
  }

  // GET /demo/cv-rejected: the fixture's model output through draftEntry, read fresh on each load, so a change to the
  // checks changes the page. No generation mode is printed: this is no live call and no sample run.
  async function cvRejected(res){
    const {role,entry,output}=JSON.parse(fs.readFileSync(PREPARED_FILE,'utf8'));
    const prepared={name:'prepared',model:'none',async cvBullets(){return output;}};
    const d=await draftEntry({role,entry,index:0,provider:prepared,menu:[],known:words(entry.place),now});
    const H=core.escapeHTML,n=entry.number,m=entry.months;
    const when=m.end?t('cvMonthsRange',{start:core.monthLabel(m.start),end:core.monthLabel(m.end)}):t('cvMonthsOpen',{start:core.monthLabel(m.start)});
    const answers=[[t('fieldTitle'),entry.title],[t('fieldPlace'),entry.place],[t('qWhat'),entry.what],[t('qForWhom'),entry.forWhom],
      [t('qOften'),[entry.frequency,when].filter(Boolean).join(', ')],[t('qNumber'),n?[n.hedge,n.value,n.unit].filter(Boolean).join(' '):''],[t('qBetter'),entry.outcome]]
      .filter(([,v])=>str(v).trim()).map(([k,v])=>'<dt>'+H(k)+'</dt><dd>'+H(v)+'</dd>').join('');
    const refused=d.rejected.filter(r=>r.kind==='bullet').map(r=>'<li>'+H(t('recordRejectedLine',{text:r.text,reason:COPY['reason_'+r.reason]??r.reason,code:r.reason}))+'</li>').join('');
    const shown=d.proposals.map(p=>'<li>'+H(p.text)+(p.templateWording?' <span class="small">('+H(COPY.templateWording)+')</span>':'')+'</li>').join('');
    const body='<section><h1>'+H(COPY.preparedExample)+'</h1><p>'+H(role)+'</p><h2>'+H(t('recordAnswers'))+'</h2><dl>'+answers+'</dl>'+
      '<h2>'+H(t('recordRejected'))+'</h2><ul>'+refused+'</ul><h2>'+H(t('recordProposals'))+'</h2><ul>'+shown+'</ul></section>';
    sendPage(res,200,flowPage({title:COPY.preparedExample,body,css:'dt{font-weight:600}dd{margin:0 0 8px}'}));
  }
  // POST /api/cv/verify: the server's own check of the CV, signed and stored, and the QR that opens it.
  async function verify(req,res){
    const got=await withSession(req,res);
    if(!got)return;
    const {body,s}=got;
    const cv=validateCv(body.cv);
    if(!cv)return invalid(res,['cv'],COPY.errBody);
    if((s.checks||0)>=MAX_CHECKS_PER_SESSION)return sendError(res,429,'too_many_checks',COPY.errVerifyMany,false);
    const checkId=random(8).toString('hex'),nowMs=now();
    const monthsOf=m=>{const a=core.monthLabel(m?.start),b=core.monthLabel(m?.end);return !a?'':!b?t('cvMonthsOpen',{start:a}):a===b?a:t('cvMonthsRange',{start:a,end:b});};
    const out=buildCheck({session:s,cv,checkBullet,copy:COPY,checkId,nowMs,monthsOf,hasContact:text=>core.contactsIn(text).length>0});
    if(!out.record)return sendError(res,out.status,out.code,out.message,false,{fields:out.fields});
    const withdrawSecret=random(16).toString('hex');
    checkStore.put(checkId,signRecord(signKey,out.record,{now,sub:checkId}),withdrawSecret);
    s.checks=(s.checks||0)+1;
    const url=checkBase+'/cv-check/'+checkId;
    sendJSON(res,200,{checkId,code:out.record.code,url,qrSvg:qrSvg(url,{cellSize:4,margin:4,level:'M'}),expiresAt:out.record.expiresAt,withdrawSecret});
  }
  // POST /api/cv/verify/:id/withdraw {withdrawSecret}: the person ends a check early. No CV session needed.
  async function withdrawCheck(req,res,id){
    const body=await readBody(req,res);
    if(!body)return;
    if(!CHECK_ID.test(id))return sendError(res,404,'not_found',COPY.checkMissing,false);
    const at=new Date(now()).toISOString(),r=checkStore.withdraw(id,body.withdrawSecret,at);
    if(r==='missing')return sendError(res,404,'not_found',COPY.checkMissing,false);
    if(r==='forbidden')return sendError(res,403,'forbidden',COPY.errWithdrawSecret,false);
    if(r==='withdrawn')return sendError(res,410,'withdrawn',COPY.errWithdrawnAlready,false);
    sendJSON(res,200,{checkId:id,withdrawnAt:at});
  }
  // GET /cv-check/:id and :id.json. The signature is checked on every load; the page never trusts the file alone.
  function checkRoute(req,res,p){
    const m=/^\/cv-check\/([^/.]+)(\.json)?$/.exec(p),id=m?m[1]:'';
    if(req.method!=='GET'&&req.method!=='HEAD')return sendError(res,405,'method_not_allowed','Method not allowed.',false);
    const jwt=CHECK_ID.test(id)?checkStore.get(id):null,json=Boolean(m?.[2]);
    const payload=jwt?verifyJwt(signKey,jwt):null,record=payload?.record;
    const withdrawnAt=jwt?checkStore.withdrawnAt(id):null;
    const state=!jwt?'missing':!payload||payload.sub!==id||record?.checkId!==id?'bad':withdrawnAt?'withdrawn':!(now()<Date.parse(record.expiresAt))?'expired':'ok';
    // The JSON follows the page: nothing for a missing or changed record, 410 once expired or withdrawn.
    if(json){
      if(state==='ok')return sendJSON(res,200,{jwt,jwksUrl:'/.well-known/jwks.json'});
      if(state==='withdrawn')return sendError(res,410,'withdrawn',COPY.checkWithdrawn.replace('{date}',withdrawnAt.slice(0,10)),false);
      return state==='expired'?sendError(res,410,'expired',COPY.checkExpired,false):sendError(res,404,'not_found',COPY.checkMissing,false);
    }
    const status={missing:404,expired:410,withdrawn:410,bad:200,ok:200}[state];
    return sendPage(res,status,checkPage({state,record,copy:COPY,withdrawnAt}));
  }
  // The Yo-ID QR (spec 2026-12-01-yoid-qr-design, sections 5, 6 and 9). liveYoid maps a person to their live check;
  // after a restart it is empty, and an older check runs to its expiry.
  const liveYoid=new Map();
  const personKey=s=>{const o=ownerOf(s);return o.source+':'+(o.personaId||o.userId||'');};
  const yoidMonthsOf=m=>{const a=core.monthLabel(m?.start),b=core.monthLabel(m?.end);return !a?'':!b?t('cvMonthsOpen',{start:a}):a===b?a:t('cvMonthsRange',{start:a,end:b});};
  // The CV role once reviewed, else in sample mode the role whose trade is the persona's, else none.
  function yoidRole(s){
    if(s.role)return s.role;
    if(accountSource.kind!=='sample')return '';
    const trade=accountSource.listPersonas().find(p=>p.id===s.selector?.persona)?.trade;
    return (trade&&roleList(roleSkills).find(r=>r.tradeId===trade)?.name)||'';
  }
  // POST /api/yoid/qr {sessionId, cv?}: builds, signs and stores the check, and withdraws the person's previous one.
  async function yoidQr(req,res){
    const got=await withSession(req,res);
    if(!got)return;
    const {body,s}=got;
    const checkId=random(8).toString('hex'),nowMs=now();
    const out=buildYoidCheck({session:s,cv:body.cv??null,vouches:vouchesOf(s),role:yoidRole(s),checkBullet,copy:COPY,checkId,nowMs,monthsOf:yoidMonthsOf,hasContact:text=>core.contactsIn(text).length>0});
    if(!out.record)return sendError(res,out.status,out.code,out.message,false,{fields:out.fields});
    const key=personKey(s),prev=liveYoid.get(key);
    if(prev)yoidStore.withdraw(prev.checkId,prev.withdrawSecret,new Date(nowMs).toISOString());
    const withdrawSecret=random(16).toString('hex');
    yoidStore.put(checkId,signRecord(signKey,out.record,{now,sub:checkId}),withdrawSecret);
    liveYoid.set(key,{checkId,withdrawSecret});
    const url=checkBase+'/yoid-check/'+checkId;
    sendJSON(res,200,{checkId,code:out.record.code,url,qrSvg:qrSvg(url,{cellSize:4,margin:4,level:'M'}),expiresAt:out.record.expiresAt,withdrawSecret});
  }
  // POST /api/yoid/qr/:id/withdraw {withdrawSecret} or {sessionId}: the session path needs the person who made the live check.
  async function yoidWithdraw(req,res,id){
    const body=await readBody(req,res);
    if(!body)return;
    if(!CHECK_ID.test(id))return sendError(res,404,'not_found',COPY.yoidCheckMissing,false);
    let secret=body.withdrawSecret,key=null;
    if(typeof secret!=='string'){
      const s=sessionOf(body.sessionId);
      if(!s)return sendError(res,410,'session_expired',COPY.errSession,false);
      key=personKey(s);
      const live=liveYoid.get(key);
      // A check a newer QR replaced (or one already revoked) answers withdrawn, so the shell drops it after a reload.
      if(live?.checkId!==id&&typeof yoidStore.withdrawnAt(id)==='string')return sendError(res,410,'withdrawn',COPY.errWithdrawnAlready,false);
      if(live?.checkId!==id)return yoidStore.get(id)?sendError(res,403,'forbidden',COPY.errWithdrawSecret,false):sendError(res,404,'not_found',COPY.yoidCheckMissing,false);
      secret=live.withdrawSecret;
    }
    const at=new Date(now()).toISOString(),r=yoidStore.withdraw(id,secret,at);
    if(r==='missing')return sendError(res,404,'not_found',COPY.yoidCheckMissing,false);
    if(r==='forbidden')return sendError(res,403,'forbidden',COPY.errWithdrawSecret,false);
    if(r==='withdrawn')return sendError(res,410,'withdrawn',COPY.errWithdrawnAlready,false);
    for(const [k,v] of liveYoid)if(v.checkId===id)liveYoid.delete(k);
    sendJSON(res,200,{checkId:id,withdrawnAt:at});
  }
  // GET /yoid-check/:id and :id.json, as checkRoute: the signature is checked on every load.
  function yoidCheckRoute(req,res,p){
    const m=/^\/yoid-check\/([^/.]+)(\.json)?$/.exec(p),id=m?m[1]:'';
    if(req.method!=='GET'&&req.method!=='HEAD')return sendError(res,405,'method_not_allowed','Method not allowed.',false);
    const jwt=CHECK_ID.test(id)?yoidStore.get(id):null,json=Boolean(m?.[2]);
    const payload=jwt?verifyJwt(signKey,jwt):null,record=payload?.record;
    const withdrawnAt=jwt?yoidStore.withdrawnAt(id):null;
    const state=!jwt?'missing':!payload||payload.sub!==id||record?.kind!=='yoid'||record?.checkId!==id?'bad':withdrawnAt?'withdrawn':!(now()<Date.parse(record.expiresAt))?'expired':'ok';
    if(json){
      if(state==='ok')return sendJSON(res,200,{jwt,jwksUrl:'/.well-known/jwks.json'});
      if(state==='withdrawn')return sendError(res,410,'withdrawn',COPY.yoidQrRevoked.replace('{date}',withdrawnAt.slice(0,10)),false);
      return state==='expired'?sendError(res,410,'expired',COPY.yoidCheckExpired,false):sendError(res,404,'not_found',COPY.yoidCheckMissing,false);
    }
    const status={missing:404,expired:410,withdrawn:410,bad:200,ok:200}[state];
    return sendPage(res,status,yoidCheckPage({state,record,copy:COPY,withdrawnAt}));
  }
  const yoidOn=Boolean(signKey&&yoidStore);
  const checkBase=str(publicUrl).replace(/\/+$/,'');
  const checksOn=Boolean(signKey&&checkStore);
  const simOn=Boolean(config?.yovouch?.sim)&&!config?.yovouch?.gatewaySecret;

  const POST={'/api/cv/record':record,'/api/cv/review':review,'/api/cv/check':check,'/api/cv/skills':skills,'/api/cv/rewrite':rewrite,'/api/cv/docx':docx,'/api/cv/pdf':pdf};
  if(serviceSecret)POST['/api/cv/draft']=draft;
  if(checksOn)POST['/api/cv/verify']=verify;
  function handle(req,res,url){
    const p=url.pathname,m=req.method;
    const notAllowed=()=>Promise.resolve(sendError(res,405,'method_not_allowed','Method not allowed.',false));
    if(p==='/api/cv/config'||p==='/api/cv/menu'){
      if(m!=='GET'&&m!=='HEAD')return notAllowed();
      return p==='/api/cv/config'?Promise.resolve(cvConfig(res)):menu(res,url);
    }
    if(checksOn&&p.startsWith('/cv-check/'))return Promise.resolve(checkRoute(req,res,p));
    const w=checksOn?/^\/api\/cv\/verify\/([^/]+)\/withdraw$/.exec(p):null;
    if(w)return m==='POST'?withdrawCheck(req,res,w[1]):notAllowed();
    if(yoidOn&&p.startsWith('/yoid-check/'))return Promise.resolve(yoidCheckRoute(req,res,p));
    const yw=yoidOn?/^\/api\/yoid\/qr\/([^/]+)\/withdraw$/.exec(p):null;
    if(yw)return m==='POST'?yoidWithdraw(req,res,yw[1]):notAllowed();
    if(yoidOn&&p==='/api/yoid/qr')return m==='POST'?yoidQr(req,res):notAllowed();
    if(p==='/demo/cv-rejected'&&simOn)return m==='GET'||m==='HEAD'?cvRejected(res):notAllowed();
    if(!Object.hasOwn(POST,p))return null;
    return m==='POST'?POST[p](req,res):notAllowed();
  }

  return {handle,sessions};
}

module.exports={createCvRouter,validateEntries,SESSION_TTL_MS};
