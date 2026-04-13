/**
 * Game.jsx — 游戏主界面
 */
import React, { useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Table from '../components/Table';
import ActionPanel from '../components/ActionPanel';
import Card from '../components/Card';
import useGameStore from '../store/gameStore';
import { useSocket } from '../hooks/useSocket';

export default function Game() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { doAction, startGame, joinRoom } = useSocket();
  const store = useGameStore();

  const {
    phase, players, communityCards, pot, currentBet,
    dealerIndex, currentPlayerIndex, winner, holeCards,
    myTurn, timerRemaining, accumUsed, showdownData,
    playerId, playerName, roomId: storeRoomId,
  } = useGameStore();

  // 加入房间（首次加载）
  useEffect(() => {
    const storedPlayerId = sessionStorage.getItem('poker_player_id');
    const storedName = sessionStorage.getItem('poker_player_name');

    if (storedPlayerId && storedName) {
      joinRoom(roomId, storedName, storedPlayerId, (res) => {
        if (!res.ok) {
          navigate('/');
          return;
        }
        store.setIdentity(storedPlayerId, storedName);
        store.setRoom(roomId);
        store.setHoleCards(res.state?.holeCards || []);
        store.applyState(res.state);
      });
    }
  }, []);

  // 执行动作
  const handleAction = useCallback((action, amount) => {
    doAction(roomId, action, amount, (res) => {
      if (!res.ok) console.warn('Action failed:', res.error);
    });
  }, [doAction, roomId]);

  // 开始游戏（房主）
  const handleStart = () => {
    startGame(roomId, (res) => {
      if (!res.ok) alert(res.error);
    });
  };

  // 摊牌面板
  const renderShowdown = () => {
    if (!showdownData) return null;
    return (
      <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
        <div className="bg-[#111] border border-gray-700 rounded-2xl p-6 max-w-md w-full shadow-2xl">
          <h2 className="text-yellow-400 text-xl font-bold text-center mb-4">🏆 摊牌结果</h2>
          <div className="space-y-3">
            {showdownData.players.map(p => (
              <div key={p.id} className="flex items-center gap-3 bg-gray-900 rounded-xl p-3">
                <div className="flex gap-1">
                  <Card rank={p.holeCards[0]?.rank} suit={p.holeCards[0]?.suit} small />
                  <Card rank={p.holeCards[1]?.rank} suit={p.holeCards[1]?.suit} small />
                </div>
                <div className="flex-1">
                  <div className="text-white text-sm font-bold">{p.name}</div>
                  <div className="text-xs text-gray-400">{p.hand?.name || '—'}</div>
                </div>
                <div className={`text-sm font-bold ${p.netChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {p.netChange >= 0 ? '+' : ''}{p.netChange}
                </div>
              </div>
            ))}
          </div>
          <button
            className="w-full mt-4 bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg text-sm"
            onClick={() => store.clearShowdown()}
          >
            关闭
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-[#0a0a0a] overflow-hidden">
      {/* 顶部状态栏 */}
      <div className="flex items-center justify-between px-6 py-3 bg-[#0d0d0d] border-b border-gray-800 flex-shrink-0 z-20">
        <div className="flex items-center gap-4">
          <button
            className="text-gray-500 hover:text-white text-sm transition"
            onClick={() => navigate('/')}
          >
            ← 离开
          </button>
          <div className="room-code text-xl tracking-widest">{roomId}</div>
          <span className="text-xs text-gray-600">房间码 · 分享给朋友</span>
        </div>

        <div className="flex items-center gap-4">
          {/* 自己的手牌预览 */}
          <div className="flex gap-1">
            {holeCards.map((c, i) => (
              <Card key={i} rank={c.rank} suit={c.suit} small />
            ))}
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">我的筹码</div>
            <div className="text-yellow-400 font-bold text-sm">
              {players.find(p => p.id === playerId)?.chips?.toLocaleString() ?? '—'}
            </div>
          </div>
        </div>
      </div>

      {/* 牌桌 */}
      <div className="flex-1 relative overflow-hidden">
        <Table
          players={players}
          communityCards={communityCards}
          phase={phase}
          pot={pot}
          currentBet={currentBet}
          dealerIndex={dealerIndex}
          currentPlayerIndex={currentPlayerIndex}
          myPlayerId={playerId}
          winner={winner}
        />
      </div>

      {/* 操作面板 */}
      <ActionPanel onAction={handleAction} />

      {/* 开始游戏按钮（等待阶段） */}
      {phase === 'waiting' && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30">
          <button
            className="bg-yellow-600 hover:bg-yellow-500 text-black font-bold px-8 py-3 rounded-xl text-lg shadow-xl transition disabled:opacity-40"
            onClick={handleStart}
            disabled={players.length < 2}
          >
            {players.length < 2 ? `等待玩家加入 (${players.length}/2)` : '开始游戏'}
          </button>
        </div>
      )}

      {/* 摊牌弹窗 */}
      {renderShowdown()}
    </div>
  );
}
