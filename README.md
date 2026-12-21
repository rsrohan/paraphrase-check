# Research writing tools

Served at https://rsrohan.github.io/

- **/paraphraser/** – academic paraphraser. Runs Qwen 2.5 (3B or 1.5B) in the browser through WebLLM 0.2.89 and WebGPU; the model is downloaded from Hugging Face on first use and cached by the browser. Citations, statistics, numbers and user-locked terms are replaced with `{{n}}` placeholders before the model sees the text and restored afterwards. Every version is scored with the meaning check.
- **/paraphrase-check/** – paste an original and a paraphrase; shows meaning changed and wording changed, lists must-fix and review issues (claim strength, cause vs association, direction, statistics, numbers, citations, technical terms, negation, scope) and a word-level sentence comparison.
- **/shared/** – `check.js` (the rules, used by both pages), Transformers.js 2.17.2 and the `Xenova/all-MiniLM-L6-v2` sentence model, served from this repo so text never leaves the browser.

Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000/ (opening the HTML files directly does not work).

Both tools give estimates; read the results yourself. Paraphrased work from another author still needs its citation.
