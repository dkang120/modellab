# The Investor's Journal — design spec (experimental, `/journal/`)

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
