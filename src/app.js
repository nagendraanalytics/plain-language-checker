const $ = (s, r = document) => r.querySelector(s), KEY = "plain-v1", X = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const SAMPLE = `Information for people being asked to join a research study

You are being invited to participate in a research study. Prior to making a decision, it is important for you to understand why the research is being conducted and what participation will involve, and we would ask that you take time to read the following information carefully and discuss it with others if you wish.

What is the purpose of the investigation?
The purpose of this investigation is to determine whether the investigational medicinal product, when administered in conjunction with standard therapy, demonstrates superior efficacy in comparison with standard therapy administered alone in subjects with moderate to severe disease, and to characterise its safety and tolerability profile over a treatment period of twelve months.

What will happen to me if I take part?
Subjects who are deemed eligible following completion of screening assessments will be randomised in a 1:1 ratio to receive either the investigational medicinal product or placebo, administered subcutaneously once weekly, and will be required to attend the investigational site approximately every four weeks for the duration of the treatment period, at which visits haematology and biochemistry samples will be obtained, vital signs will be recorded, and adverse events will be monitored by the investigator.

What are the possible disadvantages?
As with any therapeutic intervention, the administration of the investigational medicinal product may be associated with adverse reactions. Commonly reported adverse events include injection site erythema, fatigue, nausea and headache. Serious adverse reactions have been reported infrequently.

Expenses and payments
Reasonable travel expenses will be reimbursed upon submission of receipts.`;
const BASE = () => ({ text: SAMPLE, target: "8", longAt: "25", show: { lg: true, pv: true, jg: true }, rewrite: "", worker: "", agreed: false, model: "claude-sonnet-5-6" });
const clean = (o) => { const s = BASE(); if (typeof o.text === "string") s.text = o.text.slice(0, 400000); for (const k of ["target", "longAt"]) if (typeof o[k] === "string") s[k] = o[k].slice(0, 6); if (typeof o.rewrite === "string") s.rewrite = o.rewrite.slice(0, 20000); if (o.show && typeof o.show === "object") for (const k of ["lg", "pv", "jg"]) s.show[k] = o.show[k] !== false;
  if (typeof o.worker === "string") s.worker = o.worker.slice(0, 300); s.agreed = o.agreed === true; if (["claude-haiku-5-5", "claude-sonnet-5-6", "claude-opus-5-6"].includes(o.model)) s.model = o.model; return s; };
let S; try { S = clean(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { S = BASE(); }
const num = (t) => /^\s*\d+\.?\d*\s*$/.test(t) ? Number(t) : NaN, save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window */ } };
const n0 = (v) => Math.round(v).toLocaleString("en-US"), n1 = (v) => (Math.round(v * 10) / 10).toFixed(1), pc = (v) => v > 0 && v < 0.01 ? "under 1%" : `${Math.round(v * 100)}%`;
let view = null, timer = 0, tab = "marked";

function page() {
  $("#main").innerHTML = `<h1>Plain language and consent checker</h1>
  <div class="hero"><p class="grade" id="g"></p><div><p class="lede" id="lede"></p><div class="chips" id="chips"></div></div></div>
  <section><h2>Your text</h2><p class="soft">Paste a consent form, leaflet or plain-language summary. It stays in your browser.</p>
  <textarea id="text" spellcheck="false" aria-label="The text to check">${X(S.text)}</textarea>
  <div class="row"><button class="btn" data-a="clear">Clear</button><button class="btn" data-a="sample">Put the example back</button><button class="btn" data-a="open">Open a text file</button><input type="file" id="file" accept=".txt,.md,text/plain" hidden><span class="soft sm" id="count"></span></div>
  <div class="set" style="max-width:420px"><label><b>Reading level to aim for</b><small>Most ethics committees ask for grade 6 to 8</small><select data-k="target" id="i-target">${[6, 7, 8, 9, 10, 12].map((v) => `<option value="${v}" ${S.target === String(v) ? "selected" : ""}>Grade ${v} (age ${v + 5})</option>`).join("")}</select></label><label><b>A sentence is long at</b><small></small><input type="text" inputmode="numeric" data-k="longAt" id="i-longAt" value="${X(S.longAt)}" autocomplete="off"></label></div><p class="err" id="err" role="alert"></p></section>
  <section><h2>What to fix</h2><p class="soft">Switch the marks on and off, or look at the sentences one by one.</p>
  <div class="row"><button class="btn" data-t="marked" aria-pressed="${tab === "marked"}">Marked-up text</button><button class="btn" data-t="rows" aria-pressed="${tab === "rows"}">Sentence by sentence</button>
  <span style="flex:1"></span><button class="btn" data-m="lg" aria-pressed="${S.show.lg}">Long sentences</button><button class="btn" data-m="pv" aria-pressed="${S.show.pv}">Passive voice</button><button class="btn" data-m="jg" aria-pressed="${S.show.jg}">Jargon</button></div>
  <div id="marked"></div></section>
  <section><h2>The scores</h2><p class="soft">Six standard measures. They disagree a little, which is why the headline uses the average.</p><div class="tw" id="scores"></div><div class="bars" id="bars"></div></section>
  <section><h2>Words to swap</h2><p class="soft">Found in your text, with a plainer word that usually means the same.</p><div class="tw" id="jargon"></div></section>
  <section><h2>Does it cover what consent needs</h2><p class="soft">Checked by looking for the words that usually carry each part, after 21 CFR 50.25 and ICH E6. Finding the words is not the same as saying it well.</p><div class="list" id="elements"></div></section>
  <section><h2>Hardest parts first</h2><p class="soft">Each block of text, sorted by how hard it is.</p><div class="tw" id="secs"></div></section>
  <section><h2>Try a rewrite</h2><p class="soft">The plainer version swaps the words it can. Edit it and watch the grade change.</p>
  <div class="duo"><div><h3 style="margin-top:0">Hardest paragraph</h3><div class="doc" id="orig"></div></div><div><h3 style="margin-top:0">Your rewrite</h3><textarea id="rewrite" spellcheck="false" aria-label="Your rewrite">${X(S.rewrite)}</textarea><p id="rscore" class="sm"></p></div></div>
  <div class="row"><button class="btn" data-a="auto">Fill in the plainer version</button><button class="btn" data-a="copyr">Copy the rewrite</button></div>
  <div class="ai"><b>Rewrite with a model (optional)</b>
  <p class="sm soft" style="margin-top:4px">Off unless you set this up. Everything else works without it and sends nothing anywhere. When you press the button here, the hardest paragraph is sent to your own Cloudflare worker, which calls the Anthropic API with your key.</p>
  <div class="set" style="margin-top:10px"><label><b>Worker address</b><small>Such as https://clinical-text-worker.your-name.workers.dev</small><input type="text" data-f="worker" id="i-worker" value="${X(S.worker)}" autocomplete="off" spellcheck="false"></label><label><b>Model</b><small>Dearer models write better</small><select data-f="model" id="i-model">${[["claude-haiku-5-5", "Haiku, cheapest"], ["claude-sonnet-5-6", "Sonnet, balanced"], ["claude-opus-5-6", "Opus, best"]].map(([v, n]) => `<option value="${v}" ${S.model === v ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="agreed" style="width:18px;height:18px;min-height:0" ${S.agreed ? "checked" : ""}>I understand the text leaves this page, and it is not confidential</label>
  <div class="row"><button class="btn" data-a="ai" ${S.worker.trim() && S.agreed ? "" : "disabled"}>Rewrite the hardest paragraph</button><span id="aisaid" class="soft sm" role="status"></span></div></div>
  <p class="note">The plainer version only swaps words it knows and cuts long sentences where a comma already divides them. That often leaves a sentence without its subject, or a fact in the wrong place. Read every line and fix it before using any of it.</p></section>
  <div class="row"><button class="btn" data-a="copy">Copy the report</button><button class="lk" data-a="reset">Start again with the example</button><span id="said" role="status" class="soft"></span></div>`;
  run();
}
function run() {
  save(); const longAt = Math.max(5, Math.min(100, Math.round(num(S.longAt)) || 25)), target = +S.target;
  $("#err").textContent = /^\s*\d+\s*$/.test(S.longAt) && num(S.longAt) >= 5 && num(S.longAt) <= 100 ? "" : "A sentence counts as long somewhere between 5 and 100 words. Using 25.";
  const r = review(S.text, { longAt }); view = { r, longAt, target };
  const st = r.st, g = st.grade, [bandName, bandKind] = band(g);
  $("#count").textContent = `${n0(st.nW)} words, ${n0(st.nS)} sentences`;
  if (!st.nW) { $("#g").innerHTML = `<span>Reading grade</span>—`; $("#lede").textContent = "Paste some text above to check it."; $("#chips").innerHTML = ""; for (const k of ["marked", "scores", "bars", "jargon", "elements", "secs", "orig", "rscore"]) $(`#${k}`).innerHTML = ""; return; }
  $("#g").innerHTML = `<span>Reading grade</span>${n1(g)}`;
  const over = g - target;
  $("#lede").textContent = `${bandName}. A reader would need about ${ageFor(g)} years of age to follow this comfortably. ${over > 0.5 ? `That is ${n1(over)} grades above your target of ${target}.` : over < -0.5 ? `That is ${n1(-over)} grades below your target of ${target}, which is good.` : `That is about your target of ${target}.`}`;
  $("#chips").innerHTML = `<span class="chip ${bandKind}">Grade ${n1(g)}</span><span class="chip ${r.longShare > 0.25 ? "warn" : "ok"}">${n0(r.longs)} long sentence${r.longs === 1 ? "" : "s"}</span><span class="chip ${r.passiveShare > 0.2 ? "warn" : "ok"}">${pc(r.passiveShare)} passive</span><span class="chip ${r.jargonCount > 10 ? "warn" : "ok"}">${n0(r.jargonCount)} jargon word${r.jargonCount === 1 ? "" : "s"}</span><span class="chip ${r.missing.length ? "bad" : "ok"}">${r.missing.length ? `${r.missing.length} consent part${r.missing.length === 1 ? "" : "s"} missing` : "All consent parts found"}</span>`;
  marked(); scores(); jargon(); elements(); secs(); rewrite();
}
function marked() {
  const { r, longAt } = view;
  if (tab === "rows") {
    $("#marked").innerHTML = `<div class="tw"><table><thead><tr><th>#</th><th>Words</th><th>Grade</th><th class="l">Flags</th><th class="l w">Sentence</th></tr></thead><tbody>${r.rows.map((q) => `<tr><td>${q.i + 1}</td><td${q.long ? ' style="color:var(--bad);font-weight:600"' : ""}>${q.n}</td><td>${n1(q.grade)}</td><td class="l">${[q.long ? "long" : "", q.passive ? "passive" : "", q.hardWords.length > 2 ? `${q.hardWords.length} long words` : ""].filter(Boolean).join(", ") || "—"}</td><td class="l w">${X(q.text)}</td></tr>`).join("")}</tbody></table></div>`;
    return;
  }
  const jmap = new Map(r.jar.map((j) => [j.term, j.plain]));
  const terms = [...jmap.keys()].sort((a, b) => b.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const jre = terms.length ? new RegExp(`(?<![a-z])(${terms.join("|")})s?(?![a-z])`, "gi") : null;
  const html = sentences(S.text).length ? S.text.split(/(\n)/).map((chunk) => {
    if (chunk === "\n") return "\n";
    return sentences(chunk).length ? markChunk(chunk, jre, jmap, longAt) : X(chunk);
  }).join("") : X(S.text);
  $("#marked").innerHTML = `<div class="doc" id="docview">${html}</div><div class="key">${S.show.lg ? '<span style="--c:var(--hl)">Long sentence</span>' : ""}${S.show.pv ? '<span style="--c:var(--hl3)">Passive voice</span>' : ""}${S.show.jg ? '<span style="--c:var(--hl2)">Jargon, hover for a plainer word</span>' : ""}</div>`;
}
function markChunk(chunk, jre, jmap, longAt) {
  const sents = sentences(chunk); let out = "", rest = chunk;
  for (const s of sents) {
    const at = rest.indexOf(s); if (at < 0) continue;
    out += X(rest.slice(0, at)); rest = rest.slice(at + s.length);
    const n = words(s).length, long = S.show.lg && n > longAt, pv = S.show.pv && passive(s);
    let inner = X(s);
    if (S.show.jg && jre) inner = inner.replace(jre, (m) => `<span class="jg" title="${X(jmap.get(m.toLowerCase().replace(/s$/, "")) || jmap.get(m.toLowerCase()) || "")}">${m}</span>`);
    out += long || pv ? `<span class="${long ? "lg" : ""} ${pv ? "pv" : ""}">${inner}</span>` : inner;
  }
  return out + X(rest);
}
function scores() {
  const { r, target } = view, st = r.st;
  const rows = [["Flesch–Kincaid grade", st.fk, "grade"], ["Gunning Fog", st.fog, "grade"], ["SMOG", st.smog, "grade"], ["Coleman–Liau", st.cl, "grade"], ["Automated readability", st.ari, "grade"], ["Flesch reading ease", st.flesch, "ease"]];
  $("#scores").innerHTML = `<table><thead><tr><th class="l">Measure</th><th>Score</th><th class="l">What it means</th></tr></thead><tbody>${rows.map(([n, v, kind]) => `<tr><td class="l">${n}</td><td>${n1(Math.max(kind === "grade" ? 0 : -100, v))}</td><td class="l">${kind === "grade" ? `${band(Math.max(0, v))[0].toLowerCase()}, about age ${ageFor(Math.max(0, v))}` : v >= 70 ? "easy" : v >= 60 ? "plain" : v >= 50 ? "fairly hard" : v >= 30 ? "hard" : "very hard"}</td></tr>`).join("")}<tr style="font-weight:600"><td class="l">Average grade</td><td>${n1(st.grade)}</td><td class="l">your target is ${target}</td></tr></tbody></table>`;
  const bar = (name, val, cap, good) => { const f = Math.min(1, val / cap); return `<div class="bar"><span>${name}</span><div><i class="${val <= good ? "ok" : val <= good * 2 ? "" : "bad"}" style="width:${(f * 100).toFixed(1)}%"></i></div><span>${typeof val === "number" && val < 1 ? pc(val) : n1(val)}</span></div>`; };
  $("#bars").innerHTML = bar("Words a sentence", st.wps, 40, 18) + bar("Long words", st.longWords, 0.4, 0.12) + bar("Passive sentences", r.passiveShare, 1, 0.15) + bar("Long sentences", r.longShare, 1, 0.15);
}
function jargon() {
  const { r } = view;
  if (!r.jar.length) return $("#jargon").innerHTML = `<p style="margin-top:14px">No words from the list were found. That is a good sign, though the list cannot know your own field's terms.</p>`;
  $("#jargon").innerHTML = `<table><thead><tr><th class="l">In your text</th><th>Times</th><th class="l">Try instead</th></tr></thead><tbody>${r.jar.map((j) => `<tr><td class="l">${X(j.term)}</td><td>${j.n}</td><td class="l">${j.plain ? X(j.plain) : "<span class='soft'>just delete it</span>"}</td></tr>`).join("")}</tbody></table>`;
}
function elements() {
  const { r } = view;
  $("#elements").innerHTML = r.el.map((e) => `<div class="item ${e.found ? "yes" : "no"}"><i>${e.found ? "✓" : "✕"}</i><div><b>${X(e.name)}</b><p>${e.found ? "Words for this were found." : X(e.why)}</p></div></div>`).join("");
}
function secs() {
  const { r, target } = view;
  if (r.secs.length < 2) return $("#secs").innerHTML = `<p style="margin-top:14px">Leave a blank line between sections and each one will be scored on its own.</p>`;
  $("#secs").innerHTML = `<table><thead><tr><th class="l w">Section</th><th>Words</th><th>Grade</th><th>Words a sentence</th><th class="l">How it reads</th></tr></thead><tbody>${r.secs.slice(0, 20).map((s) => `<tr><td class="l w">${X(s.title)}</td><td>${n0(s.st.nW)}</td><td style="color:${s.st.grade > target + 2 ? "var(--bad)" : s.st.grade > target ? "var(--warn)" : "var(--ok)"};font-weight:600">${n1(s.st.grade)}</td><td>${n1(s.st.wps)}</td><td class="l">${band(s.st.grade)[0]}</td></tr>`).join("")}</tbody></table>`;
}
function rewrite() {
  const { r } = view, worst = r.secs[0];
  if (!worst) { $("#orig").textContent = ""; return; }
  view.worst = worst; $("#orig").textContent = worst.body;
  const t = S.rewrite.trim();
  if (!t) { $("#rscore").textContent = "Press the button below, or write your own."; return; }
  const a = stats(worst.body), b = stats(t), d = a.grade - b.grade;
  $("#rscore").innerHTML = `<b>Grade ${n1(b.grade)}</b> against ${n1(a.grade)} before. ${d > 0.3 ? `<span style="color:var(--ok)">${n1(d)} grades easier.</span>` : d < -0.3 ? `<span style="color:var(--bad)">${n1(-d)} grades harder.</span>` : "About the same."} ${n0(b.nW)} words, ${n1(b.wps)} a sentence.`;
}
function report() {
  const { r, target } = view, st = r.st;
  return ["Plain language check (proof of concept, a guide only)",
    `${n0(st.nW)} words, ${n0(st.nS)} sentences, ${n1(st.wps)} words a sentence.`,
    `Average reading grade ${n1(st.grade)} (about age ${ageFor(st.grade)}); target grade ${target}.`,
    `Flesch–Kincaid ${n1(st.fk)}, Gunning Fog ${n1(st.fog)}, SMOG ${n1(st.smog)}, Coleman–Liau ${n1(st.cl)}, automated readability ${n1(st.ari)}, Flesch reading ease ${n1(st.flesch)}.`,
    `${n0(r.longs)} long sentences, ${pc(r.passiveShare)} passive, ${n0(r.jargonCount)} jargon words.`,
    r.missing.length ? `Consent parts not found: ${r.missing.map((m) => m.name).join("; ")}.` : "All 12 consent parts were found.",
    "", "Words to swap", ...r.jar.slice(0, 20).map((j) => `- ${j.term} (${j.n}) → ${j.plain || "delete"}`),
    "", "Hardest sections", ...r.secs.slice(0, 6).map((s) => `- grade ${n1(s.st.grade)}: ${s.title}`)].join("\n");
}
const M = $("#main"), soon = (ms = 260) => { clearTimeout(timer); timer = setTimeout(run, ms); };
const aiReady = () => { const on = S.worker.trim() && S.agreed; document.querySelectorAll("[data-a=ai]").forEach((b) => { b.disabled = !on; }); };
async function askModel() {
  if (!S.worker.trim() || !S.agreed || !view?.worst) return;
  const url = S.worker.trim().replace(/\/+$/, ""), text = view.worst.body;
  $("#aisaid").textContent = "Asking the model\u2026"; aiReady(); document.querySelectorAll("[data-a=ai]").forEach((b) => { b.disabled = true; });
  const stop = new AbortController(), t2 = setTimeout(() => stop.abort(), 60000);
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "plain", text, model: S.model }), signal: stop.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.text) { $("#aisaid").textContent = data.error || `The worker answered with ${res.status}.`; return; }
    S.rewrite = data.text; $("#rewrite").value = data.text; save(); rewrite();
    $("#aisaid").textContent = `Done${data.usage ? ` \u00b7 ${data.usage.input_tokens + data.usage.output_tokens} tokens` : ""}. Check every fact before you use it.`;
  } catch { $("#aisaid").textContent = stop.signal.aborted ? "The worker took too long." : "Could not reach the worker. Check the address."; }
  finally { clearTimeout(t2); aiReady(); }
}
M.addEventListener("input", (ev) => { const t = ev.target;
  if (t.dataset.f) { S[t.dataset.f] = t.value; save(); aiReady(); return; }
  if (t.id === "text") { S.text = t.value; soon(); } else if (t.id === "rewrite") { S.rewrite = t.value; save(); clearTimeout(timer); timer = setTimeout(rewrite, 200); } else if (t.dataset.k) { S[t.dataset.k] = t.value; soon(); } });
M.addEventListener("change", (ev) => { const t = ev.target;
  if (t.id === "agreed") { S.agreed = t.checked; save(); aiReady(); return; }
  if (t.dataset.f) { S[t.dataset.f] = t.value; save(); return; }
  if (t.dataset.k === "target") { S.target = t.value; soon(40); }
  if (t.id === "file") { const f = t.files[0]; if (!f) return; if (f.size > 400000) { $("#err").textContent = "That file is too big. It should be under 400 KB."; return; } f.text().then((x) => { S.text = x; S.rewrite = ""; page(); }); } });
M.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.t) { tab = b.dataset.t; page(); return; }
  if (b.dataset.m) { S.show[b.dataset.m] = !S.show[b.dataset.m]; page(); return; }
  const a = b.dataset.a;
  if (a === "clear") { S.text = ""; S.rewrite = ""; page(); }
  if (a === "sample") { S.text = SAMPLE; S.rewrite = ""; page(); }
  if (a === "open") $("#file").click();
  if (a === "ai") askModel();
  if (a === "auto") { if (!view?.worst) return; S.rewrite = suggest(view.worst.body); $("#rewrite").value = S.rewrite; save(); rewrite(); }
  if (a === "reset") { S = BASE(); page(); scrollTo(0, 0); }
  if (a === "copy" || a === "copyr") { const txt = a === "copy" ? (view ? report() : "") : S.rewrite;
    if (!txt) { $("#said").textContent = "Nothing to copy yet."; return; }
    navigator.clipboard.writeText(txt).then(() => { $("#said").textContent = "Copied."; }, () => { $("#said").textContent = "Your browser blocked copying."; }); } });
page();
