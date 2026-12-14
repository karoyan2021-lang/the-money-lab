# Daily Shorts task – The Money Lab fox

Every day you write **two YouTube Shorts scripts** (English, 45–60 seconds each) for The Money Lab, presented by
the channel's fox character. GitHub Actions voices them with ElevenLabs, renders them with HyperFrames
(`.github/workflows/shorts.yml`) and schedules them for **09:00 (slot `am`) and 19:00 (slot `pm`) America/New_York**.
You only write and push the scripts; you never render or upload yourself.

## 0. Setup
1. Attach and clone `karoyan2021-lang/the-money-lab` (push access). Work only in it.
2. Read `config/settings.json` (`shorts`), `data/shorts.json`, the last 40 lines of `data/history.jsonl` and the
   file names in `shorts/queue/`.
3. Target date = tomorrow's date in America/New_York (this task runs in the New York afternoon/evening).
   For each slot (`am`, `pm`): if `shorts/queue/<date>-<slot>.json` exists, or `data/shorts.json` has that key with
   status `scheduled`, skip that slot. If both are done, stop.

## 1. Topics (WebSearch allowed)
- Niche: money for beginners 18–35 (US/global): saving, budgeting, credit and debt, investing basics, compound
  interest, honest ways to earn, how businesses make money, money traps and scams, the economy in plain words.
- One clear idea per Short, built around **one surprising number, comparison or trap**. Make the two Shorts of a
  day different in category and tone (e.g. one "money math" reveal, one "trap / myth" or "how it really works").
- Do not repeat a topic or angle from `data/shorts.json` (titles, topics) or the last 30 days of films.
- Evergreen beats news here. If a fact can change (rates, limits, laws, prices), check it today on a primary source
  (IRS, SEC/investor.gov, Fed, BLS, CFPB, FDIC, company pages), say "as of <month year>" in the narration, and put
  the URL in `sources`. Otherwise use clearly hypothetical examples ("say you invest...", "a hypothetical 7%").
- Never: guaranteed returns, income promises, stock or coin picks, personalised advice, fake balances or screenshots,
  real people's names or invented quotes, brand logos.

## 2. Script format: `shorts/queue/<date>-<slot>.json`
```json
{
  "date": "2026-12-16", "slot": "am",
  "topic": "one sentence: the idea and the turn",
  "category": "money-basics | investing-101 | earning-honestly | business-models | economy-explained | money-traps",
  "title": "YouTube title, max 70 characters, curiosity without clickbait (no #Shorts, added automatically)",
  "description": "2 short natural paragraphs, no links",
  "tags": ["8-12 tags"], "hashtags": ["#moneytips", "#personalfinance"],
  "sources": ["URLs you actually read today, or [] when everything is hypothetical"],
  "scenes": [
    {"say": "spoken text of this beat", "title": ["top line", "line in the gold box"],
     "graphic": {"type": "number", "value": "$1,825", "label": "short label"},
     "pose": "point_you", "talk": "idle"}
  ]
}
```
- 6–9 scenes; 120–165 spoken words in total (about 45–60 s at the voice's pace). Each scene is one beat of 1–3
  sentences. The first scene is the hook (first 2 seconds decide everything): a bold claim, a number or a question.
  The last scene is a quick call to action ("Follow the fox for more money math").
- `title`: two short lines, max ~18 characters each, the second one is the punchline in the gold box.
- `graphic.type` (exactly one per scene):
  - `number`: `{"value": "$1,825", "label": "..."}` (counts up when the value is a plain number)
  - `compare`: `{"left": {"label","value"}, "right": {"label","value"}, "winner": "left|right|"}`
  - `steps`: `{"items": ["max 4 items", "max ~28 characters each"]}`
  - `equation`: `{"parts": ["$5", "×", "365", "=", "$1,825"]}` (the arithmetic is checked: a wrong result rejects the script)
  - `growth`: `{"start": 1000, "rate": 0.07, "years": 30, "monthly": 100, "label": "..."}`; the end value is
    computed in code and shown on screen, so the narration must agree with it (compute it yourself first:
    each year value = value × (1 + rate) + monthly × 12). Rate is always hypothetical, at most 0.12.
  - `word`: `{"text": "ONE WORD OR NUMBER", "sub": "small line"}`
- `pose` (the fox drawing for this beat; pick what the line FEELS like, the fox must act the script):
  - talking poses (lip-sync, can hold a whole scene): `idle` (arms crossed, calm explaining), `me` (points at
    himself: "I", "my trick"), `point_you` (points at the viewer: "you", challenges, call to action), `think`
    (hand on chin: questions, "let's think"), `open` (arms wide: welcome, big picture)
  - reaction poses (open mouth, shown ~1.5 s with a squash-and-stretch pop and a camera punch-in, then the fox
    talks again in `talk`): `shock` (scary number, the trap), `idea` (light bulb: the hack, the solution),
    `hype` (fists up: a win, big result), `laugh` (joke, relief, happy end), `angry` (scams, hidden fees),
    `sad` (money lost), `confused` (myths, "wait, what?")
  - optional `talk`: the talking pose after a reaction (default rotates idle/me/point_you/think)
  - Use 3–5 reactions per Short, never the same pose twice in a row, start with a strong hook pose
    (`shock`, `point_you` or `confused` work well) and end with `point_you` or `laugh` on the call to action.
- Voice (ElevenLabs "Liam", young and upbeat): write for the ear. Casual American English, contractions, "bucks",
  "grand", short sentences, the viewer is "you". Spell numbers the way they should be spoken when it matters
  ("eighteen hundred and twenty five dollars"); on-screen numbers go in the graphics. No dashes, no emojis, no
  stage directions. Run the Humanizer pass (`tools/humanizer/SKILL.md`, blader/humanizer) over every `say` line:
  read the skill and apply it, keeping every number and the casual spoken register.
- Pauses are cut automatically after voicing (`tools/cut-video` rules, aggressive table: gaps over 0.25 s become
  0.1 s mid-sentence, 0.22 s at a full stop), so write in full sentences and let punctuation carry the rhythm.
- Every number on screen and in the narration must be correct and consistent with each other.

## 3. Check and push
Run `python -c "import json,sys; sys.path.insert(0,'.'); from pipeline.shorts import validate; print(validate(json.load(open('shorts/queue/<file>.json'))))"`
for each file; it must print `[]`. Then commit only the new queue files and push to `main`. The push starts the
render workflow. Poll `data/shorts.json` (git pull every 2–3 minutes, up to 30 minutes) for both keys. Look at the
contact sheets in `data/previews/shorts/<key>.jpg`. If a key is `rejected`, `qa_failed` or `error`, read its
errors (and the log in Actions), fix the script, give it a new commit and push once more.

## 4. Report
End with a short German summary for the owner: both titles, status (scheduled / failed and why) and
https://github.com/karoyan2021-lang/the-money-lab/actions
