# Family "Who Is Most Likely To?" Web App

A zero-dependency, real-time party game for phones, tablets, and laptops on your home Wi-Fi.

## How It Works
1. Everyone opens the link and joins with just a name (and an optional emoji avatar).
2. The first player to join becomes the **Host** (and can switch between **English** and **Español** questions, toggle anonymous vs. named votes, or add custom family questions).
3. When the Host clicks **Start Game**, everyone sees the same question and taps the player who fits best.
4. As soon as all connected players have voted (or the Host clicks **Reveal Results Now**), the game reveals the animated vote tally and winner(s).

## Deploy on GitHub Pages (100% Free, No PC Needed, No New Accounts)

The `docs/` folder is a **pure static peer-to-peer edition** powered by **PeerJS (WebRTC)** and **zero backend servers**. You only need your existing GitHub account:

1. Push this project to a GitHub repository:
   ```bash
   cd /home/manuel/Projects/family-whos-most-likely
   git init
   git add .
   git commit -m "Add family voting party game"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages → Build and deployment**:
   - **Source:** Deploy from a branch
   - **Branch:** `main` → folder **`/docs`** → **Save**
3. Wait ~1 minute, then open `https://<your-username>.github.io/<your-repo>/` on any phone (Wi-Fi or 4G/5G):
   - One person taps **Host New Game** and shares the generated invite link (or 4-letter room code).
   - Everyone else enters a name and votes!

> **Peer-to-peer note:** Because there is no server, the **Host's phone** coordinates the room live (Screen Wake Lock is enabled automatically to help keep it awake).

## Local Wi-Fi Server (Optional)

```bash
cd /home/manuel/Projects/family-whos-most-likely
npm start
```

The server prints your local link (`http://localhost:3000`) and your Wi-Fi LAN link (for example `http://192.168.1.42:3000`) so family members can join right from their phones.

> Tip: You can test multiple players on one computer by opening separate browser tabs — each tab keeps its own session via `sessionStorage`.

## Run Tests

```bash
npm test
```

## Optional Docker Run

```bash
docker build -t family-whos-most-likely .
docker run --rm -p 3000:3000 family-whos-most-likely
```

## Security & Architecture Notes
- **Zero external dependencies:** Uses only Node.js built-ins (`node:http`, `node:crypto`, `node:fs`, `node:os`), eliminating `node_modules` supply-chain overhead and working completely offline.
- **SSE + REST instead of WebSockets:** Browser `EventSource` reconnects automatically when mobile screens sleep or switch apps.
- **Per-player opaque tokens:** Each player receives a random token checked with `crypto.timingSafeEqual` so nobody can spoof another player's vote or impersonate the Host.
- **Hardened rendering & static serving:** All player names and questions render via `textContent` (never `innerHTML`), paired with a strict `Content-Security-Policy` header and an explicit static file allowlist.
- **Home network scope:** The server binds to `0.0.0.0:3000` over plain HTTP for convenience on a trusted family Wi-Fi. Do not expose it directly to the public internet without TLS (reverse proxy) and additional access controls.
