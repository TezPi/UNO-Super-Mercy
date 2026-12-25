// ============================================================================
// UNO!™ NO MERCY PLUS — Creative Room & Real-Time Multiplayer Client
// Works online via server.mjs SSE Room Hub AND gracefully offline in Local mode
// ============================================================================

const LOCAL_BOTS = [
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

function pickLocalUnusedBot(seats, slot) {
  const usedNames = new Set(seats.filter(Boolean).map((s) => s.name));
  const usedAvs = new Set(seats.filter(Boolean).map((s) => s.avatar));
  return (
    LOCAL_BOTS.find((b) => !usedNames.has(b.name) && !usedAvs.has(b.avatar)) ||
    LOCAL_BOTS.find((b) => !usedNames.has(b.name)) ||
    LOCAL_BOTS[(slot - 1) % LOCAL_BOTS.length]
  );
}

export class CreativeRoomClient {
  constructor(callbacks) {
    this.cb = callbacks; // onRoomUpdate, onGameState, onVfxEvent, onRemotePrompt, onRemotePromptReply, onPlayerAction, onGameOver, onKicked
    this.serverOnline = false;
    this.lanIPs = [];
    this.serverPort = null;

    this.code = null;
    this.clientId = null;
    this.room = null;
    this.sse = null;
    this.isLocalOnly = false;
  }

  get isHost() {
    if (!this.room) return true;
    return this.room.hostId === this.clientId;
  }

  get mySeatIndex() {
    if (!this.room || !this.clientId) return 0;
    const idx = this.room.seats.findIndex((s) => s && s.clientId === this.clientId);
    return idx >= 0 ? idx : 0;
  }

  get hasRemoteHumans() {
    if (!this.room) return false;
    return this.room.seats.some((s) => s && s.type === 'human' && s.clientId !== this.clientId);
  }

  async checkServer() {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        this.serverOnline = !!data.ok;
        this.lanIPs = data.lanIPs || [];
        this.serverPort = data.port || window.location.port;
        return true;
      }
    } catch {}
    this.serverOnline = false;
    return false;
  }

  getInviteUrl() {
    if (!this.code) return window.location.href;
    const loc = window.location;
    let origin = loc.origin;
    // If host opened via localhost and we know a LAN IP, show LAN invite URL for friends!
    if ((loc.hostname === 'localhost' || loc.hostname === '127.0.0.1') && this.lanIPs.length > 0) {
      const portPart = loc.port ? `:${loc.port}` : '';
      origin = `${loc.protocol}//${this.lanIPs[0]}${portPart}`;
    }
    return `${origin}/?room=${this.code}`;
  }

  async createRoom(playerName, playerAvatar, initialConfig = {}) {
    this.disconnect();
    const online = await this.checkServer();

    if (online) {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: playerName, avatar: playerAvatar, config: initialConfig })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể tạo phòng');
      this.isLocalOnly = false;
      this.code = data.code;
      this.clientId = data.clientId;
      this.room = data.room;
      this.lanIPs = data.lanIPs || this.lanIPs;
      this.connectSSE();
      this.cb.onRoomUpdate(this.room);
      return this.room;
    }

    // Local Creative Room fallback (works cleanly even on static GitHub Pages!)
    this.isLocalOnly = true;
    this.code = 'LOCAL-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    this.clientId = 'local_host';
    const maxPlayers = Math.max(2, Math.min(12, Number(initialConfig.maxPlayers) || 4));
    const seats = new Array(maxPlayers).fill(null);
    seats[0] = { type: 'human', clientId: this.clientId, name: playerName || 'Chủ Phòng', avatar: playerAvatar || 'you', vip: 'HOST', ready: true };
    for (let i = 1; i < maxPlayers; i++) {
      seats[i] = { type: 'bot', clientId: null, ...pickLocalUnusedBot(seats, i), ready: true };
    }
    this.room = {
      code: this.code,
      hostId: this.clientId,
      inGame: false,
      config: {
        arena: 'fiery',
        deckMode: 'no_mercy_plus',
        cardBack: 'Card_Back_Rainbow',
        maxPlayers,
        startCards: 7,
        mercyLimit: 25,
        stackMode: 'standard',
        enableZeroSeven: true,
        spellPowerMult: 1,
        drawRule: 'until_playable',
        ...initialConfig,
        maxPlayers
      },
      seats,
      chat: [{ sender: 'Hệ thống', text: `Đang mở Phòng Sáng Tạo ${maxPlayers} ghế (Local). Chạy "npm run dev" để mời tới 8 bạn bè chơi online cùng mạng!`, ts: Date.now() }]
    };
    this.cb.onRoomUpdate(this.room);
    return this.room;
  }

  async joinRoom(code, playerName, playerAvatar) {
    this.disconnect();
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('Vui lòng nhập mã phòng!');

    const online = await this.checkServer();
    if (!online) {
      throw new Error('Cần chạy game qua server "npm run dev" để tham gia phòng của bạn bè!');
    }

    const res = await fetch(`/api/rooms/${encodeURIComponent(cleanCode)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: playerName, avatar: playerAvatar })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Không thể vào phòng');

    this.isLocalOnly = false;
    this.code = data.code;
    this.clientId = data.clientId;
    this.room = data.room;
    this.connectSSE();
    this.cb.onRoomUpdate(this.room);
    return this.room;
  }

  connectSSE() {
    if (!this.code || !this.clientId || this.isLocalOnly) return;
    if (this.sse) this.sse.close();

    const url = `/api/rooms/${encodeURIComponent(this.code)}/events?clientId=${encodeURIComponent(this.clientId)}`;
    this.sse = new EventSource(url);

    this.sse.addEventListener('room_update', (e) => {
      try {
        this.room = JSON.parse(e.data);
        this.cb.onRoomUpdate(this.room);
      } catch {}
    });

    this.sse.addEventListener('kicked', (e) => {
      try {
        const d = JSON.parse(e.data);
        if (d.clientId === this.clientId) {
          this.disconnect();
          this.cb.onKicked();
        }
      } catch {}
    });

    ['game_state', 'vfx_event', 'remote_prompt', 'remote_prompt_reply', 'remote_prompt_cancel', 'player_action', 'game_over', 'ticker_msg', 'return_to_room'].forEach((evt) => {
      this.sse.addEventListener(evt, (e) => {
        try {
          const payload = JSON.parse(e.data);
          this.cb.onRelay(evt, payload);
        } catch {}
      });
    });
  }

  async fetchGameState() {
    if (!this.code || this.isLocalOnly) return null;
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(this.code)}/state`, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch {}
    return null;
  }

  async updateRoom(patch) {
    if (!this.room) return;
    if (this.isLocalOnly) {
      if (patch.config) {
        this.room.config = { ...this.room.config, ...patch.config };
        if (patch.config.maxPlayers !== undefined) {
          const nextCap = Math.max(2, Math.min(12, Number(patch.config.maxPlayers) || 4));
          this.room.config.maxPlayers = nextCap;
          while (this.room.seats.length < nextCap) {
            const idx = this.room.seats.length;
            this.room.seats.push({ type: 'bot', clientId: null, ...pickLocalUnusedBot(this.room.seats, idx), ready: true });
          }
          if (this.room.seats.length > nextCap) {
            this.room.seats.length = nextCap;
          }
        }
      }
      if (typeof patch.inGame === 'boolean') this.room.inGame = patch.inGame;
      if (patch.addBot !== undefined) {
        const slot = Number(patch.addBot);
        if (slot >= 1 && slot < this.room.seats.length && !this.room.seats[slot]) {
          this.room.seats[slot] = { type: 'bot', clientId: null, ...pickLocalUnusedBot(this.room.seats, slot), ready: true };
        }
      }
      if (patch.fillBots) {
        for (let i = 1; i < this.room.seats.length; i++) {
          if (!this.room.seats[i]) {
            this.room.seats[i] = { type: 'bot', clientId: null, ...pickLocalUnusedBot(this.room.seats, i), ready: true };
          }
        }
      }
      if (patch.clearSeat !== undefined) {
        const slot = Number(patch.clearSeat);
        if (slot >= 1 && slot < this.room.seats.length) this.room.seats[slot] = null;
      }
      if (patch.profile) {
        const me = this.room.seats[0];
        if (me) {
          if (patch.profile.name) me.name = patch.profile.name;
          if (patch.profile.avatar) me.avatar = patch.profile.avatar;
        }
      }
      this.cb.onRoomUpdate(this.room);
      return;
    }

    await fetch(`/api/rooms/${encodeURIComponent(this.code)}/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: this.clientId, ...patch })
    }).catch(() => {});
  }

  async sendChat(text) {
    if (!this.room || !text.trim()) return;
    if (this.isLocalOnly) {
      const me = this.room.seats[0];
      this.room.chat.push({ sender: me ? me.name : 'Bạn', text: text.trim(), ts: Date.now() });
      this.cb.onRoomUpdate(this.room);
      return;
    }
    await fetch(`/api/rooms/${encodeURIComponent(this.code)}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: this.clientId, text })
    }).catch(() => {});
  }

  async relay(type, payload) {
    if (!this.room || this.isLocalOnly || !this.code) return false;
    const url = `/api/rooms/${encodeURIComponent(this.code)}/relay`;
    const body = JSON.stringify({ clientId: this.clientId, type, payload });
    const critical = type === 'remote_prompt' || type === 'remote_prompt_reply' || type === 'player_action';
    const maxAttempts = critical ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body
        });
        if (res.ok) return true;
      } catch {}
      if (attempt + 1 < maxAttempts) {
        await new Promise((r) => setTimeout(r, 260));
      }
    }
    return false;
  }

  async leaveRoom() {
    const code = this.code;
    const cid = this.clientId;
    const wasLocal = this.isLocalOnly;
    this.disconnect();
    if (code && cid && !wasLocal) {
      await fetch(`/api/rooms/${encodeURIComponent(code)}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: cid })
      }).catch(() => {});
    }
  }

  disconnect() {
    if (this.sse) {
      this.sse.close();
      this.sse = null;
    }
    this.code = null;
    this.clientId = null;
    this.room = null;
  }
}
