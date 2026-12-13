"""Every hypothetical number in the film is computed here from the sourced figures in FACTS.md -> hypo.json (read by the page)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
BAL = 6678.00          # average card balance per consumer, TransUnion Q3 2026 (as reported by AP, Dec 9, 2026)
APR = 24.00            # average APR on new card offers, LendingTree (as reported by AP and Reuters, Dec 9, 2026)
HIKE = 0.25            # Federal Reserve, Dec 9, 2026
SAV = 5000.00          # hypothetical savings balance
LOAN = 300000.00       # hypothetical 30-year fixed loan
R_NOW, R_AGO = 7.21, 6.19   # Freddie Mac 30-year fixed average, Dec 3, 2026 and a year earlier
def pay(p, apr, n=360):
    r = apr / 100 / 12
    return p * r / (1 - (1 + r) ** -n)
h = {
 "bal": BAL, "apr": APR, "apr_new": APR + HIKE,
 "hike_cost_year": round(BAL * HIKE / 100, 2),        # simple interest for a year on a balance held constant
 "base_cost_year": round(BAL * APR / 100, 2),
 "sav": SAV, "sav_gain_year": round(SAV * HIKE / 100, 2),
 "loan": LOAN, "r_now": R_NOW, "r_ago": R_AGO,
 "pay_now": round(pay(LOAN, R_NOW), 2), "pay_ago": round(pay(LOAN, R_AGO), 2),
 "per100": round(100 * APR / 100, 2),
}
h["pay_gap"] = round(h["pay_now"] - h["pay_ago"], 2)
json.dump(h, open(os.path.join(HERE, "hypo.json"), "w"), indent=1)
print(h)
