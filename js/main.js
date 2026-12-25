// ============================================================================
// UNO!™ NO MERCY PLUS — Main UI Controller, Map Atmosphere & Creative Room
// Connects UnoGameEngine, VFXEngine, MapAmbientEngine, CreativeRoomClient
// ============================================================================

import {
  CARD_CATALOG,
  ALL_CARDS_CATALOG,
  DECK_MODES,
  EXPANSION_MODES,
  CARD_BACKS,
  DARK_COLORS,
  LIGHT_COLORS,
  cardArtHTML,
  getCardArtStyle
} from './cards-data.js';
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
  green: '#1db942',
  pink: '#ff2e97',
  teal: '#00d9b8',
  orange: '#ff7b00',
  purple: '#a855f7'
};

const COLOR_GLOW = {
  red: 'rgba(255, 59, 48, 0.36)',
  yellow: 'rgba(255, 224, 51, 0.42)',
  blue: 'rgba(22, 119, 255, 0.38)',
  green: 'rgba(34, 209, 80, 0.38)',
  pink: 'rgba(255, 46, 151, 0.42)',
  teal: 'rgba(0, 229, 195, 0.38)',
  orange: 'rgba(255, 123, 0, 0.42)',
  purple: 'rgba(168, 85, 247, 0.42)'
};

const COLOR_WHEEL_LABELS = {
  red: 'ĐỎ',
  yellow: 'VÀNG',
  blue: 'DƯƠNG',
  green: 'LÁ',
  pink: 'HỒNG',
  orange: 'CAM',
  teal: 'NGỌC',
  purple: 'TÍM'
};

const MODE_CARDS_META = [
  {
    id: 'no_mercy_plus',
    group: 'mercy',
    cls: 'mc-plus',
    title: 'NO MERCY PLUS',
    mult: 'x20',
    reward: '+1,200',
    backCard: 'assets/cards/121_Wild_Mirror_Reflect.webp',
    frontCard: 'assets/cards/141_Wild_Draw_25_Sudden_Death.webp',
    defaults: { mercyLimit: 25, drawRule: 'until_playable', stackMode: 'standard', enableZeroSeven: true, cardBack: 'Card_Back_Rainbow' }
  },
  {
    id: 'wild_madness',
    group: 'mercy',
    cls: 'mc-chaos',
    title: 'SPELL MADNESS',
    mult: 'x10',
    reward: '+800',
    backCard: 'assets/cards/167_Wild_Freeze_Turn.webp',
    frontCard: 'assets/cards/211_Wild_Target_Draw_50.webp',
    defaults: { mercyLimit: 25, drawRule: 'until_playable', stackMode: 'standard', enableZeroSeven: true, cardBack: 'Card_Back_Rainbow' }
  },
  {
    id: 'scifi_neon',
    group: 'mercy',
    cls: 'mc-scifi',
    title: 'SCI-FI NEON',
    mult: 'x8',
    reward: '+600',
    backCard: 'assets/cards/110_SciFi_Blue_Draw_4.webp',
    frontCard: 'assets/cards/94_SciFi_Red_Draw_4.webp',
    defaults: { mercyLimit: 25, drawRule: 'until_playable', stackMode: 'standard', enableZeroSeven: true, cardBack: 'Card_Back_Rainbow' }
  },
  {
    id: 'no_mercy_classic',
    group: 'mercy',
    cls: 'mc-classic',
    title: 'CLASSIC MERCY',
    mult: 'x2',
    reward: '+300',
    backCard: 'assets/cards/65_Wild_Reverse_Draw_4.webp',
    frontCard: 'assets/cards/67_Wild_Draw_10.webp',
    defaults: { mercyLimit: 25, drawRule: 'until_playable', stackMode: 'standard', enableZeroSeven: true, cardBack: 'Card_Back_Red' }
  },
  ...Object.values(EXPANSION_MODES).map((m) => ({
    id: m.id,
    group: m.group,
    cls: m.cls,
    title: m.title,
    mult: m.mult,
    reward: m.reward,
    backCard: m.backCard,
    frontCard: m.frontCard,
    defaults: m.defaults || {}
  }))
];

const MODE_META_BY_ID = Object.fromEntries(MODE_CARDS_META.map((m) => [m.id, m]));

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

let activeLobbyCategory = 'all';
let timerInterval = null;
let matchSeconds = 0;
let pendingTargetResolver = null;
let validTargetSet = new Set();
let lastDiscardCount = 0;

// Expansion Mode Interactive UI State
let flexArmed = false;
let selectedTriplePileIdx = 0;
let selectedDosCardUids = [];
let tripleTurnCountdown = 12;
let tripleTurnTimer = null;
let tripleTurnStamp = '';

// Multiplayer / Guest State
let isRoomMatch = false;
let isGuestMode = false;
let guestSnapshot = null; // When playing as Guest in a friend's Creative Room
let myViewerSeat = 0;     // Seat index rendered at the bottom of THIS browser
let activeGuestMatchId = null;
let lastGuestStateSeq = 0;
let guestRecoveryTimer = null;
let guestActionLockUntil = 0;
let guestHeartbeatTick = 0;
const remotePromptWaiters = new Map(); // promptId -> { resolve, timer }
const handledPromptIds = new Set();
let activeRemotePromptId = null;
let cancelActivePromptUI = null;
let promptSeq = 1;

// ============================================================================
// SEAT ROTATION & COORDINATE HELPERS (Supports 2 to 12 Players — Host & Guest!)
// ============================================================================
function getSeatMapping(totalPlayers, viewerIdx) {
  const slots = SEAT_LAYOUTS[totalPlayers] || SEAT_LAYOUTS[12];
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

function getDiscardCenter() {
  const st = getActiveState();
  if (st?.modeFlags?.isTriplePlay) {
    const pod = document.querySelector(`#triplePilesContainer .triple-pile-pod[data-pile="${st.activeTriplePileIdx ?? 0}"]`);
    if (pod) return getRectCenter(pod);
  }
  if (st?.modeFlags?.isDos) {
    const row = document.getElementById('dosCenterRowEl');
    if (row) return getRectCenter(row);
  }
  return getRectCenter(document.getElementById('discardPile'));
}

function getDrawPileCenter() {
  const st = getActiveState();
  if (st?.modeFlags?.isAttack) {
    const btn = document.getElementById('btnFireLauncher');
    if (btn) return getRectCenter(btn);
  }
  return getRectCenter(document.getElementById('drawPileBtn'));
}

// ============================================================================
// CREATIVE ROOM MULTIPLAYER CLIENT & REMOTE PROMPT RESILIENCE
// ============================================================================
function clearAllRemotePromptWaiters() {
  for (const [pid, entry] of remotePromptWaiters.entries()) {
    clearTimeout(entry.timer);
    remotePromptWaiters.delete(pid);
    try { entry.resolve(null); } catch {}
  }
}

function cancelAllPromptModals() {
  if (typeof cancelActivePromptUI === 'function') {
    const fn = cancelActivePromptUI;
    cancelActivePromptUI = null;
    try { fn(); } catch {}
  }
  cancelTargetSelection();
  ['colorPickerModal', 'customRuleModal', 'dareChallengeModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function isPromptForMe(payload) {
  if (!payload || !payload.promptId) return false;
  if (payload.targetClientId && roomClient.clientId) {
    return payload.targetClientId === roomClient.clientId;
  }
  return Number(payload.seatIndex) === myViewerSeat;
}

async function handleRemotePrompt(payload) {
  if (!roomClient.room || roomClient.isHost) return;
  if (!isPromptForMe(payload)) return;
  if (handledPromptIds.has(payload.promptId)) return;
  if (activeGuestMatchId && payload.matchId && payload.matchId !== activeGuestMatchId) return;

  handledPromptIds.add(payload.promptId);
  if (handledPromptIds.size > 80) {
    const first = handledPromptIds.values().next().value;
    handledPromptIds.delete(first);
  }
  activeRemotePromptId = payload.promptId;

  let value = null;
  try {
    if (payload.kind === 'color') value = await showColorPickerModal(payload.promptText, false, payload.palette);
    else if (payload.kind === 'dual_color') value = await showColorPickerModal('Chọn 2 MÀU cùng lúc!', true, payload.palette);
    else if (payload.kind === 'target') value = await enterTargetSelectionMode(payload.promptText, payload.candidates);
    else if (payload.kind === 'decree') value = await showCustomDecreeModal(payload.decrees);
    else if (payload.kind === 'dare') value = await showDareChallengeModal(payload.dare, payload.penalty, payload.casterName);
  } finally {
    if (activeRemotePromptId === payload.promptId) activeRemotePromptId = null;
  }

  // If the prompt was cancelled (e.g. timed out or returned to lobby), skip sending null reply
  if (value === null || value === undefined || !isGuestMode) return;
  await roomClient.relay('remote_prompt_reply', { promptId: payload.promptId, value });
}

function applyGuestGameState(payload) {
  if (!payload || !Array.isArray(payload.players) || payload.players.length === 0) return;
  const incomingMatchId = payload.matchId || null;
  const isNewMatch = !isGuestMode || (incomingMatchId && incomingMatchId !== activeGuestMatchId);

  if (isNewMatch) {
    clearTimeout(guestRecoveryTimer);
    guestRecoveryTimer = null;
    handledPromptIds.clear();
    activeRemotePromptId = null;
    enterGuestArena(payload);
  } else {
    const seq = Number(payload.stateSeq) || 0;
    if (seq > 0 && seq < lastGuestStateSeq) return; // Ignore stale out-of-order frame
    if (seq > 0) lastGuestStateSeq = seq;
    guestSnapshot = payload;
  }
  guestActionLockUntil = 0;
  renderArena();
}

async function pullGuestIntoLiveMatchIfNeeded(room, attempt = 0) {
  if (!room || roomClient.isHost || roomClient.isLocalOnly) return;
  if (room.inGame && !isGuestMode) {
    const res = await roomClient.fetchGameState();
    if (res && res.state && res.state.players && res.state.players.length) {
      applyGuestGameState(res.state);
      if (res.pendingPrompt) handleRemotePrompt(res.pendingPrompt);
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
    cancelAllPromptModals();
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
        if (payload.action === 'play') await engine.humanPlayCard(payload.cardUid, null, seatIdx, payload.opts || {});
        else if (payload.action === 'dos_match') await engine.humanPlayDosMatch(payload.cardUids, Number(payload.centerIdx) || 0, seatIdx);
        else if (payload.action === 'draw') await engine.humanDrawClick(seatIdx);
        else if (payload.action === 'penalty') await engine.humanAcceptPenalty(seatIdx);
        else if (payload.action === 'uno') engine.humanCallUno(seatIdx);
        else if (payload.action === 'catch') await engine.humanCatchBotUno();
        else if (payload.action === 'sort') engine.sortHumanHand(seatIdx);
      } else if (type === 'remote_prompt_reply') {
        const entry = remotePromptWaiters.get(payload.promptId);
        if (entry) {
          clearTimeout(entry.timer);
          remotePromptWaiters.delete(payload.promptId);
          entry.resolve(payload.value);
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
      } else if (type === 'remote_prompt') {
        handleRemotePrompt(payload);
      } else if (type === 'remote_prompt_cancel') {
        if (activeRemotePromptId && (!payload?.promptId || payload.promptId === activeRemotePromptId)) {
          activeRemotePromptId = null;
          cancelAllPromptModals();
        }
      } else if (type === 'game_over') {
        activeRemotePromptId = null;
        cancelAllPromptModals();
        const myTeamId = guestSnapshot?.players?.[myViewerSeat]?.teamId ?? null;
        const isTeamWin = payload.winnerTeamId !== null && payload.winnerTeamId !== undefined && myTeamId === payload.winnerTeamId;
        showGameOverModal({
          ...payload,
          isHumanWin: isTeamWin || payload.winnerIndex === myViewerSeat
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

function getPromptFallbackValue(seatIndex, kind, extra = {}) {
  const caster = engine.players[seatIndex];
  if (kind === 'color') return caster ? engine.aiChooseBestColor(caster) : (engine.getActivePalette()[0] || 'red');
  if (kind === 'dual_color') return caster ? engine.aiChooseDualColor(caster) : engine.getActivePalette().slice(0, 2);
  if (kind === 'target') return Array.isArray(extra.candidates) && extra.candidates.length ? extra.candidates[0] : 0;
  if (kind === 'decree') return Array.isArray(extra.decrees) && extra.decrees.length ? extra.decrees[0] : null;
  if (kind === 'dare') return false;
  return null;
}

function requestRemotePrompt(seatIndex, kind, extra = {}) {
  return new Promise((resolve) => {
    const promptId = `p_${promptSeq++}_${Date.now()}`;
    const caster = engine.players[seatIndex];
    const targetClientId = caster?.clientId || null;
    const waitAction = kind === 'target' ? 'chọn mục tiêu' : kind === 'decree' ? 'chọn Sắc Lệnh' : kind === 'dare' ? 'trả lời Thử Thách Dare!' : 'chọn màu';
    const waitMsg = `Đang chờ ${caster?.name || 'người chơi'} ${waitAction}...`;
    const tickerEl = document.getElementById('actionTicker');
    if (tickerEl) tickerEl.textContent = waitMsg;
    if (isRoomMatch && roomClient.isHost && !roomClient.isLocalOnly) {
      roomClient.relay('ticker_msg', { text: waitMsg });
    }

    // Safety timeout (35s): if a remote guest disconnects or drops tab, auto-pick so the match NEVER freezes!
    const timer = setTimeout(() => {
      if (!remotePromptWaiters.has(promptId)) return;
      remotePromptWaiters.delete(promptId);
      const fallback = getPromptFallbackValue(seatIndex, kind, extra);
      roomClient.relay('remote_prompt_cancel', { promptId });
      const msg = `${caster?.name || 'Người chơi'} quá thời gian ${waitAction} — hệ thống tự động chọn giúp!`;
      if (tickerEl) tickerEl.textContent = msg;
      roomClient.relay('ticker_msg', { text: msg });
      resolve(fallback);
    }, 35000);

    remotePromptWaiters.set(promptId, { resolve, timer });
    roomClient.relay('remote_prompt', {
      promptId,
      matchId: engine.matchId,
      seatIndex,
      targetClientId,
      kind,
      ...extra
    });
  });
}

function playFlipSideAnimation(targetSide) {
  const gs = document.getElementById('gameScreen');
  if (!gs) return;
  sfx.chaos();
  gs.classList.remove('flip-transition');
  void gs.offsetWidth;
  gs.classList.add('flip-transition');
  gs.classList.toggle('is-flip-dark', targetSide === 'dark');
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.45;
  vfx.spawnShockwave(cx, cy, targetSide === 'dark' ? '#ff2e97' : '#ffe033');
  vfx.spawnBanner(
    targetSide === 'dark' ? 'LẬT SANG MẶT TỐI!' : 'TRỞ VỀ MẶT SÁNG!',
    targetSide === 'dark' ? 'Hồng Neon • Ngọc Lam • Cam • Tím — +5 & Cấm Cả Bàn!' : 'Toàn bộ bàn đấu đã trở lại Mặt Sáng!',
    targetSide === 'dark' ? '#ff2e97' : '#ffe033'
  );
  setTimeout(() => gs.classList.remove('flip-transition'), 700);
}

async function playLauncherAnimation(victimIdx, victimName, shotCount, pressNum, maxPresses) {
  const btn = document.getElementById('btnFireLauncher');
  const badge = document.getElementById('attackLauncherStatus');
  if (btn) {
    btn.classList.remove('is-firing');
    void btn.offsetWidth;
    btn.classList.add('is-firing');
  }
  if (shotCount === 0) {
    sfx.click();
    if (badge) badge.textContent = `CẠCH! 0 LÁ (${pressNum}/${maxPresses})`;
    const pt = getDrawPileCenter();
    vfx.spawnStamp(pt.x, pt.y - 30, 'CẠCH! 0 LÁ!', '#22d150', 'rgba(34,209,80,0.95)');
  } else {
    sfx.drawAttack(shotCount);
    if (badge) badge.textContent = `BẮN +${shotCount} LÁ!`;
    vfx.shake(shotCount >= 6 ? 'heavy' : 'light');
    const fromPt = getDrawPileCenter();
    const toPt = getPlayerSeatCenter(victimIdx);
    const st = getActiveState();
    const backImg = CARD_BACKS[st?.settings?.cardBack] || CARD_BACKS.Card_Back_Rainbow;
    vfx.flyDrawBarrage(fromPt, toPt, backImg, Math.min(shotCount, 8));
    vfx.spawnStamp(toPt.x, toPt.y, `BẮN +${shotCount}!`, '#ff3b30', 'rgba(255,59,48,0.95)');
  }
  await new Promise((r) => setTimeout(r, 420));
  if (btn) btn.classList.remove('is-firing');
}

function replayNetworkVFX(p) {
  const st = getActiveState();
  const backImg = st?.flipSide === 'dark'
    ? CARD_BACKS.Card_Back_Flip_Dark
    : st?.modeFlags?.isDos
      ? CARD_BACKS.Card_Back_DOS
      : (CARD_BACKS[st?.settings?.cardBack] || CARD_BACKS.Card_Back_Rainbow);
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
  } else if (p.kind === 'flip_side') {
    playFlipSideAnimation(p.targetSide);
  } else if (p.kind === 'launcher_fire') {
    playLauncherAnimation(p.victimIdx, p.victimName, p.shotCount, p.pressNum, p.maxPresses);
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

  onFlipSide: (targetSide) => {
    broadcastVfxIfHost({ kind: 'flip_side', targetSide });
    playFlipSideAnimation(targetSide);
  },

  onLauncherFire: (victimIdx, victimName, shotCount, pressNum, maxPresses) => {
    broadcastVfxIfHost({ kind: 'launcher_fire', victimIdx, victimName, shotCount, pressNum, maxPresses });
    return playLauncherAnimation(victimIdx, victimName, shotCount, pressNum, maxPresses);
  },

  onDareChallenge: (victim, dare, penalty, caster) => {
    const casterName = caster?.name || 'Đối thủ';
    if (victim && victim.isRemote) {
      return requestRemotePrompt(victim.index, 'dare', { dare, penalty, casterName });
    }
    return showDareChallengeModal(dare, penalty, casterName);
  },

  onPickColor: (promptText, caster, activePalette) => {
    const pal = Array.isArray(activePalette) && activePalette.length === 4 ? activePalette : engine.getActivePalette();
    if (caster && caster.isRemote) return requestRemotePrompt(caster.index, 'color', { promptText, palette: pal });
    return showColorPickerModal(promptText, false, pal);
  },

  onPickDualColor: (caster) => {
    const pal = engine.getActivePalette();
    if (caster && caster.isRemote) return requestRemotePrompt(caster.index, 'dual_color', { palette: pal });
    return showColorPickerModal('Chọn 2 MÀU cùng lúc (Song Màu Âm Dương)!', true, pal);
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
    stopTripleTurnTimer();
    clearAllRemotePromptWaiters();
    cancelAllPromptModals();
    if (isRoomMatch && roomClient.isHost && !roomClient.isLocalOnly) {
      roomClient.updateRoom({ inGame: false });
      roomClient.relay('game_over', { ...result, winnerIndex: result.winner.index });
    }
    showGameOverModal(result);
  }
});

// ============================================================================
// LOBBY RENDERING & EVENTS (All 14 Official UNO & DOS Modes)
// ============================================================================
function applyModeDefaultsToLobby(modeId) {
  const meta = MODE_META_BY_ID[modeId];
  const defs = meta?.defaults || {};
  if (defs.mercyLimit !== undefined) {
    lobbyConfig.mercyLimit = defs.mercyLimit;
    setSegActive('mercyLimitSeg', defs.mercyLimit);
  }
  if (defs.drawRule) {
    lobbyConfig.drawRule = defs.drawRule;
    setSegActive('drawRuleSeg', defs.drawRule);
  }
  if (defs.cardBack) {
    lobbyConfig.cardBack = defs.cardBack;
    setSegActive('cardBackSeg', defs.cardBack);
  } else if (lobbyConfig.cardBack === 'Card_Back_DOS') {
    lobbyConfig.cardBack = 'Card_Back_Rainbow';
    setSegActive('cardBackSeg', 'Card_Back_Rainbow');
  }
  if (defs.playerCount) {
    const cur = Number(lobbyConfig.playerCount) || 4;
    const shouldOverride = modeId === 'uno_party'
      ? cur < 6
      : modeId === 'uno_teams'
        ? (cur < 4 || cur % 2 !== 0)
        : false;
    if (shouldOverride) {
      lobbyConfig.playerCount = defs.playerCount;
      setSegActive('playerCountSeg', defs.playerCount);
    }
  }
}

function updateModeCarouselControls() {
  const modeList = document.getElementById('deckModeList');
  const btnL = document.getElementById('btnModeScrollLeft');
  const btnR = document.getElementById('btnModeScrollRight');
  if (!modeList || !btnL || !btnR) return;
  const isCarousel = modeList.classList.contains('is-carousel');
  const maxScroll = Math.max(0, modeList.scrollWidth - modeList.clientWidth);
  const show = isCarousel && maxScroll > 8;
  btnL.classList.toggle('hidden', !show);
  btnR.classList.toggle('hidden', !show);
  if (show) {
    btnL.classList.toggle('at-edge', modeList.scrollLeft <= 4);
    btnR.classList.toggle('at-edge', modeList.scrollLeft >= maxScroll - 4);
  }
}

function renderLobbyModeCards() {
  const modeList = document.getElementById('deckModeList');
  if (!modeList) return;
  modeList.innerHTML = '';

  const filtered = MODE_CARDS_META.filter((meta) => {
    if (activeLobbyCategory === 'all') return true;
    if (activeLobbyCategory === 'machine') return meta.group === 'machine' || meta.group === 'dos';
    return meta.group === activeLobbyCategory;
  });

  modeList.classList.toggle('is-carousel', filtered.length > 4);
  modeList.scrollLeft = 0;

  filtered.forEach((meta) => {
    const mode = DECK_MODES[meta.id];
    if (!mode) return;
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
    btn.addEventListener('click', (e) => {
      if (modeList.dataset.justDragged === '1') {
        e.preventDefault();
        return;
      }
      sfx.click();
      lobbyConfig.deckMode = meta.id;
      applyModeDefaultsToLobby(meta.id);
      modeList.querySelectorAll('.mode-card-tile').forEach((el) => el.classList.toggle('active', el.dataset.mode === meta.id));
    });
    modeList.appendChild(btn);
  });

  requestAnimationFrame(updateModeCarouselControls);
}

function initLobby() {
  saveProfile();
  renderLobbyModeCards();

  // Smooth horizontal carousel scrolling (arrow buttons, mouse wheel & click-drag) with zero hover repaint stutter!
  const modeList = document.getElementById('deckModeList');
  if (modeList) {
    let scrollClearTimer = null;
    const markScrolling = () => {
      if (!modeList.classList.contains('is-scrolling')) modeList.classList.add('is-scrolling');
      clearTimeout(scrollClearTimer);
      scrollClearTimer = setTimeout(() => modeList.classList.remove('is-scrolling'), 130);
      updateModeCarouselControls();
    };
    modeList.addEventListener('scroll', markScrolling, { passive: true });
    modeList.addEventListener('wheel', (e) => {
      if (!modeList.classList.contains('is-carousel')) return;
      if (modeList.scrollWidth <= modeList.clientWidth + 8) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        markScrolling();
        modeList.scrollLeft += e.deltaY * 1.15;
      }
    }, { passive: false });

    // Click-and-drag horizontal scrolling on desktop
    let isDragging = false;
    let dragStartX = 0;
    let dragStartScroll = 0;
    let movedPx = 0;
    modeList.addEventListener('mousedown', (e) => {
      if (!modeList.classList.contains('is-carousel') || e.button !== 0) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartScroll = modeList.scrollLeft;
      movedPx = 0;
      modeList.dataset.justDragged = '0';
      modeList.classList.add('is-dragging');
    });
    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      movedPx = Math.max(movedPx, Math.abs(dx));
      if (movedPx > 6) {
        modeList.dataset.justDragged = '1';
        markScrolling();
        modeList.scrollLeft = dragStartScroll - dx;
      }
    });
    window.addEventListener('mouseup', () => {
      if (!isDragging) return;
      isDragging = false;
      modeList.classList.remove('is-dragging');
      if (movedPx > 6) {
        setTimeout(() => { modeList.dataset.justDragged = '0'; }, 60);
      }
    });

    const scrollModesBy = (dir) => {
      sfx.click();
      markScrolling();
      const step = Math.max(260, Math.round(modeList.clientWidth * 0.68));
      modeList.scrollBy({ left: dir * step, behavior: 'smooth' });
    };
    document.getElementById('btnModeScrollLeft')?.addEventListener('click', () => scrollModesBy(-1));
    document.getElementById('btnModeScrollRight')?.addEventListener('click', () => scrollModesBy(1));
    window.addEventListener('resize', updateModeCarouselControls, { passive: true });
  }

  document.querySelectorAll('#modeCategoryTabs .mode-cat-btn').forEach((tab) => {
    tab.addEventListener('click', () => {
      sfx.click();
      activeLobbyCategory = tab.dataset.cat || 'all';
      document.querySelectorAll('#modeCategoryTabs .mode-cat-btn').forEach((b) => b.classList.toggle('active', b === tab));
      renderLobbyModeCards();
    });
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
  document.getElementById('btnCodexCardsLobby').addEventListener('click', () => openCodex('expansion'));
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
  const modeDefs = MODE_META_BY_ID[lobbyConfig.deckMode]?.defaults || {};
  try {
    await roomClient.createRoom(profile.name, profile.avatar, {
      arena: lobbyConfig.arena,
      deckMode: lobbyConfig.deckMode,
      cardBack: lobbyConfig.cardBack,
      maxPlayers: Math.max(2, Math.min(12, Number(lobbyConfig.playerCount) || 4)),
      mercyLimit: lobbyConfig.mercyLimit,
      drawRule: lobbyConfig.drawRule,
      stackMode: modeDefs.stackMode ?? 'standard',
      enableZeroSeven: modeDefs.enableZeroSeven ?? true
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
      ? `Bạn là Chủ Phòng (${room.code}) — Hỗ trợ tối đa 12 người (UNO Party!) • Chia sẻ Link mời để bạn bè vào bàn!`
      : `Đã tham gia phòng ${room.code} — Chờ Chủ Phòng bắt đầu trận đấu!`;
  }

  // Render 2-12 Seats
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
  const modeSel = document.getElementById('crDeckModeSelect');
  if (modeSel) {
    modeSel.value = cfg.deckMode || 'no_mercy_plus';
    modeSel.disabled = !isHost;
  }
  setSegActive('crStartCardsSeg', cfg.startCards);
  setSegActive('crMercySeg', cfg.mercyLimit);
  setSegActive('crStackSeg', cfg.stackMode);
  setSegActive('crZeroSevenSeg', cfg.enableZeroSeven);
  setSegActive('crSpellMultSeg', cfg.spellPowerMult);
  setSegActive('crDrawRuleSeg', cfg.drawRule);

  // Sync Start Button
  const startBtn = document.getElementById('btnStartCreativeMatch');
  const hint = document.getElementById('crHostHint');
  const modeTitle = DECK_MODES[cfg.deckMode]?.name || cfg.deckMode;
  if (isHost) {
    startBtn.classList.remove('hidden');
    startBtn.disabled = filledCount < 2;
    hint.textContent = filledCount < 2
      ? 'Cần tối thiểu 2 người chơi (hoặc bấm +Bot) để bắt đầu!'
      : `Sẵn sàng ${filledCount}/${totalSlots} người • ${modeTitle} • ${ARENA_NAMES_VI[cfg.arena] || cfg.arena}`;
  } else {
    startBtn.classList.add('hidden');
    hint.textContent = `Chờ Chủ Phòng nhấn Bắt Đầu... (${filledCount}/${totalSlots}) • ${modeTitle}`;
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
    clearAllRemotePromptWaiters();
    cancelAllPromptModals();
    isRoomMatch = false;
    isGuestMode = false;
    activeGuestMatchId = null;
    lastGuestStateSeq = 0;
    guestSnapshot = null;
    document.getElementById('creativeRoomModal').classList.add('hidden');
    await roomClient.leaveRoom();
  });

  // Safety net: if a Guest is waiting in Creative Room OR mid-match waiting on a remote prompt,
  // periodically sync /api/rooms/:code/state so a buffered/dropped SSE frame can NEVER leave them stuck!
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
        if (res.pendingPrompt) handleRemotePrompt(res.pendingPrompt);
      }
      return;
    }

    if (isGuestMode && guestSnapshot?.active) {
      guestHeartbeatTick++;
      const awaitingMyPrompt = !activeRemotePromptId && guestSnapshot.busy && guestSnapshot.currentPlayerIndex === myViewerSeat;
      if (awaitingMyPrompt || guestHeartbeatTick % 3 === 0) {
        const res = await roomClient.fetchGameState();
        if (res?.inGame && res.state && res.state.players?.length) {
          applyGuestGameState(res.state);
          if (res.pendingPrompt && !activeRemotePromptId) {
            handleRemotePrompt(res.pendingPrompt);
          }
        }
      }
    }
  }, 2000);

  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    if (!roomClient.room || roomClient.isHost || roomClient.isLocalOnly) return;
    const res = await roomClient.fetchGameState();
    if (res?.inGame && res.state && res.state.players?.length) {
      applyGuestGameState(res.state);
      if (res.pendingPrompt && !activeRemotePromptId) {
        handleRemotePrompt(res.pendingPrompt);
      }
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
  const modeSel = document.getElementById('crDeckModeSelect');
  if (modeSel) {
    modeSel.addEventListener('change', () => {
      if (!roomClient.isHost) return;
      sfx.click();
      const nextMode = modeSel.value;
      const defs = MODE_META_BY_ID[nextMode]?.defaults || {};
      const patch = { deckMode: nextMode };
      if (defs.mercyLimit !== undefined) patch.mercyLimit = defs.mercyLimit;
      if (defs.drawRule) patch.drawRule = defs.drawRule;
      if (defs.stackMode) patch.stackMode = defs.stackMode;
      if (defs.enableZeroSeven !== undefined) patch.enableZeroSeven = defs.enableZeroSeven;
      if (defs.cardBack) patch.cardBack = defs.cardBack;
      roomClient.updateRoom({ config: patch });
    });
  }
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
  const gs = document.getElementById('gameScreen');
  gs.classList.remove('is-flip-dark', 'flip-transition');
  gs.classList.add('active');
  const backPath = CARD_BACKS[cardBackKey] || CARD_BACKS.Card_Back_Rainbow;
  document.getElementById('drawPileBackArt').setAttribute('style', getCardArtStyle(backPath));
  ambient.start(arenaId || 'fiery');
  lastDiscardCount = 0;
  flexArmed = false;
  selectedTriplePileIdx = 0;
  selectedDosCardUids = [];
  stopTripleTurnTimer();
  startMatchTimer();
}

function startQuickMatch() {
  sfx.unoShout();
  clearAllRemotePromptWaiters();
  cancelAllPromptModals();
  isRoomMatch = false;
  isGuestMode = false;
  guestSnapshot = null;
  myViewerSeat = 0;

  const modeDefs = MODE_META_BY_ID[lobbyConfig.deckMode]?.defaults || {};
  openArenaUI(lobbyConfig.arena, lobbyConfig.cardBack);
  engine.startMatch({
    arena: lobbyConfig.arena,
    deckMode: lobbyConfig.deckMode,
    playerCount: lobbyConfig.playerCount,
    cardBack: lobbyConfig.cardBack,
    drawRule: lobbyConfig.drawRule,
    mercyLimit: lobbyConfig.mercyLimit,
    startCards: modeDefs.startCards ?? 7,
    stackMode: modeDefs.stackMode ?? 'standard',
    enableZeroSeven: modeDefs.enableZeroSeven ?? true,
    spellPowerMult: 1
  });
}

function startCreativeMatch(cfg, roster) {
  sfx.unoShout();
  clearAllRemotePromptWaiters();
  cancelAllPromptModals();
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
  cancelAllPromptModals();
  isRoomMatch = true;
  isGuestMode = true;
  activeGuestMatchId = snapshot.matchId || null;
  lastGuestStateSeq = Number(snapshot.stateSeq) || 0;
  guestSnapshot = snapshot;
  const matchedIdx = Array.isArray(snapshot.players)
    ? snapshot.players.findIndex((p) => p.clientId && p.clientId === roomClient.clientId)
    : -1;
  myViewerSeat = matchedIdx >= 0 ? matchedIdx : roomClient.mySeatIndex;
  ['colorPickerModal', 'customRuleModal', 'dareChallengeModal', 'rouletteModal', 'gameOverModal'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  openArenaUI(snapshot.settings.arena, snapshot.settings.cardBack);
}

function returnToLobby() {
  sfx.click();
  stopTripleTurnTimer();
  clearTimeout(guestRecoveryTimer);
  guestRecoveryTimer = null;
  clearAllRemotePromptWaiters();
  engine.active = false;
  engine.turnToken++;
  const wasGuest = isGuestMode;
  isGuestMode = false;
  activeGuestMatchId = null;
  lastGuestStateSeq = 0;
  activeRemotePromptId = null;
  guestSnapshot = null;
  flexArmed = false;
  selectedDosCardUids = [];
  ambient.stop();
  stopMatchTimer();
  cancelAllPromptModals();
  document.getElementById('gameOverModal').classList.add('hidden');
  const gs = document.getElementById('gameScreen');
  gs.classList.remove('active', 'is-flip-dark', 'flip-transition');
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
function clientGetDosVal(card) {
  if (!card) return null;
  if (card.dosValue === 'any' || card.value === '#') return 'any';
  const n = Number(card.dosValue ?? card.value);
  return Number.isFinite(n) ? n : null;
}

function clientCanDosMatch(cards, centerCard) {
  if (!Array.isArray(cards) || cards.length === 0 || cards.length > 2 || !centerCard) return { ok: false, colorBonus: 0 };
  const tv = clientGetDosVal(centerCard);
  const cc = centerCard.color;
  const colOk = (c) => cc === 'wild' || c.color === 'wild' || c.color === cc;
  if (cards.length === 1) {
    const v = clientGetDosVal(cards[0]);
    const ok = tv === 'any' || v === 'any' || v === tv;
    return ok ? { ok: true, colorBonus: colOk(cards[0]) ? 1 : 0 } : { ok: false, colorBonus: 0 };
  }
  const v1 = clientGetDosVal(cards[0]);
  const v2 = clientGetDosVal(cards[1]);
  let sumOk = false;
  if (tv === 'any') sumOk = (v1 === 'any' ? 1 : v1) + (v2 === 'any' ? 1 : v2) <= 10;
  else if (v1 === 'any' && v2 === 'any') sumOk = tv >= 2;
  else if (v1 === 'any') sumOk = v2 < tv && tv - v2 >= 1 && tv - v2 <= 10;
  else if (v2 === 'any') sumOk = v1 < tv && tv - v1 >= 1 && tv - v1 <= 10;
  else sumOk = v1 + v2 === tv;
  if (!sumOk) return { ok: false, colorBonus: 0 };
  return { ok: true, colorBonus: colOk(cards[0]) && colOk(cards[1]) ? 2 : 0 };
}

function clientCanPlayTriplePile(card, pile) {
  if (!card || !pile || !pile.topCard) return false;
  if (card.color === 'wild') return true;
  if (card.color === pile.color) return true;
  if (card.value === pile.topCard.value) return true;
  return false;
}

function canViewerPlayCard(card, st, viewerPlayer = null) {
  if (!st || !st.active || !card) return false;
  const flags = st.modeFlags || {};
  const me = viewerPlayer || st.players[myViewerSeat] || st.players[0];

  if (flags.isDos) {
    const row = st.dosCenterRow || [];
    const hand = me?.hand || [];
    for (const centerCard of row) {
      if (clientCanDosMatch([card], centerCard).ok) return true;
      for (const other of hand) {
        if (other.uid !== card.uid && clientCanDosMatch([card, other], centerCard).ok) return true;
      }
    }
    return false;
  }

  if (st.pendingDraw > 0) {
    if (card.isDefense) return true;
    if (card.effect === 'copy_last' && st.canCopyStack) return true;
    if (st.settings.stackMode === 'off') return false;
    if (st.settings.stackMode === 'any' && card.stackValue > 0) return true;
    if (card.stackValue > 0 && card.stackValue >= st.lastStackValue) return true;
    return false;
  }

  if (flags.isAllWild) return true;

  if (flags.isTriplePlay && Array.isArray(st.triplePiles) && st.triplePiles.length) {
    return st.triplePiles.some((pile) => clientCanPlayTriplePile(card, pile));
  }

  if (card.color === 'wild') return true;
  if (card.color === st.activeColor) return true;
  if (st.secondaryColor && card.color === st.secondaryColor) return true;
  if (flags.isFlex && card.dualColor && me?.powerGreen && (card.dualColor === st.activeColor || (st.secondaryColor && card.dualColor === st.secondaryColor))) {
    return true;
  }
  const top = st.discardSlice[st.discardSlice.length - 1];
  if (top && card.value === top.value) return true;
  return false;
}

function stopTripleTurnTimer() {
  if (tripleTurnTimer) {
    clearInterval(tripleTurnTimer);
    tripleTurnTimer = null;
  }
  tripleTurnStamp = '';
  const pill = document.getElementById('tripleTimerPill');
  if (pill) pill.classList.add('hidden');
}

function syncTriplePlayTimer(isMyTurn, st) {
  const pill = document.getElementById('tripleTimerPill');
  const valEl = document.getElementById('tripleTimerVal');
  if (!st?.modeFlags?.isTriplePlay || !st.active) {
    stopTripleTurnTimer();
    return;
  }
  if (!pill || !valEl) return;
  pill.classList.remove('hidden');

  if (!isMyTurn) {
    if (tripleTurnTimer) {
      clearInterval(tripleTurnTimer);
      tripleTurnTimer = null;
    }
    tripleTurnStamp = '';
    pill.classList.remove('is-warn', 'is-urgent');
    valEl.textContent = 'LED';
    return;
  }

  const stamp = `${st.matchId}_${st.currentPlayerIndex}_${st.deckCount}_${st.discardSlice?.length || 0}_${st.triplePiles?.map((p) => p.load).join('-')}`;
  if (tripleTurnStamp === stamp && tripleTurnTimer) return;
  tripleTurnStamp = stamp;
  tripleTurnCountdown = 12;
  if (tripleTurnTimer) clearInterval(tripleTurnTimer);

  const renderTick = () => {
    valEl.textContent = `${tripleTurnCountdown}s`;
    pill.classList.toggle('is-warn', tripleTurnCountdown <= 6 && tripleTurnCountdown > 3);
    pill.classList.toggle('is-urgent', tripleTurnCountdown <= 3);
  };
  renderTick();

  tripleTurnTimer = setInterval(() => {
    const cur = getActiveState();
    const me = cur?.players?.[myViewerSeat];
    if (!cur?.active || !cur.modeFlags?.isTriplePlay || cur.busy || cur.currentPlayerIndex !== me?.index) {
      clearInterval(tripleTurnTimer);
      tripleTurnTimer = null;
      return;
    }
    tripleTurnCountdown--;
    renderTick();
    if (tripleTurnCountdown <= 3 && tripleTurnCountdown > 0) sfx.rouletteTick();
    if (tripleTurnCountdown <= 0) {
      clearInterval(tripleTurnTimer);
      tripleTurnTimer = null;
      sfx.skip();
      if (isGuestMode) {
        roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'draw' });
      } else {
        engine.humanDrawClick(0);
      }
    }
  }, 1000);
}

function getEffectiveCardBack(st) {
  if (st?.modeFlags?.isFlip && st.flipSide === 'dark') return CARD_BACKS.Card_Back_Flip_Dark;
  if (st?.modeFlags?.isDos) return CARD_BACKS.Card_Back_DOS;
  return CARD_BACKS[st?.settings?.cardBack] || CARD_BACKS.Card_Back_Rainbow;
}

function submitDosMatch(centerIdx) {
  const st = getActiveState();
  const me = st?.players?.[myViewerSeat];
  if (!st?.active || st.busy || st.currentPlayerIndex !== me?.index || !selectedDosCardUids.length) return;
  const uids = [...selectedDosCardUids];
  selectedDosCardUids = [];
  if (isGuestMode) {
    if (Date.now() < guestActionLockUntil) return;
    guestActionLockUntil = Date.now() + 900;
    roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'dos_match', cardUids: uids, centerIdx });
  } else {
    engine.humanPlayDosMatch(uids, centerIdx, 0);
  }
}

function renderTriplePlayStage(st, isMyTurn) {
  const container = document.getElementById('triplePilesContainer');
  if (!container) return;
  const piles = st.triplePiles || [];
  if (selectedTriplePileIdx >= piles.length) selectedTriplePileIdx = 0;
  container.innerHTML = '';

  piles.forEach((pile, idx) => {
    const pod = document.createElement('button');
    pod.type = 'button';
    pod.dataset.pile = String(idx);
    const ledCls = `led-${pile.led || 'green'}`;
    const isSel = selectedTriplePileIdx === idx;
    pod.className = `triple-pile-pod ${ledCls} ${isSel ? 'is-selected' : ''}`;
    const ledVi = pile.led === 'red' ? 'QUÁ TẢI!' : pile.led === 'yellow' ? 'CẢNH BÁO' : 'AN TOÀN';
    pod.innerHTML = `
      <span class="triple-pile-label"><span class="triple-led-lamp"></span>CHỒNG #${idx + 1} • ${ledVi}</span>
      <div class="triple-pile-card">${cardArtHTML(pile.topCard?.file, pile.topCard?.viName)}</div>
      <span class="triple-load-text">${COLOR_NAMES_VI[pile.color] || pile.color} • ${pile.load}/${pile.limit}</span>
    `;
    pod.addEventListener('click', () => {
      sfx.click();
      selectedTriplePileIdx = idx;
      renderArena();
    });
    container.appendChild(pod);
  });
}

function renderDosCenterStage(st, me, isMyTurn) {
  const rowEl = document.getElementById('dosCenterRowEl');
  const hintEl = document.getElementById('dosSelectionHint');
  const clearBtn = document.getElementById('btnClearDosPick');
  const submitBtn = document.getElementById('btnDosSubmit');
  const submitTxt = document.getElementById('btnDosSubmitText');
  if (!rowEl) return;

  // Prune any selected UIDs no longer in hand
  const handMap = new Map((me?.hand || []).map((c) => [c.uid, c]));
  selectedDosCardUids = selectedDosCardUids.filter((u) => handMap.has(u));
  if (!isMyTurn) selectedDosCardUids = [];
  const pickedCards = selectedDosCardUids.map((u) => handMap.get(u)).filter(Boolean);

  if (clearBtn) clearBtn.classList.toggle('hidden', pickedCards.length === 0);

  let firstMatchingCenterIdx = -1;
  rowEl.innerHTML = '';
  (st.dosCenterRow || []).forEach((centerCard, idx) => {
    const match = isMyTurn && pickedCards.length > 0 ? clientCanDosMatch(pickedCards, centerCard) : { ok: false, colorBonus: 0 };
    if (match.ok && firstMatchingCenterIdx === -1) firstMatchingCenterIdx = idx;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dos-center-card-btn ${match.ok ? 'is-match-ready' : ''}`;
    const tagTxt = match.ok
      ? (match.colorBonus >= 2 ? 'GHÉP x2 MÀU!' : match.colorBonus === 1 ? 'BONUS MÀU!' : 'BẤM GHÉP!')
      : `CHỒNG #${idx + 1}`;
    btn.innerHTML = `
      <div class="dos-center-card-art">${cardArtHTML(centerCard.file, centerCard.viName)}</div>
      <span class="dos-center-tag">${tagTxt}</span>
    `;
    btn.addEventListener('click', () => {
      if (!isMyTurn) return;
      if (match.ok) {
        submitDosMatch(idx);
      } else {
        sfx.skip();
      }
    });
    rowEl.appendChild(btn);
  });

  if (hintEl) {
    if (!isMyTurn) {
      hintEl.textContent = 'Đang chờ đối thủ ghép bài DOS...';
    } else if (pickedCards.length === 0) {
      hintEl.textContent = 'Chọn 1 lá khớp số hoặc 2 lá CỘNG TỔNG (vd 3+5=8) rồi bấm chồng sáng vàng!';
    } else if (pickedCards.length === 1) {
      const v = clientGetDosVal(pickedCards[0]);
      hintEl.textContent = firstMatchingCenterIdx >= 0
        ? `Đang chọn [${v === 'any' ? '#' : v}] — Bấm chồng sáng vàng hoặc chọn thêm 1 lá để cộng tổng!`
        : `Đang chọn [${v === 'any' ? '#' : v}] — Chọn thêm 1 lá nữa để CỘNG TỔNG ghép chồng giữa!`;
    } else {
      const v1 = clientGetDosVal(pickedCards[0]);
      const v2 = clientGetDosVal(pickedCards[1]);
      const sumTxt = (v1 === 'any' || v2 === 'any') ? `${v1 === 'any' ? '#' : v1} + ${v2 === 'any' ? '#' : v2}` : `${v1} + ${v2} = ${v1 + v2}`;
      hintEl.textContent = firstMatchingCenterIdx >= 0
        ? `Tổng [${sumTxt}] KHỚP! Bấm chồng sáng vàng hoặc nút GHÉP DOS!`
        : `Tổng [${sumTxt}] chưa khớp chồng nào — thử đổi lá khác!`;
    }
  }

  if (submitBtn && submitTxt) {
    const canSubmit = isMyTurn && firstMatchingCenterIdx >= 0;
    submitBtn.classList.toggle('hidden', !canSubmit);
    if (canSubmit) {
      submitTxt.textContent = pickedCards.length === 2 ? 'GHÉP CẶP DOS!' : 'GHÉP ĐƠN DOS!';
      submitBtn.onclick = () => submitDosMatch(firstMatchingCenterIdx);
    }
  }
}

function renderArena() {
  const st = getActiveState();
  if (!st || !st.players.length) return;
  const flags = st.modeFlags || {};
  const modeMeta = MODE_META_BY_ID[st.settings.deckMode];

  const gameScreenEl = document.getElementById('gameScreen');
  if (gameScreenEl) {
    gameScreenEl.dataset.players = String(st.players.length);
    gameScreenEl.classList.toggle('dense-table', st.players.length >= 5);
    gameScreenEl.classList.toggle('mega-table', st.players.length >= 9);
    gameScreenEl.classList.toggle('is-flip-dark', !!flags.isFlip && st.flipSide === 'dark');
  }

  const mercyPill = document.getElementById('mercyRulePill');
  if (mercyPill) mercyPill.classList.toggle('hidden', st.settings.mercyLimit >= 900);
  document.getElementById('mercyLimitBadge').textContent =
    st.settings.mercyLimit >= 900 ? 'TẮT' : String(st.settings.mercyLimit);

  // Mode Badge Pill in Top HUD (includes Flip Light/Dark indicator!)
  const modeBadgePill = document.getElementById('modeBadgePill');
  const modeBadgeText = document.getElementById('modeBadgeText');
  if (modeBadgePill && modeBadgeText) {
    if (flags.isFlip) {
      const isDark = st.flipSide === 'dark';
      modeBadgePill.classList.toggle('is-dark', isDark);
      modeBadgeText.textContent = isDark ? 'UNO FLIP! • MẶT TỐI' : 'UNO FLIP! • MẶT SÁNG';
    } else {
      modeBadgePill.classList.remove('is-dark');
      modeBadgeText.textContent = modeMeta?.title || 'NO MERCY PLUS';
    }
  }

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

  // Update Draw Pile card back dynamically (Flip Dark Back / DOS Back / selected Back)
  const backImg = getEffectiveCardBack(st);
  const drawArt = document.getElementById('drawPileBackArt');
  if (drawArt) drawArt.setAttribute('style', getCardArtStyle(backImg));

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
    ? `${COLOR_NAMES_VI[st.activeColor] || st.activeColor} / ${COLOR_NAMES_VI[st.secondaryColor] || st.secondaryColor}`
    : (COLOR_NAMES_VI[st.activeColor] || st.activeColor);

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
  const playableMine = isMyTurn ? me.hand.filter((c) => canViewerPlayCard(c, st, me)) : [];
  const mustDraw = isMyTurn && playableMine.length === 0;

  // Toggle Mode-Specific Center Stages (Attack 3D Launcher, Triple Play LED Pod, DOS Center Row)
  const drawAnchor = document.getElementById('drawPileAnchor');
  const attackStage = document.getElementById('attackLauncherStage');
  const centerArena = document.getElementById('centerArena');
  const tripleStage = document.getElementById('triplePlayStage');
  const dosStage = document.getElementById('dosCenterStage');

  if (drawAnchor) drawAnchor.classList.toggle('hidden', !!flags.isAttack);
  if (attackStage) {
    attackStage.classList.toggle('hidden', !flags.isAttack);
    const lBtn = document.getElementById('btnFireLauncher');
    if (lBtn) lBtn.classList.toggle('pulse-fire', !!flags.isAttack && mustDraw);
    const lBadge = document.getElementById('attackLauncherStatus');
    if (lBadge && !lBtn?.classList.contains('is-firing')) {
      lBadge.textContent = mustDraw ? 'BẤM BẮN NGAY!' : `MÁY BẮN (${st.deckCount})`;
    }
  }

  if (centerArena) centerArena.classList.toggle('hidden', !!(flags.isTriplePlay || flags.isDos));
  if (tripleStage) {
    tripleStage.classList.toggle('hidden', !flags.isTriplePlay);
    if (flags.isTriplePlay) renderTriplePlayStage(st, isMyTurn);
  }
  syncTriplePlayTimer(isMyTurn, st);

  if (dosStage) {
    dosStage.classList.toggle('hidden', !flags.isDos);
    if (flags.isDos) renderDosCenterStage(st, me, isMyTurn);
    else document.getElementById('btnDosSubmit')?.classList.add('hidden');
  }

  // UNO Flex! Power Card Toggle Button
  const flexBtn = document.getElementById('btnFlexToggle');
  const flexTxt = document.getElementById('btnFlexToggleText');
  if (flexBtn && flexTxt) {
    flexBtn.classList.toggle('hidden', !flags.isFlex);
    if (flags.isFlex) {
      const green = me.powerGreen !== false;
      if (!green) flexArmed = false;
      flexBtn.classList.toggle('is-depleted', !green);
      flexBtn.classList.toggle('is-armed', green && flexArmed);
      flexBtn.disabled = !green;
      flexTxt.textContent = !green
        ? '✗ POWER ĐỎ (CHỜ NẠP)'
        : flexArmed
          ? '⚡ FLEX ĐANG BẬT!'
          : '⚡ POWER XANH ✓ (Bật Flex)';
    } else {
      flexArmed = false;
    }
  }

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

  if (!flags.isTriplePlay && !flags.isDos) renderDiscardPile(st);
  renderOpponents(st);
  renderHumanProfile(me, isMyTurn, st);
  renderHumanHand(me, isMyTurn, st);

  const unoBtn = document.getElementById('btnUnoShout');
  const unoBtnTxt = document.getElementById('unoBtnText');
  if (unoBtnTxt) unoBtnTxt.textContent = flags.isDos ? 'DOS!' : 'UNO!';
  const shoutThresh = flags.isDos ? 3 : 2;
  const canShout = st.active && !me.eliminated && me.hand.length <= shoutThresh && !me.calledUno;
  unoBtn.classList.toggle('ready', canShout);
  unoBtn.classList.toggle('called', me.calledUno && me.hand.length <= shoutThresh);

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

  const flags = st.modeFlags || {};
  const totalPlayers = st.players.length;
  const isDense = totalPlayers >= 5;
  const mercyMax = st.settings.mercyLimit >= 900 ? 25 : st.settings.mercyLimit;
  const backImg = getEffectiveCardBack(st);
  const seatMap = getSeatMapping(totalPlayers, myViewerSeat);

  st.players.forEach((p) => {
    const pos = seatMap[p.index];
    if (!pos || pos === 'bottom') return;

    const seatEl = document.createElement('div');
    seatEl.id = `oppSeat_${p.index}`;
    seatEl.className = `opponent-seat seat-${pos}`;
    seatEl.dataset.seat = pos;

    const isActive = st.active && st.currentPlayerIndex === p.index && !p.eliminated && !p.teamFinished;
    const isTargetable = validTargetSet.has(p.index);

    seatEl.classList.toggle('is-active', isActive);
    seatEl.classList.toggle('is-eliminated', p.eliminated || p.teamFinished);
    seatEl.classList.toggle('is-frozen', p.frozenTurns > 0);
    seatEl.classList.toggle('is-targetable', isTargetable);

    const mercyOff = st.settings.mercyLimit >= 900;
    const pct = mercyOff
      ? Math.min(100, Math.round((p.hand.length / 40) * 100))
      : Math.min(100, Math.round((p.hand.length / mercyMax) * 100));
    const fillCls = mercyOff ? (pct >= 80 ? 'warn' : '') : (pct >= 80 ? 'danger' : pct >= 56 ? 'warn' : '');

    const tags = [];
    if (flags.isTeams && p.teamId !== null && p.teamId !== undefined) {
      tags.push(`<span class="status-chip chip-team-${p.teamId}">${p.teamId === 0 ? 'ĐỎ' : 'XANH'}</span>`);
    }
    if (p.teamFinished) tags.push('<span class="status-chip chip-uno">XONG!</span>');
    if (p.eliminated) tags.push('<span class="status-chip chip-ko">KO</span>');
    if (flags.isFlex) {
      tags.push(p.powerGreen !== false ? '<span class="status-chip chip-flex-on">⚡✓</span>' : '<span class="status-chip chip-flex-off">✗</span>');
    }
    if (Array.isArray(st.drawnTogetherPair) && st.drawnTogetherPair.includes(p.index)) {
      tags.push('<span class="status-chip chip-linked">🔗</span>');
    }
    if ((flags.isDos ? p.hand.length === 2 : p.hand.length === 1) && !p.eliminated && !p.teamFinished) {
      tags.push(`<span class="status-chip chip-uno">${flags.isDos ? 'DOS!' : 'UNO!'}</span>`);
    }
    if (p.shield > 0 || p.apocalypseShield > 0) tags.push(`<span class="status-chip chip-shield">${ICONS.shield}</span>`);
    if (p.frozenTurns > 0) tags.push(`<span class="status-chip chip-freeze">${ICONS.freeze}${p.frozenTurns}</span>`);
    if (p.mercyImmunity > 0) tags.push(`<span class="status-chip chip-immune">${ICONS.halo}</span>`);
    if (p.faceUpTurns > 0) tags.push(`<span class="status-chip chip-peek">${ICONS.eye}</span>`);

    const showFaceUp = p.faceUpTurns > 0;
    const maxFanCards = totalPlayers >= 9 ? 0 : isDense ? (totalPlayers >= 7 ? (showFaceUp ? 5 : 6) : (showFaceUp ? 6 : 7)) : (showFaceUp ? 8 : 10);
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
        <span class="opp-medal-badge">${p.eliminated ? 'KO' : p.teamFinished ? '✓' : p.hand.length}</span>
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
      seatEl.addEventListener('click', () => resolveTargetPick(p.index));
    }

    seatEl.appendChild(box);
    if (!p.eliminated && !p.teamFinished && maxFanCards > 0) {
      const fan = document.createElement('div');
      fan.className = 'opp-fan';
      fan.innerHTML = fanHtml;
      seatEl.appendChild(fan);
    }
    layer.appendChild(seatEl);
  });
}

function renderHumanProfile(me, isMyTurn, st) {
  const flags = st.modeFlags || {};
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
  humanProfile.classList.toggle('is-targetable', canTargetSelf);
  humanProfile.style.cursor = canTargetSelf ? 'pointer' : 'default';
  ring.style.borderColor = canTargetSelf ? '#22d150' : '';
  humanProfile.onclick = canTargetSelf ? () => resolveTargetPick(me.index) : null;

  const tags = [];
  if (flags.isTeams && me.teamId !== null && me.teamId !== undefined) {
    tags.push(`<span class="status-chip chip-team-${me.teamId}">${me.teamId === 0 ? 'ĐỘI ĐỎ' : 'ĐỘI XANH'}</span>`);
  }
  if (flags.isFlex) {
    tags.push(me.powerGreen !== false ? '<span class="status-chip chip-flex-on">⚡✓</span>' : '<span class="status-chip chip-flex-off">✗</span>');
  }
  if (Array.isArray(st.drawnTogetherPair) && st.drawnTogetherPair.includes(me.index)) {
    tags.push('<span class="status-chip chip-linked">🔗 XÍCH</span>');
  }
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
  const flags = st.modeFlags || {};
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
    const playable = isMyTurn && canViewerPlayCard(card, st, me);
    if (playable) playableCount++;
    const isDosSel = flags.isDos && selectedDosCardUids.includes(card.uid);
    const ratio = total > 1 ? (i / (total - 1)) * 2 - 1 : 0;
    const rot = useArc ? (ratio * maxAngle).toFixed(1) : '0';
    const arcY = useArc ? Math.round(ratio * ratio * Math.min(18, total * 1.2)) : 0;

    const el = document.createElement('div');
    el.className = `hand-card ${isMyTurn ? (playable ? 'playable' : 'unplayable') : ''} ${isDosSel ? 'is-dos-selected' : ''}`;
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
      if (!isMyTurn) return;

      // DOS!: Toggle 1-2 card selection for Single Match or Double Sum Match!
      if (flags.isDos) {
        if (!playable && !isDosSel) { sfx.skip(); return; }
        sfx.click();
        const existIdx = selectedDosCardUids.indexOf(card.uid);
        if (existIdx >= 0) {
          selectedDosCardUids.splice(existIdx, 1);
        } else {
          if (selectedDosCardUids.length >= 2) selectedDosCardUids.shift();
          selectedDosCardUids.push(card.uid);
        }
        renderArena();
        return;
      }

      if (playable) {
        document.getElementById('cardTooltip').classList.add('hidden');
        const opts = {};
        if (flags.isFlex) {
          const needsDualFlex = card.dualColor && card.color !== st.activeColor && (!st.secondaryColor || card.color !== st.secondaryColor) && card.value !== st.discardSlice?.[st.discardSlice.length - 1]?.value;
          opts.useFlex = !!(me.powerGreen !== false && (flexArmed || needsDualFlex));
          flexArmed = false;
        }
        if (flags.isTriplePlay && Array.isArray(st.triplePiles) && st.triplePiles.length) {
          const selPile = st.triplePiles[selectedTriplePileIdx];
          if (selPile && clientCanPlayTriplePile(card, selPile)) {
            opts.pileIdx = selectedTriplePileIdx;
          } else {
            const validIdxs = st.triplePiles
              .map((p, pIdx) => ({ p, pIdx }))
              .filter((x) => clientCanPlayTriplePile(card, x.p))
              .sort((a, b) => a.p.load - b.p.load);
            opts.pileIdx = validIdxs.length ? validIdxs[0].pIdx : 0;
            selectedTriplePileIdx = opts.pileIdx;
          }
        }

        if (isGuestMode) {
          if (Date.now() < guestActionLockUntil) return;
          guestActionLockUntil = Date.now() + 900;
          roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'play', cardUid: card.uid, opts });
        } else {
          engine.humanPlayCard(card.uid, el, 0, opts);
        }
      } else {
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
function showColorPickerModal(subtitle, isDual = false, palette = null) {
  return new Promise((resolve) => {
    const modal = document.getElementById('colorPickerModal');
    const titleEl = document.getElementById('colorModalTitle');
    const subEl = document.getElementById('colorModalSub');
    const dualFooter = document.getElementById('dualColorFooter');
    const dualText = document.getElementById('dualColorSelectionText');
    const btnConfirm = document.getElementById('btnConfirmDualColor');
    const slices = modal.querySelectorAll('.wheel-slice');

    const activePal = Array.isArray(palette) && palette.length === 4 ? palette : LIGHT_COLORS;
    // Order quadrants visually: TL, TR, BL, BR
    const orderedColors = activePal[0] === 'pink'
      ? ['pink', 'orange', 'teal', 'purple']
      : ['red', 'yellow', 'blue', 'green'];

    slices.forEach((slice, idx) => {
      const col = orderedColors[idx] || 'red';
      slice.className = `wheel-slice slice-${col}`;
      slice.dataset.color = col;
      const sp = slice.querySelector('span');
      if (sp) sp.textContent = COLOR_WHEEL_LABELS[col] || col.toUpperCase();
    });

    titleEl.textContent = isDual
      ? 'CHỌN 2 MÀU SONG HÀNH'
      : orderedColors[0] === 'pink' ? 'CHỌN MÀU MẶT TỐI (DARK SIDE)' : 'CHỌN MÀU CHỦ ĐẠO';
    subEl.textContent = subtitle || 'Chọn màu tiếp theo cho bàn đấu';
    dualFooter.classList.toggle('hidden', !isDual);

    const chosen = [];
    slices.forEach((s) => s.classList.remove('selected'));
    btnConfirm.disabled = true;
    dualText.textContent = 'Đã chọn: 0 / 2 màu';

    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      modal.classList.add('hidden');
      slices.forEach((s) => { s.onclick = null; s.classList.remove('selected'); });
      btnConfirm.onclick = null;
      if (cancelActivePromptUI === cancelFn) cancelActivePromptUI = null;
      resolve(val);
    };
    const cancelFn = () => finish(null);
    cancelActivePromptUI = cancelFn;

    slices.forEach((slice) => {
      slice.onclick = () => {
        sfx.click();
        const col = slice.dataset.color;
        if (!isDual) {
          finish(col);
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
        finish([...chosen]);
      }
    };

    modal.classList.remove('hidden');
  });
}

function showDareChallengeModal(dare, penalty = 2, casterName = 'Đối thủ') {
  return new Promise((resolve) => {
    const modal = document.getElementById('dareChallengeModal');
    const packEl = document.getElementById('darePackBadge');
    const titleEl = document.getElementById('dareTitle');
    const textEl = document.getElementById('darePromptText');
    const noteEl = document.getElementById('darePenaltyNote');
    const btnAccept = document.getElementById('btnAcceptDare');
    const btnRefuse = document.getElementById('btnRefuseDare');
    const refuseTxt = document.getElementById('btnRefuseDareText');

    if (packEl) packEl.textContent = `UNO DARE! • ${(dare?.pack || 'PARTY').toUpperCase()}`;
    if (titleEl) titleEl.textContent = dare?.title || 'THỬ THÁCH UNO DARE!';
    if (textEl) textEl.textContent = dare?.text || 'Thực hiện thử thách vui nhộn ngay để không phải rút bài!';
    if (noteEl) noteEl.textContent = `${casterName} vừa tung lá Dare vào bạn! Chấp nhận để thoát phạt, hoặc từ chối & rút +${penalty} lá.`;
    if (refuseTxt) refuseTxt.textContent = `TỪ CHỐI & RÚT +${penalty} LÁ`;

    let settled = false;
    const finish = (accepted) => {
      if (settled) return;
      settled = true;
      modal.classList.add('hidden');
      btnAccept.onclick = null;
      btnRefuse.onclick = null;
      if (cancelActivePromptUI === cancelFn) cancelActivePromptUI = null;
      resolve(accepted);
    };
    const cancelFn = () => finish(false);
    cancelActivePromptUI = cancelFn;

    btnAccept.onclick = () => { sfx.cleanse(); finish(true); };
    btnRefuse.onclick = () => { sfx.drawAttack(penalty); finish(false); };
    modal.classList.remove('hidden');
  });
}

function enterTargetSelectionMode(promptText, candidateIndices) {
  return new Promise((resolve) => {
    const safeCandidates = Array.isArray(candidateIndices) ? candidateIndices : [];
    pendingTargetResolver = resolve;
    validTargetSet = new Set(safeCandidates);
    document.getElementById('targetPromptText').textContent = promptText || 'Chọn mục tiêu trên bàn!';

    // Render direct clickable candidate pills inside the banner (works reliably on 2-12 players & mobile!)
    const btnWrap = document.getElementById('targetCandidateButtons');
    if (btnWrap) {
      btnWrap.innerHTML = '';
      const st = getActiveState();
      safeCandidates.forEach((idx) => {
        const p = st?.players?.find((pl) => pl.index === idx);
        const isSelf = idx === myViewerSeat;
        const name = p ? p.name : `Người chơi ${idx + 1}`;
        const count = p ? p.hand.length : 0;
        const av = p ? p.avatar : 'you';
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `target-pick-pill ${isSelf ? 'is-self' : ''}`;
        pill.innerHTML = `
          <span class="target-pick-av">${avatarSpriteHTML(av, name)}</span>
          <span>${escapeHtml(name)}${isSelf ? ' (Bạn)' : ''}</span>
          <span class="target-pick-count">${count} lá</span>
        `;
        pill.addEventListener('click', (e) => {
          e.stopPropagation();
          resolveTargetPick(idx);
        });
        btnWrap.appendChild(pill);
      });
    }

    const cancelFn = () => {
      const fn = pendingTargetResolver;
      cancelTargetSelection();
      if (fn) fn(null);
    };
    cancelActivePromptUI = cancelFn;

    document.getElementById('targetPromptBanner').classList.remove('hidden');
    renderArena();
  });
}

function resolveTargetPick(idx) {
  if (!pendingTargetResolver || !validTargetSet.has(idx)) return;
  sfx.sniperLock();
  const fn = pendingTargetResolver;
  cancelActivePromptUI = null;
  cancelTargetSelection();
  fn(idx);
}

function cancelTargetSelection() {
  pendingTargetResolver = null;
  validTargetSet.clear();
  const btnWrap = document.getElementById('targetCandidateButtons');
  if (btnWrap) btnWrap.innerHTML = '';
  document.getElementById('targetPromptBanner').classList.add('hidden');
  renderArena();
}

function showCustomDecreeModal(decrees) {
  return new Promise((resolve) => {
    const modal = document.getElementById('customRuleModal');
    const grid = document.getElementById('decreeOptions');
    grid.innerHTML = '';
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      modal.classList.add('hidden');
      if (cancelActivePromptUI === cancelFn) cancelActivePromptUI = null;
      resolve(val);
    };
    const cancelFn = () => finish(null);
    cancelActivePromptUI = cancelFn;

    (decrees || []).forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'decree-btn';
      btn.innerHTML = `<strong>${d.title}</strong><span>${d.desc}</span>`;
      btn.onclick = () => {
        sfx.cleanse();
        finish(d);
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
  const isDark = DARK_COLORS.includes(targetColor);
  wheel.classList.toggle('is-dark-wheel', isDark);

  document.getElementById('rouletteTitle').textContent = title.toUpperCase();
  document.getElementById('rouletteSubtitle').textContent = `${victimName} quay vòng định mệnh...`;
  reveal.innerHTML = '';

  wheel.style.transition = 'none';
  wheel.style.transform = 'rotate(0deg)';
  modal.classList.remove('hidden');
  void wheel.offsetWidth;

  const sectorCenter = {
    red: 45, yellow: 135, green: 225, blue: 315,
    pink: 45, orange: 135, purple: 225, teal: 315
  };
  const stopAngle = 1440 + (360 - (sectorCenter[targetColor] ?? 45));
  wheel.style.transition = 'transform 1.4s cubic-bezier(0.15, 0.85, 0.22, 1)';
  wheel.style.transform = `rotate(${stopAngle}deg)`;

  for (let i = 0; i < 10; i++) {
    setTimeout(() => sfx.rouletteTick(), i * 115);
  }
  await new Promise((r) => setTimeout(r, 1500));

  document.getElementById('rouletteSubtitle').textContent =
    `Trúng màu ${COLOR_NAMES_VI[targetColor] || targetColor}! ${victimName} phải rút ${drawnCards.length} lá!`;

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
  stopTripleTurnTimer();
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

    if (result.winnerTeamId !== null && result.winnerTeamId !== undefined) {
      titleEl.textContent = result.winnerTeamId === 0 ? 'ĐỘI ĐỎ CHIẾN THẮNG!' : 'ĐỘI XANH CHIẾN THẮNG!';
    } else if (result.coinReward >= 800) {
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
    coinEl.textContent = result.winnerTeamId !== null && result.winnerTeamId !== undefined
      ? (result.winnerTeamId === 0 ? 'ĐỘI ĐỎ THẮNG' : 'ĐỘI XANH THẮNG')
      : `${result.winner.name} THẮNG`;
  }

  reasonEl.textContent = result.reason;
  listEl.innerHTML = result.standings
    .sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0) || a.cardsLeft - b.cardsLeft)
    .map((s) => {
      const teamTag = s.teamId !== null && s.teamId !== undefined
        ? ` <small style="opacity:0.85">[${s.teamId === 0 ? 'Đội Đỏ' : 'Đội Xanh'}]</small>`
        : '';
      return `
        <div class="standing-row ${s.isWinner ? 'winner' : ''}">
          <span class="standing-name">${s.isWinner ? ICONS.trophy : s.eliminated ? ICONS.skull : ICONS.cards}<span>${s.name}${teamTag}</span></span>
          <span>${s.isWinner ? 'CHIẾN THẮNG' : s.eliminated ? 'BỊ LOẠI' : `Còn ${s.cardsLeft} lá (${s.points}đ)`}</span>
        </div>
      `;
    }).join('');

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
// 357-CARD OFFICIAL CODEX & SPELL MOTION TESTER
// ============================================================================
let activeCodexFilter = 'expansion';

function openCodex(initialTab = 'expansion') {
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

  const sourceList = activeCodexFilter === 'expansion' ? ALL_CARDS_CATALOG : CARD_CATALOG;
  const items = sourceList.filter((c) => {
    if (activeCodexFilter === 'expansion' && !(c.tier && c.tier.startsWith('exp_'))) return false;
    if (activeCodexFilter === 'wild' && c.color !== 'wild') return false;
    if (activeCodexFilter === 'classic' && c.tier !== 'classic') return false;
    if (activeCodexFilter === 'scifi' && c.tier !== 'scifi') return false;
    if (query) {
      const hay = `${c.name} ${c.viName} ${c.desc} ${c.tier || ''}`.toLowerCase();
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
        chosenColor: c.color === 'wild' ? (c.side === 'dark' ? 'pink' : 'red') : c.color,
        direction: 1,
        cardBack: c.side === 'dark' ? CARD_BACKS.Card_Back_Flip_Dark : CARD_BACKS.Card_Back_Rainbow
      });
    });
    grid.appendChild(div);
  });
}

// ============================================================================
// WIRE CONTROLS & BOOT
// ============================================================================
function wireGlobalControls() {
  const triggerDrawOrLauncher = () => {
    if (isGuestMode) {
      if (Date.now() < guestActionLockUntil) return;
      guestActionLockUntil = Date.now() + 900;
      roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'draw' });
    } else {
      engine.humanDrawClick(0);
    }
  };
  document.getElementById('drawPileBtn').addEventListener('click', triggerDrawOrLauncher);
  document.getElementById('btnFireLauncher')?.addEventListener('click', triggerDrawOrLauncher);

  document.getElementById('btnFlexToggle')?.addEventListener('click', () => {
    const st = getActiveState();
    const me = st?.players?.[myViewerSeat];
    if (!st?.modeFlags?.isFlex || !me || me.powerGreen === false) return;
    sfx.click();
    flexArmed = !flexArmed;
    renderArena();
  });

  document.getElementById('btnClearDosPick')?.addEventListener('click', () => {
    sfx.click();
    selectedDosCardUids = [];
    renderArena();
  });

  document.getElementById('btnTakePenalty').addEventListener('click', () => {
    if (isGuestMode) {
      if (Date.now() < guestActionLockUntil) return;
      guestActionLockUntil = Date.now() + 900;
      roomClient.relay('player_action', { seatIndex: myViewerSeat, action: 'penalty' });
    } else {
      engine.humanAcceptPenalty(0);
    }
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

  document.getElementById('btnCodexGame').addEventListener('click', () => {
    const st = getActiveState();
    const isExp = st && EXPANSION_MODES[st.settings?.deckMode];
    openCodex(isExp ? 'expansion' : 'wild');
  });
  document.getElementById('btnQuickHelp').addEventListener('click', () => openCodex('rules'));
  document.getElementById('btnCloseCodex').addEventListener('click', () => {
    sfx.click();
    document.getElementById('codexModal').classList.add('hidden');
  });
  document.getElementById('btnCloseRanks').addEventListener('click', () => {
    sfx.click();
    document.getElementById('ranksModal').classList.add('hidden');
  });

  const togglePerfMode = () => {
    sfx.click();
    applyPerfMode(!perfLiteMode, true);
  };
  document.getElementById('btnPerfToggleLobby')?.addEventListener('click', togglePerfMode);
  document.getElementById('btnPerfToggleGame')?.addEventListener('click', togglePerfMode);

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

let perfLiteMode = false;
function loadSavedPerfLite() {
  try {
    return localStorage.getItem('uno_perf_lite') === '1';
  } catch {
    return false;
  }
}

function applyPerfMode(isLite, announce = false) {
  perfLiteMode = Boolean(isLite);
  try {
    localStorage.setItem('uno_perf_lite', perfLiteMode ? '1' : '0');
  } catch {}

  document.body.classList.toggle('perf-lite', perfLiteMode);
  ambient.setLowPower(perfLiteMode);
  vfx.setLowFx(perfLiteMode);

  const btnLobby = document.getElementById('btnPerfToggleLobby');
  if (btnLobby) {
    btnLobby.classList.toggle('is-lite', perfLiteMode);
    btnLobby.setAttribute('aria-pressed', String(perfLiteMode));
    const iconEl = btnLobby.querySelector('.perf-icon');
    const lblEl = btnLobby.querySelector('.perf-label');
    if (iconEl) iconEl.textContent = perfLiteMode ? '🍃' : '⚡';
    if (lblEl) lblEl.textContent = perfLiteMode ? 'NHẸ' : 'MƯỢT';
  }

  const btnGame = document.getElementById('btnPerfToggleGame');
  if (btnGame) {
    btnGame.classList.toggle('is-lite', perfLiteMode);
    btnGame.setAttribute('aria-pressed', String(perfLiteMode));
    const iconEl = btnGame.querySelector('.perf-icon');
    const lblEl = btnGame.querySelector('.perf-label');
    if (iconEl) iconEl.textContent = perfLiteMode ? '🍃' : '⚡';
    if (lblEl) lblEl.textContent = perfLiteMode ? 'Nhẹ' : 'Mượt';
  }

  if (announce) {
    const ticker = document.getElementById('actionTicker');
    if (ticker) {
      ticker.textContent = perfLiteMode
        ? '🍃 Chế độ NHẸ: Đã tắt thời tiết & tối giản hiệu ứng cho máy yếu!'
        : '⚡ Chế độ MƯỢT: Bật hiệu ứng & thời tiết tối ưu GPU!';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  hydrateIconSlots();
  vfx.init();
  ambient.init();
  applyPerfMode(loadSavedPerfLite(), false);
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
