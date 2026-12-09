// Loads the game's own script (index.html) in Node with a stubbed browser, so the training tools
// use exactly the game's physics, CPU and Salvador feature code.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

function stub() {
  const fn = function () { return stub(); };
  return new Proxy(fn, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'dataset' || k === 'style') return t[k] || (t[k] = {});
      if (k in t) return t[k];
      if (k === 'then') return undefined;
      return stub();
    },
    set(t, k, v) { t[k] = v; return true; },
    apply() { return stub(); }
  });
}

function loadGame(htmlPath = path.join(__dirname, '..', '..', 'index.html')) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const store = {};
  const ctx = {
    console, Math, JSON, Date, Object, Array, Number, String, Set, Map, Promise, Proxy, Symbol, Error, isFinite, parseInt,
    Float32Array, Int16Array, Uint8Array, atob: s => Buffer.from(s, 'base64').toString('binary'), btoa: s => Buffer.from(s, 'binary').toString('base64'),
    performance: { now: () => Date.now() }, document: stub(),
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
    addEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, clearInterval() {}, clearTimeout() {},
    Worker: function () { throw new Error('no worker'); }, URL: { createObjectURL: () => '' }, Blob: function () {},
    innerWidth: 960, innerHeight: 540, navigator: {}, indexedDB: undefined, location: { protocol: 'file:', host: '' },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code + `
;globalThis.__api = {
  get G() { return G; }, set G(v) { G = v; }, get mode() { return mode; }, set mode(v) { mode = v; },
  get FW() { return FW; }, set FW(v) { FW = v; },
  sanitizeSettings, newGame, buildLocalSlots, emptySlots, gatherInputs, update, aiThink, salThink, salFeatures, salForward, salAct, salLoad,
  keys, STEP, GROUND, KICK_T, SAL_NF, SALVADOR, ZERO_IN, skSpeed, salSpeed, setSal(n) { SAL = n; }
};`, ctx, { filename: 'index.html' });
  ctx.__api.ctx = ctx;
  return ctx.__api;
}
module.exports = { loadGame };
