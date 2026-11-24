# Bighead Kickoff

A 1v1 big-head street soccer game in a single HTML file. It has no build step and no install. Open `index.html` in a browser to play.

## Modes

- **Local 2 players**: two players share one keyboard.
- **vs CPU**: Easy, Normal or Hard. The CPU predicts where the ball will land and moves to intercept it.
- **Online**: peer-to-peer over WebRTC with a 5-letter room code (see below).

## Controls

| | Move | Jump | Kick | Emotes |
|---|---|---|---|---|
| Player 1 / solo | `A` `D` | `W` | `Space` / `S` | `1`–`4` |
| Player 2 | `←` `→` | `↑` | `↓` / `Enter` | `7`–`0` |

Press `Esc` to go back to the menu.

Touching the ball fills your **power meter**. When it's full, your next kick is a **fire shot** that stuns any player it hits.

A match lasts 90 seconds. If the score is tied at full time, the next goal wins.

## Physics

The physics constants were tuned by measuring frame-by-frame footage of arcade head-soccer play. The result is:

- a floaty ball: low gravity (560 px/s²) with light air drag
- short, snappy jumps: about 100 px high, peaking in 0.34 s
- tall goals
- kicks of about 600 px/s

The simulation runs at a fixed 120 Hz timestep. All the tunable values are at the top of the script.

## How online play works

- The game uses [PeerJS](https://peerjs.com/), loaded from a CDN, to open a direct WebRTC connection between two browsers.
- PeerJS's free public broker only introduces the two browsers to each other. Game data goes straight between them.
- **Host** registers the room code with the broker and runs the authoritative simulation.
- About 60 times a second, the host sends a snapshot to the guest. A snapshot holds the ball, both players, the score, the timer and the sound/effect events.
- **Guest** sends only its key presses. The guest draws whatever the host sends and fills short gaps between snapshots by moving the ball along its last known speed.
- Both players need an internet connection. On some strict networks, such as corporate or school networks or some mobile carriers, WebRTC can't connect without a TURN relay, and none is configured here.
