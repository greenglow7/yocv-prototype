'use strict';
// Tips for online applications (asked for by the GenU team on the final deliverables call): fixed text on Step 4 about
// employers' automated CV screening. It lives in the copy catalogue, renders as a card between the exports block and
// the QR card, and never reaches the paper or an export.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const copy=require('../cv-copy.js').en;

const TIPS=[
  'Upload the Word file or paste the text file when a form asks for your CV. Screening software reads text; it cannot read a photo or a scan.',
  'Use the job title from the listing as your target role, spelled the way the listing spells it.',
  'Keep the skill names as Yoma lists them. Screening software matches skills by name.',
  'Keep the layout as it is: one column, plain headings, no photo and no tables.',
  'Rename the file to your name and the role before you upload it.',
  'Give the form the same facts as the CV: the same dates, the same numbers, the same role.'
];
test('the tips copy keys hold the agreed text, verbatim',()=>{
  assert.equal(copy.tipsHeading,'Tips for online applications');
  assert.equal(copy.tipsIntro,'Some employers run CVs through screening software before a person reads them. These habits help a CV get through. They are general advice: nothing here was tested against any employer\'s software.');
  assert.ok(copy.tipsIntro.includes('nothing here was tested against any employer\'s software'),'the honesty sentence stays');
  assert.deepEqual(copy.tipsList,TIPS);
  const text=[copy.tipsHeading,copy.tipsIntro,...copy.tipsList].join('\n');
  assert.ok(!/—|!/.test(text),'no em dash and no exclamation mark');
  assert.ok(!/verified by Yoma/i.test(text));
});
test('Step 4 renders the tips card after the exports block and before the QR card, in every mode',()=>{
  const s=read('app.js');
  const i=s.indexOf('function cvStep(');assert.ok(i>=0);
  const body=s.slice(i,s.indexOf('\n}\n',i));
  assert.ok(body.includes('tipsHTML()'),'cvStep renders the card');
  assert.ok(body.indexOf('copy.downloadHelp')<body.indexOf('tipsHTML()')&&body.indexOf('tipsHTML()')<body.indexOf('verifyHTML()'),'between the exports block and the QR card');
  const j=s.indexOf('function tipsHTML(');assert.ok(j>=0,'tipsHTML exists');
  const fn=s.slice(j,s.indexOf('\n}\n',j));
  assert.ok(!fn.includes('state.offline'),'the card shows offline too');
  for(const k of ['copy.tipsHeading','copy.tipsIntro','copy.tipsList'])assert.ok(fn.includes(k),k);
  assert.ok(/<section class="claim-card[^"]*print-hide"[^>]*aria-labelledby="tips-title"><h2 id="tips-title">/.test(fn),'same card and heading level as the QR card, hidden in print');
  assert.ok(/<ul[^>]*>\$\{copy\.tipsList\.map\(/.test(fn),'the six tips are one list');
});
test('the tips are not on the CV paper and not in any export',()=>{
  for(const f of ['core.js','server/cv/pdf.js','server/cv/docx.js'])for(const k of ['tipsList','tipsHeading','tipsIntro'])assert.ok(!read(f).includes(k),f+' names '+k);
  // The real exports from the sample state: the paper, the text download, the evidence record, the Word file's
  // document part and the PDF's content streams. The first 40 characters of each tip carry no character that HTML, XML
  // or PDF escaping would change, and fit on one wrapped PDF line, so a copied sentence would show up here.
  const core=require('../core.js');
  const {sampleState}=require('./helpers/cv-state.cjs');
  const {cvToDocx}=require('../server/cv/docx.js');
  const {cvToPdf}=require('../server/cv/pdf.js');
  const state=sampleState(),cv=core.buildCv(state,copy);
  const pdf=cvToPdf(cv,copy).toString('latin1');
  const pdfText=[...pdf.matchAll(/\(((?:[^()\\]|\\[\s\S])*)\)\s*Tj/g)].map(m=>m[1].replace(/\\([0-7]{1,3}|[\s\S])/g,(x,c)=>/^[0-7]/.test(c)?String.fromCharCode(parseInt(c,8)):c)).join('\n');
  const outputs={
    text:core.buildCvText(cv,copy),
    paper:core.renderCvHtml(cv,copy),
    record:core.renderRecordHtml(core.buildCvRecord(state,copy),copy),
    docx:cvToDocx(cv,copy).toString('utf8'),
    pdf:pdfText
  };
  assert.ok(outputs.text.includes(cv.name)&&outputs.paper.includes(cv.name)&&outputs.docx.includes(cv.name)&&outputs.pdf.includes(cv.name),'the exports rendered');
  for(const [name,out] of Object.entries(outputs))for(const t of [copy.tipsHeading,copy.tipsIntro,...copy.tipsList]){
    const head=t.slice(0,40);
    assert.ok(!out.includes(t)&&!out.includes(core.escapeHTML(t))&&!out.includes(head),name+' carries a tip: '+head);
  }
});
