// ============================================================================
// UNO!™ NO MERCY PLUS — Complete Game Rules Engine & Smart AI
// Implements all 238 cards, Mercy 25-card KO, Progressive Stacking,
// 0-Rotate, 7-Swap, Shields, Reflects, Freeze, Color Lock, Dual Color, & AI
// ============================================================================

import { buildDeck, CARD_BACKS, DARE_PROMPTS, DARK_COLORS, LIGHT_COLORS } from './cards-data.js';
import { sfx } from './audio.js';

export const COLORS = ['red', 'yellow', 'blue', 'green'];
export const ALL_COLORS = [...LIGHT_COLORS, ...DARK_COLORS];
export const COLOR_NAMES_VI = {
  red: 'ĐỎ',
  yellow: 'VÀNG',
  blue: 'XANH DƯƠNG',
  green: 'XANH LÁ',
  pink: 'HỒNG NEON',
  teal: 'NGỌC LAM',
  orange: 'CAM RỰC',
  purple: 'TÍM HUYỀN'
};

export const BOT_PROFILES = [
  { id: 'bot_1', name: 'Xiana', vip: 'VIP 3', avatar: 'xiana', style: 'aggressive' },
  { id: 'bot_2', name: 'Hậu', vip: 'VIP 5', avatar: 'hau', style: 'tactical' },
  { id: 'bot_3', name: 'RiSa', vip: 'VIP 6', avatar: 'risa', style: 'chaotic' },
  { id: 'bot_4', name: 'Kaito', vip: 'VIP 7', avatar: 'kaito', style: 'aggressive' },
  { id: 'bot_5', name: 'Mina', vip: 'VIP 4', avatar: 'mina', style: 'tactical' },
  { id: 'bot_6', name: 'Bảo', vip: 'VIP 8', avatar: 'bao', style: 'chaotic' },
  { id: 'bot_7', name: 'Linh', vip: 'VIP 9', avatar: 'linh', style: 'aggressive' },
  { id: 'bot_8', name: 'Sora', vip: 'VIP 6', avatar: 'kaito', style: 'tactical' },
  { id: 'bot_9', name: 'Vy', vip: 'VIP 5', avatar: 'mina', style: 'chaotic' },
  { id: 'bot_10', name: 'Long', vip: 'VIP 7', avatar: 'bao', style: 'aggressive' },
  { id: 'bot_11', name: 'An', vip: 'VIP 4', avatar: 'linh', style: 'tactical' }
];

export const SEAT_LAYOUTS = {
  2: ['bottom', 'top'],
  3: ['bottom', 'left', 'right'],
  4: ['bottom', 'left', 'top', 'right'],
  5: ['bottom', 'left', 'top-left', 'top-right', 'right'],
  6: ['bottom', 'left', 'top-left', 'top', 'top-right', 'right'],
  7: ['bottom', 'left-low', 'left-high', 'top-left', 'top-right', 'right-high', 'right-low'],
  8: ['bottom', 'left-low', 'left-high', 'top-left', 'top', 'top-right', 'right-high', 'right-low'],
  9: ['bottom', 'left-low', 'left-mid', 'left-high', 'top-left', 'top-right', 'right-high', 'right-mid', 'right-low'],
  10: ['bottom', 'left-low', 'left-mid', 'left-high', 'top-left', 'top', 'top-right', 'right-high', 'right-mid', 'right-low'],
  11: ['bottom', 'left-low', 'left-mid', 'left-high', 'top-far-left', 'top-left', 'top-right', 'top-far-right', 'right-high', 'right-mid', 'right-low'],
  12: ['bottom', 'left-low', 'left-mid', 'left-high', 'top-far-left', 'top-left', 'top', 'top-right', 'top-far-right', 'right-high', 'right-mid', 'right-low']
};

export const CUSTOM_DECREES = [
  {
    id: 'storm_3',
    title: 'Bão Phép Toàn Bàn (+3)',
    desc: 'Tất cả đối thủ lập tức bị ép rút thêm +3 lá bài!'
  },
  {
    id: 'mercy_20',
    title: 'Siết Chặt Mercy KO (20 Lá)',
    desc: 'Hạ giới hạn loại No Mercy toàn bàn xuống còn 20 lá!'
  },
  {
    id: 'golden_aegis',
    title: 'Khiên Vàng & Lượt Thêm',
    desc: 'Bạn nhận ngay 1 Khiên Chặn Đòn và thêm 1 lượt đánh!'
  },
  {
    id: 'mega_cleanse',
    title: 'Đại Thanh Tẩy (-4 Lá)',
    desc: 'Lập tức xả bỏ tối đa 4 lá bài khỏi tay bạn!'
  }
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export class UnoGameEngine {
  constructor(hooks) {
    this.hooks = hooks; // UI + VFX bridge callbacks
    this.resetState();
  }

  resetState() {
    this.active = false;
    this.busy = false;
    this.settings = {
      deckMode: 'no_mercy_plus',
      playerCount: 4,
      cardBack: 'Card_Back_Rainbow',
      drawRule: 'until_playable',
      mercyLimit: 25,
      startCards: 7,
      stackMode: 'standard',   // 'standard' | 'any' | 'off'
      enableZeroSeven: true,
      spellPowerMult: 1,
      arena: 'fiery'
    };
    this.players = [];
    this.drawPile = [];
    this.discardPile = [];
    this.currentPlayerIndex = 0;
    this.direction = 1; // 1 = CW, -1 = CCW
    this.activeColor = 'red';
    this.secondaryColor = null;
    this.colorLockTurns = 0;
    this.pendingDraw = 0;
    this.lastStackValue = 0;
    this.lastAttackerIndex = null;
    this.lastPlayedEffectCard = null;
    this.lastPlayedSpellCard = null;
    this.nextAttackMultiplier = 1;
    this.activeDecreeLabel = null;
    this.catchableBotIndex = null;
    this.winnerIndex = null;
    this.winReason = '';
    this.turnToken = 0;
    this.matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.stateSeq = 0;

    // Multi-mode extension state (UNO Flip, Party, Triple Play, Attack, DOS)
    this.flipSide = 'light'; // 'light' | 'dark'
    this.drawnTogetherPair = null; // [seatA, seatB]
    this.drawnTogetherTurns = 0;
    this.triplePiles = []; // [{ topCard, color, load, limit, led }]
    this.activeTriplePileIdx = 0;
    this.dosCenterRow = []; // [card, card, ...]
    this.lastLauncherShot = 0;
  }

  getModeFlags() {
    const m = this.settings.deckMode;
    return {
      isClassic: m === 'uno_classic',
      isFlip: m === 'uno_flip',
      isAllWild: m === 'uno_all_wild',
      isFlex: m === 'uno_flex',
      isTeams: m === 'uno_teams',
      isParty: m === 'uno_party',
      isDare: m === 'uno_dare',
      isAttack: m === 'uno_attack',
      isTriplePlay: m === 'uno_triple_play',
      isDos: m === 'dos_classic'
    };
  }

  getActivePalette() {
    return this.flipSide === 'dark' ? DARK_COLORS : LIGHT_COLORS;
  }

  get cardBackImg() {
    if (this.settings.deckMode === 'uno_flip' && this.flipSide === 'dark') {
      return CARD_BACKS.Card_Back_Flip_Dark;
    }
    if (this.settings.deckMode === 'dos_classic') {
      return CARD_BACKS.Card_Back_DOS;
    }
    return CARD_BACKS[this.settings.cardBack] || CARD_BACKS.Card_Back_Rainbow;
  }

  get topCard() {
    if (this.settings.deckMode === 'uno_triple_play' && this.triplePiles.length) {
      return this.triplePiles[this.activeTriplePileIdx]?.topCard || this.discardPile[this.discardPile.length - 1] || null;
    }
    return this.discardPile[this.discardPile.length - 1] || null;
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  getActivePlayers() {
    return this.players.filter((p) => !p.eliminated && !p.teamFinished);
  }

  applyFlipCardFace(card, toSide) {
    if (!card || !card.lightFace || !card.darkFace) return card;
    const face = toSide === 'dark' ? card.darkFace : card.lightFace;
    Object.assign(card, face, {
      uid: card.uid,
      rot: card.rot ?? 0,
      lightFace: card.lightFace,
      darkFace: card.darkFace
    });
    return card;
  }

  getCopySourceCard() {
    if (this.lastPlayedEffectCard && this.lastPlayedEffectCard.effect !== 'number' && this.lastPlayedEffectCard.effect !== 'copy_last') {
      return this.lastPlayedEffectCard;
    }
    if (this.lastPlayedSpellCard && this.lastPlayedSpellCard.effect !== 'number' && this.lastPlayedSpellCard.effect !== 'copy_last') {
      return this.lastPlayedSpellCard;
    }
    return null;
  }

  canCopyDuringStack() {
    const src = this.getCopySourceCard();
    if (!src) return false;
    if (src.isDefense) return true;
    if (this.settings.stackMode === 'off') return false;
    if (this.settings.stackMode === 'any' && src.stackValue > 0) return true;
    return src.stackValue > 0 && src.stackValue >= this.lastStackValue;
  }

  // DOS matching helpers
  getDosCardValue(card) {
    if (!card) return null;
    if (card.dosValue === 'any' || card.value === '#') return 'any';
    const n = Number(card.dosValue ?? card.value);
    return Number.isFinite(n) ? n : null;
  }

  canDosCardsMatchCenter(cards, centerCard) {
    if (!Array.isArray(cards) || cards.length === 0 || cards.length > 2 || !centerCard) return { ok: false, colorBonus: 0 };
    const targetVal = this.getDosCardValue(centerCard);
    const centerColor = centerCard.color;
    const colorMatches = (c) => centerColor === 'wild' || c.color === 'wild' || c.color === centerColor;

    if (cards.length === 1) {
      const v = this.getDosCardValue(cards[0]);
      const numOk = targetVal === 'any' || v === 'any' || v === targetVal;
      if (!numOk) return { ok: false, colorBonus: 0 };
      return { ok: true, colorBonus: colorMatches(cards[0]) ? 1 : 0 };
    }

    // Double Match (2 cards summing to center card number!)
    const v1 = this.getDosCardValue(cards[0]);
    const v2 = this.getDosCardValue(cards[1]);
    let sumOk = false;
    if (targetVal === 'any') {
      // Center is '#' (can represent any number 2..10!)
      const minSum = (v1 === 'any' ? 1 : v1) + (v2 === 'any' ? 1 : v2);
      sumOk = minSum <= 10;
    } else if (v1 === 'any' && v2 === 'any') {
      sumOk = targetVal >= 2;
    } else if (v1 === 'any') {
      sumOk = v2 < targetVal && targetVal - v2 >= 1 && targetVal - v2 <= 10;
    } else if (v2 === 'any') {
      sumOk = v1 < targetVal && targetVal - v1 >= 1 && targetVal - v1 <= 10;
    } else {
      sumOk = v1 + v2 === targetVal;
    }
    if (!sumOk) return { ok: false, colorBonus: 0 };
    const bothColor = colorMatches(cards[0]) && colorMatches(cards[1]);
    return { ok: true, colorBonus: bothColor ? 2 : 0 };
  }

  findAllDosMoves(hand) {
    const moves = [];
    this.dosCenterRow.forEach((centerCard, centerIdx) => {
      for (let i = 0; i < hand.length; i++) {
        const s = this.canDosCardsMatchCenter([hand[i]], centerCard);
        if (s.ok) moves.push({ cardUids: [hand[i].uid], centerIdx, colorBonus: s.colorBonus, count: 1 });
        for (let j = i + 1; j < hand.length; j++) {
          const d = this.canDosCardsMatchCenter([hand[i], hand[j]], centerCard);
          if (d.ok) moves.push({ cardUids: [hand[i].uid, hand[j].uid], centerIdx, colorBonus: d.colorBonus, count: 2 });
        }
      }
    });
    return moves;
  }

  canPlayOnTriplePile(card, pile) {
    if (!card || !pile || !pile.topCard) return false;
    if (card.color === 'wild') return true;
    if (card.color === pile.color) return true;
    if (card.value === pile.topCard.value) return true;
    return false;
  }

  exportSnapshot() {
    return {
      matchId: this.matchId,
      stateSeq: ++this.stateSeq,
      active: this.active,
      busy: this.busy,
      settings: this.settings,
      modeFlags: this.getModeFlags(),
      flipSide: this.flipSide,
      activePalette: this.getActivePalette(),
      drawnTogetherPair: this.drawnTogetherPair,
      drawnTogetherTurns: this.drawnTogetherTurns,
      triplePiles: this.triplePiles,
      activeTriplePileIdx: this.activeTriplePileIdx,
      dosCenterRow: this.dosCenterRow,
      lastLauncherShot: this.lastLauncherShot,
      currentPlayerIndex: this.currentPlayerIndex,
      direction: this.direction,
      activeColor: this.activeColor,
      secondaryColor: this.secondaryColor,
      colorLockTurns: this.colorLockTurns,
      pendingDraw: this.pendingDraw,
      lastStackValue: this.lastStackValue,
      canCopyStack: this.canCopyDuringStack(),
      nextAttackMultiplier: this.nextAttackMultiplier,
      activeDecreeLabel: this.activeDecreeLabel,
      catchableBotIndex: this.catchableBotIndex,
      deckCount: this.drawPile.length,
      discardSlice: this.discardPile.slice(-4),
      players: this.players.map((p) => ({
        index: p.index,
        id: p.id,
        clientId: p.clientId || null,
        name: p.name,
        isHuman: p.isHuman,
        isRemote: !!p.isRemote,
        seat: p.seat,
        vip: p.vip,
        avatar: p.avatar,
        hand: p.hand,
        eliminated: p.eliminated,
        teamId: p.teamId ?? null,
        teamFinished: !!p.teamFinished,
        powerGreen: p.powerGreen !== false,
        shield: p.shield,
        apocalypseShield: p.apocalypseShield,
        reflectReady: p.reflectReady,
        mercyImmunity: p.mercyImmunity,
        frozenTurns: p.frozenTurns,
        extraTurns: p.extraTurns,
        faceUpTurns: p.faceUpTurns,
        calledUno: p.calledUno
      }))
    };
  }

  // =========================================================================
  // MATCH START (Supports Quick Match, Creative Room, and all 14 UNO/DOS Modes!)
  // =========================================================================
  async startMatch(config = {}) {
    this.resetState();
    const { roster, ...restCfg } = config;
    this.settings = { ...this.settings, ...restCfg };
    this.active = true;
    this.busy = true;
    const token = ++this.turnToken;
    const flags = this.getModeFlags();
    const maxCap = flags.isParty ? 12 : 8;

    if (Array.isArray(roster) && roster.length >= 2) {
      const trimmed = roster.slice(0, maxCap);
      const seats = SEAT_LAYOUTS[trimmed.length] || SEAT_LAYOUTS[Math.min(trimmed.length, 12)] || SEAT_LAYOUTS[8];
      this.settings.playerCount = trimmed.length;
      this.players = trimmed.map((entry, idx) => ({
        index: idx,
        id: entry.clientId || `seat_${idx}`,
        clientId: entry.clientId || null,
        name: entry.name || (idx === 0 ? 'Bạn' : `Bot ${idx}`),
        isHuman: entry.type === 'human',
        isRemote: entry.type === 'human' && idx !== 0,
        seat: seats[idx],
        vip: entry.vip || (idx === 0 ? 'HOST' : entry.type === 'human' ? `P${idx + 1}` : 'BOT'),
        avatar: entry.avatar || (idx === 0 ? 'you' : BOT_PROFILES[(idx - 1) % BOT_PROFILES.length].avatar),
        style: entry.style || 'tactical',
        hand: [],
        eliminated: false,
        teamId: flags.isTeams ? (idx % 2) : null,
        teamFinished: false,
        powerGreen: true,
        shield: 0,
        apocalypseShield: 0,
        reflectReady: false,
        mercyImmunity: 0,
        frozenTurns: 0,
        extraTurns: 0,
        faceUpTurns: 0,
        calledUno: false
      }));
    } else {
      let count = Math.max(2, Math.min(maxCap, Number(this.settings.playerCount) || 4));
      if (flags.isTeams && count % 2 !== 0) count = Math.min(8, count + 1);
      if (flags.isTeams && count < 4) count = 4;
      this.settings.playerCount = count;
      const seats = SEAT_LAYOUTS[count] || SEAT_LAYOUTS[8];
      this.players = [
        {
          index: 0,
          id: 'human',
          clientId: 'local_host',
          name: 'Bạn',
          isHuman: true,
          isRemote: false,
          seat: seats[0],
          vip: 'YOU',
          avatar: 'you',
          hand: [],
          eliminated: false,
          teamId: flags.isTeams ? 0 : null,
          teamFinished: false,
          powerGreen: true,
          shield: 0,
          apocalypseShield: 0,
          reflectReady: false,
          mercyImmunity: 0,
          frozenTurns: 0,
          extraTurns: 0,
          faceUpTurns: 0,
          calledUno: false
        }
      ];

      for (let i = 1; i < count; i++) {
        const bot = BOT_PROFILES[(i - 1) % BOT_PROFILES.length];
        this.players.push({
          index: i,
          id: bot.id,
          clientId: null,
          name: bot.name,
          isHuman: false,
          isRemote: false,
          seat: seats[i],
          vip: bot.vip,
          avatar: bot.avatar,
          style: bot.style,
          hand: [],
          eliminated: false,
          teamId: flags.isTeams ? (i % 2) : null,
          teamFinished: false,
          powerGreen: true,
          shield: 0,
          apocalypseShield: 0,
          reflectReady: false,
          mercyImmunity: 0,
          frozenTurns: 0,
          extraTurns: 0,
          faceUpTurns: 0,
          calledUno: false
        });
      }
    }

    // Build & shuffle deck (auto-scale shoe for large tables!)
    const deckCopies = flags.isParty
      ? (this.players.length >= 10 ? 2 : 1)
      : (this.players.length >= 6 || (this.players.length >= 5 && this.settings.deckMode === 'no_mercy_classic') ? 2 : 1);
    this.drawPile = buildDeck(this.settings.deckMode, deckCopies);

    // Initialize center piles per mode!
    if (flags.isDos) {
      this.dosCenterRow = [];
      for (let k = 0; k < 2; k++) {
        let idx = this.drawPile.findIndex((c) => c.category === 'number');
        if (idx < 0) idx = 0;
        const [c] = this.drawPile.splice(idx, 1);
        this.dosCenterRow.push(c);
      }
      this.discardPile = [this.dosCenterRow[0]];
      this.activeColor = this.dosCenterRow[0]?.color === 'wild' ? 'red' : (this.dosCenterRow[0]?.color || 'red');
    } else if (flags.isTriplePlay) {
      this.triplePiles = [];
      for (let k = 0; k < 3; k++) {
        let idx = this.drawPile.findIndex((c) => c.category === 'number');
        if (idx < 0) idx = 0;
        const [c] = this.drawPile.splice(idx, 1);
        c.rot = Math.round(Math.random() * 14 - 7);
        this.triplePiles.push({
          topCard: c,
          color: c.color === 'wild' ? LIGHT_COLORS[k % 4] : c.color,
          load: 0,
          limit: 4 + Math.floor(Math.random() * 3), // 4..6 cards before LED red overload!
          led: 'green'
        });
      }
      this.activeTriplePileIdx = 0;
      this.discardPile = [this.triplePiles[0].topCard];
      this.activeColor = this.triplePiles[0].color;
    } else {
      // Pick a clean opening card
      let starterIdx = this.drawPile.findIndex((c) => c.category === 'number' && c.value !== '0' && c.value !== '7');
      if (starterIdx < 0) starterIdx = 0;
      const [starter] = this.drawPile.splice(starterIdx, 1);
      starter.rot = Math.round(Math.random() * 14 - 7);
      this.discardPile = [starter];
      const pal = this.getActivePalette();
      this.activeColor = starter.color === 'wild' ? pal[Math.floor(Math.random() * pal.length)] : starter.color;
    }

    // Deal startCards (default 7)
    const startCards = Math.max(3, Math.min(12, Number(this.settings.startCards) || 7));
    for (let r = 0; r < startCards; r++) {
      for (const p of this.players) {
        p.hand.push(this.pullFromDeck());
      }
    }

    this.currentPlayerIndex = 0;
    this.hooks.onRender();
    const modeIntro = flags.isDos
      ? `DOS! Ghép 1 lá khớp số hoặc 2 lá CỘNG TỔNG bằng bài giữa bàn! Lượt của ${this.players[0].name}!`
      : flags.isFlip
      ? `UNO FLIP! Đang ở MẶT SÁNG — đánh lá FLIP để lật cả bàn sang MẶT TỐI!`
      : flags.isAllWild
      ? `UNO ALL WILD! Mọi lá đều là Wild — tung chiến thuật ngay!`
      : flags.isFlex
      ? `UNO FLEX! Power Card đang XANH ✓ — bật FLEX ⚡ để kích hoạt hiệu ứng ẩn!`
      : flags.isTeams
      ? `UNO TEAMS (2v2)! Phối hợp đồng đội — thắng khi CẢ ĐỘI hết bài!`
      : flags.isParty
      ? `UNO PARTY! (${this.players.length} người) — cẩn thận Point Taken & Drawn Together!`
      : flags.isDare
      ? `UNO DARE! Gặp lá Dare thì chấp nhận Thử Thách hoặc rút phạt!`
      : flags.isAttack
      ? `UNO ATTACK! Không có bài thì bấm Máy Bắn Bài Đỏ thử vận may!`
      : flags.isTriplePlay
      ? `UNO TRIPLE PLAY! Chọn 1 trong 3 chồng LED Xanh/Vàng — tránh làm NỔ đèn Đỏ!`
      : `Trận đấu ${this.players.length} người bắt đầu! Lượt của ${this.players[0].name}!`;
    this.hooks.onTicker(modeIntro);

    const dealStagger = this.players.length >= 6 ? 60 : 105;
    this.players.forEach((p, idx) => {
      setTimeout(() => {
        this.hooks.onDrawFlight(p.index, Math.min(startCards, 4));
      }, idx * dealStagger);
    });

    await sleep(550);
    if (token !== this.turnToken || !this.active) return;
    this.busy = false;
    this.hooks.onRender();
  }

  pullFromDeck() {
    if (this.drawPile.length === 0) {
      this.reshuffleDiscardIntoDeck();
    }
    if (this.drawPile.length === 0) {
      this.drawPile = buildDeck(this.settings.deckMode);
      if (this.settings.deckMode === 'uno_flip' && this.flipSide === 'dark') {
        this.drawPile.forEach((c) => this.applyFlipCardFace(c, 'dark'));
      }
    }
    const drawn = this.drawPile.pop();
    if (this.settings.deckMode === 'uno_flip' && drawn) {
      this.applyFlipCardFace(drawn, this.flipSide);
    }
    return drawn;
  }

  reshuffleDiscardIntoDeck() {
    if (this.discardPile.length <= 1) return;
    const top = this.discardPile.pop();
    const pool = this.discardPile;
    this.discardPile = [top];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.drawPile.unshift(...pool);
  }

  // =========================================================================
  // PLAYABILITY CHECK (Unified across all 14 UNO & DOS modes!)
  // =========================================================================
  canPlayCard(card, player, opts = {}) {
    if (!this.active || !card || !player || player.eliminated || player.teamFinished) return false;
    const flags = this.getModeFlags();

    // DOS mode: card is playable if it participates in ANY valid single or 2-card sum match!
    if (flags.isDos) {
      for (const centerCard of this.dosCenterRow) {
        if (this.canDosCardsMatchCenter([card], centerCard).ok) return true;
        for (const other of player.hand) {
          if (other.uid !== card.uid && this.canDosCardsMatchCenter([card, other], centerCard).ok) return true;
        }
      }
      return false;
    }

    if (this.pendingDraw > 0) {
      if (card.isDefense) return true;
      if (card.effect === 'copy_last' && this.canCopyDuringStack()) return true;
      if (this.settings.stackMode === 'off') return false;
      if (this.settings.stackMode === 'any' && card.stackValue > 0) return true;
      if (card.stackValue > 0 && card.stackValue >= this.lastStackValue) return true;
      return false;
    }

    // UNO All Wild!: EVERY card is playable!
    if (flags.isAllWild) return true;

    // UNO Triple Play: match ANY of the 3 piles (or the requested pileIdx)
    if (flags.isTriplePlay && this.triplePiles.length) {
      if (typeof opts.pileIdx === 'number' && this.triplePiles[opts.pileIdx]) {
        return this.canPlayOnTriplePile(card, this.triplePiles[opts.pileIdx]);
      }
      return this.triplePiles.some((pile) => this.canPlayOnTriplePile(card, pile));
    }

    if (card.color === 'wild') return true;
    if (card.color === this.activeColor) return true;
    if (this.secondaryColor && card.color === this.secondaryColor) return true;
    // UNO Flex!: dual-color secondary match allowed when Power Card is Green ✓!
    if (flags.isFlex && card.dualColor && player.powerGreen && (card.dualColor === this.activeColor || (this.secondaryColor && card.dualColor === this.secondaryColor))) {
      return true;
    }
    const top = this.topCard;
    if (top && card.value === top.value) return true;
    return false;
  }

  getPlayableCards(player) {
    return player.hand.filter((c) => this.canPlayCard(c, player));
  }

  // =========================================================================
  // HUMAN ACTIONS (Local Host, Remote Guests, DOS Match, Attack Launcher!)
  // =========================================================================
  async humanPlayCard(cardUid, sourceElement = null, seatIdx = 0, opts = {}) {
    if (!this.active || this.busy || this.currentPlayerIndex !== seatIdx) return;
    const human = this.players[seatIdx];
    if (!human || !human.isHuman) return;
    const idx = human.hand.findIndex((c) => c.uid === cardUid);
    if (idx < 0) return;
    const card = human.hand[idx];
    if (!this.canPlayCard(card, human, opts)) {
      if (seatIdx === 0) sfx.skip();
      return;
    }
    await this.executePlayCard(seatIdx, idx, sourceElement, opts);
  }

  async humanPlayDosMatch(cardUids, centerIdx = 0, seatIdx = 0) {
    if (!this.active || this.busy || this.currentPlayerIndex !== seatIdx) return;
    if (this.settings.deckMode !== 'dos_classic') return;
    const human = this.players[seatIdx];
    if (!human || !human.isHuman) return;
    const centerCard = this.dosCenterRow[centerIdx];
    if (!centerCard || !Array.isArray(cardUids) || cardUids.length < 1 || cardUids.length > 2) return;
    const pickedCards = cardUids.map((uid) => human.hand.find((c) => c.uid === uid)).filter(Boolean);
    if (pickedCards.length !== cardUids.length) return;
    const match = this.canDosCardsMatchCenter(pickedCards, centerCard);
    if (!match.ok) {
      if (seatIdx === 0) sfx.skip();
      return;
    }
    await this.executeDosMatch(seatIdx, cardUids, centerIdx, match.colorBonus);
  }

  async executeDosMatch(playerIdx, cardUids, centerIdx, colorBonus = 0) {
    const token = this.turnToken;
    this.busy = true;
    const player = this.players[playerIdx];
    try {
      const uidSet = new Set(cardUids);
      const playedCards = player.hand.filter((c) => uidSet.has(c.uid));
      player.hand = player.hand.filter((c) => !uidSet.has(c.uid));
      const matchedCenter = this.dosCenterRow[centerIdx];

      sfx.cardPlay();
      if (playedCards[0]) {
        await this.hooks.onPlayCardFlight(playerIdx, playedCards[0], null);
        if (token !== this.turnToken || !this.active) return;
      }

      // Move matched center card + played cards into discard pile and draw replacement for center row
      if (matchedCenter) this.discardPile.push(matchedCenter);
      playedCards.forEach((c) => this.discardPile.push(c));
      this.dosCenterRow.splice(centerIdx, 1);
      while (this.dosCenterRow.length < 2) {
        this.dosCenterRow.push(this.pullFromDeck());
      }
      this.activeColor = this.dosCenterRow[0]?.color === 'wild' ? 'red' : (this.dosCenterRow[0]?.color || 'red');

      // Apply DOS Color Match Bonus!
      let bonusNote = '';
      if (colorBonus >= 1 && player.hand.length > 0 && this.dosCenterRow.length < 4) {
        // Place 1 bonus card from hand onto the Center Row!
        const bonusCard = player.hand.pop();
        if (bonusCard) {
          this.dosCenterRow.push(bonusCard);
          bonusNote = ' + THƯỞNG TRÙNG MÀU (hạ thêm 1 lá)!';
        }
      }
      if (colorBonus >= 2) {
        const others = this.getActivePlayers().filter((p) => p.index !== player.index);
        for (const opp of others) {
          if (!this.active) break;
          await this.forceDrawCards(opp, 1, false);
        }
        bonusNote = ' + DOUBLE COLOR MATCH! Hạ thêm 1 lá & cả bàn rút +1!';
      }

      const matchTxt = playedCards.length === 2
        ? `${player.name} ghép CỘNG TỔNG (${playedCards.map((c) => c.value).join(' + ')} = ${matchedCenter?.value || '?'})${bonusNote}`
        : `${player.name} ghép đơn [${playedCards[0]?.viName}]${bonusNote}`;
      this.hooks.onSpellVFX(playedCards[0] || matchedCenter, { casterIdx: playerIdx, chosenColor: this.activeColor });
      this.hooks.onTicker(matchTxt);
      this.hooks.onRender();

      // Shout DOS! reminder at 2 cards!
      if (player.hand.length === 2) {
        if (player.isHuman && !player.calledUno) {
          this.hooks.onTicker('Còn 2 lá — BẤM NÚT DOS! NGAY!');
        } else if (!player.isHuman) {
          player.calledUno = true;
          this.hooks.onUnoBurst(`${player.name} — DOS!`);
        }
      } else if (player.hand.length > 2) {
        player.calledUno = false;
      }

      if (player.hand.length === 0) {
        await sleep(500);
        this.declareWinner(playerIdx, `${player.name} đã ghép sạch toàn bộ bài DOS!`);
        return;
      }

      await sleep(380);
      if (token !== this.turnToken || !this.active) return;
      this.advanceTurn(1);
    } catch (err) {
      console.error('[UNO Engine] executeDosMatch error:', err);
      if (token === this.turnToken && this.active) {
        this.busy = false;
        this.hooks.onRender();
        this.advanceTurn(1);
      }
    }
  }

  async humanDrawClick(seatIdx = 0) {
    if (!this.active || this.busy || this.currentPlayerIndex !== seatIdx) return;
    if (this.pendingDraw > 0) {
      await this.humanAcceptPenalty(seatIdx);
      return;
    }
    this.busy = true;
    const token = this.turnToken;
    const human = this.players[seatIdx];
    if (!human || !human.isHuman) { this.busy = false; return; }
    human.calledUno = false;
    const flags = this.getModeFlags();

    try {
      // UNO ATTACK!: Pressing Draw activates the motorized 3D Card Launcher!
      if (flags.isAttack) {
        await this.triggerAttackLauncher(human, 1, false);
        if (token !== this.turnToken || !this.active) return;
        await sleep(420);
        this.advanceTurn(1);
        return;
      }

      // DOS mode: draw 1 card; if still no DOS move, place 1 card to center row if >2? No, standard DOS draws 1 and passes if unplayable.
      if (flags.isDos) {
        const drawn = this.pullFromDeck();
        human.hand.push(drawn);
        this.hooks.onDrawFlight(seatIdx, 1);
        this.hooks.onRender();
        if (this.findAllDosMoves(human.hand).length > 0) {
          this.hooks.onTicker(`${human.name} rút 1 lá và đã có cặp ghép DOS!`);
          this.busy = false;
          this.hooks.onRender();
        } else {
          this.hooks.onTicker(`${human.name} rút 1 lá và qua lượt.`);
          await sleep(360);
          this.advanceTurn(1);
        }
        return;
      }

      if (this.settings.drawRule === 'until_playable') {
        let drawnCount = 0;
        let foundPlayable = false;
        const maxBatch = 10;
        while (!foundPlayable && drawnCount < maxBatch && !human.eliminated) {
          const drawn = this.pullFromDeck();
          human.hand.push(drawn);
          drawnCount++;
          this.hooks.onDrawFlight(seatIdx, 1);
          this.hooks.onRender();
          if (await this.checkMercyKO(human)) break;
          if (this.canPlayCard(drawn, human)) {
            foundPlayable = true;
            break;
          }
          await sleep(220);
          if (token !== this.turnToken || !this.active) return;
        }

        if (human.eliminated) {
          this.advanceTurn(1);
          return;
        }
        if (foundPlayable) {
          this.hooks.onTicker(`${human.name} rút ${drawnCount} lá và tìm thấy lá đánh được!`);
          this.busy = false;
          this.hooks.onRender();
        } else {
          this.hooks.onTicker(`${human.name} rút ${drawnCount} lá nhưng chưa có lá khớp — chuyển lượt!`);
          await sleep(350);
          this.advanceTurn(1);
        }
      } else {
        const drawn = this.pullFromDeck();
        human.hand.push(drawn);
        this.hooks.onDrawFlight(seatIdx, 1);
        this.hooks.onRender();
        if (await this.checkMercyKO(human)) {
          this.advanceTurn(1);
          return;
        }
        if (this.canPlayCard(drawn, human)) {
          this.hooks.onTicker(`${human.name} rút trúng lá đánh được! Có thể đánh ngay!`);
          this.busy = false;
          this.hooks.onRender();
        } else {
          this.hooks.onTicker(`${human.name} rút 1 lá và chuyển lượt.`);
          await sleep(360);
          this.advanceTurn(1);
        }
      }
    } catch (err) {
      console.error('[UNO Engine] humanDrawClick error:', err);
      if (token === this.turnToken && this.active) {
        this.busy = false;
        this.hooks.onRender();
      }
    }
  }

  async humanAcceptPenalty(seatIdx = 0) {
    if (!this.active || this.busy || this.currentPlayerIndex !== seatIdx || this.pendingDraw <= 0) return;
    this.busy = true;
    const token = this.turnToken;
    const amount = this.pendingDraw;
    const attackerIdx = this.lastAttackerIndex;
    this.pendingDraw = 0;
    this.lastStackValue = 0;
    this.lastAttackerIndex = null;

    try {
      await this.applyDirectDraw(this.players[seatIdx], amount, attackerIdx !== null ? this.players[attackerIdx] : null);
      if (token !== this.turnToken || !this.active) return;
      await sleep(420);
      this.advanceTurn(1);
    } catch (err) {
      console.error('[UNO Engine] humanAcceptPenalty error:', err);
      if (token === this.turnToken && this.active) {
        this.busy = false;
        this.hooks.onRender();
        this.advanceTurn(1);
      }
    }
  }

  humanCallUno(seatIdx = 0) {
    if (!this.active) return;
    const human = this.players[seatIdx];
    const isDos = this.settings.deckMode === 'dos_classic';
    const maxLen = isDos ? 3 : 2;
    if (human && human.hand.length <= maxLen && !human.calledUno) {
      human.calledUno = true;
      const shoutWord = isDos ? 'DOS!' : 'UNO!';
      this.hooks.onUnoBurst(isDos ? `${human.name} — DOS!` : human.name);
      this.hooks.onTicker(`${human.name} ĐÃ HÔ ${shoutWord} Chỉ còn 1 bước tới chiến thắng!`);
      this.hooks.onRender();
    }
  }

  async humanCatchBotUno() {
    if (!this.active || this.catchableBotIndex === null) return;
    const bot = this.players[this.catchableBotIndex];
    this.catchableBotIndex = null;
    if (!bot || bot.eliminated || bot.hand.length !== 1 || bot.calledUno) {
      this.hooks.onRender();
      return;
    }
    this.hooks.onTicker(`Bắt lỗi thành công! ${bot.name} quên hô UNO và phải rút +2 lá!`);
    await this.forceDrawCards(bot, 2, true);
    this.hooks.onRender();
  }

  sortHumanHand(seatIdx = 0) {
    const order = { red: 0, yellow: 1, green: 2, blue: 3, pink: 4, orange: 5, teal: 6, purple: 7, wild: 8 };
    const p = this.players[seatIdx];
    if (!p) return;
    p.hand.sort((a, b) => {
      const oa = order[a.color] ?? 9;
      const ob = order[b.color] ?? 9;
      if (oa !== ob) return oa - ob;
      return a.id - b.id;
    });
    if (seatIdx === 0) sfx.click();
    this.hooks.onRender();
  }

  // Handles individual win OR UNO Teams 2v2 co-op win / Play-for-Teammate assist!
  async checkEmptyHandVictoryOrTeamAssist(player, winDesc) {
    if (player.hand.length > 0) return false;
    const flags = this.getModeFlags();
    if (!flags.isTeams) {
      this.declareWinner(player.index, winDesc);
      return true;
    }

    const teammates = this.players.filter((p) => p.teamId === player.teamId && p.index !== player.index && !p.eliminated);
    const activePartner = teammates.find((p) => p.hand.length > 0);
    if (!activePartner) {
      const teamLabel = player.teamId === 0 ? 'ĐỘI ĐỎ 🔥' : 'ĐỘI XANH ❄️';
      const names = this.players.filter((p) => p.teamId === player.teamId).map((p) => p.name).join(' & ');
      this.declareWinner(player.index, `${teamLabel} (${names}) đã đánh sạch bài và CHIẾN THẮNG 2v2!`);
      return true;
    }

    // Authentic UNO Teams: First teammate out helps finish their partner's hand!
    if (activePartner.hand.length >= 2) {
      const shareCnt = Math.floor(activePartner.hand.length / 2);
      const shared = activePartner.hand.splice(0, shareCnt);
      player.hand.push(...shared);
      this.hooks.onTicker(`🤝 ${player.name} đã hết bài — chia sẻ ${shareCnt} lá chi viện đồng đội ${activePartner.name}!`);
      this.hooks.onRender();
    } else {
      player.teamFinished = true;
      this.hooks.onTicker(`🤝 ${player.name} đã về đích! Còn đồng đội ${activePartner.name} đánh nốt 1 lá cuối!`);
      this.hooks.onRender();
    }
    return false;
  }

  // =========================================================================
  // CORE CARD EXECUTION (All 357 Cards across 14 UNO & DOS Modes!)
  // =========================================================================
  async executePlayCard(playerIdx, handIndex, sourceElement = null, opts = {}) {
    const token = this.turnToken;
    this.busy = true;
    const player = this.players[playerIdx];
    if (!player || handIndex < 0 || handIndex >= player.hand.length) {
      this.busy = false;
      this.hooks.onRender();
      return;
    }

    try {
      const flags = this.getModeFlags();
      const [card] = player.hand.splice(handIndex, 1);
      card.rot = Math.round(Math.random() * 22 - 11);

      // Clear catchable bot window once someone plays
      this.catchableBotIndex = null;

      // Fly card to discard pile
      sfx.cardPlay();
      await this.hooks.onPlayCardFlight(playerIdx, card, sourceElement);
      if (token !== this.turnToken || !this.active) return;

      const prevCopySource = this.getCopySourceCard();
      this.discardPile.push(card);

      // UNO FLEX!: Determine if Flex Power was spent (either secondary dualColor match OR explicit useFlex toggle!)
      let flexTriggered = false;
      if (flags.isFlex) {
        const neededDualMatch = card.dualColor && card.color !== this.activeColor && card.value !== this.topCard?.value && card.dualColor === this.activeColor;
        if (player.powerGreen && (opts.useFlex || neededDualMatch)) {
          flexTriggered = true;
          player.powerGreen = false;
        }
        // Recharge Power Card back to Green ✓ if card carries Flip Power badge
        if (card.isFlipPower && !flexTriggered) {
          player.powerGreen = true;
        }
        // Official Mattel UNO Flex rule: if EVERY active player is Red ✗, flip everyone back to Green ✓!
        const activeList = this.getActivePlayers();
        if (activeList.length > 0 && activeList.every((p) => !p.powerGreen)) {
          activeList.forEach((p) => { p.powerGreen = true; });
          this.hooks.onTicker('⚡ Cả bàn đã dùng hết Power — toàn bộ Thẻ Quyền Năng lật lại XANH ✓!');
        }
      }

      // UNO TRIPLE PLAY: Update targeted pile (0, 1, or 2) & LED status!
      let tripleOverloaded = false;
      if (flags.isTriplePlay && this.triplePiles.length) {
        let targetPileIdx = typeof opts.pileIdx === 'number' && this.triplePiles[opts.pileIdx] && this.canPlayOnTriplePile(card, this.triplePiles[opts.pileIdx])
          ? opts.pileIdx
          : this.triplePiles.findIndex((p) => this.canPlayOnTriplePile(card, p));
        if (targetPileIdx < 0) targetPileIdx = 0;
        this.activeTriplePileIdx = targetPileIdx;
        const pile = this.triplePiles[targetPileIdx];
        pile.topCard = card;
        if (card.color !== 'wild') pile.color = card.color;
        pile.load += 1;
        if (pile.load >= pile.limit) {
          pile.led = 'red';
          tripleOverloaded = true;
        } else if (pile.load >= pile.limit - 2) {
          pile.led = 'yellow';
        } else {
          pile.led = 'green';
        }
      }

      // Update active color if colored card (unless Color Lock is active)
      if (card.color !== 'wild') {
        if (this.colorLockTurns <= 0) {
          this.activeColor = (flags.isFlex && flexTriggered && card.dualColor) ? card.dualColor : card.color;
          this.secondaryColor = null;
        }
      }

      // Track last played non-copy card (and last non-number spell!) for Copy Last Play / Copy & Double
      if (card.effect !== 'copy_last') {
        this.lastPlayedEffectCard = card;
        if (card.effect !== 'number') {
          this.lastPlayedSpellCard = card;
        }
      }

      this.hooks.onRender();

      // Handle UNO Triple Play LED RED OVERLOAD explosion!
      if (tripleOverloaded) {
        const pile = this.triplePiles[this.activeTriplePileIdx];
        const penalty = 3 + Math.floor(Math.random() * 3); // +3..+5 cards!
        this.hooks.onSpellVFX({ ...card, vfx: 'apocalypse_nuke' }, { casterIdx: playerIdx, targetIdx: playerIdx, chosenColor: 'red' });
        this.hooks.onTicker(`🚨 TRỤ LED #${this.activeTriplePileIdx + 1} QUÁ TẢI ĐỎ! ${player.name} bị nổ tung & rút +${penalty} lá!`);
        await sleep(550);
        await this.forceDrawCards(player, penalty, true);
        pile.load = 0;
        pile.limit = 4 + Math.floor(Math.random() * 3);
        pile.led = 'green';
        this.hooks.onRender();
      }

      // Check UNO shout status
      if (player.hand.length === 1) {
        if (player.isHuman) {
          if (!player.calledUno) {
            this.hooks.onTicker('BẤM NÚT UNO! NGAY trước khi bị bắt lỗi!');
          }
        } else {
          if (Math.random() < 0.8) {
            player.calledUno = true;
            this.hooks.onUnoBurst(player.name);
          } else {
            player.calledUno = false;
            this.catchableBotIndex = playerIdx;
            this.hooks.onTicker(`${player.name} còn 1 lá mà QUÊN hô UNO! Bấm Bắt Lỗi ngay!`);
          }
        }
      } else if (player.hand.length > 1) {
        player.calledUno = false;
      }

      // Immediate Win / Team-Assist Check if hand hit 0!
      if (player.hand.length === 0) {
        this.hooks.onSpellVFX(card, { casterIdx: playerIdx, chosenColor: this.activeColor });
        await sleep(520);
        if (await this.checkEmptyHandVictoryOrTeamAssist(player, `${player.name} đã đánh hết toàn bộ bài trên tay!`)) {
          return;
        }
      }

      // Resolve card effect & determine turn step
      let step = await this.resolveCardEffect(player, card, prevCopySource, 1, false, { ...opts, flexTriggered });
      if (token !== this.turnToken || !this.active) return;

      // Keep Triple Play active pile color in sync after Wild color selection!
      if (flags.isTriplePlay && this.triplePiles[this.activeTriplePileIdx] && card.color === 'wild') {
        this.triplePiles[this.activeTriplePileIdx].color = this.activeColor;
        this.hooks.onRender();
      }

      // Re-check win if discard/pass effect emptied player's hand!
      if (player.hand.length === 0) {
        await sleep(420);
        if (await this.checkEmptyHandVictoryOrTeamAssist(player, `${player.name} đã xả sạch toàn bộ bài trên tay!`)) {
          return;
        }
      }

      // Re-check survivor victory
      const alive = this.getActivePlayers();
      if (!flags.isTeams && alive.length === 1) {
        this.declareWinner(alive[0].index, `${alive[0].name} là người sống sót cuối cùng (NO MERCY)!`);
        return;
      }

      // Decrement round-based buffs & Party Drawn Together link
      if (player.apocalypseShield > 0) player.apocalypseShield--;
      if (player.mercyImmunity > 0) player.mercyImmunity--;
      if (player.faceUpTurns > 0) player.faceUpTurns--;
      if (this.colorLockTurns > 0) this.colorLockTurns--;
      if (this.drawnTogetherTurns > 0) {
        this.drawnTogetherTurns--;
        if (this.drawnTogetherTurns === 0) this.drawnTogetherPair = null;
      }

      await sleep(card.color === 'wild' ? 560 : 300);
      if (token !== this.turnToken || !this.active) return;

      // Extra turn check
      if (player.extraTurns > 0 && !player.eliminated && !player.teamFinished) {
        player.extraTurns--;
        this.hooks.onTicker(`⏩ ${player.name} nhận thêm lượt đánh liên tiếp!`);
        this.advanceTurn(0);
      } else {
        this.advanceTurn(step);
      }
    } catch (err) {
      console.error('[UNO Engine] executePlayCard error:', err);
      if (token === this.turnToken && this.active) {
        this.busy = false;
        this.hooks.onTicker('Đã tự động khôi phục lượt đánh!');
        this.hooks.onRender();
        this.advanceTurn(1);
      }
    }
  }

  // =========================================================================
  // EFFECT RESOLVER (Every single effect across all 14 UNO & DOS Modes!)
  // =========================================================================
  async resolveCardEffect(caster, card, prevCard, powerMult = 1, skipColorPick = false, opts = {}) {
    const eff = card.effect;
    const rawParam = typeof card.param === 'number' ? card.param : 0;
    const roomPower = card.stackValue > 0 ? (Number(this.settings.spellPowerMult) || 1) : 1;
    const mult = powerMult * roomPower * (this.nextAttackMultiplier > 1 && card.stackValue > 0 ? this.nextAttackMultiplier : 1);
    if (card.stackValue > 0 && this.nextAttackMultiplier > 1) {
      this.nextAttackMultiplier = 1;
    }
    const val = Math.round(rawParam * mult);
    const activeOthers = this.getActivePlayers().filter((p) => p.index !== caster.index);
    const activePalette = this.getActivePalette();

    const pickColorForWild = async (promptText) => {
      if (skipColorPick || this.colorLockTurns > 0) return this.activeColor;
      const chosen = caster.isHuman
        ? await this.hooks.onPickColor(promptText || 'Chọn màu mới cho bàn đấu', caster, activePalette)
        : this.aiChooseBestColor(caster);
      const safeColor = activePalette.includes(chosen) ? chosen : this.aiChooseBestColor(caster);
      this.activeColor = safeColor;
      this.secondaryColor = null;
      return safeColor;
    };

    const pickOpponent = async (promptText, allowSelf = false) => {
      const candidates = allowSelf
        ? this.getActivePlayers()
        : activeOthers;
      if (candidates.length === 0) return null;
      if (candidates.length === 1) return candidates[0];
      if (caster.isHuman) {
        const chosenIdx = await this.hooks.onPickTarget(promptText, candidates.map((p) => p.index), caster);
        return candidates.find((p) => p.index === chosenIdx) || candidates[0];
      }
      return this.aiChooseBestTarget(caster, candidates, eff);
    };

    const nextActiveIdx = this.getNextActiveIndex(caster.index, 1);
    const nextPlayer = this.players[nextActiveIdx];

    const addDrawStack = (amount, stackFloor) => {
      this.pendingDraw += amount;
      this.lastStackValue = Math.max(this.lastStackValue, stackFloor || amount);
      this.lastAttackerIndex = caster.index;
    };

    switch (eff) {
      case 'number': {
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} đánh ${card.viName}`);
        return 1;
      }

      case 'zero_rotate': {
        if (!this.settings.enableZeroSeven) {
          this.hooks.onSpellVFX({ ...card, vfx: 'card_slam' }, { casterIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} đánh ${card.viName}`);
          return 1;
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, direction: this.direction });
        this.rotateAllHands(this.direction);
        this.hooks.onTicker(`Số 0 Quyền Lực! Toàn bàn chuyền tay bài theo chiều đánh!`);
        this.hooks.onRender();
        return 1;
      }

      case 'seven_swap':
      case 'swap_hands': {
        if (eff === 'seven_swap' && !this.settings.enableZeroSeven) {
          this.hooks.onSpellVFX({ ...card, vfx: 'card_slam' }, { casterIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} đánh ${card.viName}`);
          return 1;
        }
        if (card.color === 'wild') await pickColorForWild('Chọn màu sau khi Đổi Bài');
        const target = await pickOpponent('Chọn đối thủ để HOÁN ĐỔI toàn bộ bài!');
        if (target) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.swapHands(caster, target);
          this.hooks.onTicker(`${caster.name} tráo toàn bộ tay bài với ${target.name}!`);
          this.hooks.onRender();
        }
        return 1;
      }

      case 'swap_hands_draw': {
        await pickColorForWild('Chọn màu sau khi Đổi Bài + Rút');
        const totalAmt = val + this.pendingDraw;
        const target = await pickOpponent(`Chọn đối thủ để Đổi Bài & tặng +${totalAmt} lá!`);
        if (target) {
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.swapHands(caster, target);
          this.hooks.onRender();
          await sleep(320);
          await this.applyDirectDraw(target, totalAmt, caster);
          this.hooks.onTicker(`${caster.name} tráo bài với ${target.name} và giáng +${totalAmt} lá!`);
        }
        return 1;
      }

      case 'swap_with_leader': {
        await pickColorForWild('Chọn màu sau khi Đổi Bài với Top 1');
        const leader = [...activeOthers].sort((a, b) => a.hand.length - b.hand.length)[0];
        if (leader) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: leader.index, chosenColor: this.activeColor });
          this.swapHands(caster, leader);
          this.hooks.onTicker(`${caster.name} tráo bài với người ít bài nhất (${leader.name})!`);
          this.hooks.onRender();
        }
        return 1;
      }

      case 'swap_with_last': {
        await pickColorForWild('Chọn màu sau khi Đổi Với Kẻ Bét Bảng');
        const alive = this.getActivePlayers();
        const lastPlayer = [...alive].sort((a, b) => b.hand.length - a.hand.length)[0];
        const eligible = alive.filter((p) => lastPlayer && p.index !== lastPlayer.index);
        if (lastPlayer && eligible.length > 0) {
          let target;
          if (eligible.length === 1) {
            target = eligible[0];
          } else if (caster.isHuman) {
            const chosenIdx = await this.hooks.onPickTarget(
              `Chọn 1 người sẽ bị tráo bài với ${lastPlayer.name} (${lastPlayer.hand.length} lá)!`,
              eligible.map((p) => p.index),
              caster
            );
            target = eligible.find((p) => p.index === chosenIdx) || eligible[0];
          } else {
            const nonSelf = eligible.filter((p) => p.index !== caster.index);
            const pool = nonSelf.length ? nonSelf : eligible;
            target = [...pool].sort((a, b) => a.hand.length - b.hand.length)[0];
          }
          this.hooks.onSpellVFX(card, { casterIdx: target.index, targetIdx: lastPlayer.index, chosenColor: this.activeColor });
          this.swapHands(target, lastPlayer);
          this.hooks.onTicker(`${target.name} bị tráo toàn bộ bài với ${lastPlayer.name}!`);
          this.hooks.onRender();
        }
        return 1;
      }

      case 'swap_opposite': {
        await pickColorForWild('Chọn màu sau khi Đổi Bài Đối Diện');
        const alive = this.getActivePlayers();
        const myPos = alive.findIndex((p) => p.index === caster.index);
        const opp = alive[(myPos + Math.floor(alive.length / 2)) % alive.length];
        if (opp && opp.index !== caster.index) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: opp.index, chosenColor: this.activeColor });
          this.swapHands(caster, opp);
          this.hooks.onTicker(`${caster.name} đổi tay bài với người đối diện (${opp.name})!`);
          this.hooks.onRender();
        }
        return 1;
      }

      case 'skip': {
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`⊘ ${nextPlayer.name} bị cấm lượt!`);
        return 2;
      }

      case 'multi_skip': {
        await pickColorForWild('Chọn màu sau khi Bỏ Nhiều Lượt');
        const skipped = [];
        for (let s = 1; s <= val; s++) skipped.push(this.getNextActiveIndex(caster.index, s));
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: skipped, chosenColor: this.activeColor });
        this.hooks.onTicker(`⊘ ${caster.name} cấm liên tiếp ${val} lượt!`);
        return val + 1;
      }

      case 'skip_everyone': {
        if (card.color === 'wild') await pickColorForWild('Chọn màu sau khi Cấm Cả Bàn');
        this.hooks.onSpellVFX(card, {
          casterIdx: caster.index,
          targetIndices: activeOthers.map((p) => p.index),
          chosenColor: this.activeColor
        });
        caster.extraTurns += 1;
        this.hooks.onTicker(`${caster.name} CẤM LƯỢT CẢ BÀN — đánh tiếp ngay!`);
        return 1;
      }

      case 'extra_turn': {
        await pickColorForWild('Chọn màu cho Lượt Liên Hoàn');
        caster.extraTurns += val;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`⏩ ${caster.name} nhận thêm ${val} lượt đánh liên tiếp!`);
        return 1;
      }

      case 'reverse': {
        this.direction *= -1;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        if (this.getActivePlayers().length === 2) {
          this.hooks.onTicker(`⇄ Đảo chiều (2P = Cấm lượt)! ${caster.name} đánh tiếp!`);
          return 2;
        }
        this.hooks.onTicker(`⇄ ${caster.name} đảo ngược chiều vòng đánh!`);
        return 1;
      }

      case 'reverse_skip': {
        await pickColorForWild('Chọn màu sau khi Đảo Chiều Cấm Lượt');
        this.direction *= -1;
        const newNext = this.getNextActiveIndex(caster.index, 1);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: newNext, chosenColor: this.activeColor });
        this.hooks.onTicker(`⇄⊘ ${caster.name} đảo chiều và cấm lượt ${this.players[newNext].name}!`);
        return 2;
      }

      case 'draw_next': {
        if (card.color === 'wild') await pickColorForWild(`Chọn màu cho đòn +${val}!`);
        addDrawStack(val, rawParam);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} tung ${card.viName}! Chuỗi phạt lên tới +${this.pendingDraw} lá!`);
        return 1;
      }

      case 'reverse_draw':
      case 'reverse_draw_skip': {
        await pickColorForWild(`Chọn màu cho Đảo Chiều +${val}!`);
        this.direction *= -1;
        const newTargetIdx = this.getNextActiveIndex(caster.index, 1);
        addDrawStack(val, rawParam);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: newTargetIdx, chosenColor: this.activeColor });
        if (eff === 'reverse_draw_skip') {
          const victim = this.players[newTargetIdx];
          const amt = this.pendingDraw;
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          await this.applyDirectDraw(victim, amt, caster);
          this.hooks.onTicker(`${caster.name} đảo chiều giáng thẳng +${amt} lá & cấm lượt ${victim.name}!`);
          return 2;
        }
        this.hooks.onTicker(`⇄${caster.name} Đảo Chiều +${val}! Tổng chuỗi phạt: +${this.pendingDraw} lá!`);
        return 1;
      }

      case 'double_skip_draw': {
        await pickColorForWild(`Chọn màu cho Bỏ 2 Lượt +${val}!`);
        addDrawStack(val, rawParam);
        let skipSteps = 3;
        let thirdIdx = this.getNextActiveIndex(caster.index, skipSteps);
        if (thirdIdx === caster.index && activeOthers.length > 0) {
          skipSteps = activeOthers.length === 1 ? 1 : 2;
          thirdIdx = this.getNextActiveIndex(caster.index, skipSteps);
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: thirdIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} bỏ ${skipSteps - 1} lượt và dồn +${this.pendingDraw} lá vào ${this.players[thirdIdx].name}!`);
        return skipSteps;
      }

      case 'target_draw':
      case 'target_draw_skip': {
        await pickColorForWild(`Chọn màu cho đòn Chỉ Định +${val}!`);
        const totalAmt = val + this.pendingDraw;
        const target = await pickOpponent(`Chọn mục tiêu nhận đòn +${totalAmt} lá!`);
        if (target) {
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          await sleep(360);
          await this.applyDirectDraw(target, totalAmt, caster);
          if (eff === 'target_draw_skip' && !target.eliminated) {
            target.frozenTurns += 1;
          }
          this.hooks.onTicker(`${caster.name} bắn tỉa ${target.name} với +${totalAmt} lá${eff === 'target_draw_skip' ? ' & cấm lượt!' : '!'}`);
        }
        return 1;
      }

      case 'random_target_draw': {
        await pickColorForWild('Chọn màu cho Xổ Số +1~10');
        const baseRoll = 1 + Math.floor(Math.random() * 10);
        const totalAmt = Math.round(baseRoll * mult) + this.pendingDraw;
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        const victim = activeOthers[Math.floor(Math.random() * activeOthers.length)];
        if (victim) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: victim.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`Xổ số định mệnh gọi tên ${victim.name}: +${totalAmt} lá!`);
          await sleep(420);
          await this.applyDirectDraw(victim, totalAmt, caster);
        }
        return 1;
      }

      case 'all_draw': {
        await pickColorForWild(`Chọn màu cho Bão Toàn Bàn +${val}!`);
        const totalAmt = val + this.pendingDraw;
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        this.hooks.onSpellVFX(card, {
          casterIdx: caster.index,
          targetIndices: activeOthers.map((p) => p.index),
          chosenColor: this.activeColor
        });
        this.hooks.onTicker(`BÃO PHÉP! Toàn bộ đối thủ nhận +${totalAmt} lá!`);
        await sleep(400);
        for (const opp of activeOthers) {
          if (!this.active) break;
          await this.applyDirectDraw(opp, totalAmt, caster);
        }
        return 1;
      }

      case 'target_skip': {
        await pickColorForWild('Chọn màu sau khi Khóa Mục Tiêu');
        const target = await pickOpponent(`Chọn đối thủ bị khóa mất ${val} lượt!`);
        if (target) {
          target.frozenTurns += val;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${target.name} bị khóa mất ${val} lượt kế tiếp!`);
        }
        return 1;
      }

      case 'freeze_next': {
        await pickColorForWild('Chọn màu sau khi Đóng Băng');
        nextPlayer.frozenTurns += val;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${nextPlayer.name} bị ĐÓNG BĂNG ${val} lượt!`);
        return 1;
      }

      case 'target_freeze': {
        await pickColorForWild('Chọn màu sau khi Đóng Băng 2 Lượt');
        const target = await pickOpponent(`Chọn đối thủ để ĐÓNG BĂNG ${val} lượt!`);
        if (target) {
          target.frozenTurns += val;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${target.name} bị đóng băng cứng ${val} lượt!`);
        }
        return 1;
      }

      // DEFENSIVE / REFLECT / COUNTER / IMMUNITY / RESET
      case 'shield': {
        await pickColorForWild('Chọn màu khi kích hoạt Khiên');
        const blocked = this.pendingDraw;
        if (blocked > 0) {
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onTicker(`${caster.name} bật Khiên HÓA GIẢI hoàn toàn +${blocked} lá!`);
        } else {
          caster.shield += 1;
          this.hooks.onTicker(`${caster.name} dựng Khiên Năng Lượng chặn đòn kế tiếp!`);
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        return 1;
      }

      case 'apocalypse_shield': {
        await pickColorForWild('Chọn màu cho Khiên Tận Thế');
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        caster.apocalypseShield = 2;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} kích hoạt KHIÊN TẬN THẾ — miễn mọi sát thương 2 vòng!`);
        return 1;
      }

      case 'mirror_reflect': {
        await pickColorForWild('Chọn màu cho Gương Phản Đòn');
        if (this.pendingDraw > 0 && this.lastAttackerIndex !== null && this.lastAttackerIndex !== caster.index) {
          const attacker = this.players[this.lastAttackerIndex];
          const amt = this.pendingDraw;
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: attacker.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} PHẢN NGƯỢC +${amt} lá thẳng vào mặt ${attacker.name}!`);
          await sleep(420);
          await this.applyDirectDraw(attacker, amt, caster);
        } else {
          caster.reflectReady = true;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} dựng Gương Phản Đòn chờ đòn tấn công!`);
        }
        return 1;
      }

      case 'counter_attack':
      case 'shield_counter': {
        await pickColorForWild('Chọn màu cho Phản Công');
        const isShieldCounter = eff === 'shield_counter';
        if (isShieldCounter) caster.shield += 1;
        const target = (this.lastAttackerIndex !== null && this.lastAttackerIndex !== caster.index && !this.players[this.lastAttackerIndex].eliminated)
          ? this.players[this.lastAttackerIndex]
          : nextPlayer;
        const blocked = this.pendingDraw;
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} hóa giải ${blocked ? `+${blocked}` : 'đòn đánh'} và phản kích +${val} vào ${target.name}!`);
        await sleep(380);
        await this.applyDirectDraw(target, val, caster);
        return 1;
      }

      case 'shield_reflect': {
        await pickColorForWild('Chọn màu cho Khiên Phản Đòn +10');
        caster.shield += 1;
        const target = (this.lastAttackerIndex !== null && this.lastAttackerIndex !== caster.index && !this.players[this.lastAttackerIndex].eliminated)
          ? this.players[this.lastAttackerIndex]
          : nextPlayer;
        const reflectAmt = this.pendingDraw + val;
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} bật Khiên & PHẢN +${reflectAmt} lá vào ${target.name}!`);
        await sleep(420);
        await this.applyDirectDraw(target, reflectAmt, caster);
        return 1;
      }

      case 'mercy_immunity': {
        await pickColorForWild('Chọn màu cho Miễn Tử No Mercy');
        caster.mercyImmunity = 3;
        const blocked = this.pendingDraw;
        if (blocked > 0) {
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onTicker(`${caster.name} bật MIỄN TỬ — hóa giải +${blocked} lá & bất tử 3 vòng!`);
        } else {
          const limitTxt = this.settings.mercyLimit >= 900 ? 'No Mercy' : `${this.settings.mercyLimit} lá`;
          this.hooks.onTicker(`${caster.name} nhận HÀO QUANG MIỄN TỬ (không bị loại ${limitTxt} trong 3 vòng)!`);
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        return 1;
      }

      case 'no_mercy_reset': {
        await pickColorForWild('Chọn màu sau khi Hồi Sinh -10 Lá');
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        const removed = this.discardRandomFromPlayer(caster, val);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} HỒI SINH! Xả ngay ${removed} lá và xóa sạch chuỗi phạt!`);
        this.hooks.onRender();
        return 1;
      }

      // DISCARD / CLEANSE
      case 'discard_all_color':
      case 'wild_discard_all':
      case 'wild_discard_all_draw_4': {
        const col = card.color === 'wild'
          ? await pickColorForWild('Chọn màu muốn XẢ HẾT khỏi tay!')
          : card.color;
        const toDump = caster.hand.filter((c) => c.color === col);
        caster.hand = caster.hand.filter((c) => c.color !== col);
        toDump.forEach((c) => this.buryInDiscard(c));
        if (eff === 'wild_discard_all_draw_4') {
          addDrawStack(val, rawParam);
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: col });
        this.hooks.onTicker(`${caster.name} xả sạch ${toDump.length} lá màu ${COLOR_NAMES_VI[col]}!${eff === 'wild_discard_all_draw_4' ? ` +${val} lá!` : ''}`);
        this.hooks.onRender();
        return 1;
      }

      case 'discard_half': {
        await pickColorForWild('Chọn màu sau khi Xả Nửa Tay Bài');
        const cnt = Math.ceil(caster.hand.length / 2);
        const removed = this.discardRandomFromPlayer(caster, cnt);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} xả phăng nửa tay bài (-${removed} lá)!`);
        this.hooks.onRender();
        return 1;
      }

      case 'discard_self': {
        await pickColorForWild(`Chọn màu sau khi Xả ${val} Lá`);
        const removed = this.discardRandomFromPlayer(caster, val);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} xả ngay ${removed} lá khỏi tay!`);
        this.hooks.onRender();
        return 1;
      }

      case 'discard_same_num': {
        await pickColorForWild('Chọn màu sau khi Xả Bộ Trùng Số');
        const freq = {};
        caster.hand.forEach((c) => { if (c.category === 'number') freq[c.value] = (freq[c.value] || 0) + 1; });
        const bestNum = Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0];
        let dumped = 0;
        if (bestNum) {
          const toDump = caster.hand.filter((c) => c.value === bestNum);
          caster.hand = caster.hand.filter((c) => c.value !== bestNum);
          toDump.forEach((c) => this.buryInDiscard(c));
          dumped = toDump.length;
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(
          dumped > 0
            ? `${caster.name} xả sạch ${dumped} lá số ${bestNum}!`
            : `${caster.name} không có lá số trên tay — đổi sang màu ${COLOR_NAMES_VI[this.activeColor]}!`
        );
        this.hooks.onRender();
        return 1;
      }

      case 'discard_all_actions': {
        await pickColorForWild('Chọn màu sau khi Xả Hết Bài Chức Năng');
        const toDump = caster.hand.filter((c) => c.category === 'action');
        caster.hand = caster.hand.filter((c) => c.category !== 'action');
        toDump.forEach((c) => this.buryInDiscard(c));
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(
          toDump.length > 0
            ? `${caster.name} xả sạch ${toDump.length} lá hành động có màu!`
            : `${caster.name} không có lá hành động có màu — đổi sang màu ${COLOR_NAMES_VI[this.activeColor]}!`
        );
        this.hooks.onRender();
        return 1;
      }

      case 'all_discard_color': {
        const col = await pickColorForWild('Chọn màu cả bàn cùng Xả!');
        this.getActivePlayers().forEach((p) => {
          const dump = p.hand.filter((c) => c.color === col);
          if (p.hand.length - dump.length === 0 && p.index !== caster.index && dump.length > 0) {
            // Keep 1 card for opponents so caster gets priority
            dump.pop();
          }
          const dumpIds = new Set(dump.map((c) => c.uid));
          p.hand = p.hand.filter((c) => !dumpIds.has(c.uid));
          dump.forEach((c) => this.buryInDiscard(c));
        });
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: col });
        this.hooks.onTicker(`Cả bàn đồng loạt xả hết lá màu ${COLOR_NAMES_VI[col]}!`);
        this.hooks.onRender();
        return 1;
      }

      case 'all_discard_3': {
        await pickColorForWild('Chọn màu cho Cả Bàn Xả 3 Lá');
        this.getActivePlayers().forEach((p) => {
          const maxKeep = p.index === caster.index ? 0 : 1;
          const cnt = Math.min(val, Math.max(0, p.hand.length - maxKeep));
          this.discardRandomFromPlayer(p, cnt);
        });
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`Mọi người chơi trên bàn xả bỏ ${val} lá bài!`);
        this.hooks.onRender();
        return 1;
      }

      case 'target_discard': {
        await pickColorForWild('Chọn màu sau khi Chỉ Định Xả 5 Lá');
        const target = await pickOpponent('Chọn người chơi (có thể chọn CHÍNH BẠN!) để xả 5 lá!', true);
        if (target) {
          const maxKeep = target.index === caster.index ? 0 : 1;
          const cnt = Math.min(val, Math.max(0, target.hand.length - maxKeep));
          const removed = this.discardRandomFromPlayer(target, cnt);
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${target.name} được xả ngay ${removed} lá bài!`);
          this.hooks.onRender();
        }
        return 1;
      }

      // STEAL / PEEK / FACE-UP
      case 'steal_cards':
      case 'steal_skip': {
        await pickColorForWild('Chọn màu sau khi Cướp Bài');
        const target = await pickOpponent(`Chọn đối thủ để cướp ${val} lá bài!`);
        if (target && target.hand.length > 0) {
          const cnt = Math.min(val, target.hand.length);
          for (let i = 0; i < cnt; i++) {
            const pickIdx = Math.floor(Math.random() * target.hand.length);
            const [stolen] = target.hand.splice(pickIdx, 1);
            caster.hand.push(stolen);
          }
          if (target.hand.length === 0) {
            target.hand.push(this.pullFromDeck());
          }
          if (eff === 'steal_skip') target.frozenTurns += 1;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} cướp ${cnt} lá từ ${target.name}${eff === 'steal_skip' ? ' & khóa lượt!' : '!'}`);
          this.hooks.onRender();
          await this.checkMercyKO(caster);
        }
        return 1;
      }

      case 'steal_all_wilds':
      case 'steal_actions': {
        await pickColorForWild('Chọn màu sau khi Cướp Lá Đặc Biệt');
        const target = await pickOpponent('Chọn đối thủ để cướp lá phép!');
        if (target) {
          const pred = eff === 'steal_all_wilds' ? (c) => c.color === 'wild' : (c) => c.category === 'action';
          const stolen = target.hand.filter(pred);
          target.hand = target.hand.filter((c) => !pred(c));
          caster.hand.push(...stolen);
          if (target.hand.length === 0) {
            target.hand.push(this.pullFromDeck());
          }
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          const typeLabel = eff === 'steal_all_wilds' ? 'phép Wild' : 'chức năng';
          this.hooks.onTicker(
            stolen.length > 0
              ? `${caster.name} cướp ${stolen.length} lá ${typeLabel} từ ${target.name}!`
              : `${target.name} không có lá ${typeLabel} nào để cướp!`
          );
          this.hooks.onRender();
          if (stolen.length > 0) await this.checkMercyKO(caster);
        }
        return 1;
      }

      case 'steal_half': {
        await pickColorForWild('Chọn màu sau khi Cướp Nửa Tay');
        const target = await pickOpponent('Chọn đối thủ để cướp một nửa bài!');
        if (target && target.hand.length > 0) {
          const cnt = Math.max(1, Math.floor(target.hand.length / 2));
          for (let i = 0; i < cnt; i++) {
            const pickIdx = Math.floor(Math.random() * target.hand.length);
            caster.hand.push(target.hand.splice(pickIdx, 1)[0]);
          }
          if (target.hand.length === 0) {
            target.hand.push(this.pullFromDeck());
          }
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} đoạt lấy ${cnt} lá từ ${target.name}!`);
          this.hooks.onRender();
          await this.checkMercyKO(caster);
        }
        return 1;
      }

      case 'steal_last_card': {
        await pickColorForWild('Chọn màu sau khi Đoạt Lá Cuối');
        const leader = [...activeOthers].sort((a, b) => a.hand.length - b.hand.length)[0];
        if (leader && leader.hand.length > 0) {
          const stolen = leader.hand.pop();
          caster.hand.push(stolen);
          // Give leader 2 penalty cards so stealing their last card doesn't let them win!
          await this.forceDrawCards(leader, 2, false);
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: leader.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} phá thế thắng — giật lá cuối của ${leader.name} (+2 phạt)!`);
          this.hooks.onRender();
          await this.checkMercyKO(caster);
        }
        return 1;
      }

      case 'steal_last_played': {
        await pickColorForWild('Chọn màu sau khi Thu Hồi Lá Trước');
        if (this.discardPile.length >= 2) {
          const reclaimed = this.discardPile.splice(this.discardPile.length - 2, 1)[0];
          caster.hand.push(reclaimed);
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} thu hồi [${reclaimed.viName}] về tay!`);
          this.hooks.onRender();
          await this.checkMercyKO(caster);
        } else {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} đổi sang màu ${COLOR_NAMES_VI[this.activeColor]} (chưa có lá trước để thu hồi)!`);
        }
        return 1;
      }

      case 'peek_hand': {
        await pickColorForWild('Chọn màu sau khi Soi Bài');
        const target = await pickOpponent('Chọn đối thủ để SOI TOÀN BỘ bài trên tay!');
        if (target) {
          target.faceUpTurns = Math.max(target.faceUpTurns, 2);
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: [target.index], chosenColor: this.activeColor });
          this.hooks.onTicker(`Radar quét lộ toàn bộ bài của ${target.name} trong 2 vòng!`);
          this.hooks.onRender();
        }
        return 1;
      }

      case 'face_up_all': {
        await pickColorForWild('Chọn màu sau khi Lật Ngửa Cả Bàn');
        activeOthers.forEach((p) => { p.faceUpTurns = Math.max(p.faceUpTurns, 2); });
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: this.activeColor });
        this.hooks.onTicker(`Toàn bộ đối thủ phải lật ngửa bài trong 2 vòng!`);
        this.hooks.onRender();
        return 1;
      }

      // PASS / CHAOS / EQUALIZE
      case 'pass_hands_left':
      case 'pass_hands_right': {
        await pickColorForWild('Chọn màu sau khi Chuyền Bài');
        const dir = eff === 'pass_hands_left' ? 1 : -1;
        this.rotateAllHands(dir);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, direction: dir, chosenColor: this.activeColor });
        this.hooks.onTicker(`Toàn bàn chuyền hết tay bài sang ${dir === 1 ? 'trái' : 'phải'}!`);
        this.hooks.onRender();
        return 1;
      }

      case 'all_pass_2_left': {
        await pickColorForWild('Chọn màu cho Chuyền 2 Lá Sang Trái');
        const alive = this.getActivePlayers();
        const packets = alive.map((p) => {
          const out = [];
          for (let i = 0; i < 2 && p.hand.length > 1; i++) {
            out.push(p.hand.splice(Math.floor(Math.random() * p.hand.length), 1)[0]);
          }
          return out;
        });
        alive.forEach((p, idx) => {
          const nextP = alive[(idx + 1) % alive.length];
          nextP.hand.push(...packets[idx]);
        });
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, direction: 1, chosenColor: this.activeColor });
        this.hooks.onTicker('Mọi người chơi chuyền 2 lá bài sang người bên trái!');
        this.hooks.onRender();
        return 1;
      }

      case 'chaos_shuffle': {
        await pickColorForWild('Chọn màu sau Hỗn Loạn Xáo Bài');
        const alive = this.getActivePlayers();
        const pool = [];
        alive.forEach((p) => { pool.push(...p.hand); p.hand = []; });
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        let cursor = 0;
        while (pool.length > 0) {
          alive[cursor % alive.length].hand.push(pool.pop());
          cursor++;
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker('HỖN LOẠN XÁO BÀI! Toàn bộ bài cả bàn bị gom vào hố đen và chia đều lại!');
        this.hooks.onRender();
        return 1;
      }

      case 'chaos_rotation': {
        await pickColorForWild('Chọn màu sau Xoay Bài Hỗn Loạn');
        this.direction *= -1;
        this.rotateAllHands(this.direction);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, direction: this.direction, chosenColor: this.activeColor });
        this.hooks.onTicker('Đảo chiều & xoay loạn toàn bộ tay bài quanh bàn!');
        this.hooks.onRender();
        return 1;
      }

      case 'equalize_7': {
        await pickColorForWild('Chọn màu sau Cân Bằng 7 Lá');
        this.getActivePlayers().forEach((p) => {
          while (p.hand.length > 7) this.buryInDiscard(p.hand.pop());
          while (p.hand.length < 7) p.hand.push(this.pullFromDeck());
        });
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker('CÂN BẰNG VỀ 7 LÁ! Mọi người chơi đều sở hữu đúng 7 lá!');
        this.hooks.onRender();
        return 1;
      }

      // ROULETTE & DRAW UNTIL MATCH
      case 'color_roulette':
      case 'color_roulette_12':
      case 'draw_until_match': {
        const cap = eff === 'color_roulette_12' ? 12 : 9;
        const chosenColor = (eff === 'draw_until_match')
          ? await pickColorForWild('Chọn màu bắt người kế tiếp phải rút tới khi ra!')
          : COLORS[Math.floor(Math.random() * 4)];
        this.activeColor = chosenColor;
        this.secondaryColor = null;

        const drawnCards = [];
        for (let i = 0; i < cap; i++) {
          const c = this.pullFromDeck();
          drawnCards.push(c);
          if (c.color === chosenColor) break;
        }
        await this.hooks.onRouletteSpin(nextPlayer.name, chosenColor, drawnCards, card.viName);
        nextPlayer.hand.push(...drawnCards);
        this.hooks.onTicker(`${nextPlayer.name} quay trúng màu ${COLOR_NAMES_VI[chosenColor]} và ôm ${drawnCards.length} lá!`);
        this.hooks.onRender();
        await this.checkMercyKO(nextPlayer);
        return 2; // victim loses turn in Color Roulette!
      }

      case 'target_draw_until_match': {
        const col = await pickColorForWild('Chọn màu để mục tiêu rút tìm!');
        const target = await pickOpponent('Chọn đối thủ phải rút tới khi ra đúng màu!');
        if (target) {
          const drawnCards = [];
          for (let i = 0; i < 9; i++) {
            const c = this.pullFromDeck();
            drawnCards.push(c);
            if (c.color === col) break;
          }
          await this.hooks.onRouletteSpin(target.name, col, drawnCards, card.viName);
          target.hand.push(...drawnCards);
          this.hooks.onTicker(`${target.name} rút ${drawnCards.length} lá để tìm màu ${COLOR_NAMES_VI[col]}!`);
          this.hooks.onRender();
          await this.checkMercyKO(target);
        }
        return 1;
      }

      case 'all_draw_until_match': {
        const col = await pickColorForWild('Chọn màu để cả bàn rút tìm!');
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: col });
        for (const opp of activeOthers) {
          let cnt = 0;
          for (let i = 0; i < 6; i++) {
            const c = this.pullFromDeck();
            opp.hand.push(c);
            cnt++;
            if (c.color === col) break;
          }
          this.hooks.onDrawFlight(opp.index, cnt);
          await this.checkMercyKO(opp);
        }
        this.hooks.onTicker(`Toàn bộ đối thủ phải rút bài tìm màu ${COLOR_NAMES_VI[col]}!`);
        this.hooks.onRender();
        return 1;
      }

      case 'draw_till_type': {
        await pickColorForWild('Chọn màu cho bàn đấu');
        const want = card.param;
        const drawnCards = [];
        for (let i = 0; i < 8; i++) {
          const c = this.pullFromDeck();
          drawnCards.push(c);
          if ((want === 'wild' && c.color === 'wild') || String(c.value) === String(want)) break;
        }
        nextPlayer.hand.push(...drawnCards);
        this.hooks.onDrawFlight(nextActiveIdx, drawnCards.length);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${nextPlayer.name} rút ${drawnCards.length} lá để tìm [${String(want).toUpperCase()}]!`);
        this.hooks.onRender();
        await this.checkMercyKO(nextPlayer);
        return 2;
      }

      // META / RULE BENDERS
      case 'double_attack': {
        await pickColorForWild('Chọn màu cho Nhân Đôi Công Kích x2');
        if (this.pendingDraw > 0) {
          this.pendingDraw *= 2;
          this.lastAttackerIndex = caster.index;
          this.hooks.onTicker(`x2! Chuỗi phạt NHÂN ĐÔI lên +${this.pendingDraw} lá cho ${nextPlayer.name}!`);
        } else {
          this.nextAttackMultiplier = 2;
          this.hooks.onTicker(`${caster.name} tích tụ sức mạnh x2 cho đòn rút kế tiếp!`);
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        return 1;
      }

      case 'copy_last': {
        const sourceCard = prevCard && prevCard.effect !== 'number' && prevCard.effect !== 'copy_last' ? prevCard : null;
        if (!sourceCard || sourceCard.effect !== 'dual_color') {
          await pickColorForWild('Chọn màu cho Sao Chép Chiêu Trước');
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        if (sourceCard) {
          const copyMult = val >= 2 ? 2 : 1;
          this.hooks.onTicker(`${caster.name} sao chép [${sourceCard.viName}]${copyMult > 1 ? ' (NHÂN ĐÔI x2!)' : ''}!`);
          await sleep(450);
          return await this.resolveCardEffect(caster, { ...sourceCard, color: this.activeColor }, null, copyMult, true);
        }
        this.hooks.onTicker(`${caster.name} sao chép lượt đánh và đổi màu ${COLOR_NAMES_VI[this.activeColor]}!`);
        return 1;
      }

      case 'color_lock': {
        const col = await pickColorForWild('Chọn màu để KHÓA CỨNG bàn đấu!');
        this.activeColor = col;
        this.secondaryColor = null;
        this.colorLockTurns = this.getActivePlayers().length + 1;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: col });
        this.hooks.onTicker(`MÀU ${COLOR_NAMES_VI[col]} ĐÃ BỊ KHÓA CỨNG trong 1 vòng!`);
        return 1;
      }

      case 'dual_color': {
        if (this.colorLockTurns > 0) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`Bàn đấu đang KHÓA MÀU ${COLOR_NAMES_VI[this.activeColor]} — Song Màu tạm chưa đổi!`);
          return 1;
        }
        const rawPair = caster.isHuman
          ? await this.hooks.onPickDualColor(caster)
          : this.aiChooseDualColor(caster);
        const pair = Array.isArray(rawPair) && rawPair.length >= 2 && COLORS.includes(rawPair[0]) && COLORS.includes(rawPair[1])
          ? [rawPair[0], rawPair[1]]
          : this.aiChooseDualColor(caster);
        this.activeColor = pair[0];
        this.secondaryColor = pair[1] === pair[0] ? COLORS.find((c) => c !== pair[0]) : pair[1];
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`SONG MÀU! Đánh được cả ${COLOR_NAMES_VI[this.activeColor]} lẫn ${COLOR_NAMES_VI[this.secondaryColor]}!`);
        return 1;
      }

      case 'custom_rule': {
        await pickColorForWild('Chọn màu cho Sắc Lệnh Tự Chọn');
        const rawDecree = caster.isHuman
          ? await this.hooks.onPickDecree(CUSTOM_DECREES, caster)
          : CUSTOM_DECREES[Math.floor(Math.random() * CUSTOM_DECREES.length)];
        const decree = rawDecree && rawDecree.id ? rawDecree : CUSTOM_DECREES[0];
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        if (decree.id === 'storm_3') {
          this.hooks.onTicker(`SẮC LỆNH: Toàn bộ đối thủ rút +3 lá!`);
          for (const opp of activeOthers) await this.applyDirectDraw(opp, 3, caster);
        } else if (decree.id === 'mercy_20') {
          this.settings.mercyLimit = Math.min(this.settings.mercyLimit, 20);
          this.activeDecreeLabel = 'MERCY KO: 20 LÁ';
          this.hooks.onTicker(`SẮC LỆNH: Giới hạn loại No Mercy giảm xuống 20 lá!`);
          for (const p of this.getActivePlayers()) await this.checkMercyKO(p);
        } else if (decree.id === 'golden_aegis') {
          caster.shield += 1;
          caster.extraTurns += 1;
          this.hooks.onTicker(`SẮC LỆNH: ${caster.name} nhận Khiên Vàng + 1 lượt thêm!`);
        } else if (decree.id === 'mega_cleanse') {
          const rm = this.discardRandomFromPlayer(caster, 4);
          this.hooks.onTicker(`SẮC LỆNH: ${caster.name} xả bỏ ${rm} lá khỏi tay!`);
        }
        this.hooks.onRender();
        return 1;
      }

      // =====================================================================
      // OFFICIAL UNO & DOS EXPANSION EFFECTS (Classic, Flip, All Wild, Flex,
      // Teams, Party, Dare, Attack, Triple Play!)
      // =====================================================================
      case 'classic_wild': {
        const col = await pickColorForWild('Chọn màu mới cho bàn đấu!');
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: col });
        this.hooks.onTicker(`${caster.name} đổi màu bàn đấu sang ${COLOR_NAMES_VI[col]}!`);
        return 1;
      }

      case 'flip_side': {
        this.flipSide = this.flipSide === 'light' ? 'dark' : 'light';
        const targetSide = this.flipSide;
        this.drawPile.forEach((c) => this.applyFlipCardFace(c, targetSide));
        this.discardPile.forEach((c) => this.applyFlipCardFace(c, targetSide));
        this.players.forEach((p) => p.hand.forEach((c) => this.applyFlipCardFace(c, targetSide)));
        const newTop = this.topCard;
        const pal = this.getActivePalette();
        this.activeColor = newTop && pal.includes(newTop.color) ? newTop.color : pal[Math.floor(Math.random() * pal.length)];
        this.secondaryColor = null;
        if (typeof this.hooks.onFlipSide === 'function') {
          this.hooks.onFlipSide(targetSide);
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(
          targetSide === 'dark'
            ? `🌑 FLIP! ${caster.name} lật cả bàn sang MẶT TỐI (Màu ${COLOR_NAMES_VI[this.activeColor]}) — cẩn thận +5 & Cấm Cả Bàn!`
            : `☀️ FLIP! ${caster.name} lật cả bàn trở về MẶT SÁNG (Màu ${COLOR_NAMES_VI[this.activeColor]})!`
        );
        this.hooks.onRender();
        return 1;
      }

      // UNO ALL WILD! (Fast zero-color-prompt tactical actions!)
      case 'allwild_play': {
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} đánh All Wild!`);
        return 1;
      }

      case 'allwild_double_skip': {
        const skipped = [this.getNextActiveIndex(caster.index, 1), this.getNextActiveIndex(caster.index, 2)];
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: skipped, chosenColor: this.activeColor });
        this.hooks.onTicker(`⊘⊘ ${caster.name} tung Skip Two — bỏ liên tiếp 2 lượt!`);
        return 3;
      }

      case 'allwild_draw': {
        addDrawStack(val, rawParam);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} tung All Wild +${val}! Chuỗi phạt lên +${this.pendingDraw} lá!`);
        return 1;
      }

      case 'allwild_target_draw': {
        const totalAmt = val + this.pendingDraw;
        const target = await pickOpponent(`All Wild Chỉ Định: Chọn mục tiêu nhận +${totalAmt} lá!`);
        if (target) {
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          await sleep(340);
          await this.applyDirectDraw(target, totalAmt, caster);
          this.hooks.onTicker(`⌖ ${caster.name} chỉ định ${target.name} rút +${totalAmt} lá!`);
        }
        return 1;
      }

      case 'allwild_swap': {
        const target = await pickOpponent('All Wild Forced Swap: Chọn đối thủ để HOÁN ĐỔI tay bài!');
        if (target) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.swapHands(caster, target);
          this.hooks.onTicker(`⇄ ${caster.name} ép đổi toàn bộ tay bài với ${target.name}!`);
          this.hooks.onRender();
        }
        return 1;
      }

      // UNO FLEX! (Power Card Green ✓ / Red ✗ + Dual-Color & Supercharged Flex!)
      case 'flex_number': {
        const usedFlex = !!opts.flexTriggered;
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(
          usedFlex
            ? `⚡ ${caster.name} bật FLEX đổi sang màu phụ ${COLOR_NAMES_VI[this.activeColor]} (${card.value})!`
            : `${caster.name} đánh ${card.viName}`
        );
        return 1;
      }

      case 'flex_draw_2': {
        if (opts.flexTriggered) {
          const totalAmt = 1 + this.pendingDraw;
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: this.activeColor });
          this.hooks.onTicker(`⚡ FLEX +2! ${caster.name} khiến TOÀN BỘ đối thủ nhận +${totalAmt} lá!`);
          await sleep(340);
          for (const opp of activeOthers) {
            if (!this.active) break;
            await this.applyDirectDraw(opp, totalAmt, caster);
          }
          return 1;
        }
        addDrawStack(val || 2, 2);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} đánh ${card.viName} (+${this.pendingDraw} lá)!`);
        return 1;
      }

      case 'flex_skip': {
        if (opts.flexTriggered) {
          caster.extraTurns += 1;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: this.activeColor });
          this.hooks.onTicker(`⚡ FLEX SKIP! ${caster.name} CẤM CẢ BÀN và đánh tiếp ngay!`);
          return 1;
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`⊘ ${nextPlayer.name} bị cấm lượt!`);
        return 2;
      }

      case 'flex_reverse': {
        this.direction *= -1;
        const newNext = this.getNextActiveIndex(caster.index, 1);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: newNext, chosenColor: this.activeColor });
        if (opts.flexTriggered) {
          this.hooks.onTicker(`⚡ FLEX ĐẢO CHIỀU! Đảo chiều & CẤM LƯỢT ${this.players[newNext].name}!`);
          return 2;
        }
        if (this.getActivePlayers().length === 2) {
          this.hooks.onTicker(`⇄ Đảo chiều (2P = Cấm lượt)! ${caster.name} đánh tiếp!`);
          return 2;
        }
        this.hooks.onTicker(`⇄ ${caster.name} đảo ngược chiều vòng đánh!`);
        return 1;
      }

      case 'flex_wild_all_draw': {
        await pickColorForWild('Chọn màu cho Flex Wild Toàn Bàn');
        if (opts.flexTriggered) {
          const totalAmt = (val || 2) + this.pendingDraw;
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: this.activeColor });
          this.hooks.onTicker(`⚡ FLEX ALL DRAW! Toàn bộ đối thủ nhận +${totalAmt} lá!`);
          await sleep(360);
          for (const opp of activeOthers) {
            if (!this.active) break;
            await this.applyDirectDraw(opp, totalAmt, caster);
          }
          return 1;
        }
        addDrawStack(val || 2, 2);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} đánh Flex Wild +2 (+${this.pendingDraw} lá)!`);
        return 1;
      }

      case 'flex_wild_draw_4': {
        await pickColorForWild('Chọn màu cho Flex Wild +4');
        if (opts.flexTriggered) {
          const totalAmt = (val || 4) + this.pendingDraw;
          const target = await pickOpponent(`⚡ FLEX WILD +4: Chọn đối thủ nhận +${totalAmt} lá!`);
          if (target) {
            this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
            this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
            await sleep(340);
            await this.applyDirectDraw(target, totalAmt, caster);
            this.hooks.onTicker(`⚡ FLEX WILD +4! ${caster.name} bắn tỉa ${target.name} (+${totalAmt} lá)!`);
          }
          return 1;
        }
        addDrawStack(val || 4, 4);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} tung Flex Wild +4 (+${this.pendingDraw} lá)!`);
        return 1;
      }

      case 'flex_wild_target_2': {
        await pickColorForWild('Chọn màu cho Flex Chỉ Định');
        const baseAmt = opts.flexTriggered ? 4 : 2;
        const totalAmt = baseAmt + this.pendingDraw;
        const target = await pickOpponent(`Chọn mục tiêu nhận +${totalAmt} lá!`);
        if (target) {
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          await sleep(340);
          await this.applyDirectDraw(target, totalAmt, caster);
          this.hooks.onTicker(`${opts.flexTriggered ? '⚡ FLEX ' : ''}${caster.name} chỉ định ${target.name} rút +${totalAmt} lá!`);
        }
        return 1;
      }

      // UNO TEAMS (2v2 Co-op!)
      case 'team_pass': {
        const teammate = this.getActivePlayers().find((p) => p.teamId === caster.teamId && p.index !== caster.index);
        if (teammate && caster.hand.length > 0) {
          const passed = caster.hand.pop();
          teammate.hand.push(passed);
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: teammate.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`🤝 ${caster.name} chuyền 1 lá hỗ trợ đồng đội ${teammate.name}!`);
          this.hooks.onRender();
        } else {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} đánh ${card.viName}`);
        }
        return 1;
      }

      case 'team_draw_4': {
        await pickColorForWild('Chọn màu cho Wild Team +4');
        const enemies = activeOthers.filter((p) => p.teamId !== caster.teamId);
        const targets = enemies.length ? enemies : activeOthers;
        const bonus = this.pendingDraw;
        this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
        const eachAmt = 2 + Math.ceil(bonus / Math.max(1, targets.length));
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: targets.map((p) => p.index), chosenColor: this.activeColor });
        this.hooks.onTicker(`🤝 WILD TEAM +4! Cả đội đối thủ mỗi người nhận +${eachAmt} lá!`);
        await sleep(360);
        for (const opp of targets) {
          if (!this.active) break;
          await this.applyDirectDraw(opp, eachAmt, caster);
        }
        return 1;
      }

      case 'team_play': {
        await pickColorForWild('Chọn màu cho Wild Team Play');
        const teammate = this.getActivePlayers().find((p) => p.teamId === caster.teamId && p.index !== caster.index);
        if (teammate && teammate.hand.length > 1) {
          this.discardRandomFromPlayer(teammate, 1);
          if (teammate.hand.length <= 3) caster.extraTurns += 1;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: teammate.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`🤝 TEAM PLAY! Giúp đồng đội ${teammate.name} xả 1 lá bài!`);
          this.hooks.onRender();
        } else {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`🤝 TEAM PLAY! Đổi sang màu ${COLOR_NAMES_VI[this.activeColor]}!`);
        }
        return 1;
      }

      // UNO PARTY! (Point Taken, Drawn Together, Wild Pile Up)
      case 'point_taken': {
        await pickColorForWild('Chọn màu sau khi Point Taken');
        const alive = this.getActivePlayers();
        const votes = new Map(alive.map((p) => [p.index, 0]));
        const casterPick = await pickOpponent('👉 POINT TAKEN! Chỉ tay vào 1 đối thủ bạn muốn ép rút bài!');
        if (casterPick) votes.set(casterPick.index, (votes.get(casterPick.index) || 0) + 1);
        for (const p of alive) {
          if (p.index === caster.index) continue;
          const pool = alive.filter((x) => x.index !== p.index);
          if (!pool.length) continue;
          const threat = [...pool].sort((a, b) => a.hand.length - b.hand.length)[0];
          const pick = Math.random() < 0.72 ? threat : pool[Math.floor(Math.random() * pool.length)];
          votes.set(pick.index, (votes.get(pick.index) || 0) + 1);
        }
        let maxVotes = 0;
        let victims = [];
        for (const [pIdx, count] of votes.entries()) {
          if (count > maxVotes) { maxVotes = count; victims = [pIdx]; }
          else if (count === maxVotes && count > 0) victims.push(pIdx);
        }
        const penalty = Math.max(2, maxVotes);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: victims, chosenColor: this.activeColor });
        const victimNames = victims.map((idx) => this.players[idx]?.name).filter(Boolean).join(', ');
        this.hooks.onTicker(`👉 POINT TAKEN! ${victimNames} bị chỉ nhiều nhất (${maxVotes} phiếu) — rút +${penalty} lá!`);
        await sleep(420);
        for (const idx of victims) {
          if (!this.active) break;
          await this.applyDirectDraw(this.players[idx], penalty, caster);
        }
        return 1;
      }

      case 'drawn_together': {
        await pickColorForWild('Chọn màu cho Drawn Together (Xích Bài)');
        const first = await pickOpponent('🔗 DRAWN TOGETHER: Chọn người thứ 1 để xích bài cùng đối thủ!');
        if (first) {
          const secondPool = this.getActivePlayers().filter((p) => p.index !== first.index);
          const second = secondPool.find((p) => p.index !== caster.index) || secondPool[0];
          if (second) {
            this.drawnTogetherPair = [first.index, second.index];
            this.drawnTogetherTurns = this.getActivePlayers().length * 2;
            this.hooks.onSpellVFX(card, { casterIdx: first.index, targetIdx: second.index, chosenColor: this.activeColor });
            this.hooks.onTicker(`🔗 XÍCH BÀI! ${first.name} & ${second.name} bị liên kết 2 vòng — 1 người rút là cả hai cùng rút!`);
            this.hooks.onRender();
          }
        }
        return 1;
      }

      case 'party_pile_up': {
        await pickColorForWild('Chọn màu cho Wild Pile Up!');
        addDrawStack(val || 4, 4);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`🎉 WILD PILE UP! Chuỗi phạt tiệc tùng leo lên +${this.pendingDraw} lá!`);
        return 1;
      }

      // UNO DARE! (Action Challenges or Draw Penalty!)
      case 'dare_next': {
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        await this.runDareChallenge(nextPlayer, val || 2, caster);
        return 1;
      }

      case 'dare_target': {
        await pickColorForWild('Chọn màu cho Wild Dare!');
        const target = await pickOpponent(`🔥 WILD DARE: Chọn đối thủ nhận Thử Thách (từ chối rút +${val || 3})!`);
        if (target) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          await this.runDareChallenge(target, val || 3, caster);
        }
        return 1;
      }

      case 'dare_all': {
        await pickColorForWild('Chọn màu cho Wild House Dare!');
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: this.activeColor });
        for (const opp of activeOthers) {
          if (!this.active) break;
          await this.runDareChallenge(opp, val || 2, caster);
        }
        return 1;
      }

      // UNO ATTACK! (Motorized Card Launcher!)
      case 'attack_hit_next': {
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`💥 HIT ${val || 2}! ${nextPlayer.name} phải bấm Máy Bắn Bài ${val || 2} lần!`);
        await sleep(340);
        await this.triggerAttackLauncher(nextPlayer, val || 2, false);
        return 2;
      }

      case 'attack_target_hit': {
        await pickColorForWild('Chọn màu cho Wild Attack-Attack!');
        const target = await pickOpponent('💥 ATTACK-ATTACK: Chọn đối thủ phải bấm Máy Bắn Bài 2 lần!');
        if (target) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`💥 ATTACK-ATTACK! ${target.name} bị ép bấm Máy Bắn Bài 2 lần!`);
          await sleep(340);
          await this.triggerAttackLauncher(target, 2, false);
        }
        return 1;
      }

      case 'attack_all_hit': {
        await pickColorForWild('Chọn màu cho Wild All Hit!');
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIndices: activeOthers.map((p) => p.index), chosenColor: this.activeColor });
        this.hooks.onTicker(`💥 ALL HIT! Toàn bộ đối thủ lần lượt bấm Máy Bắn Bài!`);
        await sleep(340);
        for (const opp of activeOthers) {
          if (!this.active) break;
          await this.triggerAttackLauncher(opp, 1, false);
        }
        return 1;
      }

      case 'attack_hit_fire': {
        await pickColorForWild('Chọn màu cho Wild Hit Fire!');
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: nextActiveIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`🔥 HIT FIRE! ${nextPlayer.name} phải bấm Máy Bắn Bài liên tục tới khi máy BẮN RA BÀI!`);
        await sleep(340);
        await this.triggerAttackLauncher(nextPlayer, 1, true);
        return 2;
      }

      // UNO TRIPLE PLAY! (LED Overload & Clear!)
      case 'triple_overload': {
        await pickColorForWild('Chọn màu cho Wild LED Overload!');
        if (this.triplePiles.length) {
          const hottest = [...this.triplePiles].sort((a, b) => (b.load / b.limit) - (a.load / a.limit))[0];
          if (hottest) {
            hottest.load = Math.min(hottest.limit - 1, hottest.load + 2);
            hottest.led = 'yellow';
          }
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`🚨 LED OVERLOAD! ${caster.name} đẩy trụ đèn lên sát mức ĐỎ Quá Tải!`);
        this.hooks.onRender();
        return 1;
      }

      case 'triple_clear': {
        await pickColorForWild('Chọn màu cho Wild Reset LED!');
        this.triplePiles.forEach((p) => { p.load = 0; p.led = 'green'; });
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`💚 RESET LED! Toàn bộ 3 trụ bài hạ nhiệt về đèn XANH an toàn!`);
        this.hooks.onRender();
        return 1;
      }

      default:
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        return 1;
    }
  }

  // =========================================================================
  // UNO ATTACK LAUNCHER & UNO DARE CHALLENGE HELPERS
  // =========================================================================
  async triggerAttackLauncher(victim, presses = 1, fireUntilShoot = false) {
    if (!this.active || !victim || victim.eliminated) return;
    let totalShot = 0;
    const maxPresses = fireUntilShoot ? 5 : Math.max(1, presses);
    for (let i = 1; i <= maxPresses; i++) {
      if (!this.active || victim.eliminated) break;
      const roll = Math.random();
      const shot = (fireUntilShoot && i === maxPresses)
        ? (2 + Math.floor(Math.random() * 6))
        : (roll < 0.38 ? 0 : 2 + Math.floor(Math.random() * 7));
      this.lastLauncherShot = shot;
      if (typeof this.hooks.onLauncherFire === 'function') {
        await this.hooks.onLauncherFire(victim.index, victim.name, shot, i, maxPresses);
      }
      if (shot > 0) {
        totalShot += shot;
        await this.forceDrawCards(victim, shot, true);
        if (fireUntilShoot) break;
      } else {
        this.hooks.onTicker(`✨ CẠCH! Lần bấm ${i}/${maxPresses} — Máy Bắn Bài KHÔNG bắn! ${victim.name} thoát nạn!`);
        await sleep(360);
      }
    }
    if (totalShot > 0) {
      this.hooks.onTicker(`💥 MÁY BẮN BÀI phun thẳng ${totalShot} lá vào tay ${victim.name}!`);
    }
  }

  async runDareChallenge(victim, penalty = 2, caster = null) {
    if (!this.active || !victim || victim.eliminated) return;
    const dare = DARE_PROMPTS[Math.floor(Math.random() * DARE_PROMPTS.length)];
    let accepted = false;
    if (victim.isHuman && typeof this.hooks.onDareChallenge === 'function') {
      accepted = !!(await this.hooks.onDareChallenge(victim, dare, penalty, caster));
    } else {
      await sleep(340);
      accepted = Math.random() < 0.62;
    }
    if (!this.active) return;
    if (accepted) {
      this.hooks.onTicker(`🎉 ${victim.name} CHẤP NHẬN THỬ THÁCH "${dare.title}" — thoát phạt +${penalty} lá!`);
    } else {
      this.hooks.onTicker(`🃏 ${victim.name} từ chối thử thách "${dare.title}" và rút phạt +${penalty} lá!`);
      await this.forceDrawCards(victim, penalty, true);
    }
  }

  // =========================================================================
  // HELPERS: DRAW, SHIELD/REFLECT, MERCY KO, SWAP, ROTATE
  // =========================================================================
  buryInDiscard(card) {
    if (!card) return;
    card.rot = Math.round(Math.random() * 24 - 12);
    if (this.discardPile.length >= 1) {
      this.discardPile.splice(this.discardPile.length - 1, 0, card);
    } else {
      this.discardPile.push(card);
    }
  }

  async applyDirectDraw(target, amount, attacker = null, isBounce = false) {
    if (!this.active || !target || target.eliminated || amount <= 0) return;

    if (target.apocalypseShield > 0) {
      this.hooks.onTicker(`${target.name} có KHIÊN TẬN THẾ — vô hiệu hóa +${amount} lá!`);
      this.hooks.onShieldBlock(target.index);
      return;
    }
    if (target.shield > 0) {
      target.shield--;
      this.hooks.onTicker(`Khiên Năng Lượng của ${target.name} đỡ trọn +${amount} lá!`);
      this.hooks.onShieldBlock(target.index);
      this.hooks.onRender();
      return;
    }
    if (target.reflectReady && attacker && !isBounce && !attacker.eliminated && attacker.index !== target.index) {
      target.reflectReady = false;
      this.hooks.onTicker(`Gương Phản Đòn của ${target.name} bật ngược +${amount} lá về ${attacker.name}!`);
      await this.applyDirectDraw(attacker, amount, target, true);
      return;
    }

    await this.forceDrawCards(target, amount, true);
  }

  async forceDrawCards(player, count, checkKO = true, fromLink = false) {
    if (!player || player.eliminated || count <= 0) return;
    player.calledUno = false;
    this.hooks.onDrawFlight(player.index, count);
    for (let i = 0; i < count; i++) {
      player.hand.push(this.pullFromDeck());
    }
    this.hooks.onRender();
    if (checkKO) {
      await this.checkMercyKO(player);
    }
    // UNO PARTY! Drawn Together link: partner draws the exact same number of cards!
    if (!fromLink && this.active && this.drawnTogetherPair && this.drawnTogetherTurns > 0 && this.drawnTogetherPair.includes(player.index)) {
      const otherIdx = this.drawnTogetherPair[0] === player.index ? this.drawnTogetherPair[1] : this.drawnTogetherPair[0];
      const linked = this.players[otherIdx];
      if (linked && !linked.eliminated && !linked.teamFinished) {
        this.hooks.onTicker(`🔗 XÍCH BÀI (Drawn Together)! ${linked.name} cũng phải rút +${count} lá theo ${player.name}!`);
        await this.forceDrawCards(linked, count, checkKO, true);
      }
    }
  }

  async checkMercyKO(player) {
    if (!this.active || !player || player.eliminated) return false;
    if (player.hand.length >= this.settings.mercyLimit) {
      if (player.mercyImmunity > 0) {
        this.hooks.onTicker(`${player.name} vượt ${this.settings.mercyLimit} lá nhưng được MIỄN TỬ bảo vệ!`);
        return false;
      }
      player.eliminated = true;
      // Recycle eliminated cards back into draw pile bottom
      this.drawPile.unshift(...player.hand);
      player.hand = [];
      this.hooks.onMercyKO(player.index, player.name);
      this.hooks.onRender();
      await sleep(750);

      const alive = this.getActivePlayers();
      const aliveHumans = alive.filter((p) => p.isHuman);
      if (alive.length === 1) {
        this.declareWinner(alive[0].index, `${alive[0].name} là người sống sót duy nhất (NO MERCY KO)!`);
      } else if (aliveHumans.length === 0) {
        const leader = [...alive].sort((a, b) => a.hand.length - b.hand.length)[0];
        this.declareWinner(leader.index, `Tất cả người chơi đã bị loại bởi luật No Mercy (${this.settings.mercyLimit} lá)!`);
      }
      return true;
    }
    return false;
  }

  discardRandomFromPlayer(player, count) {
    let removed = 0;
    for (let i = 0; i < count && player.hand.length > 0; i++) {
      const idx = Math.floor(Math.random() * player.hand.length);
      const [c] = player.hand.splice(idx, 1);
      this.buryInDiscard(c);
      removed++;
    }
    return removed;
  }

  swapHands(pA, pB) {
    const tmp = pA.hand;
    pA.hand = pB.hand;
    pB.hand = tmp;
    pA.calledUno = pA.hand.length === 1;
    pB.calledUno = pB.hand.length === 1;
  }

  rotateAllHands(dir) {
    const alive = this.getActivePlayers();
    if (alive.length < 2) return;
    const snapshot = alive.map((p) => p.hand);
    alive.forEach((p, i) => {
      const fromIdx = (i - (dir >= 0 ? 1 : -1) + alive.length) % alive.length;
      p.hand = snapshot[fromIdx];
      p.calledUno = p.hand.length === 1;
    });
  }

  // =========================================================================
  // TURN LOOP & SMART AI (Supports all 14 UNO & DOS Modes!)
  // =========================================================================
  getNextActiveIndex(fromIdx, steps = 1) {
    const n = this.players.length;
    let idx = fromIdx;
    let moved = 0;
    let guard = 0;
    while (moved < steps && guard < n * 4) {
      idx = (idx + this.direction + n) % n;
      if (!this.players[idx].eliminated && !this.players[idx].teamFinished) moved++;
      guard++;
    }
    return idx;
  }

  async advanceTurn(steps = 1) {
    if (!this.active) return;
    const token = this.turnToken;
    const alive = this.getActivePlayers();
    if (alive.length <= 1) {
      if (alive.length === 1) {
        this.declareWinner(alive[0].index, `${alive[0].name} sống sót cuối cùng!`);
      }
      return;
    }

    if (steps > 0) {
      this.currentPlayerIndex = this.getNextActiveIndex(this.currentPlayerIndex, steps);
    }

    // Handle frozen players
    let freezeGuard = 0;
    const maxFreezeLoop = this.players.length + 2;
    while (this.currentPlayer.frozenTurns > 0 && freezeGuard < maxFreezeLoop) {
      const fp = this.currentPlayer;
      fp.frozenTurns--;
      this.hooks.onTicker(`${fp.name} đang bị đóng băng — mất lượt!`);
      this.hooks.onRender();
      await sleep(this.players.length >= 6 ? 480 : 620);
      if (token !== this.turnToken || !this.active) return;
      this.currentPlayerIndex = this.getNextActiveIndex(this.currentPlayerIndex, 1);
      freezeGuard++;
    }

    this.hooks.onRender();

    if (this.currentPlayer.isHuman) {
      this.busy = false;
      this.hooks.onRender();
      if (this.pendingDraw > 0) {
        const playable = this.getPlayableCards(this.currentPlayer);
        if (playable.length > 0) {
          this.hooks.onTicker(`${this.currentPlayer.name} bị dồn +${this.pendingDraw} lá! Chồng bài mạnh hơn, bật Khiên/Phản hoặc nhận phạt!`);
        } else {
          this.hooks.onTicker(`${this.currentPlayer.name} không có lá đỡ +${this.pendingDraw}! Bấm Nhận phạt hoặc bộ bài rút!`);
        }
      } else if (this.currentPlayer.isRemote) {
        this.hooks.onTicker(`Đang chờ lượt của ${this.currentPlayer.name}...`);
      }
    } else {
      this.busy = true;
      await sleep(this.players.length >= 6 ? 520 : 720);
      if (token !== this.turnToken || !this.active) return;
      await this.runBotTurn(this.currentPlayer);
    }
  }

  async runBotTurn(bot) {
    const token = this.turnToken;
    if (!this.active || bot.eliminated || bot.teamFinished) {
      this.advanceTurn(1);
      return;
    }

    try {
      const flags = this.getModeFlags();

      // DOS BOT AI: Find best Double Sum Match (preferring Double Color Match!), then Single Match!
      if (flags.isDos) {
        const moves = this.findAllDosMoves(bot.hand);
        if (moves.length > 0) {
          moves.sort((a, b) => (b.colorBonus * 10 + b.count * 4) - (a.colorBonus * 10 + a.count * 4));
          const best = moves[0];
          await this.executeDosMatch(bot.index, best.cardUids, best.centerIdx, best.colorBonus);
          return;
        }
        const drawn = this.pullFromDeck();
        bot.hand.push(drawn);
        this.hooks.onDrawFlight(bot.index, 1);
        this.hooks.onRender();
        const afterMoves = this.findAllDosMoves(bot.hand);
        if (afterMoves.length > 0) {
          afterMoves.sort((a, b) => (b.colorBonus * 10 + b.count * 4) - (a.colorBonus * 10 + a.count * 4));
          await sleep(340);
          if (token !== this.turnToken || !this.active) return;
          await this.executeDosMatch(bot.index, afterMoves[0].cardUids, afterMoves[0].centerIdx, afterMoves[0].colorBonus);
        } else {
          this.hooks.onTicker(`${bot.name} rút 1 lá DOS và qua lượt.`);
          await sleep(320);
          this.advanceTurn(1);
        }
        return;
      }

      const playable = this.getPlayableCards(bot);

      // If facing a draw stack
      if (this.pendingDraw > 0) {
        if (playable.length > 0) {
          playable.sort((a, b) => {
            if (this.pendingDraw >= 8 && a.isDefense !== b.isDefense) return a.isDefense ? -1 : 1;
            return (a.stackValue || 99) - (b.stackValue || 99);
          });
          const chosen = playable[0];
          const handIdx = bot.hand.findIndex((c) => c.uid === chosen.uid);
          await this.executePlayCard(bot.index, handIdx);
          return;
        } else {
          const amt = this.pendingDraw;
          const attackerIdx = this.lastAttackerIndex;
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onTicker(`${bot.name} không đỡ nổi và phải ôm +${amt} lá!`);
          await this.applyDirectDraw(bot, amt, attackerIdx !== null ? this.players[attackerIdx] : null);
          if (token !== this.turnToken || !this.active) return;
          await sleep(420);
          this.advanceTurn(1);
          return;
        }
      }

      // Normal bot turn (supports Flex supercharge & Triple Play safest pile selection!)
      if (playable.length > 0) {
        const chosen = this.aiPickCardToPlay(bot, playable);
        const handIdx = bot.hand.findIndex((c) => c.uid === chosen.uid);
        const playOpts = {};
        if (flags.isFlex && bot.powerGreen && (chosen.effect.startsWith('flex_') || chosen.dualColor)) {
          playOpts.useFlex = chosen.effect !== 'flex_number' ? (Math.random() < 0.7) : (chosen.color !== this.activeColor);
        }
        if (flags.isTriplePlay && this.triplePiles.length) {
          // Pick matching pile with lowest load/limit ratio (avoid Red LED overload!)
          const validPiles = this.triplePiles
            .map((p, idx) => ({ p, idx }))
            .filter(({ p }) => this.canPlayOnTriplePile(chosen, p))
            .sort((a, b) => (a.p.load / a.p.limit) - (b.p.load / b.p.limit));
          if (validPiles.length) playOpts.pileIdx = validPiles[0].idx;
        }
        await this.executePlayCard(bot.index, handIdx, null, playOpts);
        return;
      }

      // UNO ATTACK! Bot presses the motorized Card Launcher instead of drawing!
      if (flags.isAttack) {
        this.hooks.onTicker(`${bot.name} không có bài khớp — bấm Máy Bắn Bài!`);
        await sleep(320);
        await this.triggerAttackLauncher(bot, 1, false);
        if (token !== this.turnToken || !this.active) return;
        await sleep(360);
        this.advanceTurn(1);
        return;
      }

      // Bot must draw
      const maxDraws = this.settings.drawRule === 'until_playable' ? 5 : 1;
      let drawnCount = 0;
      let playableDrawn = null;
      for (let i = 0; i < maxDraws; i++) {
        const c = this.pullFromDeck();
        bot.hand.push(c);
        drawnCount++;
        this.hooks.onDrawFlight(bot.index, 1);
        this.hooks.onRender();
        if (await this.checkMercyKO(bot)) {
          this.advanceTurn(1);
          return;
        }
        if (this.canPlayCard(c, bot)) {
          playableDrawn = c;
          break;
        }
        await sleep(220);
        if (token !== this.turnToken || !this.active) return;
      }

      if (playableDrawn) {
        this.hooks.onTicker(`${bot.name} rút ${drawnCount} lá và đánh ngay!`);
        await sleep(320);
        if (token !== this.turnToken || !this.active) return;
        const idx = bot.hand.findIndex((c) => c.uid === playableDrawn.uid);
        await this.executePlayCard(bot.index, idx);
      } else {
        this.hooks.onTicker(`${bot.name} rút ${drawnCount} lá và qua lượt.`);
        await sleep(320);
        this.advanceTurn(1);
      }
    } catch (err) {
      console.error('[UNO Engine] runBotTurn error:', err);
      if (token === this.turnToken && this.active) {
        this.advanceTurn(1);
      }
    }
  }

  aiPickCardToPlay(bot, playable) {
    const someoneNearWin = this.getActivePlayers().some((p) => p.index !== bot.index && p.hand.length <= 2);
    const botNearKO = bot.hand.length >= this.settings.mercyLimit - 6;

    const scored = playable.map((c) => {
      let score = 10;
      if (c.color !== 'wild') score += 18;
      if (c.effect === 'discard_all_color') score += 30;
      if (c.effect === 'skip_everyone' || c.effect === 'extra_turn' || c.effect === 'flip_side') score += 26;
      if (botNearKO && (c.effect.includes('discard') || c.effect === 'no_mercy_reset' || c.effect === 'mercy_immunity' || c.effect.includes('swap'))) {
        score += 55;
      }
      if (someoneNearWin && (c.stackValue > 0 || c.effect.includes('steal') || c.effect.includes('swap') || c.effect.includes('freeze') || c.effect.includes('attack'))) {
        score += 40;
      }
      if (c.category === 'number') score += c.points;
      score += Math.random() * 8;
      return { c, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].c;
  }

  aiChooseBestColor(bot) {
    const pal = this.getActivePalette();
    const counts = Object.fromEntries(pal.map((c) => [c, 0]));
    (bot?.hand || []).forEach((c) => { if (counts[c.color] !== undefined) counts[c.color]++; });
    return pal.slice().sort((a, b) => counts[b] - counts[a])[0];
  }

  aiChooseDualColor(bot) {
    const pal = this.getActivePalette();
    const counts = Object.fromEntries(pal.map((c) => [c, 0]));
    (bot?.hand || []).forEach((c) => { if (counts[c.color] !== undefined) counts[c.color]++; });
    const sorted = pal.slice().sort((a, b) => counts[b] - counts[a]);
    return [sorted[0], sorted[1]];
  }

  aiChooseBestTarget(bot, candidates, eff) {
    if (eff === 'target_discard') return bot;
    const flags = this.getModeFlags();
    let others = candidates.filter((p) => p.index !== bot.index);
    if (flags.isTeams) {
      const enemies = others.filter((p) => p.teamId !== bot.teamId);
      if (enemies.length) others = enemies;
    }
    const list = others.length ? others : candidates;
    return [...list].sort((a, b) => a.hand.length - b.hand.length)[0];
  }

  // =========================================================================
  // VICTORY & SCORING (Supports Solo, Mercy, Teams 2v2 & DOS!)
  // =========================================================================
  declareWinner(winnerIdx, reason) {
    if (!this.active) return;
    this.active = false;
    this.busy = true;
    this.winnerIndex = winnerIdx;
    this.winReason = reason;
    const flags = this.getModeFlags();
    const winner = this.players[winnerIdx];
    const winTeamId = flags.isTeams ? winner?.teamId : null;

    let totalPoints = 0;
    const standings = this.players.map((p) => {
      const handPts = p.eliminated ? 250 : p.hand.reduce((acc, c) => acc + (c.points || 10), 0);
      const isWinMember = flags.isTeams ? (p.teamId === winTeamId) : (p.index === winnerIdx);
      if (!isWinMember) totalPoints += handPts;
      return {
        index: p.index,
        name: p.name,
        teamId: p.teamId ?? null,
        isHuman: p.isHuman,
        eliminated: p.eliminated,
        cardsLeft: p.hand.length,
        points: handPts,
        isWinner: isWinMember
      };
    });

    const multMap = {
      no_mercy_classic: 2, uno_classic: 2, scifi_neon: 4, uno_all_wild: 5, uno_teams: 5,
      uno_dare: 5, uno_flip: 6, uno_flex: 6, dos_classic: 6, uno_attack: 7,
      uno_triple_play: 7, uno_party: 8, wild_madness: 8, no_mercy_plus: 10
    };
    const coinReward = Math.max(200, Math.round(totalPoints * (multMap[this.settings.deckMode] || 5) * 0.45));

    this.hooks.onGameOver({
      winner,
      winnerTeamId: winTeamId,
      isHumanWin: flags.isTeams ? (this.players[0]?.teamId === winTeamId) : (winnerIdx === 0),
      reason,
      points: totalPoints,
      coinReward,
      standings
    });
  }
}
