// Plays simulated matches (1v1 or bigger teams, any field) with the game's own code.
// A player is a network (JSON from train_bc.py, optionally with cfg overrides) or a CPU level.
'use strict';
const fs = require('fs');
const { loadGame } = require('./game_vm');
const A = loadGame();
// Who touched the ball last (for counting own goals): every head, body and foot contact and every kick.
let lastTouch = -1;
const touch0 = A.ctx.touch;
A.ctx.touch = p => { lastTouch = p.side; touch0(p); };
// The settings salvador played with.
const SETTINGS = { teamSize: 1, field: 'S', time: 120, sprint: 1, dbl: 1, jump: 1 };

function loadNet(file, cfg) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); if (cfg) j.cfg = { ...j.cfg, ...cfg }; return A.salLoad(j); }
// who: { net } or { level: 0..3 }; it plays every player of its side
function play(blue, red, secs = SETTINGS.time, settings = SETTINGS) {
  const s = A.sanitizeSettings({ ...SETTINGS, ...settings, diff: A.SALVADOR }); s.time = secs;
  A.mode = 'cpu';
  A.newGame(s, A.emptySlots(s));
  const G = A.G;
  G.p.forEach(p => {
    const w = p.side ? red : blue;
    if (w.net) { p.diff = A.SALVADOR; p.salNet = w.net; p.speedMul = w.speed || 1; }
    else { p.diff = w.level; p.speedMul = [0.72, 0.9, 1.0, 1.04][w.level]; }
  });
  let steps = 0;
  const own = [0, 0];     // own goals by blue, red
  lastTouch = -1;
  while (G.phase !== 'over' && steps < secs * 120 * 3) {
    if (G.phase === 'ready') G.phaseT = Math.min(G.phaseT, 0.5), lastTouch = -1;
    if (G.phase === 'goal') G.phaseT = Math.min(G.phaseT, 0.5);
    const hit = G.p.map(p => p.kickHit), sc = [...G.score];
    A.gatherInputs(A.STEP); A.update(A.STEP); G.events = []; steps++;
    G.p.forEach((p, i) => { if (p.kickHit && !hit[i]) lastTouch = p.side; });
    for (const s of [0, 1]) if (G.score[s] > sc[s] && lastTouch === 1 - s) own[1 - s]++;
  }
  const r = [...G.score];
  r.own = own;
  const p0 = G.p[0];
  r.style = p0.salN ? p0.salOwn / p0.salN : 1;
  A.G = null; A.mode = 'menu';
  return r;
}
function series(n, blue, red, secs, settings) {
  const g = [0, 0], w = [0, 0, 0], own = [0, 0]; let st = 0;
  for (let i = 0; i < n; i++) {
    const r = play(blue, red, secs, settings); g[0] += r[0]; g[1] += r[1]; own[0] += r.own[0]; own[1] += r.own[1]; st += r.style; w[r[0] > r[1] ? 0 : r[0] < r[1] ? 1 : 2]++;
  }
  return { goals: g, perMatch: g.map(v => +(v / n).toFixed(1)), ownGoals: own, wld: w.join('-'), style: +(st / n).toFixed(2) };
}
module.exports = { A, loadNet, play, series, SETTINGS };
if (require.main === module) {
  // settings: field (S/M/L/XL), teamSize, time; the rest are Salvador settings (cfg)
  const [, , file, n = 10, ...rest] = process.argv;
  const cfg = rest.length ? JSON.parse(rest.join(' ')) : undefined;
  const { speed, vs, field, teamSize, time, ...c } = cfg || {};
  const net = loadNet(file, c);
  const opp = vs ? { net: loadNet(vs) } : { level: 3 };
  const st = { ...SETTINGS, ...(field && { field }), ...(teamSize && { teamSize }), ...(time && { time }) };
  const t = Date.now();
  console.log(`${st.teamSize}v${st.teamSize} ${st.field}: network (blue)${speed ? ' x' + speed : ''} vs ${vs ? 'copy' : 'Expert'} (red):`, JSON.stringify(series(+n, { net, speed }, opp, st.time, st)), `${Date.now() - t} ms`);
}
