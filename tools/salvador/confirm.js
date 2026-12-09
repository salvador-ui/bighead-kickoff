// The Salvador CPU exactly as the game ships it (SAL_NET in index.html) vs Expert and vs a copy.
'use strict';
const { A, loadNet, series, SETTINGS } = require('./sim');
// usage: node confirm.js <copy.json> [n] [expert|copy] [field] [teamSize]
const [, , copyFile, n = 20, who = 'expert', field = 'S', teamSize = 1] = process.argv;
const net = A.salLoad(), speed = 1.04;
const opp = who === 'expert' ? { level: 3 } : { net: loadNet(copyFile) };
const st = { ...SETTINGS, field, teamSize: +teamSize };
console.log(`${teamSize}v${teamSize} ${field}: Salvador (as shipped) vs ${who}:`, JSON.stringify(series(+n, { net, speed }, opp, st.time, st)));
