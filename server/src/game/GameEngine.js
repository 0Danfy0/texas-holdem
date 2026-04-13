/**
 * GameEngine.js — 核心游戏逻辑 + 状态机 + 倒计时
 */

const { Deck } = require('./Deck');
const { evaluate, compare } = require('./HandEvaluator');
const { Room } = require('./Room');

const PHASES = ['waiting', 'preflop', 'flop', 'turn', 'river', 'showdown'];

// 双层倒计时配置（秒）
const TIMER_SINGLE = 10;
const TIMER_ACCUM = 20;

class GameEngine {
  constructor(room, emitFn) {
    this.room = room;
    this.emit = emitFn; // (event, data) => void

    this._timer = null;
    this._timerRemaining = 0;
    this._accumUsed = false;
    this._tickInterval = null;
  }

  // ─── 计时器 ───────────────────────────────────────────

  startTimer(onTimeout) {
    this._accumUsed = false;
    this._timerRemaining = TIMER_SINGLE;
    this._clearTimer();

    this._tickInterval = setInterval(() => {
      this._timerRemaining -= 1;
      this.emit('timer:tick', { remaining: this._timerRemaining, accumUsed: false });

      if (this._timerRemaining <= 0) {
        clearInterval(this._tickInterval);
        // 切换到累计计时
        this._accumUsed = true;
        this._timerRemaining = TIMER_ACCUM;

        this._tickInterval = setInterval(() => {
          this._timerRemaining -= 1;
          this.emit('timer:tick', { remaining: this._timerRemaining, accumUsed: true });

          if (this._timerRemaining <= 0) {
            this._clearTimer();
            this.emit('timer:tick', { remaining: 0, accumUsed: true });
            onTimeout();
          }
        }, 1000);
      }
    }, 1000);
  }

  stopTimer() {
    this._clearTimer();
  }

  _clearTimer() {
    if (this._tickInterval) {
      clearInterval(this._tickInterval);
      this._tickInterval = null;
    }
  }

  // ─── 游戏流程 ───────────────────────────────────────────

  startGame() {
    const { players } = this.room;
    if (players.length < 2) return { error: '需要至少2名玩家' };
    if (players.some(p => p.chips <= 0)) return { error: '所有玩家需要有筹码' };

    // 重置玩家状态
    for (const p of players) {
      p.holeCards = [];
      p.isFold = false;
      p.isAllIn = false;
      p.totalBet = 0;
    }
    this.room.pot = 0;
    this.room.bets = {};
    this.room.communityCards = [];
    this.room.phaseBets = [];
    this.room.winner = null;
    this.room.pots = [];

    // 移动庄家
    this.room.dealerIndex = (this.room.dealerIndex + 1) % players.length;

    // 发底牌
    const deck = new Deck();
    deck.shuffle();
    for (const p of players) {
      p.holeCards = deck.deal(2);
    }
    this.room.deck = deck;

    this._setPhase('preflop');

    // 小盲
    const sbIdx = this._nextActive(this.room.dealerIndex);
    const bbIdx = this._nextActive(sbIdx);
    const players2 = this.room.players;
    const sb = players2[sbIdx];
    const bb = players2[bbIdx];

    const sbAmt = this.room.smallBlind;
    const bbAmt = this.room.bigBlind;

    this._bet(sb.id, sbAmt);
    this._bet(bb.id, bbAmt);

    this.room.currentBet = bbAmt;
    this.room.currentPlayerIndex = this._nextActive(bbIdx);

    this._broadcast();
    this._startAction();

    return { ok: true };
  }

  _setPhase(phase) {
    this.room.phase = phase;
  }

  // ─── 下注逻辑 ───────────────────────────────────────────

  /**
   * 玩家执行动作
   * @param {string} playerId
   * @param {string} action 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'allin'
   * @param {number} amount 下注金额（仅bet/raise时需要）
   */
  action(playerId, action, amount = 0) {
    const playerIdx = this.room.players.findIndex(p => p.id === playerId);
    if (playerIdx === -1) return { error: '玩家不存在' };
    if (playerIdx !== this.room.currentPlayerIndex) return { error: '还没轮到你' };
    if (this.room.phase === 'showdown' || this.room.phase === 'waiting') {
      return { error: '游戏未在进行' };
    }

    this.stopTimer();

    const player = this.room.players[playerIdx];

    switch (action) {
      case 'fold':
        player.isFold = true;
        break;
      case 'check':
        if (this.room.currentBet > (this.room.bets[playerId] || 0)) {
          return { error: '无法check，需要跟注' };
        }
        break;
      case 'call':
        return this._call(player, playerIdx);
      case 'bet':
        return this._bet(playerId, amount, playerIdx);
      case 'raise':
        return this._raise(playerId, amount, playerIdx);
      case 'allin':
        return this._allin(player, playerIdx);
      default:
        return { error: '未知动作' };
    }

    this._broadcast();
    this._advance();
    return { ok: true };
  }

  _call(player, playerIdx) {
    const owed = this.room.currentBet - (this.room.bets[player.id] || 0);
    const actual = Math.min(owed, player.chips);
    this._bet(player.id, actual, playerIdx);
    this._broadcast();
    this._advance();
    return { ok: true };
  }

  _bet(playerId, amount, playerIdx = -1) {
    if (playerIdx === -1) playerIdx = this.room.players.findIndex(p => p.id === playerId);
    const player = this.room.players[playerIdx];
    const actual = Math.min(amount, player.chips);
    player.chips -= actual;
    this.room.bets[playerId] = (this.room.bets[playerId] || 0) + actual;
    this.room.pot += actual;
    player.totalBet += actual;
    if (player.chips === 0) player.isAllIn = true;
    return { ok: true };
  }

  _raise(playerId, amount, playerIdx) {
    // raise 到的总额 = 当前下注 + 增量（amount = raise后的总下注额相对于当前bet的增量）
    const totalBet = this.room.currentBet + amount;
    const player = this.room.players[playerIdx];
    const owed = totalBet - (this.room.bets[playerId] || 0);
    const actual = Math.min(owed, player.chips);
    this._bet(playerId, actual, playerIdx);
    this.room.currentBet = (this.room.bets[playerId] || 0);
    return { ok: true };
  }

  _allin(player, playerIdx) {
    const actual = player.chips;
    this._bet(player.id, actual, playerIdx);
    // 如果 all-in 金额超过 currentBet，则提升 currentBet
    const myBet = this.room.bets[player.id] || 0;
    if (myBet > this.room.currentBet) {
      this.room.currentBet = myBet;
    }
    return { ok: true };
  }

  // ─── 回合推进 ───────────────────────────────────────────

  _advance() {
    const active = this._getActivePlayers();
    const playing = this._getPlayingPlayers();

    // 只有一个人没fold → 提前赢
    if (playing.length === 1) {
      const winner = playing[0];
      winner.chips += this.room.pot;
      this.room.pot = 0;
      this._setPhase('showdown');
      this.room.winner = { playerId: winner.id, type: 'default' };
      this._broadcast();
      this._emitShow();
      return;
    }

    // 检查当前轮是否结束（所有活跃玩家已下注到 currentBet）
    if (this._isRoundComplete()) {
      this._nextRound();
      return;
    }

    this._startAction();
  }

  _isRoundComplete() {
    const playing = this._getPlayingPlayers();
    if (playing.length === 0) return true;
    const bet = this.room.currentBet;
    return playing.every(p => {
      const myBet = this.room.bets[p.id] || 0;
      return myBet >= bet;
    });
  }

  _startAction() {
    const active = this._getActivePlayers();
    if (active.length === 0) return;
    if (active.length === 1) {
      // 提前赢
      const winner = active[0];
      winner.chips += this.room.pot;
      this.room.pot = 0;
      this._setPhase('showdown');
      this.room.winner = { playerId: winner.id, type: 'default' };
      this._broadcast();
      this._emitShow();
      return;
    }

    // 找到当前玩家
    let idx = this.room.currentPlayerIndex;
    let attempts = 0;
    while (attempts < this.room.players.length) {
      const p = this.room.players[idx];
      if (!p.isFold && p.chips > 0) {
        this.room.currentPlayerIndex = idx;
        break;
      }
      idx = (idx + 1) % this.room.players.length;
      attempts++;
    }

    this._broadcast();

    this.startTimer(() => {
      // 超时托管 → 自动 fold
      const cp = this.room.players[this.room.currentPlayerIndex];
      if (cp && !cp.isFold) {
        cp.isFold = true;
        this._broadcast();
        this._advance();
      }
    });
  }

  _nextRound() {
    // 清零当前轮下注
    this.room.bets = {};
    this.room.currentBet = 0;

    switch (this.room.phase) {
      case 'preflop': {
        const deck = this.room.deck;
        const flop = deck.deal(3);
        this.room.communityCards.push(...flop);
        this._setPhase('flop');
        break;
      }
      case 'flop': {
        const deck = this.room.deck;
        this.room.communityCards.push(...deck.deal(1));
        this._setPhase('turn');
        break;
      }
      case 'turn': {
        const deck = this.room.deck;
        this.room.communityCards.push(...deck.deal(1));
        this._setPhase('river');
        break;
      }
      case 'river': {
        this._setPhase('showdown');
        this._resolveShowdown();
        return;
      }
      default:
        return;
    }

    this._broadcast();
    this._startAction();
  }

  // ─── 摊牌结算 ───────────────────────────────────────────

  _resolveShowdown() {
    const playing = this._getPlayingPlayers();
    if (playing.length === 0) {
      // 没人了，回到 waiting
      this._setPhase('waiting');
      this._broadcast();
      return;
    }

    // 找出最优手牌
    let bestHand = null;
    let winners = [];

    for (const p of playing) {
      const hand = evaluate(p.holeCards, this.room.communityCards);
      p._hand = hand; // 临时挂载，用于显示
      const cmp = compare(hand, bestHand);
      if (cmp > 0) {
        bestHand = hand;
        winners = [p];
      } else if (cmp === 0) {
        winners.push(p);
      }
    }

    // 平分底池
    const winAmount = Math.floor(this.room.pot / winners.length);
    const remainder = this.room.pot - winAmount * winners.length;
    winners.forEach((w, i) => {
      w.chips += winAmount + (i < remainder ? 1 : 0);
    });
    this.room.pot = 0;

    this.room.winner = {
      playerIds: winners.map(p => p.id),
      bestHand: winners[0]._hand,
    };

    this._broadcast();
    this._emitShow();

    // 5秒后回 waiting
    setTimeout(() => {
      this._setPhase('waiting');
      this._broadcast();
    }, 8000);
  }

  _emitShow() {
    const showData = this.room.players.map(p => ({
      id: p.id,
      name: p.name,
      holeCards: p.holeCards,
      hand: p._hand || null,
      netChange: p.chips - this.room.startingChips, // 显示盈亏
    }));
    this.emit('game:showdown', { players: showData });
  }

  // ─── 辅助 ──────────────────────────────────────────────

  _getActivePlayers() {
    return this.room.players.filter(p => !p.isFold && p.chips > 0);
  }

  _getPlayingPlayers() {
    return this.room.players.filter(p => !p.isFold);
  }

  _nextActive(fromIdx) {
    const len = this.room.players.length;
    let idx = (fromIdx + 1) % len;
    let attempts = 0;
    while (attempts < len) {
      const p = this.room.players[idx];
      if (!p.isFold) return idx;
      idx = (idx + 1) % len;
      attempts++;
    }
    return -1;
  }

  _broadcast() {
    this.emit('game:state', this.room.serializePublic());
  }
}

module.exports = { GameEngine, TIMER_SINGLE, TIMER_ACCUM };
