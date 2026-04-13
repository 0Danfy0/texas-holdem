/**
 * PlayerSeat.jsx — 玩家座位
 */
import React from 'react';
import Card from './Card';
import useGameStore from '../store/gameStore';

const SEAT_POSITIONS_9 = [
  { bottom: '50%', left: '50%', transform: 'translate(-50%, 60px)' },      // 0 — 庄家 bottom
  { bottom: '15%', right: '12%', transform: 'translate(0,0)' },           // 1
  { bottom: '15%', right: '4%', transform: 'translate(0,0)' },             // 2
  { top: '12%', right: '4%', transform: 'translate(0,0)' },               // 3
  { top: '12%', right: '12%', transform: 'translate(0,0)' },              // 4
  { top: '50%', left: '50%', transform: 'translate(-50%, -60px)' },       // 5 — 顶中
  { top: '12%', left: '12%', transform: 'translate(0,0)' },               // 6
  { top: '12%', left: '4%', transform: 'translate(0,0)' },                // 7
  { bottom: '15%', left: '4%', transform: 'translate(0,0)' },             // 8
];

const SEAT_POSITIONS_6 = [
  { bottom: '15%', left: '12%' },
  { bottom: '15%', left: '4%' },
  { top: '12%', left: '4%' },
  { top: '50%', left: '50%', transform: 'translate(-50%, -60px)' },
  { top: '12%', right: '4%', transform: 'translate(0,0)' },
  { bottom: '15%', right: '4%', transform: 'translate(0,0)' },
];

const SEAT_POSITIONS_2 = [
  { bottom: '15%', left: '50%', transform: 'translate(-50%, 0)' },
  { top: '12%', left: '50%', transform: 'translate(-50%, 0)' },
];

function getPositions(n) {
  if (n <= 2) return SEAT_POSITIONS_2;
  if (n <= 6) return SEAT_POSITIONS_6;
  return SEAT_POSITIONS_9;
}

export default function PlayerSeat({ player, seat, isDealer, isMyTurn, myPlayerId, showCards }) {
  if (!player) {
    // 空座位
    const positions = getPositions(9);
    const pos = positions[seat % positions.length];
    return (
      <div
        className="absolute flex flex-col items-center gap-1 text-gray-500"
        style={{ ...pos, position: 'absolute' }}
      >
        <div className="w-16 h-20 rounded-lg border-2 border-dashed border-gray-600 flex items-center justify-center">
          <span className="text-xs">空位</span>
        </div>
      </div>
    );
  }

  const positions = getPositions(player.seat !== undefined ? player.seat : seat);
  const pos = positions[seat % positions.length];
  const isMe = player.id === myPlayerId;
  const isFolded = player.isFold;
  const isAllIn = player.isAllIn;

  const cls = [
    'absolute flex flex-col items-center gap-1',
    isMyTurn ? 'seat-active rounded-xl' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={cls} style={{ ...pos, position: 'absolute' }}>
      {/* 庄家按钮 */}
      {isDealer && (
        <div className="absolute -top-5 w-6 h-6 rounded-full bg-white text-black text-xs font-bold flex items-center justify-center shadow-md z-10">
          D
        </div>
      )}

      {/* 当前行动箭头 */}
      {isMyTurn && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 text-yellow-400 text-xl animate-bounce z-20">▼</div>
      )}

      {/* 名字 + 筹码 */}
      <div className={`px-2 py-1 rounded-t-lg bg-black/70 backdrop-blur-sm min-w-[80px] text-center ${isMe ? 'ring-2 ring-yellow-500' : ''}`}>
        <div className="text-xs text-gray-300 truncate max-w-[80px]">
          {isMe ? '👤 ' : ''}{player.name}
        </div>
        <div className="text-sm font-bold text-yellow-400">
          {player.chips.toLocaleString()}
        </div>
      </div>

      {/* 状态标签 */}
      {(isFolded || isAllIn) && (
        <div className={`text-xs px-2 py-0.5 rounded ${isFolded ? 'bg-gray-700 text-gray-400' : 'bg-red-900 text-red-300'}`}>
          {isFolded ? '弃牌' : isAllIn ? 'ALL IN' : ''}
        </div>
      )}

      {/* 手牌 */}
      <div className="flex gap-1">
        {isMe || showCards ? (
          <>
            <Card rank={player.holeCards?.[0]?.rank} suit={player.holeCards?.[0]?.suit} small />
            <Card rank={player.holeCards?.[1]?.rank} suit={player.holeCards?.[1]?.suit} small />
          </>
        ) : (
          <>
            <Card hidden small />
            <Card hidden small />
          </>
        )}
      </div>
    </div>
  );
}
