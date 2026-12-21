// ============================================================================
// UNO!™ NO MERCY PLUS — Main UI Controller & Visual Renderer
// Connects UnoGameEngine, VFXEngine, SoundEngine, Lobby, Codex, and Modals
// ============================================================================

import { CARD_CATALOG, DECK_MODES, CARD_BACKS, cardArtHTML, getCardArtStyle } from './cards-data.js';
import { UnoGameEngine, COLORS, COLOR_NAMES_VI } from './engine.js';
import { vfx } from './vfx.js';
import { sfx } from './audio.js';

const COLOR_HEX = {
  red: '#e52521',
  yellow: '#f7c200',
  blue: '#1677ff',
  green: '#1db942'
};

const COLOR_GLOW = {
  red: 'rgba(255, 59, 48, 0.45)',
  yellow: 'rgba(255, 224, 51, 0.48)',
  blue: 'rgba(22, 119, 255, 0.46)',
  green: 'rgba(34, 209, 80, 0.46)'
};

const MODE_CARDS_META = [
  { id: 'no_mercy_plus', cls: 'mc-plus', mult: 'x20', reward: '+1,200', preview: 'assets/cards/141_Wild_Draw_25_Sudden_Death.webp' },
  { id: 'wild_madness', cls: 'mc-chaos', mult: 'x10', reward: '+800', preview: 'assets/cards/211_Wild_Target_Draw_50.webp' },
  { id: 'scifi_neon', cls: 'mc-scifi', mult: 'x8', reward: '+600', preview: 'assets/cards/94_SciFi_Red_Draw_4.webp' },
  { id: 'no_mercy_classic', cls: 'mc-classic', mult: 'x2', reward: '+300', preview: 'assets/cards/67_Wild_Draw_10.webp' }
];

const ARENAS = ['fiery', 'emerald', 'alpine', 'obsidian'];

// Crisp stylized cartoon SVG portraits (UNO! Mobile character style)
function getAvatarSVG(key) {
  const presets = {
    you: { bg1: '#ff6a00', bg2: '#c80b22', hair: '#1f1629', skin: '#ffd6b0', shirt: '#ffe033', acc: 'headset' },
    xiana: { bg1: '#f472b6', bg2: '#9d174d', hair: '#4a2315', skin: '#ffe0c2', shirt: '#38bdf8', acc: 'glasses' },
    hau: { bg1: '#38bdf8', bg2: '#1d4ed8', hair: '#111827', skin: '#fcd5b5', shirt: '#f43f5e', acc: 'crown' },
    risa: { bg1: '#4ade80', bg2: '#0f766e', hair: '#7c2d12', skin: '#ffdec0', shirt: '#f59e0b', acc: 'star' }
  };
  const p = presets[key] || presets.you;
  return `
    <svg viewBox="0 0 80 80" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg_${key}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p.bg1}"/><stop offset="100%" stop-color="${p.bg2}"/>
        </linearGradient>
      </defs>
      <rect width="80" height="80" fill="url(#bg_${key})"/>
      <circle cx="40" cy="76" r="28" fill="${p.shirt}"/>
      <ellipse cx="40" cy="36" rx="22" ry="24" fill="${p.hair}"/>
      <circle cx="40" cy="40" r="18" fill="${p.skin}"/>
      <path d="M22 36 Q32 20 58 34 Q55 18 40 16 Q24 18 22 36 Z" fill="${p.hair}"/>
      <circle cx="33" cy="40" r="2.8" fill="#111827"/>
      <circle cx="47" cy="40" r="2.8" fill="#111827"/>
      <circle cx="34" cy="39" r="1" fill="#fff"/>
      <circle cx="48" cy="39" r="1" fill="#fff"/>
      <path d="M34 49 Q40 54 46 49" fill="none" stroke="#9a3412" stroke-width="2.4" stroke-linecap="round"/>
      ${p.acc === 'headset' ? `<path d="M18 40 A22 22 0 0 1 62 40" fill="none" stroke="#ff2e4c" stroke-width="4"/><rect x="14" y="34" width="6" height="13" rx="3" fill="#ff2e4c"/><rect x="60" y="34" width="6" height="13" rx="3" fill="#ff2e4c"/>` : ''}
      ${p.acc === 'crown' ? `<polygon points="28,22 33,11 40,18 47,11 52,22" fill="#ffe033" stroke="#92400e" stroke-width="1.5"/>` : ''}
      ${p.acc === 'glasses' ? `<rect x="26" y="35" width="12" height="9" rx="3" fill="none" stroke="#1e293b" stroke-width="2"/><rect x="42" y="35" width="12" height="9" rx="3" fill="none" stroke="#1e293b" stroke-width="2"/><line x1="38" y1="39" x2="42" y2="39" stroke="#1e293b" stroke-width="2"/>` : ''}
      ${p.acc === 'star' ? `<polygon points="62,12 64,18 70,18 65,22 67,28 62,24 57,28 59,22 54,18 60,18" fill="#ffe033"/>` : ''}
    </svg>
  `;
}

// ============================================================================
// APP STATE & PERSISTENT PROFILE (Coins & Trophies)
// ============================================================================
const profile = loadProfile();
function loadProfile() {
  try {
    const raw = JSON.parse(localStorage.getItem('uno_nomercy_profile') || '{}');
    return {
      coins: typeof raw.coins === 'number' ? raw.coins : 2500,
      trophies: typeof raw.trophies === 'number' ? raw.trophies : 0,
      wins: typeof raw.wins === 'number' ? raw.wins : 0
    };
  } catch {
    return { coins: 2500, trophies: 0, wins: 0 };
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

// ============================================================================
// SEAT COORDINATE HELPERS (for flying cards & VFX beams!)
// ============================================================================
function getRectCenter(el) {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function getPlayerSeatCenter(playerIdx) {
  const p = engine.players[playerIdx];
  if (!p) return { x: window.innerWidth / 2, y: window.innerHeight * 0.45 };
  if (p.isHuman) {
    const handEl = document.getElementById('playerHand');
    return getRectCenter(handEl);
  }
  const map = { top: 'seatTop', left: 'seatLeft', right: 'seatRight' };
  const seatEl = document.getElementById(map[p.seat]);
  const avatar = seatEl?.querySelector('.uno-avatar-frame') || seatEl;
  return getRectCenter(avatar);
}

function getDiscardCenter() {
  return getRectCenter(document.getElementById('discardPile'));
}

function getDrawPileCenter() {
  return getRectCenter(document.getElementById('drawPileBtn'));
}

// ============================================================================
// ENGINE INITIALIZATION & BRIDGE HOOKS
// ============================================================================
const engine = new UnoGameEngine({
  onRender: () => renderArena(),

  onTicker: (msg) => {
    const el = document.getElementById('actionTicker');
    if (el) el.textContent = msg;
  },

  onPlayCardFlight: async (playerIdx, card, sourceEl) => {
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
    const fromPt = getDrawPileCenter();
    const toPt = getPlayerSeatCenter(playerIdx);
    vfx.flyDrawBarrage(fromPt, toPt, engine.cardBackImg, count);
  },

  onSpellVFX: (card, info = {}) => {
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
    sfx.shield();
    const pt = getPlayerSeatCenter(playerIdx);
    vfx.spawnOverlayEl('div', 'vfx-shield-dome', { left: `${pt.x}px`, top: `${pt.y}px` }, '', 1100);
    vfx.spawnStamp(pt.x, pt.y, '🛡️ BLOCKED!', '#38bdf8', 'rgba(56,189,248,0.95)');
  },

  onUnoBurst: (name) => {
    vfx.playUnoBurst(name);
  },

  onMercyKO: (playerIdx, name) => {
    vfx.playMercyKO(getPlayerSeatCenter(playerIdx), name);
  },

  onPickColor: (promptText) => showColorPickerModal(promptText, false),

  onPickDualColor: () => showColorPickerModal('Chọn 2 MÀU cùng lúc (Song Màu Âm Dương)!', true),

  onPickTarget: (promptText, candidateIndices) => enterTargetSelectionMode(promptText, candidateIndices),

  onPickDecree: (decrees) => showCustomDecreeModal(decrees),

  onRouletteSpin: (victimName, targetColor, drawnCards, title) =>
    playRouletteModal(victimName, targetColor, drawnCards, title),

  onGameOver: (result) => showGameOverModal(result)
});

// ============================================================================
// LOBBY RENDERING & EVENTS
// ============================================================================
function initLobby() {
  saveProfile();
  // Populate corner floating cards via sprite atlases
  const fcFiles = [
    ['fc1', 'assets/cards/67_Wild_Draw_10.webp'],
    ['fc2', 'assets/cards/141_Wild_Draw_25_Sudden_Death.webp'],
    ['fc3', 'assets/cards/121_Wild_Mirror_Reflect.webp'],
    ['fc4', 'assets/cards/210_Wild_Apocalypse_Shield.webp']
  ];
  fcFiles.forEach(([id, fp]) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = cardArtHTML(fp);
  });

  const modeList = document.getElementById('deckModeList');
  modeList.innerHTML = '';

  MODE_CARDS_META.forEach((meta) => {
    const mode = DECK_MODES[meta.id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mode-card-tile ${meta.cls} ${lobbyConfig.deckMode === meta.id ? 'active' : ''}`;
    btn.dataset.mode = meta.id;
    btn.innerHTML = `
      <span class="mc-badge">${mode.badge}</span>
      <div class="mc-card-preview">${cardArtHTML(meta.preview, mode.name)}</div>
      <div class="mc-mult">${meta.mult}</div>
      <div class="mc-title">${mode.name}</div>
      <div class="mc-desc">${mode.desc}</div>
      <div class="mc-reward-pill">🪙 ${meta.reward}</div>
    `;
    btn.addEventListener('click', () => {
      sfx.click();
      lobbyConfig.deckMode = meta.id;
      modeList.querySelectorAll('.mode-card-tile').forEach((el) => el.classList.toggle('active', el.dataset.mode === meta.id));
    });
    modeList.appendChild(btn);
  });

  // Segmented helpers
  bindSeg('playerCountSeg', '.blue-seg-btn', (val) => { lobbyConfig.playerCount = Number(val); });
  bindSeg('cardBackSeg', '.seg-btn', (val) => { lobbyConfig.cardBack = val; });
  bindSeg('drawRuleSeg', '.seg-btn', (val) => { lobbyConfig.drawRule = val; });
  bindSeg('mercyLimitSeg', '.seg-btn', (val) => { lobbyConfig.mercyLimit = Number(val); });

  // Arena theme swatches
  document.querySelectorAll('#arenaSwatches .swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      sfx.click();
      lobbyConfig.arena = sw.dataset.arena;
      document.body.dataset.arena = lobbyConfig.arena;
      document.querySelectorAll('#arenaSwatches .swatch').forEach((el) => el.classList.toggle('active', el === sw));
    });
  });

  document.getElementById('btnStartGame').addEventListener('click', startNewMatch);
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

// ============================================================================
// MATCH LIFECYCLE & TIMER
// ============================================================================
function startNewMatch() {
  sfx.unoShout();
  document.body.dataset.arena = lobbyConfig.arena;
  document.getElementById('lobbyScreen').classList.remove('active');
  document.getElementById('gameScreen').classList.add('active');
  document.getElementById('gameOverModal').classList.add('hidden');
  const backPath = CARD_BACKS[lobbyConfig.cardBack] || CARD_BACKS.Card_Back_Rainbow;
  document.getElementById('drawPileBackArt').setAttribute('style', getCardArtStyle(backPath));
  document.getElementById('humanAvatarSvg').innerHTML = getAvatarSVG('you');

  lastDiscardCount = 0;
  startMatchTimer();
  engine.startMatch({
    deckMode: lobbyConfig.deckMode,
    playerCount: lobbyConfig.playerCount,
    cardBack: lobbyConfig.cardBack,
    drawRule: lobbyConfig.drawRule,
    mercyLimit: lobbyConfig.mercyLimit
  });
}

function returnToLobby() {
  sfx.click();
  engine.active = false;
  engine.turnToken++;
  stopMatchTimer();
  cancelTargetSelection();
  document.getElementById('gameOverModal').classList.add('hidden');
  document.getElementById('gameScreen').classList.remove('active');
  document.getElementById('lobbyScreen').classList.add('active');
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
// ARENA RENDERER
// ============================================================================
function renderArena() {
  if (!engine.players.length) return;

  // Top HUD rules
  document.getElementById('mercyLimitBadge').textContent = engine.settings.mercyLimit >= 900 ? 'OFF' : String(engine.settings.mercyLimit);
  const rulePill = document.getElementById('activeRulePill');
  if (engine.activeDecreeLabel || engine.nextAttackMultiplier > 1) {
    rulePill.classList.remove('hidden');
    rulePill.textContent = engine.nextAttackMultiplier > 1
      ? '⚡ ĐÒN KẾ TIẾP x2'
      : `📜 ${engine.activeDecreeLabel}`;
  } else {
    rulePill.classList.add('hidden');
  }

  // Orbital Direction Ring & Active Color Spotlight
  const orb = document.getElementById('orbitalRing');
  orb.classList.toggle('cw', engine.direction >= 0);
  orb.classList.toggle('ccw', engine.direction < 0);

  const c1 = COLOR_HEX[engine.activeColor] || '#e52521';
  const c2 = engine.secondaryColor ? COLOR_HEX[engine.secondaryColor] : c1;
  document.documentElement.style.setProperty('--orb-color-1', c1);
  document.documentElement.style.setProperty('--orb-color-2', c2);
  document.documentElement.style.setProperty('--spot-tint', COLOR_GLOW[engine.activeColor] || COLOR_GLOW.red);

  // Active Color Badge
  const colorBadge = document.getElementById('activeColorBadge');
  colorBadge.style.setProperty('--c1', c1);
  colorBadge.style.setProperty('--c2', c2);
  document.getElementById('activeColorLabel').textContent = engine.secondaryColor
    ? `${COLOR_NAMES_VI[engine.activeColor]} / ${COLOR_NAMES_VI[engine.secondaryColor]}`
    : COLOR_NAMES_VI[engine.activeColor];

  // Color Lock Chain Overlay
  document.getElementById('colorLockOverlay').classList.toggle('hidden', engine.colorLockTurns <= 0);

  // Stack Penalty Badge
  const stackBadge = document.getElementById('stackPenaltyBadge');
  if (engine.pendingDraw > 0) {
    stackBadge.classList.remove('hidden');
    document.getElementById('stackPenaltyText').textContent = `+${engine.pendingDraw}`;
  } else {
    stackBadge.classList.add('hidden');
  }

  // Draw Pile Badge + Golden Diamond Pointer Cue
  document.getElementById('deckCountBadge').textContent = String(engine.drawPile.length);
  const human = engine.players[0];
  const isHumanTurn = engine.active && !engine.busy && engine.currentPlayerIndex === 0;
  const playableHuman = isHumanTurn ? engine.getPlayableCards(human) : [];
  const mustDraw = isHumanTurn && playableHuman.length === 0;

  document.getElementById('drawPileBtn').classList.toggle('pulse-draw', mustDraw);
  document.getElementById('drawDiamondCue').classList.toggle('hidden', !mustDraw);
  document.getElementById('drawPromptTag').classList.toggle('hidden', !mustDraw);

  // Take Penalty Button
  const btnPenalty = document.getElementById('btnTakePenalty');
  if (isHumanTurn && engine.pendingDraw > 0) {
    btnPenalty.classList.remove('hidden');
    document.getElementById('btnTakePenaltyText').textContent = `NHẬN +${engine.pendingDraw} LÁ`;
  } else {
    btnPenalty.classList.add('hidden');
  }

  // Discard Pile (show up to last 4 cards for natural messy UNO! stack)
  renderDiscardPile();

  // Opponents
  renderOpponents();

  // Human Profile & Mercy Gauge
  renderHumanProfile(human, isHumanTurn);

  // Human Curved Hand Fan
  renderHumanHand(human, isHumanTurn);

  // UNO! Shout & Catch Buttons
  const unoBtn = document.getElementById('btnUnoShout');
  const canShout = engine.active && !human.eliminated && human.hand.length <= 2 && !human.calledUno;
  unoBtn.classList.toggle('ready', canShout);
  unoBtn.classList.toggle('called', human.calledUno && human.hand.length <= 2);

  const catchBtn = document.getElementById('btnCatchUno');
  catchBtn.classList.toggle('hidden', engine.catchableBotIndex === null);
}

function renderDiscardPile() {
  const container = document.getElementById('discardPile');
  const slice = engine.discardPile.slice(-4);
  const shouldSlam = engine.discardPile.length > lastDiscardCount;
  lastDiscardCount = engine.discardPile.length;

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

function renderOpponents() {
  const seatIds = { top: 'seatTop', left: 'seatLeft', right: 'seatRight' };
  Object.values(seatIds).forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = '';
      el.className = `opponent-seat seat-${id.replace('seat', '').toLowerCase()}`;
    }
  });

  const mercyMax = engine.settings.mercyLimit >= 900 ? 25 : engine.settings.mercyLimit;

  engine.players.slice(1).forEach((bot) => {
    const seatEl = document.getElementById(seatIds[bot.seat]);
    if (!seatEl) return;

    const isActive = engine.active && engine.currentPlayerIndex === bot.index && !bot.eliminated;
    const isTargetable = validTargetSet.has(bot.index);

    seatEl.classList.toggle('is-active', isActive);
    seatEl.classList.toggle('is-eliminated', bot.eliminated);
    seatEl.classList.toggle('is-frozen', bot.frozenTurns > 0);
    seatEl.classList.toggle('is-targetable', isTargetable);

    const pct = Math.min(100, Math.round((bot.hand.length / mercyMax) * 100));
    const fillCls = pct >= 80 ? 'danger' : pct >= 56 ? 'warn' : '';

    // Status tags
    const tags = [];
    if (bot.eliminated) tags.push('<span class="status-chip chip-ko">KO</span>');
    if (bot.hand.length === 1 && !bot.eliminated) tags.push('<span class="status-chip chip-uno">UNO!</span>');
    if (bot.shield > 0 || bot.apocalypseShield > 0) tags.push('<span class="status-chip chip-shield">🛡️</span>');
    if (bot.frozenTurns > 0) tags.push(`<span class="status-chip chip-freeze">❄️${bot.frozenTurns}</span>`);
    if (bot.mercyImmunity > 0) tags.push('<span class="status-chip chip-immune">😇</span>');
    if (bot.faceUpTurns > 0) tags.push('<span class="status-chip chip-peek">👁️</span>');

    // Card fan preview (max 10 visible mini cards; face-up if peeked!)
    const showFaceUp = bot.faceUpTurns > 0;
    const displayCards = bot.hand.slice(0, showFaceUp ? 8 : 10);
    const fanHtml = displayCards.map((c) => `
      <div class="opp-mini-card ${showFaceUp ? 'face-up' : ''}">
        ${cardArtHTML(showFaceUp ? c.file : engine.cardBackImg)}
      </div>
    `).join('');

    const box = document.createElement('div');
    box.className = 'opp-card-box';
    box.innerHTML = `
      <div class="uno-avatar-frame">
        <div class="avatar-svg">${getAvatarSVG(bot.avatar)}</div>
        <span class="vip-ribbon">${bot.vip}</span>
        <span class="opp-medal-badge">${bot.eliminated ? '💀' : bot.hand.length}</span>
      </div>
      <div class="opp-name-pill">
        <span>${bot.name}</span>
        <span class="status-tags">${tags.join('')}</span>
      </div>
      <div class="mercy-bar-wrap">
        <div class="mercy-bar-track"><div class="mercy-bar-fill ${fillCls}" style="width:${pct}%"></div></div>
        <span class="mercy-count">${bot.hand.length}/${mercyMax}</span>
      </div>
    `;

    if (isTargetable) {
      box.addEventListener('click', () => resolveTargetPick(bot.index));
    }

    const fan = document.createElement('div');
    fan.className = 'opp-fan';
    fan.innerHTML = fanHtml;

    seatEl.appendChild(box);
    if (!bot.eliminated) seatEl.appendChild(fan);
  });
}

function renderHumanProfile(human, isHumanTurn) {
  const mercyMax = engine.settings.mercyLimit >= 900 ? 25 : engine.settings.mercyLimit;
  const pct = Math.min(100, Math.round((human.hand.length / mercyMax) * 100));
  const fillEl = document.getElementById('humanMercyFill');
  fillEl.style.width = `${pct}%`;
  fillEl.className = `mercy-bar-fill ${pct >= 80 ? 'danger' : pct >= 56 ? 'warn' : ''}`;
  document.getElementById('humanCardCount').textContent = `${human.hand.length}/${mercyMax}`;

  const ring = document.getElementById('humanAvatarRing');
  ring.classList.toggle('active-turn', isHumanTurn);

  // Targetable self (for Target Discard 5 / Swap With Last)
  const humanProfile = document.getElementById('humanProfile');
  const canTargetSelf = validTargetSet.has(0);
  humanProfile.style.cursor = canTargetSelf ? 'pointer' : 'default';
  ring.style.borderColor = canTargetSelf ? '#22d150' : '';
  humanProfile.onclick = canTargetSelf ? () => resolveTargetPick(0) : null;

  const tags = [];
  if (human.shield > 0 || human.apocalypseShield > 0) tags.push('<span class="status-chip chip-shield">🛡️</span>');
  if (human.frozenTurns > 0) tags.push(`<span class="status-chip chip-freeze">❄️${human.frozenTurns}</span>`);
  if (human.mercyImmunity > 0) tags.push('<span class="status-chip chip-immune">😇</span>');
  if (human.reflectReady) tags.push('<span class="status-chip chip-shield">🪞</span>');
  document.getElementById('humanStatusTags').innerHTML = tags.join('');
}

function renderHumanHand(human, isHumanTurn) {
  const handEl = document.getElementById('playerHand');
  handEl.innerHTML = '';

  const total = human.hand.length;
  // Adaptive overlap so even 20+ cards stay cleanly clickable in the curved fan!
  const overlapPx = total <= 7 ? -20 : total <= 12 ? -34 : total <= 18 ? -46 : -56;
  const maxAngle = Math.min(20, total * 1.9);

  human.hand.forEach((card, i) => {
    const playable = isHumanTurn && engine.canPlayCard(card, human);
    const ratio = total > 1 ? (i / (total - 1)) * 2 - 1 : 0; // -1..+1
    const rot = (ratio * maxAngle).toFixed(1);
    const arcY = Math.round(ratio * ratio * Math.min(22, total * 1.5));

    const el = document.createElement('div');
    el.className = `hand-card ${isHumanTurn ? (playable ? 'playable' : 'unplayable') : ''}`;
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
        engine.humanPlayCard(card.uid, el);
      } else if (isHumanTurn) {
        sfx.skip();
      }
    });

    handEl.appendChild(el);
  });
}

// ============================================================================
// INTERACTIVE MODALS (Color Wheel, Dual Color, Target Pick, Decree, Roulette)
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

    titleEl.textContent = isDual ? '☯️ CHỌN 2 MÀU SONG HÀNH' : 'CHỌN MÀU CHỦ ĐẠO';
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
  document.getElementById('rouletteTitle').textContent = `🎡 ${title.toUpperCase()}`;
  document.getElementById('rouletteSubtitle').textContent = `${victimName} quay vòng định mệnh...`;
  reveal.innerHTML = '';

  // Reset wheel rotation
  wheel.style.transition = 'none';
  wheel.style.transform = 'rotate(0deg)';
  modal.classList.remove('hidden');
  void wheel.offsetWidth;

  // Target angle landing under top pointer (red 0-90, yellow 90-180, green 180-270, blue 270-360)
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
// SUPER WIN / BIG WIN GAME OVER MODAL (Exact Video Frames 8-10!)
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
      titleEl.textContent = 'YOU WIN!';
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
        <span>${s.isWinner ? '🏆' : s.eliminated ? '💀' : '🎴'} ${s.name}</span>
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
// LEADERBOARD MODAL (Video Frames 11-12)
// ============================================================================
function openRanksModal() {
  sfx.click();
  const list = document.getElementById('ranksList');
  const entries = [
    { name: 'Xiana', lv: 'Lv.12', coins: 44443, isYou: false },
    { name: 'Hậu', lv: 'Lv.15', coins: 39839, isYou: false },
    { name: 'RiSa', lv: 'Lv.9', coins: 18520, isYou: false },
    { name: 'Bạn (YOU)', lv: `🏆 ${profile.trophies} Cúp`, coins: profile.coins, isYou: true }
  ].sort((a, b) => b.coins - a.coins);

  list.innerHTML = entries.map((e, idx) => `
    <div class="rank-row ${e.isYou ? 'is-you' : ''}">
      <div class="rank-left">
        <span class="rank-medal">${idx + 1}</span>
        <div>
          <div>${e.name}</div>
          <small style="opacity:0.75">${e.lv}</small>
        </div>
      </div>
      <div class="rank-coins">🪙 ${e.coins.toLocaleString('en-US')}</div>
    </div>
  `).join('');

  document.getElementById('ranksModal').classList.remove('hidden');
}

// ============================================================================
// 238-CARD CODEX & INTERACTIVE SPELL MOTION TESTER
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
      <button type="button" class="btn-test-vfx">⚡ Test Hiệu Ứng</button>
    `;
    div.querySelector('.btn-test-vfx').addEventListener('click', () => {
      // Trigger live spell motion VFX right over the viewport!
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
// WIRE ALL BUTTONS & BOOTSTRAP
// ============================================================================
function wireGlobalControls() {
  document.getElementById('drawPileBtn').addEventListener('click', () => engine.humanDrawClick());
  document.getElementById('btnTakePenalty').addEventListener('click', () => engine.humanAcceptPenalty());
  document.getElementById('btnSortHand').addEventListener('click', () => engine.sortHumanHand());
  document.getElementById('btnUnoShout').addEventListener('click', () => engine.humanCallUno());
  document.getElementById('btnCatchUno').addEventListener('click', () => engine.humanCatchBotUno());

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
  });

  document.getElementById('btnBackLobby').addEventListener('click', returnToLobby);
  document.getElementById('btnReturnLobby').addEventListener('click', returnToLobby);
  document.getElementById('btnPlayAgain').addEventListener('click', startNewMatch);

  // Quick Emote Drawer (Frame 3 & 7 golden ">" tab!)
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

  // Codex Tabs & Search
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

// Boot
document.addEventListener('DOMContentLoaded', () => {
  vfx.init();
  initLobby();
  wireGlobalControls();
});
