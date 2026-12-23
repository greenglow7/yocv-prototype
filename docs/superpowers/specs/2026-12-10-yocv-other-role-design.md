# YoCV: an "Other" role the person types

**Date:** 2026-12-10. **Status:** approved by the owner in conversation ("push"), short design for a small change.

## Intent

Step 1 asks "Which role are you working towards?" and offers sixteen roles from `data/role-skills.json`. A young person aiming at a job the list does not cover is stuck: the browser refuses Continue and the server refuses the review for any other role. The owner wants the list kept and an **Other** choice added, where the person types the role they want to apply for.

## What exists today

- The browser (`app.js`, `roleHTML`, the `to-work` action) accepts only a listed role online. Offline it already shows a typed role box ("The role you are working towards", up to 60 characters, `data-role-text`).
- The server checks `role` against the keys of `role-skills.json` on `GET /api/cv/menu`, `POST /api/cv/review`, the webhook `POST /api/cv/draft` and `GET /api/yoma/opportunities`.
- A listed role brings three things: a one-line description, a Yoma skill menu (which feeds **Add a skill** on Review), and keyword searches for Yoma learning opportunities on the CV page. None exist for a role Yoma has no entry for.
- The role reaches the model as one line, `Target role: …` (`server/providers/schema.js`), and `core.maskNames` keeps the role's words out of name masking.

## Goals

- A person can pick **Other** and type any role, 2 to 60 characters, and go on to a CV for it, online and offline.
- The typed role is checked like the other typed answers before it reaches the model or an employer page: length, no contact details, no digits.
- Nothing changes for the sixteen listed roles.

## Non-goals

- No suggestions, spell-check or matching of a typed role to a listed one.
- No new skill lists: a typed role has no Yoma skill menu. Skills come from the record and the person's own words.
- No translation; English only, like the rest of YoCV.

## Anti-goals

- A typed role that smuggles a name or number into the prompt or onto the employer page. Digits and contact details are refused; a personal name cannot be detected and is noted as a known limit, the same limit the work title already has.

## Approaches considered

1. **Other in the dropdown, then a text box** (chosen). The list stays first and keeps its descriptions and menus; one extra option and one box. Smallest change, matches the offline box that already exists.
2. A combobox (`<datalist>`) where the person types and the list suggests. One control, but phones render datalists poorly, the per-role description and menu are lost on a pick, and the server would still need the typed-role rule. Dropped.
3. A separate "My role is not listed" link under the dropdown. Same plumbing as 1 with one more control to explain. Dropped.

## The design

### Step 1 (browser, `app.js`, `cv-copy.js`)

- The role `<select>` gets a last option, value `__other__`, label **Other (type it in)**.
- Choosing it sets `ui.roleOther = true`, clears `state.role`, and reveals a text input `#role-other` with `data-role-text` (the offline handler already stores `el.value.trim()` into `state.role`), `maxlength="60"`, label **Type the role you are working towards**, and the help line **Yoma has no skill list for a role you type, so the skills on your CV come from your record.** The description line and the menu line are not shown.
- Choosing a listed role again sets `ui.roleOther = false` and behaves as today.
- Whenever `state.role` is not listed and not empty (a re-render within the page; no CV state survives a reload), **Other** shows selected with the box filled.
- Continue is enabled once the typed role has 2 or more characters. The `to-work` action accepts a listed role, or a typed role that passes `typedRoleOk` (2 to 60 code points, no `core.contactsIn`, no `core.numbersIn`); otherwise it shows **Type the role you are working towards, 2 to 60 characters, with no phone number or email.** (`errRoleTyped`) under the box.
- `loadMenu` does not fetch for a typed role.

### Server (`server/cv/menu.js`, `server/cv/routes.js`, `server.js`)

- `roleOf(value, {roleSkills, core})` in `menu.js`: returns the listed name when `value` is a key of `roleSkills`; else the trimmed text when it is a string of 2 to 60 code points with no contact details and no digits; else `null`.
- `GET /api/cv/menu`, `POST /api/cv/review`, the webhook `POST /api/cv/draft` and `GET /api/yoma/opportunities` use `roleOf` in place of the key check. A `null` answers 400 `invalid_input` on `role` with `errRoleTyped`; a listed role keeps `errRole` behaviour unchanged for an empty or missing value.
- The menu route answers a typed role with `{menu: [], source: 'none'}`. The review's `buildSkillMenu` already returns an empty menu for an unknown role, so **Add a skill** stays hidden with no further change.
- Opportunities for a typed role search one phrase, the typed role itself, lower-cased.
- The draft prompt is unchanged: the typed role goes in as `Target role: …`.
- The Yo-ID QR check already carries the session's role to the employer page; a typed role appears there as typed.

### Copy (`cv-copy.js`)

New keys: `roleOther`, `roleOtherLabel`, `roleOtherHelp`, `errRoleTyped`. Existing keys are unchanged, including `errRole` and the offline pair.

### Tests

- `tests/cv-roles.test.cjs`: `roleOf` accepts a listed name, a typed role, trims; refuses one character, 61 characters, a phone number, an email, digits, a non-string.
- `tests/cv-routes.test.cjs`: the review accepts a typed role and drafts for it with an empty menu; refuses a role with a phone number on field `role` with `errRoleTyped`; the menu route answers a typed role with an empty menu.
- `tests/cv-webhook.test.cjs`: the line that expected `Astronaut` refused now expects a role with digits refused.
- `tests/server.test.cjs`: opportunities for a typed role search the typed phrase.
- `tests/cv-app.test.cjs`: the select carries the `__other__` option; the Other box, its help and `errRoleTyped` are wired; `loadMenu` skips a typed role.
- `tests/yocv-copy.test.cjs`: the four new keys exist.
- Browser walk at 375 px: pick Other, type a role, Continue, review, CV page with the opportunities block for the typed words, the QR employer page showing the role; recorded in `docs/testing-log.md`.

## Left to the builder

- Exact markup and class names, following `roleHTML` and the offline box.
- Where `typedRoleOk` lives in the browser (a small function in `app.js` next to `roleHTML`, using `core.contactsIn` and `core.numbersIn`, which `app.js` reaches as `C`).

## Known limits

- Name masking before the model call keeps a listed role's words unmasked; for a typed role it keeps none, so the person's own text cannot exempt a third party's name (`maskRole` in `server/cv/draft.js` and `rewrite.js`, set by `routes.js`; added after the branch review).

- A personal name typed as part of a role is not detected, as with the work title. The person sees their own text on the CV and the employer page, so it stays theirs to check.
