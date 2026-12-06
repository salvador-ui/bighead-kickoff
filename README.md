# Bighead Kickoff

Big-head street soccer in a single HTML file, from 1v1 up to 5v5. It has no build step and no install.

**Play:** https://salvador-ui.github.io/bighead-kickoff/

**Download:** get the latest `bighead-kickoff-vX.Y.Z.html` from [Releases](https://github.com/salvador-ui/bighead-kickoff/releases/latest) and open it in a browser. The changes in each version are listed in [CHANGELOG.md](CHANGELOG.md).

## Modes

- **Play vs CPU**: you, plus bot teammates in team games, against bots. Easy, Normal, Hard, Expert or Nemesis, which learns how you play (see below).
- **Local multiplayer**: two players on one keyboard, either against each other or as teammates against bots.
- **Online**: up to 10 players in one room with a 5-letter room code (see below). Bots play any empty spots.

Before each match you choose:

| Setting | Options |
|---|---|
| Team size | 1v1, 2v2, 3v3, 4v4, 5v5 |
| Field | Auto, Classic (960 px), Wide (1.5×), Big (2×), Huge (2.7×). Auto picks a bigger field for bigger teams. |
| Match length | 1, 1½, 2, 3 or 5 minutes |
| Bots | Easy, Normal, Hard, Expert, Nemesis |
| Sprint | On / Off |
| Double jump | On / Off |
| Jump height | Low, Normal, High, Moon |

Sprint, double jump and jump height can also be changed in the middle of a match: press `P` or the ⚙ button in the top-right corner. Online, only the host can change them, and the changes reach everyone at once. Offline, the match pauses while the panel is open.

Fields wider than the screen get a camera that follows the ball and your player. It zooms out when they're far apart. A minimap at the bottom shows everyone, and an arrow at the screen edge points to the ball when it's off screen.

In team games, bots take roles instead of all chasing the ball. Each team sends one player to the ball, keeps one bot in goal and spreads the others between goal and ball. A bot carries the ball forward and shoots once it's in range or an opponent closes in.

## Nemesis: a CPU that learns how you play

Nemesis is the Expert CPU with faster reactions, plus a model of how *you* play. Every vs-CPU match you play, on any level, teaches it. So you can play Expert for a while, then switch to Nemesis and face a CPU that has studied you.

While you play, it records what you do in each situation: where the ball is, how high it is, how fast it's moving, where you are on the field, and whether someone is on you. For each, it notes whether you run forward or back, jump, kick or sprint. Nemesis bots use this to:

- **Read your shots and headers.** When you'll reach the ball first, they work out where you'll send it and stand in its path instead of running at the ball. They also time jumps to block shots coming over their head.
- **Aim where you'll be.** Their own shots go where your habits say you'll be a moment later, not where you are now.
- **Pick shots that beat you.** They shoot more from spots that have scored against you before, and less from spots where you've stopped every shot.

Older habits fade out as you play more, so it keeps up when your style changes. It skips moments when you're stunned or haven't pressed a key for 2 seconds. Local multiplayer and online matches don't teach it.

Pick **Nemesis** on the vs-CPU setup screen to see how much of your play it has studied, how often it calls your next move, a few of your habits, and your record against it. **Forget my play** erases everything it learned. The model is stored in your browser's local storage, so it stays on your computer. Online, Nemesis bots play like this against the host only, because the host is the player they have studied.

## Controls

| | Move | Jump | Kick | Sprint | Emotes |
|---|---|---|---|---|---|
| Player 1 / solo / online | `A` `D` | `W` | `Space` / `S` | `Shift` / `E` | `1`–`4` |
| Player 2 (local) | `←` `→` | `↑` | `↓` / `Enter` | `Right Shift` / `/` / `Numpad 0` | `7`–`0` |

Playing solo or online, either set of keys works. Press `P` for match settings, and `Esc` to go back to the menu or leave a room.

**Sprint** (hold while running) gives 45% more speed for about 1.2 seconds, and the blue stamina bar refills after a short pause. With **double jump** on, press jump again in the air.

Touching the ball fills your **power meter**. When it's full, your next kick is a **fire shot** that stuns any opponent it hits. Headers send the ball on toward the other goal.

If the score is tied at full time, the next goal wins.

## Physics

The physics constants were tuned by measuring frame-by-frame footage of arcade head-soccer play. The result is:

- a floaty ball: low gravity (560 px/s²) with light air drag
- short, snappy jumps: about 100 px high, peaking in 0.34 s
- tall goals
- kicks of about 600 px/s

The simulation runs at a fixed 120 Hz timestep on its own timer, so a match keeps running even when the host's window is in the background. All the tunable values are at the top of the script.

## How online play works

Everyone needs the file and an internet connection. Nothing else is needed: no accounts, port forwarding or shared network.

- The **host** clicks *Host online* and gets a room code. In the lobby, the host picks team size, field, match length and bot level, then starts the match.
- **Guests** click *Join online* and type the code. Each guest joins the team with fewer players and can switch team in the lobby.
- Players can also join in the middle of a match. They take over a bot's spot, and if someone leaves, a bot takes over theirs.
- The host runs the actual match and sends everyone a snapshot of the game many times a second. A snapshot holds the ball, every player, the score, the timer and the sound/effect events.
- Guests send only their key presses, and draw whatever the host sends. Each computer has its own camera.

Each guest connects in one of two ways. The HUD shows which one is in use and the ping.

1. **Direct (WebRTC, through [PeerJS](https://peerjs.com/))**: the browsers connect straight to each other, with the lowest lag (60 snapshots/s with one or two guests). Many home routers and almost all mobile networks block this, though. The free public relay (TURN) servers that used to work around that have shut down.
2. **Relay (fallback)**: if the direct connection hasn't opened within about 6 seconds, the guest switches automatically to a free public MQTT broker ([HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/), with test.mosquitto.org and EMQX as backups). The broker is reached over secure WebSockets, the same kind of connection any website uses, so it works on any network that can open web pages. It adds roughly 25–40 ms each way.

The host listens on both at once, so each guest connects whichever way works, and different guests can use different ways. Snapshots go out 30 times a second when there are more than two guests or anyone is on the relay.

On a direct connection, snapshots, inputs and pings go over a separate WebRTC channel that never resends lost packets or holds newer ones back. This avoids stutter when WiFi drops a packet. Every message has a sequence number, so late or out-of-order ones are ignored. Sound and goal events are repeated in the snapshots for half a second, so a lost packet can't drop one. Guests send their keys the moment they change. The host's lobby shows each guest's ping.

Guests also hide the lag on their own screen. A guest moves its own player locally the moment a key is pressed, then eases toward the host's position as snapshots confirm it. Everything else (the ball and the other players) is drawn slightly in the past, blending smoothly between snapshots. The delay grows when snapshots arrive unevenly and shrinks when they don't.

The relay is a public broker, so don't treat game traffic as private. It only contains positions, scores and names.
