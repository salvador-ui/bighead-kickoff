# Salvador CPU: training tools

These tools build the **Salvador** CPU level from a player's recorded matches. They run the game's own script (`index.html`) in Node, so the training uses exactly the game's physics, Expert CPU and the Salvador feature code (`salFeatures`).

Needs Node 18+ and Python 3 with numpy.

## Retrain with new recordings

1. In the game, play matches vs the CPU, then either **Download recordings** (vs-CPU setup screen, with **Record my plays** on) or **Download** each replay (Replays). Keep the jump height on Normal.
2. Build the training set: the situation (`salFeatures`) at every moment of play, and the keys pressed next. Give it every file: recordings that appear in several files are counted once, and replays with another jump height, no human player or worked-out keys (online guest) are skipped. In 2v2+ the opponent is the one nearest the ball, as the CPU picks it.
   ```
   node build_dataset.js data bighead-plays-*.json bighead-replay-*.json
   ```
3. Train the network to press what the player pressed (behaviour cloning). First keep one match out to check it:
   ```
   python train_bc.py data copy_test.json
   ```
   Then train on everything:
   ```
   python train_bc.py data copy.json --holdout -2
   ```
4. Find what to fix: who touched the ball last before every goal in the replays, and with `--trace` what everyone did just before each own goal.
   ```
   node own_goals.js bighead-replay-*.json --trace
   ```
5. Check how the copy plays (vs Expert), and search the CPU settings (Expert reflexes near the ball, speed, decision rate). Each candidate plays the copy and Expert:
   ```
   node sim.js copy.json 10
   node search.js copy.json 8 0 1
   ```
6. Put the network and the chosen settings into the game:
   ```
   node export.js copy.json '{"reflex":"near","nearPx":140,"speed":1.04,"dt":0.016666666666666666}'
   ```
7. Confirm the CPU exactly as the game ships it, on each field and team size you play (`confirm.js <copy> <n> expert|copy <S|M|L|XL> <teamSize>`):
   ```
   node confirm.js copy.json 20 expert
   node confirm.js copy.json 20 copy
   node confirm.js copy.json 10 expert XL 1
   node confirm.js copy.json 10 expert L 2
   ```
8. To watch a simulated match, save it as a replay and open it in the game (Replays → Open a replay file):
   ```
   node watch.js sim.json L 2
   ```

Recordings and datasets are personal play data: keep them out of the repository.

## Files

| File | What it does |
|---|---|
| `game_vm.js` | Loads the game's script in Node with a stubbed browser |
| `build_dataset.js` | Recordings and replays → `X.f32` (situations), `Y.i8` (move, jump, kick, sprint), `M.i16` (match) |
| `NETWORK.md` | How the Salvador CPU works: every input, the layers, the outputs, training and the guard |
| `own_goals.js` | Who touched the ball last before each goal in replays, and the moments before each own goal |
| `watch.js` | One simulated match saved as a replay file |
| `train_bc.py` | numpy MLP (37 → 64 → 64 → 6, tanh), Adam, held-out match report |
| `sim.js` | Simulated matches (any field and team size), a network or a CPU level on each side |
| `search.js` | Grid search over the CPU's settings |
| `export.js` | Writes the network into `index.html` as `SAL_NET` |
| `confirm.js` | Plays the shipped Salvador CPU against Expert or the copy |

`sim.js` also counts own goals (`ownGoals`, blue then red): goals where the defending side touched the ball last. The defending settings in `SAL_NET.cfg` are `defend` (run back goal-side), `reserve` (stamina % kept for defending), `guard` (look ahead to avoid own goals) and `gHz` (look-aheads a second). Pass `field` and `teamSize` to play other setups, e.g. `node sim.js copy.json 10 '{"field":"XL","teamSize":2}'`. Pass them to `sim.js` like the other settings, e.g. `node sim.js copy.json 10 '{"guard":1,"defend":1,"reserve":40,"gHz":120}'`.
