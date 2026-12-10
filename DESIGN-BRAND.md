# ModelLab brand system (Dec 2026)

Replaces the Investor's Journal "Last Train" skin. Built from the design *philosophy* of the Matcha Haus identity
(Dana Kueks, contra.com), not its colors, fonts or subject.

## The rules (apply everywhere: site, popup, link preview, social, icons)
1. **Authentic over decorative.** Show the product as it lives on a phone: real buddy threads, a lock-screen
   notification, the pricing receipt. No illustrations, 3D, AI art, mascots or invented feature mockups.
2. **One color, one neutral, flipped.** Kiln `#8F3F24` on Oat `#F3ECE2`, or Oat on Kiln. No gradients, shadows,
   glows or second accent. Hairlines are Kiln at 22% (`--kiln-line`).
3. **The name is the logo.** `MODELLAB` in Instrument Sans 600, uppercase, tracking .14em. No icon.
   App icons/favicon use a single `M` because the full word can't be read at 16px.
4. **One soft counterpoint.** Instrument Serif italic, lowercase, only for short taglines and buddy-voice lines
   (e.g. "your money, but make it a habit."). Never for headings, body or UI.
5. **Empty space.** Small elements in big calm blocks. If it's busy, remove; don't shrink.
6. **One system.** Tokens live at the top of `source/brand/brand.css`.

## Tokens
| Token | Value | Use |
|---|---|---|
| `--kiln` | `#8F3F24` | brand: text, buttons, flipped blocks |
| `--oat` | `#F3ECE2` | neutral: page, text on kiln |
| `--kiln-line` | kiln @ 22% | hairlines only |
| `--k-sans` | Instrument Sans | wordmark + everything functional |
| `--k-serif` | Instrument Serif italic | taglines + buddy voice only |

Contrast: Kiln on Oat and Oat on Kiln = **6.17:1** (WCAG AA for all text sizes).

## How it's applied
`scripts/build_brand.mjs` maps every color literal in `style.css`, `index.html` and `tools.js` onto the two colors
(text snaps to Kiln or Oat; fills follow a Kiln→Oat lightness ramp so multi-series charts stay readable), flattens
gradients, sets radii 6–40px to 2px, carries the few layouts that only lived in `journal.css`, then adds
`brand.css`. Brand images (og.png, icons, favicon, `ads/brand-lockscreen-1080x1350.png`) are rendered by
`scripts/render_brand_assets.py`.
