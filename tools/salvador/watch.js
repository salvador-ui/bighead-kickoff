// Plays one simulated match (Salvador as shipped in a game file vs Expert) and saves it as a replay
// you can open in the game (Replays → Open file) to watch.
// usage: node watch.js <out.json> [field S|M|L|XL] [teamSize] [index.html] [seconds]
'use strict';
const fs = require('fs'), path = require('path');
const { loadGame } = require('./game_vm');
const [, , out, field = 'L', teamSize = 2, html, secs = 120] = process.argv;
const A = loadGame(html ? path.resolve(html) : undefined), ctx = A.ctx;
let saved = null;
ctx.rpPut = m => { saved = m; return Promise.resolve(m); };     // no IndexedDB in Node: keep it here

const s = A.sanitizeSettings({ teamSize: +teamSize, field, time: +secs, sprint: 1, dbl: 1, jump: 1, diff: A.SALVADOR });
A.mode = 'cpu';
A.newGame(s, A.emptySlots(s));
const G = A.G, net = A.salLoad();
for (const p of G.p) {
  if (p.side === 0) { p.diff = A.SALVADOR; p.salNet = net; p.speedMul = net.speed || 1.04; p.name = `Salvador ${p.slot + 1}`; }
  else { p.diff = 3; p.speedMul = 1.04; p.name = `Expert ${p.slot + 1}`; }
}
ctx.rpStart();
let steps = 0;
while (!saved && steps < s.time * 120 * 4) {
  A.gatherInputs(A.STEP); A.update(A.STEP);
  for (const e of G.events) ctx.rpEvent(e);
  G.events = [];
  ctx.rpStep(A.STEP); steps++;
}
if (!saved) throw new Error('the match did not finish');
fs.writeFileSync(out, JSON.stringify({ format: 'bighead-kickoff-replay', ...saved }));
console.log(`${saved.title} on ${field}: blue Salvador ${saved.score[0]} - ${saved.score[1]} red Expert -> ${out}`);
