"""Independent reference numbers from the CMU Pronouncing Dictionary. Use: python3 tests/make_reference.py"""
import json, re, math
from pathlib import Path
import cmudict
CMU = cmudict.dict()
def cmu_syl(w):
    p = CMU.get(w.lower())
    if not p: return None
    return min(len([x for x in pr if x[-1].isdigit()]) for pr in p)

TEXTS = {
 "consent": "You are being asked to take part in a research study. Before you decide, it is important that you understand why the research is being done and what it will involve. Please take time to read this carefully. Ask us if anything is not clear.",
 "jargon": "The purpose of this investigation is to determine the efficacy and tolerability of the investigational medicinal product. Subjects will be randomised in a 1:1 ratio. Adverse events will be monitored throughout the treatment period and subsequently summarised.",
 "plain": "We want to find out if this new medicine helps. You will come to the clinic once a month. Each visit takes about an hour. We will take a small blood sample. You can stop at any time.",
 "mixed": "Dr. Smith will see you at 9 a.m. The dose is 2.5 mg per day. Is that clear? Yes. The study lasts approximately 12 months and involves 6 visits.",
}
WORD = re.compile(r"[A-Za-z]+(?:['\u2019][A-Za-z]+)*")
def split_sentences(t):
    # a deliberately simple splitter, with a short abbreviation list
    abbr = {"dr", "mr", "mrs", "ms", "a.m", "p.m", "approx", "no", "vs", "etc"}
    parts, cur = [], ""
    i = 0
    while i < len(t):
        c = t[i]; cur += c
        if c in ".!?":
            if c == "." and i + 1 < len(t) and t[i + 1].isdigit() and t[i - 1].isdigit(): i += 1; continue
            tail = re.search(r"([A-Za-z.]+)$", cur[:-1])
            w = (tail.group(1).lower().rstrip(".") if tail else "")
            nxt = re.match(r"\s+(\S)", t[i + 1:])
            if w in abbr or (len(w) == 1 and w.isalpha()):
                i += 1; continue
            if nxt and not (nxt.group(1).isupper() or nxt.group(1).isdigit() or nxt.group(1) in "\"'("):
                i += 1; continue
            parts.append(cur.strip()); cur = ""
        i += 1
    if cur.strip(): parts.append(cur.strip())
    return [p for p in parts if p]

out = {"texts": {}, "syllables": {}, "unknown": []}
sample = set()
for t in TEXTS.values(): sample |= set(w.lower() for w in WORD.findall(t))
extra = "table little people being area idea business every science serious trial patient doctor medicine cancer because during before after simple careful usually cause caused nurse phase dose change your hour more some come there where here one once done gone these those whose prove move love give live have were side like time make take name same use used free three see agree hospital treatment information participate randomisation questionnaire anonymous confidential voluntary withdraw benefit alternative procedure experimental compensation telephone".split()
sample |= set(extra)
for w in sorted(sample):
    n = cmu_syl(w)
    if n is None: out["unknown"].append(w)
    else: out["syllables"][w] = n
for name, t in TEXTS.items():
    sents = split_sentences(t); ws = WORD.findall(t)
    syl = 0; known = 0; poly = 0; hard = 0
    for w in ws:
        n = cmu_syl(w)
        if n is None: n = max(1, len(re.findall(r"[aeiouy]+", w.lower())))
        else: known += 1
        syl += n
        if n >= 3:
            poly += 1
            base = re.sub(r"(es|ed|ing)$", "", w.lower())
            bn = cmu_syl(base)
            if not (re.search(r"(es|ed|ing)$", w.lower()) and bn is not None and bn < 3): hard += 1
    nW, nS = len(ws), len(sents); letters = sum(len(w) for w in ws)
    wps, spw = nW / nS, syl / nW
    out["texts"][name] = {
        "sentences": nS, "words": nW, "syllables": syl, "letters": letters, "poly": poly, "hard": hard,
        "flesch": 206.835 - 1.015 * wps - 84.6 * spw,
        "fk": 0.39 * wps + 11.8 * spw - 15.59,
        "fog": 0.4 * (wps + 100 * hard / nW),
        "smog": 1.0430 * math.sqrt(poly * (30 / nS)) + 3.1291,
        "cl": 0.0588 * (letters / nW * 100) - 0.296 * (nS / nW * 100) - 15.8,
        "ari": 4.71 * (letters / nW) + 0.5 * wps - 21.43,
        "sentenceList": sents}
out["cmuWords"] = len(CMU)
Path(__file__).with_name("reference.json").write_text(json.dumps(out, indent=1))
print("words checked", len(out["syllables"]), "unknown", len(out["unknown"]))
for k, v in out["texts"].items(): print(k, v["sentences"], "sents", v["words"], "words", round(v["fk"], 2), "FK")
