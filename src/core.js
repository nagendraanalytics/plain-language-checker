// Readability and plain-language checks, all worked out in the browser.
export const ABBR = new Set(["dr", "mr", "mrs", "ms", "prof", "st", "vs", "eg", "ie", "al", "no", "fig", "approx", "inc", "ltd", "jr", "sr", "cf", "ca", "a.m", "p.m", "u.s", "u.k", "e.g", "i.e"]);
// A sentence ends at . ! or ? that is not inside a number, an abbreviation or an initial.
// A line break also ends one when the line is short and the next starts with a capital, so that
// headings and list items are not run into the paragraph below them.
export function sentences(text) {
  const lines = String(text).split(/\r?\n/), out = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    while (i + 1 < lines.length) {   // join a line to the next unless it looks like a break
      const nxt = lines[i + 1]; if (!nxt.trim()) break;
      const ends = /[.!?:\u2026]["')\]]?\s*$/.test(line.trim());
      const shortLine = line.trim().length < 70 && /^["'(\u2018\u201c]?[A-Z0-9]/.test(nxt.trim());
      if (ends || shortLine) break;
      line += " " + nxt; i++;
    }
    out.push(...oneLine(line));
  }
  return out;
}
function oneLine(text) {
  const t = String(text).replace(/\s+/g, " ").trim(); if (!t) return [];
  const out = []; let start = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]; if (c !== "." && c !== "!" && c !== "?" && c !== "\u2026") continue;
    if (c === "." && /\d/.test(t[i - 1] ?? "") && /\d/.test(t[i + 1] ?? "")) continue;   // 3.5
    let j = i; while (j + 1 < t.length && /[.!?\u2026"')\]]/.test(t[j + 1])) j++;
    const next = t.slice(j + 1).match(/^\s+(\S)/);
    if (c === ".") { const before = t.slice(start, i).match(/([A-Za-z.]+)$/); const wd = (before ? before[1] : "").toLowerCase().replace(/\.$/, "");
      if (ABBR.has(wd)) continue; if (/^[a-z]$/.test(wd)) continue;   // an initial such as J.
    }
    if (next && !/[A-Z0-9"'(\u2018\u201c]/.test(next[1])) continue;
    const s = t.slice(start, j + 1).trim(); if (s) out.push(s); start = j + 1;
  }
  const last = t.slice(start).trim(); if (last) out.push(last);
  return out;
}
export const words = (text) => (String(text).toLowerCase().match(/[a-z\u00c0-\u024f]+(?:['\u2019][a-z]+)*/gi) || []);
export const SYL = { any: 2, many: 2, very: 2, area: 3, idea: 3, being: 2, business: 2, create: 2, every: 2, people: 2, really: 3, science: 2, serious: 3, quiet: 2, poem: 2, trial: 2, patient: 2, doctor: 2, medicine: 3, cancer: 2, because: 2, during: 2, before: 2, after: 2, careful: 2, usually: 3, cause: 1, caused: 1, causes: 2, nurse: 1, phase: 1, dose: 1, doses: 2, change: 1, changes: 2, your: 1, our: 1, hour: 1, hours: 2, more: 1, some: 1, come: 1, there: 1, where: 1, here: 1, one: 1, once: 1, done: 1, gone: 1, ache: 1, these: 1, those: 1, whose: 1, prove: 1, move: 1, love: 1, give: 1, live: 1, have: 1, were: 1, side: 1, like: 1, time: 1, make: 1, take: 1, name: 1, same: 1, use: 1, used: 1, uses: 2, free: 1, three: 1, see: 1, agree: 2, idea_s: 3 };
// Counting syllables in English can only be approximate. This follows the usual vowel-group rules
// with the common exceptions handled above.
export function syllables(w) {
  const word = String(w).toLowerCase().replace(/[^a-z]/g, ""); if (!word) return 0;
  if (SYL[word] !== undefined) return SYL[word];
  if (word.length <= 3) return 1;
  let s = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = s.match(/[aeiouy]{1,2}/g) || [];
  let n = groups.length;
  // -tion, -sion, -tial, -cious and the like are one syllable, so they get no extra.
  const vv = s.replace(/[ts]i(on|ons|al|ally|ous|ent|ence)/g, "").replace(/ci(al|ous|ent|ency)/g, "");
  const extra = (vv.match(/ia|io|ua|uo|eo|iet|ius|eum|uity|oing|ying/g) || []).length; n += Math.min(extra, 2);
  if (/[^aeiou]e(ful|fully|ly|ment|ments|ness|less|some)$/.test(word)) n--;   // a silent e, as in careful
  if (/[^aeiou]ed$/.test(word) && !/[td]ed$/.test(word)) n = Math.max(1, n);
  return Math.max(1, n);
}
export const isLong = (w) => syllables(w) >= 3;
// Words that only look long because of an ending are not counted as hard, as Gunning Fog says.
export const fogHard = (w) => { const x = String(w).toLowerCase(); if (!isLong(x)) return false; if (/(?:es|ed|ing)$/.test(x) && syllables(x.replace(/(?:es|ed|ing)$/, "")) < 3) return false; return true; };

export function stats(text) {
  const sents = sentences(text), ws = words(text), nW = ws.length, nS = sents.length || 1;
  const syl = ws.reduce((a, w) => a + syllables(w), 0), letters = ws.reduce((a, w) => a + w.replace(/[^a-z]/gi, "").length, 0);
  const poly = ws.filter(isLong).length, hard = ws.filter(fogHard).length;
  const wps = nW / nS, spw = nW ? syl / nW : 0;
  const flesch = nW ? 206.835 - 1.015 * wps - 84.6 * spw : 0;
  const fk = nW ? 0.39 * wps + 11.8 * spw - 15.59 : 0;
  const fog = nW ? 0.4 * (wps + 100 * hard / nW) : 0;
  const smog = sents.length ? 1.0430 * Math.sqrt(poly * (30 / nS)) + 3.1291 : 0;
  const cl = nW ? 0.0588 * (letters / nW * 100) - 0.296 * (nS / nW * 100) - 15.8 : 0;
  const ari = nW ? 4.71 * (letters / nW) + 0.5 * wps - 21.43 : 0;
  const grades = [fk, fog, smog, cl, ari].map((g) => Math.max(0, g));
  return { sents, ws, nW, nS: sents.length, syl, letters, poly, hard, wps, spw, flesch, fk, fog, smog, cl, ari, grades, grade: grades.reduce((a, b) => a + b, 0) / grades.length, longWords: nW ? poly / nW : 0 };
}
export const ageFor = (grade) => Math.round(grade + 5);
export const band = (g) => g <= 6 ? ["Very easy", "ok"] : g <= 8 ? ["Easy enough", "ok"] : g <= 10 ? ["A little hard", "warn"] : g <= 13 ? ["Hard", "bad"] : ["Very hard", "bad"];

// Words common in clinical papers, with a plainer word to use instead.
export const JARGON = [["adverse event", "side effect or unwanted medical problem"], ["adverse reaction", "side effect"], ["administer", "give"], ["administered", "given"], ["adjunct", "added"], ["aetiology", "cause"], ["etiology", "cause"], ["ameliorate", "improve"], ["analgesic", "painkiller"], ["antipyretic", "fever medicine"], ["approximately", "about"], ["ascertain", "find out"], ["assess", "check"], ["asymptomatic", "with no symptoms"], ["benign", "not cancer"], ["bilateral", "on both sides"], ["cardiac", "heart"], ["cardiovascular", "heart and blood vessel"], ["cease", "stop"], ["cessation", "stopping"], ["commence", "start"], ["comorbidity", "another illness at the same time"], ["compliance", "following the instructions"], ["component", "part"], ["comprises", "is made up of"], ["concomitant", "taken at the same time"], ["consequently", "so"], ["contraindicated", "should not be used"], ["criteria", "rules"], ["cutaneous", "skin"], ["demonstrate", "show"], ["determine", "find out"], ["discontinue", "stop"], ["disseminate", "share"], ["dyspnoea", "shortness of breath"], ["dyspnea", "shortness of breath"], ["edema", "swelling"], ["oedema", "swelling"], ["efficacy", "how well it works"], ["eligible", "able to take part"], ["elucidate", "explain"], ["emesis", "being sick"], ["endeavour", "try"], ["enrol", "join"], ["enrolled", "joined"], ["erythema", "redness"], ["exacerbation", "flare-up"], ["facilitate", "help"], ["fatigue", "tiredness"], ["febrile", "with a fever"], ["gastric", "stomach"], ["haematology", "blood tests"], ["hematology", "blood tests"], ["hepatic", "liver"], ["hypertension", "high blood pressure"], ["hypotension", "low blood pressure"], ["in order to", "to"], ["indication", "what it is used for"], ["initiate", "start"], ["intervention", "treatment"], ["intramuscular", "into a muscle"], ["intravenous", "into a vein"], ["investigator", "study doctor"], ["lesion", "damaged area"], ["malaise", "feeling unwell"], ["malignant", "cancerous"], ["monitor", "watch"], ["myalgia", "muscle pain"], ["nausea", "feeling sick"], ["necessitate", "need"], ["neoplasm", "growth or tumour"], ["obtain", "get"], ["oral", "by mouth"], ["parenteral", "by injection or drip"], ["pathology", "disease"], ["per diem", "a day"], ["peripheral", "in the arms or legs"], ["pharmacokinetics", "how the body handles the drug"], ["physician", "doctor"], ["post-operative", "after the operation"], ["potential", "possible"], ["prevalence", "how common it is"], ["prior to", "before"], ["prophylaxis", "prevention"], ["pruritus", "itching"], ["pulmonary", "lung"], ["randomised", "put into a group by chance"], ["randomized", "put into a group by chance"], ["regimen", "treatment plan"], ["renal", "kidney"], ["sequelae", "later effects"], ["subcutaneous", "under the skin"], ["subsequently", "later"], ["sufficient", "enough"], ["symptomatic", "with symptoms"], ["terminate", "end"], ["therapeutic", "treatment"], ["therapy", "treatment"], ["thrombosis", "blood clot"], ["titrate", "adjust the dose"], ["toxicity", "harm from the drug"], ["utilise", "use"], ["utilize", "use"], ["vasodilation", "widening of blood vessels"], ["via", "through"], ["withdraw", "leave the study"], ["aforementioned", "the one above"], ["pursuant to", "under"], ["notwithstanding", "even so"], ["in the event that", "if"], ["at this point in time", "now"], ["a number of", "some"], ["with regard to", "about"], ["in conjunction with", "with"], ["in the vicinity of", "near"], ["is able to", "can"], ["has the ability to", "can"], ["provide assistance", "help"], ["make a decision", "decide"], ["take into consideration", "consider"], ["due to the fact that", "because"], ["in spite of the fact that", "although"], ["for the purpose of", "to"], ["it is important to note that", ""], ["please be advised that", ""]];
const JMAP = new Map(JARGON.map(([a, b]) => [a, b]));
export function findJargon(text) {
  const low = " " + String(text).toLowerCase().replace(/[\u2018\u2019]/g, "'") + " ", hits = new Map();
  for (const [term, plain] of JARGON) {
    const re = new RegExp(`(?<![a-z])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${/s$/.test(term) ? "" : "s?"}(?![a-z])`, "g");
    const n = (low.match(re) || []).length; if (n) hits.set(term, { term, plain, n });
  }
  // Drop a short term when a longer phrase containing it was also found.
  for (const k of [...hits.keys()]) for (const j of hits.keys()) if (j !== k && j.includes(k)) { hits.get(k).n -= hits.get(j).n; if (hits.get(k).n <= 0) hits.delete(k); }
  return [...hits.values()].sort((a, b) => b.n - a.n || a.term.localeCompare(b.term));
}
const BE = /\b(am|is|are|was|were|be|been|being|get|gets|got)\b/i, PART = /\b[a-z]+(?:ed|en|wn|ne|ung|ought|aught)\b/i;
export function passive(sent) {
  const toks = sent.split(/\s+/); for (let i = 0; i < toks.length; i++) { if (!BE.test(toks[i])) continue;
    for (let j = i + 1; j < Math.min(toks.length, i + 4); j++) { const t = toks[j].replace(/[^a-z]/gi, ""); if (!t) continue; if (/^(not|also|only|being|been|never|always|then|now|still|often|usually|already|generally|carefully|closely)$/i.test(t)) continue;
      if (PART.test(t) && !/^(need|needed|indeed|exceed|proceed|succeed|speed|agreed|freed|embed|seed|deed|breed|bed|red|bred|fled|shed|sled|wed|good|food|wood|blood|mood|hundred|sacred|kindred)$/i.test(t)) return true; break; } }
  return false;
}
// The parts a consent form is expected to cover, after 21 CFR 50.25 and ICH E6.
export const ELEMENTS = [
  { id: "research", name: "It is research", why: "Say plainly that this is research, not ordinary care.", any: [/\bresearch\b/, /\bresearch study\b/, /\bclinical (trial|study)\b/, /\bstudy\b/] },
  { id: "purpose", name: "Why the study is being done", why: "State the purpose in one sentence.", any: [/\bpurpose\b/, /\bwhy (we|this|the study)\b/, /\baim(s)? (of|is|are)\b/, /\bgoal(s)? (of|is|are)\b/, /\bwe want to (find|learn|know|test)\b/] },
  { id: "duration", name: "How long it lasts", why: "Give the expected time in the study.", any: [/\bhow long\b/, /\bduration\b/, /\b(for|about|up to|around|approximately)\s+\d+\s*(day|week|month|year)/, /\b\d+\s*(weeks|months|years)\b/] },
  { id: "procedures", name: "What will happen", why: "List the visits, tests and treatments.", any: [/\bprocedure/, /\bwhat (will|happens|we will)\b/, /\bvisit(s)?\b/, /\bblood (test|sample)/, /\bquestionnaire/, /\bexamination/] },
  { id: "experimental", name: "Which parts are experimental", why: "Say which parts are not standard care.", any: [/\bexperimental\b/, /\binvestigational\b/, /\bnot (yet )?approved\b/, /\bunder (test|investigation)\b/, /\bstill being (studied|tested)\b/] },
  { id: "risks", name: "Risks and discomforts", why: "Describe what could go wrong and how likely it is.", any: [/\brisk/, /\bside effect/, /\bdiscomfort/, /\bharm/, /\bunwanted effect/] },
  { id: "benefits", name: "Benefits", why: "Say what benefit there may be, and be honest when there may be none.", any: [/\bbenefit/, /\bmay help\b/, /\bno (direct )?benefit/, /\badvantage/] },
  { id: "alternatives", name: "Other choices", why: "Describe the other treatments available.", any: [/\balternative/, /\bother (treatment|option|choice)/, /\binstead of (taking part|this study)/, /\byou (do not|don't) have to (take part|join)/] },
  { id: "privacy", name: "Who sees your records", why: "Say who can look at the records and how they are kept.", any: [/\bconfidential/, /\bprivacy\b/, /\bpersonal (data|information)\b/, /\byour records\b/, /\banonym/, /\bdata protection\b/, /\bgdpr\b/] },
  { id: "compensation", name: "Payment and costs", why: "Say what is paid for, and what happens if someone is hurt.", any: [/\bcompensation\b/, /\breimburse/, /\bexpenses\b/, /\bno cost\b/, /\bfree of charge\b/, /\bpaid\b/, /\bif you are (injured|harmed)\b/, /\binsurance\b/] },
  { id: "contact", name: "Whom to contact", why: "Give a name or number for questions and for complaints.", any: [/\bcontact\b/, /\bif you have (any )?questions\b/, /\btelephone\b/, /\bphone\b/, /\bemail\b/, /\bcall\b/] },
  { id: "voluntary", name: "Taking part is your choice", why: "Say that joining is voluntary and leaving brings no penalty.", any: [/\bvoluntar/, /\byour (own )?choice\b/, /\byou (can|may) (stop|leave|withdraw)\b/, /\bfree to (stop|leave|withdraw)\b/, /\bwithout (penalty|losing)\b/, /\bat any time\b/] },
];
export const checkElements = (text) => { const t = " " + String(text).toLowerCase().replace(/\s+/g, " ") + " "; return ELEMENTS.map((e) => ({ ...e, found: e.any.some((re) => re.test(t)) })); };

export function sentenceRows(text, longAt = 25) {
  return sentences(text).map((s, i) => { const ws = words(s), st = stats(s);
    return { i, text: s, n: ws.length, grade: st.grade, long: ws.length > longAt, passive: passive(s), hardWords: ws.filter(fogHard) }; });
}
// A long document is split on blank lines or on lines that look like headings.
export function sections(text) {
  const parts = String(text).split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean), out = [];
  for (const p of parts) { const lines = p.split(/\n/), first = lines[0].trim();
    const heading = lines.length > 1 && first.length < 90 && (!/[.!?]$/.test(first) || (first.length < 60 && /\?$/.test(first)));   // many consent headings are questions
    out.push({ title: heading ? first : (first.length > 60 ? first.slice(0, 57) + "…" : first), body: heading ? lines.slice(1).join(" ") : p.replace(/\n/g, " ") }); }
  return out.filter((s) => words(s.body).length > 0);
}
export function review(text, opts = {}) {
  const longAt = opts.longAt ?? 25, st = stats(text), rows = sentenceRows(text, longAt);
  const el = checkElements(text), jar = findJargon(text);
  const passives = rows.filter((r) => r.passive).length, longs = rows.filter((r) => r.long).length;
  const secs = sections(text).map((s) => ({ ...s, st: stats(s.body) })).sort((a, b) => b.st.grade - a.st.grade);
  return { st, rows, el, jar, passives, longs, secs, missing: el.filter((e) => !e.found),
    passiveShare: rows.length ? passives / rows.length : 0, longShare: rows.length ? longs / rows.length : 0,
    jargonCount: jar.reduce((a, j) => a + j.n, 0) };
}
export function suggest(text) {   // a plainer version, as far as simple rules can go
  let out = String(text);
  const subs = [[/\bin order to\b/gi, "to"], [/\bprior to\b/gi, "before"], [/\bsubsequent to\b/gi, "after"], [/\bsubsequently\b/gi, "later"], [/\bdue to the fact that\b/gi, "because"], [/\bin the event that\b/gi, "if"], [/\bat this point in time\b/gi, "now"], [/\bfor the purpose of\b/gi, "to"], [/\bwith regard to\b/gi, "about"], [/\bin spite of the fact that\b/gi, "although"], [/\bin conjunction with\b/gi, "with"], [/\bis able to\b/gi, "can"], [/\bhas the ability to\b/gi, "can"], [/\bwill be required to\b/gi, "will"], [/\bapproximately\b/gi, "about"], [/\butili[sz]e\b/gi, "use"], [/\bcommence\b/gi, "start"], [/\bterminate\b/gi, "end"], [/\bdiscontinue\b/gi, "stop"], [/\bdemonstrates?\b/gi, "shows"], [/\bascertain\b/gi, "find out"], [/\bobtain(ed)?\b/gi, "taken"], [/\bsufficient\b/gi, "enough"], [/\bassist\b/gi, "help"], [/\bfacilitate\b/gi, "help"], [/\bphysician\b/gi, "doctor"], [/\binvestigator\b/gi, "study doctor"], [/\badverse events?\b/gi, "side effects"], [/\badverse reactions?\b/gi, "side effects"], [/\bhypertension\b/gi, "high blood pressure"], [/\bparticipate\b/gi, "take part"], [/\badminister(ed)?\b/gi, "given"], [/\bsubjects\b/gi, "people"], [/\beligible\b/gi, "able to take part"], [/\bit is important to note that\s*/gi, ""], [/\bplease be advised that\s*/gi, ""], [/\ba number of\b/gi, "some"]];
  for (const [re, to] of subs) out = out.replace(re, (m) => m[0] === m[0].toUpperCase() && to ? to[0].toUpperCase() + to.slice(1) : to);
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([.,;:])/g, "$1").trim();
  // Very long sentences are cut where a comma or semicolon already divides them.
  out = sentences(out).map((s) => words(s).length <= 28 ? s : splitLong(s)).join(" ");
  return out.replace(/\s{2,}/g, " ").trim();
}
function splitLong(s) {
  const parts = s.split(/(?:,\s+and\s+|;\s+and\s+|;\s+|,\s+which\s+|,\s+at which\s+|,\s+and will\s+)/i);
  if (parts.length < 2) return s;
  return parts.map((p, i) => { let t = p.trim().replace(/[,;]$/, ""); if (!t) return ""; if (i) t = t[0].toUpperCase() + t.slice(1); if (!/[.!?]$/.test(t)) t += "."; return t; }).filter(Boolean).join(" ");
}
