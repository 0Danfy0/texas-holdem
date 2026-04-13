/**
 * Table.jsx — 牌桌主视图
 */
import React from 'react';
import Card from './Card';
import PlayerSeat from './PlayerSeat';
import useGameStore from '../store/gameStore';

export default function Table({ players, communityCards, phase, pot, currentBet, dealerIndex, currentPlayerIndex, myPlayerId, winner }) {
  const positions = [
    { anchor: 'bottom-center', x: '50%', yOffset: 'calc(100% - 40px)' },  // 0 — 底中（庄家）
    { anchor: 'bottom-right',  x: '80%',  yOffset: 'calc(100% - 80px)' }, // 1
    { anchor: 'bottom-right',  x: '93%',  yOffset: 'calc(100% - 80px)' }, // 2
    { anchor: 'top-right',     x: '93%',  yOffset: '60px' },                // 3
    { anchor: 'top-right',     x: '80%',  yOffset: '60px' },                // 4
    { anchor: 'top-center',    x: '50%',  yOffset: '60px' },                // 5 — 顶中
    { anchor: 'top-left',      x: '20%',  yOffset: '60px' },                // 6
    { anchor: 'top-left',      x: '7%',   yOffset: '60px' },                // 7
    { anchor: 'bottom-left',   x: '7%',   yOffset: 'calc(100% - 80px)' },   // 8
  ];

  // 构建座位（0~8，含空位）
  const seatCount = Math.max(players.length, 9);
  const seats = Array.from({ length: seatCount }, (_, i) => {
    const p = players.find(pl => pl.seat === i);
    return p || null;
  });

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* 桌面背景 */}
      <div className="absolute inset-0 table-felt" />

      {/* 桌面内边线 */}
      <div
        className="absolute bg-[#145226] rounded-[100px]"
        style={{
          width: '82%',
          height: '70%',
          left: '9%',
          top: '15%',
          boxShadow: 'inset 0 0 40px rgba(0,0,0,0.5), 0 0 60px rgba(0,0,0,0.4)',
        }}
      />

      {/* 底池显示 */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 text-center pointer-events-none"
        style={{ marginTop: '-10px' }}
      >
        {pot > 0 && (
          <div className="bg-black/70 rounded-xl px-6 py-3 backdrop-blur-sm border border-yellow-600/40">
            <div className="text-xs text-gray-400 mb-1">底池</div>
            <div className="text-3xl font-bold text-yellow-400">{pot.toLocaleString()}</div>
            {currentBet > 0 && (
              <div className="text-xs text-gray-400 mt-1">
                当前下注: <span className="text-white">{currentBet}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 公共牌 */}
      <div
        className="absolute flex gap-2 z-10"
        style={{ top: 'calc(50% - 80px)', left: '50%', transform: 'translateX(-50%)' }}
      >
        {[0, 1, 2, 3, 4].map(i => (
          <Card
            key={i}
            rank={communityCards[i]?.rank}
            suit={communityCards[i]?.suit}
            hidden={!communityCards[i]}
            animIndex={i}
          />
        ))}
      </div>

      {/* 阶段标签 */}
      {phase !== 'waiting' && (
        <div className="absolute top-[15%] left-1/2 -translate-x-1/2 z-20">
          <div className="text-xs text-gray-300 uppercase tracking-widest">
            {{
              preflop: 'Pre-Flop',
              flop: 'Flop',
              turn: 'Turn',
              river: 'River',
              showdown: 'Showdown',
            }[phase] || phase}
          </div>
        </div>
      )}

      {/* 赢家提示 */}
      {winner && phase === 'showdown' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 text-center">
          <div className="bg-black/90 rounded-2xl px-8 py-6 border border-yellow-500 shadow-2xl">
            <div className="text-yellow-400 text-lg mb-2">🏆 结算</div>
            {winner.playerIds && (
              <div className="text-white font-bold text-xl mb-1">
                {winner.playerIds.length > 1 ? '平局！' : players.find(p => p.id === winner.playerIds[0])?.name + ' 获胜！'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 玩家座位 */}
      {seats.map((player, seatIdx) => {
        const pos = positions[seatIdx % positions.length];
        const isDealer = players.findIndex(p => p.seat === seatIdx) === dealerIndex;
        const pIdx = players.findIndex(p => p.seat === seatIdx);
        const isMyTurn = pIdx === currentPlayerIndex;

        const style = {
          position: 'absolute',
          transform: `translate(-50%, -50%)`,
          left: pos.x,
          top: pos.yOffset,
        };

        return (
          <div key={seatIdx} style={style}>
            <PlayerSeat
              player={player}
              seat={seatIdx}
              isDealer={isDealer}
              isMyTurn={isMyTurn}
              myPlayerId={myPlayerId}
              showCards={phase === 'showdown'}
            />
          </div>
        );
      })}
    </div>
  );
}
