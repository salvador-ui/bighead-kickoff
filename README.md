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

Both players need the file and an internet connection. Nothing else is needed: no accounts, port forwarding or shared network.

- **Host** runs the actual match and sends the guest a snapshot of the game many times a second. A snapshot holds the ball, both players, the score, the timer and the sound/effect events.
- **Guest** sends only its key presses, and draws whatever the host sends.

The game connects in one of two ways. The HUD shows which one is in use.

1. **Direct (WebRTC, through [PeerJS](https://peerjs.com/))**: the browsers connect straight to each other, with the lowest lag (60 snapshots/s). Many home routers and almost all mobile networks block this, though. The free public relay (TURN) servers that used to work around that have shut down.
2. **Relay (fallback)**: if the direct connection hasn't opened within about 6 seconds, the guest switches automatically to a free public MQTT broker ([HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/), with test.mosquitto.org and EMQX as backups). The broker is reached over secure WebSockets, the same kind of connection any website uses, so it works on any network that can open web pages. It adds roughly 25 ms each way and sends 30 snapshots/s.

The host listens on both at once, so the guest connects whichever way works.

On a direct connection, snapshots, inputs and pings go over a separate WebRTC channel that never resends lost packets or holds newer ones back, which avoids stutter when WiFi drops a packet. Every message has a sequence number, so late or out-of-order ones are ignored. Sound and goal events are repeated in the snapshots for half a second, so a lost packet can't drop one. The guest sends its keys the moment they change. The HUD shows the round-trip ping in milliseconds. The relay is a public broker, so don't treat game traffic as private. It only contains positions, scores and names.
