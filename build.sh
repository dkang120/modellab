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
cp owner.json dist/owner.json
cp history.json dist/history.json

node scripts/build_pages.mjs

# Calm skin on every page (main site since Dec 2026; replaces The Investor's Journal, see DESIGN-CALM.md).
# Rollback: change this line back to `node scripts/build_journal.mjs`.
# If this fails the build fails, so the last good site stays live instead of a half-skinned one.
node scripts/build_calm.mjs

# Cache-bust: tag CSS/JS with a content hash so browsers load the new files after each deploy
node scripts/cache_bust.mjs
echo "Built dist/"
