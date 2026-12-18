# Accounts: your rating, hours and match records on your own server

An optional account system, new in v5.1.0. Without it the game is unchanged: the rating lives
in the browser (`localStorage`) exactly as before. With it:

- your **rating, hours and a record of every match** (players, settings, score) live in one
  SQLite file on a server you own, so they survive a wiped browser — school computers, shared
  machines, cleared site data — and follow you between computers;
- every finished match is recorded: vs CPU, local, and online (as host **and** as guest).

The server is **`account_server.py`** in this folder, a single file that uses only Python's
standard library (like `lan.py`). All data stays in `accounts.db` next to it. Nothing is sent
anywhere else, there is no telemetry, and no third-party service is involved.

## Quick start

1. On the server computer: double-click **`Start account server.bat`** (or `python account_server.py`).
   It prints the address to give the game, such as `http://192.168.1.20:8780/api`.
2. In the game: **👤 Account** on the main menu → type that address, pick a name and password
   (4+ characters) → **Create account**. Your current local rating comes with you as the
   starting rating.
3. That's it. From now on every match you finish is copied to the server in the background, and
   ranked results update the rating there. If the server is unreachable, results are kept in the
   browser and sync the next time it is.

The default address in the game's code is `ACCT_URL_DEFAULT` near the top of the accounts
section in `index.html` — change it to your server's address so nobody has to type it.

## Over the internet: HTTPS

A game opened from GitHub Pages (https) can't call a plain-`http` address — the browser blocks
it as mixed content. Two ways out:

- **Cloudflare Tunnel (recommended).** On the server computer install `cloudflared`, then:
  `cloudflared tunnel --url http://localhost:8780` prints a ready `https://…trycloudflare.com`
  address (quick and free, changes each run), or set up a named tunnel on your own domain for a
  fixed address. The tunnel connects outward, so no port forwarding and your home IP stays
  private. School networks reach it because it looks like an ordinary https site on port 443.
- **Play from the file.** A page opened as a local `index.html` file (`file://`) may call
  plain-http addresses, so for school play from the downloaded HTML file, a port-forward plus a
  dynamic-DNS name also works. This exposes your home router more than a tunnel does.

Same WiFi only? Plain `http://<server-ip>:8780/api` is fine from any page.

## What gets recorded, and what it means

**One record per finished match**, from the computer it was played on:

- `mode`: ranked / cpu / local / online; `left: true` marks a ranked match left before full time
  (it still counts as a loss — the game's existing rule).
- `settings`: the match settings (team size, field, length, bots, sprint, double jump, jump
  height, slide tackle, keeper kick).
- `players`: everyone in the match, bots included, with their side.
- `my_side`, `score_for`, `score_against`: the final score from the recording player's point of
  view. Online, each player's computer records its own copy.
- `duration_s`: how long the match ran. **Hours played = the sum of these**, so the number
  counts time in matches. Time in menus and lobbies is not counted.

Ranked records also carry `bot_level`, `result`, `elo_before` and `elo_after`.

**The rating is computed by the server, not the client.** A match record only says which bot was
played and who won; the server applies the same Elo rules as the game (K = 64 for 5 placement
matches, 40 to the 15th, then 24; bots rated by the same measured ladder as `tools/elo`). It
recomputes the rating from the whole ranked log in match-date order, so results recorded offline
that sync later (even out of order) land correctly. Every record carries a `client_uuid`, so
retries and re-syncs never count a match twice.

## The API

All requests and responses are JSON. Authentication is a bearer token from login/register.

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/api/register` | `{name, password, initial_elo?, initial_games?}` | `{token, player}` |
| POST | `/api/login` | `{name, password}` | `{token, player}` |
| GET | `/api/me` | — (token) | `{player: {name, elo, matches, seconds, games}}` |
| POST | `/api/matches` | `{matches: [...]}` (token, up to 200) | `{saved: [uuid…], dropped: [uuid…], elo, games}` |
| GET | `/api/leaderboard` | — | `{top: [{name, elo}…]}` (top 20) |

`player` in the responses carries `seconds` — the total time in matches, which the game shows as
hours. Names are 1–12 characters and unique regardless of case; passwords are 4+ characters.

## The database

`accounts.db` (SQLite, created on first run) has three tables:

- `players`: name, password hash, rating, the rating the account started with, and how many
  ranked matches it started with (both imported from the browser at registration).
- `sessions`: login tokens (90 days).
- `matches`: one row per finished match, append-only. The rating can always be rebuilt from it.

Back up the file and you've backed up everything: copy `accounts.db` somewhere safe. A nightly
copy (Task Scheduler: `copy accounts.db accounts-backup.db`) is plenty at this scale.

## Security notes

- Passwords are hashed with scrypt (per-user random salt) — never stored or logged in plain text.
- Sessions are random 128-bit tokens with a 90-day expiry; login/register are rate-limited
  (30 attempts per 10 minutes per address).
- The server only answers on `/api/…` and only ever needs to be reached through HTTPS in
  public. Don't forward the port with the DB or anything else exposed.
- Game traffic through it is minimal: names, ratings and match results. Don't use a password you
  use elsewhere.

## Running it as a service

For "always on", run it under a service manager instead of an open window: on Linux a small
systemd unit (`ExecStart=/usr/bin/python3 /path/to/account_server.py`, `Restart=always`); on
Windows, Task Scheduler with "run at startup" or NSSM. The SQLite file is safe to back up while
it runs (WAL mode), but take the backup from a copy, as ever.
