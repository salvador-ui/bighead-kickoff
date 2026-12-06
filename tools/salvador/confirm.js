// The Salvador CPU exactly as the game ships it (SAL_NET in index.html) vs Expert and vs a copy.
'use strict';
const { A, loadNet, series } = require('./sim');
const [, , copyFile, n = 20, who = 'expert'] = process.argv;
const net = A.salLoad(), speed = 1.04;
const opp = who === 'expert' ? { level: 3 } : { net: loadNet(copyFile) };
console.log(`Salvador (as shipped) vs ${who}:`, JSON.stringify(series(+n, { net, speed }, opp)));
