# luminacycle-pro
# LuminaCycle Pro 5.5

> **LuminaCycle Pro 5.5.** `index.html` + `sw.js` are the production build of the sources in `src/`. The text further down is the original v3 description; v4 and v5 add the following.
>
> **What v5.5 adds (Release 4, wave 5):** a no-account backup so history is not lost when she changes phone or reinstalls. **Send backup to myself** locks the backup with her own passphrase and opens the phone's share menu (Gmail, Google Drive, WhatsApp, Files); the "Time for a backup" banner on Today starts it in one tap; restoring on a new install uses the existing Restore backup button on the welcome screen. The app also asks the browser, quietly, to keep her data when the phone is low on space. Still no accounts, no server and no network calls.
>
> **What v5.4 adds (Release 4, wave 4):** the Care calendar, Cycle Lab, Together, Safe space, the doctor notes and Say how you feel now read in **Hindi and Marathi** (shown as Beta until a native speaker has checked them). The app is now **for India only**: one emergency number (112) and the India helplines, no country switch. The Language screen lists only languages that have a translation (English, Hindi, Marathi). The **3D body view was removed**; the guides keep their flat teaching figures. Final polish and test clean-up.
>
> **What v5.3 adds (Release 4, wave 3):** **Together** (More → My health, and the "Share a heads-up" button on Today) lets her tell the people she trusts what she needs, and only what she chooses. She picks what helps her (a warm drink, quiet time, someone to just listen…) and what to avoid ("jokes about my mood", "just relax"…), adds a few first names (never phone numbers), and the app writes a short message — "my period is likely to start around…", "today is a hard day for me", or a "how to look after me" card — in English, Hindi or Marathi, with a private wording that avoids the word "period". Buttons open WhatsApp, the messages app, the share sheet or the clipboard with the text already written (nothing is ever sent by the app), and **Save as a picture** makes a plain card with no app name that goes into any chat. A **Words** tab has ready-made messages for hard moments (telling mum a first period has started, asking a teacher for a break, asking someone to bring supplies) and a first-period kit of everyday items. Everything stays on the phone and in the backup; there are no accounts and no server. The Hindi and Marathi message wording is marked Beta (machine-assisted) until a native speaker has checked it.
>
> **What v5.2 adds (Release 4, wave 2):** a **Care calendar** (More → My health) that lists the check-ups, screenings and vaccines official health services usually offer for her age and stage: cervical and breast screening, the HPV vaccine, antenatal visits and pregnancy vaccines, and check-ups after birth (India's schedule, with the WHO check-ups after birth). She ticks things off with a date, hides what does not apply, and saves reminders as a calendar file. A **Cycle Lab** (More → My health) that looks for patterns in her own logs (symptoms that come back at the same point of the cycle, links with sleep, movement and water, small experiments she runs on herself) and says "not enough data yet" when that is the honest answer, a bleeding table with NHS "when to see a doctor" guidance, and the PHQ-9 / GAD-7 mood questionnaires (adults only; if question 9 is answered above "not at all" a support card with local helplines appears straight away). And **Notes for my doctor**: a one-page summary she builds herself, previews, prints or saves and shares on her own. Everything stays on the phone (and in her own backup file). The new screens are English only for now. Every age, interval and source is listed in `docs/SOURCES-wave2.md`.
>
> **What v5.1 adds (Release 4, wave 1):** a **Safe space** (More → Privacy & security): disguise the app as a working calculator (type your PIN and press `=`), a second *decoy PIN* that opens a harmless empty-looking tracker, a quick-exit button, and a **safety card** with local emergency numbers and up to three trusted contacts you can call or message in one tap (the app itself never sends anything). On Today, **Say how you feel** turns one typed or keyboard-dictated sentence, in English, Hinglish, हिन्दी or मराठी, into log entries that you check before saving. Everything stays on the phone.
>
> **What v5.0 added:** the Health tab is gone (My readings lives under More) and My body and My details are one screen, **My details & body**. **Ask Lumi answers from your own logs first** ("when was my last period?", cycle length, medicines taken today, blood pressure, weight, course progress). Lumi is now a **women's-health-only assistant that runs on the phone**: about 93 reviewed answers (endometriosis, fibroids, cysts, thyroid, anaemia, infections, pregnancy conditions, fertility, menopause and HRT, cancer screening, vaccines and more), each with its official sources, age limits and a "see a doctor if" line; passages from the in-app guides shown word for word; other subjects get "I can only help with women's health"; when there is no reviewed answer Lumi says so and offers to save the question for your doctor. **Prescription courses:** enter the medicine, times a day and number of days once; every dose of the course is laid out and you only tick it, with on time / late / missed / overdue, a course progress card and phone alarms. Hindi and Marathi cover the new screens.
>
> **What v4 added:** life stages and conditions (teen, adult, pregnancy, postpartum, perimenopause/menopause; PCOS/PCOD (PMOS), thyroid, diabetes and more) with logging that adapts to each; contraceptive and period-delay pill logging; medicines with exact schedules and calendar alarms (`.ics`); health life events; blood-pressure and pulse plans (any length) with a separate readings export; a water progress bar; period start time for exact cycle length; My body (BMI by several formulas, measurements, goal planner, under-18 safe); lab results and a medicine/lab photo scanner (the photo is never stored); **Today's Guide** and a **Guides library** (33 guides in India, 31 elsewhere) with interactive 3D models (pelvis cut-away, ovary through a cycle, embryo days 0 to 7, breast); **languages and countries**: Hindi and Marathi built in (Beta), any of the 22 scheduled Indian languages can be added from a pack file, and India / UK / US / other-country emergency and crisis numbers.
>
> **Honest limits.** Lumi is a small helper that looks things up and uses rules and statistics; it is **not** a generative AI, nothing leaves the phone, it never writes new medical text, and it cannot answer every question a gynaecologist can. A generative model would need an online service (your data would leave the phone) or about 1 GB on the device, so it is only a possible future opt-in. Hindi and Marathi are machine-assisted drafts that no native speaker has checked yet, and the other 20 languages are not translated. Health guides and Lumi's answers stay in English until a named clinician and a native speaker have reviewed them. Only emergency and crisis numbers that were checked against an official page are built in. **Not a medical device:** general information from official sources (NHS, StatPearls/NIH, NICE, CDC, ACOG, WHO, PIB/MoHFW), never a diagnosis or a dose. Clinical review by a named clinician is still pending.
>
> **Translating:** see `docs/TRANSLATING.md` (pack format, placeholders, limits, rules for translators).
>
> **Build and test** (Node 22, Playwright for the browser suites): `node build.js html` writes `out/index.html` and `out/sw.js`; `LC_DEBUG=1 node build.js html` writes `out/debug.html` for the tests; `bash test/run-all.sh` runs every suite and prints one line each (49 suites). Working notes: `NOTES.md`. The v5.4 file is about 1.3 MB because it carries the guides, Lumi's library and two language packs (Hindi and Marathi).


A private, offline-first period, fertility and wellbeing tracker in **one HTML file** (about 1.2 MB). Nothing to install, no libraries, no accounts, no servers. Every number stays on the device.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app. |
| `sw.js` | Optional service worker. Put it next to `index.html` on HTTPS hosting and the app opens instantly and works offline after the first visit. |

## Put it on an Android phone

1. **Best (installs like a native app):** upload both files to any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages, your own server). Open the link in Chrome, then menu ⋮ → **Install app** (or **Add to Home screen**). It opens full-screen, with its own icon, and works offline.
2. **Quick try:** open `index.html` from the Files app in Chrome. Everything works. A shortcut made this way opens like a bookmark; Chrome only gives the full-screen install over HTTPS.
3. **Desktop / tablet:** double-click `index.html`. Screens ≥ 900 px wide switch to a side-rail layout.

## What is inside

**Track** – flow and clots, 26 symptoms plus your own custom ones, 14 moods, energy / desire / sensitivity sliders, sleep, water, exercise, weight, intimacy, pills and supplements, free notes, basal body temperature, LH tests, cervical mucus, pregnancy tests. Log from the Today screen in one tap or in detail for any past day.

**Predict** – next period, fertile window and ovulation from your own history (recent cycles weigh more), with a confidence level and a plain "estimate" label whenever timing is uncertain. Temperature shifts (3-over-6 rule) and positive LH tests confirm ovulation and tighten the forecast. Fertility odds follow a published day-specific model (Wilcox et al., 1995).

**Understand** – cycle ring, month calendar, scrollable timeline, cycle-length chart and accuracy, symptom-by-phase heat-map, temperature chart with coverline, "next 7 days" forecast, 12 short Learn articles, achievements, and gentle health flags (for example no period for 90 days, bleeding longer than 7 days, signs of heavy bleeding, bleeding between periods, repeating severe pain, strong pre-period mood symptoms) that suggest what to mention to a clinician. These are prompts, not diagnoses.

**Protect**
- Optional **PIN lock** (salted PBKDF2, 5-try delay), auto-lock, privacy blur when switching apps, discreet mode (the app presents itself as “Daily Notes” with neutral notifications).
- **Safe space**: calculator disguise (also renames the install name, icon and tab title), decoy PIN with its own separate data, quick-exit button, and a safety card (emergency number, national helplines for India, UK and US with their sources, trusted contacts, a ready-made help message that can include your location).
- Optional **encryption vault**: everything in browser storage is AES-256-GCM encrypted with a key from your passphrase (PBKDF2-SHA256, 250,000 rounds). There is no recovery if the passphrase is lost, by design.
- Strict Content-Security-Policy: the page cannot make network requests to other sites.
- Every imported string is validated and escaped; hostile files cannot run code or pollute the app.

**Own your data**

| Direction | Format |
|---|---|
| Export | Full backup `.json` (SHA-256 checksum, optional app settings) · **Encrypted backup** (AES-256-GCM, passphrase) · Daily log `.csv` · Periods `.csv` · Calendar reminders `.ics` · Printable doctor report `.html` |
| Import | Backup `.json` (also older LuminaCycle v2 files) · encrypted backup · CSV daily log · paste JSON/CSV · drag-and-drop on desktop |
| Modes | **Merge** (newest edit wins, nothing deleted) · **Add as new profile** · **Replace everything** (confirmation) |

Every import shows a preview first (profiles, days, checksum check, what will change). A safety snapshot is taken before any import, and the toast offers **Undo**. The app also keeps 3 rolling automatic snapshots and a multi-step undo for edits.

**Multi-profile** – several people on one device (family, clients, coach/clinic use), each with its own goal (track my cycle, conceive, avoid pregnancy, perimenopause, wellness & mood), tracking options and avatar.

**White-label** – More → *Branding, simulation & logs*: set your brand name, tagline and clinic name; they appear in the app header and on printed reports. Five accent colours, dark / AMOLED / light / follow-system themes, adjustable text size, °C/°F and kg/lb.

## Data model (for integrators)

Browser storage key `luminacycle_pro_v3` (JSON; ciphertext envelope `{"lc":"enc1","kdf":"PBKDF2-SHA256",…}` when the vault is on). Backup files look like:

```json
{ "app": "LuminaCycle Pro", "kind": "backup", "schema": 3, "version": "3.0.0",
  "checksum": "<sha-256 of data>", "data": { "activeId": "…", "profiles": { "<id>": {
    "name": "…", "goal": "track", "cycleLen": 28, "periodLen": 5,
    "days": { "2026-12-01": { "flow": 2, "sym": { "cramps": 2 }, "moods": ["calm"], "bbt": 36.45 } } } },
    "settings": { } } }
```

Days are keyed by local `YYYY-MM-DD`; periods are derived from the flow days, so the daily-log CSV carries everything needed to rebuild them. The CSV header is `date, flow, products, clots, <26 symptom ids>, custom_symptoms, moods, energy, desire, sensitivity, sleep_hours, sleep_quality, bbt_c, mucus, lh_test, pregnancy_test, intimacy, meds, water_glasses, exercise_type, exercise_min, weight_kg, notes` (UTF-8 with BOM, spreadsheet formulas neutralised).

## Tested

Automated checks run on the final build: prediction engine, import/export round-trips (including encrypted and hostile files), storage and undo, PIN lock and vault (ciphertext at rest, wrong/right passphrase), Android back-button behaviour, full logging flows in headless Chrome, layout at 320 / 360 / 412 / 600 px and desktop, light / AMOLED / dark themes, accessibility names for every control, and the production file offline over HTTP with zero external requests.

## Good to know

- Predictions are **estimates**. LuminaCycle is **not** a contraceptive and not a medical device; see a clinician for health concerns.
- Phone alarms come from the `.ics` export (add it to your calendar app). In-app reminders and browser notifications only fire while the app is open.
- Data lives in this browser on this device. There is no cloud sync by design; move data between devices with the backup file (Merge keeps both sides).
- Hindi and Marathi screens are built in (Beta); Lumi's answers and the guides are in English.
