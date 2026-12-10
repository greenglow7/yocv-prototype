'use strict';
// The app shell and the four steps (plan Tasks 15a and 15b): the review payload, the decisions, the offline review,
// and the routes and copy app.js runs on.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {newCvState,reviewPayload,decide,readyForCv,profileInput,offlineReview,profileLine,buildCv}=require('../core.js');
const {RULES}=require('../cv-rules.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

const {entry}=JSON.parse(read('tests/fixtures/cv-thandi.json'));
test('reviewPayload never carries the name, contacts, the place or the optional fields outside knownWords',()=>{
  const s={...newCvState(),sessionId:'a'.repeat(24),role:'Hairdresser',entries:[entry],contact:{name:'Thandi Mokoena',phone:'+27735550147',email:'t@example.org',town:'Khayelitsha',education:'Matric'},optional:{photo:'data:image/png;base64,xx',dateOfBirth:'2002-03-15',idNumber:'0203150000000',stateOfOrigin:''}};
  const {knownWords,...rest}=reviewPayload(s);
  const p=JSON.stringify(rest);
  assert.deepEqual(knownWords,['Khayelitsha','Thandi','Mokoena']);
  assert.ok(!/Thandi|Mokoena|\+27|example\.org|Khayelitsha|Matric|data:image|2002-03-15|0203150000000|"place"/.test(p));
});
// The record read and the mode label belong to the shell (tests/yoid-shell.test.cjs).
test('app.js runs Steps 1 and 2 on the new routes and copy, not the old flow',()=>{
  const s=read('app.js');
  for(const route of ['/api/cv/config','/api/cv/menu'])assert.ok(s.includes(route),route);
  assert.ok(!s.includes('/api/generate')&&!s.includes('sample-credential')&&!s.includes('Amina'));
  for(const k of ['copy.stepRecord','copy.stepWork','copy.stepReview','copy.stepCv','copy.recordOffline','copy.roleOffline'])assert.ok(s.includes(k),k);
  assert.ok(/wallet\s*===\s*'unavailable'/.test(s)&&s.includes('copy.walletUnavailable'),'Wallet not available is shown');
  assert.ok(s.includes('window.YoCVCopy')&&s.includes('window.YoCVRules'),'the offline start reads the browser files');
  assert.ok(!s.includes('Start the YoCV server with npm start'));
  assert.ok(!/marital|religion/i.test(s),'never collected (spec 10)');
  assert.ok(s.includes('copy.labelYoma'),'Step 1 heading Confirmed from Yoma');
  assert.ok(s.includes('credential.skills')||s.includes('.skills.map'),'spec 6 rule 6: each credential lists its skills');
});
test('index.html loads the catalogue and the rules before core.js and app.js, and the server serves them',()=>{
  const html=read('index.html');
  const at=f=>html.indexOf('src="'+f+'"');
  assert.ok(at('cv-copy.js')>0&&at('cv-copy.js')<at('cv-rules.js')&&at('cv-rules.js')<at('core.js')&&at('core.js')<at('app.js'));
  assert.ok(/<body class="yocv-app"/.test(html));
  const server=read('server.js');
  for(const f of ["'/cv-copy.js'","'/cv-rules.js'"])assert.ok(server.includes(f),f);
});

const copy=require('../cv-copy.js').en;
// One EntryDraft with two proposals, skills Hairstyling (S2) and Cosmetics (S1), and a profile proposal.
function withReview(s){
  const P=text=>({text,origin:'template',templateWording:false,sourceQuote:'braid hair at home',sourceFields:['what','number','months'],usedNumbers:['40','2025'],highlight:null,checks:['numbers','names','overstatement','opening','length','quote']});
  return {...s,step:2,sessionId:'a'.repeat(24),role:'Hairdresser',entries:[entry],
    record:{source:'sample',fictional:true,user:{id:'u1',firstName:'Thandi',displayName:'Thandi Mokoena',city:'Khayelitsha, Cape Town',phoneNumber:''},completions:[],credentials:[],selfAttested:[],wallet:'sample'},
    review:{entries:[{index:0,proposals:[P('Braided hair at home for about 40 customers a week since March 2025.'),P('Braided box braids and cornrows at home for about 40 customers a week.')],rejected:[],skills:[],needsDetail:false}]},
    generation:{mode:'sample',provider:'local',model:null,durationMs:1},
    skills:[{name:'Hairstyling',yomaSkill:null,level:'S2',label:copy.labelCustomer,sources:[{level:'S2',kind:'customer',ref:'V1',label:copy.labelCustomer}]},
      {name:'Cosmetics',yomaSkill:null,level:'S1',label:copy.labelYoma,sources:[{level:'S1',kind:'completion',ref:'c1',label:copy.labelYoma}]}],
    profile:{text:'Hairdresser with hairstyling and 9 months of braiding at home.',months:9},
    decisions:{}};
}
test('nothing reaches the CV without an Accept, and the profile line uses accepted material only',()=>{
  let s=withReview(newCvState());
  assert.equal(readyForCv(s),false);
  s=decide(s,'0:0','accepted'); s=decide(s,'0:1','left_out'); s=decide(s,'skill:Hairstyling','accepted'); s=decide(s,'skill:Cosmetics','left_out');
  const input=profileInput(s);
  assert.deepEqual(input.skills.map(k=>k.name),['Hairstyling'],'a left-out skill never reaches the profile line');
  assert.ok(!/cosmetics/i.test(profileLine({...input,nowIso:'2025-11-19T10:00:00Z'}).text));
  assert.equal(readyForCv(s),false,'profile still pending');
  s=decide(s,'profile','accepted');
  assert.equal(readyForCv(s),true);
  assert.deepEqual(buildCv(s,copy).skills.map(k=>k.name),['Hairstyling']);
  s=decide(s,'profile','edited','Hairdresser with hairstyling and 9 months of braiding at home for women.'); assert.equal(buildCv(s,copy).profile,'Hairdresser with hairstyling and 9 months of braiding at home for women.');
});
test('offlineReview uses the template and the core checks and labels the mode',()=>{
  const r=offlineReview({...newCvState(),role:'Hairdresser',entries:[entry]},RULES,'2025-11-19T10:00:00Z');
  assert.equal(r.generation.mode,'sample-offline'); assert.equal(r.entries[0].proposals[0].origin,'template'); assert.deepEqual(r.skills,[]);
});
test('offlineReview runs from the browser files alone, with no server and no /api/cv/config',()=>{
  // What index.html opened from disk has: cv-copy.js, cv-rules.js and core.js, nothing from the server.
  const vm=require('node:vm'),ctx={};vm.createContext(ctx);
  for(const f of ['cv-copy.js','cv-rules.js','core.js'])vm.runInContext(read(f),ctx,{filename:f});
  assert.ok(ctx.YoCVCopy&&ctx.YoCVRules&&ctx.YoCV);
  const r=ctx.YoCV.offlineReview({...ctx.YoCV.newCvState(),role:'Hairdresser',entries:[entry]},ctx.YoCVRules.RULES,'2025-11-19T10:00:00Z');
  assert.equal(r.generation.mode,'sample-offline');
  assert.ok(ctx.YoCV.checkCvText(r.entries[0].proposals[0].text,{fields:entry,role:'Hairdresser',kind:'bullet'},ctx.YoCVRules.RULES).ok);
});
test('app.js runs Steps 3 and 4 on the new routes',()=>{
  const s=read('app.js');
  for(const route of ['/api/cv/review','/api/cv/check','/api/cv/skills','/api/yoma/opportunities'])assert.ok(s.includes(route),route);
  assert.ok(!s.includes('window.print(')&&s.includes('offlineReview')&&s.includes('profileInput'),'the browser print goes (spec 2026-12-01 section 7)');
  assert.ok(/renderCvHtml\([^;\n]*headingLevel:\s*2/.test(s),'the on-page paper keeps one h1');
  for(const k of ['copy.downloadPdf','copy.downloadText','copy.downloadRecordHtml','copy.downloadRecordJson'])assert.ok(s.includes(k),k);
  for(const k of ['copy.accept','copy.edit','copy.leaveOut','copy.templateWording'])assert.ok(s.includes(k),k);
  assert.ok(s.includes('session_expired')&&s.includes('skillNames'),'an expired session re-opens the record; the profile check sends the skill names');
});
test('final review 7 and 8: every server request has a 30 s deadline with Retry, and a superseded review is aborted and changes nothing',()=>{
  const s=read('app.js');
  assert.ok(s.includes('AbortController')&&s.includes('30000')&&s.includes('copy.errTimeout')&&s.includes('copy.retry')&&s.includes('retry-review'),'a deadline, its copy and a Retry button');
  assert.ok(s.includes('reviewAbort')&&s.includes('e.cancelled'),'one AbortController per review, aborted by a newer review or Back');
  assert.ok(/if\(e\.cancelled\|\|ui\.reviewed!==key\)return;/.test(s),'the staleness check runs before any error is shown');
  for(const k of ['errTimeout','retry'])assert.equal(typeof copy[k],'string',k);
});
test('final review 9: the Word download sends no optional detail, and the page says so',()=>{
  const s=read('app.js');
  assert.ok(/optional:\{photo:'',dateOfBirth:'',idNumber:'',stateOfOrigin:''\}/.test(s.slice(s.indexOf('async function downloadDocx'))),'the four optional fields are blanked before the POST');
  assert.ok(s.includes('copy.downloadHelp')&&typeof copy.downloadHelp==='string'&&copy.downloadHelp.includes('PDF')&&copy.downloadHelp.includes('Word'),'one help line names both files');
  assert.ok(/optional:\{photo:'',dateOfBirth:'',idNumber:'',stateOfOrigin:''\}/.test(s.slice(s.indexOf('async function downloadPdf'))),'the PDF path blanks them too');
  assert.ok(copy.optionalHelp.includes('They stay in this browser.')&&read('index.html').includes('A photo and the other optional details stay in this browser.'),'the promise stays and is now true');
});
test('final review 10: the offline notice names what built the lines on the page',()=>{
  const s=read('app.js');
  assert.ok(/generation\?\.mode==='sample-offline'/.test(s)&&s.includes('copy.checkOffline')&&typeof copy.checkOffline==='string');
  assert.ok(!/ui\.error=e\.network\?copy\.reviewOffline/.test(s),'addSkill no longer relabels the server lines');
});
test('final review 16: a Yoma profile without a name, phone or town prefills empty strings and Continue still checks',()=>{
  const s=read('app.js');
  assert.ok(/name:u\.displayName\?\?'',phone:u\.phoneNumber\?\?'',town:u\.city\?\?''/.test(s));
  assert.ok(!s.includes('state.contact.name.trim()')&&/String\(state\.contact\.name\?\?''\)\.trim\(\)/.test(s));
});
test('spec 2026-12-01 section 5: the no-line card names the entry and offers a way back to it',()=>{
  const s=read('app.js');
  for(const k of ['copy.needsDetailFor','copy.needsDetailChecks','copy.goToEntry','data-goto-entry='])assert.ok(s.includes(k),k);
  assert.ok(!s.includes('copy.needsDetail}'),'the old one-sentence notice is gone');
  for(const k of ['needsDetailFor','needsDetailChecks','goToEntry'])assert.equal(typeof copy[k],'string',k);
  assert.ok(copy.needsDetailFor.includes('{title}')&&copy.needsDetailChecks.includes('{title}'));
});
test('plan 2026-12-04 Task 2: the finished CV is edited as a document and Done keeps it for every export',()=>{
  const s=read('app.js');
  for(const k of ["addEventListener('dblclick'",'readPaper(','cvFromParts(','state.manualCv=','copy.editDone','copy.editUndoAll','copy.editDocBar','copy.editReplaced','copy.editHint','copy.editSaved','copy.editUndone','copy.editEscapeTitle','copy.editEscapeCopy','editable:true','data-action="edit-cv"','contenteditable="true"'])assert.ok(s.includes(k),k);
  for(const k of ['editCvHTML','saveCv(','data-cv-bullet','startCvEdit','ui.cvEdit','data-action="save-cv"','data-action="cancel-cv"'])assert.ok(!s.includes(k),'gone: '+k);
  assert.ok(!s.includes('window.print('),'the browser print stays gone');
  assert.ok(/renderCvHtml\([^;\n]*headingLevel:\s*2[^;\n]*editable:true/.test(s),'the editable paper keeps one h1');
  const body=(name)=>{const i=s.indexOf(name);assert.ok(i>=0,name);const rest=s.slice(i+1);return rest.slice(0,Math.min(...['\nasync function','\nfunction','\nconst '].map(x=>rest.indexOf(x)).filter(j=>j>=0)));};
  // Final review: the spec clears the hand edit on a change on an earlier step, not on a visit. A new review (Your work
  // or Step 1 changed), a decision or a saved edit on Review replace it, with the notice once; Back alone keeps it.
  const go=body('function go(');assert.ok(!go.includes('manualCv')&&!go.includes('editReplaced'),'visiting an earlier step keeps the hand edit');
  const rep=body('function replaceEdit');assert.ok(rep.includes('manualCv=null')&&rep.includes('manualEdit=null')&&rep.includes('copy.editReplaced'),'replaceEdit clears the hand edit once, with the notice');
  const lr=body('async function loadReview');assert.ok(lr.includes('replaceEdit()')&&lr.indexOf('reviewFresh()')<lr.indexOf('replaceEdit()'),'a new review replaces the hand edit; a fresh one does not');
  assert.ok(/if\(d\.decide\)\{replaceEdit\(\);state=C\.decide\(/.test(s)&&/if\(r\.ok\)\{replaceEdit\(\);state=C\.decide\(state,key,'edited'/.test(s),'a decision or a saved edit on Review replaces it');
  assert.ok(/ui\.cvDoc&&\(d\.step!==undefined[^\n]*confirmAction\(copy\.editEscapeTitle,copy\.editEscapeCopy,copy\.editDone/.test(s),'Back or a step pill while editing asks first, as Escape does');
  const acc=body('function acceptRewriteKey');assert.ok(acc.includes('manualCv=null')&&acc.includes('manualEdit=null'),'an accepted rewrite clears the hand edit');
  // Final re-review: a changed contact, optional detail or photo on Your work replaces the hand edit, once, with the notice.
  const inp=s.slice(s.indexOf('if(el.dataset.contact)'),s.indexOf('if(el.id===\'o-photo\')'));
  assert.ok(/if\(el\.dataset\.contact\)\{?replaceEdit\(\);state\.contact\[/.test(inp)&&/if\(el\.dataset\.optional\)\{?replaceEdit\(\);state\.optional\[/.test(inp),'the input handler replaces the hand edit before a contact or optional value is written');
  assert.ok(/reader\.onload=\(\)=>\{replaceEdit\(\);state\.optional\.photo=/.test(body('function readPhoto')),'a new photo replaces the hand edit');
  assert.ok(/action==='remove-photo'\)\{replaceEdit\(\);state\.optional\.photo=''/.test(s),'removing the photo replaces the hand edit');
  const done=body('async function finishDoc');
  assert.ok(done.includes('readPaper(')&&done.includes('cvFromParts(')&&done.includes('manualCv:null'),'Done reads the paper and rebuilds from the generated CV');
  assert.ok(done.indexOf('rerender()')<done.indexOf("checkText({kind:'bullet'"),'the checks after Done never block the paper');
  assert.ok(!done.includes('refreshProfile'),'the profile is frozen on the final screen');
  assert.ok(!s.includes('applyCvEdits('),'the form path is gone from the page; core keeps applyCvEdits');
  for(const k of ['editDocBar','editDone','editUndoAll','editSaved','editUndone','editReplaced','editHint','editEscapeTitle','editEscapeCopy','editKeep','recordManualEdit','recordManualChecks','recordManualText'])assert.equal(typeof copy[k],'string',k);
  const css=read('styles.css');
  assert.ok(css.includes('.edit-bar{')&&/\.edit-bar\{[^}]*position:sticky;top:80px/.test(css),'the editing bar is sticky under the top bar');
  assert.ok(/@media print\{[^\n]*\.edit-bar/.test(css),'and hidden in print');
  assert.ok(!css.includes('.cv-edit-line'),'the form styles are gone');
});
test('spec 2026-12-01 section 6: Try another version, bound to copy keys, one route and acceptRewrite',()=>{
  const s=read('app.js');
  for(const k of ['copy.tryAnother','copy.tryShorter','copy.trySkill','copy.tryCustom','copy.tryCustomHelp','copy.tryGenerate','copy.tryCurrent','copy.tryProposed','copy.tryNoChange','copy.tryNone','copy.tryOffline','copy.tryApplied',"'/api/cv/rewrite'",'acceptRewrite(','data-action="try-another"','data-accept-rewrite=','copy.tryAcceptAll','copy.tryDismiss'])assert.ok(s.includes(k),k);
  assert.ok(s.includes('rewriteTemplate('),'offline, Shorter is built in this browser');
  assert.ok(read('index.html').includes('<dialog id="rewrite-dialog"'));
  for(const k of ['tryNoChange','tryAnother','tryShorter','trySkill','tryCustom','tryCustomHelp','tryGenerate','tryCurrent','tryProposed','tryAcceptAll','tryDismiss','tryNone','tryOffline','tryApplied','reason_skill_not_in_answer','reason_instruction_needs_model'])assert.equal(typeof copy[k],'string',k);
  assert.equal(copy.tryAnother,'Try another version');assert.equal(copy.tryNoChange,'No change proposed');
  assert.equal(copy.tryNone,'No line passed the checks. Your CV is unchanged.');
  assert.equal(copy.reason_instruction_needs_model,'A custom instruction needs a model. This server runs in sample mode.');
  // The accept path never rebuilds the profile (spec section 11, call 3).
  const start=s.indexOf('function acceptRewriteKey');assert.ok(start>=0);
  const rest=s.slice(start+1),body=rest.slice(0,Math.min(...['\nasync function','\nfunction'].map(x=>rest.indexOf(x)).filter(i=>i>=0)));
  assert.ok(!body.includes('refreshProfile'));
});
test('plan 2026-12-04 Task 1: suggested lines show without the number highlight, the data keeps it',()=>{
  const s=read('app.js');
  assert.ok(!s.includes('<mark'),'no <mark> on the review page');
  assert.ok(!s.includes('marked('),'the marked helper is gone');
  assert.ok(s.includes('claim-text">${E(edited??p.text)}'),'the proposal renders its escaped text');
  // Review Focus 5: the proposal data still carries highlight.
  assert.ok(s.includes('highlight:bullet.highlight'),'proposals keep highlight');
  assert.ok(/highlight/.test(read('tests/cv-draft.test.cjs'))&&/highlight/.test(read('tests/cv-sentence.test.cjs')),'the data tests still assert highlight');
});
// The reader and the QR notice run in the browser; they are lifted out of app.js and run against a small fake paper.
const lift=(src,name)=>{const i=src.indexOf('function '+name+'(');assert.ok(i>=0,name);const rest=src.slice(i);return rest.slice(0,rest.indexOf('\n}\n')+2);};
const fakeEl=(tag,attrs={},kids=[])=>{
  const children=typeof kids==='string'?[]:kids,own=typeof kids==='string'?kids:'';
  const el={tagName:tag.toUpperCase(),dataset:{},children};
  for(const [k,v] of Object.entries(attrs))el.dataset[k]=v;
  Object.defineProperty(el,'textContent',{get:()=>own+children.map(c=>c.textContent).join(' ')});
  el.querySelectorAll=sel=>{const out=[];const walk=n=>{for(const c of n.children){if(c.tagName===sel.toUpperCase())out.push(c);walk(c);}};walk(el);return out;};
  return el;
};
const ulOf=(cv,items)=>fakeEl('ul',{cv},items.map(t=>fakeEl('li',{},t)));
test('plan 2026-12-04 review: readPaper keeps a line typed under a heading or a title after Backspace removed the list',()=>{
  const readPaper=new Function('return '+lift(read('app.js'),'readPaper'))();
  const entry=(i,title,meta,list)=>fakeEl('div',{cv:'entry',entry:String(i)},[fakeEl('h4',{cv:'title'},title),fakeEl('p',{cv:'meta'},meta),...list]);
  const h=(t,section)=>fakeEl('h3',{cv:'heading',section},t);
  // The whole paper as generated: every block is read back.
  const full=fakeEl('article',{},[fakeEl('h2',{cv:'name'},'T'),fakeEl('p',{cv:'profile'},'Hairdresser.'),h(copy.cvExperience,'experience'),
    fakeEl('div',{cv:'experience'},[entry(0,'Braiding','Khayelitsha · 2025',[ulOf('bullets',['One.','Two.'])])]),
    h(copy.cvSkills,'skills'),ulOf('skills',['Customer Service (Confirmed from Yoma)']),h(copy.learningHeading,'learning'),ulOf('learning',['A course.']),
    h(copy.cvEducation,'education'),fakeEl('p',{cv:'education'},'Matric')]);
  const a=readPaper(full);
  assert.deepEqual(a.experience,[{index:0,title:'Braiding',meta:'Khayelitsha · 2025',bullets:['One.','Two.']}]);
  assert.deepEqual([a.skills,a.learning,a.education],[['Customer Service (Confirmed from Yoma)'],['A course.'],'Matric']);
  // Every skill and learning line deleted with Backspace (the list is gone), new lines typed under the heading;
  // the entry's bullets deleted and a new line typed under the dates.
  const typed=fakeEl('article',{},[fakeEl('h2',{cv:'name'},'T'),h(copy.cvExperience,'experience'),
    fakeEl('div',{cv:'experience'},[entry(0,'Braiding','Khayelitsha · 2025',[fakeEl('div',{},'Braided hair every week.')])]),
    h(copy.cvSkills,'skills'),fakeEl('div',{},'Patience'),fakeEl('div',{},'Listening'),h(copy.learningHeading,'learning'),fakeEl('p',{},'A typed course.'),
    h(copy.cvEducation,'education'),fakeEl('div',{},'Matric, 2020')]);
  const b=readPaper(typed);
  assert.deepEqual(b.skills,['Patience','Listening'],'the typed skills are the Skills section');
  assert.deepEqual(b.learning,['A typed course.']);
  assert.equal(b.education,'Matric, 2020');
  assert.deepEqual(b.experience[0],{index:0,title:'Braiding',meta:'Khayelitsha · 2025',bullets:['Braided hair every week.']},'the typed line is a bullet, not part of the dates');
  // A line typed above a list that is still there joins that list, first.
  const above=readPaper(fakeEl('article',{},[h(copy.cvSkills,'skills'),fakeEl('div',{},'Patience'),ulOf('skills',['Customer Service (Confirmed from Yoma)'])]));
  assert.deepEqual(above.skills,['Patience','Customer Service (Confirmed from Yoma)']);
});
// Enter in the middle or at the end of a <p>, a heading or an entry's bare line clones the block with its attributes
// (Chromium, Firefox and WebKit), so a kind can appear twice. Done must keep both halves.
test('final review: Enter inside the profile, the name, a title, the dates or the education line keeps the second block',()=>{
  const readPaper=new Function('return '+lift(read('app.js'),'readPaper'))();
  const h=(t,section)=>fakeEl('h3',{cv:'heading',section},t);
  const split=fakeEl('article',{},[fakeEl('h2',{cv:'name'},'Thandi'),fakeEl('h2',{cv:'name'},'M.'),
    fakeEl('p',{cv:'profile'},'Hairdresser.'),fakeEl('p',{cv:'profile'},'Two years at home.'),h(copy.cvExperience,'experience'),
    fakeEl('div',{cv:'experience'},[
      fakeEl('div',{cv:'entry',entry:'0'},[fakeEl('h4',{cv:'title'},'Braiding'),fakeEl('h4',{cv:'title'},'and cornrows'),fakeEl('p',{cv:'meta'},'Khayelitsha'),fakeEl('p',{cv:'meta'},'2025'),ulOf('bullets',['One.'])]),
      // The second entry's list was removed with Backspace, a line typed, then Enter split the entry itself.
      fakeEl('div',{cv:'entry',entry:'1'},[fakeEl('h4',{cv:'title'},'Selling'),fakeEl('p',{cv:'meta'},'2024'),fakeEl('div',{},'Sold airtime.')]),
      fakeEl('div',{cv:'entry',entry:'1'},[fakeEl('div',{},'Kept the float.')])]),
    h(copy.cvEducation,'education'),fakeEl('p',{cv:'education'},'Matric,'),fakeEl('p',{cv:'education'},'2020')]);
  const a=readPaper(split);
  assert.equal(a.name,'Thandi M.');assert.equal(a.profile,'Hairdresser. Two years at home.');assert.equal(a.education,'Matric, 2020');
  assert.deepEqual(a.experience,[{index:0,title:'Braiding and cornrows',meta:'Khayelitsha 2025',bullets:['One.']},{index:1,title:'Selling',meta:'2024',bullets:['Sold airtime.','Kept the float.']}]);
  // Two lists of one kind are one list, in order.
  const lists=readPaper(fakeEl('article',{},[h(copy.cvSkills,'skills'),ulOf('skills',['Patience']),ulOf('skills',['Listening'])]));
  assert.deepEqual(lists.skills,['Patience','Listening']);
});
test('plan 2026-12-04 review: the paper is read as plain text and a paste goes in as text/plain',()=>{
  const s=read('app.js'),rp=lift(s,'readPaper');
  assert.ok(/innerText\?\?el\.textContent/.test(rp)&&!rp.includes('innerHTML'),'readPaper reads text, never markup');
  const paste=s.slice(s.indexOf("addEventListener('paste'"),s.indexOf("addEventListener('paste'")+400);
  assert.ok(paste.includes('event.preventDefault()')&&paste.includes("getData('text/plain')")&&paste.includes("execCommand('insertText'"),'a paste inserts plain text only');
});
test('plan 2026-12-04 review: a refused hand-edited line is named, with the way out, not Go back to Review',()=>{
  const s=read('app.js');
  const named=new Function('fill','copy','return '+lift(s,'editedLineRefused'))((t,v={})=>String(t).replace(/\{(\w+)\}/g,(m,k)=>v[k]??''),copy);
  const cv={experience:[{title:'Braiding',bullets:['Braided hair at home.','Served 5000 customers a day.']}],skills:[{name:'Customer Service'},{name:'Patience'}]};
  assert.equal(named(cv,['cv.experience.0.bullets.1']),copy.errVerifyEdited.replace('{line}','Served 5000 customers a day.'));
  assert.equal(named(cv,['cv.skills.1']),copy.errVerifyEdited.replace('{line}','Patience'));
  assert.equal(named(cv,['cv.experience.0']),copy.errVerifyEdited.replace('{line}','Braiding'));
  assert.equal(named(cv,['cv.name']),'');assert.equal(named(cv,[]),'');
  assert.equal(named(cv,['cv.skills.1']),'The QR code cannot be made with this line you typed: "Patience". Edit it or choose Undo all changes, then make the QR code again.','the line sits in quotes and ends its sentence');
  assert.ok(!/pass|check/.test(copy.errVerifyEdited.replace('{line}','')),'no reason is claimed: a typed skill is refused because the session never returned it, not because a check failed');
  assert.ok(!copy.errVerifyEdited.includes('Review')&&copy.errVerifyEdited.includes(copy.editUndoAll),'the way out keeps the edit');
  const qr=lift(s,'makeQr');
  assert.ok(/state\.manualCv&&e\.code==='invalid_input'&&editedLineRefused\(cv,e\.fields\)/.test(qr),'only a hand-edited CV gets the named line');
  assert.ok(lift(s,'post').includes('fields:'),'the refused fields reach the page');
});
test('the CV step and the Yo-ID shell do not share a click action',()=>{
  const a=read('app.js'),y=read('yoid.js');
  assert.ok(a.includes('data-action="make-cv-qr"')&&a.includes("action==='make-cv-qr'"));
  assert.ok(!a.includes('data-action="make-qr"')&&!a.includes("action==='make-qr'"),'make-qr belongs to the shell');
  const rendered=new Set([...a.matchAll(/data-action="([^"]+)"/g)].map(m=>m[1]));
  const handled=new Set([...y.matchAll(/case '([^']+)'/g)].map(m=>m[1]));
  const both=[...rendered].filter(x=>handled.has(x));
  assert.deepEqual(both,[],'one click would run both handlers: '+both.join(', '));
});
test('Step 1 offers Other with a typed-role box, checks it, and skips the menu for it',()=>{
  const s=read('app.js');
  assert.ok(s.includes('<option value="__other__"'),'the Other option');
  assert.ok(s.includes('id="role-other"')&&s.includes('data-role-text'),'the box reuses the typed-role handler');
  assert.ok(s.includes('copy.roleOtherHelp')&&s.includes('copy.roleOtherLabel')&&s.includes('copy.errRoleTyped'));
  assert.ok(/function typedRoleOk\(/.test(s)&&s.includes('C.contactsIn')&&s.includes('C.numbersIn'),'the typed-role rule');
  assert.ok(/ui\.roleOther=false;state\.role=''/.test(s.replace(/\s+/g,''))||/roleOther=false/.test(s),'a listed pick clears the typed role');
  assert.ok(/function loadMenu\(role\)\{\s*if\([^)]*!listed\(role\)/.test(s),'no menu fetch for a typed role');
});
