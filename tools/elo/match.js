// Plays ranked-settings bot-vs-bot matches headlessly with the game's own code (index.html).
// A side is { sk } (a ranked bot's skill, 0..3), { mix } (Salvador's share of the time, 0..1) or { sal: true }.
'use strict';
const { loadGame } = require('../salvador/game_vm');
const A = loadGame();
const RANKED = { teamSize: 1, field: 'S', time: 120, sprint: 1, dbl: 1, jump: 1, slide: 0, gk: 0 };

function setup(p, w) {
  delete p.sk; delete p.mix;
  if (w.mix !== undefined) { p.diff = A.SALVADOR; p.mix = w.mix; p.speedMul = A.salSpeed(); }
  else if (w.sal) { p.diff = A.SALVADOR; p.speedMul = w.speed || A.salSpeed(); }
  else { p.diff = Math.min(3, Math.floor(w.sk)); p.sk = w.sk; p.speedMul = A.skSpeed(w.sk); }
}
function play(blue, red, secs = RANKED.time) {
  const s = A.sanitizeSettings({ ...RANKED, diff: 3 }); s.time = secs;
  A.mode = 'cpu';
  A.newGame(s, A.emptySlots(s));
  const G = A.G;
  setup(G.p[0], blue); setup(G.p[1], red);
  let steps = 0;
  while (G.phase !== 'over' && steps < secs * 120 * 3) {
    if (G.phase === 'ready') G.phaseT = Math.min(G.phaseT, 0.5);
    if (G.phase === 'goal') G.phaseT = Math.min(G.phaseT, 0.5);
    A.gatherInputs(A.STEP); A.update(A.STEP); G.events = []; steps++;
  }
  const r = [...G.score];
  A.G = null; A.mode = 'menu';
  return r;
}
module.exports = { A, play, RANKED };
if (require.main === module) {
  const [, , a, b, n = 10] = process.argv;
  const side = v => v.startsWith('mix') ? { mix: +v.slice(3) } : v.startsWith('sal') ? { sal: true, speed: +v.split(':')[1] || undefined } : { sk: +v };
  const w = [0, 0, 0], g = [0, 0], t = Date.now();
  for (let i = 0; i < n; i++) {
    const swap = i % 2, r = swap ? play(side(b), side(a)).reverse() : play(side(a), side(b));
    g[0] += r[0]; g[1] += r[1]; w[r[0] > r[1] ? 0 : r[0] < r[1] ? 1 : 2]++;
  }
  console.log(`${a} vs ${b}: W-L-D ${w.join('-')}  goals ${g.join('-')}  ${((Date.now() - t) / n) | 0} ms/match`);
}
