/**
 * index.js — Server entry point
 */

const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { setupSocket } = require('./socket/handlers');

const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
});

setupSocket(io);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 房间信息（不含敏感数据）
app.get('/api/room/:id', (req, res) => {
  const { getRoom } = require('./socket/handlers');
  const room = getRoom(req.params.id);
  if (!room) return res.status(404).json({ error: '房间不存在' });
  res.json(room.serializePublic());
});

server.listen(PORT, () => {
  console.log(`🏠 Texas Hold'em Server running on port ${PORT}`);
});
