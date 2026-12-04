'use strict';
// The Yo-ID QR routes (spec docs/superpowers/specs/2026-12-01-yoid-qr-design.md, sections 5, 6 and 9).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {NOW,PUBLIC_URL,bootVouch,raw,ok,skillYoma}=require('./helpers/vouch-boot.cjs');
const {assertHonestPage}=require('./helpers/honesty.cjs');
const {seedDemo}=require('../scripts/seed-demo.js');
const {verifyJwt}=require('../server/card/sign.js');
const copy=require('../cv-copy.js').en;
const personas=require('../server/card/personas.json');
const {role,entry}=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','cv-thandi.json'),'utf8'));
const include={completions:['c1','c2'],credentials:['w1','w2'],selfAttested:[]};
const DAY=24*3600*1000;
const LEAKS=['555 0147','5550147','example.org','Khayelitsha','Mokoena','2001-04-02','0104025555088'];

async function booted(){
  const b=await bootVouch({yoma:skillYoma(),env:{sim:true}});
  await seedDemo({dir:b.dir,publicUrl:PUBLIC_URL,now:()=>NOW});
  return b;
}
const open=async(base,persona)=>(await ok(await raw(base,'/api/cv/record',{persona}))).sessionId;
const makeQr=(base,body)=>raw(base,'/api/yoid/qr',body);
const withdraw=(base,id,body)=>raw(base,'/api/yoid/qr/'+id+'/withdraw',body);
const pageOf=async(base,id)=>{const res=await fetch(base+'/yoid-check/'+id);return {status:res.status,html:await res.text()};};
const section=(html,heading)=>{const i=html.indexOf('>'+heading+'<');assert.ok(i>0,'section '+heading);const j=html.indexOf('<h2',i+1);return html.slice(i,j<0?undefined:j);};
const count=(s,sub)=>s.split(sub).length-1;
const revokedParts=copy.yoidQrRevoked.split('{date}').filter(Boolean);

test('POST /api/yoid/qr makes a signed Yo-ID check with a code, a URL, a QR and a secret',async()=>{
  const {base,key}=await booted();
  const sessionId=await open(base,'thandi');
  const q=await ok(await makeQr(base,{sessionId}));
  assert.match(q.checkId,/^[0-9a-f]{16}$/);
  assert.equal(q.code,q.checkId.slice(0,4).toUpperCase()+'-'+q.checkId.slice(4,8).toUpperCase());
  assert.equal(q.url,PUBLIC_URL+'/yoid-check/'+q.checkId);
  assert.match(q.qrSvg,/^<svg/);
  assert.equal(Date.parse(q.expiresAt),NOW+90*DAY);
  assert.equal(typeof q.withdrawSecret,'string'); assert.match(q.withdrawSecret,/^[0-9a-f]{32}$/);
  const j=await ok(await fetch(base+'/yoid-check/'+q.checkId+'.json'));
  const payload=verifyJwt(key,j.jwt);
  assert.ok(payload,'the stored check verifies with the server key');
  assert.equal(payload.sub,q.checkId); assert.equal(payload.record.kind,'yoid'); assert.equal(payload.record.checkId,q.checkId);
  assert.equal(j.jwksUrl,'/.well-known/jwks.json');
  assert.equal((await makeQr(base,{sessionId:'0'.repeat(24)})).status,410,'no live session');
});

test('Thandi: three Yoma blocks from the record and the seeded vouches, nothing self-declared before a review',async()=>{
  const {base}=await booted();
  const sessionId=await open(base,'thandi');
  const {record}=await ok(await raw(base,'/api/cv/record',{persona:'thandi'}));
  const q=await ok(await makeQr(base,{sessionId}));
  const {status,html}=await pageOf(base,q.checkId);
  assert.equal(status,200);
  assert.ok(html.includes('Thandi · Hairdresser'),'first name and the trade role');
  assert.ok(html.includes(q.code));
  const yoma=section(html,copy.checkConfirmed),vouched=section(html,copy.checkVouched),self=section(html,copy.checkSelf);
  assert.equal(record.credentials.length,3);
  for(const c of record.credentials)assert.ok(yoma.includes(c.title),'confirmed: '+c.title);
  const persona=personas.find(p=>p.id==='thandi');
  const names=[...persona.completions,...(persona.credentials||[])].flatMap(x=>x.skills||[]).map(s=>typeof s==='string'?s:s.name);
  assert.ok(names.length>0);
  for(const n of names)assert.ok(yoma.includes(n),'Yoma skill: '+n);
  assert.ok(vouched.includes('Hairstyling')); assert.ok(vouched.includes(copy.labelCustomer));
  assert.ok(!/\d/.test(vouched.replace(/<[^>]*>/g,'')),'no vouch count: '+vouched);
  assert.ok(self.includes(copy.checkNone),'nothing self-declared before a review');
});

test('after a review, a cv with accepted lines fills Self-declared; a forged bullet is refused; no cv shows the own words',async()=>{
  const {base}=await booted();
  const sessionId=await open(base,'thandi');
  const r=await ok(await raw(base,'/api/cv/review',{sessionId,role,include,entries:[entry]}));
  const bullets=r.entries[0].proposals.map(p=>p.text);
  assert.ok(bullets.length>0);
  const q=await ok(await makeQr(base,{sessionId,cv:{experience:[{title:entry.title,months:'2012 to now',bullets}]}}));
  const self=section((await pageOf(base,q.checkId)).html,copy.checkSelf);
  for(const b of bullets)assert.ok(self.includes(b.replace(/'/g,'&#39;'))||self.includes(b),'self-declared: '+b);
  assert.ok(!self.includes('2012'),'months come from the session');
  const forged=await makeQr(base,{sessionId,cv:{experience:[{title:entry.title,bullets:['Braided hair for over 50 customers a week since March 2025.']}]}});
  assert.equal(forged.status,400); assert.equal((await forged.json()).error.code,'invalid_input');
  const notObject=await makeQr(base,{sessionId,cv:'my cv'});
  assert.equal(notObject.status,400);
  const plain=await ok(await makeQr(base,{sessionId}));
  const own=section((await pageOf(base,plain.checkId)).html,copy.checkSelf);
  assert.ok(own.includes(entry.what),'the own words without a cv');
  const fresh=await open(base,'thandi');
  const early=await makeQr(base,{sessionId:fresh,cv:{experience:[{title:entry.title,bullets}]}});
  assert.equal(early.status,409); assert.equal((await early.json()).error.code,'not_reviewed');
});

test('Sipho: a page with the name line and three empty blocks',async()=>{
  // No seed: the demo seed gives Sipho a worker vouch, and this test wants a person with nothing in any block.
  const {base}=await bootVouch({yoma:skillYoma(),env:{sim:true}});
  const q=await ok(await makeQr(base,{sessionId:await open(base,'sipho')}));
  const {status,html}=await pageOf(base,q.checkId);
  assert.equal(status,200);
  assert.ok(html.includes('<p class="name">Sipho'));
  assert.equal(count(html,copy.checkNone),3);
  assert.ok(!html.includes(copy.checkBad));
});

test('the page and the JWT carry no phone, email, town, date of birth or ID number',async()=>{
  const {base}=await booted();
  const sessionId=await open(base,'thandi');
  const r=await ok(await raw(base,'/api/cv/review',{sessionId,role,include,entries:[entry]}));
  const cv={name:'Thandi Mokoena',contact:{phone:'+27 73 555 0147',email:'thandi@example.org',town:'Khayelitsha'},
    optional:{dateOfBirth:'2001-04-02',idNumber:'0104025555088'},
    experience:[{title:entry.title,place:entry.place,months:'March 2025 to now',bullets:r.entries[0].proposals.map(p=>p.text)}]};
  for(const body of [{sessionId,cv},{sessionId}]){
    const q=await ok(await makeQr(base,body));
    const {html}=await pageOf(base,q.checkId);
    const j=await ok(await fetch(base+'/yoid-check/'+q.checkId+'.json'));
    const decoded=Buffer.from(j.jwt.split('.')[1],'base64url').toString('utf8');
    for(const s of LEAKS){assert.ok(!html.includes(s),'page leaks '+s);assert.ok(!decoded.includes(s),'JWT leaks '+s);}
  }
});

test('withdraw by secret: the page says revoked, the JSON answers 410; a second withdraw answers 410',async()=>{
  const {base}=await booted();
  const q=await ok(await makeQr(base,{sessionId:await open(base,'thandi')}));
  assert.equal((await withdraw(base,q.checkId,{withdrawSecret:'0'.repeat(32)})).status,403,'a wrong secret');
  assert.equal((await pageOf(base,q.checkId)).status,200,'still open after a refused withdrawal');
  assert.equal((await withdraw(base,'0123456789abcdef',{withdrawSecret:q.withdrawSecret})).status,404);
  assert.equal((await withdraw(base,'not-an-id',{withdrawSecret:q.withdrawSecret})).status,404);
  const w=await ok(await withdraw(base,q.checkId,{withdrawSecret:q.withdrawSecret}));
  assert.equal(w.checkId,q.checkId); assert.equal(Date.parse(w.withdrawnAt),NOW);
  const p=await pageOf(base,q.checkId);
  assert.equal(p.status,410); assertHonestPage(p.html,{fonts:true});
  for(const part of revokedParts)assert.ok(p.html.includes(part),'revoked: '+part);
  assert.ok(p.html.includes('16 November 2026'),'the revoke date');
  assert.ok(!p.html.includes('Thandi'),'no content once revoked');
  const j=await fetch(base+'/yoid-check/'+q.checkId+'.json');
  assert.equal(j.status,410);
  const e=(await j.json()).error;
  assert.equal(e.code,'withdrawn'); assert.equal(e.message,copy.yoidQrRevoked.replace('{date}','2026-11-16'));
  const again=await withdraw(base,q.checkId,{withdrawSecret:q.withdrawSecret});
  assert.equal(again.status,410); assert.equal((await again.json()).error.code,'withdrawn');
});

test('withdraw by sessionId works for the session that made it and answers 403 for another person',async()=>{
  const {base}=await booted();
  const thandi=await open(base,'thandi'),sipho=await open(base,'sipho');
  const q=await ok(await makeQr(base,{sessionId:thandi}));
  const other=await withdraw(base,q.checkId,{sessionId:sipho});
  assert.equal(other.status,403); assert.equal((await other.json()).error.code,'forbidden');
  assert.equal((await pageOf(base,q.checkId)).status,200,'still ok after another person tried');
  const dead=await withdraw(base,q.checkId,{sessionId:'0'.repeat(24)});
  assert.equal(dead.status,410); assert.equal((await dead.json()).error.code,'session_expired');
  // A new session of the same person can revoke it after a reload.
  const w=await ok(await withdraw(base,q.checkId,{sessionId:await open(base,'thandi')}));
  assert.equal(w.checkId,q.checkId);
  assert.equal((await pageOf(base,q.checkId)).status,410);
  const again=await withdraw(base,q.checkId,{sessionId:thandi});
  assert.equal(again.status,410,'already withdrawn'); assert.equal((await again.json()).error.code,'withdrawn');
});

test('withdraw by sessionId of a check a newer QR replaced answers 410 withdrawn, not 403',async()=>{
  const {base}=await booted();
  const a=await open(base,'thandi');
  const first=await ok(await makeQr(base,{sessionId:a}));
  await ok(await makeQr(base,{sessionId:await open(base,'thandi')}));
  const res=await withdraw(base,first.checkId,{sessionId:a});
  assert.equal(res.status,410);
  const body=await res.json();
  assert.equal(body.error.code,'withdrawn'); assert.equal(body.error.message,copy.errWithdrawnAlready);
});
test('a second QR for the same person withdraws the first, even from a new session',async()=>{
  const {base}=await booted();
  const first=await ok(await makeQr(base,{sessionId:await open(base,'thandi')}));
  const sipho=await ok(await makeQr(base,{sessionId:await open(base,'sipho')}));
  const second=await ok(await makeQr(base,{sessionId:await open(base,'thandi')}));
  assert.notEqual(first.checkId,second.checkId);
  const p=await pageOf(base,first.checkId);
  assert.equal(p.status,410);
  for(const part of revokedParts)assert.ok(p.html.includes(part),'revoked: '+part);
  assert.ok(p.html.includes('16 November 2026'));
  assert.equal((await fetch(base+'/yoid-check/'+first.checkId+'.json')).status,410);
  assert.equal((await pageOf(base,second.checkId)).status,200);
  await ok(await fetch(base+'/yoid-check/'+second.checkId+'.json'));
  assert.equal((await pageOf(base,sipho.checkId)).status,200,'another person keeps theirs');
  assert.equal((await withdraw(base,first.checkId,{withdrawSecret:first.withdrawSecret})).status,410,'the first is already withdrawn');
});

test('after 90 days the page says expired and the JSON answers 410; an unknown id answers 404; POST to the page 405',async()=>{
  const {base,clock}=await booted();
  const q=await ok(await makeQr(base,{sessionId:await open(base,'thandi')}));
  clock.t=NOW+90*DAY;
  const p=await pageOf(base,q.checkId);
  assert.equal(p.status,410); assert.ok(p.html.includes(copy.yoidCheckExpired)); assert.ok(!p.html.includes('Thandi'));
  const j=await fetch(base+'/yoid-check/'+q.checkId+'.json');
  assert.equal(j.status,410); assert.equal((await j.json()).error.message,copy.yoidCheckExpired);
  const m=await pageOf(base,'0123456789abcdef');
  assert.equal(m.status,404); assert.ok(m.html.includes(copy.yoidCheckMissing));
  const mj=await fetch(base+'/yoid-check/0123456789abcdef.json');
  assert.equal(mj.status,404); assert.equal((await mj.json()).error.message,copy.yoidCheckMissing);
  assert.equal((await fetch(base+'/yoid-check/not-an-id')).status,404);
  assert.equal((await raw(base,'/yoid-check/'+q.checkId,{})).status,405);
  assert.equal((await fetch(base+'/api/yoid/qr')).status,405);
});

test('the page is phone-first Yoma: one document under 40 KB, no script, Nunito link, the notice, Check again, the honesty strings',async()=>{
  const {base}=await booted();
  const sessionId=await open(base,'thandi');
  await ok(await raw(base,'/api/cv/review',{sessionId,role,include,entries:[entry]}));
  const q=await ok(await makeQr(base,{sessionId}));
  const {status,html}=await pageOf(base,q.checkId);
  assert.equal(status,200);
  assert.ok(Buffer.byteLength(html)<40*1024,'under 40 KB');
  assert.ok(!html.includes('<script'));
  assert.ok(html.includes('fonts.googleapis.com'));
  assert.ok(html.includes(copy.yoidCheckNotice));
  assert.ok(html.includes(copy.yoidCheckAgain)); assert.ok(html.includes('href="/yoid-check/'+q.checkId+'"'));
  assertHonestPage(html,{fonts:true});
  assert.ok(!/verified by Yoma/i.test(html));
});

test('the own-words fallback leaves out an answer holding a phone number or the town',async()=>{
  const {base}=await booted();
  const sessionId=await open(base,'thandi');
  const leaky={...entry,what:'I braid hair at home in Khayelitsha, call me on 073 555 0147 to book.'};
  await ok(await raw(base,'/api/cv/review',{sessionId,role,include,entries:[leaky]}));
  const q=await ok(await makeQr(base,{sessionId}));
  const {html}=await pageOf(base,q.checkId);
  assert.ok(section(html,copy.checkSelf).includes(copy.checkNone),'Self-declared reads Nothing in this group.');
  const j=await ok(await fetch(base+'/yoid-check/'+q.checkId+'.json'));
  const decoded=Buffer.from(j.jwt.split('.')[1],'base64url').toString('utf8');
  for(const s of ['073 555 0147','Khayelitsha']){assert.ok(!html.includes(s),'page leaks '+s);assert.ok(!decoded.includes(s),'JWT leaks '+s);}
  // A phone number alone, with no town word, is left out too.
  await ok(await raw(base,'/api/cv/review',{sessionId,role,include,entries:[{...entry,what:'I braid hair at home, call me on 073 555 0147 to book.'}]}));
  const phone=await ok(await makeQr(base,{sessionId}));
  const p2=(await pageOf(base,phone.checkId)).html;
  assert.ok(section(p2,copy.checkSelf).includes(copy.checkNone)&&!p2.includes('555 0147'),'the phone-only answer is left out');
});
