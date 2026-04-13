/**
 * useSocket.js — Socket.io 连接 + 事件绑定
 */
import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import useGameStore from '../store/gameStore';

// 开发环境连本地，生产环境连 Railway
const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });
  }
  return socket;
}

export function useSocket() {
  const socket = getSocket();
  const store = useGameStore.getState();

  useEffect(() => {
    const { applyState, setShowdown, updateTimer } = useGameStore.getState();

    socket.on('game:state', (state) => {
      applyState(state);
    });

    socket.on('game:showdown', (data) => {
      setShowdown(data);
    });

    socket.on('timer:tick', (timerState) => {
      updateTimer(timerState);
    });

    return () => {
      socket.off('game:state');
      socket.off('game:showdown');
      socket.off('timer:tick');
    };
  }, []);

  const createRoom = useCallback((name, config, cb) => {
    socket.emit('room:create', { name, config }, cb);
  }, []);

  const joinRoom = useCallback((roomId, playerName, playerId, cb) => {
    socket.emit('room:join', { roomId, playerName, playerId }, cb);
  }, []);

  const leaveRoom = useCallback((roomId, cb) => {
    socket.emit('room:leave', { roomId }, cb);
  }, []);

  const rejoinRoom = useCallback((roomId, playerId, cb) => {
    socket.emit('room:rejoin', { roomId, playerId }, cb);
  }, []);

  const startGame = useCallback((roomId, cb) => {
    socket.emit('game:start', { roomId }, cb);
  }, []);

  const doAction = useCallback((roomId, action, amount, cb) => {
    socket.emit('game:action', { roomId, action, amount }, cb);
  }, []);

  return { socket, createRoom, joinRoom, leaveRoom, rejoinRoom, startGame, doAction };
}
