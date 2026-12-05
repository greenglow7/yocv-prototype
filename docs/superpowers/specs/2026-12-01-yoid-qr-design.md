# The Yo-ID QR for informal employers, design (2026-12-01)

Brief: `docs/prompts/2026-12-01-yoid-qr-demo-prompt.md`. Status: built from the decisions the owner made on 2026-12-01; marks **(owner's call)** and **(our call)** as the shell spec does.

## 1. Intent

GenU's Phase 4 "Workforce" ask: a QR code that a shop owner or a street vendor scans to see a young person's Yoma credentials and experience. The CV check of 2026-11-25 proves the mechanism but hangs off the CV. This spec moves the QR to the person's Yo-ID, reachable from the dashboard without the CV steps, with an employer page that reads plainly on a phone and looks like a Yoma feature. It is a demo, honest about being a prototype.

## 2. Goals, non-goals, anti-goals

Goals:

1. One QR per person **(owner's call)**: made from the Overview card "My Yo-ID QR" or the avatar menu, shown large with its check code, kept across a reload, revoked by the person, expiring after 90 days with the date shown.
2. An employer page in Yoma's look with three labelled blocks in this order **(owner's call)**: Confirmed from Yoma, Vouched for by other people, Self-declared.
3. Phone first: one column, readable at 360 px, 44 px targets, 14 px floor, no script needed to read it, under 40 KB.
4. Honest: the sample person is fictional and the footer says so; the notice `Not operated by Yoma or UNICEF. Yoma recorded these items; this page shows what Yoma holds, it does not vouch for the person.` is on every page that shows a record; never a wording that says Yoma verified the person.

Non-goals: writing the check to Yoma; a live re-read of Yoma when the employer scans; a record for a token (real) account beyond what the CV check already does; the person's self-attested Yoma skills in the Self-declared block (listed under Skills on the dashboard, not needed here); a photo.

Anti-goals: the phone, email, town, date of birth, ID number, photo or the place of a piece of work on the page or in the signed record; a public count of vouches (AGENTS rule 6); any wording that says Yoma checked or verified the person; a second copy of the store, signing, QR or expiry code; changes to the CV check or the final CV screen.

## 3. Constraints

Node 20 built-ins, no packages, tests first. Copy in `cv-copy.js`, second person, no contractions, no em dashes, no glyphs outside SVG. The honesty strings stay verbatim. The 14 px floor, the Yoma tokens and the restyle rules of `tests/restyle.test.cjs` and `tests/yoid-shell.test.cjs` hold. The URL base is `YOCARD_PUBLIC_URL`. Another session edits the final CV screen in `app.js`, `core.js`, `server/cv/draft.js`, `server/cv/routes.js` (new routes) and `cv-copy.js`; this work adds to `routes.js` and `cv-copy.js` only in new blocks, and adds one export to `app.js` outside the final screen.

## 4. Approaches

- A. Reuse the CV check end to end: post the CV, store the record in the same `cv-checks` store, serve it at `/cv-check/:id`. Rejected: the employer page would need a CV, and the two record shapes would share one route and one renderer.
- B. A Yo-ID check beside the CV check **(picked)**: a new record shape built on the server from the session's record and vouches (plus the person's own lines when any), signed with the same key, kept by a second instance of `createCheckStore` under `data/cards/yoid-checks/`, drawn with the same `qrSvg`, served at `/yoid-check/:id` by a renderer of its own. The experience matching of `buildCheck` is lifted into a shared helper so bullets pass the same checks (AGENTS rule 5) with no second copy.
- C. Fold the CV check into the Yo-ID check now. Deferred: decision 5 keeps the CV check as it is; a later task folds it in.

## 5. The flow

1. The person opens the Overview. The card "My Yo-ID QR" shows a grey icon square and **Make my QR**. The avatar menu has a pill **My Yo-ID QR**, which opens the same dialog.
2. **Make my QR** posts `{sessionId, cv?}` to `POST /api/yoid/qr`. `cv` is `{experience}` from the CV the page built when it holds at least one accepted or edited bullet, else absent. The shell asks `window.YoCVApp.checkCv()` for it.
3. The server builds the check (section 6), withdraws the person's previous live Yo-ID check if any, signs and stores the new one, and answers `{checkId, code, url, qrSvg, expiresAt, withdrawSecret}`.
4. The card turns purple and reads `Code {code}. Valid until {date}.` with **Show my QR** and **Revoke**. The dialog shows the QR at least 200 px square, `Check code {code}`, `Point your camera at this code`, `Who can see this: anyone with the link. It never shows your phone, email or town.`, `The check lasts until {date}.` and **Revoke**.
5. `{personId, checkId, code, url, qrSvg, expiresAt}` is kept in `sessionStorage` under `yoid.qr`; the withdraw secret stays in memory only **(owner's call)**. A reload keeps the QR. Sign out, Switch account and Revoke drop it.
6. **Revoke** asks first (`Revoke your Yo-ID QR?`), then posts `{withdrawSecret}` to `POST /api/yoid/qr/:id/withdraw`. After a reload the secret is gone, so the shell posts `{sessionId}` instead: the server withdraws the check when that session's person is the one who made it **(our call, so the demo's Revoke works after a reload)**. The toast reads `QR revoked. The page behind it now says so.`
7. The employer scans the QR, opens `GET /yoid-check/:id`, reads the page, and may press **Check again**, which loads the page from the server once more.

One live Yo-ID check per person: the server keeps `{checkId, withdrawSecret}` per person key (`sample:<personaId>` or `token:<userId>`) in memory; making a new one withdraws the old one, from any session. After a server restart an older check runs to its expiry, as a CV check does once its page closes (README limitation).

## 6. The record and what each block reads

`buildYoidCheck` in `server/cv/yoid-check.js` returns `{record}` or `{status, code, fields, message}`:

```
{v:1, kind:'yoid', checkId, code, madeAt, expiresAt, sample, firstName, role,
 yoma:{learning:[{kind:'completion'|'credential', line}], skills:[name]},
 vouched:[{name, label}],
 self:{experience:[{title, months, bullets:[text]}]}}
```

- `firstName` from `session.record.user.firstName`; nothing else of the user. `role` is the CV role when the session was reviewed, else the role whose `tradeId` matches the persona's trade, else empty.
- **Confirmed from Yoma**: `confirmedLearning(record, allIds, copy)` with every completion and credential included, so a credential replaces its linked completion as the CV paper prints it; `skills` are the names Yoma lists on those completions and credentials, de-duplicated, first seen first.
- **Vouched for by other people**: `vouchSources(...)` of the person's newest live card: distinct `{name, label}` pairs in first-seen order. No count.
- **Self-declared**: when `cv.experience` is given, each entry is matched to one session entry by title and every bullet passes `checkBullet` again, through the helper `checkedExperience` shared with the CV check; a failing line is refused with 400 `invalid_input`, and a CV sent before any review with 409 `not_reviewed`. When `cv` is absent and the session holds reviewed entries, each entry gives `{title, months, bullets:[what]}` with the person's own `what` answer as the one line. Otherwise the block is empty. The place is never copied.
- `sample` is true unless the record source is `token`. `code` is the check id's first eight characters in two upper-case groups, as the CV check.

Refusals: 410 `session_expired` for a dead session; 400 `invalid_input` for a `cv` that is not an object or an experience line that does not match; 409 `not_reviewed` for a `cv` on a session with no entries.

## 7. The employer page

`GET /yoid-check/:id` is server-rendered by `yoidCheckPage({state, record, copy, withdrawnAt})`, with no script. States: `ok`, `bad` (signature failed), `expired`, `withdrawn`, `missing`; the last four show one card with the sentence and nothing else, with status 200, 410, 410 and 404 as the CV check. `.json` answers `{jwt, jwksUrl}` while the page shows the record, else 404 or 410.

Yoma's look, inside a 40 KB budget: a purple band (`#41204b`, 64 px) with the plain-text `yoma` wordmark; the page `#f3f6fa`; white cards with 12 px radius and the custom shadow; green links (`#387f6a`); Nunito 800 headings from Google Fonts with `system-ui` fallback, Open Sans body with the same fallback; 16 px body, 14 px floor; `overflow-wrap:anywhere`; 44 px targets; one column at every width, 640 px wide at most.

Order on the page:

1. Head card: `Yo-ID check`; `{first} · {role}` (or `{first}` alone); `{first} shared this page from their Yo-ID. It shows what Yoma recorded for them, who vouched for them, and what they said themselves.`; `Check code {code}`; `Read from Yoma on {date}. Valid until {date}.`
2. `Confirmed from Yoma` with `Yoma has a record of these: learning completed and credentials issued by the organisations named.`, the learning lines, then `Skills` and the names. Empty: `Nothing in this group.`
3. `Vouched for by other people` with `Confirmed by the people named, not by Yoma.` and one line per `{name, label}`: `{name}. {label}`.
4. `Self-declared` with `From {first}'s own account, not checked`, each entry as a title, its months and its lines.
5. The notice `Not operated by Yoma or UNICEF. Yoma recorded these items; this page shows what Yoma holds, it does not vouch for the person.`
6. **Check again**, a link to the same page styled as a 44 px pill.
7. Footer: `Who can see this: anyone with the link`; `Student prototype. Not operated by Yoma or UNICEF. Record signed by YoCard, not by Yoma.`; in sample mode `The people shown are fictional sample accounts.`; `Signed record (JSON)` and `Signing key`.

## 8. Copy (new keys in `cv-copy.js`, `COPY.en`)

| Key | Text |
| --- | --- |
| `yoidQrTitle` | `My Yo-ID QR` |
| `yoidQrNote` | `A code an employer scans to see what Yoma recorded for you, who vouched for you, and what you said yourself.` |
| `yoidQrMade` | `Code {code}. Valid until {date}.` |
| `yoidQrMake` | `Make my QR` |
| `yoidQrMaking` | `Making your QR` |
| `yoidQrShow` | `Show my QR` |
| `yoidQrRevoke` | `Revoke` |
| `yoidQrDone` | `Your QR is ready.` |
| `yoidQrPoint` | `Point your camera at this code` |
| `yoidQrAlt` | `Your Yo-ID QR code` |
| `yoidRevokeTitle` | `Revoke your Yo-ID QR?` |
| `yoidRevokeCopy` | `Anyone who scans it will see that you revoked it. You can make a new one at any time.` |
| `yoidRevokeDone` | `QR revoked. The page behind it now says so.` |
| `errYoidQr` | `The QR could not be made. Try again in a moment.` |
| `yoidCheckTitle` | `Yo-ID check` |
| `yoidCheckLead` | `{first} shared this page from their Yo-ID. It shows what Yoma recorded for them, who vouched for them, and what they said themselves.` |
| `yoidCheckRead` | `Read from Yoma on {date}. Valid until {until}.` |
| `yoidSelfNote` | `From {first}'s own account, not checked` |
| `yoidCheckNotice` | `Not operated by Yoma or UNICEF. Yoma recorded these items; this page shows what Yoma holds, it does not vouch for the person.` |
| `yoidCheckAgain` | `Check again` |
| `yoidVouchLine` | `{name}. {label}` |
| `yoidCheckExpired` | `This Yo-ID QR has expired. Ask the person for a new one.` |
| `yoidQrRevoked` | `The person revoked this QR on {date}. Do not rely on it.` |
| `yoidCheckMissing` | `There is no Yo-ID check with this code.` |

Reused as they are: `checkConfirmed`, `checkConfirmedNote`, `checkVouched`, `checkVouchedNote`, `checkSelf`, `checkSkillsLabel`, `checkNone`, `checkBad`, `checkJson`, `checkKey`, `verifyCode`, `verifyUntil`, `showWho`, `withdrawAction`, `errWithdraw`, `errWithdrawSecret`, `errWithdrawnAlready`, `footerFictional`, `errVerifyLine`, `errVerifyReview`.

## 9. Routes

- `POST /api/yoid/qr` `{sessionId, cv?}` → `{checkId, code, url, qrSvg, expiresAt, withdrawSecret}`; `url` is `<YOCARD_PUBLIC_URL>/yoid-check/<checkId>`.
- `POST /api/yoid/qr/:id/withdraw` `{withdrawSecret}` or `{sessionId}` → `{checkId, withdrawnAt}`; 404 unknown, 403 wrong secret or another person's session, 410 already withdrawn.
- `GET /yoid-check/:id` the page; `GET /yoid-check/:id.json` the signed record. 405 for other methods.

All three are mounted only with a sign key and a store, as the CV check routes are. Stored under `data/cards/yoid-checks/` (git-ignored).

## 10. Shell changes

- `yoid.js`: `views.qrCard(qr)` renders the Overview card; `qrDialogHTML(qr)` the dialog body; `makeQr()`, `showQr()`, `revokeQr()`; the `yoid.qr` key read on sign-in for the same person only and removed on sign out, switch or revoke; the user drawer gets the pill `My Yo-ID QR`. The shell spec's "one key in sessionStorage" becomes two keys, both dropped on sign out; `tests/yoid-shell.test.cjs` says so.
- `app.js`: `window.YoCVApp.checkCv()` returns `{experience}` from `buildCv` when it holds a line, else `null`. One export, outside the final CV screen.
- `index.html`: `<dialog id="yoid-qr-dialog">`.
- `styles.css`: the card's button row and the dialog image reuse `.show-qr-img`; nothing new below the 14 px floor.

## 11. Tests

- `tests/yoid-qr.test.cjs`: the route makes a signed check whose JSON verifies; Thandi's page lists her completions, credentials and Yoma skills under Confirmed from Yoma, her customer vouch under Vouched for by other people with the label, and `Nothing in this group.` under Self-declared; with a reviewed session and `cv.experience` the line appears under Self-declared and a forged bullet is refused; without `cv` the reviewed entry's own words appear; Sipho's page answers 200 with his first name and three empty blocks; no phone, email, town, date of birth or ID number in the HTML or the JWT; withdraw by secret and by session, 403 for another session, 410 once withdrawn, the page then says revoked; a second QR withdraws the first; expiry after 90 days; 404 for an unknown id; the page is under 40 KB, has no `<script>`, loads Nunito, carries the honesty strings and the notice, and never says that Yoma verified anything; 405 on POST to the page.
- `tests/yoid-tabs.test.cjs`: `views.qrCard` grey and purple states.
- `tests/yoid-flows.test.cjs`: Make my QR stores `yoid.qr`, a reboot with the same person keeps it, Switch account and sign out drop it, Revoke posts the secret.
- `tests/yoid-shell.test.cjs`: the dialog exists, two keys, `checkCv` exported.
- `tests/yocv-copy.test.cjs`: the section 8 strings verbatim.
- `tests/cv-verify.test.cjs` stays green after the helper is lifted out of `buildCheck`.

## 12. Calls made (while building)

- Self-declared without a CV shows the reviewed entries' `what` answers, one line each; the place and the other answers stay out.
- Withdraw by `sessionId` added beside the secret (section 5, step 6) so Revoke works after a reload in the demo.
- One live check per person rather than per session, since a reload opens a new session.
- The employer page is a document of its own (`yoidCheckPage`), not `flowPage`, because it needs the band and the Yoma fonts; the footer strings are the ones `tests/helpers/honesty.cjs` checks.
