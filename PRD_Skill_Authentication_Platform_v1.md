# Product Requirements Document (v1)
## Skill Authentication Platform — [Product Name TBD]

*Draft v1 — Founder: Soham, VNIT Nagpur*

---

## 1. Executive Summary

In campus placement drives, most students list the same in-demand skills (Python, Data Science, ML, AutoCAD), which reduces selection to small formatting details and luck rather than real capability. Recruiters have no fast, reliable way to distinguish a genuine skill claim from an inflated or copied one.

This product gives students a **verified, current, industry-relevant skill score** — built from evidence (projects, GitHub, certificates) plus a calibrated test — shown to recruiters as one additional, trustworthy filtering factor alongside the resume and interview. It does not replace recruitment; it reduces noise and helps genuine skill surface.

---

## 2. Problem Statement

**For students:** Genuine skill often looks identical to inflated/copied skill on a resume. A strong student can be filtered out over a small detail or unlucky interview question, while a weaker one with a polished resume advances. There's no way to prove a claim is real.

**For recruiters:** No fast way to verify a listed skill without manual screening (interviews, ad hoc tests) — costly at placement-drive volume. This gets worse every year: 72% of candidates admit to exaggerating skills on resumes, and 87% of Indian job seekers now use generative AI to polish resumes, making claims look more credible while being less verifiable.

**For colleges:** No evidence-backed way to demonstrate student readiness to recruiters beyond CGPA and placement statistics.

**Why now:** AI-polished resumes are accelerating the trust gap between how a resume *looks* and what it *proves*. Existing tools solve only part of the problem — assessment platforms (HackerRank, Codility) test but ignore prior evidence; placement platforms (Superset, Unstop) manage workflow but don't verify claims themselves.

---

## 3. Target Users

| User | Role | Need |
|---|---|---|
| Undergrad student (placement-bound) | Primary user | Prove real skill; stand out from identical resumes |
| Recruiter (campus hiring) | Primary customer | Fast, trustworthy skill signal alongside resume/interview |
| College placement cell | Secondary customer / distribution channel | Back placement claims with evidence; attract recruiters |

**Launch geography/tier:** Tier 1 / Tier 2 colleges first (stronger baseline skill density + recruiter presence), starting with VNIT Nagpur as the initial pilot institution.

**Launch branch:** One branch first (CSE **or** Civil — decision pending), before expanding to the second. Rationale: avoid splitting limited early resources across two content pipelines simultaneously.

---

## 4. Product Vision & Positioning

> "CGPA authenticates general academic consistency. Our score authenticates current, specific, industry-relevant skill capability — same familiar report-card format, different and more relevant data underneath."

- **Not** a placement platform (not competing with Superset/Unstop — no full student profile, no workflow management).
- **Not** a replacement for interviews or existing screening — an *additional filtering factor*, same functional role as CGPA.
- **Is** a narrow, verified layer: "is this specific skill claim true, and how confident are we."

---

## 5. Core Mechanism

### 5.1 Two-Stage Verification Pipeline
1. **Evidence Scan (AI):** Student submits GitHub repos, project links, certificates for a claimed skill. AI produces a plausibility-based **Evidence Score** (code complexity vs. claimed level, commit history authenticity, meaningful use of the skill vs. superficial).
2. **Process-Based Test:** A test calibrated to the evidence hypothesis, evaluating *approach and reasoning*, not just final output (plan before coding, intermediate checkpoints, justification questions). Produces a **Test Score**.
3. **Combined Score:** Displayed alongside both individual scores. Starting weight: **50/50**. This weight is **not fixed** — it is corrected batch-over-batch using recruiter feedback and (eventually) real placement outcome data. Branches may diverge over time (e.g., CSE test-weighted, Civil evidence-weighted) based on observed reliability.

*(Test content design — question format, scoring rubric, who builds the first Python/SQL/DataFrames and AutoCAD test sets, and what raw data the test outputs — is flagged as a dedicated open item; see Section 9.)*

### 5.2 Test Refresh
Test content is versioned and refreshed periodically (e.g. monthly) to track market-relevant skill patterns. Recruiters see which version/date a score is from — recency becomes part of the trust signal. Students may retake a skill test to improve their score.

### 5.3 Domain-Specific Content, Universal Mechanism
The evidence + test pipeline is the same structurally across branches. The *content* (what counts as evidence, what the test covers) is domain-specific, defined by a subject-matter expert per branch (founder acts as domain expert for Civil at launch; a collaborator/hire needed for CSE and future branches).

---

## 6. Student Experience

- Student builds a profile, lists skills they want verified (e.g., Python, SQL, DataFrames for CSE; AutoCAD, STAAD Pro, project evidence for Civil).
- **Free:** Evidence submission for first 3–4 skills.
- **Paid:** Test verification — student pays to test up to 3 skills of their choice per payment.
- **Student Scorecard (self-facing):** An aggregated, transcript-style view of all verified skills — motivational, not the primary recruiter-facing artifact.
- **Consent:** Neutral opt-in toggle per skill — "show to recruiters" or not. Non-disclosure is framed neutrally (not flagged as suspicious) to preserve genuine consent. A gentle, occasional reminder nudge is sent late in the placement cycle if a student hasn't shared any evidence — framed as help, not pressure.

---

## 7. Recruiter Experience

- **Free/default tier:** Recruiter sees skill name + Evidence Score + Test Score + Combined Score for a student. Enough to filter/shortlist quickly.
- **Paid add-on tier:** Recruiter unlocks full evidence detail (specific projects, GitHub links, submissions) — gated by student consent.
- Recruiter accesses this per student (shared link) at MVP stage — no cross-student search/filter yet (Phase 2+).

---

## 8. Monetization

- **Campus-drive-based, time-boxed access model:**
- College/recruiter pays a bare-minimum fee to unlock a specific college's student data for the duration of a designated placement drive window.
- Additional fee to unlock full evidence detail per student (where student has consented).
- Re-access after the drive window closes requires renewed payment.
- **Framing for recruiters:** Marginal cost per hundred students is small relative to existing screening costs (interviewer time, manual technical rounds) — this is a cost-reduction and confidence-boosting add-on, not a new expense category.

---

## 9. Open Items (Not Yet Resolved)

1. **Test design specifics** — content format, scoring rubric, output data structure (single score vs. full log), and who builds the first test sets for CSE (Python/SQL/DataFrames) and Civil (AutoCAD/STAAD Pro). Flagged by founder as the hardest and most important unresolved piece — deserves a dedicated design session.
2. **First launch branch** — CSE vs. Civil as the single first pilot (before expanding to the second).
3. **Product name.**
4. **First institutional relationship** — whether a real contact exists at VNIT's placement cell (or equivalent) to pilot this with actual recruiters during a live drive.

---

## 10. Success Metrics

**Fast signal (weeks — validates the product functions):**
- Number of students completing verification for at least one skill; drop-off rate during evidence/test flow.
- Number of recruiters who actually unlock and view scores during a live drive (not just sign-ups).
- Qualitative: at least one recruiter reporting the score changed a real screening decision.

**Slow signal (one full placement cycle — validates the score is meaningful):**
- Correlation between students scoring 7+ (combined) and actual placement/shortlist outcomes, compared to non-verified or lower-scoring students.
- Recruiter/college retention — do they come back for the next drive.

**Pre-product validation (before/alongside build):**
- Direct conversations with real recruiters/placement coordinators: would they look at a verified score, would they pay for it. This is the cheapest, fastest validation step and should happen in parallel with or before full build-out.

---

## 11. Non-Goals (Explicitly Out of Scope for MVP)

- No cross-student recruiter search/filter (only per-student shared link or per-college drive-based access).
- No integration with Superset, Unstop, or other ATS/placement platforms.
- No more than one branch at initial launch, expanding to a second only after validation; no more than 3 skills per branch initially.
- No human-expert (faculty) verification/co-signing layer yet — pure AI evidence + test for MVP. Planned for a later phase once funded.
- No "communication skill" testing layer yet — parked as a background idea for future consideration.
- No blended-score-only display — evidence and test scores always shown separately alongside the combined score.

---

## 12. Future Phases (Phase 2+)

- Human supervision layer (faculty/domain experts spot-check or co-sign ratings) — premium trust tier.
- Expansion to additional skills within CSE/Civil, then additional branches.
- Cross-student recruiter search/filtering at scale.
- API/integration layer for colleges already using Superset or similar platforms (infrastructure model, not just standalone directory).
- Possible "communication skill" assessment layer.
- Tier 3/4 college expansion once model is proven at Tier 1/2.
