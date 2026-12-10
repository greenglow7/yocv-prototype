# YoCV "Other" role Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Step 1's role dropdown gains an **Other** choice where the person types a role of their own, accepted by the browser and the server after the same checks as the other typed answers.

**Architecture:** One server helper `roleOf` decides what a role is (a listed name, or typed text that passes the checks) and replaces the key check on the four routes that take a role. The browser adds one option and one text box to `roleHTML`, reusing the offline box's `data-role-text` handler, and skips the menu fetch for a typed role. No prompt, rule or skill-list changes.

**Tech Stack:** Vanilla JS, Node 20 built-ins, `node --test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-10-yocv-other-role-design.md`

## Global Constraints

- Work in the worktree `.claude/worktrees/yocv-other-role` on branch `yocv-other-role` (off main c2c7b0f). Commit per task. Never push.
- Tests first: write the failing test, run it, implement, run it green. `npm test` must end `fail 0` (749 tests + the new ones, 2 skipped).
- The typed-role rule everywhere: a string, trimmed, 2 to 60 code points (`points` in `server/cv/routes.js` counts code points; the browser uses `len` in `app.js`), no `core.contactsIn` hits, no `core.numbersIn` hits.
- Copy strings, verbatim: `roleOther` = `Other (type it in)`; `roleOtherLabel` = `Type the role you are working towards`; `roleOtherHelp` = `Yoma has no skill list for a role you type, so the skills on your CV come from your record.`; `errRoleTyped` = `Type the role you are working towards, 2 to 60 characters, with no phone number or email.` Existing keys are unchanged, `errRole` and `errRoleOffline` included.
- Honesty strings untouched (AGENTS.md rule 3). No real names, numbers or emails in code, tests or docs. Names and numbers never go to a model: digits in a typed role are refused.
- Select option value for Other is the literal `__other__`. The text box id is `role-other`.
- The draft prompt (`server/providers/schema.js`) is not changed.

## Review Focus

1. A role of exactly 2 characters ("IT") passes; exactly 61 fails; surrounding spaces are trimmed before counting. Pinned in Task 1.
2. A typed role equal to a listed name but in another case ("hairdresser") is accepted as typed text, not mapped to the listed role, so it gets no menu; the person still reaches a CV. Pinned in Task 1.
3. A restored session with a typed role (page reload on Step 1) shows Other selected and the box filled, and Continue works. Pinned in Task 3.
4. Switching from Other back to a listed role clears the typed text so a stale typed role cannot be sent. Pinned in Task 3.
5. Opportunities for a typed role whose search returns nothing answer the normal empty shape, not 400. Pinned in Task 2.

---

### Task 1: `roleOf` on the server

**Files:**
- Modify: `server/cv/menu.js`
- Test: `tests/cv-roles.test.cjs`

**Interfaces:**
- Produces: `roleOf(value, {roleSkills, core}) -> string | null`, exported from `server/cv/menu.js` beside `buildSkillMenu` and `roleList`. Returns the listed key unchanged when `value` is a key of `roleSkills`; else the trimmed string when it is a string of 2 to 60 code points with `core.contactsIn(t).length === 0` and `core.numbersIn(t).length === 0`; else `null`. Code points are counted with `[...t].length`.

- [ ] **Step 1: Write the failing tests** at the end of `tests/cv-roles.test.cjs`

```js
const core=require('../core.js');
test('roleOf keeps a listed role and accepts a typed one after the checks',()=>{
  const {roleOf}=require('../server/cv/menu.js');
  const rs=require('../data/role-skills.json'),opt={roleSkills:rs,core};
  assert.equal(roleOf('Hairdresser',opt),'Hairdresser');
  assert.equal(roleOf('  Drone pilot  ',opt),'Drone pilot');
  assert.equal(roleOf('IT',opt),'IT');
  assert.equal(roleOf('hairdresser',opt),'hairdresser','another case is typed text, not the listed role');
  assert.equal(roleOf('A'.repeat(60),opt),'A'.repeat(60));
  for(const bad of ['','A','A'.repeat(61),'Call me on 0712345678','agent at a@b.co','Shift 2 lead',42,null,undefined,['Tailor']])assert.equal(roleOf(bad,opt),null,String(bad));
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test tests/cv-roles.test.cjs`
Expected: FAIL, `roleOf is not a function`.

- [ ] **Step 3: Implement `roleOf` in `server/cv/menu.js`** and add it to `module.exports`. A one-line comment above it: typed roles are the person's own words and get the typed-answer checks.

- [ ] **Step 4: Run it green**

Run: `node --test tests/cv-roles.test.cjs`
Expected: PASS, every test in the file.

- [ ] **Step 5: Commit**

```bash
git add server/cv/menu.js tests/cv-roles.test.cjs
git commit -m "feat(yocv): roleOf accepts a typed role after the typed-answer checks"
```

---

### Task 2: the four routes take a typed role

**Files:**
- Modify: `server/cv/routes.js` (the `menu`, `review` and `draft` functions), `server.js` (the `opportunities` function), `cv-copy.js` (`errRoleTyped` only, under the other `err*` keys)
- Test: `tests/cv-routes.test.cjs`, `tests/cv-webhook.test.cjs`, `tests/server.test.cjs`

**Interfaces:**
- Consumes: `roleOf` from Task 1. `routes.js` already receives `core` and `roleSkills`; `server.js` `createApp` already receives `core` and `roleSkills`.
- Produces: `GET /api/cv/menu?role=<typed>` → 200 `{menu:[],source:'none'}`; `POST /api/cv/review` and `POST /api/cv/draft` accept a typed role and store it as `s.role`; a role that `roleOf` refuses answers 400 `invalid_input`, `fields:['role']`, message `errRoleTyped`; an absent or empty role keeps answering `errRole`. `GET /api/yoma/opportunities?role=<typed>` searches one phrase, the typed role lower-cased.

- [ ] **Step 1: Add the copy key** `errRoleTyped` to `cv-copy.js` next to `errRole` (value in Global Constraints).

- [ ] **Step 2: Write the failing route tests**

In `tests/cv-routes.test.cjs`, after the existing review tests, using `thandiSession`, `raw`, `ok`, `include` and `entry` from the file:

```js
test('a typed role is accepted on review and the menu, and refused when it carries a number',async()=>{
  const {base,sessionId}=await thandiSession();
  const r=await ok(await raw(base,'/api/cv/review',{sessionId,role:'Drone pilot',include,entries:[entry]}));
  assert.equal(r.entries.length,1);
  const menu=await (await fetch(base+'/api/cv/menu?role=Drone%20pilot')).json();
  assert.deepEqual(menu,{menu:[],source:'none'});
  const res=await raw(base,'/api/cv/review',{sessionId,role:'Shift 2 lead',include,entries:[entry]});
  assert.equal(res.status,400);
  const e=(await res.json()).error;
  assert.deepEqual([e.fields,e.message],[['role'],'Type the role you are working towards, 2 to 60 characters, with no phone number or email.']);
  const empty=await raw(base,'/api/cv/review',{sessionId,role:'',include,entries:[entry]});
  assert.equal((await empty.json()).error.message,'Choose one of the listed roles.');
});
```

In `tests/cv-webhook.test.cjs` line 31, replace `role:'Astronaut'` with `role:'Shift 2 lead'` (a typed role with a digit, still refused on `['role']`).

In `tests/server.test.cjs`, after the opportunities tests, following their `fakeYoma` and `boot` pattern:

```js
test('GET /api/yoma/opportunities searches a typed role as one phrase',async()=>{
 const yoma=fakeYoma({opportunities:{}});
 const {base}=await boot({yoma});
 const json=await (await fetch(base+'/api/yoma/opportunities?role=Drone%20Pilot')).json();
 assert.deepEqual(yoma.calls.searches,['drone pilot']);
 assert.deepEqual([json.items,json.matchedQuery,json.unavailable],[[],null,false]);
 assert.equal((await fetch(base+'/api/yoma/opportunities?role=Shift%202%20lead')).status,400);
});
```

- [ ] **Step 3: Run them and watch them fail**

Run: `node --test tests/cv-routes.test.cjs tests/cv-webhook.test.cjs tests/server.test.cjs`
Expected: the three new assertions fail (400 on the typed role; the webhook line passes already since a digit role is refused either way; the opportunities test gets 400).

- [ ] **Step 4: Implement.** In `routes.js` import `roleOf` from `./menu.js`; in `menu`, `review` and `draft` replace the key check with `const role=roleOf(body.role,{roleSkills,core}); if(role===null)return invalid(res,['role'],body.role?COPY.errRoleTyped:COPY.errRole);` (for `menu`, read the query parameter instead of `body.role`; answer `{menu:[],source:'none'}` when `role` is not a key of `roleSkills`). Use `role` where `body.role` was used afterwards. In `server.js` `opportunities`, do the same with `MESSAGES.role` for an empty value and `COPY` is not loaded there, so add `roleTyped:'Type the role you are working towards, 2 to 60 characters, with no phone number or email.'` to its `MESSAGES`; phrases for a typed role are `[role.toLowerCase()]`.

- [ ] **Step 5: Run green, then the whole suite**

Run: `node --test tests/cv-routes.test.cjs tests/cv-webhook.test.cjs tests/server.test.cjs`
Expected: PASS.
Run: `npm test`
Expected: `fail 0`.

- [ ] **Step 6: Commit**

```bash
git add server/cv/routes.js server.js cv-copy.js tests/cv-routes.test.cjs tests/cv-webhook.test.cjs tests/server.test.cjs
git commit -m "feat(yocv): the role routes accept a typed role"
```

---

### Task 3: Other in the browser

**Files:**
- Modify: `app.js` (`roleHTML`, `recordStep`'s Continue condition, `loadMenu`, the `change` handler for `data-role-pick`, the `to-work` action, `ui` defaults), `cv-copy.js` (`roleOther`, `roleOtherLabel`, `roleOtherHelp`)
- Test: `tests/cv-app.test.cjs`, `tests/yocv-copy.test.cjs`

**Interfaces:**
- Consumes: `errRoleTyped` from Task 2; `C.contactsIn`, `C.numbersIn` (already on `window.YoCV`).
- Produces: `typedRoleOk(role) -> boolean` in `app.js` next to `roleHTML`; `listed(role) -> boolean` (`cfg.roles.some(r=>r.name===role)`); `ui.roleOther` boolean, default `false`.

- [ ] **Step 1: Write the failing tests**

In `tests/yocv-copy.test.cjs`:

```js
test('the Other role keys hold their spec values',()=>{
  const want={roleOther:'Other (type it in)',roleOtherLabel:'Type the role you are working towards',roleOtherHelp:'Yoma has no skill list for a role you type, so the skills on your CV come from your record.',errRoleTyped:'Type the role you are working towards, 2 to 60 characters, with no phone number or email.'};
  for(const [k,v] of Object.entries(want))assert.equal(COPY.en[k],v,k);
});
```

In `tests/cv-app.test.cjs`, following the file's `read('app.js')` string tests:

```js
test('Step 1 offers Other with a typed-role box, checks it, and skips the menu for it',()=>{
  const s=read('app.js');
  assert.ok(s.includes('<option value="__other__"'),'the Other option');
  assert.ok(s.includes('id="role-other"')&&s.includes('data-role-text'),'the box reuses the typed-role handler');
  assert.ok(s.includes('copy.roleOtherHelp')&&s.includes('copy.roleOtherLabel')&&s.includes('copy.errRoleTyped'));
  assert.ok(/function typedRoleOk\(/.test(s)&&s.includes('C.contactsIn')&&s.includes('C.numbersIn'),'the typed-role rule');
  assert.ok(/ui\.roleOther=false;state\.role=''/.test(s.replace(/\s+/g,''))||/roleOther=false/.test(s),'a listed pick clears the typed role');
  assert.ok(/function loadMenu\(role\)\{\s*if\([^)]*!listed\(role\)/.test(s),'no menu fetch for a typed role');
});
```

- [ ] **Step 2: Run them and watch them fail**

Run: `node --test tests/cv-app.test.cjs tests/yocv-copy.test.cjs`
Expected: both new tests FAIL.

- [ ] **Step 3: Implement in `app.js` and `cv-copy.js`.**
  - Copy: the three keys (values in Global Constraints).
  - `ui.roleOther:false` in the `ui` defaults (line 17 area).
  - `const listed=role=>!!cfg&&cfg.roles.some(r=>r.name===role);` and `function typedRoleOk(role){const t=String(role||'').trim(),n=len(t);return n>=2&&n<=60&&!C.contactsIn(t).length&&!C.numbersIn(t).length;}`.
  - `roleHTML`: `const other=ui.roleOther||(!!state.role&&!listed(state.role));` the select gets `<option value="__other__" ${other?'selected':''}>${E(copy.roleOther)}</option>` last; when `other`, render after the select `<label class="field-label" for="role-other">${E(copy.roleOtherLabel)}</label><input id="role-other" data-role-text maxlength="60" value="${E(state.role)}"><p class="field-help">${E(copy.roleOtherHelp)}</p>` and no description or menu line.
  - `change` handler: `if(el.dataset.rolePick!==undefined){if(el.value==='__other__'){ui.roleOther=true;state.role='';render();document.querySelector('#role-other')?.focus();}else{ui.roleOther=false;state.role=el.value;render();loadMenu(state.role);}}`.
  - `input` handler for `data-role-text` already stores the trimmed value; add after it, when `ui.roleOther`, a re-render of the footer's Continue disabled state (simplest: `rerender()` is too much on each keystroke; instead toggle `view.querySelector('[data-action="to-work"]').disabled=!state.role`).
  - `recordStep`: Continue disabled when `!state.role` (unchanged).
  - `to-work`: `const ok=state.offline?!!state.role:!!state.record&&(listed(state.role)||typedRoleOk(state.role)); if(!ok){showError(state.offline?copy.errRoleOffline:ui.roleOther||!listed(state.role)&&state.role?copy.errRoleTyped:copy.errRole,state.offline?'role-offline':ui.roleOther?'role-other':'role');return;}`.
  - `loadMenu`: first line `if(state.offline||!role||!listed(role)||ui.menus[role])return;`.

- [ ] **Step 4: Run green, then the whole suite**

Run: `node --test tests/cv-app.test.cjs tests/yocv-copy.test.cjs`
Expected: PASS.
Run: `npm test`
Expected: `fail 0`.

- [ ] **Step 5: Commit**

```bash
git add app.js cv-copy.js tests/cv-app.test.cjs tests/yocv-copy.test.cjs
git commit -m "feat(yocv): an Other role the person types on Step 1"
```

---

### Task 4: docs

**Files:**
- Modify: `docs/testing-log.md` (a new dated section with the browser-walk rows the controller fills in), `handover/README.md` only if it lists the role list as closed (check with `grep -n "role" handover/README.md`; leave it if not).

- [ ] **Step 1: Add the section** `## 2026-12-10: an Other role` to `docs/testing-log.md` with a table of rows: Other picked and a role typed at 375 px; a role with a phone number refused under the box; reload on Step 1 keeps Other and the text; switching back to a listed role clears the text; Review for a typed role shows skills from the record and no Add a skill; the CV page's opportunities block names the typed role; the QR employer page shows the typed role. Result column `To run` for the controller to fill.

- [ ] **Step 2: Commit**

```bash
git add docs/testing-log.md
git commit -m "docs(yocv): testing-log rows for the Other role"
```
