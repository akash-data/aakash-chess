# AKASH CHESS — Offline-capable web edition

## Files
- `index.html` — game interface
- `styles.css` — responsive luxury UI and themes
- `app.js` — board interaction, game state, clocks, move history, captures, undo and menus
- `engine-worker.js` — asynchronous iterative-deepening alpha-beta search with move ordering and a transposition table
- `sw.js` — service worker cache for offline repeat visits
- `manifest.webmanifest` — installable web-app metadata

## Run locally
A service worker requires HTTP/HTTPS (it will not work from a `file://` URL). From this folder run:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. The first load needs internet access to fetch the pinned chess.js 1.4.0 rules library. The service worker caches the app shell and chess library; after the service worker has installed successfully, reload once and then the game can be opened offline from that same origin.

## Publish a public link
Upload all files, keeping their names and folder structure, to a static HTTPS host such as GitHub Pages. Open the deployed URL once while online, wait for the service worker to finish installing, then reload. Visitors need to load the site at least once while online before it can be used offline on their device. Offline caching is per browser/device; it does not make a never-visited website available without an initial download.

## Engine notes
Search runs in a Web Worker so the board and clock remain responsive. Easy computer play occasionally chooses a non-best legal move; Medium and Hard use progressively deeper search budgets. Hints use deterministic engine search and are limited to the human player's turn in Computer mode. Search time/depth are bounded to keep the browser responsive.

## Known scope/limitations
- Browser offline support is available after a successful first online load and service-worker installation; first-time visitors need a connection.
- The game uses the chess.js rules library for legal moves and terminal-state detection. The first page load obtains the pinned library from cdnjs and the service worker stores it for later offline use.
- This is a client-side game. It has no online multiplayer, server accounts, matchmaking, or shared live games.
- Browser timer accuracy depends on the device/browser scheduling; the clock uses elapsed wall time rather than decrementing by a fixed interval.
- The chess search is a compact in-browser engine, not Stockfish. Hard mode is stronger than the other modes but should not be represented as grandmaster-strength play.
