// Turns a player's matches into a training set: for every moment of play, the situation
// (salFeatures, the same code the CPU runs) and the keys the player pressed next.
// It reads both kinds of file the game saves:
//   - recordings (Download recordings, bighead-plays-*.json): 60 Hz keys, state 30 times a second
//   - replays (Download on a replay, bighead-replay-*.json): 30 Hz, keys held in each 1/30 s
// Recordings in several files are counted once (by start time). Replays whose keys were worked out
// from movement (online guests), with no human player, or with another jump height are skipped.
// In 2v2+ the opponent is the one nearest the ball, as the CPU picks it.
// usage: node build_dataset.js <outDir> <file.json> [file.json ...]
'use strict';
const fs = require('fs'), path = require('path');
const { loadGame } = require('./game_vm');
const A = loadGame();
const [, , outDir, ...inFiles] = process.argv;
if (!outDir || !inFiles.length) { console.error('usage: node build_dataset.js <outDir> <file.json> [file.json ...]'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });

const X = [], Y = [], M = [], info = [];
const ball = (x, y, vx, vy, fire) => ({ x, y, vx, vy, r: 13, fire });
const prevOf = (k, d) => ({ mv: ((k >> 1 & 1) - (k & 1)) * d, j: k >> 2 & 1, s: k >> 4 & 1, k: k >> 3 & 1 });
const nearest = (ps, b) => ps.reduce((a, o) => Math.abs(o.x - b.x) < Math.abs(a.x - b.x) ? o : a);
function push(me, op, b, k0, k1, kick) {
  const d = me.side ? -1 : 1;
  X.push(...A.salFeatures(me, op, b, prevOf(k0, d)));
  Y.push(prevOf(k1, d).mv + 1, k1 >> 2 & 1, kick, k1 >> 4 & 1);
  M.push(info.length);
}

function fromRecording(m) {
  const keys = Buffer.from(m.keys, 'base64');
  const raw = Buffer.from(m.state, 'base64'), st = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2);
  const F = m.fields.length, idx = Object.fromEntries(m.fields.map((f, i) => [f, i]));
  const frames = st.length / F, every = m.stateEvery || 2;
  A.FW = m.fieldW;
  const pl = (f, pre, side) => {
    const g = k => st[f * F + idx[pre + k]], fl = g('Flags');
    return { side, x: g('X'), y: g('Y'), vx: g('VX'), vy: g('VY'), onGround: fl & 1, kickT: g('KickMs') / 1000, stun: fl & 4 ? 1 : 0,
      airJumps: fl >> 3 & 1, sprinting: !!(fl & 16), meter: g('Meter'), stam: g('Stam') };
  };
  let n = 0;
  for (let f = 0; f < frames - 1; f++) {
    if (m.phases[st[f * F + idx.phase]] !== 'play') continue;
    const s0 = f * every, k0 = keys[s0], k1 = keys[s0 + 1], k2 = keys[s0 + 2];
    if (k1 === undefined || k2 === undefined) break;
    const me = pl(f, 'you', m.side), op = pl(f, 'cpu', 1 - m.side);
    if (me.stun) continue;                       // keys do nothing while stunned
    const s = k => st[f * F + idx[k]];
    const kick = ((k1 & 8) && !(k0 & 8)) || ((k2 & 8) && !(k1 & 8)) ? 1 : 0;
    push(me, op, ball(s('ballX'), s('ballY'), s('ballVX'), s('ballVY'), s('ballFire')), k0, k1, kick); n++;
  }
  return n;
}

const RP_GF = 7, RP_BF = 6, RP_PF = 11, RP_PLAY = 1;
function fromReplay(m) {
  const raw = Buffer.from(m.data, 'base64'), st = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2);
  const np = m.players.length, FR = RP_GF + RP_BF + np * RP_PF;
  const meI = m.players.findIndex(p => p.local && !p.bot);
  A.FW = m.fieldW;
  const air = m.players.map(() => 0);           // double jumps used (replays don't store it): worked out from the keys
  const pl = (f, i) => {
    const o = f * FR + RP_GF + RP_BF + i * RP_PF, g = k => st[o + k], fl = g(5);
    return { side: m.players[i].side, x: g(0), y: g(1), vx: g(2), vy: g(3), kickT: g(4) / 1000, onGround: fl & 1, stun: fl & 2 ? 1 : 0,
      sprinting: !!(fl & 4), meter: g(6), stam: g(7), keys: g(10) & 31, airJumps: 0 };
  };
  let n = 0, prev = null;
  for (let f = 0; f < m.frames - 1; f++) {
    const ps = m.players.map((_, i) => pl(f, i));
    // a fresh jump press in the air uses the double jump; landing gives it back
    ps.forEach((p, i) => {
      if (p.onGround) air[i] = 0;
      else if (prev && !prev[i].onGround && (p.keys & 4) && !(prev[i].keys & 4) && p.vy < prev[i].vy - 200) air[i] = 1;
      p.airJumps = air[i];
    });
    prev = ps;
    const o = f * FR;
    if (st[o + 3] !== RP_PLAY) continue;
    const me = ps[meI];
    if (me.stun) continue;
    const b = ball(st[o + RP_GF], st[o + RP_GF + 1], st[o + RP_GF + 2], st[o + RP_GF + 3], st[o + RP_GF + 4] / 100);
    const op = nearest(ps.filter(p => p.side !== me.side), b);
    const nx = pl(f + 1, meI), k0 = me.keys, k1 = nx.keys;
    const kick = ((k1 & 8) && !(k0 & 8)) || (nx.kickT > me.kickT + 0.001 && nx.kickT > A.KICK_T - 0.04) ? 1 : 0;
    push(me, op, b, k0, k1, kick); n++;
  }
  return n;
}

const seen = new Set();
let name = null;
for (const file of inFiles) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8')), base = path.basename(file);
  if (j.format === 'bighead-kickoff-replay') {
    const human = j.players.findIndex(p => p.local && !p.bot);
    const why = !j.keysKnown ? 'keys not recorded' : human < 0 ? 'no human player' : (j.settings.jump ?? 1) !== 1 ? `jump height ${j.settings.jump}` : '';
    if (why) { console.log(`skip ${base}: ${why}`); continue; }
    name = name || j.players[human].name;
    const n = fromReplay(j);
    info.push({ file: base, kind: 'replay', n: j.n, field: j.settings.field, fieldW: j.fieldW, opp: j.title, score: j.score, samples: n });
  } else {
    for (const m of j.matches) {
      if (seen.has(m.started)) continue;
      seen.add(m.started);
      name = name || m.name;
      const n = fromRecording(m);
      info.push({ file: base, kind: 'recording', n: 1, field: m.settings.field, fieldW: m.fieldW, opp: m.cpuLevel, score: m.score, samples: n });
    }
  }
}
info.forEach((m, i) => console.log(`match ${i}: ${m.samples} samples  ${m.kind} ${m.n}v${m.n} ${m.field} vs ${m.opp} ${[].concat(m.score).join("-")}  (${m.file})`));
const N = M.length;
fs.writeFileSync(path.join(outDir, 'X.f32'), Buffer.from(new Float32Array(X).buffer));
fs.writeFileSync(path.join(outDir, 'Y.i8'), Buffer.from(new Int8Array(Y).buffer));
fs.writeFileSync(path.join(outDir, 'M.i16'), Buffer.from(new Int16Array(M).buffer));
fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ n: N, nf: A.SAL_NF, matches: info.length, name, info }));
console.log(`total ${N} samples x ${A.SAL_NF} features from ${info.length} matches -> ${outDir}`);
