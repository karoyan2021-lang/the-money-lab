# The Minimum Payment, Month by Month — treatment

The Money Lab · publish date 2026-12-17 · category budgeting-and-debt · style Spreadsheet Film (`spreadsheet`)
16:9, 1920×1080, 24 fps, about 4 minutes, English narration (two voices) with burned-in subtitles. No storyboard stop
(owner's standing choice). Written before the style's DEMO.md or demo code was opened.

## Brief (owner's standing choices and my defaults)
- Topic chosen from today's research (FACTS.md): after the holidays a credit card statement asks for a small minimum
  payment. What happens to a balance if that is all you ever pay?
- One made-up card, computed in `hypo.py`: balance $1,500, APR 22.36% (the Federal Reserve's August 2026 average for
  accounts assessed interest), minimum = the larger of $40 or 1% of the balance plus the month's interest.
  Labelled an example on screen and in the narration. No advice, no promises, no company named.
- Host: the Money Professor (`avatar.png`, used unchanged), as an inserted picture on the sheet and as the account
  badge in the window's title bar. Second voice: the viewer, a fictional unnamed card holder.

## 1. Three candidate structures
1. **The running table that becomes a picture.** One row per month, the payment drawn as cells (1 cell = $1, red to
   the bank, green to the debt). Copy the row down until the balance is zero; pull out and the sheet is a picture of
   where the money went. Then the statement's own small print, hidden in plain sight, offers a second number.
2. **Two sheets that disagree.** "What I think I pay" ($43 × a few months) beside "what the card computes", fixed by
   one formula. Clear, but it has no time in it, and the pain of this topic is time.
3. **A countdown.** Start at the payoff date in 2032 and ctrl-Z backwards to today. Striking, but it gives away the
   picture before the viewer has learned to read a row.

**Chosen: 1**, with the ending of none of the style's stock openings or endings: the film opens on one cell of a
statement ("Minimum payment due $42.95") and ends on an empty cell with a blinking caret, "Your payment". The row
numbers of the statement skip from the first frame (hidden rows), and the turn is unhiding them.
Score shape: a small office-pop groove that thickens while the rows are copied, stops twice, and resolves on mallets.

## 2. Logline and arc
A viewer is relieved by a $43 minimum payment; a spreadsheet shows her that $43 a month means 65 payments and $1,074
of interest, and then that the statement itself prints a better number.
- **Setup**: the statement cell, the relief, the claim "paid off in May 2032". The card's three inputs.
- **Build**: month 1 is computed with three formulas and drawn as 43 cells. The row is copied down for a year.
- **Peak**: silence, then the pull-out: 65 rows, a red wedge, a total too wide for its column (`####`), $1,074.32.
- **Turn**: silence. Back on the statement, rows 9 to 12 were hidden all along. Unhide: the 36-month payment.
- **Resolution**: three plans on a calendar of months, the viewer types her own number, the gold cell moves.
- **Ending (echo)**: the statement again; the selected cell leaves "Minimum payment due" for an empty "Your payment".

## 3. Benchmark
- *Explained*-style number episodes and Vox data pieces: one example carried through the whole film, every chart
  earned by a sentence. **Learn**: one running example, the reveal of scale, plain sentences over the picture.
  **Don't take**: their look, type, music or any shot.
- Spreadsheet music videos and "Excel art" clips: cells as pixels and the zoom-out that turns data into an image.
  **Learn**: hold the wide picture long enough to read it; let the foley of the software carry rhythm.
  **Don't take**: any product's interface, name, colours or icons; the shell here is generic and drawn.

## 4. Shot list
| # | Lines | Framing / move | ~s | Why |
|---|---|---|---|---|
| 1 | v1 | **Extreme close** on the merged cell "Minimum payment due · $42.95", selection ants running; locked | 5 | Hook in one cell: the number the viewer is relieved by |
| 2 | h1 | Selected cell hops down one row; formula typed; Enter: "MAY 2032" pops; **slow pull** | 8 | The claim, made by the sheet itself |
| 3 | h2 | **Pull out** to the whole statement; the Professor's picture is inserted; title cell types | 8 | Who is talking, what we will do. Row numbers visibly skip 8 → 13 |
| 4 | a1–a3 | Tab click "Payoff". **Medium**, top-left of the sheet; **follow the selected cell** B1 → B2 → the context cell | 26 | Inputs arrive one at a time, each with its source |
| 5 | b1–b3 | **Close** on row 6; formulas typed into C6, D6; reference boxes colour B6 and the rate; **push in** on $42.95 | 24 | One formula per beat; the minimum is built from parts |
| 6 | v2, b4 | E6 = 15.00, then **track along the row** as 28 red and 15 green cells are painted, one blip each | 16 | The first picture: where one payment goes |
| 7 | c1–v3 | **Pull to medium**; the fill handle drags the row down 12 months; the three "after a year" cells fill; hold | 28 | A year passes in rows; the green barely grows |
| 8 | d1–d2 | Silence, then **the signature shot: one long pull-out** while rows 13–65 are copied and painted in a sweep | 16 | The part becomes the whole: the debt as one picture |
| 9 | d3–v4 | **Locked wide**; SUM typed; `####`; the column widens; **push in** on $1,074.32; total paid beside it | 17 | The gag carries the biggest number in the film |
| 10 | e1–e3 | Silence. Tab click "Statement". **Whip to the row headers** (8 ‖ 13). Unhide: four rows open (`#` → values). **Push** to $57.57 | 30 | The turn: the answer was printed on the statement all along |
| 11 | f1–f3 | Tab click "Calendar". **Locked wide**: three plans as months, painted in sweeps, gold cell on the payoff month | 30 | Let the viewer compare; time is the cost |
| 12 | v5, g1 | **Follow the selected cell** to "Your payment"; 75 typed; the fourth block paints; results pop | 14 | The viewer acts: the sheet is hers now |
| 13 | g2 | Small **track down** to the assumptions strip | 10 | Honest limits of the example |
| 14 | g3–g4 | Tab click "Statement". Selection hops from "Minimum payment due" to an empty "Your payment" (caret). The title cell becomes the end card. Slow **push** | 16 | Echo of shot 1; she does the thing right the second time |

Camera moves used: push in, pull out, track along a row, whip to headers, follow the selected cell, locked wide.
Transitions: sheet-tab clicks, hops, zooms, rows opening. No fades.

## 5. Beat sheet
The clock is the narration: `schedule.py` lays the lines end to end, and every action hangs on a line's start
(`schedule.json`). Estimated times; the build prints the real ones.

| t | Beat |
|---|---|
| 0:00 | Close on "$42.95". VIEWER: "I can do that." |
| 0:05 | Formula, Enter, "MAY 2032" |
| 0:14 | Statement wide, the Professor's picture, title |
| 0:23 | Payoff sheet: balance $1,500, APR 22.36% (Fed), record $1.29 trillion (NY Fed) |
| 0:50 | Month 1: interest $27.95, minimum $42.95 |
| 1:13 | VIEWER: "28 of my 43 is interest?" To the debt: $15. The row is drawn in cells |
| 1:30 | Copy down 12 months: paid $491.79, still owed $1,325.69, down $174.31 |
| 1:56 | Silence. Pull-out: 65 rows |
| 2:12 | `####` → $1,074.32. Total paid $2,574.32 |
| 2:30 | Silence. Statement: unhide rows 9–12. $57.57 for 36 months, interest $572.28 |
| 3:00 | Calendar: May 2032 / Dec 2029 / Jun 2028 |
| 3:28 | VIEWER: "What if I can only do 75?" → 26 months, $394.35 |
| 3:42 | Caveats |
| 3:52 | Statement: "Your payment" caret. End card: The Money Lab · Earn · Invest · Grow |

## 6. Cue map
120 bpm, 4/4, beat 0 at frame 0 (beat = 0.5 s, bar = 2 s). Section starts are rounded to the half-beat in `film.js`
(`q()`), so cuts, Enters and tab clicks land on the grid; `mix.py` reads the same section events from `events.json`.

| Section | Starts on | Instruments | What lands on the beat |
|---|---|---|---|
| hook | 0 | room tone, one soft electric-bass note per bar | Enter on "MAY 2032" |
| title | h2 | + rim click on 2 and 4, marimba two-note figure | the picture's pop |
| inputs | a1 (tab click) | kit half-time, bass, marimba | each Enter |
| row | b1 | + piano stabs on the off-beat | the three Enters; cell blips are free |
| fill | c1 | four on the floor, marimba eighths | one tick per copied row |
| hold | v3 | bass only, then nothing | — |
| *silence 1* | 1.2 s before d1 | none | first sound after: the fill-down sweep |
| pull | d1 | sixteenth mallets (marimba + xylophone), kit, bass; rising blips | sweep ends on a downbeat |
| sum | d3 | band drops to hi-hat and bass on `####` | ratchet of the column; ding on $1,074.32 |
| *silence 2* | after v4 | none (the room stays) | first sound after: the tab click and whip |
| turn | e1 | half-time, glockenspiel, bass | unhide pop, four ratchets |
| calendar | f1 | full band, G major lift | sweeps; a ding on each gold cell |
| mine | v5 | band thins under the typing | Enter, ding |
| end | g3 | marimba and glockenspiel resolve, last chord held | end card pop |

## 7. Sound design
| Section | Ambience | Foley | Music |
|---|---|---|---|
| hook, title | quiet office room tone, computer fan | selection tick, key clicks, Enter clack + thump, pop of the picture | bass notes, rim |
| inputs, row | room | key click per character, Enter, hop ticks, reference-box ticks, one blip per painted cell (rising) | groove builds |
| fill | room | fill-handle click, one tick per row, blips | four on the floor |
| silence 1 | room only | — | cut |
| pull, sum | room | sweep of blips, air whoosh of the zoom, ratchet per column step, ding | sixteenths, then drop |
| silence 2 | room only | — | cut |
| turn | room | mouse click on the tab (J-cut: the click and whoosh arrive before the picture changes), menu pop, ratchet per opened row | half-time, glock |
| calendar, mine | room | tab click, blips per month, ding per gold cell, keys, Enter | full, then thin |
| end | room fades last (L-cut: the last chord rings over the end card) | tab click, hop tick, caret | resolve |

Voice: two Kokoro voices, compressed, about 10 dB over the music; music ducked and carved 1.2–5 kHz under speech.
The viewer's voice sits slightly right and a little narrower, as if from beside the screen. −14 LUFS.

## 8. Subtitles and type
- Inter (OFL) for the whole interface and all cells, self-hosted (`prepare.sh`).
- Subtitles are the style's **cell comment**: pale yellow note, ink border, red corner triangle, docked lower left,
  English only (single language: the upper line's place and size). A long line is shown in equal parts. A character
  line starts with `VIEWER:`; while she speaks, the note's corner triangle and name are indigo and her line is typed
  into the comment in italics; the Professor's badge in the title bar lights when he speaks.
- Numbers the voice uses are on screen at 26 px or more at the zoom they are read at.
- Palette (the style's logic: white sheet, colour means a rule fired; five hues): red `#d8402f` = interest (to the
  bank), chalkboard green `#2f6b4f` = paid down, warm gold `#f2b632` = the hero (selection result, payoff month),
  indigo `#2a2f6c` = the viewer and reference boxes, ink `#17120a`. Shell in warm greys. The end card is a merged
  cell in chalkboard green with chalk-white type and a gold rule: the channel's brand.

## Checks planned
readcheck (TEXTS), ASR gate on every line, stills review through Actions, hypo.py asserts on every spoken number.
