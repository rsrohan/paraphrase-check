# Paraphrase meaning check

Paste an original paragraph and its paraphrase; the page estimates how much the meaning changed (0% = same meaning, 100% = unrelated) and flags changed numbers, added/removed negations, "must" vs "should/may", "always" vs "usually", missing terms, and dropped or added sentences.

Everything runs in the browser: the sentence model (`Xenova/all-MiniLM-L6-v2`, quantized) and Transformers.js 2.17.2 are shipped in this repo, so pasted text is never sent anywhere.

Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000 (opening `index.html` as a file does not work).

The score is an estimate; have a person review anything that goes to patients or clinicians.
