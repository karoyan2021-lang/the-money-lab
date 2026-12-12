# Treatment — "Pay in 4, Times Five" (Security X-ray)

The Money Lab · publish date 2026-12-12 · category `money-mistakes-and-scams` · style `security-xray` · 16:9 1920×1080, 30 fps (the style's rate) · English voice and burned-in subtitles · ≈ 3.5 min

## 0. Topic research (2026-12-12)

| # | Candidate | Relevance | Demand | Competition (10 = open) | Sources | Visual | Sum |
|---|---|---|---|---|---|---|---|
| 1 | **Holiday "Pay in 4": how five small plans stack into one January problem** | 9 | 9 | 7 | 9 (CFPB, NerdWallet/Harris, NY Fed) | 10 | **44** |
| 2 | IRS raises the 401(k) limit to $25,500 for 2027 | 7 | 7 | 4 | 10 | 5 | 33 |
| 3 | Credit card balances at $1.285 trillion (NY Fed Q3 2026) | 8 | 7 | 5 | 10 | 6 | 36 |
| 4 | Holiday gift-card scams | 8 | 7 | 5 | 6 | 7 | 33 |
| 5 | What the Fed's December meeting means for savers | 7 | 6 | 4 | 7 | 6 | 30 |

Chosen: **#1**. Mid-December, the age group the channel serves is the heaviest BNPL user group, and the angle (stacking several plans) is not covered in yesterday's film (compound interest). #2 repeats yesterday's investing category.

Style: the category pool is halftone-dossier, security-xray, thermal-camera, silent-film. None has been used yet. **Security X-ray** serves this story best: the whole idea is *seeing what the checkout page does not show*. A screening console that reveals four metal coins hidden inside every gift is the film's metaphor, and the style's native moves (scan curtain, box-zoom-read, material filter, measure against a rule, rescan) map one-to-one onto the argument.

Rendering note: on the GitHub runner WebGL contexts are dropped (no GPU), so the dual-energy look is built in Canvas 2D: analytic path lengths per material class (organic / mixed / metal) for each primitive, accumulated per pixel, then the same dual-energy colouriser on the CPU (hue from the class ratio, brightness rising then falling to black with thickness, gradient edge enhancement, detector grain, scanlines). The look in STYLE.md §2–3 is kept; only the engine differs.

## 1. Three structures

1. **One bag, three filters, one discovery.** A single gift is screened; filters peel away layers until the coins remain. Strong reveal, but only one purchase: it can't show *stacking*, which is the whole point.
2. **A conveyor of 20 items cut on the beat ending on one stop.** Energetic, shows scale (many shoppers), but abstract: the viewer never follows one cart to its consequence.
3. **Before / after rescan story (chosen).** One gift hooks (four coins inside), the shift shows how common it is, one cart of five gifts is screened, the *metal filter* strips away the gifts so only the twenty payments remain, they fall onto a calendar, January is *measured against a rule* (a hypothetical spare-cash budget) and refused; three checks; the *same cart is rescanned* with two plans fewer and cleared. It carries the argument (a plan is small, a stack is not) and ends on a fix, not a scare.

Why: a beginner needs to *see* the schedule pile up and then see a way out. The rescan with dashed outlines is the ending; the opening is a single gift already on screen in grey, coloured by the first pass (not the demo's self-test).

## 2. Logline and arc

**Logline:** On the night shift at a holiday-checkout X-ray lane, the Money Professor screens gifts bought with "pay in 4" and shows how five harmless-looking plans stack into a January that doesn't fit.

- **Setup:** one gift box, $160, paid today $40 — four coins inside. What BNPL is (CFPB wording). How common it is (NerdWallet/Harris Poll).
- **Turn:** one cart, five plans, twenty payments; strip the gifts away → nine payments land in January ($490, hypothetical) against $300 spare → refused.
- **Ending:** three checks; rescan of the same cart with two plans fewer → January $140 → cleared. Dawn behind the glass. "Now you can [see every payment]."

## 3. Benchmark

- **Real checkpoint screening footage and cargo-scanner training material** (grammar only). *Learn:* the colour code, the scan curtain, the operator's box-drag and zoom, verdicts as stamps, a console that never moves. *Don't take:* any manufacturer UI, logo, layout or typeface.
- **Explainer journalism built on one physical metaphor** (e.g. data-desk video explainers that make a number tangible with one object). *Learn:* one metaphor carried through the film, numbers on screen not read aloud, a single hypothetical followed to its end. *Don't take:* their graphics, voices or music.

## 4. Shot list

| # | Shot | Framing / angle | Camera | ≈ s | Why |
|---|---|---|---|---|---|
| 1 | Gift box crossing the scan curtain, grey → colour | Full screen, top view | belt moves through a fixed curtain; slight push | 7 | Hook: an image already in motion, the reveal is the medium's own |
| 2 | Box drag around four coins, zoom, panel "4 × $40" | Insert inside the image | operator zoom | 5 | Suspicion → the hidden thing |
| 3 | Pull back to the booth at night: lane sign "LANE 4 · HOLIDAY CHECKOUT", operator ID card with the Money Professor | Wide booth, window behind | pull back from screen to window | 10 | Place, host, title (sign held ≥ 4 s) |
| 4 | Rule panel (CFPB) beside the coins, REVIEW stamp | Locked frame + panel | push back into the screen | 11 | Judging: a real, sourced rule |
| 5 | The shift: 7 bags scan-sweep in on the beat, counter and clock jump | Tight console | none (cuts are scan sweeps) | 6 | Scale, montage pace |
| 6 | Stat panel (38% / 38%) | Locked frame + panel | slow push | 12 | Evidence |
| 7 | One tote with five gifts; operator boxes each gift: date + price | Full image, then inserts | operator zooms, 5 quick boxes | 14 | Build the stack |
| 8 | Counter "PLANS 5 · PAYMENTS 20", CFPB panel (≈ 63% multiple loans) | Locked frame + panel | none | 11 | It's common |
| 9 | ORG STRIP + MIXED STRIP wipes: only the 20 coins remain. Silence. | Full image | filter wipes | 6 | The turn: the gifts disappear, the debt doesn't |
| 10 | Coins fly onto a calendar strip Nov 27 → Jan 31; January lights up | Full image | slight pull to fit the calendar | 10 | Signature shot: the stack becomes a schedule |
| 11 | Measure against a rule: January column vs dashed $300 outline → OVER BY $190, REFUSED | Locked frame + panel | push in on the gap | 12 | Consequence |
| 12 | NY Fed panel: card balances | Locked frame + panel | none | 6 | Where the gap goes |
| 13 | Three checks arrive as list rows | Panel column, coins dimmed | none | 16 | The fix |
| 14 | Rescan of the same cart: dashed outlines where the console and smartwatch were, January $140 under the outline → CLEARED | Full image, then calendar | scan sweep, push | 10 | Before / after |
| 15 | Pull back to the booth at dawn, ID card, end card on screen, STANDBY | Wide booth | pull back to the window | 12 | Ending echoes shot 3; time has passed |

Camera moves used: push, pull, operator zoom, filter wipes, scan sweeps, a slow push on locked frames (≥ 4 kinds).

## 5. Beat sheet (estimated; the page stretches every beat to the real voice length from `voices/dur.json`)

| t (s) | Beat |
|---|---|
| 0.0 | Grey box already on the belt; curtain starts colouring it (hook) |
| 0.6 | VO "Paid at checkout: one quarter of the price…"; panel BOX PRICE $160 / PAID TODAY $40 |
| 6 | Box drag on the coins, zoom; VO "Right here. Four coins…"; REVIEW |
| 12 | Pull back to the booth; lane sign + ID card; VO "I'm the Money Professor…" |
| 22 | VO "Each coin is one payment…" |
| 27 | Push into the screen; CFPB rule panel; VO definition; late-fee line; REVIEW stamp |
| 40 | The shift montage (7 bags, ~0.55 s each) |
| 45 | Stat panel; VO "nearly two in five…" ×2 |
| 58 | Tote with five gifts, five boxes with dates and prices |
| 72 | Counter PLANS 5 / PAYMENTS 20; CFPB 63% panel |
| 84 | ORG STRIP, MIXED STRIP; **silence 1.6 s** |
| 90 | Coins fall onto the calendar (first sound after silence: the first coin tick) |
| 100 | January lights: 9 PAYMENTS · $490 |
| 108 | Measure: $300 dashed outline vs $490 column; OVER BY $190 · REFUSED |
| 122 | NY Fed panel |
| 128 | Three checks (rows, rising beeps) |
| 146 | Rescan sweep; dashed outlines; January $140; CLEARED |
| 158 | Pull back to dawn; ID card; closing lines; end card; STANDBY |
| ≈ 175–215 | End |

## 6. Cue map

- Tempo **112 bpm** (beat 0.536 s), 4/4. Each section's music starts on its own downbeat at the section's first frame, so every scene change lands on a downbeat.
- **Hook / booth:** pizzicato violins + cello pizz ostinato in D minor (Dm–B♭–F–C), soft vibraphone on beat 1; tunnel hum under the scan.
- **Rule:** groove drops to cello pizz on beats 1 and 3 + tremolo violins pad (judgment), timpani roll into the REVIEW stamp.
- **Shift:** spiccato violins in eighths, marimba on the off-beats — the beat divides instead of the tempo changing; each bag's scan sweep on a beat.
- **Cart:** pizz ostinato returns, glockenspiel ping on each operator box.
- **Turn:** music stops at the metal filter; only the tunnel hum (silence #1). First coin tick restarts the cue: marimba single notes per coin (pitch rises with the date), then cellos sustained under January.
- **Measure / refused:** tremolo violins + timpani, cut to hum on REFUSED (silence #2, 1.2 s), low buzzing refusal tone.
- **Checks:** harp arpeggio per row + rising console beeps.
- **Rescan / clear:** pizz groove in D major (D–G–A), harp + sustained violins for the release on CLEARED.
- **Ending:** vibraphone + harp, belt power-down, standby tone.

## 7. Sound design table

| Section | Ambience | Foley | Music |
|---|---|---|---|
| Hook | console room tone, tunnel hum (120 Hz + noise) while scanning | belt rollers, scan chirp, relay click, box-drag tick, servo zoom | pizz ostinato |
| Booth | room tone, distant apron wind (L-cut from the hum) | keyboard tap | pizz ostinato, vibraphone |
| Rule | room tone | key click, two-tone REVIEW alarm | cello pizz + tremolo pad, timpani roll |
| Shift | belt + rollers | scan chirp per bag (J-cut: chirp of the next bag precedes the sweep) | spiccato + marimba |
| Cart | belt stop thump, hum | box ticks, glockenspiel pings | pizz ostinato |
| Turn | hum only | filter wipe swishes, coin ticks | silence → marimba per coin, cellos |
| Measure | hum | measure-line tick, refusal buzz | tremolo + timpani → silence |
| Checks | room tone | rising list beeps | harp arpeggios |
| Rescan | belt, hum | scan chirp, clear tone | D-major pizz, harp, violins |
| Ending | room tone, apron wind | belt power-down, standby tone | vibraphone + harp |

Mix: tones and foley over the music, music ducked 4–5 dB under alarms and verdicts, voice by RMS ~10 dB over music, music band 300 Hz–4 kHz cut under the voice, −14 LUFS, TP ≤ −1 dBTP.

## 8. Subtitles and titles

- **Machine voice:** Liberation Mono (OFL) for all chrome — legend ORGANIC / MIXED / METAL / OPAQUE, status words (SCANNING, REVIEW, REFUSED, CLEAR, STANDBY), clock, counters, function keys, all upper case, English only.
- **Operator voice:** Inter SemiBold/Bold (OFL), 34–44 px, for labels, rules and verdicts, with a small mono source line under it. Panels sit top right of the image; verdict stamps bottom right of the image.
- **Subtitles:** the operator's log — dark plate fixed to the frame's bottom left with a thin white bar on its left edge, English in Inter SemiBold 36 px (the film is in one language, so the English line takes the upper line's place and size), one line per plate, chunks ≤ 52 characters, timed from the voice's word timestamps when available. Exported as `subtitles_en.srt` (burned in).
- Voice never reads the numbers on screen: the screen carries numbers, the voice carries meaning (STYLE.md §1).

## 9. Not the demo (DIRECTOR.md §11)

Compared with the demo after this treatment: structure (rescan story vs one night of bags), opening (grey gift coloured by the first pass vs self-test), signature shot (coins falling onto a calendar vs CT orbit of live cargo), camera path (screen → booth → screen → booth at dawn), score shape (silence at the metal filter, release on CLEARED), ending (rescan + dawn end card vs summary table): at least four of six differ.

## 10. Narration (owner's voice rules, added 2026-12-12)

The narration is casual spoken American English addressed to "you", built around one moment (you buy headphones for your little brother and checkout asks for a quarter of the price). After writing `lines.json` it went through the Humanizer pass (`tools/humanizer/SKILL.md`, file mode): no not-X-but-Y contrasts, no one-line dramatic closers or fragments, no staged openers, no dashes, no forced triads (the three questions are three real items). Numbers stay on screen; the voice carries the meaning, so no `asr` overrides are needed.
