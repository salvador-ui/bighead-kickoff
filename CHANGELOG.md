# Changelog

## Unreleased (v6)

### New
- **Elo 2000 and Elo 2200 bots** in Play vs CPU (and anywhere else bots are picked): the same bots as on the Ranked ladder, between Expert and Salvador. These matches don't change your rating. The ratings were measured 1v1 with ranked settings, so they are only a guide with other settings.

## v5.1.0 (2026-12-10)

### New
- **👤 Accounts (optional)**: your rating, hours and a record of every match can now live on your
  own server, so they survive a wiped browser and follow you between computers. **Every finished
  match is recorded** — vs CPU, local, and online as host or guest — with the players (bots
  included), the match settings and the score. The new **Account** panel on the main menu logs
  in or creates an account; logging in imports your current local rating as the starting one.
  - The server is `account_server.py`: one file, only Python's standard library, data in one
    SQLite file you can back up by copying. The server computes the rating itself from the
    ranked results it is sent (same Elo rules as the game), so results recorded offline sync
    later without breaking anything. See [ACCOUNTS.md](ACCOUNTS.md).
  - Nothing changes without a server: with no account, or when the server is unreachable, the
    game works exactly as before and results sync when it's back.

## v5.0.0 (2026-12-09)

Everything from the separate 4.x branches in one version: LAN mode (v4.3.1), controller support (v4.4.0), and the slide tackle and keeper kick (v4.5.0), plus a ranked mode.

### New
- **🏆 Ranked** (main menu): a rating (Elo) that shows how good you are. You play 1v1 against a ladder of 22 bots, one every 100 points from **CPU 600** up to **Salvador (2735)**. Each bot's rating was measured from about 2,300 bot-vs-bot matches, so only your rating moves.
  - Before each match you pick an opponent: much easier (−200), easier (−100), even, harder (+100) or much harder (+300). Each one shows your chance to win and how many points you win or lose. Beating a stronger bot gives more.
  - You start at 1000 (the Normal CPU). Your first 5 matches are placement matches, and your rating moves faster in them.
  - Tiers by the CPU you match: Bronze, Silver (Normal), Gold (Hard), Platinum (Expert), Diamond (between Expert and Salvador), Champion (Salvador).
  - Ranked matches always use the same settings: 1v1, Classic field, 2:00, sprint and double jump on, Normal jumps, no slide tackle, keeper kick or ball path guide. They can't be changed mid-match. Leaving before full time (or closing the tab) counts as a loss.
  - The full-time screen shows your new rating, and the Ranked screen shows your last matches. Your rating is kept in your browser.
- **Bots between the levels.** Ranked bots can sit anywhere between Easy, Normal, Hard and Expert. Above Expert they play as Salvador part of the time. The tools that measured them are in `tools/elo`.

### Fixed
- The Salvador training tools load the game again (the LAN code needed `location`, which Node doesn't have).

## v4.5.0 (2026-12-09)

### New
- **Slide tackle** (a match setting, off by default). Press `Q` (player 2: `.` or `Numpad 1`, controller: `B`) on the ground for a feet-first slide. It pokes the ball on along the ground and stuns an opponent it reaches on the ground for about a second. Jumping dodges it. You need a moment to get up afterwards, and about a second before the next slide.
- **Keeper kick** (a match setting, off by default). With the ball in your own box and close to you, press `F` (player 2: `'` or `Numpad 2`, controller: `Y`) to catch it. While you hold it nobody can take it or push you off it. `◀` `▶` tilt the arc, and you hold the keeper key (or kick) to charge and let go to kick. An arrow, a power gauge and a dotted landing line show where it's going. After 5 seconds it kicks itself. A fire shot can't be caught.
- **Fire keeper kick.** With a full power meter, the keeper kick is a fire shot, and a faster one than a normal fire shot: 1100 to 1500 px/s by the power you charge (a normal fire shot goes about 1000). It uses up the meter and stuns any opponent it hits, like any fire shot, and it **goes through the first opponent it hits** at full speed, still on fire. The next one it hits stops it as a normal fire shot does. The arrow and landing line turn orange, and the line shows GOAL when it would go in.
- The host turns both on or off on the setup screen, in the online lobby, or mid-match with `P` / ⚙.
- The CPU uses both moves when they're on: bots slide at an opponent dribbling at them, and catch and kick from their box (Hard and up pick the kick that goes furthest up the field).
- Both keys can be changed on the Controls screen. Replays, TAS runs and the recordings keep them (key bits 32 and 64, and sliding / holding flags).

With both settings off, matches play out exactly as in v4.4.0, so Salvador and his training data are unchanged.

## v4.4.0 (2026-12-07)

### New
- **Controller support.** Any controller the browser knows works: left stick or d-pad to move, `A` jump, `X` / `RT` kick, `RB` / `LT` sprint, `Start` to pause (or play again after a match). Up to two controllers, for player 1 and player 2. Vibration on fire shots, stuns and goals.
- **🎮 Controls screen** (main menu, or the ⚙ match settings), kept in your browser:
  - change the keys for player 1 and player 2 (up to 3 per action);
  - change the controller buttons (up to 3 per action, pause included);
  - stick sensitivity (how far you tilt before running), an optional stick-up jump with its own sensitivity, trigger sensitivity, and vibration off / low / high;
  - which player the first controller plays as;
  - a live tester for the stick and buttons.
- The key list on the main menu and the TAS bar show your own keys.
## v4.3.1 (2026-12-09)

### New
- **LAN mode for playing on the same WiFi.** Run **`Start LAN server.bat`** (or `python lan.py`) on the host's computer. Friends on the WiFi open the address it shows, such as `http://192.168.1.20:8830`, and join with the room code. The game then talks through the host's computer over the WiFi (`● ONLINE (LAN · 2 ms)`) instead of falling back to the internet relay, and it works without the internet. Friends load the host's copy of the game, so everyone plays the same version. The lobby and the main menu show the address to share.

## v4.3.0 (2026-12-07)

Salvador scores far fewer own goals, most of all in 2v2 and on big fields, and he has learned from 31 of salvador's matches instead of 8. In salvador's 8 new replays, 5 of the 8 goals in the 2v2 matches and 8 of the 57 goals in the 1v1 matches came off Salvador himself.

### Changed
- **Retrained on 31 matches** (about 200,000 moments): the 24 recordings plus 7 of the 8 new replays, on every field size and in 2v2. The 2v2 match with Moon jump is left out because its jumps follow different physics. Replays can now be used for training too.
- **Both Salvadors look out for own goals in 2v2.** Before, only the one going for the ball did. His teammate played Expert's positions with no own-goal check and kept running into the ball near his own goal. In the look-ahead, a teammate now keeps moving instead of standing still.
- **He sees slow own goals.** After his 0.8 s look-ahead, he follows the ball 2 s further. On a big field, the usual own goal was him catching a ball rolling toward his goal from up-field and knocking it in with his head or body, too far out for the look-ahead to see the goal.
- **He values getting between the ball and his goal**, so he can clear it instead of only blocking.
- **No lag when he's cornered.** When every move risked a goal (for example, the ball resting just in front of his goal), he searched 18 moves 120 times a second, which could make the game stutter. Now he keeps a move that works and checks only that one, and waits a moment after a search that found nothing. Players too far from the ball to reach it are left out of the look-ahead.
- In simulated 2-minute matches against Expert (8 each), his own goals fell from 0.6 to 0 a match in 2v2 Big, from 0.5 to 0 in 2v2 Huge, and from 2.3 to 0.6 in 1v1 Huge. He won all 32 matches (1v1 Classic 58–5, 1v1 Huge 77–19, 2v2 Big 28–3, 2v2 Huge 40–2).

## v4.2.0 (2026-12-06)

### New
- **Save a TAS run to a file.** **💾 Save file** in the TAS bar (or `Ctrl`+`S`) downloads the whole run: every frame played and the 4 savestates. **📂 Open file** in the TAS bar, **📂 Open a TAS run file** on the vs-CPU setup screen, or `Ctrl`+`O` opens it again, at the frame you saved it at. The file holds the first state and one character per frame for the keys (about 4 KB for 800 frames). Opening it plays the frames again, which rebuilds exactly the same timeline because TAS matches are seeded. A file saved in another version may play out differently, and the game says so when you open one.

## v4.1.0 (2026-12-06)

Salvador is harder to beat. In salvador's 6 recorded matches against him, salvador won 5. About half of the goals salvador scored (19 of 40) came off Salvador himself, mostly from running back into the ball. On many of the others, his sprint bar was empty.

### Changed
- **Salvador defends.** When the ball is heading for his goal, or the opponent has it in his half and he isn't between it and his goal, he sprints back to a spot goal-side of the ball.
- **He keeps sprint for that.** His own sprinting now stops when his bar drops under 40%, unless he is defending.
- **Fewer own goals.** 120 times a second, while the ball is near him or his goal is in danger, he plays the next 0.8 s ahead with the real physics. If his planned move would let a goal in, he tries other moves, jumps and kicks and switches to one that stops it.
- In 12 simulated 2-minute matches each, he beat Expert 12–0 (84–15 in goals; v4.0: 104–37), the v4.0 Salvador 12–0 (94–36), and a copy of salvador trained on all 24 of his matches 12–0 (167–24; v4.0: 136–55). His own goals against the copy fell from 20 to 2–12 per 12 matches.

## v4.0.0 (2026-12-06)

TAS mode: play the CPU frame by frame. v4.0.0 is the first release since v3.0.0, so it also includes everything in v3.1.0 to v3.3.0 below: recording your matches, replays, the ball-path guide and the Salvador CPU.

### New
- **TAS mode** (vs-CPU setup screen): a match against the CPU that starts paused and plays one 1/60 s frame at a time with the keys you hold. Step back, scrub a timeline of every frame, branch off with different keys, 4 savestates, slow motion (⅛× to 1×) and latched keys.
- **Exact ball trajectory:** the next 2 seconds, from running the match itself ahead with the CPU, with frame counts, bounces, the next touch and goals. An orange path shows where a kick pressed now would send the ball.
- Predicted paths for every player, and an info panel with positions, speeds, power, stamina and keys.

### Changed
- The match's random choices (kickoff, CPU kicks and hesitations, Salvador's sampling) go through one function, seeded in TAS mode so a state always plays out the same way. Other modes still use plain randomness.

## v3.3.0 (2026-12-06)

A CPU trained on a real player.

### New
- **Salvador CPU level.** A neural network trained on salvador's 8 recorded matches against Expert (16 minutes of play). 60 times a second it picks the keys he would press in that situation. To make it stronger than him, it uses Expert's movement within 140 px of the ball, adds Expert's kicks and jumps to its own, and runs at Expert's speed. Its own network still makes 87–92% of its run decisions.
- In 20 simulated 2-minute matches each, Salvador beat Expert 18 times (7.6–2.1 a match on average) and a copy of salvador 17 times (9.8–5.8). In his recorded matches, salvador and Expert won 4 each.
- In team games, only the bot going for the ball uses the network; its teammates play like Expert.
- **Training tools** in `tools/salvador`: build a dataset from downloaded recordings, train the network (numpy), play simulated matches, search the CPU's settings, and export the network into the game. See its README to retrain with more matches.

## v3.2.0 (2026-12-06)

Replays, and a ball-path guide.

### New
- **Replays.** Every match is recorded: vs CPU, local, and online (host or guest). Each replay stores the ball, every player and their keys 30 times a second, plus the match's sounds and effects. The newest 20 are kept in the browser. Open them from **📼 Replays** on the main menu, or **▶ Watch replay** on the full-time screen.
- **Replay viewer:** play, pause, seek, frame step, and speeds from ¼× to 4×. Overlays for the ball's real path (past and next 1.5 s), player trails and each player's keys. Camera choices: auto, follow the ball, spectate any player (or click them), or a freecam with drag, wheel zoom and WASD / Q / E.
- **Export video:** records a replay as a 1920×1080 video with the game's sound (MP4 where supported, otherwise WebM), in real time.
- **Replay files:** download a replay as a file and open one from a file.
- **Ball path setting** (setup screen and ⚙, separate on each computer): Off, Path, or Path + my kick. It draws where the ball will go, using the game's own physics, with bounce marks and a GOAL marker. "My kick" adds where your kick would send it when the ball is in reach.

### Changed
- All game sounds go through one volume node, so a video export can record them.

## v3.1.0 (2026-12-06)

Record your matches so a CPU can be trained on how you play.

### New
- **Record my plays** (vs-CPU setup screen, on by default). Records your 1v1 matches against the CPU in your browser: your keys 120 times a second, and the ball, you and the CPU 60 times a second. A match you leave early is kept if it had at least 20 seconds of play. The full-time screen says when a match was recorded.
- **Download recordings** saves every recorded match as one JSON file. **Delete all** erases them. Nothing is uploaded.

## v3.0.0 (2026-12-04)

Sprint, double jump, adjustable jump height, and a much tougher CPU.

### New
- **Sprint.** Hold the sprint key while running for 45% more speed: `Shift` or `E` for Player 1, `Right Shift`, `/` or `Numpad 0` for Player 2. Sprinting uses a blue stamina bar that lasts about 1.2 seconds and refills after a short pause. The bar shows in the scoreboard in 1v1, and under each name tag in team and online games. **Sprint: On/Off** is a match setting (on by default).
- **Double jump.** Press jump again in the air for a second jump. **Double jump: On/Off** is a match setting (off by default).
- **Jump height:** Low, Normal, High or Moon (0.6×, 1×, 1.5× and 2.2× the normal height). The stadium roof now stops players as well as the ball.
- **Change settings in the middle of a match:** press `P` or the ⚙ button in the top-right corner to change sprint, double jump and jump height.
  - **Online:** the host's changes reach everyone straight away, with a notice on screen. Guests see the current values.
  - **Offline:** the match pauses while the panel is open.
- **Expert CPU level** (bots named "Master"). Expert reacts faster, reads the ball further ahead, runs slightly faster, and picks its shots: it shoots when the shot would go in, when an opponent is closing in, or to clear its own box. Otherwise it dribbles closer first, and it saves a full fire shot for a shot that's on target.
- Bots use sprint (Normal and up) and double jump (Hard and up) when those are on.

### Changed
- **Hard is harder:** it now saves its fire shot for a shot that's on target, and sprints to the ball.
- Player 2's `Right Shift` is now the sprint key instead of a kick key. Player 2 kicks with `↓` or `Enter`.
- In simulated 1v1 matches against a scripted stand-in player, Expert won 16–0, Hard won 21–5 and Normal drew 13–13. Expert beat Hard 10–1.

## v2.1.0 (2026-12-04)

Online play feels much less laggy for guests, especially on WiFi.

### Improved
- **Your own player responds instantly when you're a guest.** Your computer moves your player as soon as you press a key, instead of waiting a round trip for the host. If the host's position differs, the difference is eased out; a big one (a kickoff, a collision) snaps to the host's position.
- **Other players and the ball move smoothly** instead of stuttering when WiFi delivers snapshots unevenly. Guests draw them a little in the past and blend between snapshots; the delay adapts to the connection (about 25 ms on a good one).
- Your own jump and kick sounds play straight away, without a second copy from the host.

## v2.0.0 (2026-12-04)

Team play, bigger fields and a proper online lobby.

### New
- **Team modes from 1v1 up to 5v5.** Bots fill any spot without a human.
- **Field size setting:** Auto, Classic, Wide, Big and Huge. Auto picks a bigger field for bigger teams.
- **Scrolling, zooming camera** on fields wider than the screen. It keeps the ball and your player in view, and zooms out (showing sky, floodlights and the stadium roof) when they're far apart.
- **Minimap**, plus an arrow at the screen edge when the ball is off screen.
- **Match setup screen** for vs CPU and local play: team size, field, match length (1–5 minutes) and bot level. Settings are remembered.
- **Local co-op:** Player 2 can team up with Player 1 against bots, or play against them.
- **Team AI:** each team sends one player to the ball, keeps one bot in goal, and spreads the others between goal and ball. In team games, bots dribble forward and shoot when in range.
- **Each player has their own look** (hair, skin, shirt number), so teammates are easy to tell apart. Name tags and power bars float over heads in team and online games, with a marker over your own player.
- **Online lobby for up to 10 players.**
  - The host picks team size, field, match length and bot level.
  - Players can switch team in the lobby, and the host's lobby shows each guest's ping.
  - Players can join in the middle of a match by taking a bot's spot, and a bot takes over when someone leaves.
  - After a match, the host can start a rematch or go back to the lobby.
- **On-screen notices** when players join or leave mid-match.
- The version number is shown in the menu.

### Changed
- **Headers now send the ball on toward the other goal**, like the reference game, instead of straight up. This stops two players juggling the ball into the roof.
- Online snapshots go out at 30 per second when there are more than two guests or anyone is on the relay, and 60 per second otherwise.
- Bot names show their level (Rookie, Pro, Legend).

### Included from the lag fix (previously unreleased)
- On direct connections, snapshots, inputs and pings use an unreliable WebRTC channel, so a lost WiFi packet no longer stalls everything behind it.
- Sequence numbers drop late or out-of-order messages. Sound and goal events are repeated for half a second so none get lost.
- Guests send key presses instantly.
- The HUD shows the ping.

## v1.x (unreleased, before 2026-12-04)

- **1.3**: online lag fix (fast channel, sequence numbers, instant input, ping display).
- **1.2**: relay fallback through a public MQTT broker, so online play works when direct WebRTC is blocked.
- **1.1**: step-by-step connection status with timeouts. The match keeps running when the host's window is in the background.
- **1.0**: first version. 1v1 head soccer with physics tuned to the reference footage, vs CPU, local 2 players, and online play over PeerJS.
