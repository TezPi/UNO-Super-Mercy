import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

// ============================================================================
// REAL-TIME CREATIVE ROOM HUB (Zero external deps — Node HTTP + SSE!)
// ============================================================================
const rooms = new Map(); // code -> RoomState
const VALID_AVATARS = ['you', 'xiana', 'hau', 'risa', 'kaito', 'mina', 'bao', 'linh'];
const BOT_TEMPLATES = [
  { name: 'Xiana', avatar: 'xiana', vip: 'BOT' },
  { name: 'Hậu', avatar: 'hau', vip: 'BOT' },
  { name: 'RiSa', avatar: 'risa', vip: 'BOT' },
  { name: 'Kaito', avatar: 'kaito', vip: 'BOT' },
  { name: 'Mina', avatar: 'mina', vip: 'BOT' },
  { name: 'Bảo', avatar: 'bao', vip: 'BOT' },
  { name: 'Linh', avatar: 'linh', vip: 'BOT' },
  { name: 'Sora', avatar: 'kaito', vip: 'BOT' },
  { name: 'Vy', avatar: 'mina', vip: 'BOT' },
  { name: 'Long', avatar: 'bao', vip: 'BOT' },
  { name: 'An', avatar: 'linh', vip: 'BOT' }
];

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? genRoomCode() : code;
}

function genClientId() {
  return crypto.randomBytes(6).toString('hex');
}

function getLanIPs() {
  const ips = [];
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

function defaultConfig() {
  return {
    arena: 'fiery',
    deckMode: 'no_mercy_plus',
    cardBack: 'Card_Back_Rainbow',
    maxPlayers: 4,         // 2 to 8 seats!
    startCards: 7,
    mercyLimit: 25,
    stackMode: 'standard', // 'standard' (>=), 'any' (any +), 'off'
    enableZeroSeven: true,
    spellPowerMult: 1,     // 1 or 2
    drawRule: 'until_playable'
  };
}

function pickUnusedBot(seats, slot) {
  const usedNames = new Set(seats.filter(Boolean).map((s) => s.name));
  const usedAvs = new Set(seats.filter(Boolean).map((s) => s.avatar));
  return (
    BOT_TEMPLATES.find((b) => !usedNames.has(b.name) && !usedAvs.has(b.avatar)) ||
    BOT_TEMPLATES.find((b) => !usedNames.has(b.name)) ||
    BOT_TEMPLATES[(slot - 1) % BOT_TEMPLATES.length]
  );
}

function sanitizeRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    inGame: room.inGame,
    config: room.config,
    seats: room.seats.map((s) => (s ? {
      type: s.type, // 'human' | 'bot'
      clientId: s.clientId || null,
      name: s.name,
      avatar: s.avatar,
      vip: s.vip || 'VIP',
      ready: !!s.ready
    } : null)),
    chat: room.chat.slice(-24)
  };
}

function broadcastRoom(room, eventName, payload, excludeClientId = null) {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const [cid, res] of room.clients.entries()) {
    if (excludeClientId && cid === excludeClientId) continue;
    try {
      res.write(data);
    } catch {
      room.clients.delete(cid);
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let buf = '';
    req.on('data', (chunk) => {
      buf += chunk;
      if (buf.length > 2_000_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(buf ? JSON.parse(buf) : {}); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

// Cleanup stale rooms every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.clients.size === 0 && now - room.updatedAt > 15 * 60 * 1000) {
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000).unref();

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  // Server capability & LAN info check
  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, { ok: true, lanIPs: getLanIPs(), port: activePort });
    return true;
  }

  // POST /api/rooms — create a new Creative Room (supports 2 to 8 players!)
  if (pathname === '/api/rooms' && method === 'POST') {
    const body = await readJsonBody(req);
    const code = genRoomCode();
    const clientId = genClientId();
    const hostName = String(body.name || 'Chủ Phòng').trim().slice(0, 18) || 'Chủ Phòng';
    const hostAvatar = VALID_AVATARS.includes(body.avatar) ? body.avatar : 'you';
    const cfg = { ...defaultConfig(), ...(body.config || {}) };
    cfg.maxPlayers = Math.max(2, Math.min(12, Number(cfg.maxPlayers) || 4));

    const seats = new Array(cfg.maxPlayers).fill(null);
    seats[0] = { type: 'human', clientId, name: hostName, avatar: hostAvatar, vip: 'HOST', ready: true };
    seats[1] = { type: 'bot', clientId: null, ...pickUnusedBot(seats, 1), ready: true };

    const room = {
      code,
      hostId: clientId,
      inGame: false,
      lastGameState: null,
      pendingPrompt: null,
      config: cfg,
      seats,
      chat: [{ sender: 'Hệ thống', text: `Phòng sáng tạo ${code} (${cfg.maxPlayers} ghế) đã mở! Chia sẻ mã hoặc link để mời bạn bè.`, ts: Date.now() }],
      clients: new Map(),
      updatedAt: Date.now()
    };
    rooms.set(code, room);
    sendJson(res, 200, { code, clientId, seatIndex: 0, room: sanitizeRoom(room), lanIPs: getLanIPs() });
    return true;
  }

  // Match /api/rooms/:code[/action]
  const m = pathname.match(/^\/api\/rooms\/([A-Za-z0-9-]+)(?:\/([a-z]+))?$/);
  if (!m) return false;

  const code = m[1].toUpperCase();
  const action = m[2] || '';
  const room = rooms.get(code);
  if (!room) {
    sendJson(res, 404, { error: 'Không tìm thấy phòng với mã này!' });
    return true;
  }
  room.updatedAt = Date.now();

  // GET /api/rooms/:code
  if (!action && method === 'GET') {
    sendJson(res, 200, { room: sanitizeRoom(room), hasGameState: !!room.lastGameState });
    return true;
  }

  // GET /api/rooms/:code/state — HTTP fallback snapshot + active remote prompt if a guest missed an SSE frame
  if (action === 'state' && method === 'GET') {
    sendJson(res, 200, {
      inGame: room.inGame,
      state: room.lastGameState || null,
      pendingPrompt: room.inGame ? (room.pendingPrompt || null) : null,
      room: sanitizeRoom(room)
    });
    return true;
  }

  // GET /api/rooms/:code/events — SSE live stream (Cloud Run / mobile resilient)
  if (action === 'events' && method === 'GET') {
    const clientId = urlObj.searchParams.get('clientId') || genClientId();
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    if (typeof res.flushHeaders === 'function') res.flushHeaders();
    res.write(`retry: 2000\n\n`);
    res.write(`event: room_update\ndata: ${JSON.stringify(sanitizeRoom(room))}\n\n`);
    // If match is already live (e.g. guest reconnected or joined SSE right as host started), push latest state & pending prompt immediately!
    if (room.inGame && room.lastGameState && clientId !== room.hostId) {
      res.write(`event: game_state\ndata: ${JSON.stringify(room.lastGameState)}\n\n`);
      if (room.pendingPrompt && (!room.pendingPrompt.targetClientId || room.pendingPrompt.targetClientId === clientId)) {
        res.write(`event: remote_prompt\ndata: ${JSON.stringify(room.pendingPrompt)}\n\n`);
      }
    }
    room.clients.set(clientId, res);

    const ping = setInterval(() => {
      try { res.write(': ping\n\n'); } catch {}
    }, 12000);

    req.on('close', () => {
      clearInterval(ping);
      if (room.clients.get(clientId) === res) {
        room.clients.delete(clientId);
      }
    });
    return true;
  }

  // POST /api/rooms/:code/join — Guest joins an open slot (or replaces a Bot slot if full of bots)
  if (action === 'join' && method === 'POST') {
    const body = await readJsonBody(req);
    if (room.inGame) {
      sendJson(res, 409, { error: 'Phòng đang trong trận đấu! Hãy đợi ván hiện tại kết thúc.' });
      return true;
    }
    let seatIndex = room.seats.findIndex((s) => s === null);
    if (seatIndex === -1) {
      // Replace last bot slot if all slots are occupied
      for (let i = room.seats.length - 1; i >= 1; i--) {
        if (room.seats[i] && room.seats[i].type === 'bot') {
          seatIndex = i;
          break;
        }
      }
    }
    if (seatIndex === -1) {
      sendJson(res, 409, { error: `Phòng đã đủ ${room.seats.length} người chơi thật!` });
      return true;
    }

    const clientId = genClientId();
    const rawName = String(body.name || '').trim().slice(0, 18);
    const guestName = rawName || `Bạn ${seatIndex + 1}`;
    const usedAvatars = new Set(room.seats.filter(Boolean).map((s) => s.avatar));
    const fallbackAv = VALID_AVATARS.find((a) => !usedAvatars.has(a)) || VALID_AVATARS[seatIndex % VALID_AVATARS.length];
    const avatar = VALID_AVATARS.includes(body.avatar) ? body.avatar : fallbackAv;

    room.seats[seatIndex] = {
      type: 'human',
      clientId,
      name: guestName,
      avatar,
      vip: `P${seatIndex + 1}`,
      ready: true
    };
    room.chat.push({ sender: 'Hệ thống', text: `${guestName} đã tham gia phòng!`, ts: Date.now() });
    broadcastRoom(room, 'room_update', sanitizeRoom(room));
    sendJson(res, 200, { code, clientId, seatIndex, room: sanitizeRoom(room) });
    return true;
  }

  // POST /api/rooms/:code/leave
  if (action === 'leave' && method === 'POST') {
    const body = await readJsonBody(req);
    const cid = body.clientId;
    const idx = room.seats.findIndex((s) => s && s.clientId === cid);
    if (idx !== -1) {
      const leavingName = room.seats[idx].name;
      room.seats[idx] = null;
      room.chat.push({ sender: 'Hệ thống', text: `${leavingName} đã rời phòng.`, ts: Date.now() });
      if (room.pendingPrompt && room.pendingPrompt.targetClientId === cid) {
        room.pendingPrompt = null;
      }
      // Promote another human if host left
      if (room.hostId === cid) {
        const nextHuman = room.seats.find((s) => s && s.type === 'human');
        if (nextHuman) {
          room.hostId = nextHuman.clientId;
          nextHuman.vip = 'HOST';
          room.inGame = false;
          room.lastGameState = null;
          room.pendingPrompt = null;
        } else {
          rooms.delete(code);
          sendJson(res, 200, { ok: true, closed: true });
          return true;
        }
      }
      broadcastRoom(room, 'room_update', sanitizeRoom(room));
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  // POST /api/rooms/:code/update — Host updates config/maxPlayers/bots/kick; player updates self profile
  if (action === 'update' && method === 'POST') {
    const body = await readJsonBody(req);
    const cid = body.clientId;
    const isHost = cid === room.hostId;

    if (body.config && isHost) {
      room.config = { ...room.config, ...body.config };
      if (body.config.maxPlayers !== undefined) {
        const nextCap = Math.max(2, Math.min(12, Number(body.config.maxPlayers) || 4));
        room.config.maxPlayers = nextCap;
        while (room.seats.length < nextCap) room.seats.push(null);
        while (room.seats.length > nextCap) {
          const removed = room.seats.pop();
          if (removed && removed.clientId) {
            broadcastRoom(room, 'kicked', { clientId: removed.clientId });
          }
        }
      }
    }

    if (typeof body.inGame === 'boolean' && isHost) {
      room.inGame = body.inGame;
      if (!body.inGame) {
        room.lastGameState = null;
        room.pendingPrompt = null;
      }
    }

    if (body.addBot !== undefined && isHost) {
      const slot = Number(body.addBot);
      if (slot >= 1 && slot < room.seats.length && room.seats[slot] === null) {
        room.seats[slot] = { type: 'bot', clientId: null, ...pickUnusedBot(room.seats, slot), ready: true };
      }
    }

    if (body.fillBots && isHost) {
      for (let i = 1; i < room.seats.length; i++) {
        if (room.seats[i] === null) {
          room.seats[i] = { type: 'bot', clientId: null, ...pickUnusedBot(room.seats, i), ready: true };
        }
      }
    }

    if (body.clearSeat !== undefined && isHost) {
      const slot = Number(body.clearSeat);
      if (slot >= 1 && slot < room.seats.length && room.seats[slot]) {
        const kickedId = room.seats[slot].clientId;
        room.seats[slot] = null;
        if (kickedId) broadcastRoom(room, 'kicked', { clientId: kickedId });
      }
    }

    if (body.profile) {
      const seat = room.seats.find((s) => s && s.clientId === cid);
      if (seat) {
        if (body.profile.name) seat.name = String(body.profile.name).trim().slice(0, 18) || seat.name;
        if (VALID_AVATARS.includes(body.profile.avatar)) seat.avatar = body.profile.avatar;
        if (typeof body.profile.ready === 'boolean') seat.ready = body.profile.ready;
      }
    }

    broadcastRoom(room, 'room_update', sanitizeRoom(room));
    sendJson(res, 200, { room: sanitizeRoom(room) });
    return true;
  }

  // POST /api/rooms/:code/chat
  if (action === 'chat' && method === 'POST') {
    const body = await readJsonBody(req);
    const seat = room.seats.find((s) => s && s.clientId === body.clientId);
    const text = String(body.text || '').trim().slice(0, 140);
    if (text) {
      room.chat.push({ sender: seat ? seat.name : 'Người chơi', text, ts: Date.now() });
      if (room.chat.length > 40) room.chat.shift();
      broadcastRoom(room, 'room_update', sanitizeRoom(room));
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  // POST /api/rooms/:code/relay — Real-time game state, VFX, prompts & player action relay
  if (action === 'relay' && method === 'POST') {
    const body = await readJsonBody(req);
    const { type, payload, clientId } = body;
    if (type) {
      if (type === 'game_state' && clientId === room.hostId && payload) {
        room.inGame = true;
        const prev = room.lastGameState;
        const isNewer =
          !prev ||
          (payload.matchId && payload.matchId !== prev.matchId) ||
          (Number(payload.stateSeq) || 0) >= (Number(prev.stateSeq) || 0);
        if (isNewer) room.lastGameState = payload;
      } else if (type === 'remote_prompt' && clientId === room.hostId && payload) {
        room.pendingPrompt = payload;
      } else if (type === 'remote_prompt_reply' && payload) {
        if (room.pendingPrompt && room.pendingPrompt.promptId === payload.promptId) {
          room.pendingPrompt = null;
        }
      } else if (type === 'remote_prompt_cancel' && clientId === room.hostId) {
        if (!payload?.promptId || room.pendingPrompt?.promptId === payload.promptId) {
          room.pendingPrompt = null;
        }
      } else if ((type === 'game_over' || type === 'return_to_room') && clientId === room.hostId) {
        room.inGame = false;
        room.lastGameState = null;
        room.pendingPrompt = null;
      }
      broadcastRoom(room, type, payload || {}, clientId || null);
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  return false;
}

// ============================================================================
// HTTP SERVER (API + Static File Server)
// ============================================================================
function parsePort() {
  const argIdx = process.argv.findIndex((a) => a === '--port' || a === '-p');
  if (argIdx !== -1 && process.argv[argIdx + 1]) {
    const p = Number(process.argv[argIdx + 1]);
    if (Number.isInteger(p) && p > 0) return p;
  }
  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0) return envPort;
  return 5173;
}

let activePort = parsePort();

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://localhost:${activePort}`);

    if (urlObj.pathname.startsWith('/api/')) {
      const handled = await handleApi(req, res, urlObj);
      if (handled) return;
      sendJson(res, 404, { error: 'Not Found' });
      return;
    }

    let reqPath = decodeURIComponent(urlObj.pathname);
    if (reqPath === '/') reqPath = '/index.html';

    const safeRel = path.normalize(reqPath).replace(/^([/\\])+/, '');
    const filePath = path.resolve(ROOT, safeRel);
    const rel = path.relative(ROOT, filePath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('403 Forbidden');
      return;
    }

    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      const cacheControl = (ext === '.webp' || ext === '.png' || ext === '.woff2') ? 'public, max-age=3600' : 'no-cache';

      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': stat.size,
        'Cache-Control': cacheControl
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      stream.pipe(res);
    });
  } catch (err) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 Bad Request');
  }
});

function listenOn(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < 65535) {
      listenOn(port + 1);
    } else {
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  });
  server.listen(port, '0.0.0.0', () => {
    activePort = port;
    const ips = getLanIPs();
    console.log('');
    console.log('  UNO!™ Show \'Em No Mercy Plus — Creative Room Server');
    console.log(`  ➜  Local:   http://localhost:${port}/`);
    ips.forEach((ip) => {
      console.log(`  ➜  Network: http://${ip}:${port}/  (Chia sẻ link này cho bạn bè cùng mạng!)`);
    });
    console.log('  Press Ctrl+C to stop');
    console.log('');
  });
}

listenOn(activePort);
