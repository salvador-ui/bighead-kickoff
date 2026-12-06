# Changelog

## v3.1.0 (2026-12-06)

A new CPU level above Expert that learns how you play.

### New
- **Nemesis CPU level** (bots named "Nemesis"). It's Expert with faster reactions, plus a model of how you play, kept in your browser. Every vs-CPU match you play, on any level, teaches it. So you can play Expert, then switch to Nemesis and face a CPU that has studied you. Nemesis bots:
  - **read your shots and headers.** When you'll reach the ball first, they work out where you'll send it, going by how you usually move, jump and kick in that spot. Then they stand in its path, and time jumps to block shots coming over their head;
  - **aim their shots at where you'll be** a moment later, not where you are now;
  - **pick the shots that beat you.** They shoot more from spots that have scored on you before, and less from spots where you've stopped every shot.
- With Nemesis selected, the setup screen shows how much of your play it has studied, how often it calls your next move, some of your habits, and your record against it. **Forget my play** erases it all. The full-time screen of a vs-CPU match says how much more it studied.
- It records about 20 moments a second, and older habits fade as you play more. It skips moments when you're stunned or haven't pressed a key for 2 seconds. Local multiplayer and online matches don't teach it.

### Testing
- Tested in 120 simulated one-minute 1v1 matches per CPU against a scripted stand-in player. Expert won 304–102. Nemesis with no training won 383–91. Nemesis that had watched the stand-in for 120 matches won 423–95, so training added about 10% more goals scored. Against a weaker stand-in the gain was small.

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
