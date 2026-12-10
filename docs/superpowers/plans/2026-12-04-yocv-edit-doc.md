# YoCV edit-as-a-document Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Once the CV is generated, a double-click (or Edit CV) turns the paper into one editable document; Done keeps the typed version for the paper and every export; the yellow number highlight on suggested lines goes.

**Architecture:** Build on what exists, do not rebuild. The paper is still `renderCvHtml` in core.js; it gains data attributes so the page can read the edited document back. `buildCv` returns `state.manualCv` when the person has edited by hand. The old Edit CV form UI in app.js is removed; `applyCvEdits`, `acceptRewrite`, the PDF, Word and text writers, the record and the checks are untouched except where this plan names a line.

**Tech Stack:** Buildless HTML, CSS and vanilla JavaScript; Node 20 built-ins; `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-04-yocv-edit-in-place-design.md`

## Global Constraints

- Node 20 built-ins only; no npm packages. Owner's instruction: reuse the existing code paths; no re-architecture, no new modules beyond what a task names.
- Honesty strings unchanged; the sample line, the references line and the QR block are never editable; the record keeps every generated line with its origin and decision.
- The checks are not changed and are not run on the paper while editing; the QR check path (`server/cv/verify.js`) is untouched, so a hand-edited line is still checked there.
- Shell rules for new controls: tokens only, 14 px floor, 44 px targets, no glyphs outside SVG, one h1. The paper keeps its print typography; the print block hides the editing bar.
- Commits `feat(yocv): …`; nothing from `.env`, `reports/`, `research_notes/`, `data/cards/`, `.superpowers/`.

## Review Focus

1. Done after deleting every bullet of one entry and the whole Skills list: the entry and the section disappear from the paper and the exports, nothing throws, the record still lists the generated lines. Test in Task 2.
2. Done with pasted rich text (a `<b>` tag or two lines in one bullet): the CV holds plain text, one bullet per list item. Test in Task 2.
3. Going back to Your work after a hand edit, then forward again: the hand-edited version is gone, the notice is shown once, the generated CV prints. Test in Task 2.
4. A hand-edited CV then Make a QR code: the request carries the typed lines; the server's own checks decide. Test in Task 2 (route test with one passing and one invented-number line).
5. The highlight removal leaves the proposal data intact: the server still returns `highlight`, the review page no longer draws it. Test in Task 1.

---

### Task 1: Remove the number highlight on suggested lines

**Files:**
- Modify: `app.js` (the `marked` helper and its one call at the review step, and any use in the rewrite dialog), `styles.css` (the mark rule if one exists)
- Test: `tests/cv-app.test.cjs`

- [ ] **Step 1: Write the failing test** in `tests/cv-app.test.cjs`: app.js contains no `<mark` and no `marked(`; the review proposal renders `E(edited??p.text)` directly (assert the literal `claim-text">${E(edited??p.text)}` or equivalent); `tests/cv-draft.test.cjs` and `tests/cv-sentence.test.cjs` still assert `highlight` on the data (leave them).
- [ ] **Step 2: Run it to see it fail.**
- [ ] **Step 3: Implement.** Replace the highlighted rendering with the escaped text; delete the `marked` helper and the `mark`/`.hl`-style rule for it in styles.css (not the hero's `.first` rule); keep `highlight` in proposals and in `templateBullets` untouched.
- [ ] **Step 4: `npm test`** green. **Step 5: Commit** `feat(yocv): no highlight on suggested lines`.

### Task 2: Edit the finished CV as a document

**Files:**
- Modify: `core.js` (`renderCvHtml` data attributes, `cvFromParts`, `buildCv`, `buildCvRecord`, `renderRecordHtml`, `newCvState`), `app.js` (double-click, Edit CV toggle, editing bar, Done, Undo, the reader, clearing on earlier steps and on an accepted rewrite; remove the form UI: `startCvEdit`, `editCvHTML`, `saveCv`, the `data-cv-*` handlers and `ui.cvEdit`), `cv-copy.js`, `styles.css`, `index.html` only if a dialog is needed (it is not: use the existing confirm dialog for Escape)
- Test: `tests/cv-paper.test.cjs`, `tests/cv-app.test.cjs`, `tests/yocv-copy.test.cjs`, `tests/cv-verify.test.cjs` or `tests/cv-routes.test.cjs` (Review Focus 4)

**Interfaces:**
- Produces: `renderCvHtml(cv, copy, {headingLevel, editable=false})` emits `data-cv="name|contact|optional|profile|experience|entry|title|meta|bullets|skills|learning|education|references|sample|verify"` on the blocks it already renders, `data-entry="<index in cv.experience>"` on each entry, and, when `editable`, `contenteditable="true"` on the article with `contenteditable="false"` on the references, sample and verify blocks plus `role="textbox" aria-multiline="true" aria-label` on the article; `cvFromParts(parts, base) -> cv` where `parts = {name, contact:[string], optional:[string], profile, experience:[{title, meta, bullets:[string]}], skills:[string], learning:[string], education}` and `base` is the generated `buildCv` output (keeps `sample`, splits the contact line back into phone, email and town by the existing `·` separator, keeps `skills` as `{name, label}` by matching each typed line to a known label or keeping it as `{name:line, label:''}`); `state.manualCv` (null by default in `newCvState`), `state.manualEdit = {at, failed, changed} | null`; `buildCv` returns `{...state.manualCv, sample, verify: verifyFor(state.verify, thatCv)}` when `manualCv` is set; `buildCvRecord` gains `manualEdit: {at, text: buildCvText(manualCv), changed, failed} | null` and `renderRecordHtml` prints it under the heading from `copy.recordManualEdit`; app.js `readPaper(article) -> parts` walks the data attributes with `textContent`, one bullet per `li`, dropping empty ones.
- Copy keys: `editDocBar` ("Editing your CV. What you type here is yours and is not checked."), `editDone` ("Done"), `editUndoAll` ("Undo all changes"), `editSaved` ("Your CV is saved as you typed it."), `editUndone` ("Back to the generated CV."), `editReplaced` ("Your hand-edited CV was replaced because the lines changed. You can edit it again."), `editHint` ("Double-click the CV to edit it as a document."), `editEscapeTitle` ("Finish editing?"), `editEscapeCopy` ("Done keeps what you typed."), `recordManualEdit` ("Edited by hand after generation"), `recordManualChecks` ("{changed} line(s) changed by hand; {failed} would not pass the checks."), `recordManualText` ("The CV as typed"). The old `editCv`, `editCvLead`, `editCvFixed`, `editCvLine`, `leaveOutLine`, `saveCv`, `cancelEdit`, `editApplied`, `keepOneLine` stay in the catalogue (the copy test says every spec string is there).

- [ ] **Step 1: Write the failing tests.**
  `tests/cv-paper.test.cjs`:
  ```js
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
    const s1={...s0,manualCv:cv,manualEdit:{at:'2026-12-04T10:00:00Z',changed:2,failed:1}};
    const out=core.buildCv(s1,copy);
    assert.equal(out.profile,cv.profile);assert.equal(out.verify,null,'a hand edit drops the QR');
    assert.equal(core.buildCvText(out,copy).includes('Kept my tools clean.'),true);
  });
  test('Review Focus 1: an emptied entry and an emptied section vanish from the CV but not from the record',()=>{
    const s0=sampleState(),base=core.buildCv(s0,copy);
    const cv=core.cvFromParts({name:base.name,contact:[base.contact.phone],optional:[],profile:base.profile,experience:[{title:base.experience[0].title,meta:'',bullets:[]}],skills:[],learning:base.learning,education:''},base);
    assert.deepEqual(cv.experience,[]);assert.deepEqual(cv.skills,[]);
    const rec=core.buildCvRecord({...s0,manualCv:cv,manualEdit:{at:'2026-12-04T10:00:00Z',changed:1,failed:0}},copy);
    assert.ok(rec.entries[0].proposals.length>=1&&rec.manualEdit&&rec.manualEdit.text.length>0);
    assert.ok(core.renderRecordHtml(rec,copy).includes('Edited by hand after generation'));
  });
  test('Review Focus 2: pasted markup and line breaks come back as plain text, one bullet per item',()=>{
    const base=core.buildCv(sampleState(),copy);
    const cv=core.cvFromParts({name:base.name,contact:[],optional:[],profile:'',experience:[{title:'T',meta:'',bullets:['<b>Bold</b> line\nsecond']}],skills:[],learning:[],education:''},base);
    assert.deepEqual(cv.experience[0].bullets,['Bold line second']);
  });
  test('renderCvHtml names its blocks and makes the paper editable on request',()=>{
    const cv=core.buildCv(sampleState(),copy),html=core.renderCvHtml(cv,copy,{headingLevel:2,editable:true});
    for(const k of ['name','contact','profile','experience','entry','bullets','skills','learning','references','sample'])assert.ok(html.includes('data-cv="'+k+'"'),k);
    assert.ok(/<article class="cv-paper"[^>]*contenteditable="true"[^>]*role="textbox"/.test(html));
    assert.ok(/data-cv="sample"[^>]*contenteditable="false"|contenteditable="false"[^>]*data-cv="sample"/.test(html));
    assert.ok(!core.renderCvHtml(cv,copy,{headingLevel:2}).includes('contenteditable'));
  });
  ```
  `tests/cv-app.test.cjs`: app.js has `addEventListener('dblclick'`, `readPaper(`, `cvFromParts(`, `state.manualCv=`, `copy.editDone`, `copy.editUndoAll`, `copy.editDocBar`, `copy.editReplaced`, `editable:true`; `go(` clears `manualCv` for `step<3` and `acceptRewrite` path clears it; no `editCvHTML`, no `saveCv(`, no `data-cv-bullet`; `window.print(` still absent.
  `tests/yocv-copy.test.cjs`: the new keys with the exact strings above.
  Review Focus 4 in the verify route test: a `cv` whose bullets are `['Braided hair at home for women in my street.', 'Served 5000 customers a day.']` for Thandi's entry is refused with 400 `invalid_input`, `fields` naming the second (`cv.experience.0.bullets.1`, which `checkCvText` refuses with `invented_number`) and the server's own `errVerifyLine` message; a second request with only the first line makes a check whose record holds it. The route refuses the whole request at the first failing line; it does not keep part of a CV.

- [ ] **Step 2: Run them to see them fail.**
- [ ] **Step 3: Implement** as the Interfaces say. In app.js: `ui.cvDoc=false`; `cvStep()` renders the paper with `editable:ui.cvDoc`, the editing bar above it when editing (`copy.editDocBar`, `Done`, `Undo all changes`, the latter only when `state.manualCv` exists or the document differs), the hint line `copy.editHint` under the lead when not editing; the export row's `Edit CV` button toggles `ui.cvDoc` (label `Done` while editing); a `dblclick` listener on `#view` that starts editing when the target is inside `.cv-paper` and not editing; Done reads `readPaper(view.querySelector('.cv-paper'))`, builds `cvFromParts(parts, C.buildCv({...state, manualCv:null}, copy))`, sets `state.manualCv`, computes `changed` (bullets not in the generated set) and runs `checkText({kind:'bullet',entryIndex,text})` for each against the entry it sits under (entry index from `data-entry` mapped back through `printedEntries`), stores `state.manualEdit={at:new Date().toISOString(),changed,failed}` when the checks finish (not blocking), re-renders and notifies `copy.editSaved`; Undo clears both and notifies `copy.editUndone`; Escape while editing opens the confirm dialog with the two editEscape strings (confirm = Done, cancel = keep editing); `go(step<3)` and the accepted-rewrite path clear `manualCv` and `manualEdit` and notify `copy.editReplaced` once if they were set (final review: cleared where the lines change, as the spec says, not on the visit: `replaceEdit()` in `loadReview` past the fresh check, on a decision and on a saved edit on Review; `go()` clears nothing; Back or a step pill while editing asks with the Escape dialog; `readPaper` joins every block of a kind because Enter clones a block with its `data-cv`; the record's `The CV as typed` goes without the contact and optional lines); the Word, PDF and text buttons read `buildCv(state)` as they do. The editing bar is sticky on phones (`position:sticky;top:80px`) and hidden in print. Remove the form UI and its handlers; keep `applyCvEdits` in core.js.
- [ ] **Step 4: `npm test`** green; quote the counts. **Step 5: Commit** `feat(yocv): double-click the finished CV and edit it as a document; Done keeps it for every export`.

### Task 3: Docs and testing log

- [ ] README (the final screen: double-click to edit as a document, Done, Undo all, what the record shows, that the QR is still checked by the server), `presentation/demo-script.md` (one sentence in the 3:30 beat), `docs/testing-log.md` section "# Edit as a document, 2026-12-04" with rows for the suite, double-click and typing, Enter for a new bullet, Backspace removing one, Done and the exports, Undo all, back a step and the notice, a hand-edited line refused by a new QR, the phone keyboard path, and the removed highlight; rows the implementer cannot run marked for the controller. Commit `docs(yocv): edit as a document`.
