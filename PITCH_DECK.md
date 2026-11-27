# MemoryVault Voice

## Slide 1 — MemoryVault Voice

**Your study material, ready to talk back.**

Ask a question in English, Hindi or Hinglish. Hear an answer from your own notes, with the page to check.

## Slide 2 — The problem

Students already have the material. They lose time finding the right page.

PDFs, class notes, screenshots and assignments pile up across folders. Before an exam or practical, students remember the concept but not where they read it. Keyword search adds friction, especially when the question comes naturally in Hindi or Hinglish.

**MemoryVault:** speak a question → search saved study material → hear a grounded answer → open its source.

## Slide 3 — Who it serves

**First users:** Indian college students, especially those studying from digital notes and PDFs and comfortable asking questions in English, Hindi or Hinglish.

**Market context:** India recorded 4.33 crore higher-education enrolments in AISHE 2021–22. This is the broad student population, not a forecast of customers.

**First pilot target:** 100–200 students across 2–3 colleges, spanning subjects, devices and study habits.

Source: Ministry of Education, AISHE 2021–22 release, 25 Jan 2024 — https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1999713&lang=2&reg=48

## Slide 4 — The product

**Speak. Understand. Search memory. Answer. Follow up.**

The working demo includes browser speech input and playback, transcript confirmation, English/Hindi/Hinglish handling, context-aware follow-ups, local TF-IDF retrieval, source references, and a page-by-page source viewer. It starts with searchable sample packs for Electrical Engineering Units 1–3, Programming and Mathematics.

Answers are composed from retrieved passages. When the material has no match, MemoryVault says it could not find the information.

## Slide 5 — Dependencies and resilience

**Current demo:** FastAPI and a local TF-IDF index run without an AI key. Voice uses the browser Web Speech API; support and speech service availability depend on the browser and network. A text input fallback remains available. Microphone capture requests browser noise suppression where supported.

**If speech is unavailable:** type the question and use local search. **If there is no relevant saved passage:** show a clear not-found response; do not invent a source.

**Next technical step:** evaluate multilingual speech and embedding services against pilot queries before choosing a paid provider. Budget caps, cached results and local retrieval can limit cloud use. Cloud transcription is not a current capability.

## Slide 6 — Launch and proof

**1. Pilot:** recruit 100–200 students through 2–3 college clubs and faculty partners. Begin with the included subject packs; collect consented, anonymized task feedback.

**2. Measure:** compare time to find an assigned answer with manual search; check answer relevance and cited page against the source; track next-week return use.

**Targets, not results:** 50% less search time; 80% of test answers supported by the correct source; 70% weekly return use.

**3. Grow:** use exam-season study groups to recruit the next campus cohort. Add uploads and shared subject vaults only after pilot accuracy and repeat use are established.
