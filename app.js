/* YoCV prototype: the four CV steps (spec 5), mounted by the Yo-ID shell (yoid.js) into the CV tab. Step 1 shows the
   record the shell read under Confirmed from Yoma, Step 2 holds the work interview and the contact form. The state
   lives in this tab only. The copy, the rules, the roles and the accounts come from the /api/cv/config answer the shell
   hands to mount(); with no server the app runs offline on the browser copies of the catalogue and the rules. */
(()=>{
'use strict';
const C=window.YoCV,E=C.escapeHTML;
const fill=(t,v={})=>String(t??'').replace(/\{(\w+)\}/g,(m,k)=>v[k]==null?'':String(v[k]));
const DOCX_TYPE='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const KINDS=['none','person','completion','vouch'],SCREENS=7,MAX_ENTRIES=3,PHOTO_TYPES=['image/png','image/jpeg','image/webp'],PHOTO_MAX=2*1024*1024,DEADLINE_MS=30000;
const len=s=>[...String(s??'')].length,ym=v=>{const m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(v);return m?+m[1]*12+(+m[2]-1):null;};
const thisMonth=()=>{const d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2);};
let cfg=null,copy=window.YoCVCopy.en,rules=window.YoCVRules.RULES;
let state=C.newCvState(),ui=freshUi();
let view=null,api=null; // set by mount(): the CV tab's container and the shell's {copy, cfg, offline, confirm, notify}
function freshUi(menus={}){return {busy:false,error:'',entry:0,screen:0,forms:[],menus,optionalOpen:false,
 reviewed:null,reviewSession:null,reviewAbort:null,retry:false,reviewMenu:[],editing:null,editText:'',editError:'',addSkill:'',profileNote:'',profileRun:0,opps:null,cvDoc:false,rewrite:null,roleOther:false};}
const blankForm=()=>({title:'',place:'',what:'',forWhomChip:'',forWhomText:'',frequency:'',start:'',end:'',value:'',unit:'',hedge:'',outcome:'',confirm:'',completionId:''});
// An Entry (plan Shared shapes) from the form: forWhom is the free text when given, else the chip.
const toEntry=f=>({title:f.title.trim(),place:f.place.trim(),what:f.what.trim(),forWhom:f.forWhomText.trim()||f.forWhomChip,frequency:f.frequency,
  months:{start:f.start,end:f.end},number:f.value.trim()===''?null:{value:Number(f.value),unit:f.unit,hedge:f.hedge},outcome:f.outcome.trim(),
  confirm:f.confirm==='completion'?{kind:'completion',completionId:f.completionId}:{kind:f.confirm}});
function sync(){state.entries=ui.forms.map(toEntry);}
const notify=text=>api.notify(text);
const confirmAction=(title,text,label,fn,cancelLabel)=>api.confirm(title,text,label,fn,cancelLabel);
const errorHTML=()=>ui.error?`<div class="error-message" role="alert" id="step-error" tabindex="-1">${E(ui.error)}</div>`:'';
const opt=()=>` <span class="optional">${E(copy.optionalTag)}</span>`;
/* The step pills above each step title: Step n of 4: name, the current one marked, those past maxStep disabled. */
const stepNames=()=>[copy.stepRecord,copy.stepWork,copy.stepReview,copy.stepCv];
const stepPills=()=>{const names=stepNames();return `<ol class="step-pills" aria-label="Steps">${names.map((name,i)=>`<li><button type="button" class="pill${i===state.step?' current':''}" data-step="${i}" ${i===state.step?'aria-current="step"':''} ${i>state.maxStep?'disabled':''}>${E(fill(copy.stepNav,{n:i+1,total:names.length,name}))}</button></li>`).join('')}</ol>`;};
const head=(n,title,lead)=>stepPills()+`<h2 class="step-title" tabindex="-1">${E(title)}</h2>${lead?`<p class="lead">${E(lead)}</p>`:''}`;
const footer=(back,action,label,disabled)=>`<div class="form-footer">${back?`<button class="back-link" data-action="back">${E(copy.back)}</button>`:'<span></span>'}${action?`<button class="primary" data-action="${action}" ${disabled?'disabled':''}>${E(label)}</button>`:''}</div>`;
/* Step 1: the record the shell read, under Confirmed from Yoma, ticked to include, never edited; then the target role. */
// handoff names the item another prototype handed over (the Skill Credential from SkillLens), as the slides name it.
function tick(kind,id,title,meta,skills,handoff=''){
 const on=state.include[kind].includes(id);
 return `<li><label class="checkbox-label"><input type="checkbox" id="inc-${E(kind)}-${E(id)}" data-include="${E(kind)}" value="${E(id)}" ${on?'checked':''}><span class="choice-text"><strong>${E(title)}</strong>${handoff?` <span class="tag recorded handoff">${E(handoff)}</span>`:''}${meta?`<small>${E(meta)}</small>`:''}${skills.length?`<small>${E(fill(copy.skillsLine,{skills:skills.join(', ')}))}</small>`:''}</span></label></li>`;
}
const tickList=items=>items.length?`<ul class="record-list">${items.join('')}</ul>`:`<p class="field-help">${E(copy.recordEmpty)}</p>`;
function recordHTML(r){
 const credentials=r.wallet==='unavailable'?`<p class="notice">${E(copy.walletUnavailable)}</p>`
  :tickList(r.credentials.map(credential=>tick('credentials',credential.id,credential.title,[fill(copy.issuedBy,{issuer:credential.issuer||copy.issuerNotStated}),credential.month].filter(Boolean).join(', '),credential.skills||[],C.handoffOf(credential,cfg?.journey,copy))));
 return `<section class="form-section" aria-label="${E(copy.labelYoma)}"><p class="field-help">${E(copy.recordTick)}</p>`
  +`<h3>${E(copy.recordCompletions)}</h3>${tickList(r.completions.map(c=>tick('completions',c.evidenceId,c.title,[c.organizationName,c.month].filter(Boolean).join(', '),c.skills.map(s=>s.name))))}`
  +`<h3>${E(copy.recordCredentials)}</h3>${credentials}`
  +(r.selfAttested.length?`<h3>${E(copy.recordSelfAttested)} <span class="tag stated">${E(copy.labelSelf)}</span></h3>${tickList(r.selfAttested.map(a=>tick('selfAttested',a.evidenceId,a.name,'',[])))}`:'')+'</section>';
}
// A role is listed when Yoma's role list names it; any other role is one the person typed (Other).
const listed=role=>!!cfg&&cfg.roles.some(r=>r.name===role);
function typedRoleOk(role){const t=String(role||'').trim(),n=len(t);return n>=2&&n<=60&&!C.contactsIn(t).length&&!C.numbersIn(t).length;}
function roleHTML(){
 const other=ui.roleOther||(!!state.role&&!listed(state.role));
 const role=other?null:cfg.roles.find(r=>r.name===state.role),m=other?null:ui.menus[state.role];
 const menu=m?`<p class="field-help">${E(m.menu.length?fill(copy.roleMenu,{skills:m.menu.map(s=>s.name).join(', ')}):copy.roleMenuNone)}</p>`:'';
 const typed=other?`<label class="field-label" for="role-other">${E(copy.roleOtherLabel)}</label><input id="role-other" data-role-text maxlength="60" value="${E(state.role)}"><p class="field-help">${E(copy.roleOtherHelp)}</p>`:'';
 return `<section class="form-section"><h2>${E(copy.roleHeading)}</h2><label class="field-label" for="role">${E(copy.roleLabel)}</label><select id="role" data-role-pick><option value="">${E(copy.roleChoose)}</option>${cfg.roles.map(r=>`<option value="${E(r.name)}" ${!other&&r.name===state.role?'selected':''}>${E(r.name)}</option>`).join('')}<option value="__other__" ${other?'selected':''}>${E(copy.roleOther)}</option></select>${typed}${role?.description?`<p class="field-help">${E(role.description)}</p>`:''}${menu}</section>`;
}
function recordStep(){
 if(state.offline)return head(1,copy.stepRecord)+`<div class="notice">${E(copy.recordOffline)}</div><section class="form-section"><label class="field-label" for="role-offline">${E(copy.roleOffline)}</label><input id="role-offline" data-role-text maxlength="60" value="${E(state.role)}"></section>${errorHTML()}${footer(false,'to-work',copy.continueWork)}`;
 const r=state.record;
 if(!r)return head(1,copy.labelYoma)+`<p class="busy-note" role="status">${E(copy.reading)}</p>`;
 return head(1,copy.labelYoma)+recordHTML(r)+roleHTML()+errorHTML()+footer(false,'to-work',copy.continueWork,!state.role);
}
/* Step 2: up to three entries, each a title and place then the six questions (one screen each on a phone), then contact. */
const chips=(f,field,values,labels=values)=>`<div class="chips">${values.map((v,i)=>`<button type="button" class="chip${f[field]===v?' selected':''}" data-chip="${field}" data-value="${E(v)}" aria-pressed="${f[field]===v}">${E(labels[i])}</button>`).join('')}</div>`;
const field=(id,label,attrs,value,help='')=>`<label class="field-label" for="${id}">${label}</label><input id="${id}" ${attrs} value="${E(value)}">${help?`<p class="field-help">${E(help)}</p>`:''}`;
function screens(f){
 const ticked=state.record?state.record.completions.filter(c=>state.include.completions.includes(c.evidenceId)):[];
 const kinds=KINDS.filter(k=>k!=='completion'||ticked.length),labels=kinds.map(k=>copy.confirmChips[KINDS.indexOf(k)]);
 return [
  field('e-title',E(copy.fieldTitle),'data-e="title" maxlength="60"',f.title,copy.titleHelp)+field('e-place',E(copy.fieldPlace)+opt(),'data-e="place" maxlength="60" autocomplete="address-level2"',f.place),
  `<label class="field-label" for="e-what">${E(copy.qWhat)}</label><textarea id="e-what" data-e="what" maxlength="400">${E(f.what)}</textarea><p class="field-help">${E(copy.whatHelp)} <span id="what-count">${E(fill(copy.countOf,{n:len(f.what),max:400}))}</span></p>`,
  `<fieldset><legend class="field-label">${E(copy.qForWhom)}</legend>${chips(f,'forWhomChip',copy.forWhomChips)}</fieldset>${field('e-for-whom',E(copy.forWhomOther)+opt(),'data-e="forWhomText" maxlength="80"',f.forWhomText)}`,
  `<fieldset><legend class="field-label">${E(copy.qOften)}</legend>${chips(f,'frequency',copy.frequencyChips)}</fieldset><div class="fields-grid"><div>${field('e-start',E(copy.monthStart),`data-e="start" type="month" max="${thisMonth()}" placeholder="YYYY-MM"`,f.start)}</div><div>${field('e-end',E(copy.monthEnd)+opt(),`data-e="end" type="month" max="${thisMonth()}" placeholder="YYYY-MM"`,f.end)}</div></div><p class="field-help">${E(copy.monthHelp)}</p>`,
  `<fieldset><legend class="field-label">${E(copy.qNumber)}${opt()}</legend><p class="field-help">${E(copy.numberHelp)}</p>${field('e-value',E(copy.numberValue),'data-e="value" type="number" inputmode="numeric" min="0" max="100000" step="1"',f.value)}<p class="field-label">${E(copy.numberUnit)}</p>${chips(f,'unit',copy.unitChips)}<p class="field-label">${E(copy.numberHedge)}</p>${chips(f,'hedge',copy.hedgeChips)}</fieldset>`,
  `<label class="field-label" for="e-outcome">${E(copy.qBetter)}${opt()}</label><textarea id="e-outcome" class="short" data-e="outcome" maxlength="200">${E(f.outcome)}</textarea>`,
  `<fieldset><legend class="field-label">${E(copy.qConfirm)}</legend>${chips(f,'confirm',kinds,labels)}</fieldset>${f.confirm==='completion'&&ticked.length?`<fieldset><legend class="field-label">${E(copy.completionPick)}</legend>${chips(f,'completionId',ticked.map(c=>c.evidenceId),ticked.map(c=>c.title))}</fieldset>`:''}`
 ];
}
function entryTabs(){
 const tabs=ui.forms.map((f,i)=>`<button type="button" class="chip${i===ui.entry?' selected':''}" data-entry="${i}" aria-pressed="${i===ui.entry}">${E(fill(copy.entryTab,{n:i+1,title:f.title.trim()||copy.entryUntitled}))}</button>`).join('');
 return `<div class="entry-tabs" role="group" aria-label="${E(copy.entriesLabel)}">${tabs}${ui.forms.length<MAX_ENTRIES?`<button class="text-button" data-action="add-entry">${E(copy.addEntry)}</button>`:''}${ui.forms.length>1?`<button class="text-button" data-action="remove-entry">${E(copy.removeEntry)}</button>`:''}</div>`;
}
function contactHTML(){
 const c=state.contact,o=state.optional,photo=o.photo?`<img class="photo-preview" src="${E(o.photo)}" alt="${E(fill(copy.cvPhotoAlt,{name:c.name}))}"><button class="text-button" data-action="remove-photo">${E(copy.photoRemove)}</button>`:'';
 return `<section class="form-section"><h2>${E(copy.contactHeading)}</h2><p class="field-help">${E(copy.contactHelp)}</p><div class="fields-grid">`
  +`<div>${field('c-name',E(copy.contactName),'data-contact="name" maxlength="100" autocomplete="name"',c.name)}</div><div>${field('c-phone',E(copy.contactPhone)+opt(),'data-contact="phone" type="tel" maxlength="30" autocomplete="tel"',c.phone)}</div>`
  +`<div>${field('c-email',E(copy.contactEmail)+opt(),'data-contact="email" type="email" maxlength="160" autocomplete="email"',c.email)}</div><div>${field('c-town',E(copy.contactTown)+opt(),'data-contact="town" maxlength="100" autocomplete="address-level2"',c.town)}</div></div>`
  +`<div class="form-section">${field('c-education',E(copy.education)+opt(),'data-contact="education" maxlength="200"',c.education,copy.educationHelp)}</div>`
  +`<details class="form-section" id="optional-fields" ${ui.optionalOpen?'open':''}><summary>${E(copy.optionalHeading)}</summary><p class="field-help">${E(copy.optionalHelp)}</p>`
  +`<label class="field-label" for="o-photo">${E(copy.photoLabel)}</label><input id="o-photo" type="file" accept="image/png,image/jpeg,image/webp"><p class="field-help">${E(copy.photoHelp)}</p>${photo}`
  +`<div class="fields-grid form-section"><div>${field('o-dob',E(copy.cvDateOfBirth),'data-optional="dateOfBirth" type="date"',o.dateOfBirth)}</div><div>${field('o-id',E(copy.cvIdNumber),'data-optional="idNumber" maxlength="30"',o.idNumber)}</div><div>${field('o-origin',E(copy.cvStateOfOrigin),'data-optional="stateOfOrigin" maxlength="60"',o.stateOfOrigin)}</div></div></details></section>`;
}
function workStep(){
 if(!ui.forms.length){ui.forms.push(blankForm());sync();}
 const nav=`<div class="q-nav"><button class="secondary small" data-action="prev-q" ${ui.screen?'':'disabled'}>${E(copy.prevQuestion)}</button><button class="primary small" data-action="next-q" ${ui.screen<SCREENS-1?'':'disabled'}>${E(copy.nextQuestion)}</button></div>`;
 return head(2,copy.stepWork,copy.workLead)+entryTabs()
  +`<section class="form-section interview" aria-label="${E(fill(copy.entryTab,{n:ui.entry+1,title:ui.forms[ui.entry].title.trim()||copy.entryUntitled}))}">${screens(ui.forms[ui.entry]).map((html,i)=>`<div class="q${i===ui.screen?' current':''}">${html}</div>`).join('')}${nav}</section>`
  +contactHTML()+errorHTML()+footer(true,'to-review',copy.continueReview);
}
/* Step 3: each proposal beside the person's own words, then the skills, then the profile line. Nothing reaches the CV without an Accept. */
const decisionOf=key=>state.decisions[key]?.decision||'pending';
const bulletKeys=()=>(state.review?.entries||[]).flatMap(d=>d.proposals.map((p,j)=>d.index+':'+j));
const allDecided=()=>bulletKeys().every(k=>decisionOf(k)!=='pending')&&state.skills.every(s=>decisionOf('skill:'+s.name)!=='pending');
const acceptedSkillNames=()=>state.skills.filter(s=>decisionOf('skill:'+s.name)==='accepted').map(s=>s.name);
function decisionButtons(key,{edit=true}={}){
 const d=decisionOf(key),b=(decision,label)=>`<button type="button" class="pill" data-decide="${E(key)}" data-decision="${decision}" aria-pressed="${d===decision}">${E(label)}</button>`;
 return `<div class="claim-actions">${b('accepted',copy.accept)}${edit?`<button type="button" class="pill" data-edit="${E(key)}" aria-pressed="${d==='edited'}">${E(copy.edit)}</button>`:''}${b('left_out',copy.leaveOut)}<span class="tag neutral">${E(copy['decision_'+d])}</span></div>`;
}
function editHTML(key){
 return `<div class="edit-area"><label class="field-label" for="edit-text">${E(copy.editLabel)}</label><textarea id="edit-text" class="short" data-edit-text maxlength="400">${E(ui.editText)}</textarea>`
  +(ui.editError?`<div class="error-message" role="alert" id="edit-error" tabindex="-1">${E(ui.editError)}</div>`:'')
  +`<div class="claim-actions"><button class="primary small" data-save="${E(key)}">${E(copy.save)}</button><button class="secondary small" data-action="cancel-edit">${E(copy.cancel)}</button></div></div>`;
}
function proposalHTML(e,d,p,j){
 const key=d.index+':'+j,edited=state.decisions[key]?.decision==='edited'?state.decisions[key].text:null;
 return `<div class="record-row" id="p-${d.index}-${j}"><h3>${E(fill(copy.suggestion,{n:j+1}))}</h3><div class="fields-grid"><div><p class="field-label">${E(copy.yourWords)}</p><p class="source-quote">${E(e.what)}</p></div>`
  +`<div><p class="claim-text">${E(edited??p.text)}</p>${p.templateWording?`<span class="tag neutral">${E(copy.templateWording)}</span>`:''}</div></div>`
  +(ui.editing===key?editHTML(key):decisionButtons(key))+'</div>';
}
function entryReviewHTML(d){
 const e=state.entries[d.index];if(!e)return '';
 // Spec 2026-12-01 section 5: say why no line was made, name the entry and offer the way back to it.
 const why=d.noLineReason==='length'?copy.needsDetailFor:copy.needsDetailChecks;
 const noLine=d.proposals.length?'':`<div class="notice"><p>${E(fill(why,{title:e.title}))}</p><div class="action-row"><button type="button" class="secondary small" data-goto-entry="${d.index}">${E(copy.goToEntry)}</button></div></div>`;
 const refused=d.rejected.length?`<h3>${E(copy.recordRejected)}</h3><ul class="rejected-list">${d.rejected.map(r=>`<li>${E(r.text)} <strong>${E(copy['reason_'+r.reason]||r.reason)}</strong></li>`).join('')}</ul>`:'';
 return `<section class="claim-card" aria-labelledby="entry-${d.index}"><h2 id="entry-${d.index}">${E(e.title)}</h2>${d.proposals.map((p,j)=>proposalHTML(e,d,p,j)).join('')}${noLine}${refused}</section>`;
}
function skillsHTML(){
 const have=new Set(state.skills.map(s=>s.name)),menu=ui.reviewMenu.filter(m=>!have.has(m.name));
 const rows=state.skills.map(s=>`<div class="record-row"><p class="claim-kind">${E(s.name)}</p><span class="tag ${{S1:'recorded',S2:'ai'}[s.level]||'stated'}">${E(s.label)}</span>${decisionButtons('skill:'+s.name,{edit:false})}</div>`).join('');
 const add=!state.offline&&menu.length?`<div class="form-section"><label class="field-label" for="add-skill">${E(copy.addSkillLabel)}</label><select id="add-skill" data-add-skill><option value="">${E(copy.addSkillChoose)}</option>${menu.map(m=>`<option value="${E(m.name)}" ${m.name===ui.addSkill?'selected':''}>${E(m.name)}</option>`).join('')}</select><p class="field-help">${E(copy.addSkillHelp)}</p><div class="action-row"><button class="secondary small" data-action="add-skill" ${ui.addSkill&&!ui.busy?'':'disabled'}>${E(copy.addSkill)}</button></div></div>`:'';
 return `<section class="claim-card" aria-labelledby="skills-title"><h2 id="skills-title">${E(copy.cvSkills)}</h2><p class="field-help">${E(state.skills.length?copy.skillsLead:copy.skillsNone)}</p>${rows}${add}</section>`;
}
function profileHTML(){
 const body=state.profile?(ui.editing==='profile'?editHTML('profile'):`<p class="claim-text">${E(state.decisions.profile?.decision==='edited'?state.decisions.profile.text:state.profile.text)}</p>${decisionButtons('profile')}`)
  :`<p class="field-help">${E(ui.profileNote||copy.profileWaiting)}</p>`;
 return `<section class="claim-card" aria-labelledby="profile-title"><h2 id="profile-title">${E(copy.recordProfile)}</h2>${body}</section>`;
}
// Offline, the notice says what built the lines on the page: this browser, or the server before the connection went.
function reviewStep(){
 const ready=C.readyForCv(state),fromHere=!state.review||state.generation?.mode==='sample-offline';
 return head(3,copy.stepReview,copy.reviewLead)+(state.offline?`<div class="notice">${E(fromHere?copy.reviewOffline:copy.checkOffline)}</div>`:'')
  +(ui.busy&&!state.review?`<p class="notice" role="status">${E(copy.reviewing)}</p>`:state.review?state.review.entries.map(entryReviewHTML).join('')+skillsHTML()+profileHTML():'')
  +errorHTML()+(ui.retry?`<div class="action-row"><button class="secondary" data-action="retry-review">${E(copy.retry)}</button></div>`:'')
  +(ready||!state.review?'':`<p class="field-help">${E(copy.reviewPending)}</p>`)+footer(true,'to-cv',copy.continueCv,!ready||ui.busy);
}
/* Step 4: the paper (heading level 2; the page's one h1 is the shell's greeting), the downloads, and the Yoma learning opportunities for the role. */
const safeUrl=u=>/^https:\/\//i.test(String(u??''))?String(u):'';
function oppsHTML(){
 const o=ui.opps;if(state.offline||!o)return '';
 const tag=o.state==='unavailable'?copy.oppUnreachable:o.source==='cache'?copy.oppCached:copy.oppLive;
 const item=i=>`<li class="opp-item">${safeUrl(i.organizationLogoURL)?`<img class="opp-logo" src="${E(safeUrl(i.organizationLogoURL))}" alt="" loading="lazy" width="32" height="32">`:'<span class="opp-logo placeholder" aria-hidden="true"></span>'}<div class="opp-body"><h3>${E(i.title)}</h3><p class="opp-meta">${E([i.organizationName,i.commitmentIntervalDescription,i.difficulty].filter(Boolean).join(', '))}</p>`
  +(Array.isArray(i.skills)&&i.skills.length?`<div class="opp-skills">${i.skills.slice(0,3).map(s=>safeUrl(s.infoURL)?`<a class="tag recorded" href="${E(safeUrl(s.infoURL))}" target="_blank" rel="noopener noreferrer">${E(s.name)}</a>`:`<span class="tag recorded">${E(s.name)}</span>`).join('')}</div>`:'')
  +(safeUrl(i.yomaInfoURL)?`<a class="opp-link" href="${E(safeUrl(i.yomaInfoURL))}" target="_blank" rel="noopener noreferrer">${E(copy.oppOpen)}</a>`:'')+'</div></li>';
 const body=o.state==='loading'?copy.oppLoading:o.state==='unavailable'?copy.oppUnavailable:o.items.length?'':copy.oppEmpty;
 return `<section class="opportunities print-hide" aria-labelledby="opp-title"><div class="opp-head"><h2 id="opp-title">${E(copy.oppHeading)}</h2>${o.state==='loading'?'':`<span class="tag ${o.state==='ready'?'recorded':'neutral'}">${E(tag)}</span>`}</div><p class="opp-intro">${E(fill(copy.oppIntro,{role:o.role}))}</p>${body?`<p class="opp-note">${E(body)}</p>`:`<ul class="opp-list">${o.items.map(item).join('')}</ul>`}</section>`;
}
function cvStep(){
 if(!C.readyForCv(state))return head(4,copy.stepCv)+`<div class="notice">${E(copy.cvNotReady)}</div>`+footer(true);
 // Edit as a document (spec 2026-12-04): while ui.cvDoc the paper is one editable article under the editing bar and the
 // Edit CV button reads Done; otherwise a hint under the lead says how to start.
 const cv=C.buildCv(state,copy),editing=ui.cvDoc;
 const paper=editing?C.renderCvHtml(cv,copy,{headingLevel:2,editable:true}):C.renderCvHtml(cv,copy,{headingLevel:2});
 const bar=editing?`<div class="edit-bar"><p>${E(copy.editDocBar)}</p><div class="edit-bar-actions"><button class="primary" data-action="doc-done">${E(copy.editDone)}</button><button class="secondary" data-action="doc-undo">${E(copy.editUndoAll)}</button></div></div>`
  :`<p class="field-help">${E(copy.editHint)}</p>`;
 return head(4,copy.stepCv,copy.cvLead)+bar+paper
  // The PDF and the Word file come from the server, so their buttons hide offline (spec 2026-12-01 section 7).
  +`<div class="export-actions"><button class="secondary" data-action="edit-cv">${E(editing?copy.editDone:copy.editCv)}</button><button class="secondary" data-action="try-another">${E(copy.tryAnother)}</button>${state.offline?'':`<button class="primary" data-action="download-pdf">${E(copy.downloadPdf)}</button><button class="secondary" data-action="download-docx">${E(copy.downloadDocx)}</button>`}<button class="secondary" data-action="download-text">${E(copy.downloadText)}</button><button class="secondary" data-action="download-record-html">${E(copy.downloadRecordHtml)}</button><button class="secondary" data-action="download-record-json">${E(copy.downloadRecordJson)}</button></div>`
  +(state.offline?'':`<p class="field-help">${E(copy.downloadHelp)}</p>`)+tipsHTML()+verifyHTML()+applyHTML()+yoidHTML()+oppsHTML()+footer(true);
}
// Tips for online applications: fixed catalogue text about employers' CV-screening software, shown in every mode
// (sample, live and offline), after the exports and before the QR card. It is not on the paper and not in any export.
function tipsHTML(){
 return `<section class="claim-card tips print-hide" aria-labelledby="tips-title"><h2 id="tips-title">${E(copy.tipsHeading)}</h2><p class="field-help">${E(copy.tipsIntro)}</p><ul class="tips-list">${copy.tipsList.map(t=>`<li>${E(t)}</li>`).join('')}</ul></section>`;
}
/* Edit as a document (spec 2026-12-04). The paper is one contenteditable article whose blocks carry data-cv names
   (core renderCvHtml). Nothing is checked or saved while typing. Done reads the blocks back (readPaper), rebuilds the
   CV from them against the generated one (core cvFromParts) and keeps it as state.manualCv, so the paper and every
   export print what was typed. The changed lines then go through the checks in the background for the record only
   (manualEdit.failed); the paper is never blocked by them. The references line, the sample line and the QR block are
   outside the editable area, and the server still checks every line itself when a QR is made. */
const paperEl=()=>view.querySelector('.cv-paper[contenteditable="true"]');
function startDoc(){
 if(ui.cvDoc||state.step!==3||!C.readyForCv(state))return;
 ui.cvDoc=true;ui.error='';rerender();notify(copy.editDocBar);
 paperEl()?.focus({preventScroll:true});
}
// The caret where the double-click landed, once the bar above the paper has moved it down by dy.
function placeCaret(x,y){
 try{
  let range=null;
  if(document.caretRangeFromPoint)range=document.caretRangeFromPoint(x,y);
  else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(p){range=document.createRange();range.setStart(p.offsetNode,p.offset);range.collapse(true);}}
  const article=paperEl();if(!range||!article||!article.contains(range.startContainer))return;
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
 }catch{}
}
// One plain string per named block and per list item, in the paper's order. An element typed without a name (a line
// typed under a list) belongs to the named block before it. Enter in the middle or at the end of a block clones it with
// its data-cv (Chromium, Firefox, WebKit), so a kind can appear more than once: every block of a kind is read, in order,
// and joined into one string (name, profile, education, a title, the dates) or one list (bullets, skills, learning); an
// entry split in two is one entry. A section heading hands what was typed under it to its section (data-section):
// Backspace in the last empty bullet removes the list and leaves a bare line under the heading, which is read as that
// section. Inside an entry whose list is gone, a line typed after the title or the dates is a bullet.
function readPaper(article){
 const text=el=>String(el.innerText??el.textContent??'').replace(/\s+/g,' ').trim();
 const lines=el=>{const li=el.querySelectorAll?[...el.querySelectorAll('li')]:[];return li.length?li.map(text):[text(el)];};
 const blocks=kids=>{const out=[];for(const el of kids){const k=el.dataset?.cv;if(k)out.push({kind:k,el,before:[],extra:[]});else if(out.length)out[out.length-1].extra.push(el);}return out;};
 const joined=b=>b?[...b.before,...(b.el?[b.el]:[]),...b.extra].map(text).filter(Boolean).join(' '):'';
 const items=b=>b?[...b.before.flatMap(lines),...(b.el?[...b.el.querySelectorAll('li')].map(text):[]),...b.extra.flatMap(lines)].filter(Boolean):[];
 const top=blocks(article.children);
 for(const b of top.filter(x=>x.kind==='heading'&&x.extra.length)){
  const k=b.el.dataset.section;if(!k)continue;
  const own=top.find(x=>x.kind===k);if(own)own.before.push(...b.extra);else top.push({kind:k,el:null,before:b.extra,extra:[]});
  b.extra=[];
 }
 const many=(list,k)=>list.filter(b=>b.kind===k),allText=(list,k)=>many(list,k).map(joined).filter(Boolean).join(' '),allItems=(list,k)=>many(list,k).flatMap(items);
 const groups=new Map();
 for(const b of many(top,'experience').flatMap(x=>x.el?many(blocks(x.el.children),'entry'):[])){const i=b.el.dataset.entry;if(!groups.has(i))groups.set(i,[]);groups.get(i).push(b);}
 const experience=[...groups].map(([i,group])=>{const inner=blocks(group.flatMap(b=>[...b.el.children]));
  if(!many(inner,'bullets').length){const last=inner[inner.length-1];if(last&&last.extra.length){inner.push({kind:'bullets',el:null,before:last.extra,extra:[]});last.extra=[];}}
  return {index:Number(i),title:allText(inner,'title'),meta:allText(inner,'meta'),bullets:allItems(inner,'bullets').concat(group.flatMap(b=>b.extra).flatMap(lines).filter(Boolean))};});
 return {name:allText(top,'name'),contact:many(top,'contact').map(joined),optional:many(top,'optional').map(joined),profile:allText(top,'profile'),experience,
  skills:allItems(top,'skills'),learning:allItems(top,'learning'),education:allText(top,'education')};
}
// Done. A typed line not among the generated ones counts as changed and is checked against its entry: the one printed
// at its data-entry position when the titles agree, else the entry with that title, as the server matches; a line
// under a title no entry has counts as failed. A document that prints the same as the generated CV keeps no manualCv.
async function finishDoc(){
 const article=paperEl();if(!article)return;
 const parts=readPaper(article),base=C.buildCv({...state,manualCv:null},copy),cv=C.cvFromParts(parts,base,copy);
 const printed=C.printedEntries(state),generated=new Set(base.experience.flatMap(e=>e.bullets));
 const entryIndex=x=>{const p=printed[x.index];return p&&p.e.title.trim()===x.title?p.index:state.entries.findIndex(e=>e.title.trim()===x.title);};
 const changed=parts.experience.flatMap(x=>x.bullets.filter(b=>!generated.has(b)).map(text=>({entryIndex:entryIndex(x),text})));
 const same=C.buildCvText({...cv,verify:null},copy)===C.buildCvText({...base,verify:null},copy);
 if(same){state.manualCv=null;state.manualEdit=null;}
 else{state.manualCv=cv;state.manualEdit={at:new Date().toISOString(),changed:changed.length,failed:0};}
 ui.cvDoc=false;rerender();notify(copy.editSaved);
 view.querySelector('[data-action="edit-cv"]')?.focus();
 const edit=state.manualEdit;if(!edit)return;
 let failed=0;
 for(const c of changed){const r=c.entryIndex<0?{ok:false}:await checkText({kind:'bullet',entryIndex:c.entryIndex,text:c.text});if(!r.ok)failed++;}
 if(state.manualEdit===edit)edit.failed=failed;
}
function undoDoc(){
 state.manualCv=null;state.manualEdit=null;ui.cvDoc=false;rerender();notify(copy.editUndone);
 view.querySelector('[data-action="edit-cv"]')?.focus();
}
// A change to the lines on an earlier step replaces a hand-edited CV (spec 2026-12-04), with the notice once: a new
// review (Your work or Step 1 changed, so the review key differs), a decision or a saved edit on Review. Looking at an
// earlier step and coming back changes no line, so the edit stays. An accepted rewrite clears it in acceptRewriteKey.
function replaceEdit(){if(!state.manualCv&&!state.manualEdit)return;state.manualCv=null;state.manualEdit=null;notify(copy.editReplaced);}
/* Try another version (spec 2026-12-01 section 6): one proposal per printed line, beside its current wording, from the
   server (the model when one is configured, else the template) or, offline, Shorter built in this browser. Nothing
   changes until a line is accepted; Dismiss, Close, Escape, a timeout or an error leave the CV as it was. */
const printedLines=()=>C.printedEntries(state).flatMap(p=>p.lines.map(l=>({key:l.key,entryIndex:p.index,text:l.text})));
const rewriteDialog=()=>document.getElementById('rewrite-dialog');
function openRewrite(){
 const dlg=rewriteDialog();if(!dlg)return;
 const skills=acceptedSkillNames();
 ui.rewrite={kind:'shorter',skill:skills[0]||'',text:'',busy:false,error:'',result:null,lines:[],instruction:null,applied:new Set(),accepted:0,replaced:false};
 document.getElementById('rewrite-title').textContent=copy.tryAnother;
 renderRewrite();dlg.showModal();document.querySelector('#rw-kind-shorter')?.focus();
}
function rewriteFormHTML(rw){
 const skills=acceptedSkillNames(),off=state.offline;
 const radio=(kind,label,disabled)=>`<label class="checkbox-label"><input type="radio" name="rw-kind" id="rw-kind-${kind}" value="${kind}" data-rw-kind ${rw.kind===kind?'checked':''} ${disabled?'disabled':''}><span class="choice-text">${E(label)}</span></label>`;
 const skill=rw.kind==='skill'?`<label class="field-label" for="rw-skill">${E(copy.trySkillLabel)}</label><select id="rw-skill" data-rw-skill>${skills.map(n=>`<option value="${E(n)}" ${n===rw.skill?'selected':''}>${E(n)}</option>`).join('')}</select>`:'';
 const custom=rw.kind==='custom'?`<label class="field-label" for="rw-text">${E(copy.tryCustomLabel)}</label><textarea id="rw-text" class="short" data-rw-text maxlength="200">${E(rw.text)}</textarea><p class="field-help">${E(copy.tryCustomHelp)}</p>`:'';
 return `<p class="field-help">${E(copy.tryLead)}</p><fieldset class="form-section"><legend class="field-label">${E(copy.tryKind)}</legend>${radio('shorter',copy.tryShorter)}${off?'':radio('skill',copy.trySkill,!skills.length)+radio('custom',copy.tryCustom)}</fieldset>`
  +(off?`<p class="notice">${E(copy.tryOffline)}</p>`:'')+skill+custom
  +(rw.error?`<div class="error-message" role="alert" id="rw-error" tabindex="-1">${E(rw.error)}</div>`:'')
  +`<div class="action-row"><button class="primary" data-rw="generate" ${rw.busy?'disabled':''}>${E(rw.busy?copy.tryWorking:copy.tryGenerate)}</button></div>`;
}
function rewriteResultHTML(rw){
 const r=rw.result;if(!r)return '';
 const refusedFor=k=>r.refused.filter(x=>x.key===k),open=r.proposals.filter(p=>!rw.applied.has(p.key));
 const rows=rw.lines.map(l=>{
  const p=r.proposals.find(x=>x.key===l.key),done=rw.applied.has(l.key),why=refusedFor(l.key);
  const proposed=done?`<p class="claim-text">${E(p.text)}</p><span class="tag recorded">${E(copy.tryApplied)}</span>`
   :p?`<p class="claim-text">${E(p.text)}</p>${p.origin==='template'?`<span class="tag neutral">${E(copy.templateWording)}</span>`:''}<div class="action-row"><button class="secondary small" data-accept-rewrite="${E(l.key)}">${E(copy.accept)}</button></div>`
   :why.length?'':`<p class="field-help">${E(copy.tryNoChange)}</p>`;
  const refused=why.length?`<ul class="rejected-list">${why.map(x=>`<li>${x.text?E(x.text)+' ':''}<strong>${E(copy['reason_'+x.reason]||x.reason)}</strong></li>`).join('')}</ul>`:'';
  return `<li class="rw-row"><div><p class="field-label">${E(copy.tryCurrent)}</p><p>${E(l.text)}</p></div><div><p class="field-label">${E(copy.tryProposed)}</p>${proposed}${refused}</div></li>`;
 }).join('');
 return `<div class="rw-result" id="rw-result" tabindex="-1">${r.proposals.length?'':`<p class="notice" role="status">${E(copy.tryNone)}</p>`}<ul class="rw-list">${rows}</ul>`
  +`<div class="dialog-actions">${open.length>1?`<button class="primary" data-rw="accept-all">${E(copy.tryAcceptAll)}</button>`:''}<button class="secondary" data-rw="dismiss">${E(copy.tryDismiss)}</button></div></div>`;
}
function renderRewrite(){const rw=ui.rewrite,body=document.getElementById('rewrite-body');if(!rw||!body)return;body.innerHTML=rewriteFormHTML(rw)+rewriteResultHTML(rw);}
// Offline, Shorter only: the template variant of each line at its position in its entry, through the same core check.
function offlineRewrite(lines){
 const nowIso=new Date().toISOString(),at={},proposals=[],refused=[];
 for(const l of lines){
  const n=at[l.entryIndex]=(at[l.entryIndex]??-1)+1,fields=fieldsOf(state.entries[l.entryIndex]);
  const {bullet}=C.rewriteTemplate(fields,rules,{kind:'shorter',position:n,nowIso});
  if(!bullet||bullet.text===l.text.trim())continue;
  if(lines.some(x=>x.text.trim()===bullet.text)){refused.push({key:l.key,text:bullet.text,reason:'duplicate'});continue;}
  const r=C.checkCvText(bullet.text,{fields,role:state.role,kind:'bullet'},rules);
  if(r.ok)proposals.push({key:l.key,text:bullet.text,origin:'template',checks:r.checks,sourceQuote:fields.what,sourceFields:bullet.sourceFields,usedNumbers:C.numbersIn(bullet.text).map(x=>x.raw),highlight:bullet.highlight});
  else refused.push({key:l.key,text:bullet.text,reason:r.reason});
 }
 return {proposals,refused,generation:{mode:'sample-offline',provider:'browser-local',model:null,kind:'shorter',skill:null,atIso:nowIso,proposed:proposals.length,refused:refused.length}};
}
async function generateRewrite(){
 const rw=ui.rewrite;if(!rw||rw.busy)return;
 const instruction=rw.kind==='skill'?{kind:'skill',skill:rw.skill}:rw.kind==='custom'?{kind:'custom',text:rw.text.trim()}:{kind:'shorter'};
 if(instruction.kind==='custom'&&!instruction.text){rw.error=copy.tryCustomEmpty;renderRewrite();document.querySelector('#rw-text')?.focus();return;}
 const lines=printedLines();
 Object.assign(rw,{busy:true,error:'',result:null,applied:new Set()});renderRewrite();
 let r=null;
 if(!state.offline){
  try{r=await cvPost('/api/cv/rewrite',{instruction,lines});}
  catch(e){
   if(ui.rewrite!==rw)return;
   if(!e.network){rw.busy=false;rw.error=e.message;renderRewrite();document.querySelector('#rw-error')?.focus();notify(copy.tryUnchanged);return;}
   goOffline();rerender();
  }
 }
 if(ui.rewrite!==rw)return;
 if(!r&&instruction.kind!=='shorter'){rw.busy=false;rw.kind='shorter';rw.error=copy.tryOffline;renderRewrite();document.querySelector('#rw-error')?.focus();return;}
 if(!r)r=offlineRewrite(lines);
 Object.assign(rw,{busy:false,result:r,lines,instruction});renderRewrite();
 (document.querySelector('#rewrite-body [data-accept-rewrite]')||document.querySelector('#rw-result'))?.focus();
}
// Accepting appends the proposal to its entry and leaves the old line out (core acceptRewrite). The profile is frozen on
// the final screen, so it is not rebuilt here; a changed line drops the QR check, as any edit does, and replaces a
// hand-edited CV (spec 2026-12-04), which the toast on close says once.
function acceptRewriteKey(key){
 const rw=ui.rewrite,p=rw?.result?.proposals.find(x=>x.key===key);if(!p||rw.applied.has(key))return false;
 state=C.acceptRewrite(state,key,p,rw.instruction,rw.result.generation);
 if(state.manualCv||state.manualEdit){state.manualCv=null;state.manualEdit=null;rw.replaced=true;}
 rw.applied.add(key);rw.accepted++;return true;
}
function onRewriteClick(event){
 const button=event.target.closest('button');if(!button||button.disabled)return;
 const d=button.dataset,rw=ui.rewrite;if(!rw)return;
 if(d.rw==='generate'){generateRewrite();return;}
 if(d.acceptRewrite){if(acceptRewriteKey(d.acceptRewrite)){rerender();renderRewrite();notify(copy.tryApplied);(document.querySelector('#rewrite-body [data-accept-rewrite]')||document.querySelector('#rewrite-body [data-rw="dismiss"]'))?.focus();}return;}
 if(d.rw==='accept-all'){for(const p of rw.result?.proposals||[])acceptRewriteKey(p.key);rerender();rewriteDialog()?.close();return;}
 if(d.rw==='dismiss')rewriteDialog()?.close();
}
function bindRewrite(){
 const dlg=rewriteDialog();if(!dlg)return;
 dlg.addEventListener('click',onRewriteClick);
 dlg.addEventListener('input',event=>{const el=event.target,rw=ui.rewrite;if(rw&&el.dataset.rwText!==undefined)rw.text=el.value;});
 dlg.addEventListener('change',event=>{
  const el=event.target,rw=ui.rewrite;if(!rw)return;
  if(el.dataset.rwKind!==undefined&&el.checked){rw.kind=el.value;rw.error='';renderRewrite();document.querySelector('#rw-kind-'+rw.kind)?.focus();}
  if(el.dataset.rwSkill!==undefined)rw.skill=el.value;
 });
 // However the dialog closes, the toast says whether the CV changed, and focus goes back to the button that opened it.
 dlg.addEventListener('close',()=>{
  const rw=ui.rewrite;if(!rw)return;ui.rewrite=null;
  notify(rw.replaced?copy.editReplaced:rw.accepted?copy.tryApplied:copy.tryUnchanged);
  view.querySelector('[data-action="try-another"]')?.focus();
 });
}
/* The QR for employers (spec 2026-11-25-yocv-qr-verify-design): made by the server from its own session, hidden offline.
   A QR made before the CV changed is dropped by buildCv, so the button comes back with a note. */
const qrSrc=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
// In UTC, as the employer page prints the same dates (server/cv/verify.js dateOf), so both say the same day.
const longDate=iso=>{const t=Date.parse(iso);return Number.isFinite(t)?new Date(t).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}):'';};
function verifyHTML(){
 if(state.offline)return '';
 const v=C.buildCv(state,copy).verify,stale=Boolean(state.verify)&&!v;
 const body=v?`<div class="verify-made"><img class="verify-qr" src="${E(qrSrc(v.qrSvg))}" alt="${E(copy.verifyScan)}" width="180" height="180"><div><p class="verify-code">${E(fill(copy.verifyCode,{code:v.code}))}</p><p class="field-help">${E(fill(copy.verifyUntil,{date:longDate(v.expiresAt)}))}</p><p class="field-help verify-url">${E(v.url)}</p><div class="action-row"><a class="secondary small" id="verify-open" href="${E(v.url)}" target="_blank" rel="noopener noreferrer">${E(copy.verifyOpen)}</a><button class="secondary small" data-action="show-cv-qr">${E(copy.verifyShow)}</button><button class="text-button" data-withdraw="${E(state.verify.checkId)}">${E(copy.verifyWithdraw)}</button></div></div></div>`
  :`${stale?`<p class="notice">${E(copy.verifyStale)}</p>`:''}<div class="action-row"><button class="secondary" data-action="make-cv-qr" ${ui.busy?'disabled':''}>${E(ui.busy?copy.verifyMaking:copy.verifyMake)}</button></div>`;
 return `<section class="claim-card verify print-hide" aria-labelledby="verify-title"><h2 id="verify-title">${E(copy.verifyHeading)}</h2><p class="field-help">${E(copy.verifyLead)}</p>${body}</section>`;
}
/* The close of the journey (spec 2026-11-25-yocv-journey-close-design): apply to the listing with the CV and its check,
   then the mocked Yo-ID list. Neither sends anything: the application is a mock-up and no YoID write happens. */
const isoDay=iso=>longDate(iso)||String(iso??'').slice(0,10);
function applyHTML(){
 const l=cfg?.journey?.listing;if(state.offline||!l)return '';
 const sent=state.application,can=C.canApply(state,copy);
 const body=sent?`<p class="notice" role="status">${E(fill(copy.applySent,{organisation:sent.organisation}))}</p>`
  :`<p class="field-help">${E(can?copy.applySends:copy.applyNeedsQr)}</p><div class="action-row"><button class="primary" data-action="apply" ${can?'':'disabled'}>${E(copy.applyButton)}</button></div>`;
 return `<section class="claim-card apply print-hide" aria-labelledby="apply-title"><h2 id="apply-title" tabindex="-1">${E(fill(copy.applyHeading,{title:l.title}))}</h2><p>${E(fill(copy.applyLead,{organisation:l.organisation,place:l.place,asks:l.asks}))}</p>${l.sample?`<p class="field-help">${E(copy.applySample)}</p>`:''}${body}</section>`;
}
function yoidHTML(){
 const items=C.yoidItems(state,copy,isoDay);if(!items.length)return '';
 const li=i=>`<li>${E(i.text)}${i.button?` <button class="text-button" data-withdraw="${E(i.checkId)}">${E(copy.verifyWithdraw)}</button>`:''}</li>`;
 const p=cfg?.journey?.person,yoid=p&&p.personaId===state.selector?.persona?`<p class="verify-code">${E(fill(copy.yoidId,{id:p.yoid}))}</p>`:'';
 return `<section class="claim-card yoid-record print-hide" aria-labelledby="yoid-record-title"><h2 id="yoid-record-title">${E(copy.yoidHeading)}</h2>${yoid}<p class="field-help">${E(copy.yoidNote)}</p><ul>${items.map(li).join('')}</ul></section>`;
}
/* The person shows the QR on their own phone to an informal employer, who scans it with theirs (spec 2026-11-27-yocv-phone-show-design). */
function showQr(){
 const v=C.buildCv(state,copy).verify,dlg=document.getElementById('show-qr-dialog');if(!v||!dlg)return;
 document.getElementById('show-qr-title').textContent=copy.showTitle;
 document.getElementById('show-qr-body').innerHTML=`<img class="show-qr-img" src="${E(qrSrc(v.qrSvg))}" alt="${E(copy.verifyScan)}"><p class="verify-code show-qr-code">${E(fill(copy.verifyCode,{code:v.code}))}</p><p>${E(copy.showCopy)}</p><p class="fine-print">${E(copy.showWho)}</p><p class="fine-print">${E(fill(copy.verifyUntil,{date:longDate(v.expiresAt)}))}</p>`;
 dlg.showModal();
}
// The withdraw call needs only the check's secret, not the CV session, so it works after the session has ended.
async function withdrawQr(checkId){
 const c=(state.checks||[]).find(x=>x.checkId===checkId);if(!c||ui.busy)return;
 ui.busy=true;rerender();
 const d=deadline();let res;
 try{res=await fetch('/api/cv/verify/'+encodeURIComponent(checkId)+'/withdraw',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({withdrawSecret:c.withdrawSecret}),signal:d.signal});}
 catch(e){ui.busy=false;const err=fetchError(e);if(err.network)goOffline();rerender();notify(err.network?copy.errServer:copy.errWithdraw);return;}
 finally{d.clear();}
 ui.busy=false;
 const data=await res.json().catch(()=>({}));
 if(!res.ok&&data.error?.code!=='withdrawn'){rerender();notify(data.error?.message||copy.errWithdraw);return;}
 state=C.withdrawnCheck(state,checkId,data.withdrawnAt||new Date().toISOString());
 rerender();notify(copy.withdrawDone);
}
// The first field that would fail the server's checks (server/cv/routes.js validateEntries), with its screen.
function checkWork(){
 const cur=ym(thisMonth());
 for(const [i,e] of state.entries.entries()){
  const bad=(screen,id,key)=>({entry:i,screen,id,message:copy[key]}),a=ym(e.months.start),b=ym(e.months.end);
  if(len(e.title)<2||len(e.title)>60)return bad(0,'e-title','errTitle');
  if(len(e.what)<20||len(e.what)>400)return bad(1,'e-what','errWhat');
  if((e.months.start&&a==null)||(e.months.end&&b==null)||(e.months.end&&!e.months.start)||a>cur||b>cur||(b!=null&&a>b))return bad(3,'e-start','errMonths');
  if(e.number&&(!Number.isInteger(e.number.value)||e.number.value<0||e.number.value>100000||!e.number.unit||!e.number.hedge))return bad(4,'e-value','errNumber');
  if(!KINDS.includes(e.confirm.kind)||(e.confirm.kind==='completion'&&!state.include.completions.includes(e.confirm.completionId)))return bad(6,null,'errConfirm');
 }
 if(!String(state.contact.name??'').trim())return {id:'c-name',message:copy.errName};
 if(document.querySelector('#c-email')?.checkValidity()===false)return {id:'c-email',message:copy.errEmail};
 return null;
}
/* Focus survives innerHTML replacement: by id, else by the button's data attributes. */
function focusSnapshot(){
 try{
  const a=document.activeElement;if(!a||!view.contains(a))return null;
  if(a.matches('.cv-paper[contenteditable="true"]'))return {sel:'.cv-paper[contenteditable="true"]',range:null};
  const sel=a.id?'#'+CSS.escape(a.id):a.tagName==='BUTTON'&&Object.keys(a.dataset).length?'button'+Object.entries(a.dataset).map(([k,v])=>`[data-${k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(v)}"]`).join(''):null;
  let range=null;try{if(typeof a.selectionStart==='number')range=[a.selectionStart,a.selectionEnd];}catch{}
  return sel?{sel,range}:null;
 }catch{return null;}
}
function focusRestore(f){if(!f)return;try{const el=view.querySelector(f.sel);if(!el||el.disabled)return;el.focus({preventScroll:true});if(f.range)el.setSelectionRange(...f.range);}catch{}}
// Every render tells the shell where the draft stands (the Overview CV card, the hero line and the footer mode label).
function announce(){document.dispatchEvent(new CustomEvent('yocv:draft',{detail:{...draftStatus(),offline:state.offline}}));}
// A render while the paper is being edited (the opportunities arriving, a toast-only call) keeps what was typed.
function render(){
 if(!cfg)return;
 const f=focusSnapshot(),typed=ui.cvDoc?paperEl()?.innerHTML:null;
 view.innerHTML=[recordStep,workStep,reviewStep,cvStep][state.step]();
 if(typed!=null){const a=paperEl();if(a)a.innerHTML=typed;}
 view.setAttribute('aria-busy',String(ui.busy));focusRestore(f);announce();
}
// A step change writes the hash (#/cv, #/cv/2 to #/cv/4) so Back works; the shell's hashchange then finds the step
// already shown. fromHash is the shell calling back for a hash it read, so nothing is written again.
function go(step,{fromHash=false}={}){
 const first=!view.innerHTML;
 if(step<2)cancelReview();if(step!==3)ui.cvDoc=false;
 state.step=step;state.maxStep=Math.max(step,state.maxStep);ui.error='';render();
 if(!fromHash){const h=step?'#/cv/'+(step+1):'#/cv';if(location.hash!==h)location.hash=h;}
 if(first)return;
 window.scrollTo({top:0,behavior:'instant'});view.querySelector('h2.step-title')?.focus({preventScroll:true});
}
function showError(message,id){ui.error=message;render();(id&&document.getElementById(id)||document.querySelector('#step-error'))?.focus();}
function rerender(){const y=window.scrollY;render();window.scrollTo({top:y,behavior:'instant'});}
/* Server access. Every request ends after 30 s (as card.js does): a timeout is a retryable error with its own copy,
   and a request the page cancelled (signal) is marked cancelled and shows nothing. */
function deadline(signal){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),DEADLINE_MS);
 if(signal){if(signal.aborted)c.abort();else signal.addEventListener('abort',()=>c.abort(),{once:true});}
 return {signal:c.signal,clear:()=>clearTimeout(t)};
}
function fetchError(e,signal){
 if(signal?.aborted)return Object.assign(new Error(copy.errServer),{cancelled:true});
 if(e&&e.name==='AbortError')return Object.assign(new Error(copy.errTimeout),{timeout:true,retryable:true});
 return Object.assign(new Error(copy.errServer),{network:true});
}
async function post(path,body,{signal}={}){
 const d=deadline(signal);let res;
 try{res=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:d.signal});}
 catch(e){throw fetchError(e,signal);}
 finally{d.clear();}
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw Object.assign(new Error(data.error?.message||copy.errServer),{code:data.error?.code||'',status:res.status,retryable:!!data.error?.retryable,fields:Array.isArray(data.error?.fields)?data.error.fields:[]});
 return data;
}
function goOffline(){state.offline=true;announce();}
// A session call. On 410 session_expired: re-open the record with the same selector, keep the entries, the ticks and
// the decisions, and retry once. check and skills read the entries the last review stored, so those are stored again first.
async function cvPost(path,body,opts={}){
 const send=()=>post(path,{...body,sessionId:state.sessionId},opts);
 try{return await send();}
 catch(e){
  if(e.code!=='session_expired')throw e;
  state.sessionId=(await post('/api/cv/record',state.selector||{},opts)).sessionId;
  if(path!=='/api/cv/review'){
   await post('/api/cv/review',C.reviewPayload(state),opts);ui.reviewSession=state.sessionId;
   // The review stores skills without the hand-added ones; put them back so a later call (the QR check) sees them.
   if(path!=='/api/cv/skills'&&state.handAdded.length)await post('/api/cv/skills',{sessionId:state.sessionId,include:state.include,handAdded:state.handAdded},opts);
  }
  return send();
 }
}
// A review in flight is cancelled by a newer review or by leaving Step 2 (Back), so only the review the page shows can
// answer, and only that one writes the server session.
function cancelReview(){const ac=ui.reviewAbort;if(!ac)return;ui.reviewAbort=null;ac.abort();if(ui.busy){ui.busy=false;ui.reviewed=null;}}
const reviewKey=()=>JSON.stringify({...C.reviewPayload(state),sessionId:null});
const reviewFresh=()=>!!state.review&&ui.reviewed===reviewKey()&&ui.reviewSession===state.sessionId;
// A new review replaces the proposals, the skills and every decision.
async function loadReview(){
 const key=reviewKey();
 if(reviewFresh()||ui.busy&&ui.reviewed===key)return;
 cancelReview();replaceEdit();
 const ac=new AbortController();
 Object.assign(state,{review:null,skills:[],decisions:{},handAdded:[],profile:null,generation:null,maxStep:2});
 Object.assign(ui,{reviewed:key,reviewSession:state.sessionId,reviewAbort:ac,retry:false,reviewMenu:[],editing:null,editError:'',addSkill:'',profileNote:'',busy:true});
 render();
 let r=null;
 if(!state.offline){
  try{r=await cvPost('/api/cv/review',C.reviewPayload(state),{signal:ac.signal});ui.reviewSession=state.sessionId;ui.reviewMenu=r.menu||[];}
  catch(e){
   if(e.cancelled||ui.reviewed!==key)return;
   if(!e.network){Object.assign(ui,{busy:false,reviewed:null,reviewAbort:null,retry:!!e.retryable});showError(e.message);return;}
   goOffline();
  }
 }
 if(ui.reviewed!==key)return;
 ui.reviewAbort=null;
 if(!r)r=C.offlineReview(state,rules,new Date().toISOString());
 Object.assign(state,{review:{entries:r.entries},skills:r.skills,generation:r.generation});
 ui.busy=false;render();
}
const fieldsOf=({place,confirm,...fields}={})=>fields;
const words=s=>String(s??'').split(/[\s,]+/).filter(Boolean);
// The entry the profile line names, as profileLine picks it: the first with the most months.
const profileFields=months=>C.profileInput(state).entries.find(e=>C.monthsBetween(e.months.start,e.months.end,new Date().toISOString())===months)||{};
// An edit or the profile line, checked by /api/cv/check online and by the same core check offline. {ok} or {ok:false, message}.
async function checkText(body){
 if(!state.offline){
  try{const r=await cvPost('/api/cv/check',body);return r.ok?{ok:true}:{ok:false,message:r.message};}
  catch(e){if(!e.network)return {ok:false,message:e.message};goOffline();}
 }
 const r=body.kind==='profile'
  ?C.checkCvText(body.text,{fields:profileFields(body.months),role:state.role,kind:'profile',extraNumbers:[body.months],extraNames:['Yoma',...body.skillNames.flatMap(words)]},rules)
  :C.checkCvText(body.text,{fields:fieldsOf(state.entries[body.entryIndex]),role:state.role,kind:'bullet'},rules);
 return r.ok?{ok:true}:{ok:false,message:copy['reason_'+r.reason]||r.reason};
}
// Once every bullet and skill is decided, the profile line from accepted material only, checked before it is shown.
// A change in what was accepted replaces it and clears its decision.
async function refreshProfile(){
 const done=allDecided(),next=done?C.profileLine({...C.profileInput(state),nowIso:new Date().toISOString()}):null;
 if(!next)ui.profileNote=done?copy.profileNone:'';
 if(next?next.text===state.profile?.text&&next.months===state.profile?.months:!state.profile)return;
 const {profile,...rest}=state.decisions,run=++ui.profileRun;
 Object.assign(state,{profile:null,decisions:rest});
 if(ui.editing==='profile')ui.editing=null;
 if(!next)return;
 ui.profileNote='';
 const r=await checkText({kind:'profile',text:next.text,months:next.months,skillNames:acceptedSkillNames()});
 if(run!==ui.profileRun)return;
 if(r.ok)state.profile=next;else ui.profileNote=copy.profileNone;
}
const proposalOf=key=>{const [i,j]=key.split(':').map(Number);return state.review.entries.find(d=>d.index===i).proposals[j];};
// An edit goes on only once the check answers ok. A refusal shows the reason and keeps the edit open.
async function saveEdit(key){
 const text=ui.editText.trim();
 const body=key==='profile'?{kind:'profile',text,months:state.profile.months,skillNames:acceptedSkillNames()}:{kind:'bullet',entryIndex:Number(key.split(':')[0]),text};
 const r=await checkText(body);
 if(r.ok){replaceEdit();state=C.decide(state,key,'edited',text);Object.assign(ui,{editing:null,editError:''});if(key!=='profile')await refreshProfile();}
 else ui.editError=r.message;
 rerender();
 (r.ok?view.querySelector(`[data-edit="${CSS.escape(key)}"]`):document.querySelector('#edit-error'))?.focus();
}
async function addSkill(){
 const name=ui.addSkill;if(!name)return;
 ui.busy=true;render();
 try{
  const handAdded=[...state.handAdded,{name}],r=await cvPost('/api/cv/skills',{include:state.include,handAdded});
  Object.assign(state,{handAdded,skills:r.skills});ui.addSkill='';ui.error='';
 }catch(e){if(e.network)goOffline();ui.error=e.network?copy.checkOffline:e.message;}
 ui.busy=false;await refreshProfile();render();
}
async function loadOpportunities(){
 const role=state.role;
 if(state.offline||!role||ui.opps?.role===role&&ui.opps.state!=='unavailable')return;
 ui.opps={state:'loading',items:[],source:null,role};render();
 let o;
 try{
  const res=await fetch('/api/yoma/opportunities?role='+encodeURIComponent(role),{cache:'no-store'}),data=res.ok?await res.json():{unavailable:true};
  o=data.unavailable?{state:'unavailable',items:[],source:null,role}:{state:data.items.length?'ready':'empty',items:data.items,source:data.source||'live',role};
 }catch{o={state:'unavailable',items:[],source:null,role};}
 if(ui.opps?.role!==role)return;
 ui.opps=o;
 if(state.step===3){const y=window.scrollY;render();window.scrollTo({top:y,behavior:'instant'});}
}
function download(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);notify(copy.downloadDone);
}
// The Word file and the PDF come from POST /api/cv/docx and /api/cv/pdf, so their buttons show only while the server
// answers. The photo and the optional details (date of birth, ID number, state of origin) stay in this browser, as the
// page promises. The QR check goes with the CV; the PDF route re-validates it and the Word route ignores it.
async function downloadDocx(){return downloadMade('/api/cv/docx','YoCV-CV.docx',DOCX_TYPE);}
async function downloadPdf(){return downloadMade('/api/cv/pdf','YoCV-CV.pdf','application/pdf');}
async function downloadMade(path,name,type){
 const cv={...C.buildCv(state,copy),optional:{photo:'',dateOfBirth:'',idNumber:'',stateOfOrigin:''}};
 const d=deadline();let res;
 try{res=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cv}),signal:d.signal});}
 catch(e){const err=fetchError(e);if(err.network){goOffline();rerender();}notify(err.message);return;}
 finally{d.clear();}
 if(!res.ok){const data=await res.json().catch(()=>({}));notify(data.error?.message||copy.errServer);return;}
 download(name,await res.blob(),type);
}
// The server gets the CV without contact or optional details: none of them go on the check. The QR is tied to the CV
// that was sent, so a change made while the request runs leaves it stale. An ended session is re-opened as for every call.
// A hand-edited CV whose line the server refuses gets that line named and the way out (edit it or Undo all changes),
// not the advice to go back to Review, which would replace the edit. The server's checks are unchanged.
function editedLineRefused(cv,fields){
 const m=/^cv\.(experience|skills)\.(\d+)(?:\.bullets\.(\d+))?$/.exec(String(fields?.[0]??''));if(!m)return '';
 const x=cv[m[1]]?.[Number(m[2])];
 const line=m[1]==='skills'?x?.name:m[3]!=null?x?.bullets?.[Number(m[3])]:x?.title;
 return line?fill(copy.errVerifyEdited,{line}):'';
}
async function makeQr(){
 if(ui.busy)return;
 const cv={...C.buildCv(state,copy),contact:{phone:'',email:'',town:''},optional:{photo:'',dateOfBirth:'',idNumber:'',stateOfOrigin:''},verify:null};
 ui.busy=true;rerender();
 let data;
 try{data=await cvPost('/api/cv/verify',{cv});}
 catch(e){ui.busy=false;if(e.network)goOffline();rerender();notify(e.network?copy.errServer:(state.manualCv&&e.code==='invalid_input'&&editedLineRefused(cv,e.fields))||e.message||copy.errVerify);return;}
 ui.busy=false;
 if(typeof data.url!=='string'){rerender();notify(copy.errVerify);return;}
 state.verify={checkId:data.checkId,code:data.code,url:data.url,qrSvg:data.qrSvg,expiresAt:data.expiresAt,fp:C.cvFingerprint(cv)};
 state.checks=[...(state.checks||[]),{checkId:data.checkId,code:data.code,madeAt:new Date().toISOString(),expiresAt:data.expiresAt,withdrawSecret:String(data.withdrawSecret??'')}];
 rerender();document.querySelector('#verify-open')?.focus();
}
const recordPage=record=>`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(copy.recordTitle)}</title><style>body{font:16px/1.5 Arial,Helvetica,"Liberation Sans",sans-serif;max-width:720px;margin:32px auto;padding:0 16px;color:#020304}.record-row{border-top:1px solid #dce0e5;margin-top:16px;padding-top:8px}p,li,dd{overflow-wrap:anywhere}pre.record-text{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:8px 0 0}</style>${C.renderRecordHtml(record,copy)}</html>`;
// Steps 3 and 4 need valid work answers and a fresh review; anything stale goes back through the review.
async function enter(step){
 if(step<2)return go(step);
 const bad=checkWork();
 if(bad){if(state.step!==1)go(1);if(bad.entry!=null){ui.entry=bad.entry;ui.screen=bad.screen;}showError(bad.message,bad.id);return;}
 if(step===3&&reviewFresh()&&C.readyForCv(state)){go(3);loadOpportunities();return;}
 go(2);await loadReview();
}
async function loadMenu(role){
 if(state.offline||!role||!listed(role)||ui.menus[role])return;
 try{const res=await fetch('/api/cv/menu?role='+encodeURIComponent(role),{cache:'no-store'});ui.menus[role]=res.ok?await res.json():{menu:[],source:'none'};}
 catch{ui.menus[role]={menu:[],source:'none'};}
 if(state.step===0&&state.role===role)render();
}
/* The record the shell read (or null on sign out): every item ticked, the contact line prefilled from the Yoma
   profile, the role picked from the persona's trade when none is chosen yet. */
function applyRecord(record,selector,sessionId){
 Object.assign(state,{sessionId:sessionId??null,selector:selector??null,record:record??null});
 if(!record){state.include={completions:[],credentials:[],selfAttested:[]};sync();return;}
 const u=record.user||{};
 Object.assign(state,{include:{completions:record.completions.map(c=>c.evidenceId),credentials:record.credentials.map(c=>c.id),selfAttested:record.selfAttested.map(a=>a.evidenceId)},
  contact:{...state.contact,name:u.displayName??'',phone:u.phoneNumber??'',town:u.city??''}});
 for(const f of ui.forms)if(f.confirm==='completion'&&!state.include.completions.includes(f.completionId))f.completionId='';
 const persona=cfg.accounts.personas.find(p=>p.id===selector?.persona),match=cfg.roles.find(r=>r.tradeId&&r.tradeId===persona?.trade);
 if(!state.role&&match)state.role=match.name;
 sync();
}
function useRecord(record,selector,sessionId){applyRecord(record,selector,sessionId);ui.error='';render();loadMenu(state.role);}
// Reset: the draft goes, the person stays. The record is applied again so Step 1 shows the ticks and the role.
function clearDraft(){
 cancelReview();
 const {offline,record,selector,sessionId}=state;
 state=C.newCvState();state.offline=offline;ui=freshUi(ui.menus);
 applyRecord(record,selector,sessionId);
 render();
 if(/^#\/cv\//.test(location.hash))history.replaceState(null,'','#/cv');
}
function draftStatus(){
 return {step:state.step,accepted:Object.values(state.decisions).filter(d=>d.decision==='accepted'||d.decision==='edited').length,ready:C.readyForCv(state),
  dirty:state.step>0||state.entries.some(e=>e.title||e.what)};
}
// The CV lines the Yo-ID QR check carries: the experience of the built CV when it holds a line, else null.
function checkCv(){const cv=C.buildCv(state,copy);return cv.experience.length?{experience:cv.experience}:null;}
// The shell read step n from the hash: shown when the draft allows it, else Step 1 and the hash corrected.
function showStep(n){
 const target=n<=state.maxStep?n:0;
 if(target!==n)history.replaceState(null,'',target?'#/cv/'+(target+1):'#/cv');
 if(state.step===target&&view.innerHTML)return;
 if(target<2)go(target,{fromHash:true});else enter(target);
}
function readPhoto(file){
 if(!file)return;
 if(!PHOTO_TYPES.includes(file.type)||file.size>PHOTO_MAX){showError(copy.errPhoto,'o-photo');return;}
 const reader=new FileReader();
 reader.onload=()=>{replaceEdit();state.optional.photo=String(reader.result);ui.error='';render();};
 reader.readAsDataURL(file);
}
/* mount(container, api): the shell hands over the CV tab's container, the config it fetched (offline: the browser
   copies), and its confirm and notify. Returns showStep for the hash and goOffline for a failed record read. */
function mount(container,shell){
 view=container;api=shell;cfg=shell.cfg;copy=cfg.copy||shell.copy||copy;rules=cfg.rules||rules;state.offline=!!shell.offline;
 bindView();
 return {showStep,goOffline:()=>{goOffline();render();}};
}
function bindView(){
bindRewrite();
view.addEventListener('input',event=>{
 const el=event.target,f=ui.forms[ui.entry];
 if(el.dataset.e&&f){f[el.dataset.e]=el.value;sync();
  if(el.dataset.e==='what')document.querySelector('#what-count').textContent=fill(copy.countOf,{n:len(el.value),max:400});
  if(el.dataset.e==='title')view.querySelector(`[data-entry="${ui.entry}"]`).textContent=fill(copy.entryTab,{n:ui.entry+1,title:el.value.trim()||copy.entryUntitled});}
 if(el.dataset.contact){replaceEdit();state.contact[el.dataset.contact]=el.value;}
 if(el.dataset.optional){replaceEdit();state.optional[el.dataset.optional]=el.value;}
 if(el.dataset.roleText!==undefined){state.role=el.value.trim();if(ui.roleOther){const btn=view.querySelector('[data-action="to-work"]');if(btn)btn.disabled=!state.role;}}
 if(el.dataset.editText!==undefined)ui.editText=el.value;
});
view.addEventListener('change',event=>{
 const el=event.target;
 if(el.dataset.include){const k=el.dataset.include,ids=state.record[k].map(x=>k==='credentials'?x.id:x.evidenceId),on=new Set(state.include[k]);if(el.checked)on.add(el.value);else on.delete(el.value);state.include[k]=ids.filter(id=>on.has(id));}
 if(el.dataset.rolePick!==undefined){if(el.value==='__other__'){ui.roleOther=true;state.role='';render();document.querySelector('#role-other')?.focus();}else{ui.roleOther=false;state.role=el.value;render();loadMenu(state.role);}}
 if(el.id==='o-photo')readPhoto(el.files?.[0]);
 if(el.dataset.addSkill!==undefined){ui.addSkill=el.value;rerender();}
});
view.addEventListener('toggle',event=>{if(event.target.id==='optional-fields')ui.optionalOpen=event.target.open;},true);
// Edit as a document: a double-click on the paper starts editing with the caret where it landed; Escape with nothing
// selected asks whether to finish (Done) or keep editing; a paste goes in as plain text.
view.addEventListener('dblclick',event=>{
 if(ui.cvDoc||state.step!==3)return;
 const paper=event.target.closest?.('.cv-paper');if(!paper||!view.contains(paper))return;
 const top=paper.getBoundingClientRect().top,{clientX:x,clientY:y}=event;
 startDoc();
 const after=paperEl();if(after)placeCaret(x,y+after.getBoundingClientRect().top-top);
});
view.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||!ui.cvDoc)return;
 const article=paperEl();if(!article||!article.contains(event.target))return;
 const sel=window.getSelection();if(sel&&!sel.isCollapsed)return;
 event.preventDefault();confirmAction(copy.editEscapeTitle,copy.editEscapeCopy,copy.editDone,finishDoc,copy.editKeep);
});
view.addEventListener('paste',event=>{
 const article=paperEl();if(!article||!article.contains(event.target))return;
 event.preventDefault();document.execCommand('insertText',false,event.clipboardData?.getData('text/plain')||'');
});
view.addEventListener('click',async event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 const f=ui.forms[ui.entry],d=button.dataset;
 // Back or a step pill while the paper is being edited asks first, as Escape does: Done keeps what was typed, then
 // the step changes; Keep editing stays. finishDoc stores the document before its first await, so the step can follow.
 if(ui.cvDoc&&(d.step!==undefined&&Number(d.step)<3||d.action==='back')){const after=d.step!==undefined?()=>enter(Number(d.step)):()=>go(state.step-1);confirmAction(copy.editEscapeTitle,copy.editEscapeCopy,copy.editDone,()=>{finishDoc();after();},copy.editKeep);return;}
 if(d.step!==undefined){enter(Number(d.step));return;}
 if(d.chip){f[d.chip]=f[d.chip]===d.value&&d.chip!=='confirm'?'':d.value;if(d.chip==='confirm'&&d.value!=='completion')f.completionId='';sync();render();return;}
 if(d.entry!==undefined){ui.entry=Number(d.entry);ui.screen=0;ui.error='';render();return;}
 if(d.gotoEntry!==undefined){ui.entry=Number(d.gotoEntry);ui.screen=0;ui.error='';go(1);return;}
 if(d.decide){replaceEdit();state=C.decide(state,d.decide,d.decision);if(ui.editing===d.decide)ui.editing=null;rerender();await refreshProfile();rerender();return;}
 if(d.edit){const k=d.edit,x=state.decisions[k];ui.editing=k;ui.editError='';ui.editText=x?.decision==='edited'?x.text:k==='profile'?state.profile.text:proposalOf(k).text;rerender();document.querySelector('#edit-text')?.focus();return;}
 if(d.save){await saveEdit(d.save);return;}
 if(d.withdraw){const id=d.withdraw;confirmAction(copy.withdrawTitle,copy.withdrawCopy,copy.withdrawAction,()=>withdrawQr(id));return;}
 const action=d.action;
 if(action==='back')go(state.step-1);
 if(action==='to-work'){const other=ui.roleOther||(!!state.role&&!listed(state.role)),ok=state.offline?!!state.role:!!state.record&&(listed(state.role)||typedRoleOk(state.role));
  if(!ok){showError(state.offline?copy.errRoleOffline:other?copy.errRoleTyped:copy.errRole,state.offline?'role-offline':other?'role-other':'role');return;}go(1);}
 if(action==='to-review')await enter(2);
 if(action==='to-cv'&&C.readyForCv(state)){go(3);loadOpportunities();}
 if(action==='retry-review'){ui.retry=false;ui.error='';await loadReview();}
 if(action==='cancel-edit'){ui.editing=null;ui.editError='';rerender();}
 if(action==='add-skill')await addSkill();
 if(action==='edit-cv'){if(ui.cvDoc)await finishDoc();else startDoc();}
 if(action==='doc-done')await finishDoc();
 if(action==='doc-undo')undoDoc();
 if(action==='try-another')openRewrite();
 if(action==='download-pdf')await downloadPdf();
 if(action==='download-docx')await downloadDocx();
 if(action==='make-cv-qr')await makeQr();
 if(action==='show-cv-qr')showQr();
 if(action==='apply'&&C.canApply(state,copy)){state=C.applied(state,cfg.journey,new Date().toISOString());rerender();document.querySelector('#apply-title')?.focus?.();}
 if(action==='download-text')download('YoCV-CV.txt',C.buildCvText(C.buildCv(state,copy),copy),'text/plain;charset=utf-8');
 if(action==='download-record-html')download('YoCV-evidence.html',recordPage(C.buildCvRecord(state,copy)),'text/html;charset=utf-8');
 if(action==='download-record-json')download('YoCV-evidence.json',JSON.stringify(C.buildCvRecord(state,copy),null,2),'application/json');
 if(action==='add-entry'){ui.forms.push(blankForm());ui.entry=ui.forms.length-1;ui.screen=0;sync();render();document.querySelector('#e-title')?.focus();}
 if(action==='remove-entry')confirmAction(copy.removeTitle,copy.removeCopy,copy.removeAction,()=>{ui.forms.splice(ui.entry,1);ui.entry=Math.max(0,ui.entry-1);ui.screen=0;sync();render();});
 if(action==='next-q'||action==='prev-q'){ui.screen=Math.min(SCREENS-1,Math.max(0,ui.screen+(action==='next-q'?1:-1)));render();view.querySelector('.q.current input,.q.current textarea,.q.current button')?.focus();}
 if(action==='remove-photo'){replaceEdit();state.optional.photo='';render();}
});
}
window.YoCVApp={mount,useRecord,clearDraft,draftStatus,checkCv};
})();
