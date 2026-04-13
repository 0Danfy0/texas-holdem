/**
 * Deck.js — 牌组与洗牌逻辑
 */

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

class Deck {
  constructor() {
    this.cards = this._build();
  }

  _build() {
    const deck = [];
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ suit, rank, id: `${rank}${suit}` });
      }
    }
    return deck;
  }

  shuffle() {
    const arr = this.cards;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return this;
  }

  deal(n = 1) {
    return this.cards.splice(0, n);
  }

  reset() {
    this.cards = this._build();
    return this;
  }
}

module.exports = { Deck, SUITS, RANKS };
