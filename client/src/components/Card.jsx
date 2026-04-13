/**
 * Card.jsx — 单张扑克牌
 */
import React from 'react';

const SUIT_COLOR = {
  '♠': 'black',
  '♥': 'red',
  '♦': 'red',
  '♣': 'black',
};

export default function Card({ rank, suit, hidden = false, small = false, animIndex = 0 }) {
  if (hidden || !rank || !suit) {
    return (
      <div
        className={`card card-back ${small ? 'w-12 h-16 text-xl' : ''}`}
        style={{ animationDelay: `${animIndex * 80}ms` }}
      />
    );
  }

  const color = SUIT_COLOR[suit] || 'black';

  return (
    <div
      className={`card ${color} ${small ? 'w-12 h-16 text-xl' : ''} animate-deal`}
      style={{ animationDelay: `${animIndex * 80}ms` }}
    >
      <span className="leading-none">{rank}</span>
      <span className="absolute text-2xl leading-none" style={{ top: '4px', right: '6px' }}>
        {suit}
      </span>
      <span className="absolute text-2xl leading-none" style={{ bottom: '4px', left: '6px', transform: 'rotate(180deg)' }}>
        {suit}
      </span>
    </div>
  );
}
