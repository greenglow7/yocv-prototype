'use strict';
// The Yo-ID check record and employer page (spec docs/superpowers/specs/2026-12-01-yoid-qr-design.md, sections 6 and 7).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {NOW}=require('./helpers/vouch-boot.cjs');
const {assertHonestPage}=require('./helpers/honesty.cjs');
const {sampleState}=require('./helpers/cv-state.cjs');
const {checkBullet}=require('../server/cv/validate.js');
const {buildYoidCheck,yoidCheckPage}=require('../server/cv/yoid-check.js');
const copy=require('../cv-copy.js').en;

const session=sampleState();
const monthsOf=()=>'March 2025 to now';
const vouches=[{name:'Hairstyling',kind:'customer',ref:'V1',label:copy.labelCustomer},{name:'Hairstyling',kind:'customer',ref:'V2',label:copy.labelCustomer}];

test('buildYoidCheck reads every completion and credential, the Yoma skills, distinct vouches and no user detail',()=>{
  const out=buildYoidCheck({session,cv:null,vouches,role:'Hairdresser',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf});
  const r=out.record;
  assert.equal(r.kind,'yoid');assert.equal(r.code,'0123-4567');assert.equal(r.firstName,'Thandi');assert.equal(r.role,'Hairdresser');assert.equal(r.sample,true);
  assert.equal(Date.parse(r.expiresAt),NOW+90*24*3600*1000);
  assert.equal(r.yoma.learning.length,3);assert.ok(r.yoma.learning.every(l=>l.kind==='credential'),'credentials replace their completions');
  assert.deepEqual(r.yoma.skills,['Cosmetics','Customer Service','Financial Management']);
  assert.deepEqual(r.vouched,[{name:'Hairstyling',label:copy.labelCustomer}]);
  assert.deepEqual(r.self.experience,[{title:'Braiding at home',months:'March 2025 to now',bullets:[session.entries[0].what.trim()]}],'own words when no CV was sent');
  const json=JSON.stringify(r);
  for(const s of ['Khayelitsha','+27','Mokoena','phoneNumber','city','place'])assert.ok(!json.includes(s),'leaks '+s);
});
test('a CV with accepted lines puts them under Self-declared, re-checked; a forged line is refused',()=>{
  const bullets=[session.review.entries[0].proposals[0].text];
  const ok=buildYoidCheck({session,cv:{experience:[{title:'Braiding at home',place:'x',months:'2012 to now',bullets}]},vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf});
  assert.deepEqual(ok.record.self.experience,[{title:'Braiding at home',months:'March 2025 to now',bullets}]);
  const bad=buildYoidCheck({session,cv:{experience:[{title:'Braiding at home',bullets:['Braided hair for over 50 customers a week since March 2025.']}]},vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf});
  assert.equal(bad.status,400);assert.equal(bad.code,'invalid_input');assert.deepEqual(bad.fields,['cv.experience.0.bullets.0']);
  const unreviewed=buildYoidCheck({session:{record:session.record},cv:{experience:[{title:'x',bullets:['y']}]},vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf});
  assert.equal(unreviewed.status,409);assert.equal(unreviewed.code,'not_reviewed');
  const empty=buildYoidCheck({session:{record:{...session.record,completions:[],credentials:[]}},cv:null,vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf});
  assert.deepEqual(empty.record.yoma,{learning:[],skills:[]});assert.deepEqual(empty.record.self.experience,[]);
});
test('yoidCheckPage renders the three blocks in order, the notice, Check again and the footer, with no script',()=>{
  const {record}=buildYoidCheck({session,cv:null,vouches,role:'Hairdresser',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf});
  const html=yoidCheckPage({state:'ok',record,copy});
  assertHonestPage(html,{fonts:true});
  const at=s=>{const i=html.indexOf(s);assert.ok(i>=0,'has '+s);return i;};
  assert.ok(at(copy.checkConfirmed)<at(copy.checkVouched)&&at(copy.checkVouched)<at(copy.checkSelf),'block order');
  for(const s of [copy.yoidCheckTitle,'Thandi · Hairdresser','0123-4567',copy.yoidCheckNotice,copy.yoidCheckAgain,'href="/yoid-check/0123456789abcdef"','/yoid-check/0123456789abcdef.json',copy.footerFictional,"From Thandi's own account, not checked",copy.labelCustomer,'Cosmetics','fonts.googleapis.com','Nunito','>yoma<'])at(s);
  assert.ok(!html.includes('<script'));assert.ok(!/verified by Yoma/i.test(html));assert.ok(Buffer.byteLength(html)<40*1024);
  for(const [state,text] of [['expired',copy.yoidCheckExpired],['missing',copy.yoidCheckMissing],['bad',copy.checkBad]]){const h=yoidCheckPage({state,record:null,copy});assert.ok(h.includes(text)&&!h.includes(copy.checkConfirmed),state);}
  const w=yoidCheckPage({state:'withdrawn',record:null,copy,withdrawnAt:'2026-11-20T10:00:00Z'});assert.ok(w.includes('20 November 2026')&&!w.includes(copy.checkConfirmed));
});
test('the own-words fallback drops an entry whose answer holds a contact or the town, and keeps a clean one',()=>{
  const hasContact=text=>require('../core.js').contactsIn(text).length>0;
  const base=session.entries[0];
  const entries=[
    {...base,title:'Phone line',what:'Call me on 073 555 0147 to book a braid.'},
    {...base,title:'Town line',what:'I braid hair for women in khayelitsha every week.'},
    {...base,title:'Place line',place:'Gugulethu',what:'Most of my customers live in Gugulethu.'},
    {...base,title:'Clean line',what:'I braid hair at home for women in my street.'}
  ];
  const out=buildYoidCheck({session:{...session,entries},cv:null,vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf,hasContact});
  assert.deepEqual(out.record.self.experience.map(e=>e.title),['Clean line']);
  const json=JSON.stringify(out.record);
  for(const s of ['555 0147','hayelitsha','Gugulethu'])assert.ok(!json.includes(s),'leaks '+s);
  // A short word of the town (two letters) does not drop a line: "in" is not a town word.
  const cape={...session,record:{...session.record,user:{...session.record.user,city:'Cape Town'}},entries:[{...base,place:'',what:'I work in town and at the cape.'}]};
  assert.equal(buildYoidCheck({session:cape,cv:null,vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf,hasContact}).record.self.experience.length,0,'whole-word town match');
  const clean={...session,record:{...session.record,user:{...session.record.user,city:'Cape Town'}},entries:[{...base,place:'',what:'I work from my home.'}]};
  assert.equal(buildYoidCheck({session:clean,cv:null,vouches:[],role:'',checkBullet,copy,checkId:'0123456789abcdef',nowMs:NOW,monthsOf,hasContact}).record.self.experience.length,1);
});
