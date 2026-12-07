# How Salvador's brain works

As of v4.3.0 (2026-12-07).

## Overview

Salvador is a small neural network that copies salvador's key presses, wrapped in two hand-written layers: Expert's reflexes near the ball, and a look-ahead guard that stops own goals. The network has 37 inputs, two hidden layers of 64 neurons, 6 outputs and 6,982 weights (about 37 KB in the game file, as `SAL_NET` in `index.html`).

Sixty times a second, one decision runs through five steps:

1. **Read the match.** 37 numbers describe Salvador, his opponent, the ball, where the ball will be soon, and the keys he pressed last time (`salFeatures`).
2. **Run the network.** The numbers pass through the two hidden layers and come out as 6 scores (`salForward`).
3. **Turn scores into keys.** The scores become chances, and the keys are picked at random with those chances: move back, stay or forward, plus jump, kick and sprint (`salAct`).
4. **Mix in Expert's reflexes.** Expert's jump and kick timing is added, and within 140 px of the ball Expert's running replaces the network's (`salMix`).
5. **Guard.** Up to 120 times a second, he plays the next 0.8 s ahead with the game's real physics. If his keys would let a goal in, he switches to a move that doesn't (`salGuard`).

The network is the part that plays *like salvador*. The reflexes and the guard are the parts that make him *better than salvador*.

```mermaid
flowchart LR
  subgraph net[Neural network]
    direction LR
    I["37 inputs<br/>me, opponent, ball,<br/>ball path, last keys"] --> H1["Hidden layer 1<br/>64 neurons, tanh<br/>2,432 weights + biases"]
    H1 --> H2["Hidden layer 2<br/>64 neurons, tanh<br/>4,160 weights + biases"]
    H2 --> O["6 outputs<br/>back, stay, forward,<br/>jump, kick, sprint"]
  end
  O --> D["Draw keys<br/>scores become chances,<br/>keys picked at random"]
  D --> R["Expert reflexes<br/>adds jumps and kicks,<br/>runs within 140 px"]
  R --> G["Own-goal guard<br/>0.8 s look-ahead,<br/>18 moves if needed"]
  G --> K["Keys pressed<br/>network: 60 a second<br/>guard: up to 120"]
```

## The 37 inputs

The network sees 37 numbers, always from Salvador's point of view: the field is mirrored so he always attacks to the right, and "forward" means toward the opponent's goal. Each number is divided by a fixed size so most land between about −1 and 1. Gaps between players and the ball are also capped at ±3. In 2v2 or bigger, "opponent" is the opponent nearest the ball (the same one the game's CPU picks), and teammates are not inputs.

| # | Group | Input | Scaled by |
| --- | --- | --- | --- |
| 1 | Salvador | Position across the field (0 = his goal end, 1 = the opponent's end) | field width |
| 2 | Salvador | Height above the ground | ÷ 200 px |
| 3 | Salvador | Running speed (+ = forward) | ÷ 400 px/s |
| 4 | Salvador | Up/down speed (− = rising) | ÷ 600 px/s |
| 5 | Salvador | On the ground (1) or in the air (0) | 0 or 1 |
| 6 | Salvador | Kick swing left (1 = just started, 0 = not kicking; a swing lasts 0.24 s) | ÷ 0.24 s |
| 7 | Salvador | Power meter (1 = fire shot ready) | ÷ 100 |
| 8 | Salvador | Stamina for sprinting | ÷ 100 |
| 9 | Salvador | Stunned | 0 or 1 |
| 10 | Salvador | Double jump already used | 0 or 1 |
| 11 | Opponent | Position across the field | field width |
| 12 | Opponent | Height above the ground | ÷ 200 px |
| 13 | Opponent | Running speed (+ = toward the opponent's own goal) | ÷ 400 px/s |
| 14 | Opponent | Up/down speed | ÷ 600 px/s |
| 15 | Opponent | On the ground | 0 or 1 |
| 16 | Opponent | Kick swing left | ÷ 0.24 s |
| 17 | Opponent | Power meter | ÷ 100 |
| 18 | Opponent | Stunned | 0 or 1 |
| 19 | Ball | Position across the field | field width |
| 20 | Ball | Height above the ground | ÷ 300 px |
| 21 | Ball | Sideways speed (+ = forward) | ÷ 600 px/s |
| 22 | Ball | Up/down speed | ÷ 600 px/s |
| 23 | Ball | On fire (a fire shot) | 0 or 1 |
| 24 | Gaps | Ball ahead of Salvador (+) or behind him (−) | ÷ 300 px, capped ±3 |
| 25 | Gaps | How far the ball is above Salvador's head | ÷ 200 px, capped ±3 |
| 26 | Gaps | Opponent ahead of or behind Salvador | ÷ 300 px, capped ±3 |
| 27 | Gaps | Ball ahead of or behind the opponent | ÷ 300 px, capped ±3 |
| 28 | Ball in 0.2 s | Ahead of or behind Salvador | ÷ 300 px, capped ±3 |
| 29 | Ball in 0.2 s | Height above the ground | ÷ 300 px |
| 30 | Ball in 0.4 s | Ahead of or behind Salvador | ÷ 300 px, capped ±3 |
| 31 | Ball in 0.4 s | Height above the ground | ÷ 300 px |
| 32 | Ball in 0.7 s | Ahead of or behind Salvador | ÷ 300 px, capped ±3 |
| 33 | Ball in 0.7 s | Height above the ground | ÷ 300 px |
| 34 | Last decision | Move: −1 back, 0 stay, +1 forward | as is |
| 35 | Last decision | Jump pressed | 0 or 1 |
| 36 | Last decision | Sprint pressed | 0 or 1 |
| 37 | Last decision | Kick pressed | 0 or 1 |

The future ball positions (28–33) come from the game's ball-path code (`predictBall`): the ball's own physics run ahead with bounces off the ground, walls and crossbars, ignoring players.

Before entering the network, each input has its average over the training data subtracted and is divided by its spread (standard deviation), so every input arrives on a similar scale. These averages and spreads are saved with the weights (`mu`, `sd`).

## The hidden layers: 64 and 64

"64, 64" means two hidden layers of 64 neurons each, between the 37 inputs and the 6 outputs. A neuron is one small formula: it multiplies every number from the layer before by its own weight, adds them up with one extra number (its bias), and squashes the total into the range −1 to 1 with tanh.

```
neuron = tanh(b + w1·x1 + w2·x2 + … + wn·xn)
```

| Layer | Neurons | Each neuron reads | Weights | Biases | Squash |
| --- | --- | --- | --- | --- | --- |
| Hidden 1 | 64 | all 37 inputs | 2,368 | 64 | tanh |
| Hidden 2 | 64 | all 64 neurons of hidden 1 | 4,096 | 64 | tanh |
| Output | 6 | all 64 neurons of hidden 2 | 384 | 6 | none |
| **Total** | **134** | | **6,848** | **134** | |

Weights plus biases make 6,982 adjustable numbers. One decision is 6,848 multiply-and-adds, about 411,000 a second at 60 decisions a second, which takes well under a millisecond.

No one tells the hidden neurons what to look for. Training sets their weights, and each ends up responding to some mix of the inputs, such as "ball dropping toward my head" or "opponent between me and the ball". Hidden 2 combines those into higher-level situations that the outputs turn into keys. The tanh squash is what lets the network learn curved rules ("jump only when the ball is close *and* high") instead of only straight-line sums.

## The 6 outputs

The network ends in 6 scores: three that compete to choose the run direction, and three on/off chances for jump, kick and sprint. Scores are turned into chances, and the keys are drawn at random with those chances, so Salvador varies his play the way a person does instead of repeating the same move.

| # | Output | Turned into a chance by | Becomes |
| --- | --- | --- | --- |
| 1 | Move back (toward his own goal) | softmax over outputs 1–3: the three chances add up to 100% | left or right key, depending on which side he plays |
| 2 | Stay | softmax over outputs 1–3 | no run key |
| 3 | Move forward (toward the opponent's goal) | softmax over outputs 1–3 | left or right key |
| 4 | Jump | sigmoid: 0% to 100% on its own | jump key |
| 5 | Kick | sigmoid | kick key (counts only as a fresh press) |
| 6 | Sprint | sigmoid | sprint key |

For example, scores of 2.0, 0.5 and −1.0 for back, stay and forward become chances of about 79%, 18% and 4%. A jump score of 0 is a 50% chance; +3 is 95%.

The network decides every 1/60 s; the game's physics steps every 1/120 s. Between decisions Salvador keeps holding the same run, jump and sprint keys, but never repeats a kick. His decision is also fed back as inputs 34–37 next time, which keeps his runs smooth instead of flickering.

The saved settings (`SAL_NET.cfg`) allow other choices: always take the highest score instead of drawing at random (`greedy`, off), sharpen or flatten the chances (`temp`, 1), and nudge the jump, kick or sprint chances up or down (`jb`, `kb`, `sb`, all 0).

## Training

The network was trained to press the keys salvador pressed in the same situations (behaviour cloning), on 201,660 moments from 31 of his matches. On a match it never saw, it picks the same run direction as salvador 96% of the time.

**The data.** Every 1/30 s of open play in a match is one moment: the 37 inputs, and the keys salvador pressed right after. Moments while he was stunned are left out, since keys do nothing then. The 31 matches are 24 recordings (1v1 on the Classic field, against Expert and Salvador) and 7 replays from 2026-12-07 (1v1 on Wide, Huge and Classic, and 2v2 on Big and Huge). A 2v2 replay with Moon jump height was skipped, because its jumps follow different physics.

**The method.** Every weight starts as a small random number. The trainer shows the network 512 moments at a time and measures how surprised it was by salvador's real keys (cross-entropy). It then nudges all 6,982 numbers slightly in the direction that would have made it less surprised (the Adam method). One pass over all the moments is an epoch. Training runs 60 epochs, about 23,600 nudges, with the step size shrinking toward the end. It takes a few minutes on the computer's processor, with numpy in Python.

| Setting | Value |
| --- | --- |
| Moments | 201,660 |
| Matches | 31 |
| Batch size | 512 moments |
| Epochs | 60 |
| Step size | 0.002, shrinking to 0 (cosine) |
| Weight penalty (L2) | 0.0001 |
| Starting output biases | how often salvador pressed each key overall |

**The check.** Before the final run, the network was trained once with the last match left out (a 1v1 on the Huge field), then tested on it:

| On the unseen match | Network | Guessing from overall habits |
| --- | --- | --- |
| Same run direction as salvador | 96.2% | 25.1% |
| Run-direction surprise (lower is better) | 0.163 | 1.191 |
| Sprint surprise | 0.051 | 0.599 |
| Jump surprise | 0.069 | 0.269 |
| Kick surprise | 0.054 | 0.082 |

Part of the 96% comes from inputs 34–37: most of the time a player keeps pressing what they pressed 1/60 s ago. Kicks are the hardest to copy, because they are rare, short presses. The final network was then trained on all 31 matches.

The tools are in this folder: `build_dataset.js` turns recordings and replays into moments, `train_bc.py` trains, and `export.js` writes the weights into the game as `SAL_NET`. See [README.md](README.md) for the commands.

## Around the network: reflexes, speed and the guard

The network only copies salvador. Five hand-written parts make Salvador stronger than the player he copies, and the last one, the guard, is what stops own goals.

**Expert's reflexes.** Every physics step, the game's Expert CPU also works out what it would press. Salvador jumps or kicks if either the network or Expert says so. Within 140 px of the ball, Expert's run direction replaces the network's, and he sprints if either one does. Away from the ball he runs where the network says, in salvador's style.

**Speed.** He runs 4% faster than a normal player (×1.04), the same as Expert.

**Teams.** In 2v2 and bigger, the game picks one player per team to go for the ball. Only that Salvador uses the network. His teammates play Expert's positions (keeper, midfield) and still run the guard, 30 times a second.

**Defending (since v4.1).** When the ball is heading for his goal, or an opponent has it in his half and he isn't between it and his goal, he sprints back to a spot goal-side of the ball. His own sprinting stops when stamina drops under 40%, so he keeps some for defending.

**The guard (v4.1, improved in v4.3).** 120 times a second, while the ball is within 260 px or his goal is in danger, he checks his keys:

1. **Look ahead.** He copies the whole match and plays it 0.8 s forward with the game's real physics: his planned keys, everyone else holding their current keys, no new kicks. Players more than 480 px from the ball are left out, since they can't reach it in time.
2. **Follow the ball.** If no goal happened, he follows the ball alone 2 s further, to catch a slow roll into his own net.
3. **If his plan lets a goal in, search.** He tries 18 alternatives: run back, stay or run forward; jump now, jump in 0.15 s or don't jump; kick now or don't (when the ball is within 130 px). Each is played ahead the same way.
4. **Score each outcome.** A goal against scores −100 to −60 (the sooner, the worse). A goal against only after the look-ahead scores −55. A goal for scores +30. Ending between the ball and his own goal adds +4, and the ball's distance from his goal adds up to about +25. He switches only to a move that scores clearly better than his plan.
5. **Keep what works.** A move that helps is kept for 0.15 s and checked again alone each time (1 look-ahead instead of 18). If nothing helps, he waits 0.08 s before searching again, so a hopeless spot can't overload the computer.

In simulated 2-minute matches against Expert (8 each), v4.3 scored 0 own goals a match in 2v2 on Big and Huge (v4.2: 0.6 and 0.5), and 0.6 in 1v1 on Huge (v4.2: 2.3).

## Numbers at a glance

| What | Value |
| --- | --- |
| Inputs | 37 |
| Hidden layers | 2, of 64 neurons each |
| Outputs | 6 (3 run choices, jump, kick, sprint) |
| Neurons | 134 (64 + 64 + 6) |
| Weights and biases | 6,982 (6,848 + 134) |
| Size in the game file | about 37 KB |
| Network decisions | 60 a second |
| Guard checks | up to 120 a second (teammates in 2v2: 30) |
| Guard look-ahead | 0.8 s of real physics, then 2 s of ball only |
| Training data | 201,660 moments from 31 matches |
| Same run direction as salvador, unseen match | 96.2% |
| Running speed | ×1.04 |

For scale: Stockfish's chess network has tens of millions of weights, and large language models have billions.

## Glossary

- **Neuron:** one formula that adds up weighted numbers from the layer before and squashes the total.
- **Weight:** one adjustable number saying how much one input counts for one neuron. Training sets them.
- **Bias:** a neuron's starting lean, added before the squash.
- **tanh:** the squash used in the hidden layers; it maps any total into −1 to 1.
- **Softmax:** turns several scores into chances that add up to 100%.
- **Sigmoid:** turns one score into a chance from 0% to 100%.
- **Behaviour cloning:** training a player by copying a person's key presses in the same situations.
- **Epoch:** one pass of training over all the moments.
- **Look-ahead:** playing a copy of the match forward with the game's own physics to see what a move would cause.
