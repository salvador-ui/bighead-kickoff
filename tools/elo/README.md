# Ranked bot ratings

The 🏆 Ranked mode rates you with Elo against bots whose ratings were measured beforehand. These
tools measure them. They load the game's own script (`index.html`) in Node, so the matches use the
real physics and CPU code, with the ranked settings: 1v1, Classic field, 2:00, sprint and double
jump on, Normal jump height, no slide tackle or keeper kick.

## The bots

A ranked bot has a level `L`:

- `0` to `3`: the rule-based CPU, with every tuning value (reaction time, how far ahead it reads
  the ball, kick chance, speed, sprinting, hesitation) interpolated between the fixed levels
  Easy (0), Normal (1), Hard (2) and Expert (3).
- `3` to `4`: Expert, playing as Salvador for a share `L - 3` of the time, in stretches of 1 to
  2.5 seconds. `4` is Salvador himself.

Making the rule-based CPU faster or quicker to react than Expert hardly makes it stronger, and even a
Salvador slowed to 0.62× speed still beats Expert 34–6 over 6 matches. So the levels above Expert
mix in Salvador instead.

## Measuring

```
node calibrate.js 80 24    # 80 matches per pair of rule-based bots, 24 per pair with Salvador in it
node fit.js                # Elo for each bot, and the RANK_GRID line for index.html
```

`calibrate.js` plays every bot of the grid against its two nearest stronger neighbours on 4 worker
processes, switching sides every match, and appends each result to `results.jsonl`. It can be
stopped and started again, and it carries on where it stopped. Matches with Salvador in them take
15–30 s each; the rest take about 0.3 s.

`fit.js` finds the ratings that best explain the wins and losses (maximum likelihood, with the
usual Elo curve: 400 points means 10-to-1 odds), pins Normal at 1000, and keeps the ratings rising
with the level. Paste its last line over `RANK_GRID` in `index.html`. The game puts a bot on the
ladder every 100 points by interpolating the level between the measured bots, with Salvador on top.

`match.js a b n` plays `n` matches between two bots, each given as a rule-based level (`2.5`), a
Salvador share (`mix0.3`), or `sal` / `sal:0.9` (Salvador at a given speed).

## The v5.0.0 measurement

2,320 matches: 80 per pair of rule-based bots and 24 per pair with Salvador in it. The pair
`mix0.85` vs full Salvador was left out: two near-Salvadors defend so well that their matches run
into long golden goals, at several minutes of computer time each. Salvador is still rated through his
22 matches against `mix0.7`. Fresh checks of the finished ladder matched the predictions (a bot
200 points weaker won 25% and 32% where Elo says 24%).
