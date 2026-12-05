# YoCV: edit the finished CV yourself, as a document

Date: 2026-12-04. Status: short design for the owner's approval. Replaces the Edit CV form of the 2026-12-01 finish-the-CV spec (section 6, first half). Try another version, the PDF and the exports are unchanged.

## Intent and the why

Once the CV is generated, the owner wants to double-click it and edit it the way a document is edited: type anywhere, fix a word, rewrite a sentence, and finish. No form, no line-by-line prompts, no check standing between the person and their own CV. The generated lines were already checked when they were accepted; what the person types afterwards is theirs **(owner's call, 2026-12-04, reaffirmed after the concern below was raised)**.

## What changes

- **Entering edit mode.** On the final screen, a double-click (or double-tap) anywhere on the paper, or the **Edit CV** button, turns the whole paper into one editable document: name, contact line, profile, entry titles, places and dates, every bullet, the skills lines, the learning lines, the education line and the optional lines. Only the sample line, the references line and the QR block stay outside the editable area. A thin bar above the paper reads **Editing your CV. What you type here is yours and is not checked. Done · Undo all changes** and the Done button is also sticky above the keyboard on a phone.
- **While editing.** Ordinary typing, selection, cut, copy and paste; Enter makes a new line inside the section it is in (a new bullet in a list, a new paragraph in a paragraph); Backspace at the start of an empty bullet removes it; pasted text is kept as plain text. Nothing is checked and nothing is saved until Done.
- **Done.** The paper's content is read back into the CV structure it was rendered from (name, contact line, profile, per entry its title, meta line and bullets, skills lines, learning lines, education, optional lines) and stored as `state.manualCv`. `buildCv(state)` returns that document when it exists, so the paper, the text file, the Word file and the PDF all print what the person typed. **Undo all changes** clears `state.manualCv` and the paper returns to the generated CV. A later change on an earlier step (Your work, Review) also clears it, with a notice that the hand-edited version was replaced; the person can edit again.
- **The QR check.** The employer check is built by the server from its own record and every line must pass the checks there, as today. A hand-edited CV therefore drops the current QR (its fingerprint no longer matches), and making a new one sends the edited lines to the server, which checks them as it checks every CV: if a line does not pass, or a skill is one the review never returned, the server refuses the request and the page names that typed line with the way out (edit it or Undo all changes); once every line passes, the record holds the typed lines. The server does not keep some lines and drop others; `server/cv/verify.js` is unchanged by this design. So the paper is the person's; the scan stays Yoma's and the checks'.
- **The evidence record.** It keeps the generated lines with their origins and decisions as today and gains a section **Edited by hand after generation** with the time and the final document text, so anyone reading the record can see what was generated and what the person changed. After Done, the changed bullets are run through the checks in the background and the record notes how many would not pass; the paper is not blocked by this **(our call: visibility without a gate)**.
- **Everything else stays.** Try another version (it proposes new wording for the generated lines; accepting one clears `manualCv` with the same notice), the no-line card, the review step, the PDF writer and the Word writer.

## The concern, raised and answered

The product's rule is that nothing reaches the paper unless the person's own answers support it, and until now that rule also ran on the person's edits. Free editing removes that gate on the paper itself. The owner wants the document to be theirs after generation. The design keeps the honesty where it is load-bearing: the QR check never certifies a hand-edited line that fails the checks, the record shows exactly what was changed, and the sample line and notices cannot be edited away.

## Approaches considered

1. **One editable document on the paper, read back into the CV structure on Done** **(picked)**: the document feel the owner asked for, and the exports and record stay in step because they read the same structure.
2. Live fields per line with a check on each: rejected by the owner.
3. A plain text box holding the CV as text: rejected, the PDF and Word writers need the sections.

## Constraints

- Node 20 built-ins; no packages. The shell's rules hold for the editing bar and buttons (tokens, 14 px floor, 44 px targets, no glyphs outside SVG). The paper keeps its typography while editing.
- Reading the document back: the paper's markup carries data attributes naming each section and entry, and the reader walks them; an element the person deletes is read as removed; a section the person empties is dropped from the CV; text is taken as plain text with HTML stripped. An entry the person deletes outright is gone from the CV but not from the record.
- Accessibility: the editable paper has `role="textbox"` with `aria-multiline="true"` and a label; Done and Undo all changes are buttons; the editing bar is announced; Escape with no selection asks whether to finish or keep editing.
- Honesty strings unchanged; the sample line, the references line and the QR block are outside the editable area; the record's new section is plain text.
- Tests first: core tests for `readPaper(html|dom)` (a pure reader on the rendered markup, given a small DOM-free parser of the paper's own structure), `buildCv` with `manualCv`, the record section; app.js string tests for double-click entry, the editing bar, Done and Undo, the clearing on earlier steps and on an accepted rewrite; the browser walk at 375 and 1280 px recorded in the testing log (double-click, edit a bullet and the profile, add a bullet with Enter, delete one, Done, Word and PDF showing the edits, Undo all, a QR dropped and remade with a refused line).

## Calls the owner can overturn

- The background check after Done is informational only and shows in the record, not on the paper.
- The sample line, references line and QR block stay uneditable.
- Changing an earlier step or accepting a rewrite replaces the hand-edited version, with a notice.
