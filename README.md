# Paraphrase meaning check

For research scholars checking text rewritten by a paraphrasing tool. Paste the original paragraph and the paraphrase; the page shows two scores:

- **Meaning changed** (0% = same claims, 100% = unrelated; lower is better)
- **Wording changed** (share of the paraphrase's three-word sequences not taken from the original; higher means more rewritten), with the longest run copied word for word

It flags the edits that distort research claims: claim strength ("suggests" vs "shows" vs "proves"), association vs causation, reversed direction ("increased" vs "decreased"), changed statistics (p, n, β, CI, %; including < vs >), other numbers, dropped/added/moved citations ([12], (Rao et al., 2021)), replaced technical terms, negations, scope ("all" vs "some"), and dropped or added sentences. Long abstracts are scored sentence by sentence, so nothing is cut off.

Everything runs in the browser: the sentence model (`Xenova/all-MiniLM-L6-v2`, quantized) and Transformers.js 2.17.2 are shipped in this repo, so pasted text is never sent anywhere.

Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000 (opening `index.html` as a file does not work).

Both scores are estimates; read the flagged lines yourself. A paraphrase of someone else's work still needs its citation.
