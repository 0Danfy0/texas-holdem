/**
 * socket/handlers.js — Socket.io 事件处理
 */

const { v4: uuidv4 } = require('uuid');
const { Room } = require('../game/Room');
const { GameEngine } = require('../game/GameEngine');

// 全局房间存储（生产环境换 Redis）
const rooms = new Map();

const DEFAULT_CONFIG = {
  maxSeats: 9,
  startingChips: 1000,
  smallBlind: 5,
  bigBlind: 10,
};

function createRoom(config = {}) {
  const room = new Room(uuidv4().slice(0, 8).toUpperCase(), { ...DEFAULT_CONFIG, ...config });
  rooms.set(room.id, room);
  return room;
}

function getRoom(id) {
  return rooms.get(id);
}

function getOrCreateRoom(roomId) {
  if (roomId && rooms.has(roomId)) return rooms.get(roomId);
  return createRoom();
}

function getPlayerRooms(socketId) {
  const result = [];
  for (const room of rooms.values()) {
    const p = room.players.find(p => p.id === socketId);
    if (p) result.push(room);
  }
  return result;
}

function setupSocket(io) {
  io.on('connection', (socket) => {
    console.log(`[+] ${socket.id} connected`);

    // ─── 房间操作 ───────────────────────────────────────

    // 创建房间
    socket.on('room:create', ({ name, config }, cb) => {
      const room = createRoom(config);
      console.log(`[room] Created: ${room.id} by ${name}`);
      cb({ ok: true, roomId: room.id });
    });

    // 加入房间
    socket.on('room:join', ({ roomId, playerName, playerId }, cb) => {
      let room = roomId ? rooms.get(roomId) : null;

      // 自动创建房间（无房间时）
      if (!room) {
        room = createRoom();
      }

      if (room.phase !== 'waiting') {
        cb({ ok: false, error: '游戏已开始，无法加入' });
        return;
      }

      if (room.isFull()) {
        cb({ ok: false, error: '房间已满' });
        return;
      }

      const id = playerId || socket.id;
      const joined = room.addPlayer(id, playerName || `玩家${room.players.length + 1}`);

      if (!joined) {
        cb({ ok: false, error: '加入失败' });
        return;
      }

      socket.join(room.id);
      socket._roomId = room.id;
      socket._playerId = id;

      // 初始化 GameEngine
      if (!room._engine) {
        room._engine = new GameEngine(room, (event, data) => {
          io.to(room.id).emit(event, data);
        });
      }

      cb({
        ok: true,
        roomId: room.id,
        playerId: id,
        state: room.serializeForPlayer(id),
      });

      // 广播玩家列表更新
      io.to(room.id).emit('room:players', { players: room.serializePublic().players });
    });

    // 离开房间
    socket.on('room:leave', ({ roomId }, cb) => {
      const room = rooms.get(roomId);
      if (!room) return cb && cb({ ok: false });

      room.removePlayer(socket._playerId || socket.id);
      socket.leave(roomId);

      io.to(roomId).emit('room:players', { players: room.serializePublic().players });
      if (room.isEmpty()) {
        rooms.delete(roomId);
        console.log(`[room] Deleted empty room: ${roomId}`);
      }

      cb && cb({ ok: true });
    });

    // 获取房间状态（断线重连）
    socket.on('room:rejoin', ({ roomId, playerId }, cb) => {
      const room = rooms.get(roomId);
      if (!room) { cb({ ok: false, error: '房间不存在' }); return; }

      socket.join(roomId);
      socket._roomId = roomId;
      socket._playerId = playerId;

      // 标记重连
      const p = room.getPlayerById(playerId);
      if (p) p.isConnected = true;

      cb({ ok: true, state: room.serializeForPlayer(playerId) });
      io.to(roomId).emit('room:players', { players: room.serializePublic().players });
    });

    // ─── 游戏操作 ───────────────────────────────────────

    // 房主开始游戏
    socket.on('game:start', ({ roomId }, cb) => {
      const room = rooms.get(roomId);
      if (!room) { cb({ ok: false, error: '房间不存在' }); return; }

      const result = room._engine.startGame();
      cb(result);
    });

    // 玩家动作
    socket.on('game:action', ({ roomId, action, amount }, cb) => {
      const room = rooms.get(roomId);
      if (!room || !room._engine) { cb({ ok: false, error: '游戏未开始' }); return; }

      const playerId = socket._playerId || socket.id;
      const result = room._engine.action(playerId, action, amount);
      cb(result);
    });

    // ─── 断连处理 ───────────────────────────────────────

    socket.on('disconnect', () => {
      console.log(`[-] ${socket.id} disconnected`);

      for (const room of rooms.values()) {
        const p = room.players.find(p => p.id === socket.id);
        if (p) {
          p.isConnected = false;
          io.to(room.id).emit('room:players', { players: room.serializePublic().players });

          // 如果游戏进行中，不删除玩家（断线托管或重连）
          if (room.phase === 'waiting') {
            room.removePlayer(socket.id);
            if (room.isEmpty()) rooms.delete(room.id);
          }
        }
      }
    });
  });
}

module.exports = { setupSocket, getRoom, createRoom };
