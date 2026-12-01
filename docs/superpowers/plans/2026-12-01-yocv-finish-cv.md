# YoCV finish-the-CV Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Long answers still make one or two checked bullets; the final screen gets Edit CV and Try another version; Download PDF replaces the browser print, and every export prints the saved edits.

**Architecture:** `core.js` gains `templateBullets` (the clause-trimming template) and `applyCvEdits` (a pure state transform for the final-screen form), both reused by the browser and the server. The server gains `POST /api/cv/rewrite` (one proposal per current line, provider or template variants, every line checked) and `POST /api/cv/pdf` backed by a hand-written PDF 1.4 writer in `server/cv/pdf.js`. `app.js` renders the edit form, the rewrite dialog and the new export buttons. Nothing changes in the checks.

**Tech Stack:** Buildless HTML, CSS and vanilla JavaScript; Node 20 built-ins; `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-01-yocv-finish-cv-design.md`

## Global Constraints

- Node 20 built-ins only; no npm packages; no fonts or images added to the repo.
- The checks (`checkCvText` in core.js, `checkBullet`, `checkBullets`, `checkProfile` in server/cv/validate.js) are not changed and every new line passes through them.
- Bullets are 40 to 180 code points; a hedge (`about`, `at least`) always stays in front of its number; the date range is never repeated in a bullet when it prints on the entry heading.
- Honesty strings unchanged: `Sample account: fictional, for demonstration`, `Not operated by Yoma or UNICEF`, the mode labels; never `verified by Yoma`.
- The PDF and Word requests carry the CV with `optional` blanked (`photo`, `dateOfBirth`, `idNumber`, `stateOfOrigin` all `''`); the server forces `sample:true` unless the account source is a token.
- PDF: A4 595 by 842 pt, margins 51 pt, Helvetica / Helvetica-Bold / Helvetica-Oblique in WinAnsiEncoding, uncompressed content streams, `%PDF-1.4` header, a correct xref, `%%EOF` last; characters outside WinAnsi dropped with their surrounding spaces collapsed; `–`, `—`, `‘ ’ “ ”`, `•`, `…`, non-breaking space mapped to WinAnsi codes.
- `window.print(` does not appear in app.js; the `@media print` block in styles.css stays.
- The shell rules from the 2026-11-22 spec hold for every new control: tokens only, 14 px floor, no glyphs outside SVG, pills and cards, one h1.
- Commits `feat(yocv): …` per task; nothing from `.env`, `reports/`, `research_notes/`, `data/cards/`.

## Review Focus

1. A description whose first clause is itself over 180 characters: no bullet, `noLineReason:'length'`, the card names the entry, and nothing throws. Test in Task 1.
2. A number with a hedge that the clause trim would separate from its number: the number part is dropped whole, never the hedge alone. Test in Task 1.
3. Edit CV Save with one bullet refused and one accepted: nothing is applied, the refused one shows its reason, the accepted one keeps its typed text in the form. Test in Task 2.
4. Accepting a rewrite for a line that was itself an edit: the edited text is left out, the new line is accepted, and the record shows both. Test in Task 3.
5. A PDF for a CV whose name holds an accented letter and a learning title that starts with an emoji: the letter prints, the emoji is gone, the xref still points at every object. Test in Task 4.

---

### Task 1: `templateBullets` and the no-line message

**Files:**
- Modify: `core.js`, `server/cv/draft.js`, `server/providers/local.js`, `cv-copy.js`, `app.js` (the review card)
- Test: `tests/cv-sentence.test.cjs`, `tests/cv-routes.test.cjs` (one case), `tests/cv-app.test.cjs`

**Interfaces:**
- Produces: `templateBullets(fields, rules, {nowIso, maxLen=180, want=2}) -> Array<{text, highlight, sourceFields}>` (length 0 to 2); `templateBullet(...)` returns `templateBullets(...)[0] ?? null`. Each draft in `offlineReview` and `draftEntry` gains `noLineReason: null | 'length' | 'checks'`. Copy keys `needsDetailFor`, `needsDetailChecks`, `goToEntry`.

- [ ] **Step 1: Write the failing tests** in `tests/cv-sentence.test.cjs` (fixtures: `const WHAT='I braided hair for a diverse range of clients, using a variety of tools and techniques tailored to different hair types and textures.'`, `const base={title:'Braiding at home',what:WHAT,forWhom:'customers',frequency:'a few times a week',outcome:'',months:{start:'2025-09',end:'2026-10'},number:{value:10,unit:'customers a week',hedge:'about'}}`, `NOW='2026-12-01T00:00:00Z'`):

```js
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
```
  Keep the existing test "a sentence that cannot fit 180 is never shown" passing (its input must still give none; adjust its input to a single over-long clause if it relied on a droppable span). In `tests/cv-routes.test.cjs`, in the review test that posts Thandi's entry, assert each returned entry has `noLineReason` of `null`, `'length'` or `'checks'`, and that an entry whose only refusal is `invented_name` (post an entry whose `what` names a place not in the answers through a model stub if one exists; else skip this subcase and say so) reports `'checks'`. In `tests/cv-app.test.cjs` add: app.js contains `copy.needsDetailFor`, `copy.needsDetailChecks`, `copy.goToEntry`, `data-goto-entry=`, and not `copy.needsDetail}`.

- [ ] **Step 2: Run them to see them fail.** `node --test tests/cv-sentence.test.cjs tests/cv-app.test.cjs`.

- [ ] **Step 3: Implement `templateBullets` in core.js.** Keep today's head, span, number and outcome building. Variants in order: `[freq,outcome,span,clauses=all]`, `[freq,'',span,all]`, `['','',span,all]`, `['','','',all]`, then `['','','',k]` for `k` from the clause count down to 1 with the number part, then `['','','',1]` without the number part. Clauses: split the cleaned description on `; `, `, ` and ` and ` (a comma or `and` inside a number such as `1,500` or between two digits does not split); rejoin kept clauses with their original separators; a kept run never ends in a dangling `and` or comma. The second bullet: the unused clauses joined, run through the same opener logic as the head (verb detection on its first word, else the chip opener or `Worked on`), plus `; outcome` when the outcome was unused and fits; returned only when 40 to 180 code points and `checkCvText` passes with the entry's fields. `templateBullet` returns the first. In `offlineReview`, use `templateBullets`, keep each that passes, set `noLineReason` as the spec says (`'length'` when the entry has no proposal and every refusal reason is `length` or the template gave nothing, else `'checks'`). In `draft.js`, the fallback uses `templateBullets` and slices to `MAX_BULLETS`; each draft gains `noLineReason`. In `local.js`, `cvBullets` returns every template bullet. Copy: the three keys from the spec. In `app.js` `entryReviewHTML`, replace the `needsDetail` notice with the matching message and `<button class="secondary small" data-goto-entry="${d.index}">`, handled in the click listener by `ui.entry=index; ui.screen=0; go(1)`.

- [ ] **Step 4: Run the suite.** `npm test`: fail 0.

- [ ] **Step 5: Commit.** `feat(yocv): templateBullets trims long answers into one or two lines; the no-line card names the entry`.

### Task 2: Edit CV on the final screen

**Files:**
- Modify: `core.js` (`applyCvEdits`), `app.js`, `cv-copy.js`, `styles.css` (the form inside the paper card)
- Test: `tests/cv-paper.test.cjs`, `tests/cv-app.test.cjs`

**Interfaces:**
- Produces: `applyCvEdits(state, edits) -> {state, error}` where `edits = {contact:{name,phone,email,town}, education, optional:{dateOfBirth,idNumber,stateOfOrigin}, profile: string|undefined, bullets: {[key]: string|null}}` (`null` leaves the line out, a string edits it, an unchanged string keeps the decision); `error` is `'keep_one_line'` when the result would have no bullet, with the state unchanged. The page checks texts before calling it. Copy keys `editCv`, `editCvLead`, `editCvFixed`, `saveCv`, `cancelEdit`, `editApplied`, `keepOneLine`, `leaveOutLine`.

- [ ] **Step 1: Write the failing tests** in `tests/cv-paper.test.cjs` with `sampleState()` from `tests/helpers/cv-state.cjs`:

```js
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
test('applyCvEdits leaves a line out and refuses to leave the CV empty',()=>{
  const s0=sampleState(),keys=Object.keys(s0.decisions).filter(k=>/^\d+:\d+$/.test(k)&&s0.decisions[k].decision!=='left_out');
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
```
  In `tests/cv-app.test.cjs`: app.js contains `copy.editCv`, `copy.saveCv`, `copy.cancelEdit`, `copy.keepOneLine`, `applyCvEdits(`, `data-action="edit-cv"`, `data-action="save-cv"`, `data-action="cancel-cv"`, an edit path that calls `checkText({kind:'bullet'` and `checkText({kind:'profile'`; and the final-screen save path does not call `refreshProfile(` (assert the text between `async function saveCv` and the next `\nasync function` or `\nfunction` has no `refreshProfile`).

- [ ] **Step 2: Run them to see them fail.**

- [ ] **Step 3: Implement.** `applyCvEdits` in core.js as specified, exported. In app.js: `ui.cvEdit = null | {contact, education, optional, profile, bullets:{key:text}, leftOut:Set, errors:{key:message}}`; `cvStep()` renders `editCvHTML()` instead of the paper when `ui.cvEdit` is set: the contact fields (`id="ce-name"` and so on), education, the optional disclosure, the profile textarea, per entry a read-only heading `title · place · months` with the note `copy.editCvFixed`, per printed bullet a textarea and a `Leave out` checkbox, inline error under a refused field, then `Save` (primary) and `Cancel`. Buttons under the paper: `Edit CV` (secondary) first in the export row. `saveCv()`: for each changed bullet text run `checkText({kind:'bullet',entryIndex,text})`, for a changed profile `checkText({kind:'profile',text,months:state.profile?.months??null,skillNames:acceptedSkillNames()})`; on any refusal set `ui.cvEdit.errors` and re-render; else `applyCvEdits`; on `keep_one_line` show `copy.keepOneLine`; on success set state, clear `ui.cvEdit`, `notify(copy.editApplied)`, re-render and focus the `Edit CV` button. No call to `refreshProfile` from this path. The dialogs' Escape handling is unchanged.

- [ ] **Step 4: Run the suite.** `npm test`: fail 0.

- [ ] **Step 5: Commit.** `feat(yocv): Edit CV on the final screen with the same checks and a Cancel that restores`.

### Task 3: Try another version

**Files:**
- Create: `tests/cv-rewrite.test.cjs`
- Modify: `server/cv/routes.js`, `server/cv/draft.js` (or a new `server/cv/rewrite.js`), `server/providers/schema.js`, `server/providers/openai-compatible.js` (shared `createChatProvider`), `server/providers/anthropic.js`, `server/providers/local.js`, `core.js` (record `rewrites`, `acceptRewrite`), `app.js`, `index.html` (`<dialog id="rewrite-dialog">`), `cv-copy.js`, `styles.css`
- Test: `tests/cv-rewrite.test.cjs`, `tests/cv-paper.test.cjs`, `tests/cv-app.test.cjs`, `tests/providers.test.cjs` or `tests/anthropic.test.cjs` (one case each)

**Interfaces:**
- Produces: provider method `rewriteBullet({role, entry, current, instruction, nowIso}, {signal}) -> {text, usedNumbers, sourceFields, sourceQuote}` on every provider (the local one from template variants); `rewriteLines({role, entries, lines, instruction, provider, known, now}) -> {proposals, refused, generation}` in `server/cv/rewrite.js`; `POST /api/cv/rewrite` as in spec section 6; `acceptRewrite(state, key, proposal, instruction) -> state` in core.js, which appends the proposal to the entry's `proposals` with `origin`, `rewriteOf:key` and `instruction`, marks `key` `left_out` and the new key `accepted`, and pushes `{kind, skill, provider, model, atIso}` to `state.generation.rewrites`; `buildCvRecord` prints `rewrites` and each proposal's `rewriteOf`. Copy keys from spec section 8 for the dialog and the two new reasons.

- [ ] **Step 1: Write the failing tests.** `tests/cv-rewrite.test.cjs`, booting the server as `tests/cv-routes.test.cjs` does (sample mode, local provider), with Thandi's session from `POST /api/cv/record` and a review posted first:

```js
test('shorter: one proposal per current line, each checked, the number and hedge kept',async()=>{
  const lines=currentLines(review); // [{key:'0:0',entryIndex:0,text}]
  const r=await postJson(base+'/api/cv/rewrite',{sessionId,instruction:{kind:'shorter'},lines});
  assert.equal(r.status,200);
  assert.equal(r.body.proposals.length+r.body.refused.length,lines.length);
  for(const p of r.body.proposals){assert.ok([...p.text].length<=120&&[...p.text].length>=40);assert.equal(p.origin,'template');assert.ok(p.checks.includes('quote'));}
  assert.ok(r.body.proposals.some(p=>/about 40/.test(p.text)));
  assert.equal(r.body.generation.mode,'sample');
});
test('skill: the clause naming the skill comes first; a skill the answers never mention is refused',async()=>{
  const ok=await postJson(base+'/api/cv/rewrite',{sessionId,instruction:{kind:'skill',skill:'Customer Service'},lines});
  assert.equal(ok.status,200);
  const bad=await postJson(base+'/api/cv/rewrite',{sessionId,instruction:{kind:'skill',skill:'Welding'},lines});
  assert.ok(bad.body.refused.some(x=>x.reason==='skill_not_in_answer'));
});
test('custom needs a model in sample mode, and the instruction is masked and never a source',async()=>{
  const r=await postJson(base+'/api/cv/rewrite',{sessionId,instruction:{kind:'custom',text:'Say I served 500 clients for Nomsa on 0735550147'},lines});
  assert.equal(r.status,200);
  assert.ok(r.body.refused.every(x=>x.reason==='instruction_needs_model'));
  assert.ok(!JSON.stringify(r.body).includes('500')&&!JSON.stringify(r.body).includes('0735550147'));
});
test('a bad body, an unknown kind, a missing key and an ended session are refused',async()=>{...400 invalid_input for kind:'longer', for lines not an array, for a key not in the review; 410 for a made-up sessionId...});
test('rewriteLines with a model provider stub: a line that invents a number is refused and the template variant is proposed instead',async()=>{
  const provider={name:'stub',model:'stub-1',cvBullets:async()=>({bullets:[],skills:[]}),rewriteBullet:async()=>({text:'Braided hair for 500 clients every week.',usedNumbers:['500'],sourceFields:['what'],sourceQuote:'I braid hair at home'})};
  const out=await rewriteLines({role:'Hairdresser',entries:[thandiEntry],lines:[{key:'0:0',entryIndex:0,text:'Braided hair at home for women in my street.'}],instruction:{kind:'shorter'},provider,now:()=>Date.parse(NOW)});
  assert.ok(out.refused.some(x=>x.reason==='invented_number'));
  assert.equal(out.proposals.length,1);assert.equal(out.proposals[0].origin,'template');
});
```
  In `tests/cv-paper.test.cjs`: `acceptRewrite` on `sampleState()` for an accepted key, then for an edited key (Review Focus 4): the old key is `left_out`, the new key `accepted`, `buildCv` prints the new text and not the old, `buildCvRecord` lists both proposals with `rewriteOf` on the new one and `rewrites` with the instruction kind. In the provider tests: `rewriteBullet` on the OpenAI-compatible and Anthropic adapters sends the current line and the instruction text in the user message and the same schema shape with one bullet. In `tests/cv-app.test.cjs`: app.js has `copy.tryAnother`, `copy.tryShorter`, `copy.trySkill`, `copy.tryCustom`, `'/api/cv/rewrite'`, `acceptRewrite(`, `data-action="try-another"`, `data-accept-rewrite=`, `copy.tryAcceptAll`, `copy.tryDismiss`; index.html has `<dialog id="rewrite-dialog"`.

- [ ] **Step 2: Run them to see them fail.**

- [ ] **Step 3: Implement.** `server/cv/rewrite.js`: validate `lines` against the session's review (every `key` must exist in `s.review.entries[i].proposals[j]` where `i===entryIndex`; the server keeps the review in the session already or stores `s.lastReview` in `review()` for this purpose), mask the entry fields and the custom text with `core.maskNames` (`known` from the session as `review()` uses), per line call `provider.rewriteBullet` when the provider is not local and the kind is not refused up front, restore names, run `checkBullets` with the entry's fields; on a refused or missing model line fall back to the template variant; refusals carry the model text and reason. Template variants: `shorter` = `templateBullets(fields, RULES, {nowIso, maxLen:120})` with the outcome removed from the fields first, variant index = `j` from the key; `skill` = split the description into clauses as Task 1 does, find the first clause that contains a word of the skill name (case-insensitive, whole word), move it first, rebuild through `templateBullets` with the reordered description; no clause found → the shorter variant plus a `{key, text:'', reason:'skill_not_in_answer'}` refusal; `custom` without a model → `instruction_needs_model`. `generation` as the review's, with `kind` and `skill`. Route `POST /api/cv/rewrite` in routes.js with `withSession`, `withSlot`, the 400s above, the response shape. Providers: `rewriteBullet` built on `complete()` with `buildRewriteMessages` from schema.js (the CV system prompt plus the two extra sentences, the masked entry, the current line and the instruction) and `buildCvSchema([])`; local provider's `rewriteBullet` returns the template variant. core.js: `acceptRewrite`, `rewrites` in the record (a line per rewrite with its kind, skill, provider, model and time) and `rewriteOf` printed after the origin. app.js: the `Try another version` button in the export row; the dialog with the three choices, the skill select from accepted skills, the custom field, `Show me`; on Generate build `lines` from `buildCv` keys (keep a key list beside the printed bullets), post with the 30 s deadline, render the two-column proposal with per-line Accept, `Accept all`, `Dismiss`, the refused list with reasons; Accept calls `acceptRewrite` and re-renders the paper behind the dialog; offline, only Shorter is offered and built from `templateBullets` in the browser. Copy keys as in spec section 8.

- [ ] **Step 4: Run the suite.** `npm test`: fail 0.

- [ ] **Step 5: Commit.** `feat(yocv): Try another version, one checked proposal per line from the model or the template`.

### Task 4: Download PDF

**Files:**
- Create: `server/cv/pdf.js`, `tests/cv-pdf.test.cjs`
- Modify: `server/cv/routes.js` (`validateCv` option, the route), `app.js`, `cv-copy.js`, `tests/cv-app.test.cjs`, `tests/cv-docx.test.cjs` (the help-line assertion)

**Interfaces:**
- Produces: `layoutCv(cv, copy, opts?) -> {pages:[{items:[...]}], total}` where an item is `{kind:'text', x, y, size, font:'R'|'B'|'I', text, gray?}`, `{kind:'rule', x1, y1, x2, y2, width}` or `{kind:'rect', x, y, w, h}`; `cvToPdf(cv, copy) -> Buffer`; `winAnsi(text) -> string` (the mapped, filtered text); `textWidth(text, font, size) -> number`. `validateCv(cv, {verify:true})` keeps a valid `verify`; the route `POST /api/cv/pdf`. Copy `downloadPdf`, `downloadHelp`, `pdfPage`.

- [ ] **Step 1: Write the failing tests** in `tests/cv-pdf.test.cjs`, with a reader that parses the xref table and content streams (`BT … ET` blocks, `Tf`, `Td`, `Tj` with the PDF string escapes undone):

```js
test('the PDF is well-formed: header, objects at their xref offsets, trailer, EOF',()=>{
  const buf=cvToPdf(buildCv(sampleState(),copy),copy),s=buf.toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'));assert.ok(s.trimEnd().endsWith('%%EOF'));
  const {offsets}=parseXref(s);
  for(const [n,off] of offsets)assert.ok(s.startsWith(n+' 0 obj',off),'object '+n+' at its offset');
  assert.match(s,/\/Type \/Catalog/);assert.match(s,/\/BaseFont \/Helvetica-Bold/);assert.match(s,/\/Encoding \/WinAnsiEncoding/);
  assert.ok(!/\/Filter/.test(s),'content streams are uncompressed');
});
test('the layout follows the reference: centred name with a rule, right-aligned dates, bullets, sample line last',()=>{
  const cv=buildCv(sampleState(),copy),{pages}=layoutCv(cv,copy);
  const texts=pages[0].items.filter(i=>i.kind==='text');
  const name=texts.find(t=>t.text===cv.name);
  assert.equal(name.font,'B');assert.equal(name.size,20);
  assert.ok(Math.abs((name.x+textWidth(cv.name,'B',20)/2)-595/2)<1,'name centred');
  assert.ok(pages[0].items.some(i=>i.kind==='rule'&&i.y1<name.y&&i.y1>name.y-20),'rule under the name');
  const title=texts.find(t=>t.text===cv.experience[0].title),dates=texts.find(t=>t.text===cv.experience[0].months);
  assert.equal(title.y,dates.y,'date range on the title baseline');
  assert.ok(Math.abs(dates.x+textWidth(dates.text,'R',10)-(595-51))<1,'date range right-aligned to the margin');
  assert.ok(texts.some(t=>t.text==='•'),'bullets');
  const last=texts[texts.length-1];assert.ok(last.text===copy.cvSampleFooter||/^Page 1 of/.test(last.text));
  for(const t of texts)assert.ok(t.x>=51&&t.x+textWidth(t.text,t.font,t.size)<=595-51+0.5,'inside the margins: '+t.text);
});
test('a long CV breaks across pages with the name and the page count on page 2 and no orphaned entry heading',()=>{
  const st=sampleState();
  // three entries, each with two long accepted bullets, made from the sample state's review by the helper in this test file
  const cv=buildCv(longState(st),copy),{pages,total}=layoutCv(cv,copy);
  assert.ok(total>=2&&pages.length===total);
  const p2=pages[1].items.filter(i=>i.kind==='text');
  assert.ok(p2.some(t=>t.text===cv.name&&t.size===9)&&p2.some(t=>t.text==='Page 2 of '+total));
  assert.ok(pages[0].items.filter(i=>i.kind==='text').some(t=>t.text==='Page 1 of '+total));
  for(const page of pages){const ts=page.items.filter(i=>i.kind==='text'&&i.font==='B'&&i.size===11);for(const h of ts)assert.ok(page.items.some(i=>i.kind==='text'&&i.text==='•'&&i.y<h.y),'heading has a bullet on its page: '+h.text);}
});
test('WinAnsi: accents print, emoji vanish, typographic marks are mapped',()=>{
  assert.equal(winAnsi('Zoë – “quotes” … • x'),'Zoë \u0096 \u0093quotes\u0094 \u0085 \u0095 x');
  assert.equal(winAnsi('💡 Financial Literacy for Gig Workers 💰'),'Financial Literacy for Gig Workers');
  const cv={...buildCv(sampleState(),copy),name:'Zoë Dlamini',learning:['💡 Financial Literacy for Gig Workers. Credential issued by UNICEF Kenya, January 2026.']};
  const s=cvToPdf(cv,copy).toString('latin1');
  assert.ok(s.includes('(Zoë Dlamini)')||s.includes('Zo\\353 Dlamini'));assert.ok(!s.includes('\u{1F4A1}'));
  const {offsets}=parseXref(s);for(const [n,off] of offsets)assert.ok(s.startsWith(n+' 0 obj',off));
});
test('the QR block draws one rectangle per SVG rect and prints the code and the URL',()=>{
  const cv=buildCv(sampleState(),copy);
  cv.verify={url:'https://example.test/cv-check/ABCD',code:'ABCD',qrSvg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 25" shape-rendering="crispEdges"><rect width="25" height="25" fill="#ffffff"/><path d="M0 0h7v1h-7zM8 0h1v1h-1zM0 1h1v1h-1z" fill="#000000"/></svg>',expiresAt:''};
  const {pages}=layoutCv(cv,copy);
  assert.equal(pages.flatMap(p=>p.items).filter(i=>i.kind==='rect').length,3);
  assert.ok(pages.flatMap(p=>p.items).some(i=>i.kind==='text'&&i.text==='Check code ABCD'));
});
test('POST /api/cv/pdf answers a PDF, forces the sample line, keeps a valid verify and drops a forged one',async()=>{...status 200, content-type application/pdf, content-disposition attachment; filename="cv.pdf", body starts %PDF-1.4, holds the sample line; a verify with a non-http url or an svg with a <script> is dropped (no 'Check code' in the body); a bad body gives 400 invalid_input...});
```
  In `tests/cv-app.test.cjs`: app.js has no `window.print(`, has `'/api/cv/pdf'`, `copy.downloadPdf`, `data-action="download-pdf"`, blanks the four optional fields in `downloadPdf` as in `downloadDocx`, hides the PDF and Word buttons offline; `cv-copy.js` has `downloadHelp` naming both files. Update the `downloadDocxHelp` assertion in `tests/cv-docx.test.cjs` to `downloadHelp`.

- [ ] **Step 2: Run them to see them fail.**

- [ ] **Step 3: Implement `server/cv/pdf.js`.** Metric tables: the Helvetica and Helvetica-Bold advance widths for the WinAnsi code points (Oblique shares Helvetica's), typed in as arrays of 256 numbers; `textWidth` sums them times `size/1000`. `winAnsi`: map the typographic marks, keep code points that WinAnsi holds (0x20 to 0x7E, 0xA0 to 0xFF, and the 0x80 to 0x9F set), drop the rest and collapse doubled spaces and a leading or trailing space. `layoutCv`: a cursor from the top margin; blocks as spec section 7 lists, each block measured before placing; a block that does not fit moves to the next page; the entry heading and its first bullet, and a section heading and its first line, move together; wrapping by `textWidth` on spaces, long words broken by character; page header on pages 2 and up and the footer on every page added after the total is known. `cvToPdf`: objects for the catalog, the pages, each page (`/MediaBox [0 0 595 842]`, `/Resources` with the three fonts), each content stream (`BT /F1 11 Tf x y Td (text) Tj ET` with `(`, `)` and `\` escaped and bytes over 0x7E written as octal escapes; rules and rectangles as `x y w h re f` with gray set through `g`), the fonts, the info dictionary, then the xref with byte offsets and the trailer. In routes.js: `validateCv(cv,{verify})` keeps `{url, code, qrSvg, expiresAt}` when `url` is http(s) and `qrSvg` matches the regex `verifyFor` uses in core.js, else `verify:null`; the `pdf` handler mirrors `docx` with `application/pdf` and `filename="cv.pdf"`. In app.js: `downloadPdf()` as `downloadDocx()` with `YoCV-CV.pdf`; the export row becomes PDF (primary), Word, text, the two records, with `Edit CV` and `Try another version` before them; the print action and `copy.printCv` go from app.js; the help line uses `copy.downloadHelp`.

- [ ] **Step 4: Run the suite** and open the PDF: generate one from the running server with the page (or `curl` the route with a sample CV written by `buildCv(sampleState())`) and open it in the browser pane; note the result for the controller's log.

- [ ] **Step 5: Commit.** `feat(yocv): Download PDF from a hand-written writer; the print button goes`.

### Task 5: Documentation and the testing log

**Files:**
- Modify: `README.md`, `presentation/demo-script.md`, `docs/testing-log.md`

- [ ] **Step 1: README.** The YoCV row and the walkthrough step 4 say Download PDF, Edit CV and Try another version; a short paragraph on the PDF (hand-written writer, Helvetica, A4, what is left out and why, the browser's print menu still works); the real-versus-simulated table gains "Try another version | Model rewrite when a model is configured, template variants in sample mode, every line checked"; the "Print or save as PDF" mentions go.
- [ ] **Step 2: Demo script.** The 3:30 beat: Download PDF instead of Print; one sentence each for Edit CV and Try another version.
- [ ] **Step 3: Testing log.** A section "# Finish the CV, 2026-12-01" with rows for the suite, the braiding example with dates and the count, the 400-character description, Edit CV refused then accepted then Cancel, Try another version accepted and dismissed, the two-page PDF opened in the pane with no date or address, Word and text matching the edited paper, the offline paths. Rows the implementer cannot run are marked for the controller.
- [ ] **Step 4: Commit.** `docs(yocv): README, demo script and testing-log rows for the finished CV`.
