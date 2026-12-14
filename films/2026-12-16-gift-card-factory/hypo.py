"""Every example and derived number in the film is computed here from the sourced figures in FACTS.md -> hypo.json (read by the page)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
CARD = 50.00                  # EXAMPLE: the face value of the made-up gift card
SPENT = 46.00                 # EXAMPLE: what the made-up viewer spends
SHARE_UNUSED = 43             # % of U.S. adults with at least one unused gift card, voucher or store credit (Bankrate/YouGov, Aug 19-21, 2024)
AVG_UNUSED = 244              # $ per person, same survey
TOTAL_UNUSED_BN = 27          # $ billion nationwide, same survey ("about $27 billion")
BREAK_CO, BREAK_LIC = 200.4, 22.0   # $ million breakage, company-operated and licensed stores, fiscal 2025 (Starbucks 10-K, year ended Sep 28, 2025)
PREPAID_MN = 1758.4           # $ million "stored value card liability and current portion of deferred revenue", Sep 27, 2026 (Starbucks FY2026 results)
h = {
 "card": CARD, "spent": SPENT, "left": round(CARD - SPENT, 2),
 "share_unused": SHARE_UNUSED, "avg_unused": AVG_UNUSED, "total_unused_bn": TOTAL_UNUSED_BN,
 "breakage_mn": round(BREAK_CO + BREAK_LIC, 1), "breakage_mn_round": round(BREAK_CO + BREAK_LIC),
 "prepaid_bn": round(PREPAID_MN / 1000, 2), "prepaid_bn_spoken": round(PREPAID_MN / 1000, 1),
 "expire_years": 5, "fee_free_months": 12,
}
assert h["left"] == 4.0 and h["breakage_mn_round"] == 222 and h["prepaid_bn_spoken"] == 1.8
json.dump(h, open(os.path.join(HERE, "hypo.json"), "w"), indent=1)
print(h)
