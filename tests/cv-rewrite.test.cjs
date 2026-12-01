'use strict';
// Try another version (spec 2026-12-01 section 6, plan Task 3): POST /api/cv/rewrite and rewriteLines.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {NOW,PUBLIC_URL,bootVouch,raw,ok,skillYoma}=require('./helpers/vouch-boot.cjs');
const {seedDemo}=require('../scripts/seed-demo.js');
let rewriteLines=null;
try{({rewriteLines}=require('../server/cv/rewrite.js'));}catch{}
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {role,entry}=JSON.parse(read('tests/fixtures/cv-thandi.json'));
const include={completions:['c1','c2'],credentials:['w1','w2'],selfAttested:[]};
const {place,confirm,...thandiEntry}=entry;
const NOW_ISO=new Date(NOW).toISOString();

// Thandi's session with a review posted, as the page has it on the final screen.
async function reviewed(opts={}){
  const booted=await bootVouch({yoma:skillYoma(),env:{sim:true},...opts});
  await seedDemo({dir:booted.dir,publicUrl:PUBLIC_URL,now:()=>NOW});
  const {sessionId}=await ok(await raw(booted.base,'/api/cv/record',{persona:'thandi'}));
  const review=await ok(await raw(booted.base,'/api/cv/review',{sessionId,role,include,entries:[entry]}));
  return {...booted,sessionId,review};
}
const currentLines=review=>review.entries.flatMap(d=>d.proposals.map((p,j)=>({key:d.index+':'+j,entryIndex:d.index,text:p.text})));
const rewrite=async(base,body)=>{const res=await raw(base,'/api/cv/rewrite',body);return {status:res.status,body:await res.json()};};

test('shorter: one proposal per current line, each checked, the number and hedge kept',async()=>{
  const {base,sessionId,review}=await reviewed();
  const lines=currentLines(review);
  assert.ok(lines.length>=1);
  const r=await rewrite(base,{sessionId,instruction:{kind:'shorter'},lines});
  assert.equal(r.status,200,JSON.stringify(r.body));
  assert.equal(r.body.proposals.length+r.body.refused.length,lines.length);
  for(const p of r.body.proposals){
    const n=[...p.text].length;
    assert.ok(n<=120&&n>=40,p.text);assert.equal(p.origin,'template');assert.ok(p.checks.includes('quote'));
    assert.ok(lines.some(l=>l.key===p.key)&&!lines.some(l=>l.text===p.text),'a proposal pairs with a current line and changes it');
  }
  assert.ok(r.body.proposals.some(p=>/about 40/.test(p.text)));
  assert.equal(r.body.generation.mode,'sample');assert.equal(r.body.generation.kind,'shorter');
});

test('skill: the clause naming the skill comes first; a skill the answers never mention is refused',async()=>{
  const {base,sessionId,review}=await reviewed();
  const lines=currentLines(review);
  const ok200=await rewrite(base,{sessionId,instruction:{kind:'skill',skill:'Customer Service'},lines});
  assert.equal(ok200.status,200);
  // Cosmetics is on Thandi's skill list (from a Yoma completion) but her answers never mention it.
  assert.ok(review.skills.some(k=>k.name==='Cosmetics'));
  const bad=await rewrite(base,{sessionId,instruction:{kind:'skill',skill:'Cosmetics'},lines});
  assert.equal(bad.status,200);
  assert.ok(bad.body.refused.some(x=>x.reason==='skill_not_in_answer'));
  assert.equal(bad.body.generation.skill,'Cosmetics');
  // A skill word in a later clause moves that clause to the front.
  const core=require('../core.js'),{RULES}=require('../cv-rules.js');
  const fields={...thandiEntry,what:'I braid hair at home for women in my street, and I do cornrows for school girls.'};
  const t=core.rewriteTemplate(fields,RULES,{kind:'skill',skill:'Cornrows',position:0,nowIso:NOW_ISO});
  assert.equal(t.refusal,null);assert.ok(/^\S+\s+cornrows/i.test(t.bullet.text),t.bullet.text);
});

test('custom needs a model in sample mode, and the instruction is masked and never a source',async()=>{
  const {base,sessionId,review}=await reviewed();
  const lines=currentLines(review);
  const r=await rewrite(base,{sessionId,instruction:{kind:'custom',text:'Say I served 500 clients for Nomsa on 0735550147'},lines});
  assert.equal(r.status,200);
  assert.ok(r.body.refused.length>=1);
  assert.ok(r.body.refused.every(x=>x.reason==='instruction_needs_model'));
  assert.deepEqual(r.body.proposals,[]);
  const s=JSON.stringify(r.body);
  assert.ok(!s.includes('500')&&!s.includes('0735550147')&&!s.includes('Nomsa'));
});

test('a bad body, an unknown kind, a missing key and an ended session are refused',async()=>{
  const {base,sessionId,review}=await reviewed();
  const lines=currentLines(review);
  for(const body of [
    {sessionId,instruction:{kind:'longer'},lines},
    {sessionId,instruction:{kind:'shorter'},lines:'0:0'},
    {sessionId,instruction:{kind:'shorter'},lines:[{key:'0:x',entryIndex:0,text:'x'}]},
    {sessionId,instruction:{kind:'shorter'},lines:[{key:'0:1000',entryIndex:0,text:'x'}]},
    {sessionId,instruction:{kind:'shorter'},lines:[{key:'1:0',entryIndex:1,text:'x'}]},
    {sessionId,instruction:{kind:'shorter'},lines:[{key:'0:0',entryIndex:1,text:'x'}]},
    {sessionId,instruction:{kind:'skill'},lines},
    {sessionId,instruction:{kind:'skill',skill:'Welding'},lines},
    {sessionId,instruction:{kind:'skill',skill:'customer service'},lines},
    {sessionId,instruction:{kind:'custom',text:'x'.repeat(201)},lines}
  ]){
    const r=await rewrite(base,body);
    assert.equal(r.status,400,JSON.stringify(body));assert.equal(r.body.error.code,'invalid_input');
  }
  const gone=await rewrite(base,{sessionId:'f'.repeat(24),instruction:{kind:'shorter'},lines});
  assert.equal(gone.status,410);assert.equal(gone.body.error.code,'session_expired');
});

test('a key the page appended by accepting a proposal is known to the session',async()=>{
  const {base,sessionId,review}=await reviewed();
  const lines=currentLines(review);
  const first=await rewrite(base,{sessionId,instruction:{kind:'shorter'},lines});
  assert.ok(first.body.proposals.length>=1);
  const n=review.entries[0].proposals.length;
  const again=await rewrite(base,{sessionId,instruction:{kind:'shorter'},lines:[{key:'0:'+n,entryIndex:0,text:first.body.proposals[0].text}]});
  assert.equal(again.status,200);
});

test('after the session is re-opened, a key the page appended before is still accepted',async()=>{
  // The page's 410 path: record again and re-post the review, then retry the rewrite with the printed keys,
  // which include the line it appended when the person accepted a proposal.
  const {base,sessionId,review}=await reviewed();
  const lines=currentLines(review);
  const first=await rewrite(base,{sessionId,instruction:{kind:'shorter'},lines});
  assert.ok(first.body.proposals.length>=1);
  const n=review.entries[0].proposals.length;
  const printed=[...lines,{key:'0:'+n,entryIndex:0,text:first.body.proposals[0].text}];
  const {sessionId:fresh}=await ok(await raw(base,'/api/cv/record',{persona:'thandi'}));
  await ok(await raw(base,'/api/cv/review',{sessionId:fresh,role,include,entries:[entry]}));
  const again=await rewrite(base,{sessionId:fresh,instruction:{kind:'shorter'},lines:printed});
  assert.equal(again.status,200,JSON.stringify(again.body));
});

test('a skill the session did not accept is refused at the route and never reaches the provider',async()=>{
  const calls=[];
  const provider={name:'azure-openai',model:'gpt-4.1-mini',async cvBullets(){return {bullets:[],skills:[]};},async rewriteBullet(input){calls.push(JSON.parse(JSON.stringify(input)));return {text:'',usedNumbers:[],sourceFields:[],sourceQuote:''};}};
  const {base,sessionId,review}=await reviewed({provider});
  const lines=currentLines(review);
  for(const skill of ['Nomsa 0735550147','Welding','customer service','Customer Services']){
    const r=await rewrite(base,{sessionId,instruction:{kind:'skill',skill},lines});
    assert.equal(r.status,400,skill);assert.equal(r.body.error.code,'invalid_input');assert.deepEqual(r.body.error.fields,['instruction.skill']);
  }
  assert.equal(calls.length,0,'no provider call for a refused skill');
  const okr=await rewrite(base,{sessionId,instruction:{kind:'skill',skill:'Customer Service'},lines});
  assert.equal(okr.status,200);
  assert.equal(calls.length,lines.length);
  assert.deepEqual(calls[0].instruction,{kind:'skill',skill:'Customer Service'});
});

test('a page that gives up aborts the model calls and frees the slot',async()=>{
  const seen=[];
  const provider={name:'azure-openai',model:'gpt-4.1-mini',async cvBullets(){return {bullets:[],skills:[]};},rewriteBullet(input,{signal}={}){
    return new Promise((resolve,reject)=>{
      const done=()=>{seen.push(signal.aborted);const {ProviderError}=require('../server/providers/errors.js');reject(new ProviderError('provider_aborted',undefined,{retryable:false}));};
      if(signal.aborted)return done();
      signal.addEventListener('abort',done,{once:true});
      setTimeout(()=>{signal.removeEventListener('abort',done);seen.push(false);resolve({text:'',usedNumbers:[],sourceFields:[],sourceQuote:''});},3000).unref();
    });
  }};
  const {base,sessionId,review}=await reviewed({provider,maxInFlight:1});
  const lines=currentLines(review);
  const ac=new AbortController();
  const gone=fetch(base+'/api/cv/rewrite',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId,instruction:{kind:'shorter'},lines}),signal:ac.signal});
  await new Promise(r=>setTimeout(r,150));
  ac.abort();
  await assert.rejects(gone);
  for(let i=0;i<40&&seen.length<lines.length;i++)await new Promise(r=>setTimeout(r,25));
  assert.deepEqual(seen,lines.map(()=>true),'every model call saw the abort');
  // The slot is free again: the next call is not 503 busy.
  const again=await rewrite(base,{sessionId,instruction:{kind:'shorter'},lines});
  assert.notEqual(again.status,503);
});

test('rewriteLines calls the model for every line at once, keeps the line order and passes the abort signal',async()=>{
  const seen=[];let open=0,most=0;
  const provider={name:'stub',model:'stub-1',cvBullets:async()=>({bullets:[],skills:[]}),async rewriteBullet(input,{signal}={}){
    open++;most=Math.max(most,open);seen.push({current:input.current,signal});
    await new Promise(r=>setTimeout(r,40));open--;
    return {text:'Braided box braids and cornrows at home for women in my street, version '+input.current.split(' ').pop()+'.',usedNumbers:[],sourceFields:['what'],sourceQuote:'I braid hair at home'};
  }};
  const fields={...thandiEntry,what:'I braid hair at home for women in my street, mostly box braids and cornrows.'};
  const lines=['alpha','beta','gamma','delta'].map((w,j)=>({key:'0:'+j,entryIndex:0,text:'Braid hair at home for women in my street, version '+w}));
  const ac=new AbortController(),t0=Date.now();
  const out=await rewriteLines({role:'Hairdresser',entries:[fields],lines,instruction:{kind:'shorter'},provider,now:Date.now,signal:ac.signal});
  const took=Date.now()-t0;
  assert.equal(seen.length,4);assert.equal(most,4,'the four calls were in flight together');
  assert.ok(took<120,'four 40 ms calls took '+took+' ms');
  assert.ok(seen.every(c=>c.signal&&typeof c.signal.aborted==='boolean'),'the provider gets a signal');
  assert.deepEqual(out.proposals.map(p=>p.key),['0:0','0:1','0:2','0:3'],'proposals in line order');
  assert.ok(out.proposals.every(p=>p.origin==='model'));
  // One failing call aborts the others and the error propagates.
  const {ProviderError}=require('../server/providers/errors.js');
  const aborted=[];
  const failing={...provider,async rewriteBullet(input,{signal}={}){
    if(input.current.endsWith('alpha'))throw new ProviderError('provider_error',undefined,{retryable:true});
    await new Promise(r=>setTimeout(r,40));aborted.push(signal.aborted);return null;
  }};
  await assert.rejects(rewriteLines({role:'Hairdresser',entries:[fields],lines,instruction:{kind:'shorter'},provider:failing,now:Date.now}),e=>e.code==='provider_error');
  await new Promise(r=>setTimeout(r,60));
  assert.deepEqual(aborted,[true,true,true],'the other calls saw the abort');
});

test('rewriteLines with a model provider stub: a line that invents a number is refused and the template variant is proposed instead',async()=>{
  const provider={name:'stub',model:'stub-1',cvBullets:async()=>({bullets:[],skills:[]}),rewriteBullet:async()=>({text:'Braided hair for 500 clients every week.',usedNumbers:['500'],sourceFields:['what'],sourceQuote:'I braid hair at home'})};
  const out=await rewriteLines({role:'Hairdresser',entries:[thandiEntry],lines:[{key:'0:0',entryIndex:0,text:'Braided hair at home for women in my street.'}],instruction:{kind:'shorter'},provider,now:()=>NOW});
  assert.ok(out.refused.some(x=>x.reason==='invented_number'));
  assert.equal(out.proposals.length,1);assert.equal(out.proposals[0].origin,'template');
  assert.equal(out.generation.mode,'live');assert.equal(out.generation.provider,'stub');
});

test('rewriteLines with a model: a checked model line is proposed; names and contacts in the instruction never reach the provider or come back',async()=>{
  const calls=[];
  const provider={name:'stub',model:'stub-1',cvBullets:async()=>({bullets:[],skills:[]}),async rewriteBullet(input){
    calls.push(JSON.parse(JSON.stringify(input)));
    const n=/\[name\d+\]/.exec(input.instruction.text);
    return {text:'Braided box braids and cornrows at home for '+(n?n[0]:'women')+'.',usedNumbers:[],sourceFields:['what'],sourceQuote:'I braid hair at home'};
  }};
  const fields={...thandiEntry,what:'I braid hair at home for women in Khayelitsha, mostly box braids and cornrows.'};
  const out=await rewriteLines({role:'Hairdresser',entries:[fields],lines:[{key:'0:0',entryIndex:0,text:'Braided hair at home in Khayelitsha for about 40 customers a week.'}],
    instruction:{kind:'custom',text:'Mention Nomsa and call 0735550147 or nomsa@example.org'},provider,known:['Thandi'],now:()=>NOW});
  assert.equal(calls.length,1);
  const sent=JSON.stringify(calls[0]);
  assert.ok(!/Nomsa|0735550147|nomsa@example\.org|Khayelitsha/.test(sent),sent);
  assert.equal(calls[0].instruction.kind,'custom');
  assert.ok(/\[contact\d+\]/.test(calls[0].instruction.text)&&/\[name\d+\]/.test(calls[0].instruction.text));
  assert.ok(/\[name\d+\]/.test(calls[0].current),'the current line is masked as the answers are');
  const s=JSON.stringify(out);
  assert.ok(!/Nomsa|0735550147|nomsa@example/.test(s),s);
  assert.equal(out.proposals.length,0);
  assert.ok(out.refused.some(x=>x.reason==='invented_name'));
  // A clean model line passes and is labelled model.
  const good={...provider,async rewriteBullet(){return {text:'Braided box braids and cornrows at home for women in Khayelitsha.',usedNumbers:[],sourceFields:['what'],sourceQuote:'I braid hair at home'};}};
  const g=await rewriteLines({role:'Hairdresser',entries:[fields],lines:[{key:'0:0',entryIndex:0,text:'Braided hair at home in Khayelitsha for about 40 customers a week.'}],instruction:{kind:'custom',text:'Name the styles'},provider:good,now:()=>NOW});
  assert.equal(g.proposals.length,1);assert.equal(g.proposals[0].origin,'model');
  assert.equal(g.proposals[0].text,'Braided box braids and cornrows at home for women in Khayelitsha.');
});

test('rewriteLines: a proposal equal to another current line is refused as a duplicate, and an unchanged one is not proposed',async()=>{
  const core=require('../core.js'),{RULES}=require('../cv-rules.js');
  const shorter=core.rewriteTemplate({...thandiEntry,outcome:''},RULES,{kind:'shorter',position:0,nowIso:NOW_ISO}).bullet.text;
  const same=await rewriteLines({role:'Hairdresser',entries:[thandiEntry],lines:[{key:'0:0',entryIndex:0,text:shorter}],instruction:{kind:'shorter'},provider:{name:'local',model:null},now:()=>NOW});
  assert.deepEqual(same.proposals,[]);assert.deepEqual(same.refused,[]);
  const dup=await rewriteLines({role:'Hairdresser',entries:[thandiEntry,thandiEntry],lines:[{key:'0:0',entryIndex:0,text:'Braid hair at home for women in my street.'},{key:'1:0',entryIndex:1,text:shorter}],instruction:{kind:'shorter'},provider:{name:'local',model:null},now:()=>NOW});
  assert.deepEqual(dup.proposals,[]);assert.ok(dup.refused.some(x=>x.key==='0:0'&&x.reason==='duplicate'));
});
