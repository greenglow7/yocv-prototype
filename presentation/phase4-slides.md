# Phase 4 (Workforce, YoCV): draft slide text

Draft text for Nathan's slides in the final GenU deck. It goes into Charisse's master template when that exists. Lines marked **To confirm** wait on the team or on GenU. Figures come from `handover/cost-estimate.md`, which is generated from the code. Names, ids and the story follow the team's shared mock data (2026-11-25): Halima Yusuf, 20, in Kaduna.

## Midterm recap: YoCV before and after

For Jongmin's "What We Changed" slide. Each row is tied to a feedback point. The feedback wording should be checked against GenU's consolidated feedback doc, which we have not seen yet.

| Feedback point | Before (midterm) | After (final) |
| --- | --- | --- |
| Start from what Yoma already knows | The person typed everything. A sample story with synthetic credentials. | Step 1 reads the Yoma record: completions, wallet credentials and skills. The person ticks what goes on the CV. |
| Use AI, but keep it honest | Local templates only, no model. | A model drafts each CV line from the person's own answers. Every line is re-checked in code and read back by the person. A refused line never reaches the CV. |
| Keep verified and self-declared apart | One list of claims, accepted one by one. | Every skill carries a label: Confirmed from Yoma, Vouched (confirmed by them, not by Yoma), From your own account, or Self-stated. |
| Let GenU choose and host the model | No model. | One setting picks Claude, Azure OpenAI or a locally hosted open model. |
| Show how it fits Yoma | A standalone page. | YoCV sits inside a Yo-ID dashboard, and a C# pack is laid out at the paths it would take in Yoma's code. |
| Let an employer check the CV | Nothing to check. | A QR code on the CV opens a signed employer check, grouped by who confirmed each line. |

**Feedback and Edits slide, YoCV row** (2026-12-09, three lines a box, the Ziqi row's length). The Feedback box is GenU's three YoCV points from the final-deliverable brief (priority 3, "show the credential loop with QR verification"); the Changes box is what was built for each, in the same order.

- **Feedback:** LLM to strengthen the CV, verified kept apart from self-declared, YoID mobile in mind, employer QR check
- **Changes:** LLM now drafts CV lines, labels kept, QR employer check scanned from a real phone, share screen built for YoID mobile

What each change points at: the model drafts every CV line from the person's answers and each skill keeps its label (Confirmed from Yoma, Vouched, From your own account, Self-stated); the CV check and the Yo-ID QR open a signed employer page, and a scan from a real phone passed over Wi-Fi; **Show it on my phone** puts the QR full screen, and the phone design maps each piece onto a YoID mobile wallet (the Liquid Thought link is still to confirm). The QR demo has not yet been shared with GenU.

**Time and cost of not having it** (the new rubric criterion): see the Cost & Handover slide below.

## Slide 1: Roadmap

**Phase 4 one-liner:** YoCV turns what a young person did on Yoma, and in their own words, into a first CV an employer can check by scanning a QR code.

**In the story:** Halima builds a CV from her verified credentials and her self-declared phone repair work, makes a QR check, and applies to the Solar Installation Assistant (Trainee) job at Sunrise Solar Ltd that she saved in Phase 1.

**What arrives from Phase 3 (SkillLens):** the **Skill Credential** `cred-002`, "Solar PV Basics: practical challenge passed". Step 1 and the Passport tab show it tagged "Skill Credential, from SkillLens", and the CV lists it under **Confirmed from Yoma**.

**What Phase 4 hands on:** the **Job Application** `app-001` to `opp-job-001`, the Saved Opportunity from Phase 1. Step 4 ends with **Apply to Solar Installation Assistant (Trainee)**, which sends the CV and its check link (a mock-up: nothing is sent). The listing and the handoff names sit in one file, `data/journey.json`.

**YoID thread:** the CV check and the Job Application are recorded on Halima's YoID, `yoid-ng-7f3a0123`. Step 4 shows this as an **On your Yo-ID** list, a mocked write labelled "Designed, not written to Yoma". She can already withdraw a check: the employer's scan then says it was withdrawn.

**Built for the phone, with Liquid Thought in mind:** an informal employer rarely gets a printed CV, so **Show it on my phone** puts the QR full screen on Halima's phone and the employer scans it with theirs. A real phone scan passed over Wi-Fi. Each YoCV piece maps onto a YoID mobile wallet: the CV check becomes a shared credential, and withdrawing it becomes revoking the share. **To confirm:** the Liquid Thought prototype link and its share format.

## Slide 2: Cost & Handover

### Slide text, box by box (rewritten 2026-12-09)

The layout stays: title, subtitle, a left column of three boxes with a bold figure and two lines, a right column of three chevrons with a heading, a sub-heading and a two-line description. The old slide spent its three left boxes on one multiplication and its three right boxes on a parts list. The new text gives each column one point: the AI is cheap to run and the model is the lever; the work left is integration, not model spend. Every figure is from `handover/cost-estimate.md`, at the budget price class recorded on 2026-11-25 ($0.10 in, $0.50 out per million tokens), the prices the deck used for GPT-6 Luna. A figure must name the prices it was computed at; a figure with no prices cannot be checked.

**Title:** YoCV Prototype: Cost & Handover

**Subtitle:** The AI costs under half a cent per CV. What is left is integration work, not model spend.

**Left column heading:** What the AI costs to run

| Box | Figure | Line 1 | Line 2 |
| --- | --- | --- | --- |
| 1 | **$0.0048 per CV** on Claude Haiku 5.5 | Three model calls per CV, one per piece of work, each budgeted at **6,000 input and 2,000 output tokens** | The QR check, the line checks, the Word file and the PDF make no model call |
| 2 | **$48 a month** at 10,000 CVs | 10,000 CVs a month is a placeholder until GenU confirms its volume | Real prompts are much shorter than that budget, so the repo's own estimate is nearer **$20**. Retries, rewrites and hosting are extra |
| 3 | **40x** depends on the model | The same budget on Opus 5.5, the prototype's default, is **$1,920 a month** | One setting switches the model, so GenU picks the model it can host and afford |

**Right column heading:** What stands between the prototype and Yoma

| Chevron | Heading | Sub-heading | Description |
| --- | --- | --- | --- |
| 1 | Plug into Yoma's API | Yoma's API owner | Compile and test the **C# pack** laid out at Yoma's own paths. It reads existing services and adds no table |
| 2 | Sign in and write to YoID | Yoma support and the YoID team | A Yoma-issued **sign-in client** with a consent step, and the CV check **signed with Yoma's key** and written to the person's YoID |
| 3 | One live model run | Before any pilot | Run GenU's chosen model once and **log the real token count**. Every figure on the left is an estimate until then |

**Footer line (small, under both columns):** In the handover package: the code and setup instructions, the prompts, rubrics and test cases, and the integration notes. `handover/README.md`.

**Chevron sub-headings for the 2026-12-09 deck version** (headings GenU Alignment, Catalog, Next Steps kept; two short lines each, matched to the description beside it):

| Chevron | Heading | Two-line text | Matches |
| --- | --- | --- | --- |
| 1 | GenU Alignment | Set up and run / on GenU's own model | code and setup instructions, secure key storage, model switching |
| 2 | Catalog | Prompts, rubrics and / tests saved as files | prompts and rubrics with expected outputs, tests on claims, labels and QR access |
| 3 | Next Steps | What is live, what is / mocked, what comes next | working and simulated steps, then Yoma sign-in, YoID writes, one live model run |

**Dropped from the old slide and why:**
- "GPT-6 Luna" as the model. The arithmetic was done on Claude Haiku 5.5; no figure was priced on any other model.
- "$0.0016 per AI draft" as its own box. It is the per-CV figure divided by three and told the reader nothing new.
- "Operating costs are separate" as a closing line. It now sits inside box 2 as "retries, rewrites and hosting are extra", next to the figure it qualifies.
- "Code and setup" and "Prompts and tests" as chevrons. They are contents, not steps, and moved to the footer.

### Notes behind the slide


### Cost estimate

- **One run** is one CV: three model calls, one per piece of work. The QR check, the skill labels and the line checks make no model call.
- **Per call:** about 760 input tokens and 150 visible output tokens. Thinking at effort `low` adds an assumed 0 to 1,000 output tokens.
- **Cost per CV:**
  - Claude Opus 5.5: $0.02 to $0.08
  - Claude Sonnet 5.5: about $0.01 to $0.04
  - Claude Haiku 5.5: about $0.0005 to $0.002
  - A locally hosted open model: no token cost
- **Monthly, at 10,000 CVs:**
  - Opus 5.5: about $780
  - Sonnet 5.5: about $390
  - Haiku 5.5: about $20

  **To confirm:** GenU's real monthly scale, and the cost method the team agrees on.

### Cost of not having it

The figures below are **assumptions, to confirm with GenU**:

- **Writing the CV.** A youth worker or career adviser helps a young person write a first CV. That takes about 45 minutes per CV. At 10,000 CVs a month, that is 7,500 staff hours a month. With YoCV, the person does it alone in about 10 minutes.
- **Checking the CV.** An informal employer cannot check a CV today. They phone a reference, about 15 minutes per candidate, or they hire on trust. With YoCV they scan the QR code in under a minute.
- **Young people without a CV.** Many young people never get a CV written at all. Those who do not get one miss out on the applications that ask for one. We have no figure for this.

### What is live, rule-based and mocked

- **Live:** Yoma's public API, and the model call when a key is set. The one live model run so far was on a local open model.
- **Rule-based:** everything that decides what is true. That covers the line checks, the masking, the skill labels, the signed QR check and its withdrawal, the CV paper and the Word file.
- **Mocked:** the Yoma accounts, which are fictional people; the vouches, sent through simulated SMS and WhatsApp; the application to the listing; and the YoID write.

### Handover

1. The Yoma API owner compiles and tests the C# pack in `integration/yoma/`.
2. Do one live run with GenU's chosen model, and log its real token count.
3. Sign the QR check with Yoma's key and write it to YoID.
4. Rebuild the four screens on the shared design kit, next to the Liquid Thought YoID sharing screen.

**Still missing:**
- the Yoma sign-in client and consent text
- a screen reader pass
- translation

Everything else is in `handover/README.md`.

## Closing slide: the four new ideas

Nathan owns this slide. The examples come from the team's shared mock data, so every idea shows the same people and ids. Each owner still replaces the one-sentence idea and the cost of not having it with the text from their own slides.

| Idea | For | The idea in one sentence | Today, without it | Owner |
| --- | --- | --- | --- | --- |
| AI review of submitted proof | GenU operations | A confidence score on photos, locations and certificates submitted as proof, flagging duplicates and AI-made images. Example: four proofs for the Community Tree Planting Day; Halima's passes (0.93), and a reused photo, an AI-looking image and a mismatched certificate go to a reviewer. | Every proof is checked by hand. **To confirm:** Charisse's figure. | Charisse |
| AI co-author in the partner portal | Partners | Drafts a full opportunity listing from a short description. Example: Arewa Tech Hub's one-line note becomes the full listing for the Kaduna Youth Green Jobs Fair. | Partners write each listing by hand. **To confirm:** Jongmin's figure. | Jongmin |
| Talent Finder | Partners and employers | Partners search an anonymised pool of verified young people and notify the ones who match; the young person decides whether to share their CV. Example: "young women 18 to 24, digital skills, Kaduna" gives 214 matches; Halima is A12. | Partners source candidates by hand, outside Yoma. See `docs/new-ideas/talent-finder-brief.md`. | Nathan |
| RoleMap, employer role definition | Employers | Helps an employer set out the real skills and tasks a role needs, then matches talent to it. Example: Sunrise Solar's description becomes a list of tasks and 38 matches, against 9 before the diploma requirement was dropped; Halima is A12. | Generic job descriptions that match poorly. **To confirm:** Anagha's figure. | Anagha |

**The thread:** all four ideas read from or write to the same YoID record, Halima's `yoid-ng-7f3a0123`. That record is what the four prototypes build up across the journey, through the four handoffs: Saved Opportunity, Learning Plan, Skill Credential and Job Application.
