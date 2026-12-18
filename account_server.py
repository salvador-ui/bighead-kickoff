"""Bighead Kickoff account server: optional accounts, ratings, hours and match records.

Run it on your own computer:   python account_server.py          (port 8780, or: python account_server.py 9000)
The game's Account panel talks to http://<this-machine>:8780/api. Over the internet, put it
behind HTTPS (for example a Cloudflare Tunnel in front) — browsers on an https page can't call
a plain-http address. See ACCOUNTS.md.

Uses only Python's standard library, like lan.py. All data lives in accounts.db (SQLite)
next to this file. Nothing leaves your machine.
"""
import hmac as _hmac, json, os, re, secrets, socket, sqlite3, sys, threading, time
from collections import deque
from datetime import datetime, timezone
from hashlib import scrypt
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8780)
ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(ROOT, 'accounts.db')
TOKEN_DAYS = 90
MAX_BODY = 1 << 20
SCRYPT_N, SCRYPT_R, SCRYPT_P = 1 << 14, 8, 1

# The same ladder the game uses (index.html RANK_GRID, from tools/elo/fit.js). Keep in sync.
RANK_START, RANK_FLOOR = 1000, 100
RANK_GRID = [[0, 586], [0.5, 604], [0.75, 858], [1.125, 1071], [1.5, 1260], [2, 1493], [2.75, 1753],
             [3.075, 1865], [3.15, 1991], [3.2, 2031], [3.3, 2202], [3.4, 2275], [3.55, 2417], [3.7, 2432], [4, 2735]]

now = lambda: int(time.time() * 1000)

db = sqlite3.connect(DB_PATH, check_same_thread=False)
db.execute('PRAGMA journal_mode=WAL')
db.execute('PRAGMA busy_timeout=5000')
db.execute('CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT COLLATE NOCASE UNIQUE,'
           ' pass TEXT NOT NULL, elo INTEGER NOT NULL, start_elo INTEGER NOT NULL, offset_games INTEGER NOT NULL,'
           ' games INTEGER NOT NULL, created INTEGER NOT NULL, last_seen INTEGER)')
db.execute('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, player INTEGER NOT NULL, exp INTEGER NOT NULL)')
db.execute('CREATE TABLE IF NOT EXISTS matches (id INTEGER PRIMARY KEY, player INTEGER NOT NULL, client_uuid TEXT NOT NULL,'
           ' mode TEXT NOT NULL, left INTEGER, settings TEXT, players TEXT, my_side INTEGER,'
           ' score_for INTEGER, score_against INTEGER, duration_s INTEGER, played_at INTEGER,'
           ' bot_level REAL, result INTEGER, elo_after INTEGER, UNIQUE(player, client_uuid))')
db.commit()

lock = threading.Lock()
logins = {}          # ip -> deque of attempt timestamps, for the rate limit
logins_lock = threading.Lock()


# ---------- Elo, exactly as the game does it (rkApply) ----------
def rating_of(level):
    g = RANK_GRID
    if level <= g[0][0]: return float(g[0][1])
    for i in range(1, len(g)):
        if level <= g[i][0]:
            (l0, r0), (l1, r1) = g[i - 1], g[i]
            return r0 + (r1 - r0) * (level - l0) / (l1 - l0)
    return float(g[-1][1])


def k_of(games):
    return 64 if games < 5 else 40 if games < 15 else 24


def js_round(x):                       # Math.round: half away from zero for positives
    import math
    return math.floor(x + 0.5)


def expected(me, opp):
    return 1 / (1 + 10 ** ((opp - me) / 400))


def recompute(pid):
    """The rating is always recomputed from the player's whole ranked log, in played_at order,
    so offline results that arrive late land in the right place. offset_games is the ranked
    match count the account started with (imported from the browser), games is the live total."""
    start, offset = db.execute('SELECT start_elo, offset_games FROM players WHERE id=?', (pid,)).fetchone()
    rows = db.execute("SELECT id, bot_level, result FROM matches WHERE player=? AND mode='ranked'"
                      ' AND bot_level IS NOT NULL AND result IS NOT NULL ORDER BY played_at, id', (pid,)).fetchall()
    elo = float(start)
    for i, (mid, level, result) in enumerate(rows):
        opp, K = rating_of(level), k_of(offset + i)
        elo = max(RANK_FLOOR, js_round(elo + K * ((1 if result else 0) - expected(elo, opp))))
        db.execute('UPDATE matches SET elo_after=? WHERE id=?', (elo, mid))
    games = offset + len(rows)
    db.execute('UPDATE players SET elo=?, games=?, last_seen=? WHERE id=?', (elo, games, now(), pid))
    db.commit()
    return int(elo), games


# ---------- passwords / tokens ----------
def hash_pass(pw):
    salt = secrets.token_bytes(16)
    h = scrypt(pw.encode('utf-8'), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P, dklen=32, maxmem=64 << 20)
    return salt.hex() + '$' + h.hex()


def check_pass(pw, stored):
    try:
        salt, h = stored.split('$')
        good = scrypt(pw.encode('utf-8'), salt=bytes.fromhex(salt), n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P, dklen=32, maxmem=64 << 20)
        return _hmac.compare_digest(good, bytes.fromhex(h))
    except (ValueError, TypeError):
        return False


def new_session(pid):
    token = secrets.token_hex(32)
    db.execute('INSERT INTO sessions (token, player, exp) VALUES (?,?,?)', (token, pid, now() + TOKEN_DAYS * 86400_000))
    db.execute('DELETE FROM sessions WHERE exp < ?', (now(),))
    db.commit()
    return token


def rate_ok(ip):
    with logins_lock:
        q, cut = logins.setdefault(ip, deque()), now() - 600_000
        while q and q[0] < cut: q.popleft()
        if len(q) >= 30: return False
        q.append(now())
        return True


def clean_name(name):
    return re.sub(r'\s+', ' ', str(name or '').strip())[:12]


def iso_to_ms(v):
    """played_at arrives as an ISO string (the replay's start time); keep the number it names."""
    if isinstance(v, (int, float)) and v > 1e12: return int(v)
    try:
        return int(datetime.fromisoformat(str(v).replace('Z', '+00:00')).timestamp() * 1000)
    except ValueError:
        return None


# ---------- the match records ----------
def norm_match(m):
    """Lenient: fill what's missing, drop what's unusable. Returns a row tuple or None."""
    if not isinstance(m, dict): return None
    uuid = str(m.get('client_uuid') or '').strip()[:64]
    mode = m.get('mode')
    if not uuid or mode not in ('ranked', 'cpu', 'local', 'online'): return None
    played = iso_to_ms(m.get('played_at')) or now()
    settings = m.get('settings') if isinstance(m.get('settings'), dict) else {}
    plist = m.get('players') if isinstance(m.get('players'), list) else []
    players = json.dumps([{'name': str(p.get('name') or '?')[:12], 'side': int(p.get('side') or 0),
                           'bot': bool(p.get('bot'))} for p in plist if isinstance(p, dict)][:12])
    num = lambda v, lo, hi: max(lo, min(hi, int(v if isinstance(v, (int, float)) else 0)))
    ranked = mode == 'ranked'
    level = m.get('bot_level')
    result = m.get('result')
    return (num(m.get('my_side'), 0, 1), num(m.get('score_for'), 0, 99), num(m.get('score_against'), 0, 99),
            num(m.get('duration_s'), 0, 7200), played,
            json.dumps(settings), players, 1 if m.get('left') else 0,
            float(level) if ranked and isinstance(level, (int, float)) else None,
            (1 if result else 0) if ranked and isinstance(result, (int, float)) else None,
            uuid, mode)


# ---------- the HTTP server ----------
class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a): pass

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'authorization, content-type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Max-Age', '86400')

    def _send(self, code, data):
        body = json.dumps(data).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self._cors(); self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204); self.send_header('Content-Length', '0'); self._cors(); self.end_headers()

    def do_GET(self): self.route('GET')

    def do_POST(self): self.route('POST')

    def route(self, method):
        path = self.path.split('?')[0]
        try:
            if method == 'GET' and path == '/':
                return self._send(200, {'ok': 1, 'server': 'bighead-accounts'})
            if not path.startswith('/api/'):
                return self._send(404, {'error': 'not found'})
            body = {}
            if method == 'POST':
                n = int(self.headers.get('Content-Length') or 0)
                if n > MAX_BODY: return self._send(413, {'error': 'too large'})
                if n:
                    try: body = json.loads(self.rfile.read(n).decode('utf-8'))
                    except (ValueError, UnicodeDecodeError): return self._send(400, {'error': 'bad JSON'})
                if not isinstance(body, dict): return self._send(400, {'error': 'bad JSON'})
            with lock:
                if path == '/api/register' and method == 'POST': return self.register(body)
                if path == '/api/login' and method == 'POST': return self.login(body)
                if path == '/api/me' and method == 'GET': return self.me()
                if path == '/api/matches' and method == 'POST': return self.matches(body)
                if path == '/api/leaderboard' and method == 'GET':
                    top = [{'name': r[0], 'elo': r[1]} for r in
                           db.execute('SELECT name, elo FROM players ORDER BY elo DESC, games DESC LIMIT 20')]
                    return self._send(200, {'top': top})
                return self._send(404, {'error': 'not found'})
        except Exception as e:
            print(f'  error on {method} {path}: {e!r}')
            return self._send(500, {'error': 'server error'})

    def player_of(self):
        m = re.match(r'Bearer\s+(\S+)', self.headers.get('Authorization') or '')
        if not m: return None
        return db.execute('SELECT p.id, p.name, p.elo, p.games FROM sessions s JOIN players p ON p.id = s.player'
                          ' WHERE s.token=? AND s.exp>?', (m.group(1), now())).fetchone()

    def register(self, body):
        if not rate_ok(self.client_address[0]): return self._send(429, {'error': 'too many attempts, try again later'})
        name = clean_name(body.get('name'))
        pw = body.get('password')
        if not name: return self._send(400, {'error': 'pick a name (1-12 characters)'})
        if not isinstance(pw, str) or not (4 <= len(pw) <= 128): return self._send(400, {'error': 'password: at least 4 characters'})
        elo = body.get('initial_elo')
        elo = int(elo) if isinstance(elo, (int, float)) else RANK_START
        games = int(body.get('initial_games')) if isinstance(body.get('initial_games'), (int, float)) else 0
        elo, games = max(RANK_FLOOR, min(3000, elo)), max(0, min(999, games))
        try:
            cur = db.execute('INSERT INTO players (name, pass, elo, start_elo, offset_games, games, created) VALUES (?,?,?,?,?,?,?)',
                             (name, hash_pass(pw), elo, elo, games, games, now()))
            db.commit()
        except sqlite3.IntegrityError:
            return self._send(409, {'error': 'that name is already taken'})
        pid = cur.lastrowid
        return self._send(200, {'token': new_session(pid), 'player': {'name': name, 'elo': elo, 'matches': 0, 'seconds': 0}})

    def login(self, body):
        if not rate_ok(self.client_address[0]): return self._send(429, {'error': 'too many attempts, try again later'})
        row = db.execute('SELECT id, name, pass, elo FROM players WHERE name = ?', (clean_name(body.get('name')),)).fetchone()
        if not row or not check_pass(str(body.get('password') or ''), row[2]):
            return self._send(401, {'error': 'wrong name or password'})
        return self._send(200, {'token': new_session(row[0]), 'player': self.profile(row[0])})

    def profile(self, pid):
        name, elo, games = db.execute('SELECT name, elo, games FROM players WHERE id=?', (pid,)).fetchone()
        matches, seconds = db.execute('SELECT COUNT(*), COALESCE(SUM(duration_s),0) FROM matches WHERE player=?', (pid,)).fetchone()
        return {'name': name, 'elo': elo, 'matches': matches, 'seconds': seconds, 'games': games}

    def me(self):
        p = self.player_of()
        if not p: return self._send(401, {'error': 'bad token'})
        return self._send(200, {'player': self.profile(p[0])})

    def matches(self, body):
        p = self.player_of()
        if not p: return self._send(401, {'error': 'bad token'})
        pid = p[0]
        batch = body.get('matches')
        if not isinstance(batch, list): return self._send(400, {'error': 'matches: expected a list'})
        saved, dropped = [], []
        for m in batch[:200]:
            row = norm_match(m)
            if not row:
                dropped.append(str((m or {}).get('client_uuid') or '?')[:64] if isinstance(m, dict) else '?')
                continue
            cur = db.execute('INSERT OR IGNORE INTO matches (player, client_uuid, mode, left, settings, players,'
                             ' my_side, score_for, score_against, duration_s, played_at, bot_level, result)'
                             ' VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
                             (pid, row[10], row[11], row[7], row[5], row[6], row[0], row[1], row[2], row[3], row[4], row[8], row[9]))
            saved.append(row[10])           # stored now, or already stored by an earlier attempt
        db.commit()
        elo, games = recompute(pid)
        return self._send(200, {'saved': saved, 'dropped': dropped, 'elo': elo, 'games': games})


def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1)); ips.add(s.getsockname()[0]); s.close()
    except OSError: pass
    return sorted(ips)


def main():
    ips = lan_ips()
    print('Bighead Kickoff account server\n')
    print(f'  Local:    http://localhost:{PORT}/api')
    for ip in ips: print(f'  Network:  http://{ip}:{PORT}/api')
    print("\n  In the game: Account panel -> server address (the /api one above), name, password.")
    print('  Over the internet put this behind HTTPS first (ACCOUNTS.md: Cloudflare Tunnel).')
    print(f'  Data: {DB_PATH}\n')
    try:
        srv = ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
    except OSError:
        print(f'Port {PORT} is already in use. Is the server already running? Or: python account_server.py {PORT + 1}')
        input('Press Enter to close.'); return
    srv.daemon_threads = True
    try: srv.serve_forever()
    except KeyboardInterrupt: pass


if __name__ == '__main__':
    main()
