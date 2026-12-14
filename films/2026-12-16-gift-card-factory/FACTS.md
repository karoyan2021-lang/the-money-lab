# Facts — The Gift Card Factory (read on 2026-12-13/14)

Every number in the film is listed here with its source, or is an EXAMPLE computed in `hypo.py`.

| In the film | Figure | Source (read today) | Wording / note |
|---|---|---|---|
| "43% of adults had at least one unused gift card, voucher or store credit" | 43% | Bankrate press release, Sept 23, 2024 (YouGov, 2,373 U.S. adults, Aug 19–21, 2024) https://www.bankrate.com/f/102997/x/c53caa68d4/gift-card-survey-press-release.pdf | "Over 2 in 5 U.S. adults (43%) have at least one unused gift card, gift voucher, or store credit" |
| "$244 a person" | $244 | same | "the average amount per person is $244" |
| "about 27 billion" | $27 billion | same | "totaling about $27 billion in outstanding value nationwide" |
| "can't expire for at least five years" | 5 years | CFPB blog (page last modified June 25, 2026) https://www.consumerfinance.gov/about-us/blog/giving-or-receiving-gift-cards-know-the-terms-and-avoid-surprises/ and 12 CFR 1005.20(e) https://www.law.cornell.edu/cfr/text/12/1005.20 | "a gift card cannot be sold that will expire in less than five years"; funds may not expire before five years after issue or last load |
| "no inactivity fee until the card has sat untouched for a full year; then one fee a month at most; printed on the card" | 12 months, 1 per month | 12 CFR 1005.20(d)(1)–(3), same page | no fee unless no activity "in the one-year period"; not more than one fee in a calendar month; amount and frequency stated on the card |
| "Some states add protections" | — | CFPB blog, same | "Your state may provide additional protections and rights." |
| "roughly 1.8 billion in card balances and other prepaid money on its books this fall" (on screen: $1.76 billion, Sep 27, 2026) | $1,758.4 million | Starbucks Q4 and full-year fiscal 2026 results, balance sheet line "Stored value card liability and current portion of deferred revenue", as of Sep 27, 2026 https://investor.starbucks.com/news/financial-releases/news-details/2026/Starbucks-Reports-Q4-and-Full-Fiscal-Year-2026-Results/ | The line includes other current deferred revenue, which is why the film says "card balances and other prepaid money". The company is not named in the film. |
| "about 222 million in breakage in a single year" (on screen: fiscal 2025) | $200.4m + $22.0m = $222.4m | Starbucks Form 10-K for the fiscal year ended Sep 28, 2025, Note 1, Stored Value Cards https://s203.q4cdn.com/326826266/files/doc_financials/2025/q4/SBUX-9-28-2025-10-K-FINAL.pdf | breakage of "$200.4 million ... in company-operated store revenues" and "$22.0 million ... in licensed store revenues"; sum computed in `hypo.py` |
| "A store looks at its own history, estimates how much will never come back, and counts that part as revenue" | — | same 10-K, Note 1 | breakage is estimated from historical redemption rates and recognised in proportion to redemptions; the cards "do not have an expiration date, nor do we charge service fees" |
| "In some states the store can't keep old balances; it sends them to the state's unclaimed property office, and you can still claim them there" | — | NBC News, "Here's what happens to unspent gift cards" https://www.nbcnews.com/news/us-news/happens-billions-unspent-gift-cards-rcna131129 ; the 10-K also mentions remittance under unclaimed property laws | "In at least 19 states" retailers must turn unspent balances over to state unclaimed property programs; all states run such programs. The film says "some states" and gives no count. |
| Gift cards are the most wanted holiday gift (description only) | 47% | NRF press release, Oct 20, 2026 (Prosper Insights, 8,094 adults, Oct 1–7) https://nrf.com/media-center/press-releases/affordability-shapes-winter-holiday-shopping-according-to-nrf-holiday-survey | "Gift cards remain at the top of consumers' wish lists" (47%) |

## Examples (not data)

- The $50 card, the $46 spent and the $4 left are made up; `hypo.py` computes 50 − 46 = 4. The sorter carries an EXAMPLE tag.
- "Your aunt", "the viewer" and the coffee she buys are fictional. No real person or company is quoted or shown.

## Where the metaphor simplifies

- One card does not become breakage by itself: a store books breakage as an estimate across all its cards, a little at a time as other cards are redeemed. The voice says "estimates how much will never come back"; the four red coins are the picture of that share.
- The red and blue pipes are alternatives for the same leftover dollars, depending on the state and the kind of card. The valve shows that; the film gives no rule for which state does what.
- The "revenue tank" shows revenue, not profit.
- The fee rule has conditions the film does not list (for example, disclosures at purchase). It is a summary, not legal advice.

## Not the demo (checked after the treatment was written)

Compared with the library's demo for this style (*The Disassembly Line*): structure differs (one cargo with a question hook and three exits vs. reversal, journey and a deadline); opening differs (the outside world through a porthole vs. an assembly line under a sign); signature shot differs (riding the red pipe to the revenue tank vs. a match cut into the sorting floor); camera path differs (two floors read right-then-left with three colour follows out of the building vs. one descent through a body); score shape differs (a march that stops under a spoken question and returns in the major vs. a build to a pull-back); ending differs in content (the output delivered outside, then the nameplate) though both show the whole silhouette once. Five of six differ.
