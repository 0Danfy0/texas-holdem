/**
 * ActionPanel.jsx — 下注操作面板
 */
import React, { useState } from 'react';
import useGameStore from '../store/gameStore';

const TIMER_SINGLE = 10;
const TIMER_ACCUM = 20;

function timerColor(remaining, accumUsed) {
  if (!accumUsed) return remaining <= 3 ? 'danger' : remaining <= 5 ? 'warning' : 'normal';
  return remaining <= 5 ? 'danger' : remaining <= 10 ? 'warning' : 'normal';
}

export default function ActionPanel({ onAction }) {
  const { myTurn, currentBet, myCurrentBet, timerRemaining, accumUsed, phase, players, currentPlayerIndex } = useGameStore();
  const [betAmount, setBetAmount] = useState('');

  if (!myTurn) return null;

  const owed = currentBet - myCurrentBet;
  const canCheck = owed === 0;
  const callLabel = owed > 0 ? `跟注 ${owed}` : '过牌 (Check)';

  const maxRaise = Math.min(players[currentPlayerIndex]?.chips || 0, currentBet * 2 + owed);
  const timerPct = accumUsed
    ? (timerRemaining / TIMER_ACCUM) * 100
    : (timerRemaining / TIMER_SINGLE) * 100;
  const cls = timerColor(timerRemaining, accumUsed);

  const handleAction = (action, amount = 0) => {
    onAction(action, amount);
    setBetAmount('');
  };

  const handleBet = () => {
    const amt = parseInt(betAmount, 10);
    if (!isNaN(amt) && amt > 0) handleAction('bet', amt);
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-black/90 backdrop-blur-md rounded-2xl p-4 flex flex-col gap-3 min-w-[360px] shadow-2xl border border-gray-700 z-50">
      {/* 倒计时条 */}
      <div className="timer-bar">
        <div
          className={`timer-bar-fill ${cls}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* 跟注额提示 */}
      {owed > 0 && (
        <div className="text-center text-sm text-yellow-400">
          需跟注筹码: <span className="font-bold text-base">{owed}</span>
        </div>
      )}

      {/* 按钮行 */}
      <div className="flex gap-2 justify-center flex-wrap">
        <button
          className="action-btn btn-fold"
          onClick={() => handleAction('fold')}
        >
          弃牌
        </button>

        {canCheck ? (
          <button
            className="action-btn btn-check"
            onClick={() => handleAction('check')}
          >
            过牌
          </button>
        ) : (
          <button
            className="action-btn btn-call"
            onClick={() => handleAction('call')}
          >
            {callLabel}
          </button>
        )}

        {/* 加注/下注 */}
        {phase !== 'river' && (
          <button
            className="action-btn btn-raise"
            onClick={() => {
              const raiseTo = Math.min(currentBet + owed, players[currentPlayerIndex]?.chips || 0);
              setBetAmount(String(raiseTo));
            }}
          >
            加注
          </button>
        )}

        <button
          className="action-btn btn-allin"
          onClick={() => handleAction('allin')}
        >
          全下
        </button>
      </div>

      {/* 下注输入 */}
      <div className="flex gap-2 items-center justify-center">
        <input
          type="number"
          className="bg-gray-800 text-white px-3 py-2 rounded w-32 text-center border border-gray-600 focus:border-yellow-500 outline-none"
          placeholder="下注额"
          value={betAmount}
          onChange={e => setBetAmount(e.target.value)}
          min={1}
          max={players[currentPlayerIndex]?.chips || 0}
        />
        <button
          className="action-btn btn-bet"
          onClick={handleBet}
          disabled={!betAmount || parseInt(betAmount, 10) <= 0}
        >
          下注
        </button>
      </div>
    </div>
  );
}
