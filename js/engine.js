// ============================================================================
// UNO!™ NO MERCY PLUS — Complete Game Rules Engine & Smart AI
// Implements all 238 cards, Mercy 25-card KO, Progressive Stacking,
// 0-Rotate, 7-Swap, Shields, Reflects, Freeze, Color Lock, Dual Color, & AI
// ============================================================================

import { buildDeck, CARD_BACKS } from './cards-data.js';
import { sfx } from './audio.js';

export const COLORS = ['red', 'yellow', 'blue', 'green'];
export const COLOR_NAMES_VI = {
  red: 'ĐỎ',
  yellow: 'VÀNG',
  blue: 'XANH DƯƠNG',
  green: 'XANH LÁ'
};

export const BOT_PROFILES = [
  { id: 'bot_1', name: 'Xiana', vip: 'VIP 3', avatar: 'xiana', style: 'aggressive' },
  { id: 'bot_2', name: 'Hậu', vip: 'VIP 5', avatar: 'hau', style: 'tactical' },
  { id: 'bot_3', name: 'RiSa', vip: 'VIP 6', avatar: 'risa', style: 'chaotic' },
  { id: 'bot_4', name: 'Kaito', vip: 'VIP 7', avatar: 'kaito', style: 'aggressive' },
  { id: 'bot_5', name: 'Mina', vip: 'VIP 4', avatar: 'mina', style: 'tactical' },
  { id: 'bot_6', name: 'Bảo', vip: 'VIP 8', avatar: 'bao', style: 'chaotic' },
  { id: 'bot_7', name: 'Linh', vip: 'VIP 9', avatar: 'linh', style: 'aggressive' }
];

export const SEAT_LAYOUTS = {
  2: ['bottom', 'top'],
  3: ['bottom', 'left', 'right'],
  4: ['bottom', 'left', 'top', 'right'],
  5: ['bottom', 'left', 'top-left', 'top-right', 'right'],
  6: ['bottom', 'left', 'top-left', 'top', 'top-right', 'right'],
  7: ['bottom', 'left-low', 'left-high', 'top-left', 'top-right', 'right-high', 'right-low'],
  8: ['bottom', 'left-low', 'left-high', 'top-left', 'top', 'top-right', 'right-high', 'right-low']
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
    this.nextAttackMultiplier = 1;
    this.activeDecreeLabel = null;
    this.catchableBotIndex = null;
    this.winnerIndex = null;
    this.winReason = '';
    this.turnToken = 0;
    this.matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    this.stateSeq = 0;
  }

  get cardBackImg() {
    return CARD_BACKS[this.settings.cardBack] || CARD_BACKS.Card_Back_Rainbow;
  }

  get topCard() {
    return this.discardPile[this.discardPile.length - 1] || null;
  }

  get currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  getActivePlayers() {
    return this.players.filter((p) => !p.eliminated);
  }

  exportSnapshot() {
    return {
      matchId: this.matchId,
      stateSeq: ++this.stateSeq,
      active: this.active,
      busy: this.busy,
      settings: this.settings,
      currentPlayerIndex: this.currentPlayerIndex,
      direction: this.direction,
      activeColor: this.activeColor,
      secondaryColor: this.secondaryColor,
      colorLockTurns: this.colorLockTurns,
      pendingDraw: this.pendingDraw,
      lastStackValue: this.lastStackValue,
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
  // MATCH START (Supports both Quick Match & Creative Room custom rosters)
  // =========================================================================
  async startMatch(config = {}) {
    this.resetState();
    const { roster, ...restCfg } = config;
    this.settings = { ...this.settings, ...restCfg };
    this.active = true;
    this.busy = true;
    const token = ++this.turnToken;

    if (Array.isArray(roster) && roster.length >= 2) {
      const trimmed = roster.slice(0, 8);
      const seats = SEAT_LAYOUTS[trimmed.length] || SEAT_LAYOUTS[8];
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
      const count = Math.max(2, Math.min(8, Number(this.settings.playerCount) || 4));
      this.settings.playerCount = count;
      const seats = SEAT_LAYOUTS[count] || SEAT_LAYOUTS[4];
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

    // Build & shuffle deck (auto-scale to 2-deck shoe for large 5-8 player tables!)
    const deckCopies = (this.players.length >= 6 || (this.players.length >= 5 && this.settings.deckMode === 'no_mercy_classic')) ? 2 : 1;
    this.drawPile = buildDeck(this.settings.deckMode, deckCopies);

    // Pick a clean non-wild colored number card as opening top card
    let starterIdx = this.drawPile.findIndex((c) => c.category === 'number' && c.value !== '0' && c.value !== '7');
    if (starterIdx < 0) starterIdx = 0;
    const [starter] = this.drawPile.splice(starterIdx, 1);
    starter.rot = Math.round(Math.random() * 14 - 7);
    this.discardPile = [starter];
    this.activeColor = starter.color === 'wild' ? COLORS[Math.floor(Math.random() * 4)] : starter.color;

    // Deal startCards (Creative Room configurable: 5 / 7 / 10!)
    const startCards = Math.max(3, Math.min(12, Number(this.settings.startCards) || 7));
    for (let r = 0; r < startCards; r++) {
      for (const p of this.players) {
        p.hand.push(this.pullFromDeck());
      }
    }

    this.currentPlayerIndex = 0;
    this.hooks.onRender();
    this.hooks.onTicker(`Trận đấu ${this.players.length} người bắt đầu! Lượt của ${this.players[0].name}!`);

    const dealStagger = this.players.length >= 6 ? 70 : 105;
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
      // Emergency fresh replenishment if table holds massive 50+ card hands
      this.drawPile = buildDeck(this.settings.deckMode);
    }
    return this.drawPile.pop();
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
  // PLAYABILITY CHECK (Supports Creative Room stackMode: standard | any | off)
  // =========================================================================
  canPlayCard(card, player) {
    if (!this.active || !card || !player || player.eliminated) return false;
    if (this.pendingDraw > 0) {
      if (card.isDefense) return true;
      if (this.settings.stackMode === 'off') return false;
      if (this.settings.stackMode === 'any' && card.stackValue > 0) return true;
      if (card.stackValue > 0 && card.stackValue >= this.lastStackValue) return true;
      return false;
    }

    if (card.color === 'wild') return true;
    if (card.color === this.activeColor) return true;
    if (this.secondaryColor && card.color === this.secondaryColor) return true;
    const top = this.topCard;
    if (top && card.value === top.value) return true;
    return false;
  }

  getPlayableCards(player) {
    return player.hand.filter((c) => this.canPlayCard(c, player));
  }

  // =========================================================================
  // HUMAN ACTIONS (Works for both Local Host seat 0 & Remote Friend seats!)
  // =========================================================================
  async humanPlayCard(cardUid, sourceElement = null, seatIdx = 0) {
    if (!this.active || this.busy || this.currentPlayerIndex !== seatIdx) return;
    const human = this.players[seatIdx];
    if (!human || !human.isHuman) return;
    const idx = human.hand.findIndex((c) => c.uid === cardUid);
    if (idx < 0) return;
    const card = human.hand[idx];
    if (!this.canPlayCard(card, human)) {
      if (seatIdx === 0) sfx.skip();
      return;
    }
    await this.executePlayCard(seatIdx, idx, sourceElement);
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
  }

  async humanAcceptPenalty(seatIdx = 0) {
    if (!this.active || this.busy || this.currentPlayerIndex !== seatIdx || this.pendingDraw <= 0) return;
    this.busy = true;
    const amount = this.pendingDraw;
    const attackerIdx = this.lastAttackerIndex;
    this.pendingDraw = 0;
    this.lastStackValue = 0;
    this.lastAttackerIndex = null;

    await this.applyDirectDraw(this.players[seatIdx], amount, attackerIdx !== null ? this.players[attackerIdx] : null);
    if (!this.active) return;
    await sleep(420);
    this.advanceTurn(1);
  }

  humanCallUno(seatIdx = 0) {
    if (!this.active) return;
    const human = this.players[seatIdx];
    if (human && human.hand.length <= 2 && !human.calledUno) {
      human.calledUno = true;
      this.hooks.onUnoBurst(human.name);
      this.hooks.onTicker(`${human.name} ĐÃ HÔ UNO! Chỉ còn 1 bước tới chiến thắng!`);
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
    const order = { red: 0, yellow: 1, green: 2, blue: 3, wild: 4 };
    const p = this.players[seatIdx];
    if (!p) return;
    p.hand.sort((a, b) => {
      if (order[a.color] !== order[b.color]) return order[a.color] - order[b.color];
      return a.id - b.id;
    });
    if (seatIdx === 0) sfx.click();
    this.hooks.onRender();
  }

  // =========================================================================
  // CORE CARD EXECUTION (All 238 Cards!)
  // =========================================================================
  async executePlayCard(playerIdx, handIndex, sourceElement = null) {
    const token = this.turnToken;
    this.busy = true;
    const player = this.players[playerIdx];
    const [card] = player.hand.splice(handIndex, 1);
    card.rot = Math.round(Math.random() * 22 - 11);

    // Clear catchable bot window once someone plays
    this.catchableBotIndex = null;

    // Fly card to discard pile
    sfx.cardPlay();
    await this.hooks.onPlayCardFlight(playerIdx, card, sourceElement);
    if (token !== this.turnToken || !this.active) return;

    const prevTopEffectCard = this.lastPlayedEffectCard;
    this.discardPile.push(card);

    // Update active color if colored card (unless Color Lock is active)
    if (card.color !== 'wild') {
      if (this.colorLockTurns <= 0) {
        this.activeColor = card.color;
        this.secondaryColor = null;
      }
    }

    // Track last played non-copy card for Copy Last Play / Copy & Double
    if (card.effect !== 'copy_last') {
      this.lastPlayedEffectCard = card;
    }

    this.hooks.onRender();

    // Check UNO shout status
    if (player.hand.length === 1) {
      if (player.isHuman) {
        if (!player.calledUno) {
          this.hooks.onTicker('BẤM NÚT UNO! NGAY trước khi bị bắt lỗi!');
        }
      } else {
        // Bots remember 80% of the time; 20% chance player can catch them!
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

    // Immediate Win Check if hand hit 0!
    if (player.hand.length === 0) {
      this.hooks.onSpellVFX(card, { casterIdx: playerIdx, chosenColor: this.activeColor });
      await sleep(550);
      this.declareWinner(playerIdx, `${player.name} đã đánh hết toàn bộ bài trên tay!`);
      return;
    }

    // Resolve card effect & determine turn step
    let step = await this.resolveCardEffect(player, card, prevTopEffectCard, 1);
    if (token !== this.turnToken || !this.active) return;

    // Re-check win if discard effect emptied player's hand!
    if (player.hand.length === 0) {
      await sleep(450);
      this.declareWinner(playerIdx, `${player.name} đã xả sạch toàn bộ bài trên tay!`);
      return;
    }

    // Re-check survivor victory
    const alive = this.getActivePlayers();
    if (alive.length === 1) {
      this.declareWinner(alive[0].index, `${alive[0].name} là người sống sót cuối cùng (NO MERCY)!`);
      return;
    }

    // Decrement caster's round-based buffs
    if (player.apocalypseShield > 0) player.apocalypseShield--;
    if (player.mercyImmunity > 0) player.mercyImmunity--;
    if (player.faceUpTurns > 0) player.faceUpTurns--;
    if (this.colorLockTurns > 0) this.colorLockTurns--;

    await sleep(card.color === 'wild' ? 620 : 320);
    if (token !== this.turnToken || !this.active) return;

    // Extra turn check
    if (player.extraTurns > 0 && !player.eliminated) {
      player.extraTurns--;
      this.hooks.onTicker(`⏩ ${player.name} nhận thêm lượt đánh liên tiếp!`);
      this.advanceTurn(0);
    } else {
      this.advanceTurn(step);
    }
  }

  // =========================================================================
  // EFFECT RESOLVER (Every single effect in CARD_CATALOG!)
  // =========================================================================
  async resolveCardEffect(caster, card, prevCard, powerMult = 1) {
    const eff = card.effect;
    const rawParam = typeof card.param === 'number' ? card.param : 0;
    const roomPower = card.stackValue > 0 ? (Number(this.settings.spellPowerMult) || 1) : 1;
    const mult = powerMult * roomPower * (this.nextAttackMultiplier > 1 && card.stackValue > 0 ? this.nextAttackMultiplier : 1);
    if (card.stackValue > 0 && this.nextAttackMultiplier > 1) {
      this.nextAttackMultiplier = 1;
    }
    const val = Math.round(rawParam * mult);
    const activeOthers = this.players.filter((p) => !p.eliminated && p.index !== caster.index);

    const pickColorForWild = async (promptText) => {
      if (this.colorLockTurns > 0) return this.activeColor;
      const chosen = caster.isHuman
        ? await this.hooks.onPickColor(promptText || 'Chọn màu mới cho bàn đấu', caster)
        : this.aiChooseBestColor(caster);
      this.activeColor = chosen;
      this.secondaryColor = null;
      return chosen;
    };

    const pickOpponent = async (promptText, allowSelf = false) => {
      const candidates = allowSelf
        ? this.players.filter((p) => !p.eliminated)
        : activeOthers;
      if (candidates.length === 0) return null;
      if (candidates.length === 1) return candidates[0];
      if (caster.isHuman) {
        const chosenIdx = await this.hooks.onPickTarget(promptText, candidates.map((p) => p.index), caster);
        return this.players[chosenIdx] || candidates[0];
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
        const target = await pickOpponent(`Chọn đối thủ để Đổi Bài & tặng +${val} lá!`);
        if (target) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.swapHands(caster, target);
          this.hooks.onRender();
          await sleep(320);
          await this.applyDirectDraw(target, val, caster);
          this.hooks.onTicker(`${caster.name} tráo bài với ${target.name} và giáng +${val} lá!`);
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
        const lastPlayer = [...this.getActivePlayers()].sort((a, b) => b.hand.length - a.hand.length)[0];
        const target = await pickOpponent('Chọn 1 người sẽ bị tráo bài với người nhiều bài nhất!', true);
        if (target && lastPlayer && target.index !== lastPlayer.index) {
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
          this.pendingDraw = 0; this.lastStackValue = 0;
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
        const thirdIdx = this.getNextActiveIndex(caster.index, 3);
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: thirdIdx, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} bỏ 2 lượt và dồn +${this.pendingDraw} lá vào ${this.players[thirdIdx].name}!`);
        return 3;
      }

      case 'target_draw':
      case 'target_draw_skip': {
        await pickColorForWild(`Chọn màu cho đòn Chỉ Định +${val}!`);
        const target = await pickOpponent(`Chọn mục tiêu nhận đòn +${val} lá!`);
        if (target) {
          const totalAmt = val + this.pendingDraw;
          this.pendingDraw = 0; this.lastStackValue = 0; this.lastAttackerIndex = null;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          await sleep(360);
          await this.applyDirectDraw(target, totalAmt, caster);
          if (eff === 'target_draw_skip' && !target.eliminated) {
            target.frozenTurns = Math.max(target.frozenTurns, 1);
          }
          this.hooks.onTicker(`${caster.name} bắn tỉa ${target.name} với +${totalAmt} lá!`);
        }
        return 1;
      }

      case 'random_target_draw': {
        await pickColorForWild('Chọn màu cho Xổ Số +1~10');
        const roll = 1 + Math.floor(Math.random() * 10);
        const victim = activeOthers[Math.floor(Math.random() * activeOthers.length)];
        if (victim) {
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: victim.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`Xổ số định mệnh gọi tên ${victim.name}: +${roll} lá!`);
          await sleep(420);
          await this.applyDirectDraw(victim, roll, caster);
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
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} nhận HÀO QUANG MIỄN TỬ (không bị loại 25 lá trong 3 vòng)!`);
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
        toDump.forEach((c) => { c.rot = Math.round(Math.random() * 24 - 12); this.discardPile.push(c); });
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
          toDump.forEach((c) => this.discardPile.push(c));
          dumped = toDump.length;
        }
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} xả sạch ${dumped} lá số ${bestNum || ''}!`);
        this.hooks.onRender();
        return 1;
      }

      case 'discard_all_actions': {
        await pickColorForWild('Chọn màu sau khi Xả Hết Bài Chức Năng');
        const toDump = caster.hand.filter((c) => c.category === 'action');
        caster.hand = caster.hand.filter((c) => c.category !== 'action');
        toDump.forEach((c) => this.discardPile.push(c));
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        this.hooks.onTicker(`${caster.name} xả sạch ${toDump.length} lá hành động có màu!`);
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
          dump.forEach((c) => this.discardPile.push(c));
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
          const removed = this.discardRandomFromPlayer(target, val);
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
          if (eff === 'steal_skip') target.frozenTurns += 1;
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} cướp ${cnt} lá từ ${target.name}${eff === 'steal_skip' ? ' & khóa lượt!' : '!'}`);
          this.hooks.onRender();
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
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} cướp ${stolen.length} lá phép từ ${target.name}!`);
          this.hooks.onRender();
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
          this.hooks.onSpellVFX(card, { casterIdx: caster.index, targetIdx: target.index, chosenColor: this.activeColor });
          this.hooks.onTicker(`${caster.name} đoạt lấy ${cnt} lá từ ${target.name}!`);
          this.hooks.onRender();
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
          while (p.hand.length > 7) this.discardPile.push(p.hand.pop());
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
          if ((want === 'wild' && c.color === 'wild') || c.value === want) break;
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
        await pickColorForWild('Chọn màu cho Sao Chép Chiêu Trước');
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        if (prevCard && prevCard.effect !== 'number' && prevCard.effect !== 'copy_last') {
          const copyMult = val >= 2 ? 2 : 1;
          this.hooks.onTicker(`${caster.name} sao chép [${prevCard.viName}]${copyMult > 1 ? ' (NHÂN ĐÔI x2!)' : ''}!`);
          await sleep(450);
          return await this.resolveCardEffect(caster, { ...prevCard, color: this.activeColor }, null, copyMult);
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
        const pair = caster.isHuman
          ? await this.hooks.onPickDualColor(caster)
          : this.aiChooseDualColor(caster);
        this.activeColor = pair[0];
        this.secondaryColor = pair[1];
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: pair[0] });
        this.hooks.onTicker(`SONG MÀU! Đánh được cả ${COLOR_NAMES_VI[pair[0]]} lẫn ${COLOR_NAMES_VI[pair[1]]}!`);
        return 1;
      }

      case 'custom_rule': {
        await pickColorForWild('Chọn màu cho Sắc Lệnh Tự Chọn');
        const decree = caster.isHuman
          ? await this.hooks.onPickDecree(CUSTOM_DECREES, caster)
          : CUSTOM_DECREES[Math.floor(Math.random() * CUSTOM_DECREES.length)];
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

      default:
        this.hooks.onSpellVFX(card, { casterIdx: caster.index, chosenColor: this.activeColor });
        return 1;
    }
  }

  // =========================================================================
  // HELPERS: DRAW, SHIELD/REFLECT, MERCY KO, SWAP, ROTATE
  // =========================================================================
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

  async forceDrawCards(player, count, checkKO = true) {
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
      this.discardPile.push(c);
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
  // TURN LOOP & SMART AI
  // =========================================================================
  getNextActiveIndex(fromIdx, steps = 1) {
    const n = this.players.length;
    let idx = fromIdx;
    let moved = 0;
    let guard = 0;
    while (moved < steps && guard < n * 4) {
      idx = (idx + this.direction + n) % n;
      if (!this.players[idx].eliminated) moved++;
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
      await sleep(this.players.length >= 6 ? 560 : 740);
      if (token !== this.turnToken || !this.active) return;
      await this.runBotTurn(this.currentPlayer);
    }
  }

  async runBotTurn(bot) {
    const token = this.turnToken;
    if (!this.active || bot.eliminated) {
      this.advanceTurn(1);
      return;
    }

    const playable = this.getPlayableCards(bot);

    // If facing a draw stack
    if (this.pendingDraw > 0) {
      if (playable.length > 0) {
        // Prefer defense/reflect if stack is huge, else stack draw card!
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

    // Normal bot turn
    if (playable.length > 0) {
      const chosen = this.aiPickCardToPlay(bot, playable);
      const handIdx = bot.hand.findIndex((c) => c.uid === chosen.uid);
      await this.executePlayCard(bot.index, handIdx);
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
  }

  aiPickCardToPlay(bot, playable) {
    // Score cards smartly: save huge Wilds if normal card works, unleash attack if someone is near UNO!
    const someoneNearWin = this.players.some((p) => !p.eliminated && p.index !== bot.index && p.hand.length <= 2);
    const botNearKO = bot.hand.length >= this.settings.mercyLimit - 6;

    const scored = playable.map((c) => {
      let score = 10;
      if (c.color !== 'wild') score += 18; // conserve wilds when colored card works
      if (c.effect === 'discard_all_color') score += 30;
      if (c.effect === 'skip_everyone' || c.effect === 'extra_turn') score += 26;
      if (botNearKO && (c.effect.includes('discard') || c.effect === 'no_mercy_reset' || c.effect === 'mercy_immunity' || c.effect.includes('swap'))) {
        score += 55;
      }
      if (someoneNearWin && (c.stackValue > 0 || c.effect.includes('steal') || c.effect.includes('swap') || c.effect.includes('freeze'))) {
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
    const counts = { red: 0, yellow: 0, blue: 0, green: 0 };
    bot.hand.forEach((c) => { if (counts[c.color] !== undefined) counts[c.color]++; });
    return COLORS.slice().sort((a, b) => counts[b] - counts[a])[0];
  }

  aiChooseDualColor(bot) {
    const counts = { red: 0, yellow: 0, blue: 0, green: 0 };
    bot.hand.forEach((c) => { if (counts[c.color] !== undefined) counts[c.color]++; });
    const sorted = COLORS.slice().sort((a, b) => counts[b] - counts[a]);
    return [sorted[0], sorted[1]];
  }

  aiChooseBestTarget(bot, candidates, eff) {
    // For helpful effects (target_discard), pick self!
    if (eff === 'target_discard') return bot;
    // Otherwise target the opponent with fewest cards (biggest threat) or closest to KO
    const others = candidates.filter((p) => p.index !== bot.index);
    const list = others.length ? others : candidates;
    if (eff.includes('swap')) {
      return [...list].sort((a, b) => a.hand.length - b.hand.length)[0];
    }
    return [...list].sort((a, b) => a.hand.length - b.hand.length)[0];
  }

  // =========================================================================
  // VICTORY & SCORING (UNO No Mercy official scoring + Coin rewards!)
  // =========================================================================
  declareWinner(winnerIdx, reason) {
    if (!this.active) return;
    this.active = false;
    this.busy = true;
    this.winnerIndex = winnerIdx;
    this.winReason = reason;

    let totalPoints = 0;
    const standings = this.players.map((p) => {
      const handPts = p.eliminated ? 250 : p.hand.reduce((acc, c) => acc + (c.points || 10), 0);
      if (p.index !== winnerIdx) totalPoints += handPts;
      return {
        index: p.index,
        name: p.name,
        isHuman: p.isHuman,
        eliminated: p.eliminated,
        cardsLeft: p.hand.length,
        points: handPts,
        isWinner: p.index === winnerIdx
      };
    });

    const multMap = { no_mercy_classic: 2, scifi_neon: 4, wild_madness: 8, no_mercy_plus: 10 };
    const coinReward = Math.max(200, Math.round(totalPoints * (multMap[this.settings.deckMode] || 4) * 0.45));

    this.hooks.onGameOver({
      winner: this.players[winnerIdx],
      isHumanWin: winnerIdx === 0,
      reason,
      points: totalPoints,
      coinReward,
      standings
    });
  }
}
