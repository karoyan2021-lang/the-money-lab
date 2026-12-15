# Facts — The Minimum Payment, Month by Month (read on 2026-12-14/15)

Every number in the film is listed here with its source, or is an EXAMPLE computed in `hypo.py`.

| In the film | Figure | Source (read today) | Wording / note |
|---|---|---|---|
| "The rate is 22.36%. That was the Federal Reserve's average in August for cards that were charged interest." | 22.36% | Federal Reserve, Consumer Credit G.19, release of Dec 7, 2026 https://www.federalreserve.gov/releases/g19/20261207/g19.pdf | Commercial bank interest rates, credit card plans, "Accounts assessed interest": 22.36% for August 2026 (all accounts: 21.19%). September and October were not yet available in that release. |
| "At the end of September, Americans owed a record $1.29 trillion on their cards." | $1.29 trillion, Q3 2026 | Federal Reserve Bank of New York, press release Nov 10, 2026 (Household Debt and Credit Report, Q3 2026) https://www.newyorkfed.org/newsevents/news/research/2026/20261110 | "Credit card balances rose by $22 billion and stood at $1.29 trillion"; "a record" as reported by Newsweek, Nov 11, 2026 https://newsweek.com/americans-are-going-into-debt-to-pay-for-christmas-12700420 |
| "A lot of big card companies ask for 1% of what you owe, plus that month's interest." | 1% + interest and fees | NerdWallet, "How Credit Card Issuers Calculate Minimum Payments" (updated Sep 17, 2025), citing the CFPB https://www.nerdwallet.com/credit-cards/learn/credit-card-issuer-minimum-payment | The percentage-plus-interest-and-fees method is "most commonly used by large issuers". |
| "Our card also never asks for less than $40." | $40 floor (example) | same | A fixed floor of "perhaps $25 or $40", varying by card. The film's card uses $40 and says "our card". |
| "Card companies have to print this math on your statement, including how long the minimum would take." | — | CFPB, "What is the minimum payment on a credit card?" (last reviewed Jan 22, 2024) https://www.consumerfinance.gov/ask-cfpb/what-is-the-minimum-payment-on-a-credit-card-en-36/ and "What is the three-year payment information on a credit card statement?" https://www.consumerfinance.gov/ask-cfpb/what-is-the-three-year-payment-information-on-a-credit-card-statement-en-36/ | Issuers must show how long it would take to pay off the current balance with no new charges and only minimum payments. "If you make only the minimum payment, it could take years to pay off your credit card." |
| "there's a second number, the payment that would clear the balance in three years" | 36 months | same two CFPB pages | The statement must show the monthly amount that pays off the current balance in 36 months. "These amounts are calculated based on your current balance and do not take into consideration any future purchases." |
| "The minimum keeps your account in good standing." | — | CFPB, same page | "You do not have to pay any more than the minimum amount shown on your statement"; "the more you pay each month, the less interest you will pay over time." |

Context read today and not used as a figure in the film: KPMG and Visa holiday spending surveys (via Newsweek, above);
Wolf Street's Q3 2026 card data summary (most card charges are paid off each month and never accrue interest), which is
why the narration says "cards that were charged interest" and never claims the national balance is all revolving debt.

## Examples (not data), all computed in `hypo.py`

The card is made up: balance $1,500.00, APR 22.36%, interest added once a month on the balance (APR ÷ 12), minimum =
the larger of $40 or 1% of the balance plus the month's interest, first payment January 2027, no new charges, no fees.

| Said or shown | Computed |
|---|---|
| Month 1: interest "about $28", minimum "about $43", "$15 goes to the debt" | $27.95, $42.95, $15.00 |
| "After 12 payments you've sent the bank $492", "the balance is still $1,326", "down by $174" | $491.79, $1,325.69, $174.31 |
| "65 rows … five years and five months", "May of 2032" | 65 payments, last one in May 2032 |
| "$1,074 of interest", "over $2,500" | $1,074.32 interest, $2,574.32 paid in total |
| "about $58 a month, $15 more than the minimum", "interest drops to $572", "December of 2029" | $57.57 for 36 months (standard loan payment formula); $14.62 above the first minimum; $572.28 interest |
| "a flat $100 … 18 months … June of 2028 … $276" | 18 payments, $275.79 interest |
| "$75 … 26 months … $394" | 26 payments, $394.35 interest, done February 2029 |

On screen, one cell is one dollar, rounded per row (2,575 cells for $2,574.32); the status bar says so.

## Where the example simplifies

- Real cards compute interest on the average daily balance and may have a grace period, fees or a different minimum
  formula. The film says so ("your card may work out its minimum another way") and shows the assumptions on screen.
- The statement in the film is a drawing of the kind of box U.S. statements carry, not a copy of any issuer's layout.
- The viewer is a fictional, unnamed person. No real person or company is quoted, named or shown.
