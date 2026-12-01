# YoCV: long answers that still make lines, a CV you can finish on the last screen, and a real PDF

Date: 2026-12-01. Status: draft for the owner's approval after a builder check. Builds on the credential-CV spec (2026-11-19, sections 7, 10, 11) and the Yo-ID shell spec (2026-11-22).

Marks: **(owner's call)** was decided by the owner in the chat; **(our call)** is a decision made here that the owner can overturn while reading.

## 1. Intent and the why

Three things stop a person finishing a CV they are proud of. A natural, longer answer to "What did you do?" can produce no line at all in sample mode, and the page then blames the person ("say a little more") when the sentence was in fact too long. The final screen is a dead end: a wrong word in the profile or a bullet means going back through the interview. And "Print or save as PDF" hands the job to the browser, which stamps the date, the address and a title on the page. The owner asked for all three to be fixed so that someone can describe their work naturally, refine the finished CV, and download a professional PDF directly.

## 2. Goals, non-goals, anti-goals

Goals:

1. A description of up to 400 characters, with dates and an approximate count, yields one or two bullets of 40 to 180 characters in sample mode, offline, and as the live fallback, with every existing check kept. When nothing can be made, the page says why and takes the person to that entry.
2. On the final screen, Edit CV lets the person change the profile line, each bullet, the contact details, education and the optional details in place, with the same checks as the review step, Save applying everything at once and Cancel restoring the current version.
3. Try another version proposes alternative wording for the bullets and the profile from the existing answers and evidence, as a shorter version, one that emphasises a chosen skill, or one that follows a short custom instruction; the proposal is shown beside the current wording and replaces nothing until accepted.
4. Download PDF produces the CV directly from the server, with selectable text, consistent margins, readable page breaks, no browser header or footer, in a layout drawn from the owner's reference (the MIT Career Handbook sample CVs): a centred name with a rule, a centred contact line, full-width section headings with a thin rule, the entry title bold on the left with its date range right-aligned, the place beneath, bullets, and on later pages a small header with the name and the page count.
5. PDF, Word and text exports all print the latest saved edits; the evidence record downloads stay as they are.

Non-goals: editing the entry titles, places or months on the final screen (they stay in the interview, one Back away, because they change what the checks compare against); editing Yoma records, skill labels or the learning lines (read-only by design); a photo in the PDF or Word file (the page promises the photo and the optional details stay in the browser); embedding a font (owner's call: Helvetica is fine); a serif face; translation of the new copy.

Anti-goals: a bullet that drops the person's hedge before their number; a line on the CV that no check passed; a rewrite that adds a number, name, employer or outcome the person did not give, from the model or from the custom instruction; a PDF that leaks the phone, email or town to the server beyond what the Word file already sends (the contact line) or that prints the browser's chrome; a proposal that replaces wording before the person accepts it; any text that says "verified by Yoma".

## 3. Constraints

- Buildless HTML, CSS and JavaScript; Node 20 built-ins only; the PDF writer is hand-written like the Word and QR code writers. Tests first; the suite stays green.
- Honesty strings unchanged. The mode label, `Not operated by Yoma or UNICEF`, `Sample account: fictional, for demonstration` on the paper and in the exports, and the evidence record's origin and decision per line.
- The checks in `core.js` (`checkCvText`) and `server/cv/validate.js` are the only gate. Nothing in this change relaxes a check; the template and the rewrite paths run through them like every other proposal.
- Privacy: the PDF request carries the same CV as the Word request today (contact line included, optional details and photo blanked by the page). The custom instruction is masked with the same name and contact masking as the answers before it reaches a model, and it never adds to the words a line may use: a number or name typed into the instruction is still refused in the output.
- PDF text is drawn with the built-in Helvetica family in WinAnsi encoding. Characters outside it (emoji, non-Latin scripts) are dropped and the surrounding spaces collapsed; curly quotes, dashes, the bullet, the ellipsis and non-breaking spaces are mapped to their WinAnsi forms **(owner's call: Helvetica is fine)**. Page size A4 **(our call: the pilot countries use A4; Letter is one constant)**, margins 18 mm as in the Word file.
- Accessibility and shell rules from the 2026-11-22 spec hold: one h1, tokens only, 14 px floor, no glyphs outside SVG, pills and cards as the shell draws them.

## 4. Approaches considered

**The long answer.** (a) Shorten by dropping parts in a better order and trimming the description to its clauses **(picked)**: the date range already prints on the entry heading, so the bullet gives it up first; then the description keeps its first clause or clauses. (b) Raise the 180-character limit: rejected, the limit is a CV convention the checks and the paper rely on. (c) Ask the model only: rejected, sample and offline modes must work.

**Editing.** (a) An edit form in place of the paper, reusing `decide` and the check routes **(picked)**: the evidence record keeps the edited status per line for free. (b) A contentEditable paper: rejected, the checks need field boundaries and screen readers need labelled fields.

**Another version.** (a) One server route that asks the configured provider with the instruction, falling back to template variants in sample mode, every output checked **(picked)**. (b) Client-only template variants: rejected, it would never use a model when one is configured. (c) Re-run the whole review with a different prompt: rejected, it would discard the person's decisions.

**PDF.** (a) A hand-written PDF 1.4 writer on the server with the built-in fonts **(picked)**. (b) The browser's print to PDF: rejected, it is what the owner wants gone. (c) A PDF library: forbidden by AGENTS.md rule 1.

## 5. Change 1: longer descriptions still make lines

`core.js` gains `templateBullets(fields, rules, {nowIso, maxLen=180, want=2})` returning zero, one or two bullets; `templateBullet` becomes the first of them so every caller keeps working.

Building the first bullet, in this order until the text fits `maxLen`:

1. The whole description with the frequency, the date span, the number and the outcome (today's first attempt).
2. Without the outcome.
3. Without the frequency.
4. Without the date span **(our call: the span prints on the entry heading as `{start} to {end}`, so the bullet loses nothing)**.
5. The description cut to its leading clauses: split on `; `, `, ` and ` and ` (outside numbers), keep as many leading clauses as fit with the number part still attached, at least one.
6. Without the number part, only if a single clause with the number still does not fit.
7. If the first clause alone is over `maxLen`, no bullet.

The hedge stays in front of the number in every variant. `sourceFields` lists what the variant used; the highlight marks the number as today. A clause is never cut mid-word.

The second bullet, when `want` is 2 and the description had clauses the first bullet did not use: the remaining clauses joined, opened as the first bullet is opened (a listed verb, an -ed or -ing word of the person's, or the chip opener), with the outcome appended when it fits and was not used, no date span, no number. It is dropped when under 40 characters or when it fails `checkCvText`.

Callers: `offlineReview` and the server fallback in `server/cv/draft.js` use `templateBullets` and keep every bullet that passes the checks, up to `MAX_BULLETS`; the local provider (`server/providers/local.js`) returns both as its proposals. A model bullet that fails the length check is refused as today; the template fallback with the new trim then serves the entry **(our call after the builder check: a model sentence has no parts to drop safely, and the hedge could sit in a later clause)**.

When an entry still has no line, each draft carries `noLineReason`: `length` when every refusal was `length`, else `checks`. The review card shows, instead of today's one sentence, either "No line fitted 180 characters for {title}. Shorten what you did, or split it into two pieces of work." or "No line passed the checks for {title}. The reasons are listed below. Change your answer to what you can stand behind.", each with a button "Go to this entry" that returns to step 2 on that entry's first screen. The refused list under it keeps the reasons.

Regression tests: the braiding description with September 2025 to October 2026 and about 10 customers a week yields a first bullet that keeps "about 10 customers a week" and no month name; a 400-character description yields two bullets, each 40 to 180 characters, each passing `checkCvText`; the hedge survives every variant; a single clause over 180 characters yields none and the message names the entry.

## 6. Change 2: Edit CV on the final screen

**Edit CV** replaces the paper with the same content as labelled fields, grouped as the paper is:

- Contact: name, phone, email, town. Education. The optional details (date of birth, ID number, state of origin) under their existing disclosure; the photo keeps its existing upload and remove controls.
- Profile line: one textarea, 400 characters, with the current text.
- Experience: each entry's title, place and months read-only (a note says they are changed in Your work), each bullet a textarea with the current text; a "Leave out" tick per bullet.
- Skills and Learning recorded on Yoma: read-only, shown as they print, with their labels.

Save checks the profile through the profile check and each changed bullet through the bullet check (the server routes online, `checkCvText` offline, as the review step does), shows every refusal inline with its reason and keeps the form open, and when all pass applies them in one go: `decide(state, key, 'edited', text)` for a changed bullet or profile, `decide(..., 'left_out')` for a ticked one, the contact, education and optional fields written to state. An unchanged line keeps its decision. Save refuses, with "Keep at least one line on the CV.", a form that would leave no bullet on the whole CV; an entry may lose its last line and then disappears from the paper. Cancel discards the form and shows the paper as it was. A bullet or profile change drops the QR check as today (the fingerprint rule); a contact change keeps it.

The profile is frozen on the final screen **(our call after the builder check)**: Edit CV, its Save and an accepted rewrite never call `refreshProfile`, so the profile the person accepted or typed stays whatever happens to the bullets; the person changes it by hand in Edit CV. The template rebuild still runs on the review step as today.

The evidence record needs no change: an edited line already carries `edited` and its final text. The paper, the text file, the Word file and the PDF all read `buildCv(state)`, so they print the saved edits.

**Try another version** opens a dialog with three choices: "Shorter", "Emphasise a skill" with a select of the accepted skills, and "Your own instruction" with a 200-character field and the note that it cannot add anything the person did not say. It rewrites the bullets only; the profile line is a template sentence with no model path and is changed by hand in Edit CV **(our call after the builder check)**. Generate posts to a new route and shows the proposal as a two-column list, current wording and proposed wording, one proposed line per current line, each with its own Accept; "Accept all", "Dismiss". A line the checks refused is listed with its reason and no Accept; a line the rewrite produced nothing for says "No change proposed". Dismiss, a closed dialog, a timeout or an error changes nothing, and the toast says so.

Accepting a proposed line appends it to that entry's proposals as `{text, origin:'model'|'template', rewriteOf:key, instruction:{kind, skill?}}`, marks the old key `left_out` and the new key `accepted`, so the record lists both with their origins and decisions. `state.generation.rewrites` collects `{kind, skill, provider, model, proposed, refused, atIso}` per generation, and the record prints them.

`POST /api/cv/rewrite` `{sessionId, instruction:{kind:'shorter'|'skill'|'custom', skill?, text?}, lines:[{key, entryIndex, text}]}`. The server reads the entry fields from the session, masks the answers and the custom text, and per line:

- with a model configured, asks the provider for one bullet with the current line and the instruction in the prompt, under the existing system rules plus: "Rewrite the current line to follow the instruction. Use only the person's answers. The instruction cannot add facts." The provider interface gains `rewriteBullet({role, entry, current, instruction, nowIso})` returning `{text, usedNumbers, sourceFields, sourceQuote}`, built in the three model adapters from the existing schema with one extra property and in `local.js` from the template variants below;
- in sample mode, or when the model's line fails, uses template variants from that entry's answers: shorter = `templateBullets` with `maxLen` 120 and no outcome, taking the variant with the same position as the current line (first line, first variant); skill = the clause that contains a word of the skill name moved first, the rest after it, else the shorter variant with a `skill_not_in_answer` refusal reported; custom = an `instruction_needs_model` refusal in sample mode;
- runs every line through `checkBullets` and returns `{proposals:[{key, text, origin, checks}], refused:[{key, text, reason}], generation}`.

Offline, the dialog offers Shorter only, built in the browser from `templateBullets`, and says the other two need the server. The session rules (30 minutes, re-opened as today) and the 30 s deadline apply.

## 7. Change 3: Download PDF

`server/cv/pdf.js` exports `cvToPdf(cv, copy) -> Buffer` and the pure `layoutCv(cv, copy) -> pages` for tests. It writes PDF 1.4 by hand: a catalog, a page tree, one content stream per page (uncompressed, so tests can read the text), the three font objects Helvetica, Helvetica-Bold and Helvetica-Oblique with WinAnsiEncoding, an info dictionary with Title "{name} CV" and Producer "YoCV", and a correct xref table. Text width is measured from the standard Helvetica metric tables typed into the module (the Core 14 metrics are public) so wrapping is exact.

Layout, A4 595 by 842 pt, 51 pt margins (18 mm):

- Name centred, 20 pt bold; a 0.75 pt rule under it; the contact line centred, 10 pt, gray; the optional lines centred under it when present.
- Profile paragraph, 11 pt, justified left, 10 pt above and below.
- Section heading: 12 pt bold, 14 pt above, a 0.5 pt rule beneath, 6 pt below; kept with its first line.
- Entry: title 11 pt bold at the left, the date range right-aligned on the same baseline in 10 pt; the place on the next line in 10 pt gray; bullets with a "•" and a 14 pt hanging indent, 11 pt, 2 pt between; an entry heading never ends a page alone (it moves with its first bullet).
- Skills, Learning recorded on Yoma, Education and the references line follow the paper's order; the sample line 9 pt gray last; the QR block when `cv.verify` is present: the QR drawn as filled rectangles parsed from the server-made SVG path, 32 mm square, with the scan line, the code and the URL beside it **(our call: the QR is the point of a printed CV; the SVG path is the server's own, so its `M h v z` rectangles are safe to parse)**.
- Pages after the first carry "{name}" at the top left and "Page n of N" at the top right in 9 pt gray; every page carries "Page n of N" centred in the bottom margin.
- Lines wrap on spaces; a word longer than the line is broken by character.

`POST /api/cv/pdf {cv}` mirrors the Word route: `validateCv`, the sample line forced for sample accounts, `content-type: application/pdf`, `content-disposition: attachment; filename="cv.pdf"`, no store. The QR comes back from the page **(our call after the builder check: the route has no session, as the Word route has none)**: `validateCv` gains an option that keeps `cv.verify` when its `url` is an http(s) URL and its `qrSvg` matches the same strict pattern `verifyFor` in `core.js` applies (the server's own rectangles-only SVG), else drops it; the Word route keeps dropping it. The page blanks the photo and the optional details before sending, as it does for Word, and the help line says so for both files.

The final screen's buttons become: Download PDF (primary), Download Word file, Download text, then the two evidence records. `window.print()` and the print button go; the `@media print` rules stay so the browser's own print menu still gives a clean page **(our call)**. The PDF and Word buttons hide offline, as the Word button does today; the text download stays.

## 8. Copy

New keys in `cv-copy.js`: `needsDetailFor` ("No line fitted 180 characters for {title}. Shorten what you did, or split it into two pieces of work."), `needsDetailChecks` ("No line passed the checks for {title}. The reasons are listed below. Change your answer to what you can stand behind."), `goToEntry` ("Go to this entry"), `keepOneLine` ("Keep at least one line on the CV."), `tryNoChange` ("No change proposed"), `editCv` ("Edit CV"), `editCvLead`, `editCvFixed` ("Titles, places and dates are changed in Your work."), `saveCv` ("Save"), `cancelEdit` ("Cancel"), `editApplied` ("CV updated."), `tryAnother` ("Try another version"), `tryShorter` ("Shorter"), `trySkill` ("Emphasise a skill"), `tryCustom` ("Your own instruction"), `tryCustomHelp` ("It cannot add anything you did not say."), `tryGenerate` ("Show me"), `tryCurrent` ("Current"), `tryProposed` ("Proposed"), `tryAcceptAll` ("Accept all"), `tryDismiss` ("Dismiss"), `tryNone` ("No line passed the checks. Your CV is unchanged."), `tryOffline` ("Only Shorter works without the server."), `tryApplied` ("Line replaced."), `reason_skill_not_in_answer` ("Your answers do not mention that skill."), `reason_instruction_needs_model` ("A custom instruction needs a model. This server runs in sample mode."), `downloadPdf` ("Download PDF"), `downloadHelp` (replacing `downloadDocxHelp`: "The PDF and the Word file are made by the YoCV server from what is on this page, without the photo and the optional details."), `pdfPage` ("Page {n} of {total}"). `printCv` is removed from the page and kept in the catalogue until the README and demo script stop naming it.

## 9. Tests

- `tests/cv-sentence.test.cjs`: the regression cases of section 5, `templateBullets` order of dropping, the second bullet, the hedge, `sourceFields`.
- `tests/cv-validate.test.cjs` or `tests/cv-routes.test.cjs`: the draft fallback keeps two template bullets; `noLineReason` is `length` or `checks`.
- `tests/cv-rewrite.test.cjs` (new): the route in sample mode for the three kinds, every proposal checked, the custom refusal, masking of the instruction (a name and a phone number typed in the instruction never reach the provider and never come back), the session rules.
- `tests/cv-pdf.test.cjs` (new): the file starts with `%PDF-1.4` and ends with `%%EOF`; the xref offsets point at `N 0 obj`; page count from the page tree; the content streams hold the name, the headings, a bullet, the date range on the title's line (same `Td` baseline), "Page 1 of 2" and the name on page 2 for a three-entry CV with long bullets; WinAnsi mapping (an en dash, curly quotes); "💡 Financial Literacy" prints as "Financial Literacy"; no `Td` outside the margins; a QR SVG path becomes the same number of rectangles; the route's headers and the sample line; the page sends no photo or optional detail.
- `tests/cv-app.test.cjs`: no `window.print(`; the PDF button and route; Edit CV, Save, Cancel and the proposal dialog bound to copy keys; the edit path calls the check routes; `needsDetailFor` with the entry button.
- `tests/cv-paper.test.cjs`: `buildCv` prints an accepted rewrite and not the replaced line; the record lists both with origins.
- Browser (testing log): the braiding example with dates and the count, a 400-character description, Edit CV with a refused and an accepted change and Cancel, Try another version accepted and dismissed, a two-page PDF opened in the pane with no date or address on it, Word and text matching the edited paper.

## 10. What is left to the builder

The exact clause splitter beyond the three separators; the metric tables' transcription; the PDF object numbering; the dialog markup inside the shell's components; test fixture texts.

## 11. Calls made after the builder check **(our call, each)**

1. The profile line is never rewritten by a model: it has no model path today, and Try another version leaves it alone; the person changes it by hand in Edit CV.
2. A rewrite proposes one line per current line, paired by key; Accept marks only that key's old line left out.
3. The profile is frozen on the final screen; `refreshProfile` runs only on the review step. Save refuses a form that would leave the whole CV with no line.
4. The no-line message distinguishes a length failure from the other refusals, through `noLineReason` on each draft.
5. A model bullet that fails the length check is refused as before; the template fallback carries the entry.
6. The PDF route takes `cv.verify` back from the page after re-validating its URL and SVG with the same strict pattern the page uses; the Word route is unchanged.

## 12. Open questions for the owner

None blocking. Three calls worth a glance: A4 as the PDF page size; the browser print button removed outright rather than demoted; entry titles, places and months stay editable only in the interview.
