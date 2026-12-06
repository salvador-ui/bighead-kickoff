# Salvador CPU: training tools

These tools build the **Salvador** CPU level from a player's recorded matches. They run the game's own script (`index.html`) in Node, so the training uses exactly the game's physics, Expert CPU and the Salvador feature code (`salFeatures`).

Needs Node 18+ and Python 3 with numpy.

## Retrain with new recordings

1. In the game, play 1v1 matches vs the CPU with **Record my plays** on, then **Download recordings** (vs-CPU setup screen). Keep the settings the same in every match.
2. Build the training set: the situation (`salFeatures`) at every moment of play, and the keys pressed next.
   ```
   node build_dataset.js path/to/bighead-plays-YYYY-MM-DD.json data
   ```
3. Train the network to press what the player pressed (behaviour cloning). First keep one match out to check it:
   ```
   python train_bc.py data copy_test.json
   ```
   Then train on everything:
   ```
   python train_bc.py data copy.json --holdout -2
   ```
4. Check how the copy plays (vs Expert), and search the CPU settings (Expert reflexes near the ball, speed, decision rate). Each candidate plays the copy and Expert:
   ```
   node sim.js copy.json 10
   node search.js copy.json 8 0 1
   ```
5. Put the network and the chosen settings into the game:
   ```
   node export.js copy.json '{"reflex":"near","nearPx":140,"speed":1.04,"dt":0.016666666666666666}'
   ```
6. Confirm the CPU exactly as the game ships it:
   ```
   node confirm.js copy.json 20 expert
   node confirm.js copy.json 20 copy
   ```

Recordings and datasets are personal play data: keep them out of the repository.

## Files

| File | What it does |
|---|---|
| `game_vm.js` | Loads the game's script in Node with a stubbed browser |
| `build_dataset.js` | Recordings → `X.f32` (situations), `Y.i8` (move, jump, kick, sprint), `M.i16` (match) |
| `train_bc.py` | numpy MLP (37 → 64 → 64 → 6, tanh), Adam, held-out match report |
| `sim.js` | Simulated 1v1 matches, a network or a CPU level on each side |
| `search.js` | Grid search over the CPU's settings |
| `export.js` | Writes the network into `index.html` as `SAL_NET` |
| `confirm.js` | Plays the shipped Salvador CPU against Expert or the copy |

`sim.js` also counts own goals (`ownGoals`, blue then red): goals where the defending side touched the ball last. The defending settings in `SAL_NET.cfg` are `defend` (run back goal-side), `reserve` (stamina % kept for defending), `guard` (look ahead to avoid own goals) and `gHz` (look-aheads a second). Pass them to `sim.js` like the other settings, e.g. `node sim.js copy.json 10 '{"guard":1,"defend":1,"reserve":40,"gHz":120}'`.
