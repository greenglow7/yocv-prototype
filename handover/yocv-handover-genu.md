# YoCV handover for Generation Unlimited and the Yoma team

Independent student prototype. Not operated by Yoma or UNICEF.

Date of this document: 2026-12-22. Repository: `https://github.com/greenglow7/yocv-prototype`. Start in the `handover/` folder.

This document stands alone. It is written for a GenU programme lead and a Yoma developer who will not have the team in the room. It says what YoCV is, what you receive, how to run it on a laptop, how to run it on GenU's own model, how the catalogue of prompts, rubrics and tests works, what it costs, what is live and what is mocked, how it would go into Yoma, and what comes next. Every statement about the prototype is taken from the repository's files, and Appendix C names them. Six kinds of statement are not: the action points from the final deliverables call of 11 December 2026, quoted in sections 4, 5, 6, 8, 12 and 13; the owner roles in section 12, given by organisation or role; the GPT-6 Luna attribution in section 9, which comes from the team's deck notes; the proposal in section 8 of what a first owner console would show; the install and Windows commands in section 3 marked as this document's addition; and the `npm test` totals in sections 2 and 8, taken from a run on the merged branch on 2026-12-23, not from a file. Each is marked where it appears. Where the repository is silent, this document says so.

**If you are holding the deck's Cost and Handover slide.** The three cost boxes are worked through in section 9. The chevron GenU Alignment (code and setup instructions, secure key storage, model switching) is sections 3 and 4. The chevron Catalog (prompts, rubrics and tests saved as files, with expected outputs; tests on unsupported CV claims, evidence labels and QR access) is section 7. The chevron Next Steps (what is live, what is mocked, what comes next: Yoma sign-in, YoID writes and one live model run) is sections 10 and 12.

One fact comes first because it shapes the rest. GenU has not chosen an AI provider. On the final deliverables call of 11 December 2026 the action point was recorded as "GenU and Yoma: choose which AI provider to use for pilots and set up the access keys", and GenU plans to test the prototypes in the DID AI sandbox, where some free AI tokens may cover the initial costs. The prototype is built so that one setting switches the model, and section 4 gives the exact configuration for each of the three hosted routes the repository ships, as equals, with no recommendation. The deck's cost slide names a "GPT-6 Luna budget", and that budget stays the priced figure in section 9: every cost figure in the repository is computed at two per-million prices (USD 0.10 in, 0.50 out), the prices the team used for GPT-6 Luna in its decks. The prototype has not been run on any hosted model. The only live runs so far were a local open model on a laptop. Whichever provider GenU picks, the first task after handover is one logged live run on it with the real token count.

Contents: 1 What YoCV is. 2 What you receive. 3 Quick start on a laptop. 4 Running YoCV on GenU's chosen model. 5 How a CV is made. 6 The QR employer check and the Yo-ID QR. 7 The catalogue. 8 The owner's view. 9 Cost. 10 Live, mocked, simulated. 11 Taking YoCV into Yoma. 12 Next steps and owners. 13 Security, privacy, consent and limits. 14 Open questions for GenU. Appendices A to C.

## 1. What YoCV is

**The problem.** A young person who has learnt on Yoma and worked informally has evidence spread across a learning record, a credential wallet and their own memory. A first CV usually either leaves the informal work out or overstates it. An informal employer has no way to tell which lines were confirmed by anyone.

**What YoCV does.** YoCV is Phase 4 (Workforce) of the four-phase journey. It turns what a young person has on Yoma, plus their own words, into a first CV. Every line on the CV carries a label that says who confirmed it. An informal employer can scan a QR code on the CV to check those labels.

**The four steps.** The on-screen names are:

1. **Your Yoma record.** The server reads the person's completed Yoma learning opportunities, the credentials in their Yoma wallet (only those Yoma has actually issued, not ones still pending), and the skills the person added to their own Yoma profile without a credential (Yoma calls these self-attested). They are shown under the label "Confirmed from Yoma" with the instruction "Tick what goes on your CV. Nothing here can be edited." The person picks a target role from a menu of 16 roles, or chooses the last option, "Other (type it in)", and types the role they are working towards (2 to 60 characters, no phone number, email or digits). A typed role has no Yoma skill list; the help line says so, and the skills on the CV then come from the person's record, their vouches and their own words. Section 5 has the detail.
2. **Your work.** The person describes one to three pieces of informal work in their own words, answering six short questions per piece. "Only your answers are used."
3. **Review.** The server drafts one or two CV lines per piece of work, with a model when one is configured and from templates otherwise. Every line is checked in code against the person's own answers. The lead reads "Check each line against your own words. Nothing goes on your CV until you accept it." Each line has Accept, Edit and Leave out.
4. **Your CV.** The CV paper, the exports (PDF, Word, text, evidence record), a fixed card of tips for online applications, the QR code for employers, a mocked application to a sample listing, the mocked "On your Yo-ID" list and live learning opportunities from Yoma.

**The evidence labels.** Each skill shows the label of its strongest source. The labels are exact and fixed in server code:

| Level | Source | Label on the CV |
| --- | --- | --- |
| S1 | A ticked Yoma completion or wallet credential that names the skill | Confirmed from Yoma |
| S2 | A live, shown YoVouch line (customer, worker or organisation referral) on the person's newest card | Vouched by a customer, confirmed by them, not by Yoma; or Vouched by another worker, confirmed by them, not by Yoma; or Referred by {organisation}, confirmed by them, not by Yoma |
| S3 | A quote from the person's interview answer that shows the skill | From your own account |
| S4 | Added by hand, or a self-attested Yoma credential names it | Self-stated |

A skill is never shown as confirmed on the strength of the person's own words, and more sources never move a skill up a level. On the employer's check page the own-words block is headed "Self-declared".

**The QR check.** In Step 4 the person makes a QR code. The server builds a signed record from its own session, not from the browser, and the QR opens a plain page on any phone with three blocks: Confirmed from Yoma, Vouched for by other people, Self-declared. The page never shows the person's phone, email or town. The record lasts 90 days and the person can withdraw it. Section 6 has the detail.

**Who it is for.** Young people with a Yoma record and informal work experience, and the informal employers who need a quick, honest check. The sample people are fictional personas. The lead persona is Halima Yusuf, a fictional 20-year-old who fixes phones at her aunt's stall in Kaduna Central Market and is shared across the team's four prototypes. Thandi Mokoena, a fictional hairdresser in Khayelitsha, Cape Town, is the Yo-ID QR persona.

## 2. What you receive

**The repository.** One Node server, no npm packages, no build step. Licence MIT. Three pieces share the server: YoCV (the CV), YoCard (a signed work card) and YoVouch (customer vouches). This document covers YoCV. The CV reads vouches from the YoCard and YoVouch stores for the S2 label, which is why they ship together.

**Folders that matter for YoCV.**

| Path | What it is |
| --- | --- |
| `index.html`, `app.js`, `core.js`, `cv-rules.js`, `cv-copy.js`, `yoid.js` | The Yo-ID shell and the four CV steps in the browser. `core.js` holds the masking, the checks and the paper, shared with the server. `cv-rules.js` holds the word lists. `cv-copy.js` is the English copy catalogue. |
| `server.js` | The HTTP server, static allowlist, `GET /api/status`, `GET /api/yoma/opportunities`. |
| `server/cv/` | Routes and sessions, the Yoma record, the draft pipeline, the checks, the skill levels, the role menu, the employer check, the Yo-ID check, the PDF and Word writers. |
| `server/providers/` | The model adapters: `azure-openai.js`, `openai-compatible.js` and `anthropic.js` (the three hosted routes, section 4), `local.js` (templates, sample mode), plus the prompt and schema in `schema.js`. |
| `server/yoma.js` | Read-only client of Yoma's public API with a one-hour cache. |
| `server/qr.js` | A QR code encoder written in the repository, with no outside library (standard ISO/IEC 18004, versions 1 to 10). |
| `data/role-skills.json` | The 16 roles and their skill menus and opportunity queries. A typed Other role has no entry here. |
| `data/journey.json` | The fictional listing Step 4 applies to. |
| `handover/` | The handover package (below). |
| `integration/yoma/` | The code files, in C# for Yoma's server and TypeScript for Yoma's web app, laid out at the paths they would take inside Yoma's own code repository; offered under GPL-3.0. |
| `integration/rapidpro/yocv-draft-flow.json` | A draft of a chat flow for RapidPro, a tool that runs question-and-answer conversations over WhatsApp and SMS. It asks the CV questions in a chat and sends the answers to this server. Untested. |
| `tests/` | The automated tests, run with `npm test`. |
| `docs/testing-log.md` | What was run by hand and what was not. |
| `.env.example` | Every configuration variable with a comment. |

**The handover folder.** `handover/README.md` is the starting place. Beside it: `prompts/` (six prompt files, `yocv-cv-bullets.md` is the YoCV one), `rubrics/cv-line-checks.md`, `test-cases/cv-lines.json`, `cost-estimate.md`, `qr-demo.md`, and this document. The prompts and the cost estimate are generated from the code by `npm run handover`; `npm test` fails while they are out of date.

**The C# pack.** `integration/yoma/` holds 35 files: 27 under `src/api/` (24 of them C#), 3 under `src/web/`, 3 under `docs/work/active/`, plus its README and licence note. Each file sits at the path it would take in Yoma's monorepo. Nothing is copied from Yoma's code. Nothing has been compiled or run against Yoma. Section 11 covers it.

**The RapidPro skeleton.** One flow, "YoCV draft", that asks nine questions and posts them to `POST /api/cv/draft`, then shows the returned line and asks the person to reply 1 to accept it or 2 to change their answers. Its own note reads "Skeleton. Untested against a RapidPro instance."

**The test suite.** Run online on 2026-12-23 on the merged branch with `npm test`, the suite printed:

```text
tests 759
pass 757
fail 0
skipped 2
```

The two skipped tests are the two that need a model key; they are skipped on purpose, not failing. Offline, `YOCV_LIVE_YOMA=0 npm test` also skips the two tests that need an internet connection to Yoma. The expected result is zero failures. No service runs the tests automatically when code changes (there is no continuous integration); whoever changes the code runs `npm test` themselves.

**Licence.** The repository is MIT (`LICENSE`). The files under `integration/yoma/` are offered under GPL-3.0 (`integration/yoma/LICENSE-NOTE.md`) for contribution to Yoma's GPL-3.0 repository. The README states the prototype is not endorsed by UNICEF or Yoma.

## 3. Quick start on a laptop

You need Node 20 or newer. There are no packages to install and no build step. Node is the program that runs the server. To see whether you have it, open a terminal (Terminal on a Mac, Command Prompt or PowerShell on Windows) and type `node --version`; the answer must begin with `v20` or a higher number. If the command is not found, install Node from the official Node.js download page, choose the LTS build, and open a new terminal. Step 1 also needs `git`; if `git --version` is not found, open the repository address in a browser, use the green Code button, choose Download ZIP, unpack it, and continue from `cd yocv-prototype` with the unpacked folder's name. (The repository says only "Node 20 or newer"; the install steps in this paragraph are this document's addition.) The repository does not state which operating systems were tested beyond macOS, nor whether Node 22 or 24 was tried; the last Yo-ID QR pass ran on Node 25.

**Step 1. Get the code and start the server.**

```bash
git clone https://github.com/greenglow7/yocv-prototype.git
```

```bash
cd yocv-prototype
```

```bash
npm start
```

`npm start` runs `node server.js` and serves `http://127.0.0.1:4173`. With no keys it runs in sample mode: CV lines come from local templates, and Yoma data is still read live from Yoma's public API (skill names, opportunity lists, opportunity details). Nothing else leaves the server. The startup banner prints the mode, the provider and the model. The footer of the page reads "Sample mode".

**Step 2. Open the pages.**

| Page | Address |
| --- | --- |
| The Yo-ID shell, signed in as Halima Yusuf | `http://127.0.0.1:4173` |
| The CV tab | `http://127.0.0.1:4173/#/cv` |
| Another sample person | `http://127.0.0.1:4173/?as=thandi` |
| Status check (a short block of text that says the mode, the model provider and whether Yoma is reachable) | `http://127.0.0.1:4173/api/status` |

A cold start signs in as Halima Yusuf. `?as=<id>` signs in as another person and drops the parameter from the address; the browser tab remembers the choice until the tab is closed (`sessionStorage`). The avatar menu has **Switch account**.

**The sample personas** are in `server/card/personas.json`. All are fictional:

| Id | Name | Note |
| --- | --- | --- |
| `halima` | Halima Yusuf | The YoCV persona, shared mock data of 2026-11-25; her YoID `yoid-ng-7f3a0123` is in `data/journey.json` |
| `thandi` | Thandi Mokoena | The Yo-ID QR and YoVouch persona, three customer vouches after seeding |
| `brian` | Brian Otieno | |
| `amara` | Amara Okafor | The Sample Skills Trust referral after seeding |
| `sipho` | Sipho Dlamini | |
| `lerato` | Lerato Molefe | |
| `bongani` | Bongani Dlamini | |

The CV paper of every sample account carries "Sample account: fictional, for demonstration" and the footer says "The people shown are fictional sample accounts."

**Step 3. Walk the four steps.** Open the CV tab. Tick Halima's record, choose **Solar installation assistant**, add her work ("Phone repair and sales", at Kaduna Central Market, "I fix phones and sell phone accessories at my aunt's stall in the market", daily, since 2024-11, about 20 customers a week, "Customers come back to me when their phone breaks again"). Review the lines, accept them, then **Continue to your CV**.

**Step 4. Seed the demo data (optional).** The vouches that give Thandi her S2 labels come from a seed script.

```bash
npm run seed:demo
```

It runs `node scripts/seed-demo.js [dataDir] [--old-code]`, with the data directory defaulting to `data/cards`. It writes the demo cards and vouches directly into the store (no HTTP request, no model call) and prints each card's private link. The demo pages (`/demo/phone`, `/demo/ivr`, `/demo/inbox`, `/demo/beat3`, `/demo/cv-rejected`) need the server started with `YOVOUCH_SIM=1`:

```bash
YOVOUCH_SIM=1 npm start
```

**Step 5. Run the tests.**

```bash
npm test
```

Offline:

```bash
YOCV_LIVE_YOMA=0 npm test
```

`YOCV_LIVE_YOMA` is for tests only and must be set in the shell, not in `.env`, because the tests read the process environment only. On Windows the `VARIABLE=value` prefix does not work. In Command Prompt run `set YOCV_LIVE_YOMA=0` and then `npm test` as two commands. In PowerShell run `$env:YOCV_LIVE_YOMA="0"` and then `npm test`. The README states only that the variable must be set first; these two commands are this document's addition.

**Reset.** The footer has a **Reset** button that clears the CV draft and keeps the person signed in. Sessions live in memory and vanish on restart. The only files YoCV writes are the signed checks under `data/cards/cv-checks/` and `data/cards/yoid-checks/`. To reset everything, stop the server and delete `data/cards/`; it is git-ignored and is recreated on the next start, with a new signing key. Deleting it invalidates every QR made before.

**Offline.** `index.html` can be opened straight from disk with no server. The footer then reads "Sample mode (offline)". Step 1 shows "Your Yoma record needs the YoCV server. You can still describe your work and build a CV." Steps 2 to 4 run in the browser on the same checks.

## 4. Running YoCV on GenU's chosen model

GenU has not chosen an AI provider. The action point from the final deliverables call reads "GenU and Yoma: choose which AI provider to use for pilots and set up the access keys", and a second one reads "GenU: test the prototypes in the DID AI sandbox, where some free AI tokens may cover the initial costs". This section is therefore provider-neutral. It recommends none of the routes below. Whichever GenU picks, the first task is one logged live run on it (What to log, at the end of this section).

The prototype talks to a model through one adapter layer in `server/providers/`. The model is chosen by configuration, never by code. The repository has three hosted-model adapters, Azure OpenAI, OpenAI-compatible and Anthropic, and a local template adapter for sample mode. None of the three has been run against a real hosted endpoint; all three are unit-tested against a fake API, and the Anthropic one was wire-checked against a fake Messages API on 2026-11-20. Every route is read from `.env` in the working directory or from the process environment; a process variable wins over `.env`.

**The DID AI sandbox.** GenU plans to test in the DID AI sandbox. Its API shape is not known to the team, and nothing in the repository names it. If the sandbox exposes an OpenAI-compatible `chat/completions` endpoint or an Azure OpenAI resource, Route 1 or Route 2 below applies as it is: point the base URL or endpoint, the key and the model or deployment name at the sandbox. If it exposes the Anthropic Messages API, Route 3 applies. If it exposes something else, a small adapter under `server/providers/` is needed; the three shipped adapters show the shape (a `complete()` function that takes messages and a schema, posts once, retries once, and maps errors to the codes in Timeouts below). Confirm the sandbox's API shape before the first run.

**The three routes, as equals.** The model id and deployment name are placeholders in angle brackets. Take the real values from the provider console GenU ends up with. Start from `cp .env.example .env`.

| | Route 1: Azure OpenAI | Route 2: any OpenAI-compatible endpoint | Route 3: Anthropic |
| --- | --- | --- | --- |
| Use when | GenU's deployment is an Azure OpenAI resource | The deployment exposes an OpenAI-style `chat/completions` endpoint, hosted by any vendor or inside GenU's own infrastructure | The deployment is Anthropic's Messages API |
| Selector | `MODEL_PROVIDER=azure` | `MODEL_PROVIDER=openai` | `MODEL_PROVIDER=anthropic` |
| Variables | `AZURE_OPENAI_ENDPOINT=https://<resource>.openai.azure.com`, `AZURE_OPENAI_API_KEY=<key>`, `AZURE_OPENAI_DEPLOYMENT=<deployment name>`, `AZURE_OPENAI_API_VERSION` (optional, default `2024-10-21`) | `OPENAI_BASE_URL=<base URL ending in /v1>`, `OPENAI_API_KEY=<key>`, `OPENAI_MODEL=<model id>`, `OPENAI_STRUCTURED_OUTPUT=json_schema` (or `json_object`) | `ANTHROPIC_API_KEY=<key>`, `ANTHROPIC_MODEL=<model id>` (default `claude-opus-5-5`), `ANTHROPIC_BASE_URL` (default `https://api.anthropic.com`) |
| What the adapter posts | `<endpoint>/openai/deployments/<deployment>/chat/completions?api-version=<version>` with an `api-key` header. With `AZURE_OPENAI_API_VERSION=v1` it posts to `<endpoint>/openai/v1/chat/completions` with the deployment name as `model` | `<OPENAI_BASE_URL>/chat/completions` with an `authorization: Bearer` header | `<ANTHROPIC_BASE_URL>/v1/messages` with an `x-api-key` header |
| Structured output | Always strict `json_schema` with `strict: true`; ignores `OPENAI_STRUCTURED_OUTPUT` | `json_schema` by default. If the endpoint rejects it, set `json_object`: the schema is then placed in the first system message after "Reply with one JSON object only. It must match this JSON Schema:", and the reply is checked against the same schema in code. Any other value stops the server at start with "OPENAI_STRUCTURED_OUTPUT must be json_schema or json_object." | `output_config` with `format: json_schema` and effort `low` |
| Output cap for the CV call | `max_tokens` 600 | `max_tokens` 600 | `max_tokens` 4,096, thinking tokens included |
| Banner provider name | `azure-openai` | `openai-compatible` | `anthropic` |
| Run against a real endpoint | No, no key was available | No hosted endpoint; run against a local open model on the build laptop (below) | No, no key was available; wire-checked against a fake API |

Two routes ship a vendor model name as a default: `ANTHROPIC_MODEL` (`claude-opus-5-5`) and `OPENAI_MODEL` (`gpt-4.1-mini`, Appendix A); `.env.example` also shows `gpt-4.1-mini` as the Azure deployment placeholder. Set the model or deployment explicitly on whichever route GenU picks, so the run is on the model GenU chose and priced.

**Start and confirm.**

```bash
npm start
```

The startup banner prints the mode, the provider name as in the table, the model name and the Yoma base URL. The footer of the page reads "Live AI · <model>". `GET /api/status` answers `mode` (`live` or `sample`), `provider`, `model` and `yoma {reachable, baseUrl, checkedAt}`. It does not test the model endpoint's reachability; only a review call does.

### The plain statement

The prototype has not been run on any hosted model, through any of the three routes. The only live model runs were a local open model (`qwen3.5:9b` through Ollama) on the build laptop, on 2026-11-19 and 2026-11-27, through Route 2 pointed at the local server, and those ran in a scratch harness with the provider timeout raised. No key for a hosted provider was available. Every token count and cost in this document is therefore an estimate or a budget, not a measurement on the model GenU will use. GenU has not chosen the provider. Whichever it picks, the first task after handover is one logged live run on it with the real token count (section 12).

### Key storage

- Keys are read from `.env` or the process environment on the server only. `.env` and `.env.*` are git-ignored (`.env.example` is the only one committed). `.env.example` holds placeholder values and empty keys.
- The configuration object is passed to the provider factory and never logged. The browser receives only mode, provider and model.
- Provider error messages are static plain-language strings that never embed a response body, so a key cannot leak through an error. The server logs only the error code and message on a failed request. A unit test asserts that no error message contains the key string.
- `data/cards/` (the ES256 signing key and the stored checks) is git-ignored.
- In the C# pack, the key is a placeholder in `appsettings.section.json` and the README says the real value goes in sops, one secret per environment.
- The repository holds no keys. A test walks every `.md` and `.json` file under `handover/` and fails if one holds a key-shaped string or a full phone number.

### Model switching

One setting. `MODEL_PROVIDER` set to `azure`, `anthropic`, `openai` or `local` wins, and the server refuses to start without that provider's values (for `azure`: `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY` and `AZURE_OPENAI_DEPLOYMENT`; for `anthropic`: `ANTHROPIC_API_KEY`; for `openai`: `OPENAI_API_KEY`, any value for a local server). The exact stop messages are "MODEL_PROVIDER=azure needs AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT.", "MODEL_PROVIDER=anthropic needs ANTHROPIC_API_KEY." and "MODEL_PROVIDER=openai needs OPENAI_API_KEY (any value for a local server, such as ollama)." Any other value stops the server with "MODEL_PROVIDER must be azure, anthropic, openai or local."

**Provider order.** When `MODEL_PROVIDER` is empty the server picks, in order: Azure OpenAI if its three values are set, else Anthropic (Claude) if `ANTHROPIC_API_KEY` is set, else the OpenAI-compatible endpoint if `OPENAI_API_KEY` is set, else local templates (sample mode). Set `MODEL_PROVIDER` explicitly for a pilot so that a leftover key cannot change the model.

**The local routes.** The same setting switches to these.

| Provider | Selector | Variables | State |
| --- | --- | --- | --- |
| Local model (Ollama or vLLM) | `MODEL_PROVIDER=openai` | `OPENAI_BASE_URL=http://localhost:11434/v1`, `OPENAI_API_KEY=ollama`, `OPENAI_MODEL=<local model>`, `OPENAI_STRUCTURED_OUTPUT=json_object` or `json_schema` | Run live on the build laptop with `qwen3.5:9b`; too slow for the 20 s timeout |
| Local templates | `MODEL_PROVIDER=local` | none | Sample mode, the default with no keys |

### Timeouts, retries and the in-flight limit

| Setting | Value | Where | Configurable |
| --- | --- | --- | --- |
| Provider call timeout | 20,000 ms | `server/providers/openai-compatible.js` | No |
| Retry | One retry after 1,500 ms on a network error, a failed body read, or HTTP 429, 500, 502, 503, 504 or 529 | same | No |
| Browser deadline per request | 30,000 ms, ends in a retryable "did not answer in time" error with a Retry button | `app.js` | No |
| In-flight model calls | 4 at once; a fifth answers 503 `busy`, "The server is busy, try again in a moment." | `server.js`, `server/cv/routes.js` | No |
| Sessions | In memory, 30 minutes from last use, at most 1,000 | `server/cv/routes.js` | No |
| Max output tokens | `complete()` default 900; CV bullets 600; rewrite 400; temperature 0.2 on the Azure OpenAI and OpenAI-compatible routes; `max_tokens` 4,096 with effort `low` and no temperature on the Anthropic route | `server/providers/openai-compatible.js`, `server/providers/anthropic.js` | No |

A timeout maps to `provider_timeout` (retryable, no automatic retry). 401 and 403 map to `provider_auth` (not retryable). A 400 that names a content filter and a `finish_reason` of `content_filter` map to `provider_bad_output` with the content-filter message (not retryable). A model refusal maps to `provider_bad_output` with the generic "could not be used" message (retryable) on the Azure OpenAI and OpenAI-compatible routes; on the Anthropic route a `stop_reason` of `refusal` maps to the content-filter message and is not retryable. Truncation (`finish_reason` `length`), non-JSON content and a reply that breaks the schema map to `provider_bad_output` (retryable). A `ProviderError` reaching a YoCV route is answered as HTTP 502 with the code, the message and the retryable flag. Asking for live mode on a server with no provider gives 502 `provider_not_configured`.

The testing log's open issue is that a model which reasons before it answers does not fit the 20 s timeout on a laptop. A hosted deployment is expected to answer well inside it, but that is untested. If GenU's deployment is slow, the timeout is a constant in code (`timeoutMs`), and making it configurable is listed as a later task.

### Structured output

The CV call asks for a strict JSON object named `yocv_cv_bullets`: `bullets` (each with `text`, `usedNumbers`, `sourceFields` from the enum title, what, forWhom, frequency, months, number, outcome, and `sourceQuote`) and, when a skill menu exists, `skills` (each with `name` from the menu enum and `sourceQuote`), with `additionalProperties: false`. There is no `maxItems` because Azure strict mode rejects it; the two-lines-per-entry limit is enforced in code after the reply. Every reply is checked against the same schema by the repository's own `matchesSchema` in both modes.

### What to log on the first live run

The repository asks for one logged live run with its real token count. Record, in `docs/testing-log.md`:

1. Date, provider name as the banner prints it, and the exact model id or deployment name.
2. Which route (Azure OpenAI, OpenAI-compatible or Anthropic), whether the endpoint was the DID AI sandbox, and which structured output mode.
3. The two live smoke tests: `npm test` with the key set runs `tests/live.test.cjs` and prints the provider and model used.
4. One full review through the page for Halima's phone repair entry: the lines returned, how many passed the checks, any refusal codes, and the `durationMs` from the evidence record.
5. The `usage` block (prompt and completion tokens) from the provider's console or from the raw response. The shipped server does not print token usage; the evidence record carries `durationMs` only.
6. Then update `MODELS` and `PRICES_AS_OF` in `scripts/export-handover.js` with the model's name and current per-million prices, so the cost file names the model GenU runs rather than a price class, run `npm run handover`, and run `npm test`.

## 5. How a CV is made

**The questions.** For each piece of work the person answers six questions: "What did you do?", "For whom, or where?", "How often, and for how long?", "A number you can stand behind", "What was better because of you?" and "Who could confirm this?". The entry also has a title ("The work in two or three words") and an optional place ("Town or area"). Limits per entry: title 2 to 60 characters, what 20 to 400, forWhom up to 80, place up to 60, outcome up to 200, number a whole number from 0 to 100,000 with a unit and a hedge chip ("exactly", "about", "at least"), months as `YYYY-MM` not after the current month. At most three entries.

**The role.** Step 1 offers the 16 roles from `data/role-skills.json` and a last option, "Other (type it in)". Choosing Other clears the role, shows a box labelled "Type the role you are working towards" (60 characters at most) with the help line "Yoma has no skill list for a role you type, so the skills on your CV come from your record.", and hides the description and menu lines. Continue is enabled as soon as the box is not empty. On Continue the typed role must pass `typedRoleOk` in `app.js` (2 to 60 characters, no phone number or email, no digits); otherwise the person reads "Type the role you are working towards, 2 to 60 characters, with no phone number or email." under the box. The server applies the same rule in `roleOf` in `server/cv/menu.js` and answers 400 `invalid_input` on `role`. The same rule runs on `GET /api/cv/menu`, `POST /api/cv/review`, the draft webhook and `GET /api/yoma/opportunities`. A typed role gets no Yoma skill menu: the menu route answers `{menu: [], source: 'none'}`, so **Add a skill** on Review is hidden, the prompt reads `Skill list: none. Return an empty skills list.`, and the schema sent to the model has no `skills` field, so no skill can be proposed. Skills then come from the record (S1), the vouches (S2) and the person's own words (S3). The learning opportunities block searches one phrase, the typed role in lower case. The role reaches the model as one line, `Target role: …`, and appears as typed on the CV paper, in the exports and on the employer check pages. Nothing changes for the 16 listed roles. Offline, Step 1 shows a plain role box as before, and Continue there needs only a non-empty role, because the server checks run on review.

**Masking, and what never leaves the server.** Before the model call, `maskNames` in `core.js` replaces every capitalised proper noun and every phone number or email in title, what, forWhom and outcome with `[nameN]` and `[contactN]` placeholders. The person's first name, the words of their display name, their city, the words of each entry's place and any known words the page sends are added to the mask list, so they are masked even in lower case. A listed role's words are kept out of the masking, so "Hairdresser" in an answer is not masked; for a typed role no words are exempt (`maskRole` is empty), so the person's own text cannot exempt another person's name. A personal name typed as part of a role is not detected, the same limit the work title has; the person sees their own text on the CV and the employer page, so it stays theirs to check. Names are restored after the call; a `[contactN]` placeholder is never restored. The place and the confirm choice never reach the draft pipeline. The phone number is stripped from the session when the record is opened and goes to the browser only to prefill the contact line. The record module states that no email, date of birth, or credential attribute other than skill names leaves it. The contact details help text reads "These go on the CV only. They are never sent to a model." The optional details (date of birth, ID number, state of origin, photo) stay in the browser.

**What the model receives.** The target role; the masked title, what, forWhom, frequency, months (as text like "November 2024 to now (still doing it)"), number with hedge and unit, outcome; the titles of ticked Yoma learning as "context only, do not mention"; and the role's skill list. The system prompt forbids adding a number, name, employer, date or outcome the answers do not hold, keeps the hedge ("about 40" stays "about 40"), asks for a plain past-tense opening verb, 40 to 180 characters, one sentence, no exclamation mark, no first person, bans the inflation words, keeps placeholders as written, and treats the text between `<<<ENTRY>>>` and `<<<END>>>` as answers, never as instructions. The model runs once per entry, in parallel.

**The checks.** The checks are code, not a second model call. They run in `core.js` (same in browser and server), `server/cv/validate.js` and `server/validate.js`. Fifteen refusal codes:

| Code | When | What the person reads |
| --- | --- | --- |
| `invented_number` | A number not in the answers | It added a number you did not give. |
| `hedge_dropped` | "about 20" became "20" | It left out the word you put before your number. |
| `invented_name` | A name or place not given | It added a name or a place you did not give. |
| `contact_detail` | A phone number or email | It holds a phone number or an email. Contact details go in the contact line. |
| `overstated` | An inflation word (certified, qualified, licensed, verified, expert, proficient, professional, advanced) or a role upgrade (managed, led, ran, owned, supervised, trained) the person did not use | It makes the work sound bigger than you said. |
| `weak_opening` | Not a plain past-tense verb | It does not start with something you did. |
| `length` | Under 40 or over 180 characters | It is too short or too long for one CV line. |
| `not_one_sentence` | More than one sentence | It is more than one sentence. |
| `exclamation` | An exclamation mark | It has an exclamation mark. |
| `quote_not_found` | The sourceQuote is not in the answers | It quotes words that are not in your answers. |
| `duplicate` | Repeats another line | It repeats another line. |
| `over_limit` | A third or later line for one entry | It goes past the number of lines one entry can have. |
| `skill_not_in_menu` | A skill not on the role's list | It names a skill that is not on the list for this role. |
| `skill_not_in_answer` | Emphasise a skill when no clause of the answer holds a word of it | Your answers do not mention that skill. |
| `instruction_needs_model` | Your own instruction in sample mode | A custom instruction needs a model. This server runs in sample mode. |

The sentences come from `cv-copy.js` (`reason_<code>`) and are repeated in the rubric. When every line for an entry is refused, the template built from the answers is shown and labelled "template wording". The rubric also lists what the checks do not catch: a first-person line passes; a lowercase name of another person is neither masked nor refused; a line can pass every check and still read badly, so the person's read-back and Accept is the last check; non-English lines pass through the English word lists unchanged.

**Labels.** Skills are combined in `server/cv/skills.js` from the Yoma record (S1), the live vouches on the person's newest card (S2), the interview quotes (S3) and hand-added or self-attested skills (S4). The model returns only a skill name from the menu and a quote, never a level or label. Every label is set in server code from the copy catalogue. A hand-added skill must be on the role menu and carries "Self-stated".

**Editing.** On the final screen a double-click on the paper or the **Edit CV** button turns the whole paper into one editable document under a bar reading "Editing your CV. What you type here is yours and is not checked." with **Done** and **Undo all changes**. Typed lines are not checked on the paper. After Done the changed bullets run through the checks in the background for the evidence record only, which gains a section "Edited by hand after generation". A hand-edited CV drops the current QR; making a new one sends the edited lines to the server, which refuses if any line fails the checks.

**Try another version.** Three kinds: Shorter, Emphasise a skill, Your own instruction (at most 200 characters, needs a model). One checked proposal per current line, shown as Current and Proposed; nothing changes until Accept. In sample mode Shorter returns the template variant. The instruction cannot add facts: names typed into it are never restored, so they fail the checks.

**The profile line** is built in code from the two strongest skills and the longest entry, never by a model.

**Exports.** The PDF (`POST /api/cv/pdf`, hand-written PDF 1.4 writer, Helvetica, A4) and the Word file (`POST /api/cv/docx`, a store-only zip writer, Arial 11 point) are made by server code from what is on the page, with no session, nothing stored and no model call. The text file (`YoCV-CV.txt`), the evidence record HTML and JSON are built in the browser with no server call. Every sample account's export carries "Sample account: fictional, for demonstration". The evidence record lists the answers, the numbers typed, who could confirm, every suggestion with its origin ("Suggested by the model" or "Built from the answers"), its quote and fields, the refused suggestions with codes, the profile line, the skills with their sources, other versions tried, and the mode label.

**Learning opportunities.** Step 4 reads `GET /api/yoma/opportunities?role=` live from Yoma's `POST /opportunity/search`, keeps up to four completable items, and labels the block "Live from Yoma", "From Yoma (cached)" or "Yoma unreachable". The intro says "These come from a keyword search of the public Yoma list for {role}, not from your record." When nothing matches, the block reads "No Yoma learning opportunities matched this role yet." Nothing records which roles get that answer (section 8).

**Tips for online applications.** The final deliverables call asked GenU to "add a tips section to YoCV on getting through employers' automated CV-screening tools (applicant tracking systems)". This build adds it, pending GenU's review of the wording. Step 4 shows a fixed card headed "Tips for online applications", between the export buttons and the QR card, in sample, live and offline mode. The intro reads "Some employers run CVs through screening software before a person reads them. These habits help a CV get through. They are general advice: nothing here was tested against any employer's software." Six tips follow: upload the Word file or paste the text file, since screening software reads text and not a photo or scan; use the job title from the listing as the target role, spelled as the listing spells it; keep the skill names as Yoma lists them; keep the one-column layout with plain headings, no photo and no tables; rename the file to the person's name and the role; and give the form the same facts as the CV. It is fixed text from `cv-copy.js` (`tipsHeading`, `tipsIntro`, `tipsList`), makes no model call, is English only, and is on the page only: it is hidden in print and is not on the CV paper, in the PDF, the Word file, the text file or the evidence record. It was not tested against any real screening tool. `tests/cv-tips.test.cjs` pins the wording, the placement and its absence from the exports.

**What is stored.** Sessions are in memory for 30 minutes from last use, capped at 1,000. "Nothing here is saved to disk." The only files YoCV writes are the signed checks (section 6). Every JSON answer is sent with `cache-control: no-store`.

## 6. The QR employer check and the Yo-ID QR

**How the CV check works.** `POST /api/cv/verify {sessionId, cv}` builds the check on the server from its own session: the learning lines from the session's Yoma record and the ticks stored at review, each skill's level and label from the session's own skills answer, every bullet re-run through `checkBullet` against a session entry. The browser's labels are never used. Each entry is matched by title to one session entry, used once; the months come from that session entry, never from the browser. An entry may carry at most five bullets, none repeated. The record holds `v`, `checkId`, `code`, `madeAt`, `expiresAt`, `sample`, `name`, `role`, `learning`, `skills` and `experience`, and nothing else of the person. A review must be finished first (409 `not_reviewed`), and a session may make at most five checks (429 `too_many_checks`).

**What is signed, and by whom.** The record is a compact JWS signed with ES256 (P-256) using YoCard's key, `iss` `yocard-prototype`, `sub` the check id. One key pair per server is created on first use and stored in `data/cards/.keys.json`. The public key is served at `GET /.well-known/jwks.json`. The signature proves the check is what this prototype published. It is signed by YoCard, not by Yoma. Every check page prints "Student prototype. Not operated by Yoma or UNICEF. Record signed by YoCard, not by Yoma." and "Who can see this: anyone with the link".

**What the page shows and hides.** `GET /cv-check/<id>` is a server-rendered page with no script, system fonts, working at 375 px. It shows the title "CV check", the name as printed on the CV with the role, "{name} shared this check. It shows what the YoCV prototype read from Yoma on {date}.", "Check code {code}. It should match the code printed on the CV." and "Valid until {date}." Then three blocks: **Confirmed from Yoma** ("Yoma has a record of these: learning completed and credentials issued by the organisations named."), **Vouched for by other people** ("Confirmed by the people named, not by Yoma.") and **Self-declared** ("In their own words. YoCV checked the wording against their answers. Nobody else has confirmed these lines."). It never shows the phone, email, town, the place of each piece of work, date of birth, ID number, state of origin, photo or profile line. `GET /cv-check/<id>.json` returns `{jwt, jwksUrl}`. The check code is the id's first eight hex characters in two groups of four, such as `4508-D33D`.

**Expiry and withdrawal.** A check lasts 90 days; after that the page reads "This CV check has expired. Ask the person for a new one." and the JSON answers 410. The signature is verified on every load; a bad record reads "This record could not be checked. Do not rely on it." `POST /api/cv/verify/<id>/withdraw {withdrawSecret}` marks it withdrawn; the page then answers 410 and reads "The person withdrew this check on {date}. Do not rely on it." The withdraw secret is 32 random hex characters; the server keeps only its SHA-256 hash and compares in constant time. The browser keeps the secret in page memory only, so a CV check can be withdrawn early only from the page that made it. Once the page closes, the check runs its 90 days. If the person changes the CV after making a QR, the QR is dropped with "You changed the CV after making the QR code. Make a new one." The check shows what Yoma said when it was made; nothing is re-read from Yoma when the employer scans.

**Verify or check.** The notes of the final deliverables call describe YoCV as "Adds a QR code that employers can scan to verify the CV". The page behind the QR does less than the word "verify" can suggest, and it says so. What it does: it shows which lines Yoma recorded (learning completed and credentials issued), which skills were vouched for by named people and which lines are the person's own words, each under its own heading, with the check code and the date the record was made. What it does not do: it does not verify the person's identity, since the record carries only the name as printed on the CV and the employer has no way to tie that to the person in front of them; it does not prove the work happened, since the Self-declared block is the person's own account, checked for wording against their answers and confirmed by nobody; it is signed by the prototype's key, not Yoma's, and every page says "Record signed by YoCard, not by Yoma"; and it does not re-read Yoma when scanned, so it shows what Yoma said on the day the record was made. The honest word for the page is "check", which is what it is called in the code and on the page.

**Show it on my phone.** A full-screen dialog titled "Show this to the employer" with the QR up to 320 px, the check code, and "Who can see this: anyone with the link. It never shows your phone, email or town." It makes no server call.

**The Yo-ID QR.** From the Overview card **My Yo-ID QR**, **Make my QR** posts to `POST /api/yoid/qr` with no CV steps first. The record holds every completion and credential Yoma holds, the skills on them, the distinct vouch sources `{name, label}` with no count, and the person's own lines (the accepted CV lines when the dashboard holds them, each re-checked; else each reviewed entry's own answer, left out whole when it holds a contact or a word of the place or town). Only the first name is copied. The employer page `GET /yoid-check/<id>` is in Yoma's look, under 40 KB, with the same three blocks and the notice "Not operated by Yoma or UNICEF. Yoma recorded these items; this page shows what Yoma holds, it does not vouch for the person." There is one live Yo-ID QR per person; making a new one withdraws the previous. **Revoke** posts to `POST /api/yoid/qr/<id>/withdraw`. The per-person map is in memory, so after a server restart an older Yo-ID QR cannot be revoked from the dashboard and runs to its 90 days; the shell says so and offers a new QR. Yo-ID checks are stored under `data/cards/yoid-checks/`.

**Phone demo.** You need a laptop and a phone on the same Wi-Fi, no keys. Replace `<your LAN IP>` below with your laptop's address on the Wi-Fi (`ipconfig getifaddr en0` on a Mac, `ipconfig` on Windows).

1. Seed the demo data so Thandi has vouches.

```bash
npm run seed:demo
```

2. Start the server so the phone can reach it, and so the QR encodes a reachable address.

```bash
HOST=0.0.0.0 YOCARD_PUBLIC_URL=http://<your LAN IP>:4173 YOVOUCH_SIM=1 npm start
```

3. On the laptop open `http://<your LAN IP>:4173/?as=thandi`, press **Make my QR**, scan it with the phone's camera, read the three blocks, press **Revoke**, reload the phone.
4. For the CV check, open `http://<your LAN IP>:4173/?as=halima#/cv`, build the CV (section 3), click **Make a QR code for employers**, then **Show it on my phone**. Scan it. Back on the laptop, **Withdraw this check**, then reload the phone.

Make the QR after the server has started with these values; a QR made before points at `127.0.0.1`. The real phone scan of the CV check passed on 2026-11-25. The Yo-ID QR has not been scanned by a real phone; every source in the repository says so. A 60 to 90 second phone recording of the demo is listed as "To add" in `handover/qr-demo.md` and does not exist.

**Test coverage.** `tests/cv-verify.test.cjs` and `tests/yoid-qr.test.cjs` cover making, verifying, expiring after 90 days and withdrawing a check. In the manual passes the QR rendered in the browser was decoded with `BarcodeDetector` to the exact URL (testing log, the YoCard pass of 2026-11-12 and the Show it on my phone pass of 2026-11-27), and 96 generated codes (versions 1 to 10, all error levels) were decoded by hand: by the implementer with macOS Vision and by the reviewer with an independent decoder and OpenCV. No automated test decodes a QR; `tests/qr.test.cjs` checks the encoder's structure.

**In Yoma.** The check would be signed with Yoma's key, written to the person's YoID so they can see and withdraw it from any device, and shared from the YoID mobile wallet's own QR screen. The Yo-ID QR is the shape that wallet screen would take. The repository does not state Yoma's key format, the YoID write API or the wallet presentation format; those are gaps.

## 7. The catalogue: prompts, rubrics, tests, expected outputs

Everything that decides what a model may say and what the checks must do is saved as files with expected outputs.

**`handover/prompts/`.** Six files. Each is generated and carries the line "Generated by `node scripts/export-handover.js` from the code. Do not edit by hand: change the code, then run the script." Each has: where it lives, the structured output name, the system prompt, a sample user message (fictional, already masked, built from `tests/fixtures/cv-halima.json` with the place dropped), the output schema, and for YoCV "What happens to the answer".

| File | Output name | Used by |
| --- | --- | --- |
| `yocv-cv-bullets.md` | `yocv_cv_bullets` | `server/cv/draft.js`, once per CV entry |
| `yocard-confirms.md` | `yocard_confirms` | YoCard |
| `yocard-self-declared.md` | `yocard_self_declared` | YoCard |
| `yovouch-listing.md` | `yovouch_listing` | YoVouch |
| `yovouch-reply.md` | `yovouch_reply_extract` | YoVouch |
| `yovouch-translate.md` | `yovouch_translate` | YoVouch |

In the YoCV sample message the months line reads "November 2024 to now (still doing it)", the number line "about 20 customers a week", the learning titles are "Solar PV Basics: practical challenge passed" and "Working Safely at Height", and the skill list is Photovoltaic Systems, Mobile Device Troubleshooting, Customer Service. The schema carries no `minLength`, `maxLength` or `maxItems`; the 40 to 180 character length and the two-line cap are enforced by the prompt and the code checks. The file ends: every bullet that comes back is run through the checks before the person sees it, and a refused bullet never reaches the CV; the template line replaces it.

**`handover/rubrics/cv-line-checks.md`.** The fifteen refusal codes with condition and the exact sentence the person reads, what the checks do not catch, the S1 to S4 levels with their labels, and the trust rules for the employer check. A test requires the rubric to name every `reason_<code>` in `cv-copy.js` and to contain the labels "Confirmed from Yoma", "confirmed by them, not by Yoma", "From your own account" and "Self-stated".

**`handover/test-cases/cv-lines.json`.** Thirteen cases for the role "Solar installation assistant" against one entry (title "Phone repair and sales"; what "I fix phones and sell phone accessories at my aunt's stall in the market."; forWhom "customers"; daily; from 2024-11; about 20 customers a week; outcome "Customers come back to me when their phone breaks again."). Two are accepted, eleven refused. The phone number in case 6 is a fictional sample.

| # | Line | sourceQuote | Expected |
| --- | --- | --- | --- |
| 1 | Fixed phones and sold phone accessories at a market stall for about 20 customers a week. | I fix phones and sell phone accessories | `ok` |
| 2 | Repaired phones and sold accessories for customers at a market stall daily. | sell phone accessories at my aunt's stall | `ok` |
| 3 | Fixed phones and sold phone accessories for about 50 customers a week. | I fix phones and sell phone accessories | `invented_number` |
| 4 | Fixed phones and sold phone accessories for 20 customers a week. | same | `hedge_dropped` |
| 5 | Fixed phones at a shop in Lagos for about 20 customers a week. | same | `invented_name` |
| 6 | Fixed phones for customers at the market, call 0800 555 0123 to book. | same | `contact_detail` |
| 7 | Fixed phones as an expert technician for about 20 customers a week. | same | `overstated` |
| 8 | Managed a phone repair stall for about 20 customers a week. | same | `overstated` |
| 9 | Responsible for fixing phones for about 20 customers a week at the market. | same | `weak_opening` |
| 10 | Fixed phones. | same | `length` |
| 11 | Fixed phones for about 20 customers a week. Most come back. | same | `not_one_sentence` |
| 12 | Fixed phones and sold phone accessories for about 20 customers a week! | same | `exclamation` |
| 13 | Fixed phones and sold phone accessories for about 20 customers a week. | I run a big phone shop | `quote_not_found` |

`tests/handover.test.cjs` runs each case through `checkBullet` in `server/cv/validate.js`, asserts the outcome, and asserts the set covers `ok` and each of the ten line refusal codes. Codes 11 to 15 (`duplicate`, `over_limit`, `skill_not_in_menu`, `skill_not_in_answer`, `instruction_needs_model`) are covered by the draft, skills and rewrite suites rather than by this file.

**What the tests cover, in the deck's words.** Unsupported CV claims: the thirteen cases above and the refusal codes. Evidence labels: `tests/cv-skills.test.cjs` (strongest label wins, three S3 sources stay S3) and the rubric test. QR access: `tests/cv-verify.test.cjs` and `tests/yoid-qr.test.cjs` (make, verify, expire, withdraw).

**Regenerate and drift.**

```bash
npm run handover
```

runs `node scripts/export-handover.js`, which writes the six prompt files and `handover/cost-estimate.md` straight from the code that sends the prompts. A check mode exits 1 and prints the stale file names:

```bash
node scripts/export-handover.js --check
```

`tests/handover.test.cjs` compares every generated file byte for byte against the file on disk and fails with "run node scripts/export-handover.js" if any differ, asserts the YoCV prompt file contains the system prompt verbatim, and asserts the README covers the required headings without the forbidden Yoma-verification phrase, keys or full phone numbers. So `npm test` fails on drift. If GenU changes a prompt or a price, change the code or `scripts/export-handover.js`, run `npm run handover`, run `npm test`.

## 8. The owner's view

The final deliverables call asked for demos of the admin and partner side, and said that where a tool cannot find good content, that should feed an admin dashboard so platform owners can fill the gap. This section says what an owner or operations team gets today, what does not exist, and what a first owner console would show. The last part is a proposal, not a description of the repository.

**What exists today.**

- **The evidence record, per CV.** Every CV carries a record the person can download as HTML or JSON. It lists the answers, every suggestion with its origin ("Suggested by the model" or "Built from the answers"), its quote and fields, every refused suggestion with its refusal code and the sentence shown, the profile line, the skills with their sources, other versions tried, hand edits, the mode label and the model name. It is the only place a refusal is recorded, and it belongs to the person: the server does not keep a copy.
- **The status endpoint.** `GET /api/status` answers the mode, the provider, the model and whether Yoma is reachable, with the time of the last Yoma check. It is a health check, not a usage report.
- **The startup banner and error logging.** On start the server prints one line: the address, the mode, the provider, the model, the Yoma base URL and, when YoCard is mounted, the account source and the cards directory. A failed request is logged as one line with the method, the URL as requested (query string included), the error code and the message, never the request body or a key. A failed start prints the configuration error and exits.
- **The handover catalogue.** Every prompt, the rubric, the test cases and the cost estimate as files (section 7), regenerated from the code.
- **The test suite.** `npm test`, 759 tests on 2026-12-23, which an owner runs after any change.

**What does not exist.**

- No admin dashboard, no admin page, no admin login.
- No analytics and no usage counters: nothing records how many CVs were made, how many reviews were run, how many checks were made or withdrawn, or what the model cost.
- No per-user logs. Sessions are in memory for 30 minutes and are gone on restart; the server writes only the signed check files.
- Typed Other roles are held in the in-memory session only and are not logged by any route; the only place one could appear is the one-line error log, which prints the request URL when a request fails unexpectedly, and the menu and opportunities routes carry the role in the query string. The signal the call asked for, roles young people type because the menu lacks them, is therefore not yet collected. The same is true of roles for which the Yoma learning search returns nothing.
- The partner-side screens are Talent Finder's, and those are static mock-ups under `mockups/talent-finder/` with no backend. YoCV has no partner side; the employer sees only the check page.

**What a first owner console would show** (a proposal). One page for the operations team, fed by counters the server would keep without any personal data:

| What | Why |
| --- | --- |
| Model usage and cost per day: calls, prompt and completion tokens, timeouts, retries | Replaces the estimate in section 9 with a measurement, and shows when the budget is at risk |
| Refusal codes by frequency | Shows what the model gets wrong on GenU's chosen model, so the prompt or the checks can be tuned |
| Checks made and withdrawn, and expiries | Shows whether employers are given the QR and whether people take it back |
| Roles typed outside the menu, with counts and no names | The content gap the call named: a role typed often should become a listed role with a skill menu and opportunity queries |
| Roles for which the Yoma learning search returns nothing | The other content gap: a role with no learning on Yoma is a gap for the platform owners to fill, exactly as the call asked |

None of this is built. It needs a decision on where counters live (the single-host JSON store would do for a pilot), a rule that nothing personal is counted (a typed role is free text and could hold a name, so it would need the same contact and digit checks before it is stored, and a review before it is shown), and a consent line that tells the person that anonymous counts are kept. The admin-side demo the call asked for cannot be recorded until a first version exists; the demo recordings in progress cover YoCV, the QR check and the Talent Finder partner screens (section 12).

## 9. Cost

Two sets of figures exist. One is the deck's budget. The other is the repository's own estimate. Neither was measured on the model priced. Nothing has been run on GPT-6 Luna or on any other hosted model, and GenU has not chosen the provider.

**Prices used.** USD 0.10 per million input tokens and USD 0.50 per million output tokens. These are the prices the team used for GPT-6 Luna in its midterm and final decks, recorded in November 2026. The repository itself holds no GPT-6 Luna price sheet: its cost script (`scripts/export-handover.js`) and the generated `handover/cost-estimate.md` hold the same two per-million prices as the row "Budget hosted model ($0.10 in, $0.50 out per million), the prices the deck's budget used". The file names price classes, not vendors or models: budget ($0.10 in, $0.50 out), mid-price ($2, $10) and frontier ($4, $20), plus a local open model at no token cost. Nothing was measured on any model in any class. When GenU has chosen a model, the file should be regenerated under that model's name and current prices (section 4, What to log, step 6). The dollar figures below hold only while the chosen model's per-million prices are $0.10 and $0.50; confirm the current prices in the provider console first.

**The deck's budget.**

- $0.0016 per AI draft. One draft turns one piece of work into up to two lines (a third line is refused in code as `over_limit`). Budget 6,000 input and 2,000 output tokens. Arithmetic: 6,000 × $0.10 / 1,000,000 = $0.0006; 2,000 × $0.50 / 1,000,000 = $0.0010; total $0.0016.
- $0.0048 per completed CV, assuming three pieces of work and one draft per piece: 3 × $0.0016.
- $48 at 10,000 CVs: 10,000 × $0.0048. The same arithmetic gives $4.80 at 1,000 CVs and $480 at 100,000.

The 6,000 and 2,000 token figures are a deliberately generous budget, not a measurement; they appear on the deck's cost slide and in its notes, and nowhere in the code or the generated cost file.

**The repository's own estimate** (`handover/cost-estimate.md`, generated from the real prompt). Input about 764 tokens per call (3,053 characters at 4 characters a token), visible output about 150 tokens, plus an assumed 0 to 1,000 reasoning tokens billed as output. The generated file's worst case of 4,096 output tokens is the output cap of the Anthropic route in section 4, not of the other two routes. On the Azure OpenAI and OpenAI-compatible routes the CV call sends `max_tokens` 600 (section 4, Timeouts table), so the worst case for one draft there is 764 input and 600 output tokens: (764 × $0.10 + 600 × $0.50) / 1,000,000 = $0.00038 per draft, $0.0011 per CV. A model that spends more than 600 tokens thinking before it answers is cut off, which the adapter reports as `provider_bad_output` (truncation), so the first live run should also record `finish_reason`. At the same two prices:

| | Per draft | Per CV (3 drafts) | 1,000 CVs | 10,000 CVs | 100,000 CVs |
| --- | --- | --- | --- | --- | --- |
| Deck budget (6,000 in, 2,000 out) | $0.0016 | $0.0048 | $4.80 | $48 | $480 |
| Repository estimate, visible output only (764 in, 150 out) | $0.00015 | $0.0005 | $0.45 | $4.54 | $45 |
| Repository estimate, top of reasoning range (764 in, 1,150 out) | $0.00065 | $0.0020 | $1.95 | $19.54 | $195 |
| Worst case on the Azure OpenAI and OpenAI-compatible routes (764 in, 600 out) | $0.00038 | $0.0011 | $1.13 | $11.29 | $113 |
| Generated file's worst case, the Anthropic route's cap (764 in, 4,096 out) | $0.0021 | $0.0064 | | | |

Arithmetic for the top-of-range row: 3 × (764 × $0.10 + 1,150 × $0.50) / 1,000,000 = $0.00195 per CV; × 10,000 = $19.54. The published file rounds these to $0.0005 to $0.0020 per CV, $2, $20 and $195 a month.

**Which is which.** The deck's $0.0048 and $48 are a budget: an upper figure chosen to be safe. The repository's $0.0020 and $20 are an estimate: counted by characters on the real prompt, not by a tokeniser, because no key was available to count tokens. Nothing was measured on the model priced. The one measurement that exists is a local open model on 2026-11-27, which used 641 prompt and 131 completion tokens with `json_schema` (862 and 266 with `json_object`); the log calls that a check on the estimate, not a replacement, because a local model's tokeniser is not the one the estimate was made for.

The generated `handover/cost-estimate.md` also prices the same estimate on the mid-price and frontier classes and on a local model at no token cost. Its Budget hosted model row is the one used above. Its most expensive row, the Frontier hosted model class, comes to about $782 for 10,000 CVs on the repository's estimate, forty times the budget row, and that is the price class of the Anthropic adapter's default model; set `MODEL_PROVIDER` and the model explicitly before any run so a leftover key cannot select it (section 4, Provider order). Before the pilot, edit `MODELS` in `scripts/export-handover.js` to the chosen model's name and GenU's current prices and run `npm run handover`, so the file carries the model GenU will actually run. List prices have not been re-checked since 2026-11-25.

**Operating costs are separate.** Excluded from every figure: hosting, storage, monitoring, support, integration effort, the adapter's single retry (a retried call costs twice), "Try another version" rewrites, an abandoned review (the review route passes no abort signal, so a call runs to the answer or the timeout), and the YoCard and YoVouch prompts. No operating-cost figure or developer-time estimate exists in the repository.

**The number is scalable** in a narrow sense: the arithmetic is linear at 1,000, 10,000 and 100,000 CVs. Nothing has been load-tested. The only runtime limits in code are 4 model calls in flight at once, 1,000 in-memory sessions and a 30-minute session life. Yoma's rate limits are not documented in the repository, and no API client or approval has been requested from Yoma. The 1,000, 10,000 and 100,000 scales are placeholders until GenU gives the number of young people who would make a CV each month.

**The exports are free.** The PDF, the Word file, the text file and the evidence record are produced by server or browser code with no model call. The QR employer check, the skill levels, the line checks and template mode also make no model call.

## 10. What is live, what is mocked, what is simulated

| Part | State |
| --- | --- |
| CV line suggestions | Live model call when a key is set, through the configured adapter; local templates otherwise. Mode label "Live AI · <model>", "Sample mode" or "Sample mode (offline)". |
| Model run live | Only a local open model (`qwen3.5:9b` through Ollama) on the build laptop, 2026-11-19 and 2026-11-27, in a scratch harness with the timeout raised. No hosted model has been run. None of the three hosted routes (Azure OpenAI, OpenAI-compatible, Anthropic) has been run against a real endpoint; no key was available, and GenU has not chosen the provider. Every adapter is unit-tested with an injected fetch (success, retry, timeout, auth, content filter, refusal, truncation, malformed output). |
| Typed Other role on Step 1 | Real, in repository, browser and server; walked in the browser on 2026-12-10. No skill menu, no logging of the roles typed. |
| Tips for online applications | Real, in repository: fixed text on Step 4, no model call, not in any export. Not tested against any real screening tool; the browser walk of the card is still to do. |
| Grounding checks | Real, in code, server-side and in the browser. |
| Skill evidence S1 to S4 | Real, in code. |
| Name and contact masking | Real, in code. Lowercase names of other people not masked. |
| Templates, CV paper, text download, evidence record, provider switch | Real, in repository. |
| PDF and Word export | Real, in repository, server code, nothing stored. |
| Try another version | Model rewrite when configured; template variants in sample mode; only Shorter offline. |
| Yoma skill taxonomy, opportunity details, learning opportunities | Live from Yoma's public production API, cached up to one hour, labelled "cached" when so. Keyword search, not Yoma's recommendation. |
| The Yoma account and its credentials | Mocked: seven fictional personas with sample credentials in Yoma's wallet format, unless `YOMA_ACCESS_TOKEN` is set. |
| Real account read with a token | Implemented and unit-tested, not run live (holder endpoints and wallet search with a bearer token). |
| Vouches for S2 | Real read of the card and vouch stores on every review; the vouches themselves are seeded with sample numbers through simulated SMS and WhatsApp. |
| Yo-ID shell | Mocked: follows Yoma's look, not Yoma's code. |
| CV check and its QR | Real, in repository, signed with the prototype's key, not Yoma's. Phone scan passed 2026-11-25. |
| Yo-ID QR and employer page | Real, in repository, signed with the prototype's key. Phone scan not done. |
| Withdrawal and revocation | Real, in repository. |
| Apply to the listing | Mock-up: a fictional listing in `data/journey.json`; pressing "Send my application" sends nothing and the page says "Mock-up: nothing was sent." |
| On your Yo-ID | Designed only: "Designed, not written to Yoma. Yoma has no YoID write for these yet." |
| Refused-suggestion demo at `/demo/cv-rejected` | Prepared fixture run through the real checks, labelled "Prepared example. Not a live call." |
| Draft webhook `POST /api/cv/draft` | Implemented and route-tested, mounted only with `YOCV_SERVICE_SECRET`. |
| RapidPro flow | Skeleton, untested against a RapidPro instance. |
| C# integration pack | Written to Yoma's patterns; not compiled, not run; .NET SDK was not installed. |
| User identity and Yoma sign-in | Not connected. Needs a Yoma-issued Keycloak client and consent. |
| Simulated SMS and WhatsApp gateways | Simulated, demo only, labelled on every page. |
| Verification of anything | Only the CV check and Yo-ID QR, which say who confirmed each line. The evidence record prints "Not operated by Yoma or UNICEF. Accepting a sentence confirms its wording, not its truth." |

## 11. Taking YoCV into Yoma

**The C# pack** (`integration/yoma/`). The API side adds `ILanguageModelClient` and `ILanguageModelClientFactory`, the request, message and response models, `ICVService` with `Draft(CVDraftRequest)` and `Get()`, nine CV models, `CVService` (the assembly, masking and checks ported to C#), an embedded `verbs.json`, a new `Yoma.Core.Infrastructure.LanguageModel` project (options, client, factory, template fallback, health check), `CVController` with `POST api/v3/cv/draft` and `GET api/v3/cv`, `appsettings.section.json` with placeholder values, and `CVServiceTests` (written, not run). The web side adds `src/web/src/api/models/cv.ts`, `src/web/src/api/services/cv.ts` (`getCV()`, `draftCV(request)` with its own three-minute timeout) and the page `src/web/src/pages/yoid/cv/[[...query]].tsx` with the four steps on the YoID layout, gated by `NEXT_PUBLIC_CV_ENABLED` the way the passport page is. The work epic sits at `docs/work/active/YOM-XXXX-yoid-cv-builder/`; `YOM-XXXX` and `YOM-YYYY` are placeholders for the Linear ids. Paths were read at Yoma master commit `1e7c9fc` (the read is dated 2026-11-18 in `docs/superpowers/specs/2026-11-19-yocv-credential-cv-design.md`; the pack's handoff note is dated 2026-11-19).

`CVService` reads from existing services only and adds no table: `IUserProfileService.Get()` (names and city, used only to mask), `GetSkills` with `Verified` and `SelfAttested`, `IMyOpportunityService.Search` with completed verifications, `ISSIWalletService.SearchUserCredentials` then `GetUserCredentialById` (Issued only, skills from `ItemsDisplay`), and `ISkillService.GetByNameOrNull` for each proposed skill. The model client sits behind an interface. Where the model is not enabled for the environment, the factory returns `TemplateClient` and no call leaves the API. The `LanguageModel` settings section holds `Provider` (`azure | openai | local`), `BaseUrl`, `ApiKey` (empty, goes in sops), `AuthHeaderName`, `Model`, `RequestTimeoutSeconds` 30, `MaxOutputTokens` 900, `Temperature` 0.2 and `StructuredOutput`. `OpenAICompatibleClient` posts to `{BaseUrl}/chat/completions`, with `api-key` on Azure's `/openai/v1/` path and `Authorization: Bearer` elsewhere. The Azure OpenAI and OpenAI-compatible routes from section 4 apply: point `BaseUrl` and `Model` at GenU's chosen deployment. The pack has no Anthropic client; if GenU picks that route, the pack needs one more client behind the same interface.

**Manual edits the pack cannot make** (described in words in its README):

API side: register `ICVService` with `CVService` in `Yoma.Core.Domain/Startup.cs`; add `CV\Data\verbs.json` as an `EmbeddedResource` in `Yoma.Core.Domain.csproj`; add `LanguageModelEnabledEnvironments` to `AppSettings.cs` like `SSIEnabledEnvironments`; in `Yoma.Core.Api/Startup.cs` add `ConfigureServices_LanguageModelProvider`, `ConfigureServices_InfrastructureLanguageModelProvider` and `MapLanguageModelProviderHealthEndpoints`; add a `ProjectReference` to the new project in `Yoma.Core.Api.csproj`; merge `appsettings.section.json` into `appsettings.json`, key in sops.

Web side: add `NEXT_PUBLIC_CV_ENABLED` to `src/web/src/env.mjs` beside `NEXT_PUBLIC_PASSPORT_ENABLED` in both places; in `src/web/src/pages/yoid/index.tsx` replace the static CV tile with a link to `/yoid/cv` rendered only when the flag is true.

**Decisions for the API owner.** 1. Naming (`LanguageModel/...` versus Yoma's `<Thing>Provider` convention). 2. Dependencies (none needed; Flurl and Newtonsoft are present). 3. Secrets (a sops secret per environment). 4. Which environments get `LanguageModelEnabledEnvironments` (the pack sets `Local` only). 5. The runtime provider switch by `BaseUrl` and header. 6. Caching of the record. 7. Timeouts (the web client aborts at about 45 s; a draft makes one call per entry). 8. Role skill menus (Yoma has none; the prototype uses them). Also for the owners: Edit in Review is turned off until a `POST api/v3/cv/check` endpoint exists; the profile line is not ported; `Vouched` has no source inside Yoma until vouches are hosted there.

**Yoma API use and the sign-in client.** Without a token the prototype calls public, read-only endpoints: `GET /lookup/skill`, `GET /opportunity/type`, `POST /opportunity/search`, `GET /opportunity/{id}/info`, with a non-default user agent, which Yoma requires. With `YOMA_ACCESS_TOKEN` it calls the holder endpoints `GET /user`, `GET /user/skills`, `POST /myOpportunity/search` and the wallet endpoints under `/ssi/wallet/user`; implemented and unit-tested, not run live. A live integration needs a Yoma-issued Keycloak client in realm `yoma` (stage first) with scopes `openid profile email yoma-api`, issued by Yoma support, because `yoma-web` is confidential and cannot be reused. On stage `GET /user/skills?type=Verified` separates the skills Yoma marks `Verified` from those marked `SelfAttested`; production does not yet expose `type`. No API client or approval has been requested from Yoma.

**RapidPro.** The flow asks nine questions (what the work is called, what the person does, who it is for, how often, when it started, how many, whether the number is exact, how many of what, what came of it) and posts to `@globals.yocv_base_url/api/cv/draft` with the header `x-yocv-service-secret`, then shows the returned line and asks the person to reply 1 to accept it or 2 to change their answers. The webhook has no account and no session, accepts a listed role or a typed role under the same rule as Step 1, returns S3 skills only, stores nothing, and answers with "Draft. Nothing is saved until the person confirms it." A route test asserts no contact or phone field goes to the webhook. One flow serves one role (`Hairdresser`). Untested against a RapidPro instance.

**Licence.** The pack is GPL-3.0 for contribution to Yoma; the rest of the repository is MIT.

## 12. Next steps and owners

**The repository's suggested order:** compile and test the C# pack; do one live run with GenU's chosen model; add the YoID write for the QR check; then move the screens onto the shared design kit. The call of 11 December 2026 put the provider choice and the sandbox test first, since nothing can be run live before them.

**Still missing before a pilot** (the handover README's list): one logged live model run with its real token count; the Yoma sign-in client and consent text; YoID writes for the CV check and its withdrawal; the shared design kit; a screen reader pass; a translation of the copy.

**The order of work, with owners by organisation or role.** The rows follow the action points of the final deliverables call of 11 December 2026 and this build. The repository names owners for the Yoma steps; the rest follow the call's action points.

| # | Step | Owner | State |
| --- | --- | --- | --- |
| 1 | Choose which AI provider to use for pilots and set up the access keys | GenU and Yoma | Open; the call's action point |
| 2 | Test the prototypes in the DID AI sandbox, where some free AI tokens may cover the initial costs; confirm the sandbox's API shape against the three routes in section 4 | GenU | Open; the call's action point |
| 3 | One logged live run on the chosen model, through the route that fits, with the token count recorded and the cost script regenerated (section 4, What to log) | GenU, with BBS available to help | Open; the first technical task once 1 and 2 are done |
| 4 | Compile the C# pack, run `CVServiceTests`, review the role skill menus, take the eight decisions (section 11) | Yoma API owner | Open |
| 5 | The Yoma sign-in client (a Yoma-issued Keycloak client, stage first) and the YoID writes for the CV check and its withdrawal, signed with Yoma's key | Yoma | Open; the call's "Next step: connect Yoma sign-in and YoID" |
| 6 | The consent text naming the profile fields, skills and credentials used, and the safeguarding and data-protection rules, including the age policy (section 13) | GenU and Yoma | Open; the call's action point, to be agreed before any Tobi or Talent Finder pilot and before any real YoCV user |
| 7 | Tips for online applications on Step 4 (section 5) | BBS built it; GenU to review the wording | Delivered in this build, pending GenU's review |
| 8 | Demo recordings of YoCV, the QR check and the Talent Finder partner screens, with the admin side described where no screen exists (section 8) | BBS | In progress; the call's "send all code, handover documents, ideation material and more detailed demos, including the admin and partner side" |
| 9 | Add `NEXT_PUBLIC_CV_ENABLED`, replace the dashboard tile, confirm the draft timeout; rebuild the four screens on the shared design kit with the YoID mobile sharing prototype | Yoma web owner, with the team's design lead | Open |
| 10 | Screen reader pass; raise the 36 px and 29 px controls to 44 px | Accessibility reviewer | Open |
| 11 | Translate `cv-copy.js` | Translation owner | Open |
| 12 | Import and test the RapidPro flow, one flow per role | GenU's chat platform owner | Open |

No developer-time estimate exists in the repository.

## 13. Security, privacy, consent and limits

**What is stored.** YoCV keeps no data apart from the signed checks the person makes: one JSON file per check under `data/cards/cv-checks/` and `data/cards/yoid-checks/`, mode 0600, holding the signed record and the SHA-256 hash of the withdraw secret. Sessions are in memory for 30 minutes. No analytics. Note one inconsistency: `SECURITY.md` says "YoCV stores nothing", while the README and the code record the stored checks; the README is right.

**Retention.** A check carries `expiresAt` of 90 days and the expired state is computed when the page is read. No code deletes an expired or withdrawn check file; it stays on disk and answers 410. The repository gives no deletion policy for these files. A retention sweep is a gap.

**What never leaves the server.** Model keys, the signing key, phone hashes and the hash key. Live mode sends the role, dates and masked experience text to the model, never the name, email, city or phone. `.env`, `server/`, `tests/`, `docs/` and `data/cards/` are never served.

**Age.** YoCV has no age gate. The age gate in the repository belongs to YoCard (self-declared date of birth, adults only) and YoVouch asks "Are you 18 or older?". YoCV's config route lists all personas with no age check; a 17-year-old test persona can open the CV tab. The repository calls adults-only a policy line, not a control, and lists a UNICEF child-safeguarding review as governance still to do. The final deliverables call put it plainly: safeguarding comes first for any job-posting or talent-search feature, particularly for under-18s, and the action point reads "GenU and Yoma: agree safeguarding and data-protection rules before piloting Tobi or Talent Finder". For YoCV that means three things. There is no age gate today. A CV check page is public to anyone with the link, so a minor's record, with their name as printed on the CV and their role, could be shown to anyone who scans or is sent the link. So the pilot's age policy, and what a minor may share and with whom, must be set before any real user, not after.

**Consent.** No YoCV consent text or YoCV pilot plan exists. `docs/pilot-plan.md`, `docs/measurement-plan.md` and `docs/pilot-consent.md` are YoVouch documents. The integration notes call for a consent step listing exactly which profile fields, skills and credentials are used, and a pilot with synthetic data first. No consent step exists in the prototype or the pack. Note one inconsistency: `handover/README.md` ends by linking the pilot plan and measurement plan as if they covered YoCV; both are YoVouch documents, and no YoCV pilot plan exists. This document is right.

**Data protection regimes.** The repository names POPIA (South Africa), the Kenya Data Protection Act, Nigeria's NDPA and GDPR/UK, in notes for YoCard, YoVouch and the Talent Finder brief. No impact assessment, responsible-party decision or compliance claim exists for YoCV under any of them. The question of which regime applies and who is the responsible party is open.

**Known gaps in `SECURITY.md`.** `SECURITY.md` lists: single host, file store, no database, no rate limiting beyond the YoVouch sender and code caps; one shared secret header for the gateway webhooks; no Yoma sign-in, and a `YOMA_ACCESS_TOKEN` in `.env` is a bearer token copied by hand and must be treated as a password. The only other runtime limit is the four model calls in flight at once in `server.js`. The prototype is not hardened for production and should not hold real people's data outside a consented pilot.

**Known limitations of the CV.** The 20-second provider timeout is not configurable. Opportunity matches are keyword searches. Model-proposed skills are limited to the per-role menu, and a typed Other role has no menu, so the model proposes no skill for it. Lowercase names of other people are not masked. Generation is English only; `cv-copy.js` is English only with no translation plan or date. A content filter surfaces as a non-retryable error without detail; the README's limitations list says the same of a refusal, but the Azure OpenAI and OpenAI-compatible adapters mark a refusal retryable with the generic message; the Anthropic adapter treats it as a content filter (section 4). The prompt asks for no first person but no check enforces it. The CV check can be withdrawn only from the page that made it, is not in the Word file, does not re-read Yoma when scanned and is not written to YoID. An older Yo-ID QR cannot be revoked after a server restart. Step 4 applies to a fictional listing. Accessibility: no VoiceOver or TalkBack pass; the Accept, Edit and Leave out buttons are 36 px and the tags 29 px, below the 44 px target.

**Honesty strings.** The following are printed by the pages and are load-bearing; tests check them: the sample or live mode label; "Who can see this: anyone with the link"; "Not operated by Yoma or UNICEF"; "signed by YoCard, not by Yoma"; and "confirmed by them, not by Yoma" on every vouch label. Keep them when the screens move.

## 14. Open questions for GenU

1. Which AI provider will GenU and Yoma choose for the pilots, and who holds the keys? Through which API is it served: Azure OpenAI, an OpenAI-compatible `chat/completions` endpoint, Anthropic's Messages API, or something else that needs a new adapter? What are the deployment name or model id and the current per-million prices, so `scripts/export-handover.js` can be regenerated under that name?
2. What is the DID AI sandbox's API shape, which models does it offer, and how many free tokens does it hold? Does one of the three shipped routes fit it as it is?
3. Does the chosen deployment support strict `json_schema` structured output, or should the pilot use `json_object`?
4. Does the chosen deployment answer within 20 seconds for a 764-token prompt? If not, should the timeout become configurable before the pilot?
5. Is the wording of the six tips for online applications (section 5) right for GenU's employers and markets, and should any be dropped or added? None was tested against a real screening tool.
6. How many young people would make a CV each month? The 1,000, 10,000 and 100,000 scales are placeholders.
7. Who is the responsible party for personal data under POPIA, the Kenya DPA, NDPA or GDPR, and which regime applies to the pilot population?
8. What consent text and age policy does the pilot need, given that YoCV has no age gate, a check page is public to anyone with the link, and the safeguarding review is pending?
9. What retention does GenU or Yoma require for expired and withdrawn check files?
10. Does Yoma want role skill menus, or should proposed skills be checked against the full taxonomy as the C# pack does? Should roles typed under Other be counted so that often-typed roles become listed ones (section 8)?
11. Which Yoma environments get `LanguageModelEnabledEnvironments` beyond `Local`?
12. What is Yoma's key format for signing a check, the YoID write API, and the YoID mobile wallet's presentation format? Can a shared presentation be revoked?
13. Should vouches be hosted in Yoma so that `Vouched` has a source inside Yoma?
14. Is a real phone scan of the Yo-ID QR wanted before the pilot, beside the demo recordings in progress?

## Appendix A: environment variables reference

| Variable | Default | Used for |
| --- | --- | --- |
| `MODEL_PROVIDER` | empty | `azure`, `anthropic`, `openai` or `local`. Set, it wins and the server refuses to start without that provider's values. Empty: provider order in section 4. |
| `AZURE_OPENAI_ENDPOINT` | empty | Azure OpenAI resource URL, `https://<resource>.openai.azure.com` |
| `AZURE_OPENAI_API_KEY` | empty | Azure OpenAI key, sent as `api-key` |
| `AZURE_OPENAI_DEPLOYMENT` | empty (`.env.example` shows `gpt-4.1-mini`) | Deployment name; set to GenU's chosen deployment |
| `AZURE_OPENAI_API_VERSION` | `2024-10-21` | Azure API version; `v1` selects the `/openai/v1` path |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Base URL of an OpenAI-compatible endpoint |
| `OPENAI_API_KEY` | empty | Key for that endpoint, sent as `authorization: Bearer`; any value for a local server |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Model id sent to that endpoint; set to GenU's chosen model id |
| `OPENAI_STRUCTURED_OUTPUT` | `json_schema` | `json_schema` or `json_object` (OpenAI-compatible adapter only) |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_BASE_URL` | empty; the defaults are in the three-routes table in section 4 | Route 3 in section 4; set the model explicitly |
| `AZURE_OPENAI_TRANSCRIBE_DEPLOYMENT` | empty | YoVouch voice notes on the Azure endpoint; not used by YoCV |
| `TRANSCRIBE_MODEL` | empty | YoVouch voice notes on the OpenAI-compatible endpoint; not used by YoCV |
| `PORT` | `4173` | Port the server listens on |
| `HOST` | `127.0.0.1` | Address the server binds to; `0.0.0.0` for a phone on the same Wi-Fi |
| `YOCARD_PUBLIC_URL` | `http://HOST:PORT` | Base URL in card links, share text, the YoCard QR and the CV check QR; must start with `http://` or `https://` |
| `YOMA_API_BASE` | `https://api.yoma.world/api/v3` | Yoma public API base (production); also where a token is sent |
| `YOMA_ACCESS_TOKEN` | empty | Bearer token for a real Yoma account; treat as a password; a stage token needs the stage `YOMA_API_BASE` |
| `YOCV_LIVE_YOMA` | unset | Tests only, shell not `.env`: `0` skips the two live Yoma tests |
| `YOCV_SERVICE_SECRET` | empty | Mounts `POST /api/cv/draft`; header `x-yocv-service-secret` must match |
| `YOVOUCH_SIM` | unset | `1` mounts the simulated SMS and WhatsApp gateways and the `/demo/*` pages; ignored when `YOVOUCH_GATEWAY_SECRET` is set |
| `YOVOUCH_GATEWAY_SECRET` | empty | Real gateway webhooks, header `x-yovouch-gateway-secret` |
| `YOVOUCH_SHORTCODE` | `12345` | Printed on the YoVouch code page |
| `YOVOUCH_CALLBACK_NUMBER` | `0800 000 000` | Printed on the YoVouch code page |
| `YOVOUCH_SMS_COUNTRY` | `South Africa` | Market of the shortcode |
| `YOVOUCH_ORG_KEY_<NAME>` | none (`.env.example` sets one demo key for the fictional Sample Skills Trust; the value is a demo placeholder, not a secret) | Demo organisation keys; every page says "Demo organisation key. A real key needs Yoma." |

## Appendix B: HTTP routes and pages

**Pages (hash routes in the Yo-ID shell at `/`).** `#/` Overview, `#/cv` to `#/cv/4` the four CV steps, plus the Wallet, Passport, Opportunities and Skills tabs.

**YoCV API.**

| Route | Purpose |
| --- | --- |
| `GET /api/status` | mode, provider, model, Yoma reachability (GET and HEAD) |
| `GET /api/cv/config` | Copy, rules, the 16 roles, personas and model mode for the page |
| `GET /api/cv/menu?role=` | The chosen role's skill menu, checked against Yoma's taxonomy (the list of roles comes with `GET /api/cv/config`); an empty menu for a typed role |
| `POST /api/cv/record` | Opens a session with the Yoma record |
| `POST /api/cv/review` | Drafts lines (model or template) and combines skills |
| `POST /api/cv/check` | Checks a hand-edited line |
| `POST /api/cv/skills` | Recombines skills with fresh vouches, no model call |
| `POST /api/cv/rewrite` | Try another version |
| `POST /api/cv/pdf`, `POST /api/cv/docx` | Exports, nothing stored |
| `POST /api/cv/verify` | Makes a CV check; returns `{checkId, code, url, qrSvg, expiresAt, withdrawSecret}` |
| `POST /api/cv/verify/<id>/withdraw` | Withdraws a CV check |
| `GET /cv-check/<id>`, `GET /cv-check/<id>.json` | Employer page and signed record; 404 missing, 410 expired or withdrawn |
| `POST /api/yoid/qr` | Makes the Yo-ID QR |
| `POST /api/yoid/qr/<id>/withdraw` | Revokes it |
| `GET /yoid-check/<id>`, `GET /yoid-check/<id>.json` | Yo-ID employer page and signed record |
| `GET /api/yoma/opportunities?role=` | Learning opportunities for the role |
| `POST /api/cv/draft` | RapidPro draft webhook, only with `YOCV_SERVICE_SECRET` |
| `GET /demo/cv-rejected` | Prepared refused-suggestion demo, only with `YOVOUCH_SIM=1` |
| `GET /.well-known/jwks.json` | The public signing key |

The check routes are mounted only when a signing key and a store exist. Sessions answer 410 `session_expired` after 30 minutes. A sixth check in a session answers 429 `too_many_checks`. The fifth concurrent model call answers 503 `busy`.

**YoCard and YoVouch (for completeness).** `GET /api/card/status`, `POST /api/card/account|draft|publish`, `POST /api/card/:id/check|withdraw`, `GET /c/:id[.svg|.json]`, `POST /c/:id/check`; pages under `/my/`, `/s/`, `/v/`, `/a/`, `/o/`, `/r/`; APIs under `/api/vouch/`, `/api/request/`, `/api/reply/`, `/api/refer/`, `/api/sms/`, `/api/wa/`, `/api/sim/`; demo pages `/demo/phone`, `/demo/ivr`, `/demo/inbox`, `/demo/beat3`.

## Appendix C: where each statement in this document comes from

| Section | Source files |
| --- | --- |
| 1. What YoCV is | `handover/README.md`, `cv-copy.js`, `server/cv/record.js`, `server/cv/skills.js`, `handover/rubrics/cv-line-checks.md`, `server/card/personas.json`, `README.md` (Demonstrate it) |
| 2. What you receive | `package.json`, `AGENTS.md`, `README.md` (Source layout, License), `handover/README.md`, `integration/yoma/README.md`, `integration/yoma/LICENSE-NOTE.md`, `integration/rapidpro/yocv-draft-flow.json`, `CONTRIBUTING.md`, `docs/testing-log.md`, the `npm test` run of 2026-12-23 |
| 3. Quick start | `README.md` (Development Setup, Configuration, Tests), `handover/README.md`, `.env.example`, `scripts/seed-demo.js`, `server/card/personas.json` |
| 4. Running on GenU's chosen model | `.env.example`, `server/config.js`, `server/providers/azure-openai.js`, `server/providers/openai-compatible.js`, `server/providers/anthropic.js`, `server/providers/errors.js`, `server/providers/schema.js`, `server/providers/schema-check.js`, `server.js`, `server/cv/routes.js`, `tests/live.test.cjs`, `tests/providers.test.cjs`, `docs/testing-log.md`, `README.md` (Known limitations), `SECURITY.md`, `.gitignore`, `tests/handover.test.cjs` |
| 5. How a CV is made | `cv-copy.js`, `cv-rules.js`, `core.js`, `server/cv/routes.js`, `server/cv/draft.js`, `server/cv/validate.js`, `server/cv/skills.js`, `server/cv/menu.js`, `server/cv/rewrite.js`, `server/cv/pdf.js`, `server/cv/docx.js`, `server/cv/record.js`, `server/providers/schema.js`, `server.js`, `server/yoma.js`, `data/role-skills.json`, `data/journey.json`, `docs/superpowers/specs/2026-12-04-yocv-edit-in-place-design.md`, `docs/superpowers/specs/2026-12-10-yocv-other-role-design.md`, `app.js`, `tests/cv-tips.test.cjs`, `docs/testing-log.md`, `handover/rubrics/cv-line-checks.md` |
| 6. The QR checks | `server/cv/verify.js`, `server/cv/yoid-check.js`, `server/cv/routes.js`, `server/card/sign.js`, `server/card/render.js`, `server/qr.js`, `app.js`, `yoid.js`, `cv-copy.js`, `handover/qr-demo.md`, `README.md`, `docs/testing-log.md`, `docs/superpowers/specs/2026-11-25-yocv-qr-verify-design.md`, `docs/superpowers/specs/2026-11-27-yocv-phone-show-design.md`, `docs/superpowers/specs/2026-12-01-yoid-qr-design.md`, `tests/cv-verify.test.cjs`, `tests/yoid-qr.test.cjs` |
| 7. The catalogue | `handover/README.md`, `handover/prompts/*.md`, `handover/rubrics/cv-line-checks.md`, `handover/test-cases/cv-lines.json`, `scripts/export-handover.js`, `tests/handover.test.cjs`, `tests/cv-skills.test.cjs` |
| 8. The owner's view | `app.js` (the evidence record), `server.js` (`GET /api/status`, the banner, error logging), `server/cv/routes.js`, `server/cv/menu.js`, `cv-copy.js`, `mockups/talent-finder/`, `handover/README.md`; the console is this document's proposal |
| 9. Cost | `handover/cost-estimate.md`, `scripts/export-handover.js`, `presentation/phase4-slides.md`, `docs/testing-log.md`, `server/providers/openai-compatible.js`, `server/cv/draft.js`; the GPT-6 Luna budget figures are from the team's deck |
| 10. Live, mocked, simulated | `README.md` (Real versus simulated), `handover/README.md`, `handover/qr-demo.md`, `docs/testing-log.md` |
| 11. Into Yoma | `integration/yoma/README.md`, `integration/yoma/src/api/src/application/Yoma.Core.Api/appsettings.section.json`, `integration/yoma/src/api/src/application/Yoma.Core.Api/Controllers/CVController.cs`, `integration/yoma/src/web/src/api/services/cv.ts`, `integration/yoma/docs/work/active/`, `integration/rapidpro/yocv-draft-flow.json`, `tests/cv-webhook.test.cjs`, `server/yoma.js`, `server/card/account.js`, `server/cv/record.js`, `presentation/integration-notes.md`, `README.md` |
| 12. Next steps | `handover/README.md`, the action points of the final deliverables call of 11 December 2026 (not in the repository), `integration/yoma/docs/work/active/YOM-XXXX-yoid-cv-builder/YOM-YYYY-cv-draft-service/feature.md`, `presentation/phase4-slides.md`, `presentation/integration-notes.md` |
| 13. Security and limits | `SECURITY.md`, `README.md` (Known limitations, Accessibility), `handover/README.md`, `server/cv/verify.js`, `server/cv/yoid-check.js`, `server/card/routes.js`, `server/card/copy.js`, `server/cv/routes.js`, `docs/pilot-plan.md`, `docs/pilot-consent.md`, `presentation/integration-notes.md`, `docs/new-ideas/talent-finder-brief.md`, `AGENTS.md` (Hard rules) |
| 14. Open questions | Derived from the gaps named in sections 4, 5, 6, 8, 9, 11 and 13 |
| Appendix A | `.env.example`, `README.md` (Configuration), `server/config.js` |
| Appendix B | `README.md` (Source layout), `server.js`, `server/cv/routes.js`, `server/card/routes.js` |
