"""Trains the Salvador network to press what the player pressed (behaviour cloning).

usage: python train_bc.py <dataDir> <out.json> [--holdout K] [--epochs N] [--hidden H]
Input: X.f32 (situations), Y.i8 (move class 0/1/2, jump, kick, sprint), M.i16 (match index),
from build_dataset.js. Output: weights as JSON for export.js / the game (layout: w[j*n + i]).
"""
import argparse, base64, json, os
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('data'); ap.add_argument('out')
ap.add_argument('--holdout', type=int, default=-1, help='match index kept for testing (-1: the last one; -2: none)')
ap.add_argument('--epochs', type=int, default=60); ap.add_argument('--hidden', type=int, default=64)
ap.add_argument('--lr', type=float, default=2e-3); ap.add_argument('--l2', type=float, default=1e-4)
ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--noprev', action='store_true', help="don't let the network see its own previous keys")
a = ap.parse_args()
meta = json.load(open(os.path.join(a.data, 'meta.json')))
nf = meta['nf']
X = np.fromfile(os.path.join(a.data, 'X.f32'), np.float32).reshape(-1, nf).astype(np.float64)
Y = np.fromfile(os.path.join(a.data, 'Y.i8'), np.int8).reshape(-1, 4).astype(np.int64)
M = np.fromfile(os.path.join(a.data, 'M.i16'), np.int16)
hold = M.max() if a.holdout == -1 else a.holdout
te = M == hold if a.holdout != -2 else np.zeros(len(M), bool)
tr = ~te
mu = X[tr].mean(0); sd = X[tr].std(0) + 1e-6
PREV = list(range(nf - 4, nf))
if a.noprev: mu[PREV] = 0; sd[PREV] = 1
Xn = (X - mu) / sd
if a.noprev: Xn[:, PREV] = 0
rng = np.random.default_rng(a.seed)
H = a.hidden
sizes = [nf, H, H, 6]
P = []
for i in range(3):
    n, m = sizes[i], sizes[i + 1]
    P += [rng.normal(0, 1 / np.sqrt(n), (m, n)), np.zeros(m)]
# start the output biases at the base rates
ym = Y[tr]
P[5][:3] = np.log(np.bincount(ym[:, 0], minlength=3) / len(ym) + 1e-6)
for k in range(3):
    p = ym[:, k + 1].mean(); P[5][3 + k] = np.log(p / (1 - p) + 1e-9)

def forward(P, x):
    h1 = np.tanh(x @ P[0].T + P[1]); h2 = np.tanh(h1 @ P[2].T + P[3]); o = h2 @ P[4].T + P[5]
    return h1, h2, o

def losses(o, y):
    lg = o[:, :3] - o[:, :3].max(1, keepdims=True); lse = np.log(np.exp(lg).sum(1)); lp = lg - lse[:, None]
    ce = -lp[np.arange(len(y)), y[:, 0]]
    out = [ce.mean()]
    for k in range(3):
        z, t = o[:, 3 + k], y[:, 1 + k]
        out.append((np.logaddexp(0, z) - t * z).mean())
    return out, lp

def grads(P, x, y):
    h1, h2, o = forward(P, x)
    _, lp = losses(o, y)
    g = np.zeros_like(o)
    pm = np.exp(lp); pm[np.arange(len(y)), y[:, 0]] -= 1; g[:, :3] = pm
    for k in range(3):
        g[:, 3 + k] = 1 / (1 + np.exp(-o[:, 3 + k])) - y[:, 1 + k]
    g /= len(y)
    G = [None] * 6
    G[4] = g.T @ h2; G[5] = g.sum(0)
    d2 = (g @ P[4]) * (1 - h2 ** 2); G[2] = d2.T @ h1; G[3] = d2.sum(0)
    d1 = (d2 @ P[2]) * (1 - h1 ** 2); G[0] = d1.T @ x; G[1] = d1.sum(0)
    for i in (0, 2, 4): G[i] += a.l2 * P[i]
    return G

mom = [np.zeros_like(p) for p in P]; vel = [np.zeros_like(p) for p in P]; t = 0
idx = np.where(tr)[0]
def report(tag):
    out = {}
    for name, sel in (('train', tr), ('test', te)):
        if not sel.any(): continue
        _, _, o = forward(P, Xn[sel]); L, lp = losses(o, Y[sel])
        acc = (lp.argmax(1) == Y[sel][:, 0]).mean()
        out[name] = dict(move_loss=round(L[0], 4), move_acc=round(float(acc), 3), jump=round(L[1], 4), kick=round(L[2], 4), sprint=round(L[3], 4))
    print(tag, json.dumps(out))
    return out
for ep in range(a.epochs):
    rng.shuffle(idx)
    lr = a.lr * (0.5 * (1 + np.cos(np.pi * ep / a.epochs)))
    for s in range(0, len(idx), 512):
        b = idx[s:s + 512]
        G = grads(P, Xn[b], Y[b]); t += 1
        for i in range(6):
            mom[i] = 0.9 * mom[i] + 0.1 * G[i]; vel[i] = 0.999 * vel[i] + 0.001 * G[i] ** 2
            P[i] -= lr * (mom[i] / (1 - 0.9 ** t)) / (np.sqrt(vel[i] / (1 - 0.999 ** t)) + 1e-8)
    if ep % 10 == 9 or ep == a.epochs - 1: res = report(f'epoch {ep + 1}')

if a.noprev: P[0][:, PREV] = 0
# baselines: always predict the base rates of the training matches
def base():
    out = {}
    for name, sel in (('test', te),):
        if not sel.any(): continue
        y = Y[sel]; pm = np.bincount(Y[tr][:, 0], minlength=3) / tr.sum()
        r = dict(move_loss=round(float(-np.log(pm[y[:, 0]]).mean()), 4), move_acc=round(float((y[:, 0] == pm.argmax()).mean()), 3))
        for k, nm in enumerate(('jump', 'kick', 'sprint')):
            p = Y[tr][:, 1 + k].mean(); tt = y[:, 1 + k]
            r[nm] = round(float(-(tt * np.log(p) + (1 - tt) * np.log(1 - p)).mean()), 4)
        out[name] = r
    print('baseline (no situation)', json.dumps(out))
base()
f32 = lambda arr: base64.b64encode(np.asarray(arr, np.float32).tobytes()).decode()
net = dict(mu=[float(v) for v in mu], sd=[float(v) for v in sd],
           layers=[dict(n=sizes[i], m=sizes[i + 1], act='tanh' if i < 2 else 'linear', w=f32(P[2 * i]), b=f32(P[2 * i + 1])) for i in range(3)],
           cfg=dict(dt=1 / 60, temp=1, jb=0, kb=0, sb=0, greedy=False),
           trained=dict(samples=int(tr.sum()), matches=int(len(np.unique(M[tr]))), name=meta.get('name')))
json.dump(net, open(a.out, 'w'))
print('saved', a.out)
