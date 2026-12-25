# Translating LuminaCycle Pro

LuminaCycle Pro can show its menus, buttons, labels, messages and dates in the 22 scheduled languages of India, plus English.
This page explains how it works, what is and is not translated, and how to add or improve a language.

## What is translated, and what is not

| Translated (menus and labels) | Stays in English for now |
|---|---|
| Buttons, tabs, settings, forms, toasts, dialogs | Health guide articles (Learn → Guides) |
| Disclaimers and safety notes around the health content | Lumi's answers and the questions Lumi suggests |
| Dates, month names and weekday letters (from the phone) | Source titles (NHS, WHO, MoHFW ...) |
| Lumi's greeting and privacy switch | Names and notes you typed yourself |

Why: health wording is only translated after a **named clinician** and a **native speaker** have checked it.
Until then it is better to show the checked English text than a translation nobody has reviewed.
The app says this on the Language screen and in Lumi's greeting.

## Review tiers (shown on the Language screen)

| Tag | Meaning |
|---|---|
| Complete | Every screen translated and reviewed by a native speaker (none yet) |
| Beta | Built into the app, written by the LuminaCycle team with machine help. **Not yet checked by a native speaker.** Hindi and Marathi are Beta |
| Reviewed | Built in and checked by a named native speaker (none yet) |
| Added by you | A pack you loaded from a file. It is never shown as Reviewed, whatever the file says about itself |
| Not translated yet | No pack. The app stays in English, and you can load one |

## Country and language are separate settings

Country (India, United Kingdom, United States, Another country) changes only emergency and crisis numbers and hides India-only lines.
Language changes only the words on screen. On first start the app uses the phone's language if a pack exists for it; choosing a language yourself always wins, and choosing English is remembered.

Only numbers that were checked against an official page are built in: India 112 / Tele-MANAS 14416 / Women Helpline 181 / Childline 1098,
United Kingdom 999 / Samaritans 116 123 / Childline 0800 1111, United States 911 / 988.
For "Another country" the app shows no number and tells you to use your local emergency number.

## Make or improve a pack

1. Open **More → Language**.
2. Under "Language pack", pick the language and tap **Get a pack file**. You get a `.json` file listing every English text with an empty translation.
   If a pack already exists for that language, it is filled in so you can fix it.
3. Fill in the translations (see the rules below). Leave a string empty to keep English.
4. Put your name in `translator`. Tap **Load a language pack**, choose the file, read the confirmation, and tap *Use*.
5. To share your pack, send the file. Other people load it the same way. To remove one, use **Remove … pack** on the Language screen.

### File format

```json
{
  "format": "luminacycle-language-pack",
  "version": 1,
  "lang": "ta",
  "name": "தமிழ்",
  "english": "Tamil",
  "dir": "ltr",
  "translator": "Your name",
  "reviewed": "none",
  "note": "Fill in the empty strings. Keep any {0} marks. Leave a string empty to keep English.",
  "strings": {
    "Today": "இன்று",
    "Good morning, {0}": "காலை வணக்கம், {0}",
    "{#0} days": "{#0} நாட்கள்"
  }
}
```

- `lang` must be one of the supported language codes (`hi as bn brx doi gu kn ks kok mai ml mni mr ne or pa sa sat sd ta te ur`). `en` is not a pack.
- `dir` is `rtl` for Urdu, Kashmiri and Sindhi.
- `strings` maps the **exact English text** to your translation.

### Placeholders

- `{0}` … `{3}` stand for a short piece of text, such as a name or a label. Keep them in your translation, in any order.
- `{#0}` … stand for a number (for example `{#0} days`). Keep them too.
- A text with a placeholder is a *pattern*. It needs at least 3 fixed characters and at most 4 placeholders.
  A `{0}` never matches a whole sentence: text that contains ordinary English words is left alone on purpose.

### Limits (the app refuses or ignores anything outside them)

- File: up to 3 MB; at least 5 usable strings; at most 6000.
- English text: up to 320 characters (patterns: 200). Translation: up to 640 characters.
- Plain text only. Control and direction-override characters are removed. `__proto__`, `constructor` and `prototype` are ignored.
- A pack can only change words. It cannot run code, load a web page or send anything anywhere.

## Rules for translators

1. Keep the medical meaning exactly. Do **not** add advice, causes, numbers or "tips" that are not in the English text.
2. Never change phone numbers (112, 14416, 181, 1098, 999, 116 123, 911, 988), units, dates or percentages.
3. Use the words people actually say. Write the app's name, Lumi, PIN, BMI and the names of organisations in Latin letters if that is how they are written locally.
4. Keep warnings and "see a doctor" lines at least as strong as the English.
5. When you are not sure, leave the string empty. English is safer than a guess.
6. Short labels sit in small buttons: avoid very long words where a shorter word is natural.

## Reviewing a built-in pack

A native speaker and, for health wording, a clinician read the pack in the running app (Language → pick the language), mark corrections in the pack file, and send it back.
The team then rebuilds the pack, records the reviewers' names in the pack's `meta`, and only then changes the tag to **Reviewed**.
Reviewed health guides come later and are tracked separately from the menu translation.

## For developers

- Engine: `src/js/00-locale.js` (pure code, tested in Node). UI: `src/js/21-locale-ui.js`. Built-in packs: `src/js/21-pack-<lang>.js` (generated; do not edit by hand).
- Sources for built-in packs are `tools/i18n/<lang>*.tsv` (English, a tab, the translation; later lines override earlier ones).
- Build a pack: `node tools/i18n/build-pack.js hi` (or `mr`). It reports keys not found in the app's source (texts built from pieces are expected false alarms).
- Find texts still in English on screen: `node tools/i18n/coverage.js hi` (needs the debug build and Playwright).
- Same for the newer screens (prescriptions and course card, My details & body, readings, Lumi About): `node tools/i18n/coverage-screens.js hi`.
- Keys longer than 320 characters are dropped, and patterns (`{0}`, `{#0}`) only match texts up to 240 characters: keep the English sentence short, or split it into two paragraphs.
- Find texts in the source that no pack covers: `node build.js test && node tools/i18n/uncovered.js hi` (noisy).
- Lumi's library (`src/js/02e-kb*.js`: about 93 reviewed answers, each with its sources) and the guides stay in English. Only Lumi's screens and labels are translated.
- Parts of the page that are never translated carry `data-nt` (health text, source lists, Lumi answers, what you typed).
- Tests: `node test/i18n.test.js` (engine, pack rules, helplines) and `node test/v45.test.js` (language and country screens in a browser).
