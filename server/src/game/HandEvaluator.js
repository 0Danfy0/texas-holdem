/**
 * HandEvaluator.js — 牌型判断（封装 pokersolver）
 * pokersolver 对 J/Q/K/A 和花色有特定表示，需要对齐
 */

const solver = require('pokersolver');
const { RANKS, SUITS } from './Deck';

// pokersolver 需要的格式: "Ah" = Ace of hearts, "10s" = Ten of spades
function cardToSolver({ rank, suit }) {
  const suitMap = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };
  return `${rank}${suitMap[suit]}`.toLowerCase();
}

function solverToCard(str) {
  const suitMap = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const suit = suitMap[str.slice(-1)];
  const rank = str.slice(0, -1).toUpperCase();
  return { rank, suit, id: `${rank}${suit}` };
}

/**
 * 评估最优 5 张牌
 * @param {Array} holeCards 2张手牌
 * @param {Array} communityCards 0~5张公共牌
 * @returns {{ name, rank, cards, score }}
 */
function evaluate(holeCards, communityCards) {
  const allCards = [...holeCards, ...communityCards];
  if (allCards.length < 5) return null;

  const solverCards = allCards.map(cardToSolver);
  const hand = solver.Hand.winners(solverCards)[0]; // 返回最优5张

  const name = hand.name; // 'Flush', 'Straight', etc.
  const rank = hand.rank; // 数字 rank，越大越强

  // 还原成我们的格式
  const cards = hand.cards.map(c => solverToCard(c.descr));

  return { name, rank, cards };
}

/**
 * 比较两手牌
 * 返回 1: a胜, -1: b胜, 0: 平
 */
function compare(a, b) {
  if (!a) return -1;
  if (!b) return 1;
  if (a.rank > b.rank) return 1;
  if (a.rank < b.rank) return -1;
  return 0;
}

module.exports = { evaluate, compare };
