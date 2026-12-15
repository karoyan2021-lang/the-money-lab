"""Every example number in the film is computed here from the sourced inputs in FACTS.md -> hypo.json (read by the page).
The card is an EXAMPLE: nobody's real bill. No new purchases, no fees, interest once a month on the balance."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
BAL = 1500.00        # EXAMPLE: a made-up holiday balance
APR = 22.36          # % commercial bank credit card rate, accounts assessed interest, August 2026 (Federal Reserve G.19, Dec 7, 2026)
PCT, FLOOR = 1.0, 40.00   # EXAMPLE minimum: the larger of $40 or 1% of the balance plus the month's interest
                          # (the "percentage plus interest and fees" method and a "$25 or $40" floor, as described by NerdWallet citing the CFPB)
START_YEAR, START_MONTH = 2027, 1   # first payment: January 2027
r = APR / 100 / 12
def run(pay):
    bal, rows = BAL, []
    while bal > 0.005:
        i = round(bal * r, 2); p = round(min(pay(bal, i), bal + i), 2)
        rows.append({"m": len(rows) + 1, "bal": bal, "int": i, "pay": p, "prin": round(p - i, 2)}); bal = round(bal + i - p, 2)
        assert len(rows) < 600
    return rows
def summ(rows):
    n = len(rows); k = START_MONTH - 1 + n - 1
    return {"months": n, "interest": round(sum(x["int"] for x in rows), 2), "paid": round(sum(x["pay"] for x in rows), 2),
            "end_year": START_YEAR + k // 12, "end_month": k % 12 + 1, "bal": [x["bal"] for x in rows]}
minimum = run(lambda b, i: max(FLOOR, round(b * PCT / 100 + i, 2)))
p36 = round(BAL * r / (1 - (1 + r) ** -36), 2)
box = run(lambda b, i: p36); flat = run(lambda b, i: 100.0); mine = run(lambda b, i: 75.0)
h = {"bal": BAL, "apr": APR, "pct": PCT, "floor": FLOOR, "start_year": START_YEAR, "rows": minimum,
     "min": summ(minimum), "box": dict(summ(box), pay=p36), "flat": dict(summ(flat), pay=100.0), "mine": dict(summ(mine), pay=75.0),
     "y1_paid": round(sum(x["pay"] for x in minimum[:12]), 2), "y1_left": minimum[12]["bal"], "y1_off": round(BAL - minimum[12]["bal"], 2)}
# the numbers the narration says out loud: fail the build if a change of inputs moves them
m = h["min"]
assert (minimum[0]["int"], minimum[0]["pay"], minimum[0]["prin"]) == (27.95, 42.95, 15.0)
assert (m["months"], m["interest"], m["end_year"], m["end_month"]) == (65, 1074.32, 2032, 5)
assert (h["y1_paid"], h["y1_left"], h["y1_off"]) == (491.79, 1325.69, 174.31), (h["y1_paid"], h["y1_left"], h["y1_off"])
assert (p36, h["box"]["months"], h["box"]["interest"], h["box"]["end_year"], h["box"]["end_month"]) == (57.57, 36, 572.28, 2029, 12), h["box"]
assert (h["flat"]["months"], h["flat"]["interest"], h["flat"]["end_year"], h["flat"]["end_month"]) == (18, 275.79, 2028, 6)
assert (h["mine"]["months"], h["mine"]["interest"], h["mine"]["end_year"], h["mine"]["end_month"]) == (26, 394.35, 2029, 2)
json.dump(h, open(os.path.join(HERE, "hypo.json"), "w"))
print({k: v for k, v in h.items() if k != "rows"} | {"rows": len(minimum)})
