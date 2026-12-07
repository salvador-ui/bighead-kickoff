// Finds the own goals in replays: for every goal, who touched the ball last, and for each own goal
// what that player was doing just before (keys, where they were, which way the ball came from).
// usage: node own_goals.js <bighead-replay.json> [...] [--trace]
'use strict';
const fs = require('fs'), path = require('path');
const GF = 7, BF = 6, PF = 11, GROUND = 470, HEAD_OFF = 80, GOAL_W = 88;
const args = process.argv.slice(2), trace = args.includes('--trace');
const tot = {};
for (const file of args.filter(a => !a.startsWith('--'))) {
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (m.format !== 'bighead-kickoff-replay') continue;
  const raw = Buffer.from(m.data, 'base64'), st = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2);
  const np = m.players.length, FR = GF + BF + np * PF, FW = m.fieldW;
  const B = f => ({ x: st[f * FR + GF], y: st[f * FR + GF + 1], vx: st[f * FR + GF + 2], vy: st[f * FR + GF + 3] });
  const P = (f, i) => { const o = f * FR + GF + BF + i * PF, g = k => st[o + k];
    return { x: g(0), y: g(1), vx: g(2), vy: g(3), kick: g(4), fl: g(5), stam: g(7), keys: g(10) }; };
  const phase = f => st[f * FR + 3];
  // a touch: the ball is close to a player (head to feet) and its speed changed more than gravity/drag explain
  const touchAt = f => {
    const b0 = B(f - 1), b1 = B(f);
    const dv = Math.hypot(b1.vx - b0.vx * 0.98, b1.vy - (b0.vy + 18.7));
    let best = -1, bd = 1e9;
    for (let i = 0; i < np; i++) {
      const p = P(f, i), q = P(f - 1, i);
      for (const pp of [p, q]) {
        const yy = Math.max(pp.y - HEAD_OFF, Math.min(pp.y, b1.y));
        const dd = Math.hypot(b1.x - pp.x, b1.y - yy);
        if (dd < bd) { bd = dd; best = i; }
      }
    }
    return bd < 13 + 29 + 30 && dv > 60 ? best : -1;
  };
  const name = i => `${m.players[i].bot ? m.players[i].name : 'YOU'}(${m.players[i].side ? 'red' : 'blue'})`;
  let last = -1, lastF = 0, from = 0;
  const goals = m.ev.filter(e => e[1] === 'goal');
  let gi = 0;
  console.log(`\n${path.basename(file)}  ${m.title}  field ${m.settings.field}  score ${m.score.join('-')}`);
  for (let f = 1; f < m.frames; f++) {
    if (phase(f) !== 1 && phase(f - 1) !== 1) { last = -1; continue; }
    const t = touchAt(f);
    if (t >= 0) { last = t; lastF = f; }
    if (gi < goals.length && goals[gi][0] <= f) {
      const side = goals[gi][2] > FW / 2 ? 0 : 1;     // goal drawn at the net it went into: right net = blue scored
      const own = last >= 0 && m.players[last].side !== side;
      const k = `${m.n}v${m.n} ${last >= 0 ? (m.players[last].bot ? m.players[last].name.replace(/ \d+$/, '') : 'you') : '?'}${own ? ' OWN' : ''}`;
      tot[k] = (tot[k] || 0) + 1;
      console.log(`  t=${(f / 30).toFixed(1)}s ${side ? 'red' : 'blue'} scores; last touch ${last >= 0 ? name(last) : '?'} ${((f - lastF) / 30).toFixed(1)}s before${own ? '  <== OWN GOAL' : ''}`);
      if (own && trace) {
        const d = m.players[last].side ? -1 : 1, myGoal = m.players[last].side ? FW - GOAL_W : GOAL_W;
        for (let g = Math.max(1, lastF - 24); g <= Math.min(f, lastF + 3); g += 3) {
          const b = B(g), row = [];
          for (let i = 0; i < np; i++) { const p = P(g, i), kk = p.keys;
            row.push(`${name(i).slice(0, 9)} up=${Math.round((p.x - myGoal) * d)} h=${GROUND - p.y} v=${Math.round(p.vx * d)} ${kk & 1 ? 'L' : ''}${kk & 2 ? 'R' : ''}${kk & 4 ? 'J' : ''}${kk & 8 ? 'K' : ''}${kk & 16 ? 'S' : ''}${p.kick > 0 ? '*' : ''}${p.fl & 1 ? '' : '^'}`); }
          console.log(`    ${g === lastF ? '>' : ' '}${((g - f) / 30).toFixed(1)}s ball up=${Math.round((b.x - myGoal) * d)} h=${GROUND - b.y} v=${Math.round(b.vx * d)},${-b.vy} | ${row.join(' | ')}`);
        }
      }
      gi++; last = -1;
    }
  }
}
console.log('\ntotals:', tot);
