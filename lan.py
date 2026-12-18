"""Bighead Kickoff LAN server: play online with friends on the same WiFi, without the internet.

Run it on the host's computer:   python lan.py          (or double-click "Start LAN server.bat")
It serves the game at http://localhost:8830 and prints the address friends on the same WiFi open.
Add a page name to open that page instead of the main one:   python lan.py multiplayer.html
(or double-click "Play multiplayer.bat").

It also carries the online messages between the players' browsers over a WebSocket
(/lan/ws), so the browsers never have to find each other through the internet. Uses only
Python's standard library.
"""
import base64, hashlib, json, os, re, socket, struct, subprocess, sys, threading, webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ARGS = sys.argv[1:]
PORT = next((int(a) for a in ARGS if a.isdigit()), 8830)
OPEN_BROWSER = '--no-browser' not in ARGS
PAGE = next((a for a in ARGS if a.lower().endswith('.html')), '')   # page to open ('' = the main page)
ROOT = os.path.dirname(os.path.abspath(__file__))
WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
MAX_MSG = 1 << 20

def lan_ips():
    ips = set()
    try:   # the address of the network card the default route uses (no packet is sent)
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1)); ips.add(s.getsockname()[0]); s.close()
    except OSError: pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET): ips.add(info[4][0])
    except OSError: pass
    # home WiFi addresses first; VPNs like Tailscale (100.64-127.x) and virtual adapters last
    def rank(ip):
        a, b = (int(x) for x in ip.split('.')[:2])
        if a == 192 and b == 168: return 0
        if a == 10: return 1
        if a == 172 and 16 <= b <= 31: return 2
        if a == 100 and 64 <= b <= 127: return 4
        if a == 169 and b == 254: return 5
        return 3
    return sorted((ip for ip in ips if not ip.startswith('127.')), key=lambda ip: (rank(ip), ip))

def cable_ips():
    """IPs of adapters that look like a direct cable link between two computers: a USB
    transfer / network cable, a Thunderbolt or USB4 bridge, or a USB Ethernet adapter."""
    if os.name != 'nt':
        return []
    try:
        out = subprocess.run(['ipconfig', '/all'], capture_output=True, text=True, timeout=5).stdout
    except Exception:
        return []
    adapters, cur = [], None
    for line in out.splitlines():
        s = line.strip()
        if 'adapter' in s and s.endswith(':'):
            cur = {'desc': '', 'ips': []}; adapters.append(cur)
        elif cur is not None:
            if 'Description' in s and ':' in s: cur['desc'] = s.split(':', 1)[1].strip()
            elif 'IPv4' in s:
                m = re.search(r'(\d+\.\d+\.\d+\.\d+)', s)
                if m and m.group(1) not in cur['ips']: cur['ips'].append(m.group(1))
    ips = []
    for a in adapters:
        if re.search(r'usb|thunderbolt|remote ndis|rndis', a['desc'], re.I):
            ips.extend(ip for ip in a['ips'] if ip not in ips)
    return ips

# ---------- a tiny publish/subscribe hub ----------
# The game uses topics like the internet relay: the host listens on <room>/h, guests on <room>/g.
topics = {}            # topic -> set of Client
topics_lock = threading.Lock()

class Client:
    def __init__(self, sock):
        self.sock, self.lock, self.subs = sock, threading.Lock(), set()
    def send_text(self, text):
        data = text.encode('utf-8'); n = len(data)
        head = bytes([0x81]) + (bytes([n]) if n < 126 else struct.pack('!BH', 126, n) if n < 65536 else struct.pack('!BQ', 127, n))
        self.send_raw(head + data)
    def send_raw(self, frame):
        try:
            with self.lock: self.sock.sendall(frame)
        except OSError: pass

def recv_exact(sock, n):
    buf = b''
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk: raise ConnectionError
        buf += chunk
    return buf

def ws_loop(client):
    sock, parts = client.sock, []
    while True:
        b0, b1 = recv_exact(sock, 2)
        op, n = b0 & 0x0F, b1 & 0x7F
        if n == 126: n = struct.unpack('!H', recv_exact(sock, 2))[0]
        elif n == 127: n = struct.unpack('!Q', recv_exact(sock, 8))[0]
        if n > MAX_MSG: return
        mask = recv_exact(sock, 4) if b1 & 0x80 else b'\0\0\0\0'
        data = recv_exact(sock, n)
        if n: data = (int.from_bytes(data, 'big') ^ int.from_bytes((mask * (n // 4 + 1))[:n], 'big')).to_bytes(n, 'big')
        if op == 8: client.send_raw(b'\x88\x00'); return              # close
        if op == 9: client.send_raw(bytes([0x8A, n]) + bytes(data) if n < 126 else b'\x8A\x00'); continue   # ping -> pong
        if op not in (0, 1): continue
        parts.append(bytes(data))
        if not b0 & 0x80: continue                                       # more fragments to come
        text, parts = b''.join(parts).decode('utf-8', 'replace'), []
        try: msg = json.loads(text)
        except ValueError: continue
        if not isinstance(msg, dict): continue
        if isinstance(msg.get('s'), str):                                # subscribe
            with topics_lock: topics.setdefault(msg['s'], set()).add(client)
            client.subs.add(msg['s'])
        elif isinstance(msg.get('p'), str) and isinstance(msg.get('m'), str):   # publish
            with topics_lock: subs = list(topics.get(msg['p'], ()))
            out = msg['p'] + '\n' + msg['m']
            for c in subs: c.send_text(out)

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')   # friends always get this copy of the game
        super().end_headers()
    def do_GET(self):
        if self.path == '/lan/info':
            body = json.dumps({'lan': 1, 'port': PORT, 'ips': lan_ips(), 'usb': cable_ips()}).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
        elif self.path == '/lan/ws' and self.headers.get('Upgrade', '').lower() == 'websocket':
            self.websocket()
        else: super().do_GET()
    def websocket(self):
        key = self.headers.get('Sec-WebSocket-Key', '')
        accept = base64.b64encode(hashlib.sha1((key + WS_GUID).encode()).digest()).decode()
        self.protocol_version = 'HTTP/1.1'   # browsers refuse a WebSocket answer in HTTP/1.0
        self.send_response_only(101)
        self.send_header('Upgrade', 'websocket'); self.send_header('Connection', 'Upgrade')
        self.send_header('Sec-WebSocket-Accept', accept)
        SimpleHTTPRequestHandler.end_headers(self); self.wfile.flush()
        sock = self.connection
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)   # send each message at once
        sock.settimeout(None)
        client = Client(sock)
        try: ws_loop(client)
        except (OSError, ConnectionError, ValueError): pass
        finally:
            with topics_lock:
                for t in client.subs:
                    s = topics.get(t)
                    if s: s.discard(client)
                    if s is not None and not s: del topics[t]
            self.close_connection = True

def main():
    try: srv = ThreadingHTTPServer(('0.0.0.0', PORT), partial(Handler, directory=ROOT))
    except OSError:
        print(f'Port {PORT} is already in use. Is the LAN server already running? Or try: python lan.py 8831')
        input('Press Enter to close.'); return
    srv.daemon_threads = True
    ips = lan_ips()
    usb = cable_ips()
    page = f'/{PAGE}' if PAGE else ''
    print('Bighead Kickoff LAN server\n')
    print(f'  You (host):        http://localhost:{PORT}{page}')
    if usb:
        print('  Cable (USB/Thunderbolt link): ' + '  or  '.join(f'http://{ip}:{PORT}{page}' for ip in usb))
        print('    (best connection. If the friend cannot open it, let Python through the firewall - '
              'Windows counts a cable link as a public network)')
    if ips: print(f'  Friends on WiFi:   http://{ips[0]}:{PORT}{page}')
    for ip in ips[1:]: print(f'  (if that one does not work: http://{ip}:{PORT}{page})')
    if not ips: print('  (No WiFi/network address found. Are you connected to a network?)')
    print('\nIn the game: Host online, then friends Join online with the room code.')
    print('Leave this window open while you play. Close it (or press Ctrl+C) to stop.\n')
    if OPEN_BROWSER:
        try: webbrowser.open(f'http://localhost:{PORT}{page}')
        except Exception: pass
    try: srv.serve_forever()
    except KeyboardInterrupt: pass

if __name__ == '__main__': main()
