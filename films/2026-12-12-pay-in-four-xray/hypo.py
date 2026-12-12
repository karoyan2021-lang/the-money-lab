"""Hypothetical cart used in the film (clearly labelled HYPOTHETICAL on screen).
Pay-in-4: first payment at checkout, then every 14 days (CFPB: four interest-free biweekly payments, first may be due at checkout)."""
import datetime as dt, json
CART = [("Headphones", "2026-11-27", 160), ("Sneakers", "2026-11-30", 120), ("Game console", "2026-12-06", 400),
        ("Jacket", "2026-12-12", 140), ("Smartwatch", "2026-12-18", 200)]
SPARE_JAN = 300
def plan(cart):
    out = []
    for name, d, price in cart:
        d0 = dt.date.fromisoformat(d)
        for k in range(4):
            out.append({"item": name, "date": (d0 + dt.timedelta(days=14 * k)).isoformat(), "amount": price / 4})
    return sorted(out, key=lambda p: p["date"])
P = plan(CART)
jan = [p for p in P if p["date"].startswith("2027-01")]
fix = [c for c in CART if c[0] not in ("Game console", "Smartwatch")]
jan_fix = [p for p in plan(fix) if p["date"].startswith("2027-01")]
res = {"payments": P, "total": sum(c[2] for c in CART), "n_payments": len(P), "jan_count": len(jan),
       "jan_total": sum(p["amount"] for p in jan), "spare_jan": SPARE_JAN, "gap": sum(p["amount"] for p in jan) - SPARE_JAN,
       "fix_jan_count": len(jan_fix), "fix_jan_total": sum(p["amount"] for p in jan_fix)}
if __name__ == "__main__":
    for p in P: print(p)
    print({k: v for k, v in res.items() if k != "payments"})
    json.dump(res, open("hypo.json", "w"), indent=1)
