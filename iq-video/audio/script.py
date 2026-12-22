"""Single source of truth for the narration.

{shown|spoken} means the caption shows one thing and the voice reads another.
Scene bounds are in seconds and match the brief.
"""
SCENES = [
    ("hook", 0, 5),
    ("what", 5, 20),
    ("curve", 20, 35),
    ("record", 35, 52),
    ("close", 52, 60),
]

# id, scene, text, gap after the line in seconds (gaps stretch to fill the scene)
LINES = [
    ("h1", "hook", "What's the highest IQ ever recorded?", 0.30),
    ("h2", "hook", "The surprising answer: nobody actually knows.", 0),

    ("w1", "what", "Your IQ isn't a percentage, or a grade.", 0.35),
    ("w2", "what", "It's a comparison: you, against people your own age.", 0.45),
    ("w3", "what", "The average is always set to {100|one hundred}.", 0.45),
    ("w4", "what", "{15|Fifteen} points is one standard deviation: a typical step away from average.", 0),

    ("c1", "curve", "Plot everyone's scores, and you get a bell curve.", 0.40),
    ("c2", "curve", "About {68%|sixty-eight percent} land between {85|eighty-five} and {115|one fifteen}.", 0.40),
    ("c3", "curve", "About {95%|ninety-five percent} land between {70|seventy} and {130|one thirty}.", 0.40),
    ("c4", "curve", "And above {130|one thirty}?", 0.20),
    ("c5", "curve", "Only about {2%|two percent}.", 0),

    ("r1", "record", "Guinness once listed Marilyn vos Savant at {228|two twenty-eight}.", 0.30),
    ("r2", "record", "But that was a childhood test, with an outdated formula.", 0.30),
    ("r3", "record", "Other claims go higher, with even less proof.", 0.30),
    ("r4", "record", "Most modern tests top out near {160|one sixty}.", 0.18),
    ("r5", "record", "Beyond that, scores aren't reliable.", 0.30),
    ("r6", "record", "In {1990|nineteen ninety}, Guinness retired the category.", 0),

    ("e1", "close", "IQ can tell you where you rank.", 0.35),
    ("e2", "close", "It can't tell you how far you'll go.", 0),
]
