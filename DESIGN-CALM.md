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

## Pages (Dec 10, 2026 simplification)
The site is now Home, Library (+ one page per model), Text Buddy, and the legal pages (SMS terms, privacy, your data).
Compare, About, Now what?, the quiz and every tool redirect to `/library/` (in the app and as static redirect pages) and are out of the sitemap.

Measured on Onibus at 1440: `/en/collections/coffee` → Library, `/en/products/kenya-gathaithi-aa` → model page, `/en/products/onibus-monthlybox` → Text Buddy.

| Element | Onibus (measured) | ModelLab |
|---|---|---|
| Announcement bar | 50px, `#40150B`, 12px white | same; "replies are free through dec 31, 2026" only while the promo runs |
| Header | logo left, 13px nav after it, hairline 182px below the bar | same, nav = Library · Text Buddy (active = underline) |
| Page title | 24px uppercase, 121px under the header line; 12px / 21.6 description | same |
| Tabs | 14px, 40px apart, 62px tall, active 2px black line on the 1px hairline; count + sort right | same; sort right (no count: no-model-count rule) |
| Grid | 270px squares on a light ground, 40px gaps, name 14px / 24, price 14px | same; the "product shot" is the model's real allocation ring |
| Product page | 704 media / 425 info, 71 gap, 80px under the header line | same |
| Info column | gold category 14px, NEW badge, 24px title, 20px price, 10px labels over 40px fields, 40px dark button (14px bold), 42px outline button, 14px / 25.2 text, "+" accordions | family, lab-drop badge, name, @handle, risk / effort / horizon fields, "text me about @handle", "get the lab drop", belief + facts, accordions |
| Lower section | hairline, media left, 14px / 28 text right | example portfolio table left, notes + FAQ right |
| Recommended | 18px bold tracked title over a hairline, 4-up | "more from the library": same family first, then library order |
| Subscription page | plan card with a check, then buttons | Free / Pro plan cards, then the production signup flow restyled in place (steps, form and texts unchanged) |
| Footer | logo + tagline row, titled columns (14px 500, hairline), 12px links, newsletter with underline field | same: Library families · Text Buddy · ModelLab; "the lab drop" opens the existing email signup |
| Tab titles | `COFFEE \| ONIBUS COFFEE` | `Library \| ModelLab`, `Index \| ModelLab`, `Text Buddy \| ModelLab`, home `ModelLab \| your own investing buddy` |

Added deviations:
13. **Gold label** `#847147` → `#6E5E3A` and **badge** `#888` → `#6E6A66` (lightness only) so 12–14px text passes APCA.
14. **Tile ground** `#E9EAE5` → `#EFECE8` (warmed to the page: one temperature).
15. **Message bubbles** keep round corners; everything else is square.
16. **Footer** has 3 columns, not 5.
17. **Fonts**: Instrument Sans everywhere; EB Garamond only in the home hero sentence.

## One scene, every page (Dec 10, 2026)
- **Moving hero:** Mixkit "street with people walking at dusk" (#3428, free license), slowed 1.3x, shown in grey with a 52% page-color wash and a soft glow behind the text. Still frame for reduced motion.
- **Inner pages** (Library, Text Buddy, legal) open on a 300px band of the same washed, moving street, with the page title in it, so leaving Home never changes the mood.
- **Every photo** on the site is grey (same treatment as the hero).
- **Library tiles / model image:** a washed crop of the same street, with the model's real long-run line since 1992 (log scale) drawn in ink and a dot at its worst fall. Caption: family · horizon, top 3 holdings, risk and effort meters, past year, yearly change since 1992. A list view shows the same as a screener.
- **Top bar** takes turns between the free-replies note and the newest Lab Drop.
- **Fixes:** mobile header taps (the logo's invisible tap area covered the nav), header logo alignment.

## Dec 10 round
- Color is back on every photo except the hero video and the gray title bands (deviation 18).
- Library tiles, model images and the Text Buddy box use flat pastel tints by model family (TINTS in calm.js), no photos (deviation 19).
- Text Buddy media is a Messages-style phone (system font, #E9E9EB / #0A7CFF bubbles). Not from the references; chosen so the buddy looks like a text thread people already know (deviation 20).
- Snow over the hero and bands, December only, off for reduced motion (deviation 21).

## Dec 18, 2026: owner's notes!
22. **Owner's notes!** A handwritten note (Caveat, free font) at the top right of the header on every page. Opens a lined note card with Daniel's real Robinhood holdings: % of account, today's move, move since he bought, cash %. Not from the references; added at Daniel's request. Data is `owner.json` (percentages only, no dollar amounts or share counts), rebuilt each market day by a Claude scheduled task through `scripts/owner_notes.py`. The optional `note` field in `owner.json` is Daniel's own line; left empty until he writes it.
