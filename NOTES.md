# LuminaCycle Pro v4 — working notes (read this first after any context reset)

## Rules from the user (free plan, tight token limits)
- NEVER use sub-agents / parallel work. Work sequentially, in small working releases; send each with SendUserFile.
- Medical info only from authentic sources (WHO, MoHFW/NHM/ICMR, NHS, CDC, ACOG, ADA, MedlinePlus, NIH ODS). Show source label next to health info in-app. If unverified → leave out. No doses/diagnosis.
- Final replies short (mobile). Keep thinking/tool output small. Never push to GitHub unless asked. Never ask for credentials.

## Layout
- /home/claude/lumina: build.js, src/{head.html,sw.js,css/*.css,js/*.js}, test/*.test.js (+pw.js helper), out/, content/ (SCHEMA.md, STYLE.md — schemas now only used loosely), tools/validate-content.js, backup of v3 at /home/claude/backup_v3.
- Build: `node build.js test` (node bundle of parts 01–04), `LC_DEBUG=1 node build.js html` → out/debug.html (window.__LC), `node build.js html` → out/index.html + out/sw.js.
- Storage key stays `luminacycle_pro_v3` (schema number inside data = 4 from v4). Tests: see test/run-all.sh (one line per suite).

## v4 product model
- Stage (one): teen · cycle · preg · pp · peri · meno. Modes (stackable, time-bound): ttc · contra · delay · bf. Conditions: pcos thyroid diabetes htn anemia endo fibroid migraine pmdd gdm.
- Profile adds: age{v,on}, dob?, stage, modes{}, conds[], ht, bg, allg, ec, dr; preg{lmp,edd,m}, pp{date,mode}; lists: vit[], labs[], appts[]; meds v2 (dose, freq, times, start/end, purpose, by, ing[]).
- Day adds: x{} extras (whitelisted numeric keys), ev[] life events (replaces Notes; legacy note kept), lh/preg 'faint', meds counts.
- Fertility & body signs section: ALWAYS show BBT, mucus, LH test, pregnancy test, weight (v3 gated them by goal → that was the "missing on mobile" cause).
- Tabs: Today · Calendar · (+Log) · Health · Learn; "More" opens from the avatar. Health = Overview/Medicines/Records/Charts. Learn = Guides (General | Country) / Ask Lumi / Help.
- Country (settings.cc): IN (full), GB, US, ZZ(global). Language (settings.lang) is independent of country; country only suggests defaults.
- i18n: English text is the catalog key; DOM localizer + t(); packs lang/<code>.js; fallback chain lang → hi (Devanagari langs) → en. Hindi complete first; other 21 languages: core strings, beta label, exportable catalog for native-speaker review.
- "Lumi AI" = on-device rules + statistics (no cloud). Photo scan = pluggable reader (TextDetector / OCR pack / optional service URL) + tested text parsers; default flow = photo shown + paste/type text → parsed → review → save.

## Release plan (each: build, test, deliver)
A. Fertility fix, Profile (age, stage, modes, conditions), Health Life Events, Meds v2 (dose etc.), Journey sheet.
B. Health tab: vitals, labs, appointments, charts; parsers + scan flow.
C. Lumi: Today's Guide, insights/body story, Ask Lumi; Guides (general + India/UK/US) with sources.
D. i18n framework + Hindi + Country/Language settings; then other languages' core strings.

## Status
(update below as releases land)
- [x] A  (v4.0 release 1) DONE+tested: data model, 02b-health.js (Preg/Meds), 05b-forms.js (DR/F forms), day sheet rewrite (08-log.js), 08b-meds.js, 08c-events.js (life events + readings), 09b-journey.js (My journey + My details), onboarding (age/stage/modes/conditions), Today stage heroes + dose circles, IO (CSV/merge), SW cache lcp-4a. Medical wording verified vs NHS (baby movements, pregnancy bleeding, postmenopausal bleeding).
- [ ] B  Health tab (vitals flags, labs dictionary, appointments, charts), parsers + scan flow, medicine safety checks (verify IOM/WHO/ADA ranges first)
- [ ] C  Lumi + Learn/Guides (+ sources)
- [ ] D  i18n + Country/Language + Hindi + other languages (Beta)

Tests: node test/<name>.test.js after `LC_DEBUG=1 node build.js html` (+ `node build.js test` for pure ones). New: health, v4a (onboarding + Test/Mucus visible 320-768px), v4b (meds/events/vitals/journey), v4c (stage extras).


## Release 2 progress (2026-12-14)
- [x] Lumi Charter PDF (docs/Lumi-Charter-draft-v0.1.pdf) sent for review
- [x] R2.1 smart logging: intimacy details hidden until Protected/Unprotected (desire, intimate symptoms, method, slipped; EC only within 5 days of unprotected/slip); desire forecast hidden for <18 or intimacy tracking off; water in mL (glass/bottle/goal); alcohol (type, mL, % ABV, g pure alcohol), caffeine (type, mL), tobacco (type, count+unit), exercise intensity; 11 per-condition logs (PCOS, thyroid, diabetes, GDM, htn, heart (new), anaemia, endo, fibroids, migraine, PMDD); quick-add readings from condition logs. Tests: test/v41.test.js (69).
- [x] R2.2 readings plan + separate exports (v4.2): plans in profile.plans (kind, 1-6 times a day, start/end, doctor's limits), Today circles, Health tab (6th nav slot), charts (daily averages above 90 readings), time-of-day table, reading form with 'when taken' + AHA measuring tips + >180/120 safety dialog (AHA, 112), readings-only CSV/report (IO.csvReadings / IO.readingsReportHTML), phone alarms (.ics, custom lock-screen text), women's-health CSV asks about intimacy details (off by default) and never contains readings. Tests: readings.test.js (41), v42.test.js (64).
- Sources used in R2.2: NHS blood pressure reference ranges (90/60-120/80 ideal; 140/90 clinic and 135/85 home average = high; <90/60 low), AHA home measuring steps and 180/120 re-check + emergency signs.
- [x] R2.3 My body (BMI formulas, measurements, body map, goal planner) · [x] R2.4 Ask Lumi (src/js/02e-kb.js, 02f-lumi.js, 18-lumi.js) · [x] R2.5 labs + medicine/lab scanner (02g-scan.js, 08e-labs.js) · [ ] R2.6 Today's Guide + Guides · [ ] R2.7 languages
- Lookup tables now null-prototype (`dict`), list entries use `rej` (reject below minimum).
- Sources used this release: NHS heart attack (call emergency number, don't drive), NHS pregnancy alcohol (UK CMOs: safest not to drink) and caffeine (200 mg; instant coffee ~100, tea ~75, cola 40, energy drink 80).


## Status (2026-12-18) — checkpoint pushed to branch v4-dev
- Newest user rule: do NOT build/deliver a new version every time; finish ALL remaining work, then ONE final release. No sub-agents, work sequentially, medical facts only from authentic sources (StatPearls/NHS/NICE/CDC/ACOG/WHO/PIB-MoHFW), no doses/diagnosis.
- `bash test/run-all.sh [regex]` builds everything and prints one line per suite (33 suites green at this checkpoint).
- R2.6 in progress. DONE: software 3D engine `src/js/02i-m3d.js` (parametric meshes, painter's algorithm, picking) and scenes `src/js/02j-scenes.js` (pelvic anatomy with cut-away, ovary through one cycle). Tests: `test/m3d.test.js`.
- R2.6 TODO: scenes for embryo (day 0-7) and breast; DOM viewer (canvas, drag/pinch, legend, part notes with source labels); guides data (`02h-guides.js`: ~20 articles, source registry, search, `todaysGuide(ctx)`); SVG figures (HPG axis, hormones across the cycle, steroid pathway); Guides library UI + entry points; content-hygiene tests; browser test + screenshots.
- R2.7 TODO: language/country layer (Hindi first, 22 scheduled languages; be upfront about review tiers). Rename PCOS to "PCOS / PCOD (PMOS)" in UI labels.
- Final release TODO: bump SW cache (`lcp-5`), full regression, production build, deliver once.


## Status (2026-12-21) — R2.6 and R2.7 code complete; only final regression + release left
- R2.6 DONE: 3D engine (02i-m3d.js) + scenes (02j-scenes.js: pelvis cut-away, ovary through the cycle, embryo day 0-7, breast), DOM viewer (M3V), guides data (02h-guides.js: ~33 articles, source registry, search, todaysGuide), Guides UI (20-guides.js). All health facts from StatPearls/NHS/NICE/Endotext/PMC/PIB-MoHFW; unverified items left out.
- R2.7 DONE: `00-locale.js` (pure engine: packs, patterns `{0}` text / `{#0}` number, auto language, country helplines), `21-locale-ui.js` (Language screen, pack import/export, boot), built-in packs `21-pack-hi.js` (Hindi, ~1340 strings, Beta) and `21-pack-mr.js` (Marathi, ~240 strings, Beta). Other 20 languages: "Not translated yet", importable. See docs/TRANSLATING.md.
- Honesty rules kept: built-in packs are machine-assisted drafts (`rev:'none'`), imported packs are never "Reviewed", health guides/Lumi answers/source titles stay English (`data-nt` marks), Lumi greeting says answers are in English when another language is on.
- Countries: IN full; GB (999, Samaritans 116 123, Childline 0800 1111), US (911, 988); ZZ shows no invented numbers. Lumi answers for non-IN: India helpline text swapped, Tele-MANAS source replaced by the country's own source.
- Tests: `node test/i18n.test.js` (227 checks, Node), `node test/v45.test.js` (119 checks, browser). Full regression: `bash test/run-all.sh`.
- LEFT: full regression → bump SW cache to `lcp-5` → production build → copy to deliver/ → deliver ONCE → offer GitHub push (branch v4-dev; main = v3).
- 2026-12-21: FINAL v4.3 delivered (deliver/LuminaCycle-Pro-v4.3.html, SW cache lcp-5, APP.version 4.3.0). 37 suites green. Not pushed: GitHub branch v4-dev is at commit ac6b531 (main = v3). Push only when the user asks; update the repo README + docs/TRANSLATING.md in that push.
- 2026-12-21 16:30: PUSHED v4.3 to GitHub branch v4-dev (commit 91f4b5a, repo vaibhavdeore36/luminacycle-pro). main untouched (remote main = e9b51b1, v3). The repo copy is /home/claude/luminacycle-pro (copy files from here, never rm -rf with shell variables). If the user says "merge to main": fetch first, then merge v4-dev into main (keep v3 README note accurate).


## Status (2026-12-24) — Release 3 (v5.0) code complete; full regression + final release in progress
User asks (2026-12-21 21:58): (1) remove the Health tab (it is covered by My readings), (2) merge My body and My details into one More option, (3) Ask Lumi must answer "when was my last period" from the person's own logs, (4) make Lumi a small on-device AI for the PWA that only covers women's health and answers what a gynaecologist or doctor would, (5) prescriptions: enter dose, times a day and days once, then only tick doses on time.
- DONE (1)(2): bottom nav = Today, Calendar, +, Insights, More. More → "My details & body" (Insights → Body tab holds About me + measurements). "My readings" page (old Health) is a sub-page of More.
- DONE (3): `02g-lumi-data.js` answers from the person's logs before anything else (last/next period, cycle length, medicines taken today, BP, weight, course progress...). Test: `test/lumidata.test.js` (208), `test/lumidata-ui.test.js` (39).
- DONE (4): honest design = on-device retrieval AI (no cloud model, nothing leaves the phone). Pipeline in `02f-lumi.js`: safety layers → own data → reviewed answers (`LUMI_KB`, 93 entries: `02e-kb.js` + `02e-kb2.js` + `02e-kb3.js`, each with official sources, age tiers, doctor line) → guide passages (`02g-lumi-guides.js`: BM25 + "what is X" topic lookup, word for word, never writes new medical text) → clarify → scope (`LumiGuides.scope`: off-topic gets "I can only help with women's health") → "I would rather say so than guess" + save for the doctor. Guards: long words nobody knows are not guessed at, under-13 and teen limits, no doses, no brands, no diagnosis. A generative LLM is NOT used (it would need a cloud key or about 1 GB on the phone); possible future opt-in only. Tests: `test/lumi.test.js` (2791), `test/lumiscope.test.js` (364), `test/guides.test.js`.
- DONE (5): prescription courses (`08b-meds.js`, `02b-health.js` Meds.slots/course, Today dose circles with on-time/late/missed/overdue, course card, phone alarms). Test: `test/rx.test.js` (44).
- Translations: `tools/i18n/hi12.tsv` and `mr3.tsv` (machine-assisted drafts, Beta). Check with `node tools/i18n/coverage-screens.js hi`.
- Release steps: `bash test/run-all.sh` → SW cache `lcp-6`, APP.version `5.0.0` (done) → `node build.js html` → copy `out/index.html` to `deliver/LuminaCycle-Pro-v5.0.html` → deliver once → offer GitHub push (branch v4-dev is at 91f4b5a; none of release 3 is pushed; update repo README and docs when pushing).

## Update (2026-12-25) — the site kept showing 4.3 after v5.0 was published (service worker fix)
Report: https://vaibhavdeore36.github.io/luminacycle-pro/ still showed 4.3 although GitHub Pages had deployed v5.0 (deployments API: success). Cause was the offline worker, in two parts: (1) it answered with its saved copy first and only refreshed in the background, and (2) the start-page copy (`./`) was taken when the worker installed, through the browser's 10-minute HTTP cache (GitHub Pages sends max-age=600), and the background refresh wrote a different key (`./index.html`), so `/` was never refreshed until the cache name changed.
- Fix in `src/sw.js` (cache `lcp-7`, `index.html` byte-identical to the delivered v5.0): the app page is network-first (`cache: 'no-cache'`, falls back to the saved copy when offline, on a server error, or after 3.5 s), one saved key `./index.html` replaced by every good answer, install fetches with `cache: 'reload'`, other pages of the site (docs, notes) are not intercepted.
- Test: `test/swupdate.test.js` (12 checks, local server that sends max-age=600 + ETag like GitHub Pages; control run proves the old strategy still shows the previous release). `prod.test.js` still passes. Fixture: `test/fixtures/sw-swr-old.js` = the old worker.
- A phone that still runs an older worker shows the old copy once; the new worker installs in the background, the next open shows the current release. Do NOT tell people to clear site data (that erases their logs).

## Release 4 — "Level 1 → 100" (started 2026-12-25) — plan agreed with the user
User (2026-12-25 11:07, /feature-dev): "consider this app as level 1 … make it 100 … peak creativity, unique for womenhood". Answers: privacy line = **on phone + she can share** (no accounts/server; sharing only by her own tap: text/file/QR); first waves = Safe space, Talk to log, Cycle Lab, Care calendar; delivery = **small waves, test, push each to the live site** (https://vaibhavdeore36.github.io/luminacycle-pro/, Pages deploys main in ~1 min; the new network-first SW shows it on the first open). Standing rules still apply: NO sub-agents, sequential, authentic medical sources only, token-frugal, plain-language replies.
- Later pillars (not yet asked for): Together by choice (sealed share cards, partner support card, first-period companion), Beautiful & familiar (Cycle Mandala, bead-necklace view, probability fan), Unbreakable (phone-to-phone transfer without cloud, backup reminders, accessibility, fuller Hindi/Marathi).
- **Wave 1 = Safe space + Talk to log.** Existing: `settings.discreet` already renames the app "Daily Notes" (brandName() in 05-ui.js). New: calculator disguise (PIN + "=" opens the app), decoy PIN → separate decoy DB (`APP.key+'_decoy'`, own snapshot key; erase in decoy mode erases only the decoy), quick-exit button/brand double-tap, safety card (≤3 trusted contacts, call/SMS, location only on tap), disguised PWA name/icon; "Say it" free-text logging (English/Hinglish/Devanagari, negation, intensity, dates, confirm chips; never saves without confirm); read-aloud with local voices only.
- **Wave 2 = Cycle Lab + Care calendar** (needs web-verified sources: PBAC Higham 1990, EPDS/PHQ-9 public-use terms, MoHFW/WHO ANC schedule, screening by age/country).
- Files planned: `02s-safe.js` (Calc + Safe pure helpers), `02t-sayit.js` (parser), `10b-safe-ui.js`, `07b-sayit.js` (UI), `19-voice.js`, css `22-safe.css`; tests `test/safespace.test.js`, `test/sayit.test.js`.

### Wave 1 status (2026-12-26) — Safe space + Say how you feel: code complete (v5.1.0)
- **Safe space** (More → Privacy & security): calculator disguise (`02s-safe.js` Calc state machine, `10-lock.js` calculator lock screen: type PIN then `=`; wrong PIN is silent, 5 wrong → silent 30 s pause, long-press the number 2 s = forgot-PIN), decoy PIN (opens a believable but empty-of-secrets tracker stored under `luminacycle_pro_v3_decoy`; real keys never touched; "Erase all" inside the decoy erases only the decoy), quick-exit button (`#qx`, double-tap on the app name does the same), safety card (`10b-safe-ui.js`: emergency + helplines for IN/GB/US verified on gov sites, ≤3 trusted contacts with Call / "Send help message" / "Send with my location" via `tel:` and `sms:` links — nothing sent by the app itself). Disguise also renames title, manifest and icon on next load; calendar reminder titles become neutral. Backups intentionally never contain disguise, decoy PIN, safety contacts or lock settings.
- Test hook: `window.__LC.nav` (test build only) catches `sms:` navigations. Test: `test/safespace.test.js` (unit + browser, incl. install name/icon on a local http server).
- **Say how you feel** (Today → Quick log): `02t-sayit.js` is a pure word-matcher (English, Hinglish, Devanagari Hindi/Marathi; 814 phrases; each phrase is tested to find its own symptom). Rules: nothing is saved until the person taps Save; assumed values (flow 3, strength 2) are labelled and tappable; "no/nahi/नाही/gone/better" leaves a symptom out, double negatives ("not gone") keep it; clauses split on commas and "and/aur/आणि/but"; one day per message (first date wins, note shown); future dates refused; water adds to the day, flow never overwrites an existing flow when only assumed. `07b-sayit.js` also runs Lumi's safety screen on the same words: crisis → support card only (no list, no Save); emergency/abuse/urgent → card above the list. Warning-sign symptoms show the local emergency number. The text is kept in memory only and cleared when the sheet closes. Test: `test/sayit.test.js` (word reader incl. 400 random sentences through `cleanDay`, merging, hostile input, screen).
- Known limits / next: new screens are English only for now (Hindi/Marathi menu text for them is still to be translated and reviewed — typing Hindi/Marathi works); no speech recognition inside the app (the keyboard's own microphone is used, so nothing leaves the app); read-aloud and "Log this" under Lumi answers not built; Wave 2 = Cycle Lab + Care calendar.
