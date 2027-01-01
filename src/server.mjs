import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GameEngine, GameError } from './game-engine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const PORT = Number.parseInt(process.env.PORT ?? '3000', 10);
const HOST = process.env.HOST ?? '0.0.0.0';
const MAX_BODY_BYTES = 8192;
const AUTO_REVEAL_DELAY_MS = 1200;
const HEARTBEAT_INTERVAL_MS = 15000;

/** Explicit static file allowlist prevents path traversal entirely. */
const STATIC_FILES = new Map([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
  ['/app.js', { file: 'app.js', type: 'application/javascript; charset=utf-8' }],
  ['/assets/avatar.png', { file: 'assets/avatar.png', type: 'image/png' }],
]);

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

const engine = new GameEngine();

/** @type {Set<{ res: http.ServerResponse, playerId: string | null }>} */
const sseClients = new Set();

/** @type {Map<string, number>} Active SSE streams per playerId */
const playerStreamCounts = new Map();

/** @type {NodeJS.Timeout | null} */
let autoRevealTimer = null;

function cancelAutoReveal() {
  if (autoRevealTimer !== null) {
    clearTimeout(autoRevealTimer);
    autoRevealTimer = null;
  }
}

function getLanUrls(port) {
  const preferred = [];
  const other = [];
  const interfaces = os.networkInterfaces();
  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    // Deprioritize virtual container/bridge interfaces when picking the family Wi-Fi link.
    const isVirtual = /^(docker|br-|veth|virbr|tun|tap)/i.test(name);
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        const url = `http://${info.address}:${port}`;
        if (!isVirtual && /^(192\.168\.|10\.)/.test(info.address)) {
          preferred.push(url);
        } else {
          other.push(url);
        }
      }
    }
  }
  return [...preferred, ...other];
}

function broadcastState() {
  const extra = { autoRevealing: autoRevealTimer !== null };
  for (const client of sseClients) {
    try {
      const payload = JSON.stringify(engine.getSnapshot(client.playerId, extra));
      client.res.write(`event: state\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function scheduleAutoReveal() {
  cancelAutoReveal();
  autoRevealTimer = setTimeout(() => {
    autoRevealTimer = null;
    if (engine.phase === 'voting' && engine.haveAllActivePlayersVoted()) {
      engine.revealResults(null);
      broadcastState();
    }
  }, AUTO_REVEAL_DELAY_MS);
  autoRevealTimer.unref();
}

/**
 * Writes a JSON response with security headers.
 * @param {http.ServerResponse} res
 * @param {number} status
 * @param {unknown} data
 */
function sendJson(res, status, data) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

/**
 * Reads and parses a bounded JSON request body.
 * @param {http.IncomingMessage} req
 * @returns {Promise<Record<string, unknown>>}
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] ?? '';
    if (!contentType.includes('application/json')) {
      reject(new GameError('Expected application/json content type.', 415));
      return;
    }

    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new GameError('Request body too large.', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        const parsed = text ? JSON.parse(text) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new GameError('JSON body must be an object.'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new GameError('Invalid JSON payload.'));
      }
    });
    req.on('error', () => reject(new GameError('Failed to read request body.')));
  });
}

/**
 * Extracts bearer/header token from incoming API request.
 * @param {http.IncomingMessage} req
 * @returns {string}
 */
function extractToken(req) {
  const header = req.headers['x-player-token'];
  if (typeof header === 'string' && header.length > 0) {
    return header;
  }
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function handleSse(req, res, url) {
  const token = url.searchParams.get('token') ?? '';
  const player = token ? engine.getPlayerByToken(token) : null;
  const playerId = player ? player.id : null;

  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();

  const client = { res, playerId };
  sseClients.add(client);

  if (playerId) {
    const count = (playerStreamCounts.get(playerId) ?? 0) + 1;
    playerStreamCounts.set(playerId, count);
    engine.setConnected(playerId, true);
  }

  // Send immediate snapshot to the newly connected client, and update presence for others.
  const initial = JSON.stringify(
    engine.getSnapshot(playerId, { autoRevealing: autoRevealTimer !== null }),
  );
  res.write(`event: state\ndata: ${initial}\n\n`);
  if (playerId) {
    broadcastState();
  }

  req.on('close', () => {
    sseClients.delete(client);
    if (playerId) {
      const remaining = (playerStreamCounts.get(playerId) ?? 1) - 1;
      if (remaining <= 0) {
        playerStreamCounts.delete(playerId);
        if (engine.setConnected(playerId, false)) {
          broadcastState();
        }
      } else {
        playerStreamCounts.set(playerId, remaining);
      }
    }
  });
}

function serveStatic(res, pathname) {
  const entry = STATIC_FILES.get(pathname);
  if (!entry) return false;
  const fullPath = path.join(PUBLIC_DIR, entry.file);
  try {
    const content = fs.readFileSync(fullPath);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': entry.type,
      'Cache-Control': 'no-cache',
    });
    res.end(content);
    return true;
  } catch {
    sendJson(res, 500, { error: 'Failed to load static asset.' });
    return true;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const method = req.method ?? 'GET';
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const pathname = url.pathname;

    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { ok: true, players: engine.players.size, phase: engine.phase });
      return;
    }

    if (method === 'GET' && pathname === '/api/info') {
      sendJson(res, 200, { lanUrls: getLanUrls(PORT), port: PORT });
      return;
    }

    if (method === 'GET' && pathname === '/api/events') {
      handleSse(req, res, url);
      return;
    }

    if (method === 'GET' && pathname === '/api/state') {
      const player = engine.getPlayerByToken(extractToken(req));
      sendJson(
        res,
        200,
        engine.getSnapshot(player?.id ?? null, { autoRevealing: autoRevealTimer !== null }),
      );
      return;
    }

    if (method === 'POST' && pathname === '/api/join') {
      const body = await readJsonBody(req);
      const { playerId, token } = engine.joinPlayer(body.name, body.emoji);
      cancelAutoReveal();
      broadcastState();
      sendJson(res, 201, {
        playerId,
        token,
        state: engine.getSnapshot(playerId, { autoRevealing: false }),
      });
      return;
    }

    if (method === 'POST' && pathname === '/api/settings') {
      const body = await readJsonBody(req);
      engine.updateSettings(extractToken(req), body);
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'POST' && pathname === '/api/questions') {
      const body = await readJsonBody(req);
      engine.addCustomQuestion(extractToken(req), body.question, body.tag);
      broadcastState();
      sendJson(res, 201, { ok: true });
      return;
    }

    if (method === 'DELETE' && pathname.startsWith('/api/questions/')) {
      const index = Number.parseInt(pathname.slice('/api/questions/'.length), 10);
      engine.removeCustomQuestion(extractToken(req), index);
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'POST' && pathname === '/api/start') {
      const body = await readJsonBody(req);
      cancelAutoReveal();
      engine.startNextRound(extractToken(req), body.customQuestion, body.customTag);
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'POST' && pathname === '/api/vote') {
      const body = await readJsonBody(req);
      const { allVoted } = engine.castVote(extractToken(req), body.targetId);
      if (allVoted) {
        scheduleAutoReveal();
      } else {
        cancelAutoReveal();
      }
      broadcastState();
      sendJson(res, 200, { ok: true, allVoted });
      return;
    }

    if (method === 'POST' && pathname === '/api/reveal') {
      cancelAutoReveal();
      engine.revealResults(extractToken(req));
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'POST' && pathname === '/api/finish') {
      cancelAutoReveal();
      engine.finishGame(extractToken(req));
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'POST' && pathname === '/api/lobby') {
      cancelAutoReveal();
      engine.returnToLobby(extractToken(req));
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'DELETE' && pathname.startsWith('/api/players/')) {
      const targetId = pathname.slice('/api/players/'.length);
      engine.removePlayer(extractToken(req), targetId);
      if (engine.phase === 'voting' && engine.haveAllActivePlayersVoted()) {
        scheduleAutoReveal();
      } else {
        cancelAutoReveal();
      }
      broadcastState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'GET' && serveStatic(res, pathname)) {
      return;
    }

    sendJson(res, 404, { error: 'Not found.' });
  } catch (err) {
    if (err instanceof GameError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }
    console.error('[server error]', err);
    sendJson(res, 500, { error: 'Internal server error.' });
  }
});

const heartbeat = setInterval(() => {
  for (const client of sseClients) {
    try {
      client.res.write(': heartbeat\n\n');
    } catch {
      sseClients.delete(client);
    }
  }
}, HEARTBEAT_INTERVAL_MS);
heartbeat.unref();

server.listen(PORT, HOST, () => {
  console.log('\n🎉 Family "Who Is Most Likely To?" server is running!');
  console.log(`   Local:   http://localhost:${PORT}`);
  const lanUrls = getLanUrls(PORT);
  if (lanUrls.length > 0) {
    console.log('   Wi-Fi / Family phones:');
    for (const url of lanUrls) {
      console.log(`            ${url}`);
    }
  }
  console.log('\n   Tip: Keep this strictly on your trusted home network (no TLS/auth).\n');
});

function shutdown() {
  cancelAutoReveal();
  clearInterval(heartbeat);
  for (const client of sseClients) {
    try {
      client.res.end();
    } catch {
      // ignore
    }
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
