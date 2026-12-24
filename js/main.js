// ============================================================================
// UNO!™ NO MERCY PLUS — Main UI Controller, Map Atmosphere & Creative Room
// Connects UnoGameEngine, VFXEngine, MapAmbientEngine, CreativeRoomClient
// ============================================================================

import { CARD_CATALOG, DECK_MODES, CARD_BACKS, cardArtHTML, getCardArtStyle } from './cards-data.js';
import { UnoGameEngine, COLOR_NAMES_VI, SEAT_LAYOUTS } from './engine.js';
import { vfx } from './vfx.js';
import { ambient } from './ambient.js';
import { sfx } from './audio.js';
import { ICONS } from './icons.js';
import { CreativeRoomClient } from './room.js';

const VALID_AVATARS = ['you', 'xiana', 'hau', 'risa', 'kaito', 'mina', 'bao', 'linh'];

const COLOR_HEX = {
  red: '#e52521',
  yellow: '#f7c200',
  blue: '#1677ff',
  green: '#1db942'
};

const COLOR_GLOW = {
  red: 'rgba(255, 59, 48, 0.36)',
  yellow: 'rgba(255, 224, 51, 0.42)',
  blue: 'rgba(22, 119, 255, 0.38)',
  green: 'rgba(34, 209, 80, 0.38)'
};

const MODE_CARDS_META = [
  {
    id: 'no_mercy_plus',
    cls: 'mc-plus',
    title: 'NO MERCY PLUS',
    mult: 'x20',
    reward: '+1,200',
    backCard: 'assets/cards/121_Wild_Mirror_Reflect.webp',
    frontCard: 'assets/cards/141_Wild_Draw_25_Sudden_Death.webp'
  },
  {
    id: 'wild_madness',
    cls: 'mc-chaos',
    title: 'SPELL MADNESS',
    mult: 'x10',
    reward: '+800',
    backCard: 'assets/cards/167_Wild_Freeze_Turn.webp',
    frontCard: 'assets/cards/211_Wild_Target_Draw_50.webp'
  },
  {
    id: 'scifi_neon',
    cls: 'mc-scifi',
    title: 'SCI-FI NEON',
    mult: 'x8',
    reward: '+600',
    backCard: 'assets/cards/110_SciFi_Blue_Draw_4.webp',
    frontCard: 'assets/cards/94_SciFi_Red_Draw_4.webp'
  },
  {
    id: 'no_mercy_classic',
    cls: 'mc-classic',
    title: 'CLASSIC MERCY',
    mult: 'x2',
    reward: '+300',
    backCard: 'assets/cards/65_Wild_Reverse_Draw_4.webp',
    frontCard: 'assets/cards/67_Wild_Draw_10.webp'
  }
];

const ARENAS = ['fiery', 'emerald', 'alpine', 'obsidian'];
const ARENA_NAMES_VI = {
  fiery: 'Đấu Trường Hỏa Diễm',
  emerald: 'Thảo Nguyên Gió Xuân',
  alpine: 'Băng Đảo Tuyết Trắng',
  obsidian: 'Lò Luyện Nham Thạch'
};

function avatarSpriteHTML(key = 'you', alt = '') {
  const safe = VALID_AVATARS.includes(key) ? key : 'you';
  return `<div class="avatar-sprite av-${safe}" role="img" aria-label="${alt.replace(/"/g, '&quot;')}"></div>`;
}

function hydrateIconSlots(root = document) {
  root.querySelectorAll('.icon-slot[data-icon]').forEach((slot) => {
    const key = slot.dataset.icon;
    if (ICONS[key]) slot.innerHTML = ICONS[key];
  });
}

// ============================================================================
// PERSISTENT PROFILE (Coins & Trophies)
// ============================================================================
const profile = loadProfile();
function loadProfile() {
  try {
    const raw = JSON.parse(localStorage.getItem('uno_nomercy_profile') || '{}');
    return {
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Chủ Phòng',
      avatar: VALID_AVATARS.includes(raw.avatar) ? raw.avatar : 'you',
      coins: typeof raw.coins === 'number' ? raw.coins : 2500,
      trophies: typeof raw.trophies === 'number' ? raw.trophies : 0,
      wins: typeof raw.wins === 'number' ? raw.wins : 0
    };
  } catch {
    return { name: 'Chủ Phòng', avatar: 'you', coins: 2500, trophies: 0, wins: 0 };
  }
}

function saveProfile() {
  try {
    localStorage.setItem('uno_nomercy_profile', JSON.stringify(profile));
  } catch {}
  document.getElementById('lobbyCoins').textContent = profile.coins.toLocaleString('en-US');
  document.getElementById('lobbyTrophies').textContent = String(profile.trophies);
}

const lobbyConfig = {
  deckMode: 'no_mercy_plus',
  playerCount: 4,
  arena: 'fiery',
  cardBack: 'Card_Back_Rainbow',
  drawRule: 'until_playable',
  mercyLimit: 25
};

let timerInterval = null;
let matchSeconds = 0;
let pendingTargetResolver = null;
let validTargetSet = new Set();
let lastDiscardCount = 0;

// Multiplayer / Guest State
let isRoomMatch = false;
let isGuestMode = false;
let guestSnapshot = null; // When playing as Guest in a friend's Creative Room
let myViewerSeat = 0;     // Seat index rendered at the bottom of THIS browser
let activeGuestMatchId = null;
let lastGuestStateSeq = 0;
let guestRecoveryTimer = null;
const remotePromptWaiters = new Map(); // promptId -> resolve(value)
let promptSeq = 1;

// ============================================================================
// SEAT ROTATION & COORDINATE HELPERS (Supports 2 to 8 Players — Host & Guest!)
// ============================================================================
function getSeatMapping(totalPlayers, viewerIdx) {
  const slots = SEAT_LAYOUTS[totalPlayers] || SEAT_LAYOUTS[8];
  const map = {};
  for (let offset = 0; offset < totalPlayers; offset++) {
    const pIdx = (viewerIdx + offset) % totalPlayers;
    map[pIdx] = slots[offset];
  }
  return map;
}

function getActiveState() {
  if (isGuestMode && guestSnapshot) return guestSnapshot;
  return engine.players.length ? engine.exportSnapshot() : null;
}

function getRectCenter(el) {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function getPlayerSeatCenter(playerIdx) {
  const st = getActiveState();
  if (!st || !st.players.length) return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  if (playerIdx === myViewerSeat) {
    return getRectCenter(document.getElementById('playerHand'));
  }
  const seatEl = document.getElementById(`oppSeat_${playerIdx}`);
  const avatar = seatEl?.querySelector('.uno-avatar-frame') || seatEl;
  return getRectCenter(avatar);
}

function getDiscardCenter() { return getRectCenter(document.getElementById('discardPile')); }
function getDrawPileCenter() { return getRectCenter(document.getElementById('drawPileBtn')); }

// ============================================================================
// CREATIVE ROOM MULTIPLAYER CLIENT
// ============================================================================
function applyGuestGameState(payload) {
  if (!payload || !Array.isArray(payload.players) || payload.players.length === 0) return;
  const incomingMatchId = payload.matchId || null;
  const isNewMatch = !isGuestMode || (incomingMatchId && incomingMatchId !== activeGuestMatchId);

  if (isNewMatch) {
    clearTimeout(guestRecoveryTimer);
    guestRecoveryTimer = null;
    enterGuestArena(payload);
  } else {
    const seq = Number(payload.stateSeq) || 0;
    if (seq > 0 && seq < lastGuestStateSeq) return; // Ignore stale out-of-order frame
    if (seq > 0) lastGuestStateSeq = seq;
    guestSnapshot = payload;
  }
  renderArena();
}

async function pullGuestIntoLiveMatchIfNeeded(room, attempt = 0) {
  if (!room || roomClient.isHost || roomClient.isLocalOnly) return;
  if (room.inGame && !isGuestMode) {
    const res = await roomClient.fetchGameState();
    if (res && res.state && res.state.players && res.state.players.length) {
      applyGuestGameState(res.state);
      return;
    }
    // Host might still be initializing the deck — retry briefly so Guest NEVER stays stuck in lobby!
    if (attempt < 6 && roomClient.room && roomClient.room.inGame && !isGuestMode) {
      clearTimeout(guestRecoveryTimer);
      guestRecoveryTimer = setTimeout(() => {
        pullGuestIntoLiveMatchIfNeeded(roomClient.room, attempt + 1);
      }, 350);
    }
  }
}

const roomClient = new CreativeRoomClient({
  onRoomUpdate: (room) => {
    renderCreativeRoom(room);
    pullGuestIntoLiveMatchIfNeeded(room, 0);
  },

  onKicked: () => {
    clearTimeout(guestRecoveryTimer);
    guestRecoveryTimer = null;
    isRoomMatch = false;
    isGuestMode = false;
    activeGuestMatchId = null;
    guestSnapshot = null;
    document.getElementById('creativeRoomModal').classList.add('hidden');
    alert('Chủ phòng đã mời bạn ra khỏi phòng.');
  },

  onRelay: async (type, payload) => {
    // HOST receives actions & prompt replies from Guests
    if (roomClient.room && roomClient.isHost && isRoomMatch) {
      if (type === 'player_action') {
        const seatIdx = Number(payload.seatIndex);
        if (payload.action === 'play') await engine.humanPlayCard(payload.cardUid, null, seatIdx);
        else if (payload.action === 'draw') await engine.humanDrawClick(seatIdx);
        else if (payload.action === 'penalty') await engine.humanAcceptPenalty(seatIdx);
        else if (payload.action === 'uno') engine.humanCallUno(seatIdx);
        else if (payload.action === 'catch') await engine.humanCatchBotUno();
        else if (payload.action === 'sort') engine.sortHumanHand(seatIdx);
      } else if (type === 'remote_prompt_reply') {
        const waiter = remotePromptWaiters.get(payload.promptId);
        if (waiter) {
          remotePromptWaiters.delete(payload.promptId);
          waiter(payload.value);
        }
      }
      return;
    }

    // GUEST receives live match state, VFX, prompts, return-to-room, and victory from Host!
    if (roomClient.room && !roomClient.isHost) {
      if (type === 'game_state') {
        applyGuestGameState(payload);
      } else if (type === 'return_to_room') {
        returnToLobby();
      } else if (type === 'ticker_msg') {
        const el = document.getElementById('actionTicker');
        if (el) el.textContent = payload.text || '';
      } else if (type === 'vfx_event') {
        if (isGuestMode) replayNetworkVFX(payload);
      } else if (type === 'remote_prompt' && payload.seatIndex === myViewerSeat) {
        let value = null;
        if (payload.kind === 'color') value = await showColorPickerModal(payload.promptText, false);
        else if (payload.kind === 'dual_color') value = await showColorPickerModal('Chọn 2 MÀU cùng lúc!', true);
        else if (payload.kind === 'target') value = await enterTargetSelectionMode(payload.promptText, payload.candidates);
        else if (payload.kind === 'decree') value = await showCustomDecreeModal(payload.decrees);
        roomClient.relay('remote_prompt_reply', { promptId: payload.promptId, value });
      } else if (type === 'game_over') {
        showGameOverModal({
          ...payload,
          isHumanWin: payload.winnerIndex === myViewerSeat
        });
      }
    }
  }
});

function broadcastStateIfHost() {
  if (isRoomMatch && roomClient.isHost && !roomClient.isLocalOnly && engine.players.length) {
    roomClient.relay('game_state', engine.exportSnapshot());
  }
}

function broadcastVfxIfHost(vfxPayload) {
  if (isRoomMatch && roomClient.isHost && !roomClient.isLocalOnly) {
    roomClient.relay('vfx_event', vfxPayload);
  }
}

function requestRemotePrompt(seatIndex, kind, extra = {}) {
  return new Promise((resolve) => {
    const promptId = `p_${promptSeq++}_${Date.now()}`;
    remotePromptWaiters.set(promptId, resolve);
    roomClient.relay('remote_prompt', { promptId, seatIndex, kind, ...extra });
  });
}

function replayNetworkVFX(p) {
  const st = getActiveState();
  const backImg = CARD_BACKS[st?.settings?.cardBack] || CARD_BACKS.Card_Back_Rainbow;
  if (p.kind === 'play_flight') {
    sfx.cardPlay();
    vfx.flyCard(getPlayerSeatCenter(p.playerIdx), getDiscardCenter(), p.card.file, { duration: 330, spin: p.card.rot || 0, scaleStart: 0.75, scaleEnd: 1.04 });
  } else if (p.kind === 'draw_flight') {
    vfx.flyDrawBarrage(getDrawPileCenter(), getPlayerSeatCenter(p.playerIdx), backImg, p.count);
  } else if (p.kind === 'spell') {
    const casterPt = getPlayerSeatCenter(p.casterIdx ?? 0);
    const targetPt = p.targetIdx !== undefined ? getPlayerSeatCenter(p.targetIdx) : getDiscardCenter();
    const allTargetPts = p.targetIndices ? p.targetIndices.map((idx) => getPlayerSeatCenter(idx)) : [targetPt];
    const allSeatPts = st ? st.players.filter((x) => !x.eliminated).map((x) => getPlayerSeatCenter(x.index)) : [];
    vfx.playSpellVFX(p.card, { casterPt, targetPt, allTargetPts, allSeatPts, chosenColor: p.chosenColor, direction: p.direction, cardBack: backImg });
  } else if (p.kind === 'shield') {
    sfx.shield();
    const pt = getPlayerSeatCenter(p.playerIdx);
    vfx.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${pt.x}px`, top: `${pt.y}px` }, '', 1100);
    vfx.spawnStamp(pt.x, pt.y, 'BLOCKED!', '#38bdf8', 'rgba(56,189,248,0.95)');
  } else if (p.kind === 'uno') {
    vfx.playUnoBurst(p.name);
  } else if (p.kind === 'ko') {
    vfx.playMercyKO(getPlayerSeatCenter(p.playerIdx), p.name);
  } else if (p.kind === 'roulette') {
    playRouletteModal(p.victimName, p.targetColor, p.drawnCards, p.title);
  }
}

// ============================================================================
// ENGINE INITIALIZATION & BRIDGE HOOKS
// ============================================================================
const engine = new UnoGameEngine({
  onRender: () => {
    renderArena();
    broadcastStateIfHost();
  },

  onTicker: (msg) => {
    const el = document.getElementById('actionTicker');
    if (el) el.textContent = msg;
    if (isRoomMatch && roomClient.isHost && !roomClient.isLocalOnly) {
      roomClient.relay('ticker_msg', { text: msg });
    }
  },

  onPlayCardFlight: async (playerIdx, card, sourceEl) => {
    broadcastVfxIfHost({ kind: 'play_flight', playerIdx, card });
    const fromPt = sourceEl ? getRectCenter(sourceEl) : getPlayerSeatCenter(playerIdx);
    const toPt = getDiscardCenter();
    await vfx.flyCard(fromPt, toPt, card.file, {
      duration: 330,
      spin: card.rot || 0,
      scaleStart: sourceEl ? 1.0 : 0.65,
      scaleEnd: 1.04
    });
  },

  onDrawFlight: (playerIdx, count) => {
    broadcastVfxIfHost({ kind: 'draw_flight', playerIdx, count });
    vfx.flyDrawBarrage(getDrawPileCenter(), getPlayerSeatCenter(playerIdx), engine.cardBackImg, count);
  },

  onSpellVFX: (card, info = {}) => {
    broadcastVfxIfHost({
      kind: 'spell',
      card,
      casterIdx: info.casterIdx ?? 0,
      targetIdx: info.targetIdx,
      targetIndices: info.targetIndices,
      chosenColor: info.chosenColor || engine.activeColor,
      direction: info.direction ?? engine.direction
    });
    const casterPt = getPlayerSeatCenter(info.casterIdx ?? 0);
    const targetPt = info.targetIdx !== undefined ? getPlayerSeatCenter(info.targetIdx) : getDiscardCenter();
    const allTargetPts = info.targetIndices
      ? info.targetIndices.map((idx) => getPlayerSeatCenter(idx))
      : [targetPt];
    const allSeatPts = engine.getActivePlayers().map((p) => getPlayerSeatCenter(p.index));

    vfx.playSpellVFX(card, {
      casterPt,
      targetPt,
      allTargetPts,
      allSeatPts,
      chosenColor: info.chosenColor || engine.activeColor,
      direction: info.direction ?? engine.direction,
      cardBack: engine.cardBackImg
    });
  },

  onShieldBlock: (playerIdx) => {
    broadcastVfxIfHost({ kind: 'shield', playerIdx });
    sfx.shield();
    const pt = getPlayerSeatCenter(playerIdx);
    vfx.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${pt.x}px`, top: `${pt.y}px` }, '', 1100);
    vfx.spawnStamp(pt.x, pt.y, 'BLOCKED!', '#38bdf8', 'rgba(56,189,248,0.95)');
  },

  onUnoBurst: (name) => {
    broadcastVfxIfHost({ kind: 'uno', name });
    vfx.playUnoBurst(name);
  },

  onMercyKO: (playerIdx, name) => {
    broadcastVfxIfHost({ kind: 'ko', playerIdx, name });
    vfx.playMercyKO(getPlayerSeatCenter(playerIdx), name);
  },

  onPickColor: (promptText, caster) => {
    if (caster && caster.isRemote) return requestRemotePrompt(caster.index, 'color', { promptText });
    return showColorPickerModal(promptText, false);
  },

  onPickDualColor: (caster) => {
    if (caster && caster.isRemote) return requestRemotePrompt(caster.index, 'dual_color');
    return showColorPickerModal('Chọn 2 MÀU cùng lúc (Song Màu Âm Dương)!', true);
  },

  onPickTarget: (promptText, candidateIndices, caster) => {
    if (caster && caster.isRemote) return requestRemotePrompt(caster.index, 'target', { promptText, candidates: candidateIndices });
    return enterTargetSelectionMode(promptText, candidateIndices);
  },

  onPickDecree: (decrees, caster) => {
    if (caster && caster.isRemote) return requestRemotePrompt(caster.index, 'decree', { decrees });
    return showCustomDecreeModal(decrees);
  },

  onRouletteSpin: (victimName, targetColor, drawnCards, title) => {
    broadcastVfxIfHost({ kind: 'roulette', victimName, targetColor, drawnCards, title });
    return playRouletteModal(victimName, targetColor, drawnCards, title);
  },

  onGameOver: (result) => {
    if (isRoomMatch && roomClient.isHost && !roomClient.isLocalOnly) {
      roomClient.updateRoom({ inGame: false });
      roomClient.relay('game_over', { ...result, winnerIndex: result.winner.index });
    }
    showGameOverModal(result);
  }
});

// ============================================================================
// LOBBY RENDERING & EVENTS
// ============================================================================
function initLobby() {
  saveProfile();
  const modeList = document.getElementById('deckModeList');
  modeList.innerHTML = '';

  MODE_CARDS_META.forEach((meta) => {
    const mode = DECK_MODES[meta.id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mode-card-tile ${meta.cls} ${lobbyConfig.deckMode === meta.id ? 'active' : ''}`;
    btn.dataset.mode = meta.id;
    btn.innerHTML = `
      <span class="mc-crown-pin" aria-hidden="true">${ICONS.crown}</span>
      <span class="mc-badge">${mode.badge}</span>
      <div class="mc-card-fan">
        <div class="mc-fan-item mc-fan-back">${cardArtHTML(meta.backCard)}</div>
        <div class="mc-fan-item mc-fan-front">${cardArtHTML(meta.frontCard, meta.title)}</div>
      </div>
      <div class="mc-mult">${meta.mult}</div>
      <div class="mc-title">${meta.title}</div>
      <div class="mc-desc">${mode.desc}</div>
      <div class="mc-reward-pill">${ICONS.coin}<span>${meta.reward}</span></div>
    `;
    btn.addEventListener('click', () => {
      sfx.click();
      lobbyConfig.deckMode = meta.id;
      modeList.querySelectorAll('.mode-card-tile').forEach((el) => el.classList.toggle('active', el.dataset.mode === meta.id));
    });
    modeList.appendChild(btn);
  });

  bindSeg('playerCountSeg', '.blue-seg-btn', (val) => { lobbyConfig.playerCount = Number(val); });
  bindSeg('cardBackSeg', '.seg-btn', (val) => { lobbyConfig.cardBack = val; });
  bindSeg('drawRuleSeg', '.seg-btn', (val) => { lobbyConfig.drawRule = val; });
  bindSeg('mercyLimitSeg', '.seg-btn', (val) => { lobbyConfig.mercyLimit = Number(val); });

  document.querySelectorAll('#arenaSwatches .arena-thumb').forEach((sw) => {
    sw.addEventListener('click', () => {
      sfx.click();
      lobbyConfig.arena = sw.dataset.arena;
      document.body.dataset.arena = lobbyConfig.arena;
      document.querySelectorAll('#arenaSwatches .arena-thumb').forEach((el) => el.classList.toggle('active', el === sw));
    });
  });

  document.getElementById('btnStartGame').addEventListener('click', () => startQuickMatch());
  document.getElementById('btnOpenCreativeRoom').addEventListener('click', openCreativeRoomAsHost);
  document.getElementById('btnOpenCodexLobby').addEventListener('click', () => openCodex('rules'));
  document.getElementById('btnCodexCardsLobby').addEventListener('click', () => openCodex('wild'));
  document.getElementById('btnOpenRanks').addEventListener('click', openRanksModal);
}

function bindSeg(containerId, selector, onChange) {
  const root = document.getElementById(containerId);
  if (!root) return;
  root.querySelectorAll(selector).forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      root.querySelectorAll(selector).forEach((el) => el.classList.toggle('active', el === btn));
      onChange(btn.dataset.val);
    });
  });
}

function setSegActive(containerId, val) {
  const root = document.getElementById(containerId);
  if (!root) return;
  const target = String(val);
  root.querySelectorAll('button[data-val]').forEach((el) => {
    el.classList.toggle('active', el.dataset.val === target);
  });
}

// ============================================================================
// CREATIVE ROOM UI CONTROLLER
// ============================================================================
async function openCreativeRoomAsHost() {
  sfx.click();
  document.getElementById('crPlayerNameInput').value = profile.name;
  syncAvatarPickButtons(profile.avatar);
  document.getElementById('creativeRoomModal').classList.remove('hidden');
  try {
    await roomClient.createRoom(profile.name, profile.avatar, {
      arena: lobbyConfig.arena,
      deckMode: lobbyConfig.deckMode,
      cardBack: lobbyConfig.cardBack,
      maxPlayers: Math.max(2, Math.min(8, Number(lobbyConfig.playerCount) || 4)),
      mercyLimit: lobbyConfig.mercyLimit,
      drawRule: lobbyConfig.drawRule
    });
  } catch (err) {
    document.getElementById('creativeRoomStatus').textContent = err.message;
  }
}

async function joinCreativeRoomByCode(code) {
  sfx.click();
  isRoomMatch = true;
  const preferredName = profile.name && profile.name !== 'Chủ Phòng' ? profile.name : '';
  document.getElementById('crPlayerNameInput').value = preferredName || 'Người chơi';
  syncAvatarPickButtons(profile.avatar);
  document.getElementById('creativeRoomModal').classList.remove('hidden');
  try {
    const room = await roomClient.joinRoom(code, preferredName, profile.avatar);
    document.getElementById('joinRoomCodeInput').value = '';
    const mySeat = room?.seats?.find((s) => s && s.clientId === roomClient.clientId);
    if (mySeat) {
      document.getElementById('crPlayerNameInput').value = mySeat.name;
      syncAvatarPickButtons(mySeat.avatar);
    }
  } catch (err) {
    document.getElementById('creativeRoomStatus').textContent = err.message;
  }
}

function syncAvatarPickButtons(avKey) {
  document.querySelectorAll('#crAvatarPicks .cr-av-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.av === avKey);
  });
}

function renderCreativeRoom(room) {
  if (!room) return;
  const isHost = roomClient.isHost;
  document.getElementById('roomCodeDisplay').textContent = room.code;

  const statusEl = document.getElementById('creativeRoomStatus');
  if (roomClient.isLocalOnly) {
    statusEl.textContent = `Chế độ Phòng Sáng Tạo ${room.seats.length} người (Local) — Chạy "npm run dev" để mời bạn bè chơi online!`;
  } else {
    statusEl.textContent = isHost
      ? `Bạn là Chủ Phòng (${room.code}) — Hỗ trợ tối đa 8 người! Chia sẻ Link mời để bạn bè vào bàn!`
      : `Đã tham gia phòng ${room.code} — Chờ Chủ Phòng bắt đầu trận đấu!`;
  }

  // Render 2-8 Seats
  const seatsGrid = document.getElementById('creativeSeatsGrid');
  seatsGrid.innerHTML = '';
  seatsGrid.classList.toggle('is-dense', room.seats.length > 4);
  room.seats.forEach((seat, idx) => {
    const card = document.createElement('div');
    if (seat) {
      const isMe = seat.clientId && seat.clientId === roomClient.clientId;
      card.className = `cr-seat-card ${isMe ? 'is-me' : ''}`;
      const roleLabel = seat.vip === 'HOST' ? 'CHỦ PHÒNG' : seat.type === 'human' ? 'BẠN BÈ (ONLINE)' : 'BOT AI';
      card.innerHTML = `
        <div class="cr-seat-av">${avatarSpriteHTML(seat.avatar, seat.name)}</div>
        <div class="cr-seat-meta">
          <span class="cr-seat-name">${seat.name}${isMe ? ' (Bạn)' : ''}</span>
          <span class="cr-seat-role">${roleLabel}</span>
        </div>
        ${isHost && idx > 0 ? `<button type="button" class="mini-red-btn" data-clear="${idx}">Xóa</button>` : ''}
      `;
      const clearBtn = card.querySelector('[data-clear]');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          sfx.click();
          roomClient.updateRoom({ clearSeat: idx });
        });
      }
    } else {
      card.className = 'cr-seat-card is-empty';
      card.innerHTML = `
        <div class="cr-seat-meta">
          <span class="cr-seat-name" style="opacity:0.7">Ghế #${idx + 1} trống</span>
          <span class="cr-seat-role">Chờ bạn bè hoặc thêm Bot</span>
        </div>
        ${isHost ? `<button type="button" class="mini-cyan-btn" data-addbot="${idx}">${ICONS.plus}<span>Bot</span></button>` : ''}
      `;
      const addBtn = card.querySelector('[data-addbot]');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          sfx.click();
          roomClient.updateRoom({ addBot: idx });
        });
      }
    }
    seatsGrid.appendChild(card);
  });

  // Render Seats Counter & Quick Fill Bots Button
  const filledCount = room.seats.filter(Boolean).length;
  const totalSlots = room.seats.length;
  const counterEl = document.getElementById('crSeatsCounter');
  if (counterEl) counterEl.textContent = `Ghế bàn đấu: ${filledCount} / ${totalSlots}`;
  const fillBotsBtn = document.getElementById('btnFillBots');
  if (fillBotsBtn) fillBotsBtn.classList.toggle('hidden', !isHost || filledCount >= totalSlots);

  // Render Live Chat
  const chatBox = document.getElementById('crChatMessages');
  chatBox.innerHTML = (room.chat || []).map((m) => `
    <div class="cr-chat-line"><strong>${escapeHtml(m.sender)}:</strong><span>${escapeHtml(m.text)}</span></div>
  `).join('');
  chatBox.scrollTop = chatBox.scrollHeight;

  // Sync Rules Panel with room.config
  const cfg = room.config;
  const rulesPanel = document.getElementById('crRulesPanel');
  rulesPanel.classList.toggle('readonly', !isHost);
  document.querySelectorAll('#crMapPicker .arena-thumb').forEach((el) => {
    el.classList.toggle('active', el.dataset.arena === cfg.arena);
  });
  setSegActive('crMaxPlayersSeg', cfg.maxPlayers || totalSlots);
  setSegActive('crDeckModeSeg', cfg.deckMode);
  setSegActive('crStartCardsSeg', cfg.startCards);
  setSegActive('crMercySeg', cfg.mercyLimit);
  setSegActive('crStackSeg', cfg.stackMode);
  setSegActive('crZeroSevenSeg', cfg.enableZeroSeven);
  setSegActive('crSpellMultSeg', cfg.spellPowerMult);
  setSegActive('crDrawRuleSeg', cfg.drawRule);

  // Sync Start Button
  const startBtn = document.getElementById('btnStartCreativeMatch');
  const hint = document.getElementById('crHostHint');
  if (isHost) {
    startBtn.classList.remove('hidden');
    startBtn.disabled = filledCount < 2;
    hint.textContent = filledCount < 2
      ? 'Cần tối thiểu 2 người chơi (hoặc bấm +Bot) để bắt đầu!'
      : `Đã sẵn sàng ${filledCount}/${totalSlots} người • Bản đồ: ${ARENA_NAMES_VI[cfg.arena] || cfg.arena}`;
  } else {
    startBtn.classList.add('hidden');
    hint.textContent = `Chờ Chủ Phòng nhấn Bắt Đầu... (${filledCount}/${totalSlots}) • ${ARENA_NAMES_VI[cfg.arena] || cfg.arena}`;
  }
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function wireCreativeRoomControls() {
  document.getElementById('btnCloseCreativeRoom').addEventListener('click', async () => {
    sfx.click();
    clearTimeout(guestRecoveryTimer);
    guestRecoveryTimer = null;
    isRoomMatch = false;
    isGuestMode = false;
    activeGuestMatchId = null;
    lastGuestStateSeq = 0;
    guestSnapshot = null;
    document.getElementById('creativeRoomModal').classList.add('hidden');
    await roomClient.leaveRoom();
  });

  // Safety net: if a Guest is waiting in Creative Room (or switches back from another mobile tab),
  // periodically check /api/rooms/:code/state so a buffered/dropped SSE frame can NEVER leave them stuck!
  setInterval(async () => {
    if (!roomClient.room || roomClient.isHost || roomClient.isLocalOnly) return;
    const modalOpen = !document.getElementById('creativeRoomModal').classList.contains('hidden');
    if (modalOpen && !isGuestMode) {
      const res = await roomClient.fetchGameState();
      if (res?.room) {
        roomClient.room = res.room;
        renderCreativeRoom(res.room);
      }
      if (res?.inGame && res.state && res.state.players?.length) {
        applyGuestGameState(res.state);
      }
    }
  }, 2000);

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    if (!roomClient.room || roomClient.isHost || roomClient.isLocalOnly) return;
    const res = await roomClient.fetchGameState();
    if (res?.inGame && res.state && res.state.players?.length) {
      applyGuestGameState(res.state);
    } else if (res?.room) {
      roomClient.room = res.room;
      renderCreativeRoom(res.room);
    }
  });

  document.getElementById('btnCopyInviteLink').addEventListener('click', async () => {
    sfx.click();
    const url = roomClient.getInviteUrl();
    const lbl = document.getElementById('copyInviteLabel');
    try {
      await navigator.clipboard.writeText(url);
      lbl.textContent = 'ĐÃ SAO CHÉP LINK!';
    } catch {
      window.prompt('Sao chép link mời bạn bè này:', url);
      lbl.textContent = 'SẴN SÀNG GỬI!';
    }
    setTimeout(() => { lbl.textContent = 'SAO CHÉP LINK MỜI'; }, 2200);
  });

  document.getElementById('btnJoinRoomByCode').addEventListener('click', () => {
    const code = document.getElementById('joinRoomCodeInput').value.trim();
    if (code) joinCreativeRoomByCode(code);
  });

  document.getElementById('btnFillBots').addEventListener('click', () => {
    if (!roomClient.isHost) return;
    sfx.click();
    roomClient.updateRoom({ fillBots: true });
  });

  // Name & 3D Avatar live updates
  const nameInput = document.getElementById('crPlayerNameInput');
  nameInput.addEventListener('change', () => {
    const clean = nameInput.value.trim().slice(0, 16) || 'Người chơi';
    profile.name = clean;
    saveProfile();
    roomClient.updateRoom({ profile: { name: clean } });
  });

  document.querySelectorAll('#crAvatarPicks .cr-av-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      profile.avatar = btn.dataset.av;
      saveProfile();
      syncAvatarPickButtons(profile.avatar);
      roomClient.updateRoom({ profile: { avatar: profile.avatar } });
    });
  });

  // Live Chat form
  document.getElementById('crChatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('crChatInput');
    const txt = input.value.trim();
    if (!txt) return;
    sfx.click();
    input.value = '';
    roomClient.sendChat(txt);
  });

  // Host Creative Rules bindings
  document.querySelectorAll('#crMapPicker .arena-thumb').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!roomClient.isHost) return;
      sfx.click();
      roomClient.updateRoom({ config: { arena: btn.dataset.arena } });
    });
  });

  const bindRuleSeg = (id, key, transform = (v) => v) => {
    const root = document.getElementById(id);
    if (!root) return;
    root.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!roomClient.isHost) return;
        sfx.click();
        roomClient.updateRoom({ config: { [key]: transform(btn.dataset.val) } });
      });
    });
  };

  bindRuleSeg('crMaxPlayersSeg', 'maxPlayers', Number);
  bindRuleSeg('crDeckModeSeg', 'deckMode');
  bindRuleSeg('crStartCardsSeg', 'startCards', Number);
  bindRuleSeg('crMercySeg', 'mercyLimit', Number);
  bindRuleSeg('crStackSeg', 'stackMode');
  bindRuleSeg('crZeroSevenSeg', 'enableZeroSeven', (v) => v === 'true');
  bindRuleSeg('crSpellMultSeg', 'spellPowerMult', Number);
  bindRuleSeg('crDrawRuleSeg', 'drawRule');

  // Host Starts Creative Room Match!
  document.getElementById('btnStartCreativeMatch').addEventListener('click', () => {
    if (!roomClient.isHost || !roomClient.room) return;
    const roster = roomClient.room.seats.filter(Boolean);
    if (roster.length < 2) return;
    startCreativeMatch(roomClient.room.config, roster);
  });
}

// ============================================================================
// MATCH LIFECYCLE & TIMER (Quick Match, Creative Host Match, Creative Guest)
// ============================================================================
function openArenaUI(arenaId, cardBackKey) {
  document.body.dataset.arena = arenaId || 'fiery';
  document.getElementById('lobbyScreen').classList.remove('active');
  document.getElementById('creativeRoomModal').classList.add('hidden');
  document.getElementById('gameOverModal').classList.add('hidden');
  document.getElementById('gameScreen').classList.add('active');
  const backPath = CARD_BACKS[cardBackKey] || CARD_BACKS.Card_Back_Rainbow;
  document.getElementById('drawPileBackArt').setAttribute('style', getCardArtStyle(backPath));
  ambient.start(arenaId || 'fiery');
  lastDiscardCount = 0;
  startMatchTimer();
}

function startQuickMatch() {
  sfx.unoShout();
  isRoomMatch = false;
  isGuestMode = false;
  guestSnapshot = null;
  myViewerSeat = 0;

  openArenaUI(lobbyConfig.arena, lobbyConfig.cardBack);
  engine.startMatch({
    arena: lobbyConfig.arena,
    deckMode: lobbyConfig.deckMode,
    playerCount: lobbyConfig.playerCount,
    cardBack: lobbyConfig.cardBack,
    drawRule: lobbyConfig.drawRule,
    mercyLimit: lobbyConfig.mercyLimit,
    startCards: 7,
    stackMode: 'standard',
    enableZeroSeven: true,
    spellPowerMult: 1
  });
}

function startCreativeMatch(cfg, roster) {
  sfx.unoShout();
  isRoomMatch = true;
  isGuestMode = false;
  guestSnapshot = null;
  activeGuestMatchId = null;
  lastGuestStateSeq = 0;
  myViewerSeat = 0;

  // Ensure Host is always index 0 in engine.players even if original seat 0 left earlier
  const hostPos = roster.findIndex((s) => s && s.clientId === roomClient.clientId);
  const orderedRoster = hostPos > 0
    ? [...roster.slice(hostPos), ...roster.slice(0, hostPos)]
    : roster;

  roomClient.updateRoom({ inGame: true });
  openArenaUI(cfg.arena, cfg.cardBack);
  engine.startMatch({ ...cfg, roster: orderedRoster });
}

function enterGuestArena(snapshot) {
  isRoomMatch = true;
  isGuestMode = true;
  activeGuestMatchId = snapshot.matchId || null;
  lastGuestStateSeq = Number(snapshot.stateSeq) || 0;
  guestSnapshot = snapshot;
  const matchedIdx = Array.isArray(snapshot.players)
    ? snapshot.players.findIndex((p) => p.clientId && p.clientId === roomClient.clientId)
    : -1;
  myViewerSeat = matchedIdx >= 0 ? matchedIdx : roomClient.mySeatIndex;
  ['colorPickerModal', 'customRuleModal', 'rouletteModal', 'gameOverModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  openArenaUI(snapshot.settings.arena, snapshot.settings.cardBack);
}

function returnToLobby() {
  sfx.click();
  clearTimeout(guestRecoveryTimer);
  guestRecoveryTimer = null;
  engine.active = false;
  engine.turnToken++;
  const wasGuest = isGuestMode;
  isGuestMode = false;
  activeGuestMatchId = null;
  lastGuestStateSeq = 0;
  guestSnapshot = null;
  ambient.stop();
  stopMatchTimer();
  cancelTargetSelection();
  document.getElementById('gameOverModal').classList.add('hidden');
  document.getElementById('gameScreen').classList.remove('active');
  document.getElementById('lobbyScreen').classList.add('active');
  if ((isRoomMatch || wasGuest) && roomClient.room) {
    if (roomClient.isHost) {
      roomClient.updateRoom({ inGame: false });
      roomClient.relay('return_to_room', {});
    }
    document.getElementById('creativeRoomModal').classList.remove('hidden');
  }
  saveProfile();
}

function startMatchTimer() {
  stopMatchTimer();
  matchSeconds = 0;
  updateTimerUI();
  timerInterval = setInterval(() => {
    matchSeconds++;
    updateTimerUI();
  }, 1000);
}

function stopMatchTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerUI() {
  const m = String(Math.floor(matchSeconds / 60)).padStart(2, '0');
  const s = String(matchSeconds % 60).padStart(2, '0');
  document.getElementById('matchTimer').textContent = `${m}:${s}`;
}

// ============================================================================
// ARENA RENDERER (Unified for Singleplayer, Creative Host, and Remote Guests!)
// ============================================================================
function canViewerPlayCard(card, st) {
  if (!st || !st.active || !card) return false;
  if (st.pendingDraw > 0) {
    if (card.isDefense) return true;
    if (st.settings.stackMode === 'off') return false;
    if (st.settings.stackMode === 'any' && card.stackValue > 0) return true;
    if (card.stackValue > 0 && card.stackValue >= st.lastStackValue) return true;
    return false;
  }
  if (card.color === 'wild') return true;
  if (card.color === st.activeColor) return true;
  if (st.secondaryColor && card.color === st.secondaryColor) return true;
  const top = st.discardSlice[st.discardSlice.length - 1];
  if (top && card.value === top.value) return true;
  return false;
}

function renderArena() {
  const st = getActiveState();
  if (!st || !st.players.length) return;

  const gameScreenEl = document.getElementById('gameScreen');
  if (gameScreenEl) {
    gameScreenEl.dataset.players = String(st.players.length);
    gameScreenEl.classList.toggle('dense-table', st.players.length >= 5);
  }

  document.getElementById('mercyLimitBadge').textContent =
    st.settings.mercyLimit >= 900 ? 'TẮT' : String(st.settings.mercyLimit);

  const rulePill = document.getElementById('activeRulePill');
  if (st.activeDecreeLabel || st.nextAttackMultiplier > 1 || st.settings.spellPowerMult > 1) {
    rulePill.classList.remove('hidden');
    const txt = st.nextAttackMultiplier > 1
      ? 'ĐÒN KẾ TIẾP x2'
      : st.activeDecreeLabel || `PHÉP x${st.settings.spellPowerMult}`;
    rulePill.innerHTML = `${ICONS.bolt}<span>${txt}</span>`;
  } else {
    rulePill.classList.add('hidden');
  }

  const orb = document.getElementById('orbitalRing');
  orb.classList.toggle('cw', st.direction >= 0);
  orb.classList.toggle('ccw', st.direction < 0);

  const c1 = COLOR_HEX[st.activeColor] || '#e52521';
  const c2 = st.secondaryColor ? COLOR_HEX[st.secondaryColor] : c1;
  document.documentElement.style.setProperty('--orb-color-1', c1);
  document.documentElement.style.setProperty('--orb-color-2', c2);
  document.documentElement.style.setProperty('--spot-tint', COLOR_GLOW[st.activeColor] || COLOR_GLOW.red);

  const colorBadge = document.getElementById('activeColorBadge');
  colorBadge.style.setProperty('--c1', c1);
  colorBadge.style.setProperty('--c2', c2);
  document.getElementById('activeColorLabel').textContent = st.secondaryColor
    ? `${COLOR_NAMES_VI[st.activeColor]} / ${COLOR_NAMES_VI[st.secondaryColor]}`
    : COLOR_NAMES_VI[st.activeColor];

  document.getElementById('colorLockOverlay').classList.toggle('hidden', st.colorLockTurns <= 0);

  const stackBadge = document.getElementById('stackPenaltyBadge');
  if (st.pendingDraw > 0) {
    stackBadge.classList.remove('hidden');
    document.getElementById('stackPenaltyText').textContent = `+${st.pendingDraw}`;
  } else {
    stackBadge.classList.add('hidden');
  }

  document.getElementById('deckCountBadge').textContent = String(st.deckCount);

  const me = st.players[myViewerSeat] || st.players[0];
  const isMyTurn = st.active && !st.busy && st.currentPlayerIndex === me.index;
  const playableMine = isMyTurn ? me.hand.filter((c) => canViewerPlayCard(c, st)) : [];
  const mustDraw = isMyTurn && playableMine.length === 0;

  document.getElementById('drawPileBtn').classList.toggle('pulse-draw', mustDraw);
  document.getElementById('drawDiamondCue').classList.toggle('hidden', !mustDraw);
  document.getElementById('drawPromptTag').classList.toggle('hidden', !mustDraw);

  const btnPenalty = document.getElementById('btnTakePenalty');
  if (isMyTurn && st.pendingDraw > 0) {
    btnPenalty.classList.remove('hidden');
    document.getElementById('btnTakePenaltyText').textContent = `NHẬN +${st.pendingDraw} LÁ`;
  } else {
    btnPenalty.classList.add('hidden');
  }

  renderDiscardPile(st);
  renderOpponents(st);
  renderHumanProfile(me, isMyTurn, st);
  renderHumanHand(me, isMyTurn, st);

  const unoBtn = document.getElementById('btnUnoShout');
  const canShout = st.active && !me.eliminated && me.hand.length <= 2 && !me.calledUno;
  unoBtn.classList.toggle('ready', canShout);
  unoBtn.classList.toggle('called', me.calledUno && me.hand.length <= 2);

  document.getElementById('btnCatchUno').classList.toggle('hidden', st.catchableBotIndex === null);
}

function renderDiscardPile(st) {
  const container = document.getElementById('discardPile');
  const slice = st.discardSlice || [];
  const topUid = slice[slice.length - 1]?.uid || '';
  const shouldSlam = topUid && topUid !== lastDiscardCount;
  lastDiscardCount = topUid;

  container.innerHTML = '';
  slice.forEach((c, idx) => {
    const isTop = idx === slice.length - 1;
    const div = document.createElement('div');
    div.className = `discard-card ${isTop && shouldSlam ? 'slam-in' : ''}`;
    const rot = c.rot ?? 0;
    div.style.setProperty('--rot', `${rot}deg`);
    div.style.transform = `rotate(${rot}deg)`;
    div.innerHTML = cardArtHTML(c.file, c.viName);
    container.appendChild(div);
  });
}

function renderOpponents(st) {
  const layer = document.getElementById('opponentsLayer');
  if (!layer) return;
  layer.innerHTML = '';

  const totalPlayers = st.players.length;
  const isDense = totalPlayers >= 5;
  const mercyMax = st.settings.mercyLimit >= 900 ? 25 : st.settings.mercyLimit;
  const backImg = CARD_BACKS[st.settings.cardBack] || CARD_BACKS.Card_Back_Rainbow;
  const seatMap = getSeatMapping(totalPlayers, myViewerSeat);

  st.players.forEach((p) => {
    const pos = seatMap[p.index];
    if (!pos || pos === 'bottom') return;

    const seatEl = document.createElement('div');
    seatEl.id = `oppSeat_${p.index}`;
    seatEl.className = `opponent-seat seat-${pos}`;
    seatEl.dataset.seat = pos;

    const isActive = st.active && st.currentPlayerIndex === p.index && !p.eliminated;
    const isTargetable = validTargetSet.has(p.index);

    seatEl.classList.toggle('is-active', isActive);
    seatEl.classList.toggle('is-eliminated', p.eliminated);
    seatEl.classList.toggle('is-frozen', p.frozenTurns > 0);
    seatEl.classList.toggle('is-targetable', isTargetable);

    const mercyOff = st.settings.mercyLimit >= 900;
    const pct = mercyOff
      ? Math.min(100, Math.round((p.hand.length / 40) * 100))
      : Math.min(100, Math.round((p.hand.length / mercyMax) * 100));
    const fillCls = mercyOff ? (pct >= 80 ? 'warn' : '') : (pct >= 80 ? 'danger' : pct >= 56 ? 'warn' : '');

    const tags = [];
    if (p.eliminated) tags.push('<span class="status-chip chip-ko">KO</span>');
    if (p.hand.length === 1 && !p.eliminated) tags.push('<span class="status-chip chip-uno">UNO!</span>');
    if (p.shield > 0 || p.apocalypseShield > 0) tags.push(`<span class="status-chip chip-shield">${ICONS.shield}</span>`);
    if (p.frozenTurns > 0) tags.push(`<span class="status-chip chip-freeze">${ICONS.freeze}${p.frozenTurns}</span>`);
    if (p.mercyImmunity > 0) tags.push(`<span class="status-chip chip-immune">${ICONS.halo}</span>`);
    if (p.faceUpTurns > 0) tags.push(`<span class="status-chip chip-peek">${ICONS.eye}</span>`);

    const showFaceUp = p.faceUpTurns > 0;
    const maxFanCards = isDense ? (totalPlayers >= 7 ? (showFaceUp ? 5 : 6) : (showFaceUp ? 6 : 7)) : (showFaceUp ? 8 : 10);
    const displayCards = p.hand.slice(0, maxFanCards);
    const fanHtml = displayCards.map((c) => `
      <div class="opp-mini-card ${showFaceUp ? 'face-up' : ''}">
        ${cardArtHTML(showFaceUp ? c.file : backImg)}
      </div>
    `).join('');

    const box = document.createElement('div');
    box.className = 'opp-card-box';
    box.innerHTML = `
      <div class="uno-avatar-frame">
        ${avatarSpriteHTML(p.avatar, p.name)}
        <span class="vip-ribbon">${p.vip}</span>
        <span class="opp-medal-badge">${p.eliminated ? 'KO' : p.hand.length}</span>
      </div>
      <div class="opp-name-pill">
        <span>${p.name}</span>
        <span class="status-tags">${tags.join('')}</span>
      </div>
      <div class="mercy-bar-wrap">
        <div class="mercy-bar-track"><div class="mercy-bar-fill ${fillCls}" style="width:${pct}%"></div></div>
        <span class="mercy-count">${mercyOff ? `${p.hand.length} lá` : `${p.hand.length}/${mercyMax}`}</span>
      </div>
    `;

    if (isTargetable) {
      box.addEventListener('click', () => resolveTargetPick(p.index));
    }

    const fan = document.createElement('div');
    fan.className = 'opp-fan';
    fan.innerHTML = fanHtml;

    seatEl.appendChild(box);
    if (!p.eliminated) seatEl.appendChild(fan);
    layer.appendChild(seatEl);
  });
}

function renderHumanProfile(me, isMyTurn, st) {
  const mercyOff = st.settings.mercyLimit >= 900;
  const mercyMax = mercyOff ? 40 : st.settings.mercyLimit;
  const pct = Math.min(100, Math.round((me.hand.length / mercyMax) * 100));
  const fillEl = document.getElementById('humanMercyFill');
  fillEl.style.width = `${pct}%`;
  fillEl.className = `mercy-bar-fill ${mercyOff ? (pct >= 80 ? 'warn' : '') : (pct >= 80 ? 'danger' : pct >= 56 ? 'warn' : '')}`;
  document.getElementById('humanCardCount').textContent = mercyOff ? `${me.hand.length} lá` : `${me.hand.length}/${mercyMax}`;
  document.getElementById('humanNameText').textContent = me.name.toUpperCase();
  document.getElementById('humanVipRibbon').textContent = me.vip || 'YOU';
  const avEl = document.getElementById('humanAvatarSprite');
  if (avEl) avEl.className = `avatar-sprite av-${me.avatar || 'you'}`;

  const ring = document.getElementById('humanAvatarRing');
  ring.classList.toggle('active-turn', isMyTurn);

  const humanProfile = document.getElementById('humanProfile');
  const canTargetSelf = validTargetSet.has(me.index);
  humanProfile.style.cursor = canTargetSelf ? 'pointer' : 'default';
  ring.style.borderColor = canTargetSelf ? '#22d150' : '';
  humanProfile.onclick = canTargetSelf ? () => resolveTargetPick(me.index) : null;

  const tags = [];
  if (me.shield > 0 || me.apocalypseShield > 0) tags.push(`<span class="status-chip chip-shield">${ICONS.shield}</span>`);
  if (me.frozenTurns > 0) tags.push(`<span class="status-chip chip-freeze">${ICONS.freeze}${me.frozenTurns}</span>`);
  if (me.mercyImmunity > 0) tags.push(`<span class="status-chip chip-immune">${ICONS.halo}</span>`);
  if (me.reflectReady) tags.push(`<span class="status-chip chip-shield">${ICONS.mirror}</span>`);
  document.getElementById('humanStatusTags').innerHTML = tags.join('');
}

let playableJumpCursor = 0;

function updateHandScrollUI() {
  const shell = document.getElementById('playerHandShell');
  const viewport = document.getElementById('playerHandViewport');
  const btnL = document.getElementById('btnHandScrollLeft');
  const btnR = document.getElementById('btnHandScrollRight');
  if (!shell || !viewport || !btnL || !btnR) return;

  const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  const overflowing = maxScroll > 8;
  shell.classList.toggle('is-overflowing', overflowing);
  btnL.classList.toggle('hidden', !overflowing);
  btnR.classList.toggle('hidden', !overflowing);

  if (overflowing) {
    btnL.classList.toggle('at-edge', viewport.scrollLeft <= 4);
    btnR.classList.toggle('at-edge', viewport.scrollLeft >= maxScroll - 4);
  }
}

function renderHumanHand(me, isMyTurn, st) {
  const dock = document.getElementById('playerDock');
  const viewport = document.getElementById('playerHandViewport');
  const handEl = document.getElementById('playerHand');
  const prevScrollLeft = viewport ? viewport.scrollLeft : 0;

  const total = me.hand.length;
  const isLarge = total >= 18;
  if (dock) dock.classList.toggle('is-large-hand', isLarge);

  // Compute exact dynamic spacing so up to ~30 cards fit cleanly with zero overflow,
  // and 35-150+ cards turn into a flat, crisp, left-to-right scrollable rail!
  const cardW = isLarge
    ? Math.max(72, Math.min(94, window.innerWidth * 0.064))
    : Math.max(86, Math.min(122, window.innerWidth * 0.082));
  const availW = Math.max(240, (viewport?.clientWidth || (window.innerWidth - 280)) - 96);
  const maxStep = Math.round(cardW * 0.78);
  const minStep = Math.max(26, Math.round(cardW * 0.34));
  const idealStep = total > 1 ? Math.floor((availW - cardW) / (total - 1)) : maxStep;
  const stepPx = Math.max(minStep, Math.min(maxStep, idealStep));
  const overlapPx = Math.round(stepPx - cardW);
  const willOverflow = total > 1 && (cardW + (total - 1) * stepPx) > availW;
  const useArc = !willOverflow && total <= 20;
  const maxAngle = useArc ? Math.min(18, total * 1.6) : 0;

  handEl.innerHTML = '';
  let playableCount = 0;

  me.hand.forEach((card, i) => {
    const playable = isMyTurn && canViewerPlayCard(card, st);
    if (playable) playableCount++;
    const ratio = total > 1 ? (i / (total - 1)) * 2 - 1 : 0;
    const rot = useArc ? (ratio * maxAngle).toFixed(1) : '0';
    const arcY = useArc ? Math.round(ratio * ratio * Math.min(18, total * 1.2)) : 0;

    const el = document.createElement('div');
    el.className = `hand-card ${isMyTurn ? (playable ? 'playable' : 'unplayable') : ''}`;
    el.setAttribute('role', 'listitem');
    el.style.marginLeft = i === 0 ? '0px' : `${overlapPx}px`;
    el.style.zIndex = String(i + 1);
    el.style.setProperty('--arc-rot', `${rot}deg`);
    el.style.setProperty('--arc-y', `${arcY}px`);
    el.innerHTML = cardArtHTML(card.file, card.viName);

    el.addEventListener('mouseenter', () => {
      document.getElementById('cardTooltip').classList.remove('hidden');
      document.getElementById('tooltipName').textContent = card.viName;
      document.getElementById('tooltipDesc').textContent = card.desc;
    });

    el.addEventListener('mouseleave', () => {
      document.getElementById('cardTooltip').classList.add('hidden');
    });

    el.addEventListener('click', () => {
      if (playable) {
        document.getElementById('cardTooltip').classList.add('hidden');
        if (isGuestMode) {
          roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'play', cardUid: card.uid });
        } else {
          engine.humanPlayCard(card.uid, el, 0);
        }
      } else if (isMyTurn) {
        sfx.skip();
      }
    });

    handEl.appendChild(el);
  });

  // Show quick "Đánh được (N)" jumper when holding a huge scrollable hand on your turn!
  const jumpBtn = document.getElementById('btnJumpPlayable');
  const jumpTxt = document.getElementById('btnJumpPlayableText');
  if (jumpBtn && jumpTxt) {
    const showJump = isMyTurn && willOverflow && playableCount > 0;
    jumpBtn.classList.toggle('hidden', !showJump);
    if (showJump) jumpTxt.textContent = `Đánh được (${playableCount})`;
  }

  requestAnimationFrame(() => {
    if (viewport) {
      const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      viewport.scrollLeft = Math.min(prevScrollLeft, maxScroll);
    }
    updateHandScrollUI();
  });
}

// ============================================================================
// INTERACTIVE MODALS
// ============================================================================
function showColorPickerModal(subtitle, isDual = false) {
  return new Promise((resolve) => {
    const modal = document.getElementById('colorPickerModal');
    const titleEl = document.getElementById('colorModalTitle');
    const subEl = document.getElementById('colorModalSub');
    const dualFooter = document.getElementById('dualColorFooter');
    const dualText = document.getElementById('dualColorSelectionText');
    const btnConfirm = document.getElementById('btnConfirmDualColor');
    const slices = modal.querySelectorAll('.wheel-slice');

    titleEl.textContent = isDual ? 'CHỌN 2 MÀU SONG HÀNH' : 'CHỌN MÀU CHỦ ĐẠO';
    subEl.textContent = subtitle || 'Chọn màu tiếp theo cho bàn đấu';
    dualFooter.classList.toggle('hidden', !isDual);

    const chosen = [];
    slices.forEach((s) => s.classList.remove('selected'));
    btnConfirm.disabled = true;
    dualText.textContent = 'Đã chọn: 0 / 2 màu';

    const cleanup = () => {
      modal.classList.add('hidden');
      slices.forEach((s) => { s.onclick = null; s.classList.remove('selected'); });
      btnConfirm.onclick = null;
    };

    slices.forEach((slice) => {
      slice.onclick = () => {
        sfx.click();
        const col = slice.dataset.color;
        if (!isDual) {
          cleanup();
          resolve(col);
          return;
        }
        const existIdx = chosen.indexOf(col);
        if (existIdx >= 0) {
          chosen.splice(existIdx, 1);
          slice.classList.remove('selected');
        } else if (chosen.length < 2) {
          chosen.push(col);
          slice.classList.add('selected');
        }
        dualText.textContent = `Đã chọn: ${chosen.length} / 2 màu`;
        btnConfirm.disabled = chosen.length !== 2;
      };
    });

    btnConfirm.onclick = () => {
      if (chosen.length === 2) {
        sfx.cleanse();
        cleanup();
        resolve([...chosen]);
      }
    };

    modal.classList.remove('hidden');
  });
}

function enterTargetSelectionMode(promptText, candidateIndices) {
  return new Promise((resolve) => {
    pendingTargetResolver = resolve;
    validTargetSet = new Set(candidateIndices);
    document.getElementById('targetPromptText').textContent = promptText;
    document.getElementById('targetPromptBanner').classList.remove('hidden');
    renderArena();
  });
}

function resolveTargetPick(idx) {
  if (!pendingTargetResolver || !validTargetSet.has(idx)) return;
  sfx.sniperLock();
  const fn = pendingTargetResolver;
  cancelTargetSelection();
  fn(idx);
}

function cancelTargetSelection() {
  pendingTargetResolver = null;
  validTargetSet.clear();
  document.getElementById('targetPromptBanner').classList.add('hidden');
  renderArena();
}

function showCustomDecreeModal(decrees) {
  return new Promise((resolve) => {
    const modal = document.getElementById('customRuleModal');
    const grid = document.getElementById('decreeOptions');
    grid.innerHTML = '';
    decrees.forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'decree-btn';
      btn.innerHTML = `<strong>${d.title}</strong><span>${d.desc}</span>`;
      btn.onclick = () => {
        sfx.cleanse();
        modal.classList.add('hidden');
        resolve(d);
      };
      grid.appendChild(btn);
    });
    modal.classList.remove('hidden');
  });
}

async function playRouletteModal(victimName, targetColor, drawnCards, title) {
  const modal = document.getElementById('rouletteModal');
  const wheel = document.getElementById('rouletteWheel');
  const reveal = document.getElementById('rouletteRevealedCards');
  document.getElementById('rouletteTitle').textContent = title.toUpperCase();
  document.getElementById('rouletteSubtitle').textContent = `${victimName} quay vòng định mệnh...`;
  reveal.innerHTML = '';

  wheel.style.transition = 'none';
  wheel.style.transform = 'rotate(0deg)';
  modal.classList.remove('hidden');
  void wheel.offsetWidth;

  const sectorCenter = { red: 45, yellow: 135, green: 225, blue: 315 };
  const stopAngle = 1440 + (360 - sectorCenter[targetColor]);
  wheel.style.transition = 'transform 1.4s cubic-bezier(0.15, 0.85, 0.22, 1)';
  wheel.style.transform = `rotate(${stopAngle}deg)`;

  for (let i = 0; i < 10; i++) {
    setTimeout(() => sfx.rouletteTick(), i * 115);
  }
  await new Promise((r) => setTimeout(r, 1500));

  document.getElementById('rouletteSubtitle').textContent =
    `Trúng màu ${COLOR_NAMES_VI[targetColor]}! ${victimName} phải rút ${drawnCards.length} lá!`;

  for (const c of drawnCards) {
    sfx.cardDraw();
    const div = document.createElement('div');
    div.className = 'roulette-mini-card';
    div.innerHTML = cardArtHTML(c.file, c.viName);
    reveal.appendChild(div);
    await new Promise((r) => setTimeout(r, 175));
  }

  await new Promise((r) => setTimeout(r, 750));
  modal.classList.add('hidden');
}

// ============================================================================
// SUPER WIN / BIG WIN GAME OVER MODAL
// ============================================================================
function showGameOverModal(result) {
  stopMatchTimer();
  const modal = document.getElementById('gameOverModal');
  const titleEl = document.getElementById('gameOverTitle');
  const ribbonBar = document.getElementById('winRibbonBar');
  const coinEl = document.getElementById('winCoinReward');
  const reasonEl = document.getElementById('gameOverReason');
  const listEl = document.getElementById('gameOverStandings');

  ribbonBar.className = 'win-ribbon-bar';
  if (result.isHumanWin) {
    profile.coins += result.coinReward;
    profile.trophies += 1;
    profile.wins += 1;
    saveProfile();

    if (result.coinReward >= 800) {
      titleEl.textContent = 'SUPER WIN!';
    } else if (result.coinReward >= 450) {
      titleEl.textContent = 'BIG WIN!';
      ribbonBar.classList.add('tier-win');
    } else {
      titleEl.textContent = 'CHIẾN THẮNG!';
      ribbonBar.classList.add('tier-win');
    }
    animateCounter(coinEl, 0, result.coinReward, 1000, '+');
  } else {
    titleEl.textContent = 'THUA CUỘC!';
    ribbonBar.classList.add('tier-lose');
    coinEl.textContent = `${result.winner.name} THẮNG`;
  }

  reasonEl.textContent = result.reason;
  listEl.innerHTML = result.standings
    .sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0) || a.cardsLeft - b.cardsLeft)
    .map((s) => `
      <div class="standing-row ${s.isWinner ? 'winner' : ''}">
        <span class="standing-name">${s.isWinner ? ICONS.trophy : s.eliminated ? ICONS.skull : ICONS.cards}<span>${s.name}</span></span>
        <span>${s.isWinner ? 'CHIẾN THẮNG' : s.eliminated ? 'BỊ LOẠI (25+)' : `Còn ${s.cardsLeft} lá (${s.points}đ)`}</span>
      </div>
    `).join('');

  vfx.playVictoryCelebration(result.isHumanWin);
  modal.classList.remove('hidden');
}

function animateCounter(el, start, end, duration, prefix = '') {
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.round(start + (end - start) * eased);
    el.textContent = `${prefix}${val.toLocaleString('en-US')}`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ============================================================================
// LEADERBOARD MODAL
// ============================================================================
function openRanksModal() {
  sfx.click();
  const list = document.getElementById('ranksList');
  const entries = [
    { name: 'Xiana', avatar: 'xiana', lv: 'Lv.12', coins: 44443, isYou: false },
    { name: 'Hậu', avatar: 'hau', lv: 'Lv.15', coins: 39839, isYou: false },
    { name: 'Kaito', avatar: 'kaito', lv: 'Lv.14', coins: 34210, isYou: false },
    { name: 'Bảo', avatar: 'bao', lv: 'Lv.11', coins: 27950, isYou: false },
    { name: 'Linh', avatar: 'linh', lv: 'Lv.13', coins: 24180, isYou: false },
    { name: 'RiSa', avatar: 'risa', lv: 'Lv.9', coins: 18520, isYou: false },
    { name: 'Mina', avatar: 'mina', lv: 'Lv.8', coins: 14600, isYou: false },
    { name: `${profile.name} (YOU)`, avatar: profile.avatar, lv: `${profile.trophies} Cúp`, coins: profile.coins, isYou: true }
  ].sort((a, b) => b.coins - a.coins);

  list.innerHTML = entries.map((e, idx) => `
    <div class="rank-row ${e.isYou ? 'is-you' : ''}">
      <div class="rank-left">
        <span class="rank-medal">${idx + 1}</span>
        <div class="rank-avatar-wrap">${avatarSpriteHTML(e.avatar, e.name)}</div>
        <div>
          <div>${e.name}</div>
          <small style="opacity:0.75">${e.lv}</small>
        </div>
      </div>
      <div class="rank-coins">${ICONS.coin}<span>${e.coins.toLocaleString('en-US')}</span></div>
    </div>
  `).join('');

  document.getElementById('ranksModal').classList.remove('hidden');
}

// ============================================================================
// 238-CARD CODEX & SPELL MOTION TESTER
// ============================================================================
let activeCodexFilter = 'wild';

function openCodex(initialTab = 'wild') {
  sfx.click();
  activeCodexFilter = initialTab;
  document.querySelectorAll('#codexTabs .codex-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.filter === initialTab);
  });
  document.getElementById('codexSearch').value = '';
  renderCodex();
  document.getElementById('codexModal').classList.remove('hidden');
}

function renderCodex() {
  const grid = document.getElementById('codexContent');
  const rulesView = document.getElementById('codexRulesView');
  const query = document.getElementById('codexSearch').value.trim().toLowerCase();

  if (activeCodexFilter === 'rules') {
    grid.classList.add('hidden');
    rulesView.classList.remove('hidden');
    return;
  }

  grid.classList.remove('hidden');
  rulesView.classList.add('hidden');

  const items = CARD_CATALOG.filter((c) => {
    if (activeCodexFilter === 'wild' && c.color !== 'wild') return false;
    if (activeCodexFilter === 'classic' && c.tier !== 'classic') return false;
    if (activeCodexFilter === 'scifi' && c.tier !== 'scifi') return false;
    if (query) {
      const hay = `${c.name} ${c.viName} ${c.desc}`.toLowerCase();
      return hay.includes(query);
    }
    return true;
  });

  grid.innerHTML = '';
  items.forEach((c) => {
    const div = document.createElement('div');
    div.className = 'codex-item';
    div.innerHTML = `
      <div class="codex-card-img">${cardArtHTML(c.file, c.viName)}</div>
      <h4>${c.viName}</h4>
      <p>${c.desc}</p>
      <button type="button" class="btn-test-vfx">${ICONS.bolt}<span>Test Hiệu Ứng</span></button>
    `;
    div.querySelector('.btn-test-vfx').addEventListener('click', () => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight * 0.48;
      vfx.playSpellVFX(c, {
        casterPt: { x: cx, y: window.innerHeight - 80 },
        targetPt: { x: cx, y: 120 },
        allTargetPts: [
          { x: cx - 260, y: cy - 80 },
          { x: cx, y: 110 },
          { x: cx + 260, y: cy - 80 }
        ],
        allSeatPts: [
          { x: cx, y: window.innerHeight - 90 },
          { x: 140, y: cy },
          { x: cx, y: 110 },
          { x: window.innerWidth - 140, y: cy }
        ],
        chosenColor: c.color === 'wild' ? 'red' : c.color,
        direction: 1,
        cardBack: CARD_BACKS.Card_Back_Rainbow
      });
    });
    grid.appendChild(div);
  });
}

// ============================================================================
// WIRE CONTROLS & BOOT
// ============================================================================
function wireGlobalControls() {
  document.getElementById('drawPileBtn').addEventListener('click', () => {
    if (isGuestMode) roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'draw' });
    else engine.humanDrawClick(0);
  });
  document.getElementById('btnTakePenalty').addEventListener('click', () => {
    if (isGuestMode) roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'penalty' });
    else engine.humanAcceptPenalty(0);
  });
  document.getElementById('btnSortHand').addEventListener('click', () => {
    if (isGuestMode) roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'sort' });
    else engine.sortHumanHand(0);
  });

  // Large-hand scroll arrows, mouse-wheel horizontal scrolling, & jump-to-playable helper
  const handViewport = document.getElementById('playerHandViewport');
  const scrollHandBy = (dir) => {
    if (!handViewport) return;
    sfx.click();
    const step = Math.max(220, Math.round(handViewport.clientWidth * 0.65));
    handViewport.scrollBy({ left: dir * step, behavior: 'smooth' });
  };
  document.getElementById('btnHandScrollLeft')?.addEventListener('click', () => scrollHandBy(-1));
  document.getElementById('btnHandScrollRight')?.addEventListener('click', () => scrollHandBy(1));
  handViewport?.addEventListener('scroll', updateHandScrollUI, { passive: true });
  handViewport?.addEventListener('wheel', (e) => {
    if (handViewport.scrollWidth <= handViewport.clientWidth + 8) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      handViewport.scrollBy({ left: e.deltaY * 1.4, behavior: 'auto' });
    }
  }, { passive: false });

  document.getElementById('btnJumpPlayable')?.addEventListener('click', () => {
    const cards = Array.from(document.querySelectorAll('#playerHand .hand-card.playable'));
    if (!cards.length) return;
    sfx.click();
    cards.forEach((c) => c.classList.remove('is-focused'));
    const target = cards[playableJumpCursor % cards.length];
    playableJumpCursor = (playableJumpCursor + 1) % cards.length;
    target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    target.classList.add('is-focused');
    setTimeout(() => target.classList.remove('is-focused'), 1400);
  });

  let handResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(handResizeTimer);
    handResizeTimer = setTimeout(() => {
      const st = getActiveState();
      if (st && st.active && st.players.length) {
        const me = st.players[myViewerSeat] || st.players[0];
        const isMyTurn = st.active && !st.busy && st.currentPlayerIndex === me.index;
        renderHumanHand(me, isMyTurn, st);
      }
    }, 120);
  });

  document.getElementById('btnUnoShout').addEventListener('click', () => {
    if (isGuestMode) roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'uno' });
    else engine.humanCallUno(0);
  });
  document.getElementById('btnCatchUno').addEventListener('click', () => {
    if (isGuestMode) roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'catch' });
    else engine.humanCatchBotUno();
  });

  document.getElementById('btnCodexGame').addEventListener('click', () => openCodex('wild'));
  document.getElementById('btnQuickHelp').addEventListener('click', () => openCodex('rules'));
  document.getElementById('btnCloseCodex').addEventListener('click', () => {
    sfx.click();
    document.getElementById('codexModal').classList.add('hidden');
  });
  document.getElementById('btnCloseRanks').addEventListener('click', () => {
    sfx.click();
    document.getElementById('ranksModal').classList.add('hidden');
  });

  document.getElementById('btnSoundToggle').addEventListener('click', () => {
    const on = sfx.toggle();
    document.getElementById('soundIconOn').classList.toggle('hidden', !on);
    document.getElementById('soundIconOff').classList.toggle('hidden', on);
  });

  document.getElementById('btnThemeCycle').addEventListener('click', () => {
    sfx.click();
    const cur = ARENAS.indexOf(document.body.dataset.arena || 'fiery');
    const next = ARENAS[(cur + 1) % ARENAS.length];
    document.body.dataset.arena = next;
    lobbyConfig.arena = next;
    ambient.setArena(next);
    ambient.triggerWeatherSurge(0.95);
    document.querySelectorAll('#arenaSwatches .arena-thumb').forEach((el) => {
      el.classList.toggle('active', el.dataset.arena === next);
    });
    const el = document.getElementById('actionTicker');
    if (el) el.textContent = `Đã chuyển bản đồ sang: ${ARENA_NAMES_VI[next]}`;
  });

  document.getElementById('btnBackLobby').addEventListener('click', returnToLobby);
  document.getElementById('btnReturnLobby').addEventListener('click', returnToLobby);
  document.getElementById('btnPlayAgain').addEventListener('click', () => {
    if (isRoomMatch && roomClient.isHost && roomClient.room) {
      startCreativeMatch(roomClient.room.config, roomClient.room.seats.filter(Boolean));
    } else if (!isRoomMatch) {
      startQuickMatch();
    } else {
      returnToLobby();
    }
  });

  const emotePop = document.getElementById('emotePickerPop');
  const emoteBubble = document.getElementById('humanEmoteBubble');
  let emoteTimer = null;
  document.getElementById('btnEmoteToggle').addEventListener('click', () => {
    sfx.click();
    emotePop.classList.toggle('hidden');
  });
  emotePop.querySelectorAll('.emote-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      emotePop.classList.add('hidden');
      emoteBubble.textContent = btn.dataset.emote;
      emoteBubble.classList.remove('hidden');
      clearTimeout(emoteTimer);
      emoteTimer = setTimeout(() => emoteBubble.classList.add('hidden'), 2200);
    });
  });

  document.querySelectorAll('#codexTabs .codex-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      sfx.click();
      activeCodexFilter = tab.dataset.filter;
      document.querySelectorAll('#codexTabs .codex-tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderCodex();
    });
  });
  document.getElementById('codexSearch').addEventListener('input', renderCodex);
}

document.addEventListener('DOMContentLoaded', () => {
  hydrateIconSlots();
  vfx.init();
  ambient.init();
  initLobby();
  wireCreativeRoomControls();
  wireGlobalControls();

  // Auto-join friend's Creative Room if opened via Invite Link (/?room=XXXXXX)!
  const params = new URLSearchParams(window.location.search);
  const inviteCode = params.get('room');
  if (inviteCode) {
    joinCreativeRoomByCode(inviteCode);
  }
});
