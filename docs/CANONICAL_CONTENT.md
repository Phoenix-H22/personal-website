# Canonical content

Source priority: (1) explicit owner corrections (this document and locked job-search facts), (2) `docs/source/Abdalrhman_M_Alkady_Resume_2026-07-13.pdf`, (3) LinkedIn export for discovery only, (4) active repo content.

**Public professional identity: Software Engineer.**

Not Founder, Senior, Lead, Principal, Architect, CTO, or “Backend-Focused Product Engineer” as the primary public role. “Full-Stack Software Engineer” may appear as contextual wording or a target-role synonym, but the main public role across the website is **Software Engineer**.

Public contact channels (owner correction, 2026-08-05): Email, LinkedIn, GitHub, Upwork, WhatsApp, and a direct phone line. The phone / WhatsApp number is `+201069683986` (E.164). This applies to the `/v2` Contact Signal Hub.

Structured experience inventory: `src/content/experience.ts`.

**Owner decisions of 24 December 2026** are written into the sections below: project counts and status (4), the degree (2), Smart Analyst wording and banned claims (3), and permission to name Theqah, NUPCO and Wasfaty (4). Where an older document disagrees, this one wins.

---

## 1. Profile

| Field | Value |
|-------|--------|
| Full name | Abdalrhman Mohamed Alkady |
| Display name | Abdalrhman M. Alkady |
| Role | Software Engineer |
| Location | Egypt |
| Email | alkady2019@gmail.com |
| LinkedIn | https://www.linkedin.com/in/alkady22/ |
| GitHub | https://github.com/Phoenix-H22/ |
| Phone / WhatsApp | +201069683986 (E.164) — published on `/v2` Contact Signal Hub |
| Availability | Open to Software Engineer roles and selected projects |
| Mobility | Open to remote roles and relocation opportunities |

Tone: strong practical engineer with real production exposure; still growing professionally. Do not sound overqualified, founder-first, or “superman engineer.”

---

## 2. Education

### Obour STEM School

- Period: 2018–2021 (content: 2018-09 → 2021-06)
- Level: STEM secondary education
- Location: Obour, Egypt
- Logo: `/images/education/stem-obour.png`

### University of Sadat City

- Faculty: Faculty of Computers and Artificial Intelligence
- Period: September 2021 – August 2025
- Degree: Bachelor of Computers and Artificial Intelligence
- **Degree result:** `A with Honors` *(owner decision, 24 December 2026; never "A+ with Honors")*
- **Graduation project:** Virtual Clinic / Dr. Robot, graded A+ *(the only place A+ may appear)*
- Compact UI: `A with Honors · Graduation project graded A+`
- Location: Sadat City, Egypt
- Logo: `/images/education/uscElsadat.png`
- Numeric GPA: not approved for the site

Do **not** use “Computer & Artificial Intelligence” as the degree/field itself.

---

## 3. Professional experience (locked)

All entries live in `src/content/experience.ts` with `publicationLevel`, sources, and confirmation notes.

### Primary Career path (homepage Timefield)

| ID | Company | Role (website) | Dates | Notes |
|----|---------|----------------|-------|-------|
| klliq | KLLIQ LLC | Software Engineer (Contract) | 2023-09 – 2024-03 | Short engagement; no inflated metrics |
| tjar | Tjar.sa | Software Engineer (Contract) | 2024-03 – 2024-05 | Laravel / Livewire / Tailwind |
| theqah | Theqah.sa | Software Engineer | 2024-08 – 2025-02 | First period |
| kayanac-erp | Kayanac ERP | Software Engineer (Contract) | 2025-03 – 2025-06 | First stint · fixed-term · historical |
| mohssilh | Mohssilh | Backend Software Engineer | 2025-03 – 2026-04 | **Ended** |
| theqah-rejoin | Theqah.sa | Software Engineer | 2025-09 – 2026-06 | Second period / rejoin after break · **Ended** |
| kayanac-erp-rejoin | Kayanac ERP | Software Engineer | 2026-08 – Present | **Current company role** · Full-time · second stint |

### Public Independent / Freelance lane

| ID | Company | Role (website) | Dates | Notes |
|----|---------|----------------|-------|-------|
| upwork-freelance | Upwork | Freelance Software Engineer | 2023-08 – Present | Personal Upwork profile · public Career “Freelance” lane |

### Phoenix Tech’s — preserved source, hidden from public Career

| ID | Company | Role | Dates | Status |
|----|---------|------|-------|--------|
| phoenix-techs | Phoenix Tech’s | Software Engineer | 2021-08 – Present | **Preserved in `src/content/experience.ts`** · `publicationLevel: "archive"` · **not** in `CAREER_TIMEFIELD_INDEPENDENT_IDS` |

**Rule:** Any future instruction to remove Phoenix from Career means **hide from public rendering only — never delete source data.**  
Re-enable by restoring `publicationLevel` (if desired) and adding `"phoenix-techs"` back to `CAREER_TIMEFIELD_INDEPENDENT_IDS`.  
Do **not** lead with Founder/CEO as public identity. Project provenance may still reference Phoenix internally.

### Supporting / archive (not primary Career path)

- Marqity Agency — supporting disclosure
- Phoenix Tech’s — archive (hidden from public Career; source retained)
- Eraasoft, Intsolutions, Maryzad — archive
- School leadership, instructor, graphic design, community roles — archive / Foundation only

### Current company role

**Kayanac ERP** (`kayanac-erp-rejoin`) — Software Engineer · **Full-time** — August 2026 – Present.  
Upwork may also be Present as freelance activity; it is not a substitute for the current company employment at Kayanac.

### Theqah / Kayanac multi-period display rule

Repeated employers must keep factual breaks. Do **not** publish continuous ranges that erase gaps.

- Theqah: two entries (`theqah`, `theqah-rejoin`) — do not publish Aug 2024 – Jun 2026 as one period.
- Kayanac: two entries (`kayanac-erp`, `kayanac-erp-rejoin`) — do not publish Mar 2025 – Present as one period.

Career UI is one card per experience id; rejoin entries must make the return visible. Current Kayanac copy stays short until more facts are confirmed; verified ERP outcomes stay on the first stint only.

### Verified outcomes (safe to publish in context)

**Mohssilh**

- 200 registered merchants
- 20K average monthly orders
- Approximately SAR 12M in order value across roughly 2–3 months
- Webhook failure rate reduced to nearly zero
- Zero downtime across a three-month period
- Product-sales reporting workflow materially optimized
- **Smart Analyst**, worded as the public résumé supports it: an Arabic assistant in production that answers merchants' questions from their own KPIs, orders, products and customer data, using OpenAI and Gemini. He refined prompts and context to cut inference cost, and added streamed answers, signed internal APIs, session tokens and per-store rate limits. No accuracy, usage or savings figure exists, so none may be added.

**Kayanac** (first stint Mar 2025 – Jun 2025 only)

- ERP used by 2,000 active employees
- ~60% reduction in operational error rates

Do not attach these outcomes to the Aug 2026 – Present rejoin until newly verified.

**Warqah** (project context, always name Warqah beside the figures)

- EGP 21M+ sales
- 100K+ orders
- 90K+ customers
- up to 10K orders on high-activity days

100K+ is the correct order count (owner, 24 December 2026). One screenshot shows 82K+: crop or replace that image, never retouch the number. The figures have no "as of" date, so do not give one.

**NABD** (project context)

- 5,000+ messages a week

NABD is founder-built, but other developers also contributed. Do not say "alone", "solo" or "end to end". The 200 merchants and 20K monthly orders belong to Mohssilh, not NABD.

### Do not publish (unsupported / retired)

- Theqah 200+ schools / 5,000+ daily transactions / 99.9% uptime / 60% checkout reduction / 35% server-load reduction
- Tjar 1,000+ stores / 99.9% availability / unsupported analytics figures
- Mohssilh 70–80% / 95%+ / 99%+ guessed percentage metrics
- KLLIQ 10K+ users / 35% / 50% / 30% optimization claims
- Generic invented scale claims

Added 24 December 2026. Each one has no source, contradicts its source, or is private to a client:

- "13 production systems" or "15 production systems". Say "16 systems built, 9 live today"
- Your Obour Guide: 397 and 143 tests, "7K+ locations", Redis
- Autopay EG: MySQL (it runs on PostgreSQL), Horizon, "2 wallet methods"
- Alzahaby: any backend work, including Laravel, Sanctum, server validation and the points ledger
- Wasfaty: OAuth2, HMAC, MQTT, Horizon, "live transactions", a year, or any volume
- Chocolate Smart Vending: "Shipped July 2026"
- Riders: 2 marketplace listings (one public listing was found, on WordPress.org)
- Tawfir: 4 user roles, 2 notification languages
- PinoyAid: 9 payment gateways, 11 donation steps
- Cashly: any user count, "linked to your bank", or automatic alert reading on iPhone
- Atlas Med: any figure from its website (sample screens), the client's name, or the university's name
- "Verified" on his own figures

Hero proof: maximum 2–3 strong points (currently Mohssilh merchants, monthly orders, and ~SAR 12M scope — or Warqah EGP scale in separate evidence contexts).

---

## 4. Projects

**16 systems built, 9 live today, 4 founder-built products** (owner, 24 December 2026). The site derives these counts from `ORBIT_COUNTS` in `src/lib/portfolio/projects/orbit-systems.ts`. Never type them into a component.

| Project | Status | Ownership | What he did |
|---------|--------|-----------|-------------|
| Warqah Store | Live | Client project | Backend and DevOps, as part of a team |
| Smart Lockers Platform | Live | Built at Theqah.sa | Backend, from the API to the agent on the locker |
| Autopay EG | Live | Own product | Backend, web app, Android app, store integrations |
| Your Obour Guide | Live | Own product | API, admin panel, Flutter app, website |
| Cashly | Live | Own product | Web app, API, admin panel, phone apps |
| NABD | Live | Own product | Platform and integrations, with others |
| Atlas Med | Live | Client project | App, API, website |
| Alzahaby Loyalty App | Live | Client project | **The app only.** The backend is the client's |
| Chocolate Smart Vending | Live | Built at Theqah.sa | Backend |
| Smart Analyst | Completed (his work ended April 2026) | Built at Mohssilh | The assistant, with the front-end team on the chat |
| Wasfaty Smart Vending | Completed (ran in Hajj season) | Built at Theqah.sa | Backend. Past tense everywhere |
| Riders Integrations | Completed | Client project | Shopify app and WooCommerce plugin |
| SIM Express | Completed (handed over before launch) | Built at Theqah.sa | Backend, as part of a team |
| Tawfir | Completed (never launched publicly) | Client project | Backend and web. Another developer built the customer app |
| PDF Extractor | Completed (private internal tool) | Client project | Backend and web interface |
| PinoyAid | Completed | Client project | Rebuilt from an existing script |

Only the nine marked Live may be called live. The other seven must never be.

Strongest public project set for job search: NABD · Warqah Store · Smart Lockers Platform · Your Obour Guide · Autopay EG.

**Websites:** Cashly is https://cashly.life. Atlas Med is https://atlasmedeg.com; atlasmed.app is an unrelated product, never link to it.

**Names and logos:** the owner has permission to show Theqah, NUPCO and Wasfaty (24 December 2026). See `docs/portfolio-v3/projects/OWNER_CONFIRMATION_REGISTER.md`, rows 5 and 6.

Public project roles stay mid-level and **specific to the work** (backend, DevOps, Flutter, Laravel/Vue, and so on). They must not use Founder, Architect, Owner, Lead, Senior, Principal, or CTO as a title. "Founder-built product" and "My own product" are allowed as ownership labels, never as a job title.

---

## 5. Older project records

`src/content/projects.ts` is an older list and is not the source for the projects above. Two of its entries are not on the public projects list: Merchant Operations and Salla Automation (Mohssilh, client-confidential) and Virtual Clinic / Dr. Robot (graduation project, A+).

**Docs-only (no public entry):** SaboraTV, ASFEC, Queue SaaS, Website Monitoring SaaS, Easy Spelling LMS, ERP and payroll systems, LUQTA, payment and auction platform, other private client systems

---

## 6. Achievements and certificates

Certificates, from the latest résumé, as shown in the Education section:

- ICSI CNSS Certified Network Security Specialist
- Cyber Security Foundation (CSFPC)
- Introduction to Programming Nanodegree, Udacity and MCIT
- AWS Academy Cloud Foundations

Academic results, kept as separate entries:

- Graduation project A+ (Virtual Clinic / Dr. Robot)
- A with Honors (overall degree result)

Languages: Arabic and English. No level is published.

From owner / proof-engine:

- Upwork Top Rated · 100% Job Success Score — lower homepage social-proof section only (owner decision 2026-11-23: keep freelance-platform credentials out of the hero for full-time job search; hero proof ribbon uses the verified Mohssilh 20K average monthly orders instead)

Certificates appear only as the plain list in the homepage Education section: no badges, logos or cards. Eraasoft recognition belongs in training / certifications / awards contexts if surfaced, not the primary Career path.

---

## 7. Contact publication rules

Publish channels: Email, LinkedIn, GitHub, Upwork, WhatsApp, and direct phone (`+201069683986`, E.164). The WhatsApp deep link uses `https://wa.me/201069683986`; the phone uses `tel:+201069683986`.

Résumé PDF: `public/Abdalrhman_M_Alkady_Resume.pdf`. Do not link the older `public/documents/Abdalrhman_Alkady_Resume.pdf`.  
Availability and mobility: content-driven, not hardcoded in components.

---

## 8. Company and education assets

See `src/content/portfolio-assets.ts`.

Wired company logos: Mohssilh, Kayanac, Theqah, Tjar, KLLIQ, Eraasoft, Phoenix Tech’s, Marqity, Maryzad.  
Missing: Intsolutions (+ community orgs).  
Upwork Hero path unchanged: `/images/upwork.png`.

---

## 9. Resolved conflicts (historical)

These are **resolved** and must not be reopened without new owner evidence:

- Mohssilh LinkedIn January 2025 start conflict → **March 2025 – April 2026**
- Theqah Present conflict → first period ends **February 2025**; second period **September 2025 – June 2026**
- University July 2025 graduation conflict → **August 2025**
- Degree result conflict (A-grade, A+ with Honors) → **A with Honors**, 24 December 2026
- Theqah, NUPCO and Wasfaty names and logos → **approved by the owner**, 24 December 2026

---

## 10. Remaining open items (non-blocking)

- Company URLs and logo rights for missing marks
- Live / repository links for private projects
- The résumé PDF words the degree as "Excellent with Honors", while the site says "A with Honors"
- Exact LinkedIn marketing titles may differ from website titles by design (LinkedIn = search; website = clarity)
