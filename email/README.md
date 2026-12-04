# Lab Drop email

The weekly Lab Drop goes out through a **Klaviyo flow** ("ModelLab Lab Drop (auto)"), not campaigns: Klaviyo makes every campaign send or schedule wait for a human approval, so unattended campaign drops sat as drafts. The flow needs no approval.

How a drop sends:
1. Render the art: `python3 email/render_art.py drop.json source/email`
   drop.json = `{"n":4,"name":"Risk Parity","cat":"Asset allocation","risk":2,"effort":2,"holds":"RPAR 100%","color":"#00AC9B"}`
   → `source/email/labdrop-<n>-hero.png` and `labdrop-<n>-board.png` (phone + rings are shared).
2. Commit + push; the build copies them to `https://modellab.hidanielkang.com/email/`.
3. Record a **"Lab Drop Published"** event (Klaviyo bulk_create_events) for every profile in list `WwRjNL` and segment `XKsb8u`, `unique_id` = `labdrop-<n>`, with properties:
   `n, n_pad, id, name, preheader, subject_hook, idea, built, tint, risk, effort, holds, sms_text`
4. The flow (SZkUCd) waits until the next 9:00 AM Pacific (Thursday when events go in Wednesday evening), emails list members (template SnjRZA in the flow, source `labdrop_template.html`; edit both if the design changes, design spec in `SPEC.md`) and texts weekly texters `sms_text`.

Design: measured 1:1 from Prada's "Timecapsule Drop #62" email (see SPEC.md). `tint` = the drop's line color at ~22% over #0E1117 (Namboku #00AC9B → #0B3334).
