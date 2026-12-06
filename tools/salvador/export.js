// Writes a trained network (and its play settings) into index.html as SAL_NET.
// usage: node export.js <net.json> '<cfg json>'
'use strict';
const fs = require('fs'), path = require('path');
const [, , file, cfgJson = '{}'] = process.argv;
const net = JSON.parse(fs.readFileSync(file, 'utf8'));
const { speed, ...cfg } = JSON.parse(cfgJson);
net.cfg = { ...net.cfg, ...cfg };
if (speed) net.speed = speed;
const round = a => a.map(v => +v.toPrecision(6));
const out = { cfg: net.cfg, speed: net.speed || 1, trained: net.trained, mu: round(net.mu), sd: round(net.sd), layers: net.layers };
const html = path.join(__dirname, '..', '..', 'index.html');
let s = fs.readFileSync(html, 'utf8');
const re = /^const SAL_NET = .*;$/m;
if (!re.test(s)) throw new Error('SAL_NET line not found');
s = s.replace(re, () => `const SAL_NET = ${JSON.stringify(out)};`);
fs.writeFileSync(html, s);
console.log(`wrote SAL_NET (${Math.round(JSON.stringify(out).length / 1024)} KB) with cfg ${JSON.stringify(net.cfg)} speed ${out.speed}`);
