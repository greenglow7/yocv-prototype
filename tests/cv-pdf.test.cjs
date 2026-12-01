'use strict';
// Download PDF (spec 2026-12-01 section 7, plan Task 4): the hand-written PDF 1.4 writer, its layout and the route.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {cvToPdf,layoutCv,winAnsi,printable,textWidth}=require('../server/cv/pdf.js');
const {buildCv}=require('../core.js');
const {sampleState}=require('./helpers/cv-state.cjs');
const {bootVouch,raw,skillYoma}=require('./helpers/vouch-boot.cjs');
const copy=require('../cv-copy.js').en;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const W=595,H=842,M=51;
const QR='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 25" shape-rendering="crispEdges"><rect width="25" height="25" fill="#ffffff"/><path d="M0 0h7v1h-7zM8 0h1v1h-1zM0 1h1v1h-1z" fill="#000000"/></svg>';

// The xref table: each in-use object's byte offset by number, and the trailer dictionary. Fails on a malformed table.
function parseXref(s){
  const m=/startxref\s+(\d+)\s+%%EOF\s*$/.exec(s);assert.ok(m,'startxref before %%EOF');
  const at=+m[1];assert.ok(s.startsWith('xref',at),'startxref points at the xref table');
  const head=/^xref\n(\d+) (\d+)\n/.exec(s.slice(at,at+40));assert.ok(head,'xref header');
  const start=+head[1],count=+head[2],body=s.slice(at+head[0].length),offsets=new Map();
  for(let i=0;i<count;i++){
    const e=/^(\d{10}) (\d{5}) ([nf]) ?\r?\n$/.exec(body.slice(i*20,i*20+20));assert.ok(e,'xref entry '+i+' is 20 bytes');
    if(e[3]==='n')offsets.set(start+i,+e[1]);
  }
  const tr=/^trailer\s*<<([^>]*)>>/.exec(body.slice(count*20));assert.ok(tr,'trailer after the table');
  assert.equal(+/\/Size (\d+)/.exec(tr[1])[1],start+count);
  return {offsets,trailer:tr[1]};
}
// Every (string) Tj in the content streams, with the PDF escapes undone, in file order.
const pdfStrings=s=>[...s.matchAll(/\(((?:[^()\\]|\\[\s\S])*)\)\s*Tj/g)].map(m=>m[1].replace(/\\([0-7]{1,3}|[\s\S])/g,(x,c)=>/^[0-7]/.test(c)?String.fromCharCode(parseInt(c,8)):c));
// Three entries with eight long accepted lines each, and an education line, so the CV needs a second page.
function longState(st){
  const e=st.entries[0],mk=(title,start,end)=>({...JSON.parse(JSON.stringify(e)),title,months:{start,end}});
  const entries=[mk('Braiding at home','2025-03',''),mk('Family shop','2023-01','2024-12'),mk('Market stall','2022-02','2022-11')];
  const line=(i,j)=>'Braided hair at home for women in my street, mostly box braids and cornrows, a few times a week, and kept a notebook of what each customer liked, line '+(j+1)+' of entry '+(i+1)+'.';
  const P=(x,i,j)=>({text:line(i,j),origin:'template',templateWording:false,sourceQuote:x.what,sourceFields:['what'],usedNumbers:[],highlight:null,checks:['numbers','names','overstatement','opening','length','quote']});
  const review={entries:entries.map((x,i)=>({index:i,proposals:Array.from({length:8},(_,j)=>P(x,i,j)),rejected:[],skills:[],needsDetail:false,noLineReason:null}))};
  const decisions={...st.decisions};
  for(let i=0;i<3;i++)for(let j=0;j<8;j++)decisions[i+':'+j]={decision:'accepted'};
  return {...st,entries,review,decisions,contact:{...st.contact,education:'Matric, 2020'}};
}

test('the PDF is well-formed: header, objects at their xref offsets, trailer, EOF',()=>{
  const buf=cvToPdf(buildCv(sampleState(),copy),copy),s=buf.toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'));assert.ok(s.trimEnd().endsWith('%%EOF'));
  const {offsets,trailer}=parseXref(s);
  assert.ok(offsets.size>=8,'catalog, pages, info, three fonts, a page and its stream');
  for(const [n,off] of offsets)assert.ok(s.startsWith(n+' 0 obj',off),'object '+n+' at its offset');
  assert.match(trailer,/\/Root 1 0 R/);assert.match(trailer,/\/Info \d+ 0 R/);
  assert.match(s,/\/Type \/Catalog/);assert.match(s,/\/Type \/Pages \/Kids \[[^\]]+\] \/Count 1/);
  for(const f of ['Helvetica','Helvetica-Bold','Helvetica-Oblique'])assert.ok(s.includes('/BaseFont /'+f+' /Encoding /WinAnsiEncoding'),f);
  assert.match(s,/\/MediaBox \[0 0 595 842\]/);
  assert.match(s,/\/Title \(Thandi Mokoena CV\)/);assert.match(s,/\/Producer \(YoCV\)/);
  assert.ok(!/\/Filter/.test(s),'content streams are uncompressed');
  for(const m of s.matchAll(/\/Length (\d+) >>\nstream\n/g)){const start=m.index+m[0].length;assert.equal(s.slice(start+ +m[1],start+ +m[1]+10),'\nendstream','the stream length is exact');}
});
test('textWidth sums the Helvetica metrics',()=>{
  assert.ok(Math.abs(textWidth('Hello','R',10)-22.78)<1e-9,'H e l l o in Helvetica');
  assert.ok(Math.abs(textWidth('Hello','B',10)-24.45)<1e-9,'H e l l o in Helvetica-Bold');
  assert.equal(textWidth('Hello','I',10),textWidth('Hello','R',10),'Oblique shares the regular widths');
  assert.ok(Math.abs(textWidth('–','R',10)-textWidth('\u0096','R',10))<1e-9,'a raw en dash measures as its WinAnsi code');
  assert.equal(textWidth('\u{1F4A1}','R',10),0,'an emoji has no width, it is not printed');
});
test('the layout follows the reference: centred name with a rule, right-aligned dates, bullets, sample line last',()=>{
  const cv=buildCv(sampleState(),copy),{pages,total}=layoutCv(cv,copy);
  assert.equal(total,1);assert.equal(pages.length,1);
  const texts=pages[0].items.filter(i=>i.kind==='text');
  const name=texts.find(t=>t.text===cv.name);
  assert.equal(name.font,'B');assert.equal(name.size,20);
  assert.ok(Math.abs((name.x+textWidth(cv.name,'B',20)/2)-W/2)<1,'name centred');
  assert.ok(pages[0].items.some(i=>i.kind==='rule'&&i.y1<name.y&&i.y1>name.y-20),'rule under the name');
  const contact=texts.find(t=>t.text.includes('Khayelitsha'));
  assert.equal(contact.size,10);assert.ok(contact.gray>0,'contact line gray');
  const title=texts.find(t=>t.text===cv.experience[0].title),dates=texts.find(t=>t.text===cv.experience[0].months);
  assert.equal(title.font,'B');assert.equal(title.size,11);assert.equal(dates.size,10);
  assert.equal(title.y,dates.y,'date range on the title baseline');
  assert.ok(Math.abs(dates.x+textWidth(dates.text,'R',10)-(W-M))<1,'date range right-aligned to the margin');
  const bullets=texts.filter(t=>t.text==='•');assert.ok(bullets.length>=1,'bullets');
  const firstBullet=bullets[0],lineText=texts.find(t=>t.y===firstBullet.y&&t.text!=='•');
  assert.equal(firstBullet.x,M);assert.equal(lineText.x,M+14,'a 14 pt hanging indent');
  for(const h of [copy.cvExperience,copy.cvSkills,copy.learningHeading]){const t=texts.find(x=>x.text===h);assert.equal(t.font,'B');assert.equal(t.size,12);
    assert.ok(pages[0].items.some(i=>i.kind==='rule'&&i.y1<t.y&&i.y1>t.y-8),'rule beneath '+h);}
  // The profile wraps, so its first line counts.
  const order=[cv.name,cv.profile,copy.cvExperience,copy.cvSkills,copy.learningHeading,copy.cvReferences,copy.cvSampleFooter].map(x=>texts.findIndex(t=>t.text===x||(t.text.length>20&&x.startsWith(t.text))));
  assert.ok(order.every(i=>i>=0),'every block printed');assert.deepEqual([...order].sort((a,b)=>a-b),order,'the paper order');
  const sample=texts.find(t=>t.text===copy.cvSampleFooter);assert.equal(sample.size,9);assert.ok(sample.gray>0);
  const last=texts[texts.length-1];assert.ok(last.text===copy.cvSampleFooter||/^Page 1 of/.test(last.text));
  for(const t of texts)assert.ok(t.x>=M&&t.x+textWidth(t.text,t.font,t.size)<=W-M+0.5,'inside the margins: '+t.text);
  assert.ok(!texts.some(t=>/verified by Yoma/i.test(t.text)));
  assert.ok(!pages[0].items.some(i=>i.kind==='rect'),'no QR block without a verify');
});
test('a long CV breaks across pages with the name and the page count on page 2 and no orphaned entry heading',()=>{
  const cv=buildCv(longState(sampleState()),copy),{pages,total}=layoutCv(cv,copy);
  assert.ok(total>=2&&pages.length===total,'at least two pages');
  const p2=pages[1].items.filter(i=>i.kind==='text');
  assert.ok(p2.some(t=>t.text===cv.name&&t.size===9)&&p2.some(t=>t.text==='Page 2 of '+total),'the header on page 2');
  assert.ok(pages[0].items.filter(i=>i.kind==='text').some(t=>t.text==='Page 1 of '+total),'the footer on page 1');
  assert.ok(!pages[0].items.filter(i=>i.kind==='text').some(t=>t.text==='Page 2 of '+total));
  for(const page of pages){
    for(const i of page.items)if(i.kind==='text')assert.ok(i.y>=M/2-1&&i.y<=H-M/2+10,'on the page: '+i.text);
    const ts=page.items.filter(i=>i.kind==='text'&&i.font==='B'&&i.size===11);
    for(const h of ts)assert.ok(page.items.some(i=>i.kind==='text'&&i.text==='•'&&i.y<h.y),'heading has a bullet on its page: '+h.text);
  }
  const s=cvToPdf(cv,copy).toString('latin1');
  assert.match(s,new RegExp('/Count '+total+' >>'));
  assert.equal([...s.matchAll(/\/Type \/Page /g)].length,total,'one page object per page');
  const {offsets}=parseXref(s);for(const [n,off] of offsets)assert.ok(s.startsWith(n+' 0 obj',off));
});
test('WinAnsi: accents print, emoji vanish, typographic marks are mapped',()=>{
  assert.equal(winAnsi('Zoë – “quotes” … • x'),'Zoë \u0096 \u0093quotes\u0094 \u0085 \u0095 x');
  assert.equal(winAnsi('💡 Financial Literacy for Gig Workers 💰'),'Financial Literacy for Gig Workers');
  assert.equal(winAnsi('a b — ‘c’ €'),'a b \u0097 \u0091c\u0092 \u0080');
  assert.equal(winAnsi('Thandĩ Mokoena\'s CV'),'Thandi Mokoena\'s CV','a Latin letter with a mark WinAnsi lacks prints as its base letter, the apostrophe stays');
  assert.equal(winAnsi('Adẹbọla Ṣẹgun Nwaọha Ṅkem ụmụ ịjọ'),'Adebola Segun Nwaoha Nkem umu ijo','Yoruba and Igbo dotted letters keep their base letter');
  assert.equal(printable('Adẹbọla Ṣẹgun'),'Adebola Segun','the layout text is folded the same way');
  assert.ok(Math.abs(textWidth('Adẹbọla','B',20)-textWidth('Adebola','B',20))<1e-9,'a folded letter measures as its base letter');
  assert.equal(winAnsi('Zoë Ñandú Łódź'),'Zoë Ñandú ódz','letters WinAnsi holds are kept as they are; a stroke has no mark to remove, so that letter is still dropped');
  assert.equal(winAnsi('Адам 李明 e\u0301 x'),'é x','other scripts are still dropped; a combining mark joins its base letter');
  assert.equal(winAnsi('one\ntwo\tthree'),'one two three');
  const cv={...buildCv(sampleState(),copy),name:'Zoë Dlamini',learning:['💡 Financial Literacy for Gig Workers. Credential issued by UNICEF Kenya, January 2026.']};
  const s=cvToPdf(cv,copy).toString('latin1');
  assert.ok(s.includes('(Zoë Dlamini)')||s.includes('Zo\\353 Dlamini'));assert.ok(!s.includes('\u{1F4A1}'));
  const texts=pdfStrings(s);
  assert.ok(texts.includes('Zoë Dlamini')&&texts.some(t=>t.startsWith('Financial Literacy for Gig Workers.')));
  assert.ok(!/[^\x00-\xff]/.test(s),'the file holds bytes only');
  assert.match(s,/\/Title \(Zo\\353 Dlamini CV\)/);
  const {offsets}=parseXref(s);for(const [n,off] of offsets)assert.ok(s.startsWith(n+' 0 obj',off));
  const tricky={...cv,name:'A (B) C\\D'};
  assert.ok(pdfStrings(cvToPdf(tricky,copy).toString('latin1')).includes('A (B) C\\D'),'parentheses and backslashes are escaped');
});
test('a long name and a long contact line wrap, stay centred and stay inside the margins',()=>{
  const name='Nomathemba Sibongile Nokuthula Mabaso-Van der Westhuizen Dlamini',email='a.very.long.email.address.for.testing@example-organisation.org';
  const town='Khayelitsha, Cape Town, Western Cape';
  const cv={...buildCv(sampleState(),copy),name,contact:{phone:'+27 73 555 0147',email,town}};
  assert.ok(textWidth(name,'B',20)>W-2*M&&textWidth(['+27 73 555 0147',email,town].join(' · '),'R',10)>W-2*M,'both overflow one line');
  const {pages}=layoutCv(cv,copy);
  const texts=pages.flatMap(p=>p.items.filter(i=>i.kind==='text'));
  for(const t of texts)assert.ok(t.x>=M-0.01&&t.x+textWidth(t.text,t.font,t.size)<=W-M+0.5,'inside the margins: '+t.text);
  const nameLines=texts.filter(t=>t.font==='B'&&t.size===20);
  assert.ok(nameLines.length>=2,'the name wraps');assert.equal(nameLines.map(t=>t.text).join(' '),name);
  for(const t of nameLines)assert.ok(Math.abs((t.x+textWidth(t.text,'B',20)/2)-W/2)<1,'name line centred: '+t.text);
  const rule=pages[0].items.find(i=>i.kind==='rule'&&i.width===0.75);
  assert.ok(rule.y1<nameLines[nameLines.length-1].y,'the rule sits under the last name line');
  const small=texts.filter(t=>t.size===10&&t.gray>0&&t.y<rule.y1&&t.y>rule.y1-80);
  assert.ok(small.length>=2,'the contact line wraps');assert.equal(small.map(t=>t.text).join(' '),['+27 73 555 0147',email,town].join(' · '));
  for(const t of small)assert.ok(Math.abs((t.x+textWidth(t.text,'R',10)/2)-W/2)<1,'contact line centred: '+t.text);
  const profile=texts.find(t=>cv.profile.startsWith(t.text)&&t.size===11);
  assert.ok(profile.y<small[small.length-1].y-10,'the profile follows the whole block');
  // The page-2 header keeps a long name clear of the page label.
  const long=buildCv(longState(sampleState()),copy);long.name=name+' '+name;
  const p2=layoutCv(long,copy).pages[1].items.filter(i=>i.kind==='text'&&i.y>H-M);
  const head=p2.find(t=>t.x===M),label=p2.find(t=>/^Page 2 of/.test(t.text));
  assert.ok(head&&head.x+textWidth(head.text,'R',9)<label.x,'the header name ends before the page label');
});
test('the QR block draws one rectangle per SVG rect and prints the code and the URL',()=>{
  const cv=buildCv(sampleState(),copy);
  cv.verify={url:'https://example.test/cv-check/ABCD',code:'ABCD',qrSvg:QR,expiresAt:''};
  const {pages}=layoutCv(cv,copy);
  const items=pages.flatMap(p=>p.items),rects=items.filter(i=>i.kind==='rect');
  assert.equal(rects.length,3);
  const side=32/25.4*72,scale=side/25;
  assert.ok(Math.abs(rects[0].w-7*scale)<0.05&&Math.abs(rects[0].h-scale)<0.05,'a 7 by 1 module run at the QR scale');
  assert.ok(rects.every(r=>r.x>=M&&r.x+r.w<=M+side+0.01),'the QR sits at the left margin, 32 mm wide');
  assert.ok(Math.abs(rects[0].y-rects[2].y-scale)<0.05,'the second row sits one module lower');
  const texts=items.filter(i=>i.kind==='text');
  assert.ok(texts.some(t=>t.text==='Check code ABCD'));
  assert.ok(texts.some(t=>t.text===copy.verifyScan));
  assert.ok(texts.some(t=>t.text==='https://example.test/cv-check/ABCD'&&t.x>M+side));
  const sample=texts.find(t=>t.text===copy.cvSampleFooter),code=texts.find(t=>t.text==='Check code ABCD');
  assert.ok(code.y<sample.y,'the QR block follows the sample line');
  const s=cvToPdf(cv,copy).toString('latin1');
  assert.equal([...s.matchAll(/ re f/g)].length,3);
});
test('POST /api/cv/pdf answers a PDF, forces the sample line, keeps a valid verify and drops a forged one',async()=>{
  const {base}=await bootVouch({yoma:skillYoma()});
  const cv={...buildCv(sampleState(),copy),sample:false,verify:{url:'https://example.test/cv-check/ABCD',code:'ABCD',qrSvg:QR,expiresAt:'2026-12-31T00:00:00Z'}};
  const res=await raw(base,'/api/cv/pdf',{cv});
  assert.equal(res.status,200);
  assert.equal(res.headers.get('content-type'),'application/pdf');
  assert.equal(res.headers.get('content-disposition'),'attachment; filename="cv.pdf"');
  assert.equal(res.headers.get('cache-control'),'no-store');
  const s=Buffer.from(await res.arrayBuffer()).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'));assert.equal(+res.headers.get('content-length'),s.length);
  const texts=pdfStrings(s);
  assert.ok(texts.includes('Thandi Mokoena')&&texts.includes('Sample account: fictional, for demonstration')&&texts.includes('Check code ABCD'));
  assert.ok(s.includes(' re f'),'the QR rectangles');
  const forged=[{...cv.verify,url:'javascript:alert(1)'},{...cv.verify,url:'ftp://example.test/x'},{...cv.verify,qrSvg:QR.replace('<path','<script>alert(1)</script><path')},
    {...cv.verify,qrSvg:QR.replace('fill="#000000"','fill="#000000" onclick="x()"')},{...cv.verify,qrSvg:QR.replace('M0 0h7v1h-7z','M0 0h7v1h-7z'.repeat(2500))},'nope',{url:'https://example.test/x'}];
  for(const verify of forged){
    const r=await raw(base,'/api/cv/pdf',{cv:{...cv,verify}});assert.equal(r.status,200);
    const t=pdfStrings(Buffer.from(await r.arrayBuffer()).toString('latin1'));
    assert.ok(!t.some(x=>x.startsWith('Check code')),'forged verify dropped: '+JSON.stringify(verify).slice(0,60));
  }
  // An svg the page pattern lets through but that holds no viewBox or path runs prints the code with no squares: the
  // SVG is never rendered, only its path is read.
  const odd=await raw(base,'/api/cv/pdf',{cv:{...cv,verify:{...cv.verify,qrSvg:'<svg xmlns="http://www.w3.org/2000/svg" onload="x()"><rect width="1" height="1"/><path d="M0 0h1v1h-1z" fill="#000000"/></svg>'}}});
  const oddS=Buffer.from(await odd.arrayBuffer()).toString('latin1');
  assert.ok(pdfStrings(oddS).includes('Check code ABCD')&&!oddS.includes(' re f')&&!oddS.includes('onload'));
  for(const bad of [null,'x',{name:5},{experience:[{bullets:'x'}]}]){
    const r=await raw(base,'/api/cv/pdf',{cv:bad});
    assert.equal(r.status,400);assert.deepEqual((await r.json()).error.fields,['cv']);
  }
  assert.equal((await fetch(base+'/api/cv/pdf')).status,405);
});
test('Step 4 offers the PDF from the catalogue, the print button is gone, and the help line names both files',()=>{
  const s=read('app.js');
  assert.equal(copy.downloadPdf,'Download PDF');
  assert.ok(s.includes('${E(copy.downloadPdf)}')&&s.includes("'/api/cv/pdf'")&&s.includes('data-action="download-pdf"')&&!s.includes('Download PDF'));
  assert.ok(!s.includes('window.print(')&&!s.includes('copy.printCv')&&!s.includes("action==='print'"),'the print button and window.print are gone');
  assert.ok(/@media print\{/.test(read('styles.css')),'the print rules stay for the browser menu');
  assert.ok(/state\.offline\?'':`<button[^`]*download-pdf/.test(s),'no PDF button offline');
  assert.ok(/<button class="primary" data-action="download-pdf"/.test(s),'PDF is the primary export');
  const row=s.slice(s.indexOf('class="export-actions"'),s.indexOf('</div>',s.indexOf('class="export-actions"')));
  const at=k=>row.indexOf(k);
  assert.ok(at('edit-cv')<at('try-another')&&at('try-another')<at('download-pdf')&&at('download-pdf')<at('download-docx')&&at('download-docx')<at('download-text')&&at('download-text')<at('download-record-html'),'Edit CV, Try another version, PDF, Word, text, the records');
  const start=s.indexOf('async function downloadPdf');assert.ok(start>=0,'downloadPdf exists');
  assert.ok(/optional:\{photo:'',dateOfBirth:'',idNumber:'',stateOfOrigin:''\}/.test(s.slice(start)),'the four optional fields are blanked before the POST');
  assert.ok(s.slice(start,start+600).includes('YoCV-CV.pdf')&&s.slice(start,start+600).includes("'application/pdf'"));
  assert.ok(s.includes('copy.downloadHelp')&&!s.includes('copy.downloadDocxHelp'));
  assert.equal(copy.downloadHelp,'The PDF and the Word file are made by the YoCV server from what is on this page, without the photo and the optional details.');
  assert.equal(copy.pdfPage,'Page {n} of {total}');
  assert.equal(copy.printCv,'Print or save as PDF','kept in the catalogue until the docs stop naming it');
});
