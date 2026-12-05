const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const core=require('../core.js');
const {templateBullet,monthsBetween,profileLine}=core;
const {RULES}=require('../cv-rules.js');
const {createLocalProvider}=require('../server/providers/local.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

const NOW='2025-11-19T10:00:00Z';
const thandi=JSON.parse(read('tests/fixtures/cv-thandi.json')).entry; // created in this step, see Step 3
test('the template keeps her words, adds the chips and names the people once, so the outcome now fits 180',()=>{
  const r=templateBullet(thandi,RULES,{nowIso:NOW});
  assert.equal(r.text,'Braid hair at home for women in my street, mostly box braids and cornrows a few times a week since March 2025, about 40 customers a week; Most of them come back every month.');
  assert.deepEqual(r.sourceFields,['what','frequency','months','number','outcome'],'the clause already names the people, so forWhom is not used');
  assert.equal(r.text.slice(...r.highlight),'about 40');
  assert.equal(core.checkCvText(r.text,{fields:thandi,role:'Hairdresser',kind:'bullet'},RULES).ok,true);
});
test('a leading I was is dropped; a clause with no verb gets the chip opener once',()=>{
  assert.ok(templateBullet({...thandi,what:'I was selling sweets at school break time to other learners',forWhom:'',number:null,outcome:''},RULES,{nowIso:NOW}).text.startsWith('Selling sweets at school'));
  const t=templateBullet({...thandi,what:'the fruit stall at the taxi rank on Saturdays',forWhom:'a family business'},RULES,{nowIso:NOW}).text;
  assert.ok(t.startsWith('Worked in a family business on the fruit stall')&&!t.includes('for a family business'));
});
test('open issue 3: a clause with its own verb gets no opener, the lead-in is stripped, and the people are named once',()=>{
  const t=(what,forWhom='customers')=>templateBullet({...thandi,what,forWhom,number:null,outcome:''},RULES,{nowIso:NOW}).text;
  const check=(what,forWhom)=>core.checkCvText(t(what,forWhom),{fields:{...thandi,what,forWhom,number:null,outcome:''},role:'Hairdresser',kind:'bullet'},RULES);
  assert.ok(t('I am selling sweets at school break time').startsWith('Selling sweets at school break time for customers'));
  assert.ok(t("I'm helping my aunt at the stall").startsWith('Helping my aunt at the stall for customers'));
  assert.ok(t('I help my aunt at the stall every day').startsWith('Help my aunt at the stall every day for customers'));
  assert.ok(t("I've been braiding hair at home").startsWith('Braiding hair at home for customers'));
  assert.ok(t('I used to pack shelves at the shop','an employer').startsWith('Pack shelves at the shop for an employer'));
  assert.ok(t('We sold sweets at school break time').startsWith('Sold sweets at school break time for customers'));
  assert.ok(t('I manage my own braiding table at home').startsWith('Manage my own braiding table at home for customers'));
  assert.ok(t('the fruit stall at the taxi rank','my aunt').startsWith('Worked on the fruit stall at the taxi rank for my aunt'),'a free-text whom is kept with the bare opener');
  assert.ok(t('sold sweets for R5 each at school').startsWith('Sold sweets for R5 each at school a few'),'a clause with its own for gets no second one');
  for(const [what,whom] of [['did hair for free at church events','a community group'],['I got up early to open the shop','an employer']]){
    assert.ok(!/\bon (?:did|got)\b/.test(t(what,whom)),t(what,whom));
    assert.equal(check(what,whom).reason,'weak_opening','the opening check, not a broken opener, asks for an action verb');
  }
  for(const what of ['I am selling sweets at school break time',"I'm helping my aunt at the stall",'I help my aunt at the stall every day','I used to pack shelves at the shop'])assert.equal(check(what,'customers').ok,true,what);
});
test('Review Focus 3: reversed or future months are never printed; one month reads 1 month',()=>{
  assert.ok(!templateBullet({...thandi,months:{start:'2026-04',end:'2025-03'}},RULES,{nowIso:NOW}).text.includes('2026'));
  assert.equal(monthsBetween('2025-11','2025-11',NOW),1);
  assert.equal(monthsBetween('2025-12','',NOW),null);
  assert.equal(profileLine({role:'Hairdresser',skills:[],entries:[{...thandi,title:'Braiding at home',months:{start:'2025-11',end:'2025-11'}}],nowIso:NOW}).text,'Hairdresser with 1 month of braiding at home.');
});
test('a sentence that cannot fit 180 is never shown',()=>{
  // One clause with no separator to cut at: the clause trim (spec 2026-12-01 section 5) cannot shorten it.
  assert.equal(templateBullet({...thandi,what:'I '+'braid hair at home '.repeat(12)},RULES,{nowIso:NOW}),null);
});
test('the profile line uses the two strongest skills and the longest entry',()=>{
  const skills=[{name:'Customer Service',level:'S1'},{name:'Cosmetics',level:'S1'},{name:'Hairstyling',level:'S2'}];
  assert.deepEqual(profileLine({role:'Hairdresser',skills,entries:[thandi],nowIso:NOW}),{text:'Hairdresser with customer service and cosmetics recorded on Yoma and 9 months of braiding at home.',months:9});
  assert.equal(profileLine({role:'Hairdresser',skills:[{name:'Customer Service',level:'S1'},{name:'Hairstyling',level:'S2'}],entries:[thandi],nowIso:NOW}).text,'Hairdresser with customer service recorded on Yoma, hairstyling and 9 months of braiding at home.');
});
test('the local provider returns the template bullet and only a skill named in the answer',async()=>{
  const p=createLocalProvider(core);
  const out=await p.cvBullets({role:'Hairdresser',entry:{...thandi,outcome:'Good customer service brings them back.'},menuNames:['Hairstyling','Customer Service'],learningTitles:[],nowIso:NOW});
  assert.equal(out.bullets.length,1);
  assert.deepEqual(out.bullets[0].usedNumbers,['2025','40']);
  assert.deepEqual(out.skills,[{name:'Customer Service',sourceQuote:'Good customer service brings them back.'}]);
});

// Spec 2026-12-01 section 5: long answers still make one or two checked lines.
{
const NOW='2026-12-01T00:00:00Z';
const WHAT='I braided hair for a diverse range of clients, using a variety of tools and techniques tailored to different hair types and textures.';
const base={title:'Braiding at home',what:WHAT,forWhom:'customers',frequency:'a few times a week',outcome:'',months:{start:'2025-09',end:'2026-10'},number:{value:10,unit:'customers a week',hedge:'about'}};
test('long-input regression: the braiding description with dates and an approximate count still makes a line',()=>{
  const out=core.templateBullets(base,RULES,{nowIso:NOW});
  assert.ok(out.length>=1);
  const t=out[0].text,n=[...t].length;
  assert.ok(n>=40&&n<=180,t);
  assert.ok(/\babout 10 customers a week\b/.test(t),'hedge and number kept');
  assert.ok(!/September|October/.test(t),'the date range stays on the heading');
  assert.ok(core.checkCvText(t,{fields:base,role:'Hairdresser',kind:'bullet'},RULES).ok);
  assert.ok(out[0].sourceFields.includes('number')&&!out[0].sourceFields.includes('months'));
});
test('the parts drop in order: outcome, frequency, date span, then clauses',()=>{
  const withOutcome={...base,outcome:'Most of them come back every month and send their friends and family to me as well.'};
  const t=core.templateBullets(withOutcome,RULES,{nowIso:NOW})[0].text;
  assert.ok(!t.includes('come back')&&!t.includes('a few times a week'));
  const short={...base,what:'I braid hair at home for women in my street.',number:null};
  assert.ok(core.templateBullets(short,RULES,{nowIso:NOW})[0].text.includes('from September 2025 to October 2026'),'a short line keeps its span');
});
test('a 400-character description gives two checked bullets',()=>{
  const long={...base,what:(WHAT+' I also advised clients on home care, kept my tools clean between customers, managed bookings over WhatsApp and kept a notebook of what each client liked.').slice(0,400)};
  const out=core.templateBullets(long,RULES,{nowIso:NOW});
  assert.equal(out.length,2);
  for(const b of out){const n=[...b.text].length;assert.ok(n>=40&&n<=180,b.text);assert.ok(core.checkCvText(b.text,{fields:long,role:'Hairdresser',kind:'bullet'},RULES).ok,b.text);}
  assert.ok(out[0].text.includes('about 10')&&!out[1].text.includes('about 10'),'the number goes once');
  assert.ok(!/\w-$/.test(out[0].text),'no clause cut mid-word');
});
test('a clause cut at an Oxford comma or at a semicolon and does not open the next bullet with and',()=>{
  for(const sep of [', and ','; and ']){
    const what='I braided hair at home for women in my street in Khayelitsha and Mitchells Plain, mostly box braids and cornrows for school and church'+sep+'kept my tools clean between customers every day.';
    const out=core.templateBullets({...base,what},RULES,{nowIso:NOW});
    assert.ok(out.length>=1,sep);
    for(const b of out){assert.ok(!/\bon and\b/i.test(b.text)&&!/^And /.test(b.text),b.text);assert.ok(core.checkCvText(b.text,{fields:{...base,what},role:'Hairdresser',kind:'bullet'},RULES).ok,b.text);}
  }
});
test('a second bullet never opens with a conjunction: a full stop before And, And I also, or a comma before but also',async()=>{
  const head='I braided hair at home for women in my street in Khayelitsha and Mitchells Plain, mostly box braids and cornrows for school and church and weddings';
  const cases=[['. And then sold hair products to them every week after that.','Sold hair products to them every week after that.'],['. And I also sold hair products to them every week after that.','Sold hair products to them every week after that.'],[', but also kept my tools clean between customers every day','Kept my tools clean between customers every day.']];
  for(const [tail,second] of cases){
    const what=head+tail,out=core.templateBullets({...base,what},RULES,{nowIso:NOW});
    assert.equal(out.length,2,tail);
    assert.equal(out[1].text,second);
    for(const b of out){assert.ok(!/\bon (?:and|but|so|or|then|also)\b/i.test(b.text)&&!/^And /.test(b.text),b.text);assert.ok(core.checkCvText(b.text,{fields:{...base,what},role:'Hairdresser',kind:'bullet'},RULES).ok,b.text);}
  }
  // The same lines through the local provider, which is what sample mode shows.
  const out=await createLocalProvider(core).cvBullets({entry:{...base,what:head+cases[0][0]},menuNames:[],nowIso:NOW});
  assert.deepEqual(out.bullets.map(b=>b.text).slice(1),[cases[0][1]]);
  // A trailing clause that is only a conjunction leaves nothing to say, so there is no second bullet.
  const bare=core.templateBullets({...base,what:head+'. And then.'},RULES,{nowIso:NOW});
  assert.equal(bare.length,1);assert.ok(!/And then/.test(bare[0].text),bare[0].text);
});
test('Review Focus 2: the number part drops whole, the hedge is never separated',()=>{
  const tight={...base,what:'I '+'braided hair for clients with many different needs and styles, '.repeat(3).trim()+'.'};
  for(const b of core.templateBullets(tight,RULES,{nowIso:NOW}))assert.ok(!/\babout\b(?!\s+10)/.test(b.text)&&!/(?<!about )\b10\b/.test(b.text),b.text);
});
test('Review Focus 1: a first clause over 180 characters gives no bullet',()=>{
  const huge={...base,what:'I '+'x'.repeat(190)};
  assert.deepEqual(core.templateBullets(huge,RULES,{nowIso:NOW}),[]);
  assert.equal(core.templateBullet(huge,RULES,{nowIso:NOW}),null);
});
test('offlineReview carries noLineReason and keeps two template bullets',()=>{
  const long={...base,what:(WHAT+' I also advised clients on home care and kept my tools clean between customers.').slice(0,400),confirm:{kind:'none'},place:''};
  const st={...core.newCvState(),role:'Hairdresser',entries:[long,{...base,what:'I '+'x'.repeat(190),confirm:{kind:'none'},place:''}]};
  const r=core.offlineReview(st,RULES,NOW);
  assert.equal(r.entries[0].proposals.length,2);assert.equal(r.entries[0].noLineReason,null);
  assert.equal(r.entries[1].proposals.length,0);assert.equal(r.entries[1].noLineReason,'length');
});
test('the local provider returns both template bullets',async()=>{
  const p=createLocalProvider(core);
  const long={...base,what:(WHAT+' I also advised clients on home care and kept my tools clean between customers.').slice(0,400)};
  const out=await p.cvBullets({entry:long,menuNames:[],nowIso:NOW});
  assert.equal(out.bullets.length,2);
});
}
