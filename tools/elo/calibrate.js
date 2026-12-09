// Plays bot-vs-bot matches between neighbouring bots of the grid, on 4 worker processes, and appends
// every result to results.jsonl (so it can be stopped and resumed). Then run fit.js.
//   node calibrate.js [rule matches per pair] [Salvador matches per pair]
'use strict';
const fs = require('fs'), path = require('path'), { fork } = require('child_process');
const OUT = path.join(__dirname, 'results.jsonl');

// The grid, weakest to strongest: Easy (sk 0) to Expert (sk 3), then Expert with Salvador's share of
// the time growing to 1 (Salvador himself).
const GRID = [...[0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3].map(v => 'sk' + v),
  ...[0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.55, 0.7, 0.85, 1].map(v => 'mix' + v)];
const side = v => v.startsWith('mix') ? { mix: +v.slice(3) } : { sk: +v.slice(2) };

if (process.argv[2] === '--worker') {
  const { play } = require('./match');
  process.on('message', ({ a, b, swap }) => {
    const r = swap ? play(side(b), side(a)).reverse() : play(side(a), side(b));
    process.send({ a, b, ga: r[0], gb: r[1] });
  });
  return;
}

const nRule = +(process.argv[2] || 80), nSal = +(process.argv[3] || 24);
const done = {};
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l) { const r = JSON.parse(l); const k = r.a + ' ' + r.b; done[k] = (done[k] || 0) + 1; }
const jobs = [];
for (let i = 0; i < GRID.length; i++) for (const d of [1, 2]) {
  const j = i + d; if (j >= GRID.length) continue;
  const a = GRID[i], b = GRID[j], n = (a.startsWith('mix') || b.startsWith('mix')) ? nSal : nRule;
  for (let k = done[a + ' ' + b] || 0; k < n; k++) jobs.push({ a, b, swap: k % 2 });
}
// Salvador matches are slow: start them first so the cheap ones fill the gaps at the end.
jobs.sort((x, y) => (y.b.startsWith('mix') ? 1 : 0) - (x.b.startsWith('mix') ? 1 : 0));
console.log(`${jobs.length} matches to play`);
let next = 0, fin = 0;
const t0 = Date.now();
for (let w = 0; w < 4; w++) {
  const c = fork(__filename, ['--worker']);
  const give = () => { if (next < jobs.length) c.send(jobs[next++]); else c.kill(); };
  c.on('message', r => {
    fs.appendFileSync(OUT, JSON.stringify(r) + '\n');
    if (++fin % 50 === 0) console.log(`${fin}/${jobs.length} · ${((Date.now() - t0) / 60000).toFixed(1)} min`);
    give();
  });
  give();
}
