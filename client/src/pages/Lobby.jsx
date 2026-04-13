/**
 * Lobby.jsx — 大厅：创建/加入房间
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useGameStore from '../store/gameStore';
import { useSocket } from '../hooks/useSocket';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

export default function Lobby() {
  const navigate = useNavigate();
  const { createRoom, joinRoom } = useSocket();
  const store = useGameStore();

  const [mode, setMode] = useState('join'); // 'create' | 'join'
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const getOrCreatePlayerId = () => {
    let id = sessionStorage.getItem('poker_player_id');
    if (!id) {
      id = 'p_' + Math.random().toString(36).slice(2, 9);
      sessionStorage.setItem('poker_player_id', id);
    }
    return id;
  };

  const handleGo = () => {
    if (!playerName.trim()) { setError('请输入你的名字'); return; }
    setError('');
    setLoading(true);

    const playerId = getOrCreatePlayerId();

    if (mode === 'create') {
      createRoom({ name: playerName }, {}, (res) => {
        if (!res.ok) { setError(res.error); setLoading(false); return; }
        store.setIdentity(playerId, playerName);
        store.setRoom(res.roomId);
        navigate(`/game/${res.roomId}`);
      });
    } else {
      if (!roomCode.trim()) { setError('请输入房间码'); setLoading(false); return; }
      joinRoom(roomCode.trim().toUpperCase(), playerName, playerId, (res) => {
        if (!res.ok) { setError(res.error || '加入失败'); setLoading(false); return; }
        store.setIdentity(playerId, playerName);
        store.setRoom(res.roomId);
        store.setHoleCards(res.state?.holeCards || []);
        store.applyState(res.state);
        navigate(`/game/${res.roomId}`);
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] p-4">
      {/* 背景光效 */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-green-900/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-yellow-900/10 rounded-full blur-[80px]" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo / 标题 */}
        <div className="text-center mb-10">
          <div className="text-5xl mb-2">🃏</div>
          <h1 className="text-4xl font-bold text-yellow-400 tracking-wider" style={{ fontFamily: 'Georgia, serif' }}>
            TEXAS HOLD'EM
          </h1>
          <p className="text-gray-500 text-sm mt-1">私人牌局 · 实时对战</p>
        </div>

        {/* 卡片 */}
        <div className="bg-[#111] border border-gray-800 rounded-2xl p-8 shadow-2xl">
          {/* 模式切换 */}
          <div className="flex gap-2 mb-6">
            <button
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${mode === 'create' ? 'bg-yellow-600 text-black' : 'bg-gray-800 text-gray-400'}`}
              onClick={() => setMode('create')}
            >
              创建房间
            </button>
            <button
              className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${mode === 'join' ? 'bg-yellow-600 text-black' : 'bg-gray-800 text-gray-400'}`}
              onClick={() => setMode('join')}
            >
              加入房间
            </button>
          </div>

          {/* 输入 */}
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-widest block mb-1.5">你的名字</label>
              <input
                type="text"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:border-yellow-500 outline-none transition"
                placeholder="输入名字..."
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
                maxLength={12}
                onKeyDown={e => e.key === 'Enter' && handleGo()}
              />
            </div>

            {mode === 'join' && (
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-widest block mb-1.5">房间码</label>
                <input
                  type="text"
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:border-yellow-500 outline-none transition text-center font-mono text-lg tracking-widest uppercase"
                  placeholder="XXXXXX"
                  value={roomCode}
                  onChange={e => setRoomCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  onKeyDown={e => e.key === 'Enter' && handleGo()}
                />
              </div>
            )}

            {error && (
              <div className="text-red-400 text-sm text-center bg-red-900/20 rounded px-3 py-2">
                {error}
              </div>
            )}

            <button
              className="w-full bg-yellow-600 hover:bg-yellow-500 text-black font-bold py-3 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={handleGo}
              disabled={loading}
            >
              {loading ? '连接中...' : mode === 'create' ? '创建房间' : '加入房间'}
            </button>
          </div>

          {/* 服务器地址 */}
          <div className="mt-4 text-center text-xs text-gray-600">
            服务: <span className="font-mono">{SERVER_URL}</span>
          </div>
        </div>

        <p className="text-center text-gray-700 text-xs mt-6">
          每局 1000 筹码 · 10秒行动计时 · 9人同桌
        </p>
      </div>
    </div>
  );
}
