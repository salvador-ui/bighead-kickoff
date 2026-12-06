// Searches the Salvador CPU's settings: each candidate plays the copy of the player and Expert.
// usage: node search.js <copy.json> <n> <worker> <workers>   (prints one JSON line per candidate)
'use strict';
const { loadNet, series } = require('./sim');
const [, , file, n = 8, wk = 0, wks = 1] = process.argv;
const copy = loadNet(file);
const cands = [];
// GRID='{"nearPx":[..],"speed":[..],"dt":[..]}' narrows the search (nearPx 0 = Expert's kicks and jumps only)
const grid = { nearPx: [0, 60, 100, 140], speed: [1, 1.04], dt: [1 / 60, 1 / 120], ...JSON.parse(process.env.GRID || '{}') };
for (const nearPx of grid.nearPx) for (const speed of grid.speed) for (const dt of grid.dt)
  cands.push({ reflex: nearPx ? 'near' : 'jk', nearPx, speed, dt });
cands.forEach((c, i) => {
  if (i % +wks !== +wk) return;
  const { speed, ...cfg } = c;
  const me = { net: loadNet(file, cfg), speed };
  const vsCopy = series(+n, me, { net: copy }), vsExpert = series(+n, me, { level: 3 });
  console.log(JSON.stringify({ c, vsCopy, vsExpert }));
});
