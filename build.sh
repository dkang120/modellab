#!/usr/bin/env bash
# Builds the site into ./dist (plain static files)
set -euo pipefail
rm -rf dist && mkdir dist
cp source/index.html source/style.css source/tools.js source/seo.js source/motion.js dist/
cp source/og.png source/favicon.svg source/favicon.ico source/apple-touch-icon.png source/icon-192.png source/icon-512.png source/site.webmanifest source/404.html source/text-buddy-qr.png dist/
cp -r source/fonts dist/fonts
# Lab Drop email art (hero/board per drop, phone + rings shared), referenced by the Klaviyo flow
mkdir -p dist/email && cp source/email/*.png dist/email/ 2>/dev/null || true
cp data.json dist/data.json
cp history.json dist/history.json

node scripts/build_pages.mjs

# Brand skin (Dec 2026): one color (kiln) + one neutral (oat), MODELLAB wordmark, see DESIGN-BRAND.md.
# Replaces the Investor's Journal skin. If this fails the build fails, so the last good site stays live.
node scripts/build_brand.mjs

# Cache-bust: tag CSS/JS with a content hash so browsers load the new files after each deploy
node scripts/cache_bust.mjs
echo "Built dist/"
