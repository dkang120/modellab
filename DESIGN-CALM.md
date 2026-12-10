# ModelLab — Calm skin (Dec 2026)

Replaces The Investor's Journal ("Last Train") skin. Files: `source/calm/calm.css`, `source/calm/calm.js`, `scripts/build_calm.mjs`, `source/photos/`.
Rollback: in `build.sh`, change `node scripts/build_calm.mjs` back to `node scripts/build_journal.mjs`.

## References (measured live on Dec 9 2026, 1440px viewport)
| Reference | What we take |
|---|---|
| **Onibus Coffee** (onibuscoffee.com) | Layout, type, color: everything below the first screen |
| **Higashiya** (higashiya.com) | First screen: one real texture filling the screen, a dated line, one quiet serif sentence |
| **Koffee Mameya** (koffee-mameya.com) | First screen: tiny mark, nothing else competing |

## Copy rule
The homepage uses only existing ModelLab copy (journal home hero, meta description, the three example texts, existing section titles) and real data (models, the latest Lab Drop, the S&P 500 line). No new marketing copy without Daniel's OK.

## Measured tokens (Onibus unless noted)
| Token | Value |
|---|---|
| Page | `#F8F6F4` |
| Text | `#000` |
| Section titles | `#464646`, 18px, weight 700, letter-spacing 3.6px (.2em), line-height 31px |
| Hairline | 1px `#BFB7AF`, 49px below the title top; tiles start 41px below it |
| Body tracking | .05em (0.7px at 14px) |
| Side margin | 120px at 1440 (content 1200px) |
| Tagline | 18px / 18px line, then 14px with .1em tracking, 36px pitch |
| Wide photo | 1200 × 624, 57px below the tagline |
| Tiles | 4-up squares, 15px gap (289 + 15), caption 21px below |
| Button | 1px `#000` outline, square, 180px wide, small text + arrow |
| Date line (Higashiya) | 12px, line-height 21px, tracking .06em |
| Serif (Higashiya) | Granjon / Garamond → EB Garamond |
| Corners | square (radii 6–40px → 0 at build); pills stay pills |

## Deviations (and why)
1. **Font:** Onibus uses Tenon (paid Adobe font). We use Instrument Sans (free, already ModelLab's header font).
2. **Hero serif size:** Higashiya's largest line is 22px; ours is up to 40px, because it carries the whole first screen.
3. **Wordmark:** Onibus's logo is a custom bold mark. Ours is the existing ModelLab squiggle + "MODELLAB" in 14px bold, .2em tracking.
4. **Buttons:** 40px tall instead of 36px (touch target). Production `.btn` keeps 44px.
5. **Nav:** Onibus has 8 links in two columns of 4. We have 4 links: 3 in the first column, "text buddy" alone in the second.
6. **Photos:** Onibus shoots its own. Ours are free Unsplash photos (credits in `source/photos/CREDITS.md`, linked in the home footer line). Swap in your own photos any time, same filenames.
7. **Body text on tool pages** stays at the production sizes (15–18px) for readability; only the tracking, font and colors follow Onibus.
8. **Brand purple** is remapped at build time to warm neutrals of the same lightness (the references have no accent color). Red/green data colors are unchanged.
9. **Section titles are lowercase** (ModelLab's voice); Onibus uses title case. Same size, weight and tracking.
10. **"one text away" row is 3-up**, not 4-up: the site has three example days.
11. **Library tiles** use the model's own avatar on a `#EFECE8` square instead of a product photo (Onibus shoots products on a light gray). The newest Lab Drop gets the Onibus-style "NEW" label as "lab drop #n"; the other three are the first models in library order (a rule, not a pick).
12. **Journal pages** (`/journal/`, `/prologue/`) belonged to the old skin and now redirect home; the footer "My journal" link is hidden.

## Color audit (Dec 9, Charles color skill, APCA)
| Fix | Before | After |
|---|---|---|
| Soft text `#6E6A66` → `#4A4642` (used at 12px) | Lc 71.5 | Lc 86.4 on page, 80.6 on tiles |
| Title `#464646` → `#45413D` (same lightness, warm like every other neutral) | cool grey on a warm page | one temperature |
| Hero linen gets a 62% page-colored wash | linen L .76–.87, black text Lc 61 | linen L .89–.94, black Lc 87, sub text Lc 82+ |
| 11px text (hero fine print, credit, badge) → 12px | under APCA's small-size floor | at it |

## Snap
Home only: after scrolling stops, if a section's top is within 64px of the top of the screen, the page glides 340ms to line it up. Off under reduced motion (in `calm.js`).

## Contrast (WCAG 2, earlier measurement; see audit above for APCA)
| Pair | Ratio |
|---|---|
| Text `#000` on page | 19.5 |
| Titles `#464646` on page | 8.8 |
| Soft `#6E6A66` on page | 5.0 |
| Hero text `#2A2826` on linen (mean `#C4B9B3`) | 7.7 |
| Hero fine print `#4A4642` on linen | 4.9 |
