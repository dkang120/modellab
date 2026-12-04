# Lab Drop email v2 — build spec

Reference: **Prada "Now Live: Prada Timecapsule Drop #62"** (Really Good Emails, dark-mode category). Chosen because it is a luxury brand's numbered weekly drop announcement, the same job as "Lab Drop #N". Measured from RGE's 680px desktop capture (email body 600px), Dec 4 2026.

## Measured (reference)
| Item | Value |
|---|---|
| Outer background | `#F5F6F8` |
| Email body | 600px wide, `#1B1B1A`, no radius, no border |
| Pre-header bar | 28px tall, same dark, 12–13px text centered, white |
| Rhythm | full-bleed image → text block → image → text block → image → footer |
| Image 1 | 600×750 (4:5), logo inside image, top-left at 48/48, 206×32 |
| Image 2 | 600×400 (3:2) |
| Image 3 | 600×750 (4:5) |
| Text block side padding | 48px left and right |
| Text block 1 | top 52 → H1 (Arial/Helvetica bold ~24px, cap+desc 23px) → 33 gap → body 16px / 22px line, white → para gap 14 → CTA 54 below, bottom 51 |
| Text block 2 | top 54 → body → CTA → bottom 51 |
| CTA | text link, bold ~18px, underlined, white (no button) |
| Inline link | body text with a tinted highlight |
| Footer | link row 82px tall (15px links, ~50px gaps) → 1px divider → social icons 22px → legal 13px → address 10–11px |
| Type | Arial / Helvetica only |

## ModelLab mapping (Last Train tokens from DESIGN-JOURNAL.md)
| Reference | ModelLab |
|---|---|
| `#F5F6F8` outer | `#F0F2F6` (signal) |
| `#1B1B1A` body | `#0E1117` (night) |
| Pre-header bar | Tokyo Metro status strip: green lamp `#41DCA5` + "SERVICE INFORMATION · NEW DROP ON THE LINE" |
| Image 1: product photo + logo | Live-map poster: dot grid, octilinear lines in the 8 chapter colors crossing the buddy-purple main line, a big Tokyo Metro numbered ring "LD / 0N", the model as the station name; modellab wordmark at 48/48 |
| Text block 1 | "Lab Drop #N · {name}" H1 + the idea + "Live now in the library, free." + CTA "See the model" |
| Image 2: second product shot | Departure board for the model: style, risk, effort, holds, horizon |
| Text block 2 | how it's built + who it suits + CTA "Open the library" |
| Image 3: product close-up | Text buddy phone (static, reused weekly) |
| (none) | Text block 3: buddy invite + reply prompt + signature |
| Footer links | library · match quiz · text buddy · my journal |
| Social icons | omitted |

Line colors and text: text on any line color is night, never white (MTA rule, as on the site).
