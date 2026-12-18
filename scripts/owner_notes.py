#!/usr/bin/env python3
"""Builds owner.json for the "owner's notes!" card in the site header.

Input (stdin): JSON pulled from Daniel's Robinhood account by the daily Claude task:
  {"asOf": "YYYY-MM-DD",
   "cash": 1057.95,
   "positions": [{"symbol": "MSFT", "quantity": 2.01, "avgCost": 446.21, "price": 452.74, "prevClose": 439.20}, ...]}

Output: owner.json with percentages ONLY. No dollar amounts, share counts or account numbers are published.
Keeps the existing "note" line (Daniel writes it by hand in owner.json) unless the input gives a new one.
"""
import json, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "owner.json")

raw = json.load(sys.stdin)
pos = raw["positions"]
vals = {p["symbol"]: float(p["quantity"]) * float(p["price"]) for p in pos}
cash = float(raw.get("cash", 0))
total = sum(vals.values()) + cash
if total <= 0:
    sys.exit("total value is 0, not writing")

old = {}
if os.path.exists(OUT):
    with open(OUT) as f:
        old = json.load(f)

hold = []
for p in sorted(pos, key=lambda p: -vals[p["symbol"]]):
    price, prev, cost = float(p["price"]), float(p["prevClose"]), float(p.get("avgCost") or 0)
    hold.append({
        "t": p["symbol"],
        "w": round(vals[p["symbol"]] / total * 100, 1),            # % of the account
        "d": round((price / prev - 1) * 100, 2) if prev else None,  # today's move
        "r": round((price / cost - 1) * 100, 1) if cost else None,  # since I bought
    })

day_now = sum(vals.values())
day_prev = sum(float(p["quantity"]) * float(p["prevClose"]) for p in pos)
out = {
    "asOf": raw["asOf"],
    "holdings": hold,
    "cash": round(cash / total * 100, 1),
    "day": round((day_now / day_prev - 1) * 100, 2) if day_prev else None,  # stocks only, today
    "note": raw.get("note", old.get("note", "")),
}
with open(OUT, "w") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print(json.dumps(out))
