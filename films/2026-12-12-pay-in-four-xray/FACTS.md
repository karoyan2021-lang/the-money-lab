# FACTS — every number in the film, with its source (read 2026-12-12)

| On screen / in the voice | Source | Wording read |
|---|---|---|
| BNPL = "four or fewer payments"; "four interest-free biweekly payments"; "most do charge late fees for missed payments" | CFPB, Ask CFPB "What is a Buy Now, Pay Later (BNPL) loan?" https://www.consumerfinance.gov/ask-cfpb/what-is-buy-now-pay-later-en-2119/ | "pay off the balance over four or fewer payments" · "split the cost of the product into four interest-free biweekly payments" · first payment "may be due at checkout or may be due in two weeks" · "While many BNPL loans don't charge interest, most do charge late fees for missed payments." |
| Check 1: make sure you can afford the payments and set up a way to pay each one on time | same CFPB page | "Ensure that you can afford the payments before making your purchase and set up a way to make each payment on time." |
| 38% of holiday spenders plan to use BNPL ("nearly two in five") | NerdWallet 2026 Holiday Spending Report, survey by The Harris Poll, Sept 8–10, 2026, 2,060 U.S. adults, ±2.7 pts — https://www.nerdwallet.com/article/studies/holiday-spending-report | "74% of holiday spenders will use a credit card for holiday expenses, and 38% will use buy now, pay later (BNPL) services." |
| 38% of BNPL users expect they won't pay in full and on time | same | "About 2 in 5 (38%) BNPL users expect they won't be able to pay in full and on time." |
| ≈ 63% of BNPL borrowers took out several loans at the same time at some point in the year (2022 data) | CFPB research, Jan 13, 2025 — https://www.consumerfinance.gov/about-us/newsroom/cfpb-research-reveals-heavy-buy-now-pay-later-use-among-borrowers-with-high-credit-balances-and-multiple-pay-in-four-loans | "Approximately 63 percent of borrowers originated multiple simultaneous loans at some point during the year." |
| U.S. credit card balances $1.285 trillion in Q3 2026, +$22 billion from Q2 ("rose again last quarter") | Federal Reserve Bank of New York, Household Debt and Credit press release, Nov 10, 2026 — https://www.newyorkfed.org/newsevents/news/research/2026/20261110 | credit card balances $1.285 trillion, up $22 billion from Q2 2026 |

## Hypothetical (labelled HYPOTHETICAL on screen, computed in `hypo.py`)

Five gifts on Pay in 4, first payment at checkout, then every 14 days: headphones $160 (Nov 27, 2026), sneakers $120 (Nov 30), game console $400 (Dec 6), jacket $140 (Dec 12), smartwatch $200 (Dec 18) → 20 payments, $1,020 in total; 9 payments fall in January 2027, totalling $490. Spare cash in January: $300 (assumed) → over by $190. Rescan without the console and smartwatch → 4 January payments, $140 → fits. `python3 hypo.py` prints and writes `hypo.json`; the page computes the same schedule.
