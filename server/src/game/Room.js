/**
 * Room.js — 房间管理
 */

const { v4: uuidv4 } = require('uuid');

const PHASES = ['waiting', 'preflop', 'flop', 'turn', 'river', 'showdown'];

class Room {
  constructor(id, config = {}) {
    this.id = id || uuidv4().slice(0, 8).toUpperCase();
    this.players = []; // { id, name, seat, chips, holeCards, isFold, isAllIn, isConnected }
    this.maxSeats = config.maxSeats || 9;
    this.startingChips = config.startingChips || 1000;
    this.smallBlind = config.smallBlind || 5;
    this.bigBlind = config.bigBlind || 10;
    this.phase = 'waiting'; // waiting | preflop | flop | turn | river | showdown
    this.deck = null;
    this.communityCards = [];
    this.dealerIndex = 0; // 庄家位置
    this.currentPlayerIndex = 0;
    this.pot = 0;
    this.currentBet = 0; // 当前轮最大下注
    this.bets = {}; // playerId -> 本轮下注额
    this.pots = []; // 边池列表（处理 all-in 情况）
    this.phaseBets = []; // 每轮下注记录
    this.winner = null;
    this.creationTime = Date.now();
  }

  addPlayer(id, name) {
    if (this.players.length >= this.maxSeats) return false;
    if (this.phase !== 'waiting') return false;
    if (this.players.find(p => p.id === id)) return false;

    // 分配座位号（0~maxSeats-1）
    const usedSeats = new Set(this.players.map(p => p.seat));
    let seat = 0;
    while (usedSeats.has(seat)) seat++;

    this.players.push({
      id,
      name,
      seat,
      chips: this.startingChips,
      holeCards: [],
      isFold: false,
      isAllIn: false,
      isConnected: true,
      totalBet: 0,
    });
    return true;
  }

  removePlayer(id) {
    const idx = this.players.findIndex(p => p.id === id);
    if (idx !== -1) this.players.splice(idx, 1);
  }

  getActivePlayers() {
    return this.players.filter(p => !p.isFold && p.chips > 0);
  }

  getPlayingPlayers() {
    return this.players.filter(p => !p.isFold);
  }

  getPlayerById(id) {
    return this.players.find(p => p.id === id);
  }

  getSeatIndex(seat) {
    return this.players.findIndex(p => p.seat === seat);
  }

  isHost(playerId) {
    return this.players[0]?.id === playerId;
  }

  isFull() {
    return this.players.length >= this.maxSeats;
  }

  isEmpty() {
    return this.players.length === 0;
  }

  // 获取所有玩家座位（按 seat 排序）
  getSortedPlayers() {
    return [...this.players].sort((a, b) => a.seat - b.seat);
  }

  // 顺时针找下一个未fold玩家
  nextPlayerIndex(fromIndex, skipFolded = true) {
    const len = this.players.length;
    let idx = (fromIndex + 1) % len;
    let attempts = 0;
    while (attempts < len) {
      const p = this.players[idx];
      if (!skipFolded || (!p.isFold)) {
        return idx;
      }
      idx = (idx + 1) % len;
      attempts++;
    }
    return -1;
  }

  serialize() {
    return {
      id: this.id,
      players: this.players.map(p => ({
        id: p.id,
        name: p.name,
        seat: p.seat,
        chips: p.chips,
        isFold: p.isFold,
        isAllIn: p.isAllIn,
        isConnected: p.isConnected,
        totalBet: p.totalBet,
        holeCards: p.holeCards, // 只有服务端发送给对应客户端
      })),
      maxSeats: this.maxSeats,
      startingChips: this.startingChips,
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      phase: this.phase,
      communityCards: this.communityCards,
      dealerIndex: this.dealerIndex,
      currentPlayerIndex: this.currentPlayerIndex,
      pot: this.pot,
      currentBet: this.currentBet,
      bets: this.bets,
      pots: this.pots,
      winner: this.winner,
    };
  }

  // 仅发送公开信息（隐藏 holeCards）
  serializePublic() {
    return {
      id: this.id,
      players: this.players.map(p => ({
        id: p.id,
        name: p.name,
        seat: p.seat,
        chips: p.chips,
        isFold: p.isFold,
        isAllIn: p.isAllIn,
        isConnected: p.isConnected,
        totalBet: p.totalBet,
        holeCards: p.holeCards, // 旁观者也能看到所有手牌
      })),
      maxSeats: this.maxSeats,
      startingChips: this.startingChips,
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      phase: this.phase,
      communityCards: this.communityCards,
      dealerIndex: this.dealerIndex,
      currentPlayerIndex: this.currentPlayerIndex,
      pot: this.pot,
      currentBet: this.currentBet,
      bets: this.bets,
      pots: this.pots,
      winner: this.winner,
    };
  }

  // 给特定玩家的私密序列化（包含 holeCards）
  serializeForPlayer(playerId) {
    return {
      ...this.serializePublic(),
      holeCards: this.players.find(p => p.id === playerId)?.holeCards || [],
    };
  }
}

module.exports = { Room, PHASES };
