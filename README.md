# Plain language and consent checker

Checks how hard a consent form, patient leaflet or plain-language summary is to read, and what to fix.

- **Reading level:** six standard measures (Flesch–Kincaid, Gunning Fog, SMOG, Coleman–Liau, automated readability and Flesch reading ease), with the reading age and how it compares with the grade you aim for.
- **Marked-up text:** long sentences, passive voice and jargon highlighted in your own wording, each mark switchable.
- **Words to swap:** about 120 clinical and regulatory terms with a plainer word that usually means the same.
- **Consent checklist:** the twelve parts a consent form is expected to cover, after 21 CFR 50.25 and ICH E6.
- **Hardest parts first:** every block of text scored on its own.
- **Rewrite pane:** the hardest paragraph beside a plainer draft you can edit, with the grade recalculated as you type.

Everything runs in the browser by default: no server, no key, no network access and no AI call, so draft text never leaves your machine.

There is one optional extra. If you deploy the [clinical-text-worker](https://github.com/nagendraanalytics/clinical-text-worker) and paste its address into the page, a "rewrite with a model" button appears, which sends the hardest paragraph to your own Cloudflare worker. It stays switched off until you fill in the address and tick a box.

## Checks

Syllable counts are compared with the CMU Pronouncing Dictionary and agree exactly on 98.7% of a 158-word sample, never off by more than one. Sentence splitting, word and letter counts and all six formulas are compared with an independent Python implementation built on the same dictionary, and the arithmetic is also checked against hand-worked counts.

## Limits

A guide, not a verdict. Readability formulas count syllables and sentence lengths; they cannot tell whether a reader understood anything, and a short sentence can still be unclear. The checklist looks for the words that usually carry each part, so it can be fooled either way. The plainer version is mechanical: it leaves sentences that need a subject and must be read line by line. English only. Test the wording with real readers and have your ethics committee review the form.

## Change it

    python3 build.py                 # joins src/ into index.html
    node --test "tests/*.mjs"        # runs the checks
    python3 tests/make_reference.py  # rebuilds the reference (needs the cmudict package)

GitHub Pages serves `index.html` from the main branch.
