"""Every example number in the film is computed here -> hypo.json (read by the page and checked against the narration).
The worker, the salary and the match formula are an EXAMPLE: nobody's real paycheck. The growth rate is a what-if, not a forecast."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
SALARY = 50000.0          # EXAMPLE salary per year
MATCH_RATE = 0.50         # EXAMPLE formula: 50 cents per dollar ...
MATCH_CAP = 0.06          # ... on contributions up to 6% of pay
DEFAULT = 0.03            # EXAMPLE: the rate the form starts at
LIMIT_2027 = 25500.0      # IRS IR-2026-136 (Nov 12, 2026): 401(k) employee limit for 2027
YEARS, WHATIF = 40, 0.06  # what-if: the missed match each year for 40 years, growing 6% a year (deposit at year end)
def you(p): return SALARY * p
def match(p): return SALARY * min(p, MATCH_CAP) * MATCH_RATE
missed = match(MATCH_CAP) - match(DEFAULT)
fv = lambda n: missed * ((1 + WHATIF) ** n - 1) / WHATIF
h = {"salary": SALARY, "rate": MATCH_RATE, "cap": MATCH_CAP, "default": DEFAULT, "limit": LIMIT_2027,
     "you3": you(DEFAULT), "m3": match(DEFAULT), "you6": you(MATCH_CAP), "m6": match(MATCH_CAP), "missed": missed,
     "extra_month": (you(MATCH_CAP) - you(DEFAULT)) / 12, "ret": match(DEFAULT) / you(DEFAULT),
     "limit_share": LIMIT_2027 / SALARY, "years": YEARS, "whatif": WHATIF,
     "fv": [round(fv(n), 2) for n in range(0, YEARS + 1)], "sum_missed": missed * YEARS,
     "cliff": [0, 0, 1, 1, 1, 1], "graded": [0, .2, .4, .6, .8, 1]}   # IRS, Retirement topics: vesting (years of service 1..6)
# the numbers the narration says out loud: fail the build if an input changes them
assert (h["you3"], h["m3"], h["you6"], h["m6"], h["missed"], h["extra_month"], h["ret"]) == (1500, 750, 3000, 1500, 750, 125, .5)
assert round(h["fv"][40]) == 116071 and h["sum_missed"] == 30000 and round(h["limit_share"], 2) == .51
json.dump(h, open(os.path.join(HERE, "hypo.json"), "w"))
print({k: v for k, v in h.items() if k != "fv"}, [round(h["fv"][n]) for n in (10, 20, 30, 40)])
