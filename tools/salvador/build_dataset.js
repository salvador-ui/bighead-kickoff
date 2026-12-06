// Turns a recordings file (Download recordings in the game) into a training set:
// for every moment of play, the situation (salFeatures, the same code the CPU runs) and the keys
// the player pressed next.
// usage: node build_dataset.js <bighead-plays.json> <outDir>
'use strict';
const fs = require('fs'), path = require('path');
const { loadGame } = require('./game_vm');
const A = loadGame();
const [, , inFile, outDir = path.join(__dirname, 'data')] = process.argv;
const rec = JSON.parse(fs.readFileSync(inFile, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });

const X = [], Y = [], M = [];
rec.matches.forEach((m, mi) => {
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
    const ball = { x: st[f * F + idx.ballX], y: st[f * F + idx.ballY], vx: st[f * F + idx.ballVX], vy: st[f * F + idx.ballVY], r: 13, fire: st[f * F + idx.ballFire] };
    const d = m.side ? -1 : 1, mvOf = k => ((k >> 1 & 1) - (k & 1)) * d;
    const prev = { mv: mvOf(k0), j: k0 >> 2 & 1, s: k0 >> 4 & 1, k: k0 >> 3 & 1 };
    X.push(...A.salFeatures(me, op, ball, prev));
    const kick = ((k1 & 8) && !(k0 & 8)) || ((k2 & 8) && !(k1 & 8)) ? 1 : 0;
    Y.push(mvOf(k1) + 1, k1 >> 2 & 1, kick, k1 >> 4 & 1);
    M.push(mi); n++;
  }
  console.log(`match ${mi + 1}: ${n} samples`);
});
const N = M.length;
fs.writeFileSync(path.join(outDir, 'X.f32'), Buffer.from(new Float32Array(X).buffer));
fs.writeFileSync(path.join(outDir, 'Y.i8'), Buffer.from(new Int8Array(Y).buffer));
fs.writeFileSync(path.join(outDir, 'M.i16'), Buffer.from(new Int16Array(M).buffer));
fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ n: N, nf: A.SAL_NF, matches: rec.matches.length, name: rec.matches[0] && rec.matches[0].name }));
console.log(`total ${N} samples x ${A.SAL_NF} features -> ${outDir}`);
