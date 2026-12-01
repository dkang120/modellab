# The Investor's Journal — design spec (main site since Dec 1, 2026)

The journal is the production app with a new skin and a journal layer on top. Nothing in production changes: `source/index.html`, `tools.js`, the buddy, Stripe, Klaviyo, PostHog and every calculation are reused as-is. `scripts/build_journal.mjs` writes `dist/journal/` (noindex, not linked from production).

Files: `source/journal/journal.css`, `source/journal/journal.js`, `scripts/build_journal.mjs`, one line added to `build.sh`.

## References (measured, Dec 1 2026, via Firecrawl)

| Source | What was measured | Used for |
|---|---|---|
| tokyometro.jp/en (official site) | Type stack `Helvetica, Arial, sans-serif`; base unit 4px; radius 4px; pill inputs 25px; theme-color `#00467e`; header strip "Service Information · Normal service" | Type, spacing, radius, the buddy status strip |
| tokyometro.jp/en/subwaymap "About Station Numbers" | "A letter representing the subway line and a number for the station … circled with a color that represents the subway line" | Station-number badge: `J` over `01`, ring in the line color |
| Tokyo Metro line colors (Wikipedia Module:Adjacent stations/Tokyo Metro) | Hibiya `#B5B5AC`, Ginza `#FF9500`, Namboku `#00AC9B`, Tōzai `#009BBF`, Marunouchi `#F62E36`, Yūrakuchō `#C1A470`, Chiyoda `#00BB85`, Hanzōmon `#8F76D6` | One line color per chapter (table below) |
| mta.info (official) | Type stack Helvetica; base 4px; radius 4px; "Service Status" grouped by status with route bullets per group | Journal page "stop status": visited / not yet |
| MTA Brand Colors sheet (mta.info/document/168976) | Rule: "Do not use white knock-out type on yellow" | Text on any line color is night `#0E1117`, never white |
| dinopoloclub.com Mini Metro | Pill buttons `border-radius: 200px`; playful line-drawing product | Pill buttons; lines that draw in |

## Chapter → line color

| Stop | Chapter | Tools | Color (Tokyo Metro line) |
|---|---|---|---|
| J00 | before you begin | prologue, about | `#B5B5AC` Hibiya |
| J01 | know yourself | match quiz | `#FF9500` Ginza |
| J02 | explore the possibilities | library, model pages | `#00AC9B` Namboku |
| J03 | look beneath the surface | compare, overlap | `#009BBF` Tōzai |
| J04 | when things go wrong | pain simulator, stress test | `#F62E36` Marunouchi |
| J05 | make it yours | build your own, leaderboard | `#C1A470` Yūrakuchō |
| J06 | take the first step | now what?, implement, goals | `#00BB85` Chiyoda |
| J07 | an ongoing conversation | text buddy | `#8F76D6` Hanzōmon (purple = buddy only) |

## Deviations from the references (flagged)

1. **Dark ground.** Both transit sites are white. The journal stays on night `#0E1117` because direction C was picked; production's light palette is flipped in OKLCH by `build_journal.mjs`.
2. **Buddy text tint.** `#8F76D6` with dark text measured APCA Lc 39 (fails). Rings and lines keep `#8F76D6`; anything with text on it uses `#BBAAF7` (same hue, L 0.78, Lc 63).
3. **Line colors aren't used as text.** On dark cards, Tōzai, Marunouchi and Hanzōmon measured Lc 36–41. Tokyo signage puts the color in the ring and keeps text black/white, so the journal does the same.
4. **Status green** `#00BB85` → `#41DCA5` for the 13px "normal service" label (Lc 52 → 70).
5. **Grain texture, toast, train sweep** are additions (the brief asked for texture and transitions); none come from the references.

## Motion (Charles polish timings)

| Motion | Spec |
|---|---|
| Stop change | 6px bar in the new line color sweeps across the top, 400ms, `cubic-bezier(.32,.72,0,1)`, plus an 8% color flash |
| Stop saved | toast enters at `scale(.95)`, 280ms ease-out; exits 200ms |
| The line | stops arrive left to right, 70ms stagger; connectors draw after each stop (scaleX/Y, 450ms) |
| Buddy phone | texts arrive one by one, 0.7s apart |
| Status lamp | 2.4s pulse (a light source, so the glow is allowed) |
| Hover / press | 150ms; hover gated to `(hover:hover)`; press `scale(.96)` |
| Reduced motion | everything above off; the same content shows at rest |
| First paint | nothing already on screen plays an entrance |

## Journal data (this device only, `localStorage.ml_journal`)
`{stops: {"01": "DEC 1"}, notes: {"01": "…"}, principles: ["…"]}`. It also reads production keys `ml_match`, `ml_cmp`, `ml_goals` and `ml_buddy`, and only reads them. Copy and download export it as text. Nothing is sent anywhere. PostHog gets `experience: journal` plus `journal_stop`, `journal_note`, `journal_principle`, `journal_copy` and `journal_download` events.

## Audit (Charles color analysis + polish), after fixes
- Every journal text pair clears APCA Lc 60 (body) and Lc 75 (labels at 12–13px). The `#0E1117 on #0E1117` textarea rows in the tool's output are a false reading: the computed color is `#F0F2F6`.
- Still open, in production markup: 11px mono labels ("why we ask", avatar initials) at Lc 60.5 (75 floor for 11px), and borderless carousel arrows on model pages.
- Intentional: the warm Hibiya silver is the only warm neutral (it's a line color), and the status lamp keeps its glow.

## v2 (Dec 1 2026), from award-winning transit references

| Reference | Award (verified) | What was taken |
|---|---|---|
| MTA Live Subway Map, Work & Co (map.mta.info) | Cannes Lions Gold Digital Craft, Webby, Fast Company Innovation by Design, Core77, Red Dot | Lines show state: solid = visited + written, dashed = visited, faded = not yet (MTA: solid running, dashed one-direction, faded not running). Moving trains signal "live". Service status words |
| Citymapper (citymapper.com) | Apple Apps of the Year 5 years running, Google Editors' Choice (per their site) | Bigger reading text: 20px body measured; journal text now 17-20px. One verb-first main action |
| AP Transit (aptransit.co) | Awwwards Honorable Mention, Sep 12 2026 | Dark transit shell; copy about decisions, not data |

New:
- **Market service status.** Reads `data.json` `spyDrawdown`, the same signal as the buddy's dip texts (levels 5/10/20 from `scripts/dip_check.py`): normal service / minor delays / delays / severe delays. The status message uses the SMS playbook's dip check-in wording. A "service notice" card (MTA planned-work pattern) points to stop 04 while the S&P 500 is 5%+ off its high. Preview any state with `?market=calm|5|10|20`.
- **Live train.** A small car rides the line stop to stop (700ms dwell, 900ms ease-in-out move), passing behind each station badge. Off under reduced motion.
- **Split-flap status.** The status message flips in letter by letter (12ms apart, 340ms each), like a departure board. Screen readers get the plain text.
- **Stop states and legend**, plus a green dot on stops with a written entry.

Audit (Charles color analysis, re-run after v2): no real text or control failures. Fixed in production markup (journal only): the quiz "why we ask" label and the avatar initials went from 11px to 12px at Lc 75+, and the carousel arrows got a visible edge. The remaining flag (`#0E1117 on #0E1117` for empty text boxes) is the tool misreading placeholder text; the computed color is `#F0F2F6`.

## v3 (Dec 1 2026): main site
- The journal skin and layer now run on every production page (root URLs unchanged, so ads and links still work). `/journal/` is the My Journal page (noindex), `/prologue/` is a new indexable page, and old preview links `/journal/<route>/` redirect to `/<route>/`.
- **Snap:** `scroll-snap-type: y proximity` (never mandatory). Snap points: the page top, home sections, the chapter band and the chapter tail.
- **Mobile cleanup (under 700px):**
  - The status strip is one row: the lamp, the status word, the message faded at the edge, and a `2/8` pill.
  - The chapter band is compact (44px badge, 28px mini-line badges, no duplicate stops pill).
  - The hero phone is hidden, because the buddy section right below already shows one.
  - The service notice is compact and the chapter tail shows 2 next stops.
- **New motion:**
  - On the home headline, the eight line colors draw in (70ms stagger) and one train crosses once.
  - Page changes rise in at 300ms with a 40ms stagger.
  - A new stop's badge pops like a ticket punch.
  - The primary button gets a light sweep on hover.
  - All of it is off under reduced motion.
- **Audit** (Charles color analysis, mobile + desktop): no real text or control failures. One remaining note: the purple "how it works" slide card on model pages covers 14% of a mobile screen (the target is 10% or less).

## v4 (Dec 1 2026): the ride
- **Boarding screen** (first visit per browser session only; skipped under reduced motion). It's a departure board painted in the page HTML before the app loads: NEXT TRAIN / destination YOUR OWN LINE / platform J00 / status from today's S&P drawdown. Letters flip in 28ms apart, a train crosses the eight line colors, then the doors open (600ms, ease-out). The doors open after at least 1.1s and at most 1.6s, there's a "skip intro" button, and CSS hides it at 3.2s even if scripts fail.
- **Ride hero** (`source/journal/metro.js`, about 6 KB, canvas 2D with perspective projection, no 3D library):
  - The tunnel has rings every 4m (6m on mobile), rails and ties.
  - Wall lights cycle through the eight line colors.
  - Every 160m there's a station with a Tokyo Metro-style hanging sign for the next chapter.
  - Scrolling speeds the train up, then it eases back to cruising speed.
  - It pauses off screen and in background tabs, and shows one still frame under reduced motion, data saver or on phones with 2GB of memory or less.
  - The "next station" sign under the ride links to whichever chapter is coming up.
  - Desktop: the tunnel fills the hero behind a left scrim, and the buddy phone is frosted glass. Mobile: a 230px "front window" strip sits above the headline.
- **Market weather:** the same S&P signal as the buddy's dip texts. Calm is cool light at 18 m/s. 5% off the high turns amber at 12 m/s, 10% adds flicker at 9 m/s, and 20% turns the light red at 6 m/s.
- **Doors** replace the color sweep: every arrival at a stop opens two panels from a seam in that stop's line color (380ms).
- **Audit** (Charles color analysis, boarding screen + hero, mobile + desktop): no failures.

## v5 (Dec 1 2026): home in journal order
Cover (the ride, J00) → **where you left off** (returning riders only: next unvisited stop plus a link to My Journal) → service notice (dip only, now below the hero so the first screen stays the cover) → the line (the map) → **J02 · this week's Lab Drop** → **J07 · the terminal: your buddy** → **info desk** (FAQ) → last call (CTA band). Production sections are moved and relabeled as stations, not rebuilt. The three "start anywhere" doors stay removed because the line replaces them.

## v6 (Dec 1 2026): a slower opening, and a map instead of a tunnel
- **Opening card, choreographed** (from navigation start; at most 3.8s, skip any time):
  - 0ms: the board rises in.
  - 250 / 650 / 900ms: the rows flip in one at a time (30ms per letter).
  - 1350–2250ms: the train crosses at a constant speed, and each segment of the track lights as the train reaches it.
  - 2250ms: "all aboard".
  - 2650ms: the board lifts.
  - 2950ms: the doors slide open (800ms, ease-in-out).
- **Live map hero** (replaces the 3D tunnel, which read as game-like):
  - Flat octilinear map with round caps (Mini Metro) on a dark ground with a dot grid (AP Transit).
  - The main line runs in buddy purple through the J00–J07 chapter stations, each a Tokyo Metro-style numbered ring.
  - Each chapter's line color crosses the main line at its station, like a transfer.
  - Cars run on every line (MTA Live Map). A lead car stops at each chapter and drives the "next station" sign, and the station it's approaching pulses.
  - The lines draw in over 1.4s.
  - Market weather: 5%+ off the high, the crossing lines turn dashed and dim (MTA's partial-service convention) and everything slows to 62% / 45% / 30% speed.
  - Desktop: the map sits in the right ~70%, behind a scrim so the headline stays clean. Mobile: a zoomed window that follows the lead car.
