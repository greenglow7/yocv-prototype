'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {buildCv,renderCvHtml,buildCvText,buildCvRecord,renderRecordHtml}=require('../core.js');
const core=require('../core.js');
const {readCvRecord}=require('../server/cv/record.js');
const {createAccountSource}=require('../server/card/account.js');
const {loadConfig}=require('../server/config.js');
const {NOW,fakeYoma}=require('./helpers/vouch-boot.cjs');
const {sampleState}=require('./helpers/cv-state.cjs');
const copy=require('../cv-copy.js').en;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const state=sampleState();

test('the helper record is what readCvRecord gives for Thandi',async()=>{
  const config={...loadConfig({env:{},cwd:fs.mkdtempSync(path.join(os.tmpdir(),'yocv-paper-'))}),yomaAccessToken:''};
  const record=await readCvRecord({accountSource:createAccountSource({config,yoma:fakeYoma(),now:()=>NOW}),selector:{persona:'thandi'}});
  assert.deepEqual(sampleState().record,record);
  assert.notEqual(sampleState(),sampleState(),'a fresh object on each call');
});
test('the CV paper has the sections in order, as real headings, and no table',()=>{
  const html=renderCvHtml(buildCv(state,copy),copy);
  const order=['<h1','Experience','Skills','Learning recorded on Yoma','References available on request','Sample account: fictional, for demonstration'].map(s=>html.indexOf(s));
  assert.deepEqual([...order].sort((a,b)=>a-b),order); assert.ok(order.every(i=>i>=0));
  assert.ok(!/<table|<td/.test(html)&&!html.includes('Education'));
  assert.ok(html.includes('<li>Customer Service (Confirmed from Yoma)</li>'));
  assert.ok(html.includes('<li>Hairstyling (Vouched by a customer, confirmed by them, not by Yoma)</li>'));
  assert.ok(html.includes('Customer Care Skills and Telephone Etiquette. Credential issued by Alison Learning, October 2025.'));
  assert.ok(!/qualification|verified by Yoma/i.test(html));
  assert.ok(!html.includes('not checked'),'the CV never prints the record\'s number notes');
  const two={...state,entries:[{...state.entries[0],title:'Market stall',months:{start:'2024-01',end:'2025-06'}},state.entries[0]],review:{entries:[{...state.review.entries[0],index:0},{...state.review.entries[0],index:1}]},decisions:{...state.decisions,'1:0':{decision:'accepted'}}};
  const twoHtml=renderCvHtml(buildCv(two,copy),copy);
  assert.ok(twoHtml.indexOf('Market stall')>0&&twoHtml.indexOf('Braiding at home')<twoHtml.indexOf('Market stall'),'newest first: the open entry renders before the one that ended 2025-06');
  const cert={...state,record:{...state.record,credentials:state.record.credentials.map(c=>c.id==='w2'?{...c,title:'Certified Customer Care'}:c)}};
  const certHtml=renderCvHtml(buildCv(cert,copy),copy);
  assert.ok(certHtml.includes('Certified Customer Care. Credential issued by Alison Learning, October 2025.'),'spec 6 rule 5: the credential title prints verbatim');
  assert.equal(certHtml.split('Certified Customer Care').length,2,'and only in the learning line');
  assert.ok(html.includes('Khayelitsha')&&html.includes('March 2025 to now'));
  const onPage=renderCvHtml(buildCv(state,copy),copy,{headingLevel:2});
  assert.ok(!onPage.includes('<h1')&&onPage.includes('<h2')&&onPage.includes('<h3 data-cv="heading" data-section="experience">Experience</h3>'));
});
test('only accepted or edited material reaches the CV, and a credential replaces its linked completion',()=>{
  const cv=buildCv(state,copy);
  assert.deepEqual(cv.learning,['Hair Styling: Blow-Dry, Cut, and Colour Like a Pro. Credential issued by Alison Learning, September 2025.','Customer Care Skills and Telephone Etiquette. Credential issued by Alison Learning, October 2025.']);
  assert.equal(cv.experience[0].months,'March 2025 to now');
  assert.deepEqual(cv.contact,{phone:'+27735550147',email:'',town:'Khayelitsha, Cape Town'});
  const edited=buildCv({...state,decisions:{...state.decisions,'0:0':{decision:'edited',text:'Braided hair at home, about 40 customers a week.'},profile:{decision:'edited',text:'Hairdresser who braids at home.'},'skill:Cosmetics':{decision:'left_out'}}},copy);
  assert.deepEqual(edited.experience[0].bullets,['Braided hair at home, about 40 customers a week.']);
  assert.equal(edited.profile,'Hairdresser who braids at home.');
  assert.deepEqual(edited.skills.map(s=>s.name),['Customer Service','Hairstyling']);
  const pending=buildCv({...state,decisions:{}},copy);
  assert.deepEqual([pending.profile,pending.experience,pending.skills],[null,[],[]]);
  const plain=buildCv({...state,include:{completions:['c1','c3'],credentials:['w2'],selfAttested:[]},record:{...state.record,credentials:state.record.credentials.map(c=>c.id==='w2'?{...c,issuer:null}:c)}},copy);
  assert.deepEqual(plain.learning,['Hair Styling: Blow-Dry, Cut, and Colour Like a Pro. Learning opportunity completed with Alison Learning, September 2025.','Customer Care Skills and Telephone Etiquette. Credential issued by issuer not stated, October 2025.','Financial Literacy for Gig Workers. Learning opportunity completed with UNICEF Kenya, January 2026.']);
  const ended=buildCv({...state,entries:[{...state.entries[0],months:{start:'2024-01',end:'2025-06'}}]},copy);
  assert.equal(ended.experience[0].months,'January 2024 to June 2025');
  assert.equal(buildCv({...state,record:null,offline:true},copy).sample,true,'the offline path is sample mode');
});
test('a token account prints no footer at all; optional fields print only when filled',()=>{
  const token={...state,record:{...state.record,source:'token',fictional:false},optional:{...state.optional,dateOfBirth:'2002-03-15'}};
  const cv=buildCv(token,copy),html=renderCvHtml(cv,copy),text=buildCvText(cv,copy);
  assert.equal(cv.sample,false);
  assert.ok(!html.includes('cv-sample-note')&&!html.includes(copy.cvSampleFooter)&&!text.includes(copy.cvSampleFooter));
  assert.ok(html.includes('2002-03-15')&&text.includes('2002-03-15'));
  assert.ok(!html.includes(copy.cvIdNumber)&&!html.includes(copy.cvStateOfOrigin)&&!html.includes('<img'));
  assert.ok(!renderCvHtml(buildCv(state,copy),copy).includes(copy.cvDateOfBirth));
  const photo=renderCvHtml(buildCv({...state,optional:{...state.optional,photo:'data:image/png;base64,AAAA'}},copy),copy);
  assert.ok(photo.includes('<img class="cv-photo" src="data:image/png;base64,AAAA"'));
  assert.ok(!renderCvHtml(buildCv({...state,optional:{...state.optional,photo:'javascript:alert(1)'}},copy),copy).includes('<img'),'only an image data URL prints');
});
test('core.js loads alone, as card.html loads it, and gives YoCard escapeHTML and shortQuote',()=>{
  const vm=require('node:vm'),ctx={},touched=[];
  for(const k of ['YoCVRules','YoCVCopy'])Object.defineProperty(ctx,k,{get(){touched.push(k);return undefined;}});
  vm.createContext(ctx);
  vm.runInContext(read('core.js'),ctx,{filename:'core.js'});
  assert.equal(typeof ctx.YoCV.escapeHTML,'function'); assert.equal(typeof ctx.YoCV.shortQuote,'function');
  assert.deepEqual(touched,[],'core.js never reads the rules or the copy from window when it loads');
});
test('user text is escaped',()=>{
  const bad='<img src=x onerror=alert(1)>';
  const s={...state,contact:{...state.contact,name:bad},entries:[{...state.entries[0],title:bad,place:bad}],decisions:{...state.decisions,'0:0':{decision:'edited',text:bad}}};
  const html=renderCvHtml(buildCv(s,copy),copy);
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;')&&!html.includes('<img'));
  const record=renderRecordHtml(buildCvRecord({...s,entries:[{...s.entries[0],what:bad}]},copy),copy);
  assert.ok(record.includes('&lt;img')&&!record.includes('<img'));
});
test('the text CV keeps the same section order and the sample line last',()=>{
  const lines=buildCvText(buildCv(state,copy),copy).split('\n');
  assert.deepEqual(lines,['Thandi Mokoena','+27735550147 · Khayelitsha, Cape Town','',
    'Hairdresser with cosmetics and customer service recorded on Yoma and 9 months of braiding at home.','',
    'Experience','Braiding at home','Khayelitsha · March 2025 to now',
    '- Braid hair at home for women in my street, mostly box braids and cornrows a few times a week since March 2025, about 40 customers a week; Most of them come back every month.','',
    'Skills','- Cosmetics (Confirmed from Yoma)','- Customer Service (Confirmed from Yoma)','- Hairstyling (Vouched by a customer, confirmed by them, not by Yoma)','',
    'Learning recorded on Yoma','- Hair Styling: Blow-Dry, Cut, and Colour Like a Pro. Credential issued by Alison Learning, September 2025.','- Customer Care Skills and Telephone Etiquette. Credential issued by Alison Learning, October 2025.','',
    'References available on request','','Sample account: fictional, for demonstration']);
  const educated=buildCvText(buildCv({...state,contact:{...state.contact,education:'Grade 12, 2019'}},copy),copy);
  assert.ok(educated.includes('Learning recorded on Yoma')&&educated.indexOf('\nEducation\nGrade 12, 2019\n')>educated.indexOf('Learning recorded on Yoma'));
});
test('the evidence record names the mode, every quote, every refusal, every skill source and the linked completion',()=>{
  const r=buildCvRecord(state,copy);
  assert.equal(r.title,'YoCV evidence record'); assert.equal(r.modeLabel,'Sample mode');
  assert.equal(buildCvRecord({...state,generation:{mode:'live',provider:'azure-openai',model:'gpt-4.1-mini',durationMs:1}},copy).modeLabel,'Live AI · gpt-4.1-mini');
  assert.ok(r.notice.startsWith('Not operated by Yoma or UNICEF.'));
  assert.deepEqual(r.entries[0].numberNotes,['about 40 customers a week (stated by Thandi, not checked)']);
  const typed=buildCvRecord({...state,entries:[{...state.entries[0],what:'I sold forty bags of oranges at the taxi rank.',outcome:'Sales went up by 20 a day.'}]},copy);
  assert.deepEqual(typed.entries[0].numberNotes,['about 40 customers a week (stated by Thandi, not checked)','forty (stated by Thandi, not checked)','20 (stated by Thandi, not checked)']);
  assert.deepEqual(r.entries[0].rejected,[{kind:'bullet',text:'Braided hair for over 50 customers a week since March 2025.',reason:'invented_number'}]);
  const linked=buildCvRecord({...state,entries:[{...state.entries[0],confirm:{kind:'completion',completionId:'c1'}}]},copy);
  assert.deepEqual(linked.entries[0].linkedCompletion,{evidenceId:'c1',title:'Hair Styling: Blow-Dry, Cut, and Colour Like a Pro',organizationName:'Alison Learning'});
  assert.ok(renderRecordHtml(linked,copy).includes('Hair Styling: Blow-Dry, Cut, and Colour Like a Pro'));
  assert.equal(r.skills.find(s=>s.name==='Hairstyling').sources.length,3);
  assert.deepEqual(r.learning.find(l=>l.line.startsWith('Customer Care Skills')).skills,['Customer Service']);
  assert.ok(!('phone' in r)&&!JSON.stringify(r).includes('+27735550147'));
  const html=renderRecordHtml(r,copy);
  for(const s of ['Sample mode','invented_number','stated by Thandi, not checked','braid hair at home'])assert.ok(html.includes(s),s);
  const TOTALS=/\b\d+ (vouch|vouches|sources|customers vouched)\b/i;
  assert.ok(!TOTALS.test(html)&&!TOTALS.test(renderCvHtml(buildCv(state,copy),copy)),'no public counts, sources as separate lines');
});
test('the record keeps each decision, the profile, the mode for every generation and no contact detail',()=>{
  const r=buildCvRecord(state,copy);
  assert.equal(r.entries[0].linkedCompletion,null);
  assert.deepEqual(r.entries[0].proposals,[{text:state.review.entries[0].proposals[0].text,origin:'template',templateWording:false,decision:'accepted',finalText:state.review.entries[0].proposals[0].text,sourceQuote:state.entries[0].what,sourceFields:['what','frequency','months','number','outcome']}]);
  assert.deepEqual(r.profile,{text:state.profile.text,decision:'accepted'});
  assert.deepEqual(r.account,{source:'sample',fictional:true});
  assert.ok(!Number.isNaN(Date.parse(r.createdAt)));
  const edited=buildCvRecord({...state,decisions:{'0:0':{decision:'edited',text:'Braided hair at home, about 40 customers a week.'},profile:{decision:'edited',text:'Hairdresser who braids at home.'}}},copy);
  assert.deepEqual([edited.entries[0].proposals[0].decision,edited.entries[0].proposals[0].finalText],['edited','Braided hair at home, about 40 customers a week.']);
  assert.deepEqual(edited.profile,{text:'Hairdresser who braids at home.',decision:'edited'});
  assert.deepEqual([buildCvRecord({...state,decisions:{}},copy).entries[0].proposals[0].decision,buildCvRecord({...state,decisions:{}},copy).profile.decision],['pending','pending']);
  assert.equal(buildCvRecord({...state,generation:{mode:'sample-offline',provider:'local',model:null,durationMs:0}},copy).modeLabel,'Sample mode (offline)');
  assert.equal(buildCvRecord({...state,generation:{mode:'live',provider:'openai',model:null,durationMs:1}},copy).modeLabel,'Live AI · openai');
  const offline=buildCvRecord({...state,record:null,offline:true,generation:{mode:'sample-offline',provider:'local',model:null,durationMs:0}},copy);
  assert.deepEqual(offline.entries[0].numberNotes,['about 40 customers a week (stated by Thandi, not checked)'],'the first word of the contact name when there is no record');
  const s={...state,contact:{...state.contact,email:'thandi@example.org'},optional:{photo:'',dateOfBirth:'2002-03-15',idNumber:'9001015009087',stateOfOrigin:'Lagos'}};
  const json=JSON.stringify(buildCvRecord(s,copy)),html=renderRecordHtml(buildCvRecord(s,copy),copy);
  for(const x of ['+27735550147','thandi@example.org','Cape Town','2002-03-15','9001015009087','Lagos'])assert.ok(!json.includes(x)&&!html.includes(x),x);
  assert.ok(html.indexOf('Sample mode')<html.indexOf('<h1'),'the mode label comes first');
  assert.ok(html.includes(copy.reason_invented_number)&&html.includes('Vouched by a customer, confirmed by them, not by Yoma'));
});
test('HTML export escapes executable-looking user content',()=>{
 assert.equal(typeof core.escapeHTML,'function');
 assert.equal(core.escapeHTML('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
});
test('shortQuote truncates long quotes for display and leaves short ones alone',()=>{
 assert.equal(typeof core.shortQuote,'function');
 const long='a'.repeat(300);
 const short=core.shortQuote(long);
 assert.equal(short.length,241);
 assert.equal(short,'a'.repeat(240)+'…');
 assert.equal(core.shortQuote('short quote'),'short quote');
 assert.equal(core.shortQuote('abcdef',3),'abc…');
 assert.equal(core.shortQuote(undefined),'');
});
// Spec 2026-12-01 section 6: Edit CV on the final screen (plan Task 2, Review Focus 3 in tests/cv-app.test.cjs).
test('applyCvEdits writes the self-entered fields and records edits as decisions',()=>{
  const s0=sampleState(),key=Object.keys(s0.decisions).find(k=>/^\d+:\d+$/.test(k));
  const {state:s1,error}=core.applyCvEdits(s0,{contact:{...s0.contact,phone:'+27 73 555 0100'},education:'Matric, 2020',optional:{...s0.optional,idNumber:''},profile:'Hairdresser with customer service recorded on Yoma.',bullets:{[key]:'Braided hair for women in my street a few times a week.'}});
  assert.equal(error,null);
  assert.equal(s1.contact.phone,'+27 73 555 0100');assert.equal(s1.contact.education,'Matric, 2020');
  assert.deepEqual(s1.decisions[key],{decision:'edited',text:'Braided hair for women in my street a few times a week.'});
  assert.deepEqual(s1.decisions.profile,{decision:'edited',text:'Hairdresser with customer service recorded on Yoma.'});
  assert.equal(s0.decisions[key].decision,'accepted','the input state is untouched');
  const cv=core.buildCv(s1,copy);
  assert.ok(cv.experience.some(e=>e.bullets.includes('Braided hair for women in my street a few times a week.')));
  assert.equal(cv.profile,'Hairdresser with customer service recorded on Yoma.');
});
// sampleState() prints one bullet, so a second accepted proposal is added here for the leave-one-out case.
const twoLineState=()=>{
  const s=sampleState(),d=s.review.entries[0];
  d.proposals.push({...d.proposals[0],text:'Braided box braids and cornrows at home for women in my street.',sourceFields:['what'],usedNumbers:[],highlight:null});
  s.decisions['0:1']={decision:'accepted'};return s;
};
test('applyCvEdits leaves a line out and refuses to leave the CV empty',()=>{
  const s0=twoLineState(),keys=Object.keys(s0.decisions).filter(k=>/^\d+:\d+$/.test(k)&&s0.decisions[k].decision!=='left_out');
  const one=core.applyCvEdits(s0,{bullets:{[keys[0]]:null}});
  assert.equal(one.error,null);assert.equal(one.state.decisions[keys[0]].decision,'left_out');
  const all=core.applyCvEdits(s0,{bullets:Object.fromEntries(keys.map(k=>[k,null]))});
  assert.equal(all.error,'keep_one_line');assert.equal(all.state,s0);
});
test('an unchanged bullet text keeps its decision and the fingerprint',()=>{
  const s0=sampleState(),key=Object.keys(s0.decisions).find(k=>/^\d+:\d+$/.test(k)&&s0.decisions[k].decision==='accepted');
  const text=core.buildCv(s0,copy).experience.flatMap(e=>e.bullets)[0];
  const {state:s1}=core.applyCvEdits(s0,{bullets:{[key]:text},contact:{...s0.contact,email:'x@example.com'}});
  assert.equal(s1.decisions[key].decision,'accepted');
  assert.equal(core.cvFingerprint(core.buildCv(s1,copy)),core.cvFingerprint(core.buildCv(s0,copy)),'a contact change keeps the QR');
});
test('applyCvEdits keeps an unchanged profile decision and a second save of the same edit stays edited',()=>{
  const s0=sampleState();
  const same=core.applyCvEdits(s0,{profile:s0.profile.text});
  assert.deepEqual(same.state.decisions.profile,{decision:'accepted'});
  const edited=core.applyCvEdits(s0,{bullets:{'0:0':'Braided hair for women in my street a few times a week.'}}).state;
  const again=core.applyCvEdits(edited,{bullets:{'0:0':'Braided hair for women in my street a few times a week.'}}).state;
  assert.deepEqual(again.decisions['0:0'],{decision:'edited',text:'Braided hair for women in my street a few times a week.'});
});
// Spec 2026-12-01 section 6: Try another version (plan Task 3, Review Focus 4).
const REWRITE={key:'0:0',text:'Braid hair at home for women in my street, mostly box braids and cornrows since March 2025, about 40 customers a week.',origin:'template',checks:['numbers','names','overstatement','opening','length','quote'],sourceQuote:'I braid hair at home',sourceFields:['what','months','number'],usedNumbers:['2025','40'],highlight:[92,100]};
const GEN={mode:'sample',provider:'local',model:null,kind:'shorter',skill:null,atIso:'2026-12-01T10:00:00.000Z',proposed:1,refused:0};
test('acceptRewrite leaves the old line out, accepts the new one and the record lists both',()=>{
  const s0=sampleState(),old=core.buildCv(s0,copy).experience[0].bullets[0];
  const s1=core.acceptRewrite(s0,'0:0',REWRITE,{kind:'shorter'},GEN);
  assert.equal(s1.decisions['0:0'].decision,'left_out');assert.equal(s1.decisions['0:1'].decision,'accepted');
  assert.equal(s0.review.entries[0].proposals.length,1,'the input state is untouched');
  const cv=core.buildCv(s1,copy);
  assert.deepEqual(cv.experience[0].bullets,[REWRITE.text]);assert.ok(!cv.experience[0].bullets.includes(old));
  assert.ok(core.readyForCv(s1));
  const r=core.buildCvRecord(s1,copy),ps=r.entries[0].proposals;
  assert.equal(ps.length,2);
  assert.equal(ps[0].decision,'left_out');assert.equal(ps[0].rewriteOf,undefined);
  assert.equal(ps[1].decision,'accepted');assert.equal(ps[1].rewriteOf,'0:0');assert.equal(ps[1].origin,'template');assert.deepEqual(ps[1].instruction,{kind:'shorter'});
  assert.equal(r.rewrites.length,1);assert.equal(r.rewrites[0].kind,'shorter');assert.equal(r.rewrites[0].provider,'local');
  const html=core.renderRecordHtml(r,copy);
  assert.ok(typeof copy.recordRewrites==='string'&&html.includes(core.escapeHTML(copy.recordRewrites)));
  assert.ok(html.includes(core.escapeHTML(copy.tryShorter)));
  // The same generation accepted for a second line is recorded once.
  const s2=core.acceptRewrite(s1,'0:1',{...REWRITE,text:'Braid hair at home for women in my street, about 40 customers a week.'},{kind:'shorter'},GEN);
  assert.equal(s2.generation.rewrites.length,1);
});
test('Review Focus 4: a rewrite of an edited line leaves the edit out, accepts the new line, and the record shows both',()=>{
  const edited='Braided hair for women in my street a few times a week.';
  const s0=core.decide(sampleState(),'0:0','edited',edited);
  const s1=core.acceptRewrite(s0,'0:0',{...REWRITE,origin:'model'},{kind:'skill',skill:'Customer Service'},{...GEN,mode:'live',provider:'stub',model:'stub-1',kind:'skill',skill:'Customer Service'});
  assert.equal(s1.decisions['0:0'].decision,'left_out');assert.equal(s1.decisions['0:1'].decision,'accepted');
  const cv=core.buildCv(s1,copy);
  assert.deepEqual(cv.experience[0].bullets,[REWRITE.text]);
  const r=core.buildCvRecord(s1,copy),ps=r.entries[0].proposals;
  assert.equal(ps[0].decision,'left_out');assert.equal(ps[0].editedText,edited,'the edited wording stays in the record');assert.equal(ps[0].finalText,null);
  assert.equal(ps[1].origin,'model');assert.equal(ps[1].rewriteOf,'0:0');assert.deepEqual(ps[1].instruction,{kind:'skill',skill:'Customer Service'});
  assert.deepEqual(r.rewrites[0],{kind:'skill',skill:'Customer Service',provider:'stub',model:'stub-1',proposed:1,refused:0,atIso:GEN.atIso});
  assert.ok(core.renderRecordHtml(r,copy).includes(core.escapeHTML(edited)));
});
test('a rewritten line keeps the place of the line it replaced on the paper',()=>{
  const s=sampleState(),d=s.review.entries[0];
  d.proposals.push({...d.proposals[0],text:'Braided box braids and cornrows at home for women in my street.',sourceFields:['what'],usedNumbers:[],highlight:null});
  s.decisions['0:1']={decision:'accepted'};
  const s1=core.acceptRewrite(s,'0:0',REWRITE,{kind:'shorter'},GEN);
  assert.deepEqual(core.buildCv(s1,copy).experience[0].bullets,[REWRITE.text,'Braided box braids and cornrows at home for women in my street.']);
  assert.deepEqual(core.printedEntries(s1)[0].lines.map(l=>l.key),['0:2','0:1']);
});
// Plan 2026-12-04 Task 2: the finished CV edited as a document, read back into the CV structure on Done.
test('cvFromParts rebuilds the CV from the typed document and buildCv prefers it',()=>{
  const s0=sampleState(),base=core.buildCv(s0,copy);
  const parts={name:'Thandi Mokoena',contact:['+27 73 555 0100','Khayelitsha, Cape Town'],optional:[],profile:'Hairdresser who keeps her clients coming back.',
    experience:[{title:'Braiding at home',meta:'Khayelitsha · March 2025 to now',bullets:['Braided hair for my neighbours every week.','Kept my tools clean.']}],
    skills:['Customer Service (Confirmed from Yoma)','Patience'],learning:base.learning.slice(0,1),education:'Matric, 2020'};
  const cv=core.cvFromParts(parts,base);
  assert.equal(cv.profile,'Hairdresser who keeps her clients coming back.');assert.deepEqual(cv.experience[0].bullets,['Braided hair for my neighbours every week.','Kept my tools clean.']);
  assert.deepEqual(cv.contact,{phone:'+27 73 555 0100',email:'',town:'Khayelitsha, Cape Town'});
  assert.deepEqual(cv.skills,[{name:'Customer Service',label:'Confirmed from Yoma'},{name:'Patience',label:''}]);
  assert.equal(cv.sample,base.sample);
  assert.equal(cv.experience[0].place,'Khayelitsha');assert.equal(cv.experience[0].months,'March 2025 to now');assert.equal(cv.education,'Matric, 2020');
  const s1={...s0,manualCv:cv,manualEdit:{at:'2026-12-04T10:00:00Z',changed:2,failed:1}};
  const out=core.buildCv(s1,copy);
  assert.equal(out.profile,cv.profile);assert.equal(out.verify,null,'a hand edit drops the QR');
  assert.equal(core.buildCvText(out,copy).includes('Kept my tools clean.'),true);
  assert.ok(core.buildCvText(out,copy).includes('- Patience\n'),'a skill typed without a label prints as typed');
  assert.ok(core.renderCvHtml(out,copy).includes('<li>Patience</li>')&&!core.renderCvHtml(out,copy).includes('()'));
  assert.ok(core.renderCvHtml(out,copy).includes(copy.cvSampleFooter),'the sample line is not editable away');
});
test('Review Focus 1: an emptied entry and an emptied section vanish from the CV but not from the record',()=>{
  const s0=sampleState(),base=core.buildCv(s0,copy);
  const cv=core.cvFromParts({name:base.name,contact:[base.contact.phone],optional:[],profile:base.profile,experience:[{title:base.experience[0].title,meta:'',bullets:[]}],skills:[],learning:base.learning,education:''},base);
  assert.deepEqual(cv.experience,[]);assert.deepEqual(cv.skills,[]);
  const rec=core.buildCvRecord({...s0,manualCv:cv,manualEdit:{at:'2026-12-04T10:00:00Z',changed:1,failed:0}},copy);
  assert.ok(rec.entries[0].proposals.length>=1&&rec.manualEdit&&rec.manualEdit.text.includes(cv.profile),'the CV as typed is in the record');
  assert.equal(rec.manualEdit.changed,1);assert.equal(rec.manualEdit.failed,0);
  // Final review: the record is handed on with the CV, so the CV as typed carries no contact line and no optional
  // line, as the rest of the record never does (the page blanks them before the PDF, the Word file and the QR too).
  const full={...cv,contact:{phone:'+27 73 555 0100',email:'t@example.org',town:'Soweto'},optional:{photo:'',dateOfBirth:'2002-03-15',idNumber:'9001015009087',stateOfOrigin:'Lagos'}};
  const typed=core.buildCvRecord({...s0,manualCv:full,manualEdit:{at:'2026-12-04T10:00:00Z',changed:1,failed:0}},copy).manualEdit.text;
  assert.ok(core.buildCvText(core.buildCv({...s0,manualCv:full},copy),copy).includes('+27 73 555 0100'),'control: the text export prints the contact line');
  for(const v of ['+27 73 555 0100','t@example.org','Soweto','2002-03-15','9001015009087','Lagos',copy.cvDateOfBirth,copy.cvIdNumber])assert.ok(!typed.includes(v),'not in the record: '+v);
  assert.ok(typed.includes(cv.name)&&typed.includes(cv.profile),'the name and the typed lines are');
  const html=core.renderRecordHtml(rec,copy);
  assert.ok(html.includes('Edited by hand after generation'));
  assert.ok(html.includes('1 line(s) changed by hand; 0 would not pass the checks.'));
  assert.ok(html.includes('The CV as typed'));
  assert.equal(core.buildCvRecord(s0,copy).manualEdit,null,'no section without a hand edit');
  assert.ok(!core.renderRecordHtml(core.buildCvRecord(s0,copy),copy).includes('Edited by hand after generation'));
  const heading=t=>'>'+t+'</h';
  const generated=core.renderCvHtml(base,copy),edited=core.renderCvHtml(core.buildCv({...s0,manualCv:cv,manualEdit:rec.manualEdit},copy),copy);
  assert.ok(generated.includes(heading(copy.cvExperience))&&generated.includes('data-cv="experience"')&&generated.includes(base.experience[0].title),'control: the generated paper has the section');
  assert.ok(base.skills.length&&generated.includes(heading(copy.cvSkills))&&generated.includes('data-cv="skills"'),'control: and the skills');
  assert.ok(!edited.includes(heading(copy.cvExperience))&&!edited.includes('data-cv="experience"')&&!edited.includes('data-cv="entry"'),'the emptied entry and its section are gone from the paper');
  assert.ok(!edited.includes(heading(copy.cvSkills))&&!edited.includes('data-cv="skills"'),'the emptied skills section is gone from the paper');
  const text=core.buildCvText(core.buildCv({...s0,manualCv:cv},copy),copy);
  const lines=text.split('\n'),genLines=core.buildCvText(base,copy).split('\n');
  assert.ok(genLines.includes(copy.cvExperience)&&genLines.includes(copy.cvSkills),'control: the generated text has both headings');
  assert.ok(!lines.includes(copy.cvExperience)&&!lines.includes(copy.cvSkills),'and they are gone from the text export');
});
// The page reads the paper with innerText and pastes text/plain only (tests/cv-app.test.cjs), so cvFromParts gets plain
// strings: a < or > in them is the person's own text and is kept, and the paper escapes it.
test('Review Focus 2: line breaks come back as one line per item, and typed angle brackets are kept as text',()=>{
  const base=core.buildCv(sampleState(),copy);
  const cv=core.cvFromParts({name:base.name,contact:[],optional:[],profile:'I earn <R500 a day> braiding.',experience:[{title:'T',meta:'',bullets:['Bold line\nsecond','',' ','Served customers <2 minutes wait>.']}],skills:[],learning:[],education:''},base);
  assert.deepEqual(cv.experience[0].bullets,['Bold line second','Served customers <2 minutes wait>.']);
  assert.equal(cv.profile,'I earn <R500 a day> braiding.');
  const html=core.renderCvHtml(cv,copy);
  assert.ok(html.includes('I earn &lt;R500 a day&gt; braiding.')&&!html.includes('<R500'),'the paper escapes it');
  assert.deepEqual(cv.contact,{phone:'',email:'',town:''});
  assert.equal(cv.name,base.name);
  const noName=core.cvFromParts({name:'',contact:[],optional:[],profile:'',experience:[],skills:[],learning:[],education:''},base);
  assert.equal(noName.name,base.name,'a deleted name falls back to the generated one: the exports need a name');
});
test('cvFromParts reads the contact line and the optional lines back by their parts',()=>{
  const base=core.buildCv(sampleState(),copy);
  const cv=core.cvFromParts({name:'T',contact:['t@example.org · +27 73 555 0100 · Soweto'],optional:[copy.cvIdNumber+': 0001','Unknown: x'],profile:'',experience:[],skills:[],learning:[],education:''},base,copy);
  assert.deepEqual(cv.contact,{phone:'+27 73 555 0100',email:'t@example.org',town:'Soweto'});
  assert.deepEqual(cv.optional,{photo:'',dateOfBirth:'',idNumber:'0001',stateOfOrigin:''});
  const one=core.cvFromParts({name:'T',contact:[],optional:[],profile:'',experience:[{title:'A',meta:'March 2025 to now',bullets:['x']}],skills:[],learning:[],education:''},{...base,experience:[{title:'A',place:'',months:'March 2025 to now',bullets:['x']}]});
  assert.equal(one.experience[0].place,'');assert.equal(one.experience[0].months,'March 2025 to now','one part: months when the generated entry had no place');
});
test('renderCvHtml names its blocks and makes the paper editable on request',()=>{
  const cv=core.buildCv(sampleState(),copy),html=core.renderCvHtml(cv,copy,{headingLevel:2,editable:true});
  for(const k of ['name','contact','profile','experience','entry','title','bullets','skills','learning','references','sample'])assert.ok(html.includes('data-cv="'+k+'"'),k);
  for(const k of ['experience','skills','learning'])assert.ok(html.includes('data-cv="heading" data-section="'+k+'"'),'the '+k+' heading names its section');
  assert.ok(html.includes('data-entry="0"'));
  assert.ok(/<article class="cv-paper"[^>]*contenteditable="true"[^>]*role="textbox"/.test(html));
  assert.ok(/aria-multiline="true"/.test(html)&&/aria-label="/.test(html.slice(0,html.indexOf('>'))));
  assert.ok(/data-cv="sample"[^>]*contenteditable="false"|contenteditable="false"[^>]*data-cv="sample"/.test(html));
  assert.ok(/data-cv="references"[^>]*contenteditable="false"|contenteditable="false"[^>]*data-cv="references"/.test(html));
  assert.ok(!core.renderCvHtml(cv,copy,{headingLevel:2}).includes('contenteditable'));
  assert.ok(core.renderCvHtml(cv,copy,{headingLevel:2}).includes('data-cv="bullets"'),'the names are there for the reader whether or not the paper is editable');
  assert.ok('manualCv' in core.newCvState()&&core.newCvState().manualCv===null&&core.newCvState().manualEdit===null);
});
