# Bighead Kickoff

Big-head street soccer in a single HTML file, from 1v1 up to 5v5. It has no build step and no install.

**Play:** https://salvador-ui.github.io/bighead-kickoff/

**Download:** get the latest `bighead-kickoff-vX.Y.Z.html` from [Releases](https://github.com/salvador-ui/bighead-kickoff/releases/latest) and open it in a browser. The changes in each version are listed in [CHANGELOG.md](CHANGELOG.md).

## Modes

- **Play vs CPU**: you, plus bot teammates in team games, against bots. Easy, Normal, Hard, Expert, Elo 2000, Elo 2200 (two bots from the Ranked ladder) or Salvador (see below).
- **🏆 Ranked**: 1v1 against bots of measured strength, for a rating that shows how good you are (see below).
- **Local multiplayer**: two players on one keyboard, either against each other or as teammates against bots.
- **Online**: up to 10 players in one room with a 5-letter room code (see below). Bots play any empty spots.

Before each match you choose:

| Setting | Options |
|---|---|
| Team size | 1v1, 2v2, 3v3, 4v4, 5v5 |
| Field | Auto, Classic (960 px), Wide (1.5×), Big (2×), Huge (2.7×). Auto picks a bigger field for bigger teams. |
| Match length | 1, 1½, 2, 3 or 5 minutes |
| Bots | Easy, Normal, Hard, Expert, Elo 2000, Elo 2200, Salvador |
| Sprint | On / Off |
| Double jump | On / Off |
| Jump height | Low, Normal, High, Moon |
| Slide tackle | On / Off (off by default) |
| Keeper kick | On / Off (off by default) |

Sprint, double jump, jump height, slide tackle and keeper kick can also be changed in the middle of a match: press `P` or the ⚙ button in the top-right corner. Online, only the host can change them, and the changes reach everyone at once. Offline, the match pauses while the panel is open.

Fields wider than the screen get a camera that follows the ball and your player. It zooms out when they're far apart. A minimap at the bottom shows everyone, and an arrow at the screen edge points to the ball when it's off screen.

In team games, bots take roles instead of all chasing the ball. Each team sends one player to the ball, keeps one bot in goal and spreads the others between goal and ball. A bot carries the ball forward and shoots once it's in range or an opponent closes in.

## Ranked

Ranked gives you a rating (Elo) from 1v1 matches against a ladder of bots: one every 100 points, from **CPU 600** up to **Salvador (2735)**. The bots' ratings were measured beforehand from about 2,300 bot-vs-bot matches, so only your rating moves. Normal is pinned at 1000; Hard comes out at about 1490, Expert about 1840 and Salvador 2735.

| Rating | Tier | Plays about like |
|---|---|---|
| under 1000 | Bronze | Easy to Normal |
| 1000 | Silver | Normal |
| about 1490 | Gold | Hard |
| about 1840 | Platinum | Expert |
| about 2370 | Diamond | between Expert and Salvador |
| 2735 | Champion | Salvador |

Before each match you pick an opponent: much easier (−200), easier, even, harder or much harder (+300). Each shows your chance to win, and what you win or lose: with K points at stake, a win gives K × (1 − chance) and a loss costs K × chance. K is 64 in your 5 placement matches, 40 up to your 15th, then 24. You start at 1000.

Ranked matches always use the same settings (1v1, Classic field, 2:00, sprint and double jump on, Normal jumps, no slide tackle, keeper kick or ball path guide), so ratings stay comparable. Leaving before full time counts as a loss.

The bots between levels interpolate every CPU tuning value (reaction time, how far ahead they read the ball, kick chance, speed, sprinting, hesitation) between Easy, Normal, Hard and Expert. Above Expert they play as Salvador part of the time, in stretches of 1 to 2.5 seconds. A faster, quicker Expert hardly gets stronger, and even a Salvador at 0.62× speed beats Expert, so mixing in Salvador is what fills the gap. How they were measured: [tools/elo](tools/elo/README.md).

## Salvador: a CPU trained on a real player

**Salvador** is a CPU level trained on salvador's own recorded matches. A small neural network looks at the match 60 times a second and picks the keys to press: left, right or neither, jump, kick and sprint. It learned this from what salvador pressed in each situation in his matches against Expert.

On its own, that copy of salvador loses to Expert. So the Salvador CPU combines it with Expert's reflexes. Its own network decides where it runs. Within 140 px of the ball, it moves with Expert's reading of the ball. Expert's kicks and jumps are added to its own, and it runs at Expert's speed. In simulated matches, 87–92% of its run decisions are still the network's own. These settings were picked by playing simulated matches against the copy of salvador and against Expert, and keeping the strongest. Over 20 simulated 2-minute matches each, it beat Expert 18 times (7.6–2.1 a match on average) and the copy of salvador 17 times (9.8–5.8). In his 8 recorded matches, salvador and Expert won 4 each.

Since v4.1 he also defends. When the ball heads for his goal, or the opponent has it in his half and he isn't goal-side, he sprints back between the ball and his goal. He stops sprinting under 40% stamina so there is some left for that. And while the ball is near him he plays the next 0.8 s ahead with the real physics, so he can drop a move that would knock the ball into his own net. Against the v4.0 Salvador he won 12 simulated matches out of 12 (94–36 in goals).

In team games, only the bot going for the ball uses the network; its teammates play like Expert bots. The training tools are in [tools/salvador](tools/salvador/README.md), and the model can be retrained with more matches.

## Replays

Every match you play is saved as a replay: vs CPU, local, and online, whether you host or join. Open **📼 Replays** on the main menu, or press **▶ Watch replay** on the full-time screen after a vs-CPU or local match. The newest 20 are kept in your browser.

In the replay viewer:

- **Play, pause, seek** with the bar, or `Space`, `J` / `L` (±5 s), `,` / `.` (one frame) and `[` / `]` (speed).
- **Speed:** ¼×, ½×, 1×, 2× or 4×.
- **Ball path** shows where the ball has been (white) and where it actually goes next (yellow).
- **Trails** show each player's movement over the last 2 seconds.
- **Keys** shows the keys each player is holding. Replays recorded online as a guest work the keys out from how each player moved, because the host doesn't send them.
- **Camera:** Auto (like in the match), follow the ball, spectate any player (or click them), or **Freecam**: drag to pan, mouse wheel to zoom, `WASD` / arrows to move, `Q` / `E` to zoom. `C` cycles cameras.
- **🎬 Export video** records the replay from where you are to the end as a 1920×1080 video with sound (MP4 in Chrome and Edge, WebM elsewhere). It records in real time, so keep the tab open and in front until it finishes.
- **⬇** saves a replay as a file you can share. **📂 Open a replay file** plays one.

## Ball path

**Ball path** (setup screen, or ⚙ during a match) draws where the ball is going, redrawn after every hit, bounce and post. It shows bounce marks, and a **GOAL** marker when it's heading in. **Path + my kick** also shows where your kick would send it whenever the ball is in reach of your foot, in orange when it would be a fire shot. It's a setting on each computer, so online, every player chooses their own.

## TAS mode (frame by frame)

**🔬 TAS mode** on the vs-CPU setup screen starts a match against the CPU that you play one frame at a time, like a tool-assisted speedrun. It starts paused.

- **Frames:** a frame is 1/60 s. `→` (or `.`) plays the next frame with the keys you're holding (`A` `D` `W` `Space` `Shift`), and `←` (or `,`) steps back. Hold them to repeat. `Enter` plays and pauses at ⅛×, ¼×, ½× or 1× (`[` / `]`).
- **Hold keys** on the bar latch a key for every frame, so you don't have to hold several keys while stepping.
- **Timeline:** every frame is kept (over 3 minutes), so you can scrub back with the slider. Stepping forward with different keys starts a new branch from there. With the same keys, or with **Follow rec** (`R`) on, it moves along the frames already played.
- **Savestates:** `Shift`+`1`–`4` saves, `1`–`4` loads (or the Save / Load buttons).
- **Save a run to a file:** **💾 Save file** (or `Ctrl`+`S`) downloads the whole run: every frame you played and the 4 savestates. Open it later with **📂 Open file** in the TAS bar, **📂 Open a TAS run file** on the vs-CPU setup screen, or `Ctrl`+`O`. The file keeps the first state and the keys of every frame, so it's small (a few KB), and opening it plays the frames again to rebuild the exact timeline. A long run takes a few seconds to open.
- **Trajectory** (`T`): where the ball has been (white) and where it really goes in the next 2 seconds (yellow). It runs the match itself ahead, CPU included, so it's exact as long as you keep holding the same keys. Numbers on the path count frames from now. It marks bounces, who touches the ball next, and a GOAL when it goes in.
- **If I kick:** when a kick pressed now would reach the ball, an orange path shows where it would go.
- **Players** (`G`): each player's path for the next 2 seconds, with ghost heads ½ s and 1 s ahead.
- **Info** (`I`): positions and speeds of the ball, you and the CPU, power and stamina, the keys each of you holds, and what happens next.

The match's randomness (the kickoff, the CPU's choices) is seeded in TAS mode, so a state always plays out the same way. TAS matches aren't recorded for training and aren't saved as replays.

## Recording your plays

The vs-CPU setup screen has a **Record my plays** switch (on by default). While it's on, every 1v1 match you play against the CPU is recorded in your browser: the keys you pressed (120 times a second) and the positions and speeds of the ball, you and the CPU (60 times a second). Team games aren't recorded, and neither is a match with under 20 seconds of play.

**Download recordings** saves them all as one `bighead-plays-YYYY-MM-DD.json` file, and **Delete all** erases them. Recordings stay in your browser until you download them. Nothing is uploaded. The recordings are used to train a CPU that plays like a specific player.

## Accounts (optional)

**👤 Account** on the main menu connects the game to a small server on your own computer: your
rating, your hours in matches and a record of every match you finish — vs CPU, local, and online
as host or guest, with the players, the settings and the score — are kept there instead of only
in the browser. A rating on the server survives a wiped browser (school computers) and follows
you between computers, and results played while the server is down sync when it's back. The
server is one Python file with no dependencies, and the data is one SQLite file. See
[ACCOUNTS.md](ACCOUNTS.md). Without an account nothing changes.

## Controls

| | Move | Jump | Kick | Sprint | Slide | Keeper | Emotes |
|---|---|---|---|---|---|---|---|
| Player 1 / solo / online | `A` `D` | `W` | `Space` / `S` | `Shift` / `E` | `Q` | `F` | `1`–`4` |
| Player 2 (local) | `←` `→` | `↑` | `↓` / `Enter` | `Right Shift` / `/` / `Numpad 0` | `.` / `Numpad 1` | `'` / `Numpad 2` | `7`–`0` |

Playing solo or online, either set of keys works. Press `P` for match settings, and `Esc` to go back to the menu or leave a room.

### Controllers and custom keys

Plug in any controller the browser knows (Xbox, PlayStation, Switch Pro and most USB pads) and press a button on it. The left stick or the d-pad moves you, `A` jumps, `X` or `RT` kicks, `RB` or `LT` sprints, `B` slides, `Y` is the keeper key, and `Start` pauses (or plays again after a match). The first controller plays as player 1 and a second one as player 2. Solo and online, either one plays you.

**🎮 Controls** on the main menu (or in the ⚙ match settings) changes all of it, and is kept in your browser:
- **Keyboard:** up to 3 keys for each action, for player 1 and player 2. Click a box and press a key. `Backspace` clears it and `Esc` cancels. A key you pick moves away from any other action it had. `P`, `Esc` and the emote keys stay as they are.
- **Controller:** up to 3 buttons for each action, including pause. Click a box and press the button.
- **Stick sensitivity:** how far you tilt the stick sideways before you run (5–90%, 30% by default). Higher sensitivity runs with a smaller tilt.
- **Stick up to jump** (off by default), with its own sensitivity.
- **Trigger sensitivity:** how far `LT` / `RT` must be pulled to count as pressed.
- **Vibration:** off, low or high, on fire shots, stuns and goals.
- **First controller:** player 1 or player 2, for local games.
- A live tester shows the stick, where it starts to count, and what the game reads.

Every input is still on or off: tilting the stick further doesn't run faster. So replays, online play and the recordings used to train Salvador work the same whichever way you play.

**Sprint** (hold while running) gives 45% more speed for about 1.2 seconds, and the blue stamina bar refills after a short pause. With **double jump** on, press jump again in the air.

**Slide tackle** (when the host turns it on): press the slide key on the ground for a feet-first slide toward where you're running, or toward the other goal. It knocks the ball on along the ground and stuns any opponent it reaches on the ground for about a second. Jumping dodges it. You need a moment to get up afterwards, and about a second before the next slide.

**Keeper kick** (when the host turns it on): with the ball in your own box (190 px out from the goal line) and close to you, press the keeper key to catch it. While you hold it nobody can take it or push you, and a fire shot can't be caught. `◀` `▶` tilt the arc (toward the other goal is flatter, away is higher). Then hold the keeper key or kick: the power sweeps up and down, and you let go to kick. A dotted line shows where the ball will land. After 5 seconds it kicks itself. With a full power meter the keeper kick is a **fire shot**, faster than a normal one (1100–1500 px/s against about 1000): it uses up the meter and stuns anyone it hits, goes straight through the first opponent in its way, and the arrow and line turn orange. The CPU uses both moves too when they're on.

Touching the ball fills your **power meter**. When it's full, your next kick is a **fire shot** that stuns any opponent it hits. Headers send the ball on toward the other goal.

If the score is tied at full time, the next goal wins.

## Physics

The physics constants were tuned by measuring frame-by-frame footage of arcade head-soccer play. The result is:

- a floaty ball: low gravity (560 px/s²) with light air drag
- short, snappy jumps: about 100 px high, peaking in 0.34 s
- tall goals
- kicks of about 600 px/s

The simulation runs at a fixed 120 Hz timestep on its own timer, so a match keeps running even when the host's window is in the background. All the tunable values are at the top of the script.

## Playing on the same WiFi (LAN)

Opening `index.html` directly works for online play, but on the same WiFi it often ends up on the internet **relay**: browsers hide each computer's WiFi address from the other, and many routers and firewalls then stop the direct connection. Everything then goes out to a public server and back, which is enough lag to make headers and fire shots miss.

For the lowest lag, the host runs the LAN server, which needs Python:

1. On the host's computer, double-click **`Start LAN server.bat`** (or run `python lan.py`). It opens the game at `http://localhost:8830` and prints the address for friends, such as `http://192.168.1.20:8830`. Leave its window open while you play.
2. The first time, Windows asks whether Python may use the network: allow it on **private networks**. Your WiFi must be set to *Private* in Windows (Settings → Network & internet → Wi-Fi → your network).
3. The host clicks *Host online*. The lobby shows the address for friends too.
4. Friends on the same WiFi open that address in their browser (no file needed: they get the host's copy, so everyone has the same version), click *Join online* and type the room code.

The HUD shows `● ONLINE (LAN · 2 ms)`. Messages go between the browsers through the host's computer over the WiFi, in a few milliseconds, and it works without the internet. Friends who aren't on the WiFi can still join the same room the usual way. Use `python lan.py 8831` for another port.

### Playing over a USB cable (two computers)

A direct cable between two computers beats the WiFi: it is its own private little network with a steady connection and a couple of milliseconds of delay, no router in between. The LAN mode above works over any such link — the friend just needs to reach the host's server.

What works as the "cable":

- A **Thunderbolt / USB4 bridge**: connect two computers that have Thunderbolt or USB4 ports with a Thunderbolt/USB4 cable. Windows calls it Thunderbolt networking.
- A **USB data-link / transfer cable** — the kind with a little chip box in the middle. It shows up as a network adapter ("Remote NDIS", "USB Ethernet").
- **Two USB-Ethernet adapters**, or any two Ethernet ports, joined by one Ethernet cable.

A plain USB hub does **not** join two computers (a hub hangs devices off one computer), and a simple USB-A to USB-A cable without electronics does nothing. The two ends just have to end up as a network.

**Three or more computers:** the server happily holds a whole room (up to 10 players) — only the wiring is the question. A cheap Ethernet **switch** (or spare ports on a router) is the clean way: every computer plugs into it — directly, or through a USB-Ethernet adapter — the host runs the LAN server, and everyone opens the host's address. Daisy-chaining computer → computer → computer over USB/Thunderbolt does not work: Thunderbolt networking links exactly two computers, and Windows does not forward traffic between two networks by default. (The stubborn alternative is Internet Connection Sharing on the middle computer — it works, but a switch is cheaper, simpler and just as fast. A full step-by-step guide for the daisy chain is in **`Cable daisy chain guide.md`**.) Mixing is fine too: some players on the cable/switch, others on the WiFi.

Setup:

1. Connect the cable before starting. Windows gives both ends a `169.254.x.x` link-local address by itself — that is fine and needs no internet. (If it does not connect, set the two adapters to fixed IPs, e.g. `192.168.111.1` and `192.168.111.2`, mask `255.255.255.0`.)
2. The host double-clicks **`Start LAN server.bat`** (or **`Play multiplayer.bat`**). The console lists a **Cable (USB/Thunderbolt link)** address when it finds such an adapter.
3. The friend opens that cable address in their browser, clicks *Join online* and types the room code. The lobby shows the cable address first and the WiFi one second; the cable one has the lowest delay.
4. If the friend cannot open the address, let Python through the firewall for **both private and public networks** — Windows treats a cable link as a public network.

## How online play works

Everyone needs the file and an internet connection. Nothing else is needed: no accounts, port forwarding or shared network.

- The **host** clicks *Host online* and gets a room code. In the lobby, the host picks team size, field, match length and bot level, then starts the match.
- **Guests** click *Join online* and type the code. Each guest joins the team with fewer players and can switch team in the lobby.
- Players can also join in the middle of a match. They take over a bot's spot, and if someone leaves, a bot takes over theirs.
- The host runs the actual match and sends everyone a snapshot of the game many times a second. A snapshot holds the ball, every player, the score, the timer and the sound/effect events.
- Guests send only their key presses, and draw whatever the host sends. Each computer has its own camera.

Each guest connects in one of three ways. The HUD shows which one is in use and the ping.

1. **Direct (WebRTC, through [PeerJS](https://peerjs.com/))**: the browsers connect straight to each other, with the lowest lag (60 snapshots/s with one or two guests). Many home routers and almost all mobile networks block this, though. The free public relay (TURN) servers that used to work around that have shut down.
2. **Relay (fallback)**: if the direct connection hasn't opened within about 6 seconds, the guest switches automatically to a free public MQTT broker ([HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/), with test.mosquitto.org and EMQX as backups). The broker is reached over secure WebSockets, the same kind of connection any website uses, so it works on any network that can open web pages. It adds roughly 25–40 ms each way.

3. **LAN**: only when the game was opened from the host's LAN server (see above). The guest tries it first, through the server's WebSocket, at full snapshot rate.

The host listens on all of them at once, so each guest connects whichever way works, and different guests can use different ways. Snapshots go out 30 times a second when there are more than two guests or anyone is on the relay.

On a direct connection, snapshots, inputs and pings go over a separate WebRTC channel that never resends lost packets or holds newer ones back. This avoids stutter when WiFi drops a packet. Every message has a sequence number, so late or out-of-order ones are ignored. Sound and goal events are repeated in the snapshots for half a second, so a lost packet can't drop one. Guests send their keys the moment they change. The host's lobby shows each guest's ping.

Guests also hide the lag on their own screen. A guest moves its own player locally the moment a key is pressed, then eases toward the host's position as snapshots confirm it. Everything else (the ball and the other players) is drawn slightly in the past, blending smoothly between snapshots. The delay grows when snapshots arrive unevenly and shrinks when they don't.

The relay is a public broker, so don't treat game traffic as private. It only contains positions, scores and names.
