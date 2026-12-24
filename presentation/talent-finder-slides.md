# Talent Finder: slide text (draft)

Two slides for the New Ideas section. Source: `docs/new-ideas/talent-finder-brief.md`. Screens: `mockups/talent-finder/`, online at https://greenglow7.github.io/yocv-prototype/mockups/talent-finder/. Every screen carries the band "Mock-up. Not a working build. Fictional sample data." Keep it visible in any screenshot. Names, ids and numbers come from the team's shared mock data (BBS x GenU).

---

## Slide 1. Problem & Concept

**Title:** Talent Finder: let partners find young people whose skills Yoma confirms

**Who it is for**
- Partners who list work and placements on Yoma
- Young people with Yoma learning, credentials or vouches who want to be found

**How it is done today**
- Post a role, wait, screen unverified CVs by hand
- Partners cannot search what Yoma records
- A young person who fits but misses the post is never found

**The time and cost of not having it**
- About 2,400 partner hours a year, about USD 24,000
- Worked as: 6 hours saved per role × 10 roles × 40 partners × USD 10 an hour
- Small print on the slide: "Assumption, to confirm with GenU. Not a measurement."
- Not counted: missed placements and GenU staff time spent brokering introductions

**The idea in one sentence**
Partners search an anonymised, opt-in pool of young people with skills confirmed from Yoma, vouched for, or self-declared and send a notice about a real Yoma opportunity; the young person decides whether to share their CV.

---

## Slide 2. Mock-up Walkthrough

**Title:** From search to a shared CV, without exposing anyone

**The example:** Sunrise Solar Ltd searches for "young women 18 to 24, digital skills, Kaduna" and gets 214 matches. Halima is A12.

**Screen A: `mockups/talent-finder/results.html`** (partner, desktop)
1. 214 anonymised cards. A12 reads "Phone repair and sales, Kaduna State". No name, photo, town or contact
2. Every skill carries its evidence: Confirmed from Yoma, Vouched (confirmed by them, not by Yoma), Self-declared
3. Tick profiles to notify; references change with every search
4. Fewer than 5 matches: no list, no number

**Screen B: `mockups/talent-finder/young-person.html`** (young person, Yo-ID on a phone)
1. The notice names the partner, the live Yoma listing and why they matched: Solar Installation Assistant (Trainee), Sunrise Solar Ltd, Kaduna, ₦85,000 a month, made with RoleMap; Digital Literacy (Confirmed from Yoma) matched
2. "Share my CV" hands over Halima's YoCV CV check link, the same one behind the CV's QR code. Applying sends the Job Application
3. "Not interested" tells the partner only "no reply"
4. "Let partners find me" can be turned off at any time

**Yoma and Yo-ID data it uses**
Skills (Lightcast), completions, wallet credentials, YoVouch tier (no counts), state or region, gender and age band as set in Yo-ID, availability, an opt-in flag, the partner's listing id, the YoCV CV check.

**Safeguarding rules** (the team's proposed rules, drafted after the final deliverables call of 11 December 2026, not yet agreed by GenU or Yoma)
- Pool holds only people aged 18 or over, as set in Yo-ID. That age is self-declared, so Yoma's decision on self-declared age comes first
- Only partner organisations approved by Yoma hold the Talent Finder permission
- A new partner's first notices are checked by Yoma operations before they are sent
- A notice points only to a live listing the partner owns, passed by the Ziqi listing checker where it is in use
- No name, photo or contact until the young person shares; only "no reply" if they decline
- Notices carry no links, phone numbers or emails
- Under-18s stay out of the first pilot; a guardian-consent route is an open question, not a plan

Precondition: GenU and Yoma agree the safeguarding and data-protection rules before any pilot, as set on the final deliverables call of 11 December 2026.

**What it would take to build**
Search index on Yoma's backend · consent and availability fields in Yo-ID · in-app notice plus SMS or WhatsApp nudge · partner role checks, hold queue for first notices, rate limits and audit log. Rough effort: 12 to 16 developer-weeks (assumption, to confirm with Yoma).

---

## Slide 3. Cost and Handover

Added 2026-12-08. Same layout as the team's Cost and Handover slides: a Costs box with three arrows on the left, three Handover rows on the right. Talent Finder is a mock-up and makes no AI call, so there is no cost per run. Every figure is an assumption from `docs/new-ideas/talent-finder-brief.md`.

**Title:** Talent Finder: Cost and Handover

**Subtitle:** With no AI cost per search, Talent Finder is a mock-up ready for Yoma's developers to scope

### Costs (three arrows)

1. **Build:** about 12 to 16 developer-weeks for the search index, the Yo-ID opt-in setting, notices and partner screens
2. **Run:** no AI cost per search. It queries records Yoma already holds, so the cost is hosting plus SMS or WhatsApp nudges
3. **Without it:** about 2,400 partner hours a year, about USD 24,000, spent sourcing and screening unverified CVs by hand

Small print under the box: "Assumptions, to confirm with GenU and Yoma. Not measurements."

### Handover (three rows)

| Heading | Line under the heading | Text on the right |
|---|---|---|
| GenU Alignment | Built on what Yoma already holds | Talent Finder reuses Yoma skills, completions, wallet credentials and the YoCV CV check. Only two Yo-ID settings are new: the opt-in and availability |
| Privacy and Consent | The young person stays in control | Only young people who opt in can be found. Partners see no name, photo or contact, and fewer than 5 matches shows no list. The pool holds only people aged 18 or over, as set in Yo-ID. |
| Next Steps | Decisions for GenU and Yoma | Confirm partner numbers with GenU, have Yoma's developers size the build, agree the safeguarding and data-protection rules with GenU and Yoma, and run a privacy review before a pilot with a few partners |

Handed over today: five mock-up screens in `mockups/talent-finder/`, the design brief, and the team's shared mock data. Nothing is built.
