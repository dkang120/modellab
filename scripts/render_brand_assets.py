"""Renders ModelLab's brand assets from HTML with the brand fonts: link preview (og.png), app icons,
favicon, and a social post. Run after changing the brand: python3 scripts/render_brand_assets.py"""
import base64, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
FD = ROOT / 'source' / 'fonts'
b64 = lambda n: 'data:font/woff2;base64,' + base64.b64encode((FD / n).read_bytes()).decode()
KILN, OAT = '#8F3F24', '#F3ECE2'
HEAD = f"""<style>@font-face{{font-family:S;src:url({b64('instrument-sans-latin-500-normal.woff2')});font-weight:500}}
@font-face{{font-family:S;src:url({b64('instrument-sans-latin-700-normal.woff2')});font-weight:600}}
@font-face{{font-family:R;src:url({b64('instrument-serif-latin-400-italic.woff2')});font-style:italic}}
*{{margin:0;box-sizing:border-box}}body{{font-family:S;font-weight:500}}
.wm{{font-weight:600;letter-spacing:.14em}}.it{{font-family:R;font-style:italic;font-weight:400}}</style>"""

OG = HEAD + f"""<body style="width:1200px;height:630px;background:{KILN};color:{OAT};padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between">
<p class="wm" style="font-size:22px">MODELLAB</p>
<div><p class="it" style="font-size:40px;margin-bottom:14px">your money, but make it a habit.</p>
<p style="font-size:76px;line-height:1.02;letter-spacing:-.035em;max-width:900px">A friend you text about investing.</p></div>
<p style="font-size:20px">text LAB to (833) 653-0604 · free through dec 31</p></body>"""

POST = HEAD + f"""<body style="width:1080px;height:1350px;background:{OAT};color:{KILN};padding:72px;display:flex;flex-direction:column;justify-content:space-between">
<p class="wm" style="font-size:26px">MODELLAB</p>
<div style="background:{KILN};border-radius:64px;padding:64px 40px 220px;display:flex;flex-direction:column;align-items:center;color:{OAT}">
<p style="font-size:28px">Friday</p><p style="font-size:168px;letter-spacing:-.03em;line-height:1;margin-bottom:48px">8:04</p>
<div style="width:100%;background:{OAT};color:{KILN};border-radius:32px;padding:26px 30px">
<p style="display:flex;justify-content:space-between;font-size:20px;margin-bottom:10px"><b class="wm">MODELLAB</b><span>now</span></p>
<p style="font-size:30px">payday 👀 what’s the plan</p></div></div>
<p class="it" style="font-size:48px">your money, but make it a habit.</p></body>"""

def icon(size, text_px):
    return HEAD + f"""<body style="width:{size}px;height:{size}px;background:{KILN};color:{OAT};display:grid;place-items:center">
<p class="wm" style="font-size:{text_px}px;letter-spacing:0">M</p></body>"""

with sync_playwright() as pw:
    b = pw.chromium.launch()
    def shot(html, w, h, out):
        p = b.new_page(viewport={'width': w, 'height': h})
        p.set_content(html); p.evaluate('document.fonts.ready'); p.wait_for_timeout(300); p.screenshot(path=str(out)); p.close()
    shot(OG, 1200, 630, ROOT / 'source' / 'og.png')
    shot(POST, 1080, 1350, ROOT / 'ads' / 'brand-lockscreen-1080x1350.png')
    for s, name in [(180, 'apple-touch-icon.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
        shot(icon(s, int(s * .62)), s, s, ROOT / 'source' / name)
    b.close()
Image.open(ROOT / 'source' / 'icon-192.png').save(ROOT / 'source' / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
(ROOT / 'source' / 'favicon.svg').write_text(f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="{KILN}"/><text x="32" y="46" text-anchor="middle" font-family="Instrument Sans,Helvetica,Arial,sans-serif" font-weight="600" font-size="42" fill="{OAT}">M</text></svg>\n""")
print('brand assets rendered')
