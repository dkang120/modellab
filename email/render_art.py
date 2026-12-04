"""Render the Lab Drop email art (hero, board, phone) for one drop.

usage: python3 email/render_art.py drop.json source/email
drop.json: {"n":3,"name":"CANSLIM","cat":"Factor & momentum","risk":5,"effort":2,
            "holds":"FFTY 70% VTI 30%","color":"#00AC9B"}
Writes labdrop-<n>-hero.png (1200x1500), labdrop-<n>-board.png (1200x800), labdrop-phone.png.
"""
import json, os, sys, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

drop = json.load(open(sys.argv[1]))
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
art = Path(__file__).with_name("art.html").resolve()
url = art.as_uri() + "?d=" + urllib.parse.quote(json.dumps(drop))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
    pg = b.new_page(viewport={"width": 600, "height": 800}, device_scale_factor=2)
    pg.goto(url); pg.wait_for_timeout(300)
    n = drop["n"]
    pg.locator("#hero").screenshot(path=str(out / f"labdrop-{n}-hero.png"))
    pg.locator("#board").screenshot(path=str(out / f"labdrop-{n}-board.png"))
    pg.locator("#phone").screenshot(path=str(out / "labdrop-phone.png"))
    pg.locator("#rings").screenshot(path=str(out / "labdrop-rings.png"))
    b.close()

# shrink: flat dark art quantizes well
from PIL import Image
for f in out.glob("labdrop-*.png"):
    im = Image.open(f).convert("RGB").quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    im.save(f, optimize=True)
    print(f.name, f.stat().st_size // 1024, "KB")
