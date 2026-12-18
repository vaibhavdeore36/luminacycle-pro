# LuminaCycle Pro v4 — content schemas (single source of truth)

App: an offline-first women's-health PWA for all ages, launching in **India**, with country packs
(India deep; UK, US light; "Global" fallback). Content is authored in **English**, then translated
into 22 Indian languages, so keep sentences short, plain and translation-friendly.
Today is 2026-12-12. Use CURRENT facts only; cite sources.

Always validate before you finish:
`node /home/claude/lumina/tools/validate-content.js <file.json>` — fix every ERROR; read every WARN.

## Shared vocabularies

- **stage**: `teen` (first periods/puberty, ~9-19), `cycle` (regular cycles), `preg` (pregnant), `pp` (after birth / postpartum, up to ~1 yr), `peri` (perimenopause), `meno` (post-menopause)
- **mode** (stackable, time-bound overlays): `ttc` (trying to conceive), `contra` (using contraception), `delay` (period-delay pills), `bf` (breastfeeding)
- **cond** (long-term conditions): `pcos` (PCOS/PCOD), `thyroid`, `diabetes`, `htn` (high BP), `anemia`, `endo` (endometriosis), `fibroid`, `migraine`, `pmdd` (PMS/PMDD), `gdm` (gestational diabetes)
- **phase** (cycle phase): `men` (period), `fol` (follicular), `fert` (fertile window), `ovu` (ovulation), `lut` (luteal), `pms` (premenstrual)
- **tri**: `1`, `2`, `3` (trimester). **ppw**: `early` (0-2 wk after birth), `mid` (2-6 wk), `late` (6 wk+)
- **age**: `[min,max]` years
- **sym** (symptom ids): cramps head back breast pelvic joint dizzy pelvicpain legcramp swelling migraine bloat nausea vomit crave appetite constip diarr heartburn thirst pica skin oily hairfall hirsut darkpatch drysk itch hairthin fatigue sleep vivid hot chills nightsweat breathless palpit cold restless mood irritable anxious sad foggy panic bodyimg overwhelm babyblues libido dryness painsex discharge itchvag uti freqpee leak postcoital braxton ligament reducedmove leakfluid vision severehead itchpalm afterpain stitch cswound engorge nipple lochiaodor fever chestpain faint lump wtloss wtgain
- **ev** (life-event tags): stress exam travel illness fever infection injury surgery hospital vaccine diet fasting weight exercise sleep medchange alcohol smoking grief conflict sexual doctor test move festival pain covid ayush supplement other
- **article cat**: `basics` `periods` `teen` `conditions` `contra` `ttc` `preg` `pp` `meno` `mind` `food` `sexual` `meds` `labs` `rights` `myths`

`tags` objects use these vocabularies as arrays; a missing key means "applies to any".

## articles-*.json  (array)

```json
{
  "id": "g-pcos-basics",
  "scope": "global",
  "cat": "conditions",
  "title": "PCOS and PCOD: what they are",
  "lead": "One or two sentences, max 30 words.",
  "secs": [
    { "h": "What it is", "p": "A paragraph, max ~70 words." },
    { "h": "Common signs", "ul": ["short bullet", "short bullet"] }
  ],
  "see": ["When to see a doctor / get urgent help — plain bullets (omit or [] if not relevant)"],
  "tags": { "stage": ["teen","cycle"], "cond": ["pcos"] },
  "src": ["https://…official source URL…"],
  "mins": 3
}
```
- `id` prefix: `g-` global, `in-` India, `gb-` UK, `us-` USA; `scope` must match (`global`, `IN`, `GB`, `US`). Lowercase, digits, hyphens, 4-40 chars.
- Each article: 3-6 `secs`, 250-480 words total, every `p` ≤ 600 chars, `ul` 2-7 bullets ≤ 180 chars each. `lead` ≤ 220 chars. `title` ≤ 80 chars.
- `src`: 1-4 real, authoritative URLs you actually consulted (WHO, NHS, CDC, ACOG, NICE, FOGSI, MoHFW, ICMR, MedlinePlus, Mayo Clinic, ESHRE, Endocrine Society, ADA…). Paraphrase; never copy text.
- Inline markup allowed: none (plain text only; no HTML/markdown).

## tips.json  (array — Today's Guide)
```json
{ "id": "tp001", "txt": "Max 140 chars. Kind, specific, actionable.", "cat": "eat",
  "w": { "stage": ["cycle"], "phase": ["lut"], "cond": ["pcos"], "mode": [], "tri": [], "ppw": [], "sym": ["bloat"], "ev": [], "age": [12, 45] },
  "art": "g-cycle-phases", "pri": 2 }
```
- `cat`: `eat` `move` `mind` `sleep` `care` `watch` `learn`. `pri` 1-3 (3 = most important). `art` optional article id (global `g-…`).
- Missing `w` keys mean "any". `sym`/`ev` tips are shown when the person logged that symptom / event recently.
- `txt` rules: no doses; no diagnosis; never "you should" about medicines beyond "ask your doctor/pharmacist"; culturally neutral for India (examples like dal, roti, ragi, jaggery, curd, fruit are fine; avoid beef/pork-specific advice).

## kb.json  (array — "Ask Lumi" answers; plain text)
```json
{ "id": "k001", "q": ["can i get pregnant on my period", "pregnant during period", "sex during period pregnancy"],
  "a": "Max 450 chars, plain, balanced answer; end with when to see a clinician if relevant.",
  "art": "g-fertile-window", "w": { "stage": ["cycle"] }, "red": false }
```
- `q`: 3-6 lowercase variants without punctuation, how real people type (include 1-2 Hinglish variants like "periods late kyu hai" where natural).
- `red:true` marks emergency-type questions (answer must tell the person to seek urgent care).

## lex.json — life-event lexicon for on-device NLP
```json
{ "tags": [ { "id": "stress", "l": "Stress", "e": "😫", "kw": { "en": ["stress","stressed","deadline"], "hi": ["तनाव","चिंता"], "hing": ["tension","stress"] } } ] }
```
`kw.en` ≥ 8 words/phrases, `kw.hi` (Devanagari) ≥ 5, `kw.hing` (Hindi written in Roman letters) ≥ 5. Lowercase. One entry per `ev` tag above.

## preg-weeks.json
```json
{ "preg": [ { "w": 4, "size": "poppy seed", "baby": "≤ 30 words", "you": "≤ 30 words", "do": "≤ 25 words" } ],
  "pp":   [ { "w": 0, "you": "≤ 40 words", "baby": "≤ 30 words", "do": "≤ 25 words" } ] }
```
`preg`: weeks 4..42 (one entry each). `pp`: weeks 0..12. Size comparisons should be widely understood in India (seed, lentil, grape, lime, mango, banana, papaya, coconut, pumpkin, watermelon…).

## myths-*.json
```json
[ { "id": "my-g01", "myth": "≤ 120 chars", "fact": "≤ 300 chars", "scope": "global", "tags": { "stage": ["teen"] }, "src": ["https://…"] } ]
```
ids: `my-g##` (global), `my-in##` (India).

## data/meds.json  (medicine dictionary — see the brief for fields)
## data/labs.json  (lab-test dictionary — see the brief for fields)
## data/{in,gb,us,global}.json  (country packs — see the brief for fields)

## Hard rules for ALL content
1. Accuracy over breadth. If unsure, leave it out or mark `"verify": true`. Never invent numbers, phone numbers, URLs, schemes.
2. No treatment/dose instructions. Exception: official programme schedules stated as such (e.g. "the national programme gives…").
3. No diagnosis. Use "can be", "often", "may". Always give a clear "when to see a doctor / emergency" for serious topics.
4. Plain language (Grade 7-8 reading level), short sentences, active voice, no jargon without a one-line explanation.
5. Inclusive: not every woman is a mother; don't shame; don't assume marital status, religion, or sexuality. Use "period", not "menses".
6. India sensitivity: mention both government and private care; do not endorse brands; no religious claims; treat traditional remedies respectfully but state clearly what evidence does and doesn't show.
7. Paraphrase sources; no copied paragraphs.
