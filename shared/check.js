// Shared rules for the paraphrase meaning check, used by /paraphrase-check/ and /paraphraser/.
// The sentence model (all-MiniLM-L6-v2) and Transformers.js are served from this folder, so text never leaves the browser.

// ---------- text helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short = (s, n = 110) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const DOT = '\u2024';
const splitS = t => t.replace(/\s+/g,' ').trim()
  .replace(/\b(et al|e\.g|i\.e|vs|cf|fig|figs|eq|approx|ca|dr|prof|no|vol|pp|resp|etc)\./gi, m => m.slice(0,-1)+DOT)
  .split(/(?<=[.!?])\s+(?=["'“(\[]?[A-Z0-9])|\s*[\n•]\s*/)
  .map(s => s.split(DOT).join('.').trim()).filter(s => /[a-z0-9]/i.test(s) && s.length > 2);
const words = t => (t.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || []);
const wc = t => words(t).length;

const NUMW = {zero:0,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000,twice:2,dozen:12};
const numRe = new RegExp('\\d+(?:[.,:/]\\d+)*|\\b(?:' + Object.keys(NUMW).join('|') + ')\\b','gi');
const nums = t => (t.match(numRe) || []).map(x => { const k = x.toLowerCase(); return k in NUMW ? String(NUMW[k]) : x.replace(/,(?=\d{3}\b)/g,''); });
const statRe = /(?<![A-Za-z])(p|n|r|t|f|z|d|or|rr|hr|sd|se|df|β|beta|χ2|chi2|r2|r²)\s*(?:\(\s*\d+(?:\s*,\s*\d+)?\s*\))?\s*(<=|>=|[<>=≤≥])\s*[-−–]?\d*\.?\d+|\b\d+%\s*ci\s*[:=]?\s*[\[(]?\s*[-−–]?\d*\.?\d+\s*(?:[-–,]|to)\s*[-−–]?\d*\.?\d+[\])]?/gi;
const normStat = s => s.toLowerCase().replace(/\s+/g,'').replace(/[−–]/g,'-').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/^beta/,'β').replace(/[\[\]()]/g,'').replace(/to/,'-');
const stats = t => (t.match(statRe) || []).map(normStat);
const NOTNAME = /^(in|on|by|since|during|until|after|before|from|however|moreover|furthermore|also|and|the|of|between|through|than|year|years)$/i;
const citeRe = /\b([A-Z][A-Za-z'’-]+)(?:\s+et\s+al\.?|\s+(?:and|&)\s+[A-Z][A-Za-z'’-]+)?(?:,\s*|\s+\()((?:19|20)\d{2}[a-z]?)\b|\[(\d+(?:\s*[,–-]\s*\d+)*)\]/g;
function cites(t){
  const keys = new Set();
  for (const m of t.matchAll(citeRe)) {
    if (m[3]) { for (const part of m[3].split(/\s*,\s*/)) { const r = part.split(/\s*[–-]\s*/).map(Number); if (r.length === 2 && r[1] > r[0] && r[1]-r[0] < 50) for (let k=r[0]; k<=r[1]; k++) keys.add('['+k+']'); else keys.add('['+r[0]+']'); } }
    else if (!NOTNAME.test(m[1])) keys.add(m[1] + ' ' + m[2]);
  }
  return keys;
}
const stripRefs = t => t.replace(statRe,' ').replace(citeRe,' ');
const HEDGE = [
  ['strong',    /\b(prove[sn]?|proved|proof|demonstrat\w*|establish\w*|confirm\w*|conclusive\w*|clearly|definitely|certainly|undoubtedly|always|must|show(s|ed|n)?)\b/i],
  ['moderate',  /\b(indicat\w*|reveal\w*|support\w*|find|finds|found|observed|evidence)\b/i],
  ['tentative', /\b(suggest\w*|may|might|could|possibl\w*|potential\w*|likely|appear\w*|seem\w*|perhaps|tend\w*|speculat\w*|hypothes\w*)\b/i]
];
const LEVEL = {strong:3, moderate:2, tentative:1};
// "trials are needed to confirm" states a purpose, not a claim
const purpose = t => t.replace(/\bto\s+(confirm|establish|demonstrate|show|prove|verify|determine)\w*/gi, ' ');
const hedge = t => { t = purpose(t); for (const [l, re] of HEDGE) { const m = t.match(re); if (m) return [l, m[0]]; } return [null, null]; };
const CAUSE = [
  ['causal',      /\b(caus\w*|leads? to|led to|leading to|results? in|resulted in|due to|because|drives?|drove|produc\w*|induc\w*|trigger\w*|effect of|impact of|attributable to|contribut\w*|controls?)\b/i],
  ['association', /\b(associat\w*|correlat\w*|linked|link between|related to|relationship|co-occur\w*|predict\w*)\b/i]
];
const cause = t => { const c = t.match(CAUSE[0][1]), a = t.match(CAUSE[1][1]); return c && a ? ['both', c[0] + ' / ' + a[0]] : c ? ['causal', c[0]] : a ? ['association', a[0]] : [null, null]; };
const DIRRE = /\b(increas\w*|ris(e|es|ing)|rose|higher|greater|more|elevat\w*|improv\w*|gain\w*|grew|grow\w*|exceed\w*|above|raise[sd]?|boost\w*|decreas\w*|declin\w*|drop\w*|fell|fall\w*|lower\w*|less|fewer|reduc\w*|worsen\w*|loss|below|diminish\w*|shrank|shrink\w*)\b/gi;
const UP = /^(increas|ris|rose|higher|greater|more|elevat|improv|gain|grew|grow|exceed|above|raise|boost)/i;
const dirw = t => t.match(DIRRE) || [];
const dirs = t => dirw(t).map(w => UP.test(w) ? '+' : '−');
const NEG = /\b(not|no|never|none|nor|neither|nothing|nobody|without|cannot|lack\w*|absence|absent|fail(s|ed)? to|can't|won't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|shouldn't|hasn't|haven't|unnecessary|insignificant|non-significant|nonsignificant)\b/gi;
const negw = t => t.match(NEG) || [];
const QUANT = [
  ['all',  /\b(always|every|all|each|entire|whole|universal\w*|without exception)\b/i],
  ['some', /\b(sometimes|some|often|usually|most|many|few|occasionally|rarely|generally|typically|in most cases|a subset|certain)\b/i]
];
const quant = t => { for (const [l, re] of QUANT) { const m = t.match(re); if (m) return [l, m[0]]; } return [null, null]; };
const STOP = new Set('a an the of in on at to for from by with and or but as is are was were be been being this that these those it its their there which who whom whose than then into over under between among after before during while about such not no can may might could would should will also more most less other some any each both all per via within without we our they them he she his her has have had do does did if so very how what when where why one two three although though whereas yet because since thus hence further still however therefore moreover furthermore'.split(' '));
const COMMON = /^(significant\w*|participants?|associat\w*|approximately|respectively|statistically|different|difference|including|increase\w*|decrease\w*|compared|comparison|results?|findings?|population|individuals?|subsequently|previously|particularly|considerably|substantial\w*|important\w*|following)$/i;
const isTech = w => (w.length >= 8 && !COMMON.test(w)) || /[0-9]/.test(w) || /\w-\w/.test(w);
function techTerms(t){
  const out = new Map();
  for (const chunk of stripRefs(t).split(/[.,;:()\[\]!?"“”]+/)) {
    let run = [];
    const flush = () => { if (run.length >= 2 && run.some(isTech)) out.set(run.join(' ').toLowerCase(), run.slice()); run = []; };
    for (const w of (chunk.match(/[A-Za-z][A-Za-z0-9'’-]*/g) || [])) { if (STOP.has(w.toLowerCase()) || /ly$/i.test(w)) flush(); else { run.push(w); if (run.length >= 4) flush(); } }
    flush();
    for (const w of (chunk.match(/\b[A-Z]{2,}[0-9]*s?\b/g) || [])) if (!/^(CI|SD|SE|OR|HR|RR|DF)$/.test(w)) out.set(w.toLowerCase(), [w]);
  }
  return out;
}

// word-level diff (LCS on normalised tokens)
function diff(s, t){
  const x = s.split(/\s+/).filter(Boolean), y = t.split(/\s+/).filter(Boolean);
  const norm = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'') || w, nx = x.map(norm), ny = y.map(norm);
  const L = Array.from({length: x.length + 1}, () => new Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = nx[i] && nx[i] === ny[j] ? L[i+1][j+1] + 1 : Math.max(L[i+1][j], L[i][j+1]);
  const keepX = new Set(), keepY = new Set();
  for (let i = 0, j = 0; i < x.length && j < y.length;) { if (nx[i] && nx[i] === ny[j]) { keepX.add(i++); keepY.add(j++); } else if (L[i+1][j] >= L[i][j+1]) i++; else j++; }
  const paint = (arr, keep, tag) => arr.map((w,i) => keep.has(i) ? esc(w) : `<${tag}>${esc(w)}</${tag}>`).join(' ').replace(new RegExp(`</${tag}> <${tag}>`,'g'),' ');
  return [paint(x, keepX, 'del'), paint(y, keepY, 'ins')];
}

const drift = c => Math.min(1, Math.max(0, (0.93 - c) / 0.58));
const cos = (x,y) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]*y[i]; return s; };
const mband = p => p <= 10 ? 'ok' : p <= 25 ? 'warn' : 'bad';
function wording(ta, tb){
  const wa = words(ta), wb = words(tb);
  const tri = w => w.slice(0, Math.max(0, w.length-2)).map((x,i) => x+' '+w[i+1]+' '+w[i+2]);
  const ta3 = new Set(tri(wa)), tb3 = tri(wb);
  const changed = tb3.length ? 1 - tb3.filter(x => ta3.has(x)).length / tb3.length : 1;
  let best = 0, prev = new Array(wb.length+1).fill(0);
  for (let i = 1; i <= wa.length; i++) { const cur = new Array(wb.length+1).fill(0); for (let j = 1; j <= wb.length; j++) if (wa[i-1] === wb[j-1]) { cur[j] = prev[j-1] + 1; if (cur[j] > best) best = cur[j]; } prev = cur; }
  return { pct: Math.round(100*changed), run: best };
}
const today = () => { const d = new Date(); return `${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}/${d.getFullYear()}`; };

// ---------- model ----------
let extract = null, loading = null;
// Loads once; every caller shares the same promise (two parallel loads can stall the ONNX runtime).
export function loadEmbedder(onProgress){
  return loading ||= load(onProgress).catch(e => { loading = null; throw e; });
}
async function load(onProgress){
  const T = await import('./lib/transformers.min.js');
  const env = T.env, base = new URL('./', import.meta.url).href;
  env.allowRemoteModels = false; env.allowLocalModels = true;
  env.localModelPath = base + 'models/';
  env.useBrowserCache = false;
  env.backends.onnx.wasm.wasmPaths = base + 'lib/';
  env.backends.onnx.wasm.numThreads = 1;
  const seen = {};
  extract = await T.pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { quantized: true, progress_callback: e => {
    if (e.status === 'progress' && e.total && onProgress) { seen[e.file] = [e.loaded, e.total]; const v = Object.values(seen); onProgress(v.reduce((a,x) => a+x[0], 0), v.reduce((a,x) => a+x[1], 0)); }
  }});
}
async function embed(list){ const out = []; for (let i = 0; i < list.length; i += 16) { const o = await extract(list.slice(i, i+16), { pooling: 'mean', normalize: true }); out.push(...o.tolist()); } return out; }
function centroid(vs, ss){ const d = vs[0].length, c = new Array(d).fill(0); vs.forEach((v,i) => { const w = Math.max(3, wc(ss[i])); for (let k = 0; k < d; k++) c[k] += w*v[k]; }); const n = Math.hypot(...c) || 1; return c.map(x => x/n); }

// ---------- comparison ----------
// Returns { base, issues, w, pSim, ab, ba, sa, sb }; issues carry { id, kind, from, to, pts, minor, row, note }.
export async function analyze(ta, tb){
    const sa = splitS(ta), sb = splitS(tb);
    // match each sentence against whole sentences, their ';' clauses and neighbouring pairs,
    // so a paraphrase that merges or splits sentences still lines up with the original
    const clauses = t => t.split(/;\s+/).map(x => x.trim()).filter(x => wc(x) >= 4);
    const candsOf = ss => { const c = ss.map((t, j) => ({ text: t, srcs: [j] })); ss.forEach((t, j) => { const cl = clauses(t); if (cl.length > 1) cl.forEach(x => c.push({ text: x, srcs: [j] })); if (j + 1 < ss.length) c.push({ text: t + ' ' + ss[j+1], srcs: [j, j+1] }); }); return c; };
    const cA_ = candsOf(sa), cB_ = candsOf(sb);
    const v = await embed([...cA_.map(x => x.text), ...cB_.map(x => x.text)]);
    const vcA = v.slice(0, cA_.length), vcB = v.slice(cA_.length);
    const va = vcA.slice(0, sa.length), vb = vcB.slice(0, sb.length);
    const pSim = cos(centroid(va, sa), centroid(vb, sb));
    const best = (from, to) => from.map(x => { let bi = 0, bs = -1; to.forEach((y,j) => { const c = cos(x,y); if (c > bs) { bs = c; bi = j; } }); return [bi, bs]; });
    const ab = best(va, vcB), ba = best(vb, vcA);
    // a paraphrase sentence that is half of a pair matching an original sentence is covered by it
    ab.forEach(([k, sim]) => cB_[k].srcs.forEach(j => { if (sim > ba[j][1]) ba[j] = [ba[j][0], sim]; }));
    const mt = ab.map(x => cB_[x[0]].text);
    const wavg = (ss, m) => { let w = 0, s = 0; ss.forEach((t,i) => { const k = Math.max(3, wc(t)); w += k; s += k*drift(m[i][1]); }); return w ? s/w : 0; };
    const base = 100*(0.3*drift(pSim) + 0.7*Math.max(wavg(sa, ab), wavg(sb, ba)));

    const rowB = j => { const i = ab.findIndex(x => cB_[x[0]].srcs.includes(j) && x[1] >= 0.55); return i >= 0 ? 'r'+i : (ba[j][1] < 0.55 ? 'rb'+j : null); };
    const rowA = f => { const i = sa.findIndex(f); return i >= 0 ? 'r'+i : null; };
    const rowBy = f => { const j = sb.findIndex(f); return j >= 0 ? rowB(j) : null; };
    const issues = [];
    const add = (o) => { o.id = [o.kind, o.from, o.to].join('|'); if (!issues.some(x => x.id === o.id)) issues.push(o); };
    const capped = cap => { let used = 0; return p => { const q = Math.max(0, Math.min(p, cap - used)); used += q; return q; }; };
    const multi = l => l.reduce((m,x) => (m[x] = (m[x]||0)+1, m), {});

    const cA = cites(ta), cB = cites(tb), citeCap = capped(36);
    [...cA].filter(k => !cB.has(k)).forEach(k => add({ kind: 'Citation dropped', from: k, to: 'missing', pts: citeCap(12), row: rowA(s => cites(s).has(k)), note: 'Put the citation back on the claim it supports.' }));
    [...cB].filter(k => !cA.has(k)).forEach(k => add({ kind: 'Citation added', from: 'none', to: k, pts: citeCap(8), row: rowBy(s => cites(s).has(k)), note: 'Check it supports this claim.' }));
    const sA = multi(stats(ta)), sB = multi(stats(tb)), statCap = capped(36);
    const sGone = Object.keys(sA).filter(k => (sA[k]||0) > (sB[k]||0)), sNew = Object.keys(sB).filter(k => (sB[k]||0) > (sA[k]||0));
    sGone.forEach((k, n) => add({ kind: 'Statistic changed', from: k, to: sNew[n] || (sB[k] ? `${sB[k]} of ${sA[k]} times` : 'missing'), pts: statCap(12), row: rowA(s => stats(s).includes(k)) }));
    sNew.slice(sGone.length).forEach(k => add({ kind: 'Statistic added', from: 'none', to: k, pts: statCap(8), row: rowBy(s => stats(s).includes(k)) }));
    const nA = multi(nums(stripRefs(ta))), nB = multi(nums(stripRefs(tb))), numCap = capped(30);
    Object.keys(nA).filter(k => (nA[k]||0) > (nB[k]||0)).forEach(k => add({ kind: 'Number changed', from: k, to: nB[k] ? `${nB[k]} of ${nA[k]} times` : 'missing', pts: numCap(10), row: rowA(s => nums(stripRefs(s)).includes(k)) }));
    Object.keys(nB).filter(k => (nB[k]||0) > (nA[k]||0)).forEach(k => add({ kind: 'Number added', from: 'none', to: k, pts: numCap(10), row: rowBy(s => nums(stripRefs(s)).includes(k)) }));
    const lowB = tb.toLowerCase(), stemsB = new Set(words(tb).map(w => w.slice(0,6))), termCap = capped(16);
    for (const [phrase, run] of techTerms(ta)) {
      if (lowB.includes(phrase)) continue;
      const lost = run.filter(w => isTech(w) && !stemsB.has(w.toLowerCase().slice(0,6)));
      if (lost.length) add({ kind: 'Term replaced', from: run.join(' '), to: 'missing ' + lost.join(', '), pts: termCap(4), minor: true, row: rowA(s => s.toLowerCase().includes(phrase)), note: 'Check the new wording means the same in your field.' });
    }
    const hedgeCap = capped(36), causeCap = capped(36);
    const allFigsB = new Set([...nums(stripRefs(tb)), ...stats(tb)]);
    sa.forEach((s, i) => {
      const sim = ab[i][1], t = mt[i], row = 'r'+i;
      if (sim < 0.55) { add({ kind: 'Sentence dropped', from: short(s, 90), to: 'not in the paraphrase', pts: 0, row }); return; }
      const na = negw(s), nb = negw(t);
      if (na.length % 2 !== nb.length % 2) add({ kind: 'Negation', from: na.join(', ') || 'no negation', to: nb.join(', ') || 'no negation', pts: 15, row, note: 'A “not” or “no” was added or removed.' });
      const [ha, hwa] = hedge(s), [hb, hwb] = hedge(t);
      if (ha !== hb) { const soft = !ha || !hb, gap = soft ? 0 : Math.abs(LEVEL[ha] - LEVEL[hb]);
        add({ kind: 'Claim strength', from: hwa ? `${hwa} (${ha})` : 'plain statement', to: hwb ? `${hwb} (${hb})` : 'plain statement', pts: hedgeCap(soft ? 4 : gap > 1 ? 14 : 7), minor: soft, row }); }
      const [ca, cwa] = cause(s), [cb, cwb] = cause(t);
      if (ca !== cb && (ca || cb)) { const flip = (ca === 'association' && cb === 'causal') || (ca === 'causal' && cb === 'association');
        add({ kind: 'Cause vs association', from: cwa ? `${cwa} (${ca})` : 'neither', to: cwb ? `${cwb} (${cb})` : 'neither', pts: causeCap(flip ? 14 : 5), minor: !flip, row, note: flip ? (cb === 'causal' ? 'An association now reads as cause and effect.' : 'A causal claim now reads as an association.') : '' }); }
      const da = dirs(s), db = dirs(t);
      if (da.join() !== db.join() && (da.length || db.length)) {
        const same = da.length === db.length, setA = [...new Set(da)].sort().join(), setB = [...new Set(db)].sort().join();
        if (same) add({ kind: 'Direction reversed', from: dirw(s).join(', '), to: dirw(t).join(', '), pts: 15, row });
        else if (setA !== setB) add({ kind: 'Direction words', from: dirw(s).join(', ') || 'none', to: dirw(t).join(', ') || 'none', pts: 5, minor: true, row });
      }
      const [qa, qwa] = quant(s), [qb, qwb] = quant(t);
      if (qa !== qb && (qa || qb)) add({ kind: 'Scope', from: qwa || 'unstated', to: qwb || 'unstated', pts: qa && qb ? 8 : 4, minor: !(qa && qb), row });
      const moved = [...cites(s)].filter(k => !cites(t).has(k) && cB.has(k));
      if (moved.length) add({ kind: 'Citation moved', from: moved.join(', '), to: 'on another sentence', pts: 8, row, note: 'The citation now supports a different claim.' });
      // a figure that is still in the paraphrase but no longer in this sentence now belongs to another claim
      const figs = t2 => new Set([...nums(stripRefs(t2)), ...stats(t2)]), fs = figs(s), ft = figs(t);
      const shifted = [...fs].filter(x => !ft.has(x) && allFigsB.has(x));
      if (shifted.length) add({ kind: 'Figure moved', from: shifted.join(', '), to: 'in another sentence', pts: 10, row, note: 'A number or statistic now belongs to a different claim.' });
    });
    sb.forEach((t, j) => { if (ba[j][1] < 0.55) add({ kind: 'New content', from: 'not in the original', to: short(t, 90), pts: 0, row: 'rb'+j, note: 'The paraphrase adds a claim the original doesn’t make.' }); });

  return { base, issues, w: wording(stripRefs(ta), stripRefs(tb)), pSim, ab, ba, sa, sb, mt };
}
export const score = (R, ignored = new Set()) => Math.min(100, Math.round(R.base + R.issues.filter(x => !ignored.has(x.id)).reduce((a,x) => a + x.pts, 0)));
export { esc, short, splitS, words, wc, cites, stats, nums, stripRefs, statRe, citeRe, numRe, diff, drift, mband, wording, today };
