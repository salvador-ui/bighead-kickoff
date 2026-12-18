# Daisy-chaining three computers over USB (A → B → C)

Three computers, two cables: **A** (host, runs the game server) — cable — **B** (middle, has two
cable links) — cable — **C** (the new player). B shares its A-side link with its C-side link, so C
reaches A's server through B. Once set up, ping stays at a couple of milliseconds.

Hardware that works: Thunderbolt/USB4 bridge, a USB data-link/transfer cable, or USB-Ethernet
adapters. A plain USB hub does not join computers. (Only two computers? Skip all of this —
just use the LAN server as usual.)

## Step 0 — fixed addresses on the A–B link (do this first)

1. On **A**: `Win+R` → `ncpa.cpl` → right-click the cable adapter → **Properties** → double-click
   **Internet Protocol Version 4 (TCP/IPv4)** → *Use the following IP address*:
   IP `192.168.222.1`, mask `255.255.255.0` → OK. (Leave gateway/DNS empty.)
2. On **B**: same, for the adapter facing A: IP `192.168.222.2`, mask `255.255.255.0`.
3. Recommended: on B, rename the two cable adapters (right-click → Rename) to **Link to A** and
   **Link to C**, so the next steps are unambiguous.

Why fixed: the new player will type A's address, and a fixed one never changes. (The automatic
`169.254.x.x` addresses usually work too, but they are less predictable.)

## Step 1 — turn on Internet Connection Sharing on B

1. `Win+R` → `services.msc` → find **Internet Connection Sharing** → click *Start* the left pane
   (double-click → Startup type: *Automatic*, if you plan to use it often).
2. `Win+R` → `ncpa.cpl`.
3. Right-click **Link to A** (the adapter toward the host!) → **Properties** → **Sharing** tab.
4. Tick **Allow other network users to connect through this computer's Internet connection**.
5. In **Home networking connection** pick **Link to C** → OK.
6. Windows now sets the *Link to C* adapter to `192.168.137.1` — that is normal and intended.

## Step 2 — the new computer (C)

1. Its cable adapter → Properties → IPv4 → **Obtain an IP address automatically** and
   **Obtain DNS server address automatically**.
2. It will receive something like `192.168.137.x` from B.
3. Test: from C run `ping 192.168.222.1` — you should get replies from A.

## Step 3 — play

1. On **A**: double-click **`Start LAN server.bat`** (or **`Play multiplayer.bat`**). It prints
   its address — with the fixed IP it is `http://192.168.222.1:8830`.
2. On **A**: *Host online* → room code.
3. On **C**: open `http://192.168.222.1:8830` → *Join online* → the room code.
4. B can play too: on B just open `http://localhost:8830`.

## PowerShell alternative (on B, admin PowerShell) — optional

```powershell
Set-Service SharedAccess -StartupType Automatic; Start-Service SharedAccess
$ics = New-Object -ComObject HNetCfg.HNetShare
$ics.EnumEveryConnection | ForEach-Object {
  try { $p = $ics.NetConnectionProps($_); if ($p) { $p.Name } } catch { }
}
# note which name is "Link to A" and which is "Link to C", then:
$a = $ics.EnumEveryConnection | Where-Object { $ics.NetConnectionProps($_).Name -eq 'Link to A' }
$c = $ics.EnumEveryConnection | Where-Object { $ics.NetConnectionProps($_).Name -eq 'Link to C' }
$ics.INetSharingConfigurationForINetConnection.Invoke($a).EnableSharing(0)   # 0 = public side (toward A)
$ics.INetSharingConfigurationForINetConnection.Invoke($c).EnableSharing(1)   # 1 = home side (toward C)
```
(On some machines the enumeration comes back empty — then use the GUI above.)

## Easier alternative: a Network Bridge (no ICS at all)

On **B**: `ncpa.cpl` → select **both** cable adapters (Ctrl+click) → right-click →
**Bridge Connections**. B now acts like a switch, and all three computers are on one network.
Give fixed addresses: A `192.168.222.1`, the new **Network bridge** adapter on B `192.168.222.2`,
C `192.168.222.3` (mask `255.255.255.0` each). C opens `http://192.168.222.1:8830`.
No NAT, no services, often the least fragile. To undo: right-click the bridge → Delete.

## Troubleshooting

- **C gets no `192.168.137.x` address** → the ICS service is not running (Step 1.1), or Sharing
  was enabled on the wrong adapter. Untick, OK, then redo Step 1.
- **C cannot open A's page** → on A, allow Python through the firewall for **public networks**
  too (Windows counts a cable link as public): Settings → Privacy & security → Firewall →
  *Allow an app through firewall* → tick Python under Public. Also try `ping 192.168.222.1` from C.
- **The adapters show "Network cable unplugged"** → replug both ends; Thunderbolt needs the
  cable seated firmly.
- **It worked before, not now** → Windows sometimes stops the ICS service; redo Step 1.1.
- **Four or more computers** → chain again: D hangs off C's second link, with ICS running on C
  the same way (each level adds its own `192.168.137.x` network; the game server does not care).
  A cheap Ethernet switch replaces all of it — every computer into the switch, no ICS anywhere.
