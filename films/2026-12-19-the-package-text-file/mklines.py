"""Writes lines.json (kept in the repo): who, voice, speed, pause before the line, spoken text, subtitle text (digits),
keywords printed in the highlight ink, and what Whisper should hear when it differs from the subtitle."""
import json, os
P, S = ("PROF", "am_puck"), ("SHOPPER", "af_heart")
L = [
 ("s1", S, .9, .97, "Ugh. Your package is on hold. Pay a dollar ninety-nine to get it redelivered. Fine, it's two bucks.",
  "Ugh. \"Your package is on hold. Pay $1.99 to get it redelivered.\" Fine, it's two bucks.", ["$1.99"],
  "Ugh. Your package is on hold. Pay $1.99 to get it redelivered. Fine, it's two bucks."),
 ("h1", P, .5, .97, "Hold on. Don't tap that. The two bucks is bait.", "Hold on. Don't tap that. The two bucks is bait.", ["bait."]),
 ("h2", P, 1.3, .96, "I'm the Money Professor. Today we open a case file on the text scam people reported to the FTC more than any other in twenty twenty-four.",
  "I'm the Money Professor. Today we open a case file on the text scam people reported to the FTC more than any other in 2024.", ["case", "file"]),
 ("a1", P, 1.6, .95, "Exhibit one, the text. I wrote this one for the film, from the pattern the Federal Trade Commission describes.",
  "Exhibit one, the text. I wrote this one for the film, from the pattern the Federal Trade Commission describes.", ["Exhibit", "one,"]),
 ("a2", P, 1.0, .94, "It names a carrier you know. It says a delivery has a problem. Then it hands you a link and a deadline.",
  "It names a carrier you know. It says a delivery has a problem. Then it hands you a link and a deadline.", ["link", "deadline."]),
 ("s2", S, .9, 1.0, "But I really am waiting on a package. Three, actually.", "But I really am waiting on a package. Three, actually.", ["Three,"]),
 ("a3", P, .7, .96, "So is almost everybody in December. The sender has no idea what you ordered. It's a guess, and this month it's a good one.",
  "So is almost everybody in December. The sender has no idea what you ordered. It's a guess, and this month it's a good one.", ["guess,"]),
 ("b1", P, 1.6, .95, "Exhibit two, the rules. This is what the real Postal Service says on its inspectors' website.",
  "Exhibit two, the rules. This is what the real Postal Service says on its inspectors' website.", ["Exhibit", "two,"]),
 ("b2", P, 1.0, .92, "It won't text you unless you asked for tracking first, with a tracking number. Its texts won't contain a link. And it doesn't charge for the service.",
  "It won't text you unless you asked for tracking first, with a tracking number. Its texts won't contain a link. And it doesn't charge for the service.", ["asked", "link.", "charge"]),
 ("b3", P, 1.1, .95, "Our text showed up uninvited, with a link, asking for money. That's three rules broken in two sentences.",
  "Our text showed up uninvited, with a link, asking for money. That's three rules broken in two sentences.", ["three", "rules"]),
 ("c1", P, 3.0, .95, "Exhibit three, the page behind the link. It's a copy of a carrier's site, at an address that's almost right.",
  "Exhibit three, the page behind the link. It's a copy of a carrier's site, at an address that's almost right.", ["Exhibit", "three,", "almost"]),
 ("c2", P, 1.0, .93, "It asks for your name, your address and a card for the fee. The FTC says pages like this can end with you giving up a credit card number or a Social Security number.",
  "It asks for your name, your address and a card for the fee. The FTC says pages like this can end with you giving up a credit card number or a Social Security number.", ["card", "number"]),
 ("s3", S, 1.0, .97, "Wait. So the two bucks was never the point?", "Wait. So the two bucks was never the point?", ["never"]),
 ("c3", P, 1.9, .9, "It never was. They wanted the sixteen digits you typed in to pay it.", "It never was. They wanted the 16 digits you typed in to pay it.", ["16", "digits"]),
 ("d1", P, 1.8, .93, "And it works. People told the FTC they lost four hundred seventy million dollars in twenty twenty-four to scams that started with a text. That's more than five times the total from twenty twenty.",
  "And it works. People told the FTC they lost $470 million in 2024 to scams that started with a text. That's more than five times the total from 2020.", ["$470", "million", "five", "times"],
  "And it works. People told the FTC they lost $470 million in 2024 to scams that started with a text. That's more than 5 times the total from 2020."),
 ("d2", P, 1.2, .94, "Across every kind of fraud, the reported losses for twenty twenty-five came to fifteen point nine billion dollars, and more people said a scammer reached them by text than any other way.",
  "Across every kind of fraud, the reported losses for 2025 came to $15.9 billion, and more people said a scammer reached them by text than any other way.", ["$15.9", "billion,", "text"]),
 ("d3", P, .9, .96, "The FTC adds that most fraud never gets reported at all.", "The FTC adds that most fraud never gets reported at all.", ["never"]),
 ("e1", P, 1.8, .96, "So here's how you close this case. First, don't tap the link, and don't reply.",
  "So here's how you close this case. First, don't tap the link, and don't reply.", ["Don't", "tap"]),
 ("e2", P, 1.0, .95, "Second, check on the package yourself. Open the store's order page, or type the carrier's address in by hand.",
  "Second, check on the package yourself. Open the store's order page, or type the carrier's address in by hand.", ["yourself."]),
 ("e3", P, 1.0, .93, "Third, forward the text to seven seven two six. That spells spam on a keypad, and it helps your phone company block texts like it. Then delete it.",
  "Third, forward the text to 7726. That spells SPAM on a keypad, and it helps your phone company block texts like it. Then delete it.", ["7726.", "SPAM"],
  "Third, forward the text to 7726. That spells spam on a keypad, and it helps your phone company block texts like it. Then delete it."),
 ("s4", S, 1.1, .97, "And if I already typed in my card number?", "And if I already typed in my card number?", ["already"]),
 ("e4", P, .8, .94, "Then call the number on the back of that card right away. Tell them it was fraud and ask for your money back. Federal law protects you from unauthorized charges, and you can report the scam to the FTC.",
  "Then call the number on the back of that card right away. Tell them it was fraud and ask for your money back. Federal law protects you from unauthorized charges, and you can report the scam to the FTC.", ["call", "fraud"]),
 ("s5", S, 1.6, .98, "Okay. Forwarded and deleted. And the store says my real package comes Thursday.",
  "Okay. Forwarded and deleted. And the store says my real package comes Thursday.", ["deleted."]),
 ("f1", P, 1.0, .96, "Case closed. This is education, not personal advice. I'm the Money Professor. See you tomorrow in the Money Lab.",
  "Case closed. This is education, not personal advice. I'm the Money Professor. See you tomorrow in the Money Lab.", ["Case", "closed."]),
]
out = []
for row in L:
    i, (who, voice), gap, speed, text, sub, hl = row[:7]; asr = row[7] if len(row) > 7 else sub
    out.append({"id": i, "gap": gap, "who": who, "voice": voice, "speed": speed, "text": text,
                "sub": ("SHOPPER: " if who == "SHOPPER" else "") + sub, "hl": hl, "asr": asr})
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "lines.json"), "w"), indent=1)
print(len(out), "lines,", sum(len(x["text"].split()) for x in out), "words")
