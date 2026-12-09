// Fits an Elo rating to every bot of the grid from results.jsonl (maximum likelihood, logistic with
// 400 points per factor of 10), anchored so Normal (sk1) is 1000, and prints the RANK_GRID table for
// index.html. A bot's level L is its sk (0..3), or 3 + its Salvador share (3..4).
'use strict';
const fs = require('fs'), path = require('path');
const rows = fs.readFileSync(path.join(__dirname, 'results.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const lvl = v => v.startsWith('mix') ? 3 + +v.slice(3) : +v.slice(2);
const names = [...new Set(rows.flatMap(r => [r.a, r.b]))].sort((x, y) => lvl(x) - lvl(y));
const idx = Object.fromEntries(names.map((n, i) => [n, i]));
// pair tallies, with half a virtual win each way so a clean sweep still gives a finite gap
const pairs = {};
for (const r of rows) {
  const k = r.a + ' ' + r.b, p = pairs[k] || (pairs[k] = { a: idx[r.a], b: idx[r.b], w: 0.5, n: 1, ga: 0, gb: 0 });
  p.n++; if (r.ga > r.gb) p.w++; else if (r.ga === r.gb) p.w += 0.5;
  p.ga += r.ga; p.gb += r.gb;
}
const R = names.map((_, i) => i * 50);
const E = d => 1 / (1 + Math.pow(10, -d / 400));
for (let it = 0; it < 20000; it++) {
  const g = R.map(() => 0);
  for (const p of Object.values(pairs)) {
    const e = E(R[p.a] - R[p.b]), d = p.w - p.n * e;
    g[p.a] += d; g[p.b] -= d;
  }
  for (let i = 0; i < R.length; i++) R[i] += 4 * g[i];
}
const off = 1000 - R[idx.sk1];
for (let i = 0; i < R.length; i++) R[i] += off;
// keep it rising with the level (pool neighbours that come out the wrong way round)
const blocks = R.map((v, i) => ({ v, n: 1, i: [i] }));
for (let i = 1; i < blocks.length; i++) {
  if (blocks[i].v < blocks[i - 1].v) {
    const a = blocks[i - 1], b = blocks.splice(i, 1)[0];
    a.v = (a.v * a.n + b.v * b.n) / (a.n + b.n); a.n += b.n; a.i.push(...b.i); i = Math.max(0, i - 2);
  }
}
const mono = [];
for (const b of blocks) for (const i of b.i) mono[i] = b.v;
console.log('bot        raw    used');
names.forEach((n, i) => console.log(n.padEnd(9), String(Math.round(R[i])).padStart(6), String(Math.round(mono[i])).padStart(6)));
console.log('\npairs (wins of the weaker / matches, goals):');
for (const p of Object.values(pairs)) console.log(`${names[p.a]} v ${names[p.b]}: ${p.w - 0.5}/${p.n - 1}  goals ${p.ga}-${p.gb}`);
// Bots that came out level are one point of the curve, at their middle level (the weakest and the
// strongest bot keep their own level, so the ladder still runs from Easy to Salvador). Then shift it
// so Normal (level 1) is exactly 1000.
const pts = blocks.map((b, k) => {
  const ls = b.i.map(i => lvl(names[i]));
  const L = k === 0 ? Math.min(...ls) : k === blocks.length - 1 ? Math.max(...ls) : ls.reduce((x, y) => x + y) / ls.length;
  return [L, b.v];
});
const at = L => { for (let i = 1; i < pts.length; i++) if (L <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (L - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); };
const shift = 1000 - at(1);
console.log('\nconst RANK_GRID = [' + pts.map(([L, v]) => `[${+L.toFixed(3)}, ${Math.round(v + shift)}]`).join(', ') + '];');
