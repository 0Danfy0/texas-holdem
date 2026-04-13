/**
 * gameStore.js — Zustand 全局状态
 */
import { create } from 'zustand';

const useGameStore = create((set, get) => ({
  // ─── 身份 ─────────────────────────────
  playerId: null,
  playerName: '',
  roomId: null,

  // ─── 游戏状态 ───────────────────────────
  phase: 'waiting',        // waiting | preflop | flop | turn | river | showdown
  players: [],
  communityCards: [],
  pot: 0,
  currentBet: 0,
  dealerIndex: 0,
  currentPlayerIndex: 0,
  winner: null,
  holeCards: [],          // 自己的手牌

  // ─── 操作状态 ───────────────────────────
  myTurn: false,
  timerRemaining: 10,
  accumUsed: false,
  myCurrentBet: 0,

  // ─── 旁观/结果显示 ──────────────────────
  showdownData: null,     // 摊牌结果

  // ─── 动作 ─────────────────────────────
  setIdentity: (playerId, playerName) => set({ playerId, playerName }),
  setRoom: (roomId) => set({ roomId }),

  setHoleCards: (holeCards) => set({ holeCards }),

  updateTimer: ({ remaining, accumUsed }) => set({ timerRemaining: remaining, accumUsed }),

  applyState: (state) => {
    const { playerId } = get();
    set({
      phase: state.phase,
      players: state.players,
      communityCards: state.communityCards || [],
      pot: state.pot || 0,
      currentBet: state.currentBet || 0,
      dealerIndex: state.dealerIndex ?? 0,
      currentPlayerIndex: state.currentPlayerIndex ?? 0,
      winner: state.winner || null,
      myTurn: state.currentPlayerIndex >= 0 &&
        state.players[state.currentPlayerIndex]?.id === playerId &&
        state.phase !== 'waiting' && state.phase !== 'showdown',
      myCurrentBet: state.bets?.[playerId] || 0,
    });
  },

  setShowdown: (data) => set({ showdownData: data }),
  clearShowdown: () => set({ showdownData: null }),

  reset: () => set({
    phase: 'waiting',
    players: [],
    communityCards: [],
    pot: 0,
    currentBet: 0,
    winner: null,
    holeCards: [],
    myTurn: false,
    timerRemaining: 10,
    showdownData: null,
  }),
}));

export default useGameStore;
