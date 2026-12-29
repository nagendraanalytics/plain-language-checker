import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs"; import * as C from "../src/core.js";
const REF = JSON.parse(readFileSync(new URL("./reference.json", import.meta.url))), near = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ""} ${a} vs ${b}`);
const TEXTS = {
 consent: "You are being asked to take part in a research study. Before you decide, it is important that you understand why the research is being done and what it will involve. Please take time to read this carefully. Ask us if anything is not clear.",
 jargon: "The purpose of this investigation is to determine the efficacy and tolerability of the investigational medicinal product. Subjects will be randomised in a 1:1 ratio. Adverse events will be monitored throughout the treatment period and subsequently summarised.",
 plain: "We want to find out if this new medicine helps. You will come to the clinic once a month. Each visit takes about an hour. We will take a small blood sample. You can stop at any time.",
 mixed: "Dr. Smith will see you at 9 a.m. The dose is 2.5 mg per day. Is that clear? Yes. The study lasts approximately 12 months and involves 6 visits.",
};
test("syllable counts agree with the pronouncing dictionary", () => {
  const ws = Object.keys(REF.syllables); let same = 0, off = [];
  for (const w of ws) { const mine = C.syllables(w), real = REF.syllables[w]; if (mine === real) same++; else off.push(`${w}: ${mine} not ${real}`); assert.ok(Math.abs(mine - real) <= 1, `${w} is ${mine}, should be ${real}`); }
  assert.ok(same / ws.length >= 0.97, `only ${same}/${ws.length} exact: ${off.slice(0, 12).join(", ")}`);
});
test("sentences are split the same way, abbreviations and decimals included", () => { for (const [k, t] of Object.entries(TEXTS)) assert.equal(C.sentences(t).length, REF.texts[k].sentences, `${k}: ${JSON.stringify(C.sentences(t))}`); 
  assert.equal(C.sentences("The dose is 2.5 mg. It is taken once.").length, 2); assert.equal(C.sentences("See Dr. Lee today.").length, 1); assert.equal(C.sentences("Ready? Yes! Go.").length, 3); assert.equal(C.sentences("").length, 0); assert.equal(C.sentences("No full stop here").length, 1); });
test("words and letters are counted the same way", () => { for (const [k, t] of Object.entries(TEXTS)) { const s = C.stats(t); assert.equal(s.nW, REF.texts[k].words, `${k} words`); assert.equal(s.letters, REF.texts[k].letters, `${k} letters`); } });
test("the six formulas match the reference arithmetic", () => { for (const [k, t] of Object.entries(TEXTS)) { const s = C.stats(t), r = REF.texts[k];
  for (const [key, tol] of [["flesch", 7], ["fk", 1.1], ["fog", 1.3], ["smog", 1.2], ["cl", 0.35], ["ari", 0.35]]) near(s[key], r[key], tol, `${k} ${key}`); } });
test("the arithmetic itself is right for known counts", () => { const t = "Ab cd ef gh ij. Kl mn op qr st."; const s = C.stats(t); assert.equal(s.nW, 10); assert.equal(s.nS, 2); assert.equal(s.syl, 10); near(s.flesch, 206.835 - 1.015 * 5 - 84.6 * 1, 1e-9); near(s.fk, 0.39 * 5 + 11.8 * 1 - 15.59, 1e-9); near(s.ari, 4.71 * 2 + 0.5 * 5 - 21.43, 1e-9); near(s.cl, 0.0588 * 200 - 0.296 * 20 - 15.8, 1e-9); });
test("plainer text scores lower than jargon", () => { const p = C.stats(TEXTS.plain), j = C.stats(TEXTS.jargon); assert.ok(p.grade + 5 < j.grade, `${p.grade} vs ${j.grade}`); assert.ok(p.flesch > j.flesch + 40); assert.ok(C.band(p.grade)[1] === "ok" && C.band(j.grade)[1] === "bad"); });
test("jargon is found, counted, and not double-counted", () => { const j = C.findJargon("Prior to the visit the physician will administer the drug. Prior to that, adverse events are recorded.");
  const m = Object.fromEntries(j.map((x) => [x.term, x.n])); assert.equal(m["prior to"], 2); assert.equal(m["physician"], 1); assert.equal(m["adverse event"], 1); assert.equal(m["administer"], 1);
  assert.equal(C.findJargon("in the event that you are unwell").find((x) => x.term === "in the event that").n, 1);
  assert.equal(C.findJargon("The administrator is prioritising").length, 0, "parts of longer words are not matched"); });
test("the passive voice is spotted, and plain sentences are not", () => { for (const s of ["The drug was given by the nurse.", "Blood samples will be taken at each visit.", "You may be asked to return.", "The results were not recorded."]) assert.ok(C.passive(s), s);
  for (const s of ["The nurse gives the drug.", "You will come to the clinic.", "We take a blood sample.", "This is important.", "The study needs 300 people."]) assert.ok(!C.passive(s), s); });
test("the consent checklist finds what is there and what is missing", () => { const full = "This research study has a purpose: to test a new medicine. It lasts about 12 months. You will have visits and blood tests. The drug is experimental. Risks include side effects. There may be no benefit to you. Other treatments are available. Your records are confidential. There is no cost to you and travel expenses are paid. Contact Dr Lee on 0123. Taking part is voluntary and you can stop at any time.";
  const el = C.checkElements(full); assert.equal(el.filter((e) => !e.found).length, 0, el.filter((e) => !e.found).map((e) => e.id).join(", "));
  const bare = C.checkElements("Sign here."); assert.equal(bare.filter((e) => e.found).length, 0); assert.equal(bare.length, 12); });
test("long sentences are flagged at the limit you set", () => { const t = "One two three four five six seven eight nine ten. Short one."; assert.equal(C.sentenceRows(t, 9).filter((r) => r.long).length, 1); assert.equal(C.sentenceRows(t, 10).filter((r) => r.long).length, 0); });
test("sections are split and scored", () => { const doc = "What is this study?\nWe want to test a new medicine.\n\nWhat will happen?\nThe investigational medicinal product will be administered intravenously by the investigator.";
  const s = C.sections(doc); assert.equal(s.length, 2); assert.equal(s[0].title, "What is this study?"); const r = C.review(doc); assert.ok(r.secs[0].st.grade > r.secs[1].st.grade, "the harder section comes first"); });
test("the plainer version really is plainer, and keeps the meaning words", () => { const t = "Prior to the visit, the physician will utilise approximately 5 ml in order to ascertain the result."; const s = C.suggest(t);
  assert.ok(/before/i.test(s) && /doctor/i.test(s) && /\buse\b/i.test(s) && /about/i.test(s) && /find out/i.test(s)); assert.ok(!/prior to|physician|utilise|approximately|in order to|ascertain/i.test(s));
  assert.ok(C.stats(s).grade < C.stats(t).grade); assert.equal(C.suggest("Prior to this"), "Before this", "a capital letter is kept"); });
test("empty and odd input does not break anything", () => { for (const t of ["", "   ", "\n\n", "...", "123 456", "!!!"]) { const r = C.review(t); assert.ok(Number.isFinite(r.st.grade)); assert.ok(r.st.grade >= 0); assert.ok(Array.isArray(r.rows)); } 
  const big = C.review("The patient was given the drug. ".repeat(400)); assert.equal(big.rows.length, 400); assert.ok(big.passiveShare > 0.9); });
